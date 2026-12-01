export type AITransport={provider?:'openai'|'azure_openai';endpoint?:string};
export function azureResponsesEndpoint(value:string):string {
  let url:URL;try{url=new URL(value.trim());}catch{throw Error('Use an HTTPS Azure OpenAI resource endpoint.');}
  if(url.protocol!=='https:'||url.username||url.password||url.port||url.search||url.hash||!/^[a-z0-9-]+\.(?:openai\.azure\.com|services\.ai\.azure\.com)$/.test(url.hostname)||!['/','/openai/v1','/openai/v1/','/openai/v1/responses','/openai/v1/responses/'].includes(url.pathname))throw Error('Use an HTTPS Azure OpenAI resource endpoint.');
  return `${url.origin}/openai/v1/responses`;
}
export function providerSettings(env:NodeJS.ProcessEnv) {
  const provider=env.AI_PROVIDER??'openai';
  if(provider==='openai')return {provider:'openai' as const,endpoint:'https://api.openai.com/v1/responses',key:env.OPENAI_API_KEY?.trim(),model:env.OPENAI_MODEL??'gpt-5.4',web:env.OPENAI_WEB_SEARCH!=='false'};
  if(provider!=='azure_openai')throw Error('AI_PROVIDER must be openai or azure_openai.');
  if(!env.AZURE_OPENAI_API_KEY?.trim()||!env.AZURE_OPENAI_ENDPOINT?.trim()||!env.AZURE_OPENAI_DEPLOYMENT?.trim())throw Error('Azure AI requires its API key, endpoint and deployed model name.');
  if(!/^[a-zA-Z0-9._-]{1,100}$/.test(env.AZURE_OPENAI_DEPLOYMENT.trim()))throw Error('Use an Azure deployment name, not a URL.');
  return {provider:'azure_openai' as const,endpoint:azureResponsesEndpoint(env.AZURE_OPENAI_ENDPOINT),key:env.AZURE_OPENAI_API_KEY.trim(),model:env.AZURE_OPENAI_DEPLOYMENT.trim(),web:env.OPENAI_WEB_SEARCH!=='false'};
}
