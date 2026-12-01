import {publicError} from './business.ts';
import type { Project } from './core/types.ts';
export type User={id:string;name:string;email:string;is_demo:number};
export type {Job} from './core/activity.ts';
import type {Job} from './core/activity.ts';
export async function api<T>(path:string,options:RequestInit={}):Promise<T> {
  let response:Response;try{response=await fetch(`/api${path}`,{credentials:'same-origin',...options,headers:{...(options.body instanceof FormData?{}:{'Content-Type':'application/json'}),...options.headers}});}catch{throw Error('We could not connect. Check your connection and try again.');}
  const body=await response.json().catch(()=>({}));if(!response.ok){const context=path.endsWith('/research')?'research':path.includes('/documents')?'upload':path==='/projects'&&options.method==='POST'?'create':'analysis';throw Error(publicError(body.error??'',context,path.startsWith('/auth/')?undefined:response.status));}return body as T;
}
export const send=<T>(path:string,body:unknown,method='POST')=>api<T>(path,{method,body:JSON.stringify(body)});
export const operation=(path:string,body:unknown)=>api<Job>(path,{method:'POST',body:JSON.stringify(body),headers:{'Idempotency-Key':crypto.randomUUID()}});
export const getProject=(id:string)=>api<Project>(`/projects/${id}`);
