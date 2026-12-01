import type {ActivityState} from '../src/core/activity.ts';
export type ProviderObservation={id:string;kind:'provider'|'search'|'source';state:ActivityState;title:string;detail?:string;query?:string;url?:string};
export type ObservableTransport={observe?:(event:ProviderObservation)=>void;signal?:AbortSignal};
export type ProviderItem={id?:string;type:string;status?:string;action?:{query?:string;queries?:string[];sources?:{url:string;title?:string}[]};content?:{type:string;text?:string;annotations?:{type:string;url?:string;title?:string}[]}[]};
export type ProviderResponse={status:string;output:ProviderItem[]};
function publicUrl(value:string){try{const u=new URL(value);return /^https?:$/.test(u.protocol)&&u.hostname.includes('.')&&!/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)&&!u.username&&!u.password&&!/\.(local|internal|localhost)$/.test(u.hostname);}catch{return false;}}
export function observeItem(item:ProviderItem,observe?:(event:ProviderObservation)=>void){
  if(!observe)return;
  if(item.type==='web_search_call'){
    const query=item.action?.query??item.action?.queries?.join(' · ');
    observe({id:item.id??'web-search',kind:'search',state:item.status==='completed'?'completed':'running',title:query?'Web search':'Web search activity',...(query?{query:query.slice(0,1000)}:{detail:'The provider has not exposed the query text for this operation.'})});
    for(const source of item.action?.sources??[])if(publicUrl(source.url))observe({id:`source:${source.url}`,kind:'source',state:'completed',title:source.title??new URL(source.url).hostname,url:source.url});
  }
  for(const content of item.content??[])for(const source of content.annotations??[])if(source.type==='url_citation'&&source.url&&publicUrl(source.url))observe({id:`source:${source.url}`,kind:'source',state:'completed',title:source.title??new URL(source.url).hostname,url:source.url});
}
export async function readProviderResponse(response:Response,observe?:ObservableTransport['observe']):Promise<ProviderResponse>{
  if(!response.headers.get('content-type')?.includes('text/event-stream')){
    const payload=await response.json() as ProviderResponse;
    for(const item of payload.output??[])observeItem(item,observe);
    return payload;
  }
  if(!response.body)throw Error('The AI provider returned an empty event stream.');
  const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',data:string[]=[],bytes=0,payload:ProviderResponse|undefined;
  const processEvent=()=>{if(!data.length)return;const raw=data.join('\n');data=[];if(raw==='[DONE]')return;
    const event=JSON.parse(raw) as {type:string;item?:ProviderItem;item_id?:string;output_index?:number;response?:ProviderResponse};
    if(event.type==='response.created')observe?.({id:'provider-response',kind:'provider',state:'running',title:'Research request accepted',detail:'Waiting for observable search activity and validated findings.'});
    if(event.type==='response.output_item.added'||event.type==='response.output_item.done'){if(event.item)observeItem(event.item,observe);}
    if(event.type.startsWith('response.web_search_call.'))observe?.({id:event.item_id??`search-${event.output_index??0}`,kind:'search',state:event.type.endsWith('.completed')?'completed':'running',title:event.type.endsWith('.searching')?'Searching the web':'Web search activity',detail:'Query details appear when the provider exposes them.'});
    if(event.type==='response.completed'||event.type==='response.incomplete'){payload=event.response;if(payload)for(const item of payload.output??[])observeItem(item,observe);}
    if(event.type==='response.failed'||event.type==='error')throw Error('The AI research stream failed. Retry this research operation.');
    // Reasoning deltas and private model deliberation are intentionally ignored.
  };
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>8*1024*1024)throw Error('AI event stream exceeded the response limit.');buffer+=decoder.decode(value,{stream:true});let index;while((index=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,index).replace(/\r$/,'');buffer=buffer.slice(index+1);if(!line)processEvent();else if(line.startsWith('data:'))data.push(line.slice(5).trimStart());}}if(buffer.startsWith('data:'))data.push(buffer.slice(5).trim());processEvent();}finally{reader.releaseLock();}
  if(!payload)throw Error('AI research ended without a completed structured response.');return payload;
}
