// Pure helpers for the technical-artifact intake step of "New Analysis".
// No backend contract changes: the website maps to Company.website and the
// GitHub repository is carried inside the existing Company.context string.

export type FieldState<T> = {state:'empty'}|{state:'valid';value:T}|{state:'invalid';message:string};

export function normalizeWebsite(raw:string):FieldState<string>{
 const text=raw.trim();
 if(!text)return {state:'empty'};
 if(/\s/.test(text))return {state:'invalid',message:'A web address cannot contain spaces.'};
 if(/^[a-z][a-z0-9+.-]*:/i.test(text)&&!/^https?:\/\//i.test(text))return {state:'invalid',message:'Use an http(s) address, for example https://yourbusiness.com.'};
 const withScheme=/^https?:\/\//i.test(text)?text:`https://${text.replace(/^\/\//,'')}`;
 let url:URL;
 try{url=new URL(withScheme);}catch{return {state:'invalid',message:'This does not look like a valid web address.'};}
 const host=url.hostname.toLowerCase();
 if(url.username||url.password)return {state:'invalid',message:'Remove the username or password from the address.'};
 if(!host.includes('.')||host.startsWith('.')||host.endsWith('.')||host.includes(':'))return {state:'invalid',message:'Use a public domain such as yourbusiness.com.'};
 if(/^\d+\.\d+\.\d+\.\d+$/.test(host))return {state:'invalid',message:'Use a domain name, not an IP address.'};
 if(url.port!==''&&url.port!=='80'&&url.port!=='443')return {state:'invalid',message:'Custom ports are not supported. Use the public site address.'};
 const value=url.origin+(url.pathname==='/'?'':url.pathname.replace(/\/+$/,''))+url.search;
 if(value.length>300)return {state:'invalid',message:'This address is too long (300 characters maximum).'};
 return {state:'valid',value};
}

export type GithubRepo={owner:string;repo:string;url:string;branch?:string;path?:string};
const OWNER=/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/,REPO=/^[A-Za-z0-9._-]{1,100}$/;

export function parseGithubRepo(raw:string):FieldState<GithubRepo>{
 let text=raw.trim();
 if(!text)return {state:'empty'};
 if(/\s/.test(text))return {state:'invalid',message:'A repository link cannot contain spaces.'};
 const ssh=text.match(/^git@github\.com:(.+)$/i);
 if(ssh)text=ssh[1];
 else if(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(text))text=text.replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i,'');
 else if(/^[a-z][a-z0-9+.-]*:\/\//i.test(text)||/^[^/]+\.[a-z]{2,}\//i.test(text))return {state:'invalid',message:'Only github.com repositories are supported.'};
 text=text.replace(/[?#].*$/,'').replace(/\/+$/,'');
 const parts=text.split('/').filter(Boolean);
 if(parts.length<2)return {state:'invalid',message:'Use the form github.com/owner/repository.'};
 const owner=parts[0],repo=parts[1].replace(/\.git$/i,'');
 if(!OWNER.test(owner))return {state:'invalid',message:'The GitHub owner name looks invalid.'};
 if(!REPO.test(repo)||repo==='.'||repo==='..')return {state:'invalid',message:'The repository name looks invalid.'};
 let branch:string|undefined,path:string|undefined;
 if((parts[2]==='tree'||parts[2]==='blob')&&parts[3]){branch=parts[3];if(parts.length>4)path=parts.slice(4).join('/');}
 return {state:'valid',value:{owner,repo,url:`https://github.com/${owner}/${repo}`,branch,path}};
}

export function cleanRef(value:string){return value.trim().replace(/^\/+|\/+$/g,'').replace(/[\r\n;()]/g,'');}

const MARKER=/^GitHub repository: (\S+)(?: \(([^)\n]*)\))?[ \t]*(?:\r?\n\r?\n?|$)/;

/** Prepend a single "GitHub repository" line to the free-text context. */
export function composeContext(repo:{url:string;branch?:string;path?:string}|null,context:string){
 const rest=context.replace(MARKER,'');
 if(!repo)return rest;
 const meta=[repo.branch&&`branch: ${repo.branch}`,repo.path&&`path: ${repo.path}`].filter(Boolean).join('; ');
 return `GitHub repository: ${repo.url}${meta?` (${meta})`:''}${rest?`\n\n${rest}`:''}`;
}

/** Inverse of composeContext, so editing an existing analysis restores the fields. */
export function splitContext(context:string){
 const m=context.match(MARKER);
 if(!m)return {url:'',branch:'',path:'',rest:context};
 const meta=m[2]??'';
 return {url:m[1],branch:meta.match(/branch: ([^;]*)/)?.[1]?.trim()??'',path:meta.match(/path: (.*)$/)?.[1]?.trim()??'',rest:context.slice(m[0].length)};
}
