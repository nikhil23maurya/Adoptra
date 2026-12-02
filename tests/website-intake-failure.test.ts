import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createApp} from '../server/app.ts';
import {websiteFields} from '../src/core/website-intake.ts';
test('financial field injection is rejected and cancelling website AI work cannot produce autofill',async()=>{
  const directory=mkdtempSync(join(tmpdir(),'website-failure-')),origin='http://website-failure.invalid';let mode='invalid',entered=false;
  const fetcher:typeof fetch=async(_url,init)=>{entered=true;if(mode==='cancel')await new Promise((_,reject)=>init!.signal!.addEventListener('abort',()=>reject(Error('Cancelled')), {once:true}));return new Response(JSON.stringify({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({fields:{...Object.fromEntries(websiteFields.map(field=>[field,null])),budgetMinor:{value:'999999',sourceUrl:'https://safe.example.com/',quote:'Business'}},limitations:[]})}]}]}),{headers:{'Content-Type':'application/json'}});};
  const network={resolve:async()=>[{address:'93.184.216.34',family:4}],transport:async(url:URL)=>url.pathname==='/robots.txt'?{status:404,headers:{'content-type':'text/plain'},body:''}:{status:200,headers:{'content-type':'text/html'},body:'<title>Business</title><p>Business software for teams that coordinate planning and customer acquisition. Public business information for this test.</p>'}};
  const {app,store}=createApp({origin,directory,secure:false,key:'failure-test-key',model:'test',web:false},fetcher,network),server=app.listen(0,'127.0.0.1');await new Promise<void>(resolve=>server.on('listening',resolve));const base='http://127.0.0.1:'+(server.address() as {port:number}).port;let cookie='';
  const call=async(path:string,body?:unknown)=>{const response=await fetch(base+'/api'+path,{method:body?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,'Idempotency-Key':crypto.randomUUID()},...(body?{body:JSON.stringify(body)}:{})});return {response,data:await response.json()};};
  const wait=async(id:string)=>{for(let i=0;i<100;i++){const job=(await call('/jobs/'+id)).data;if(job.status!=='running')return job;await new Promise(resolve=>setTimeout(resolve,20));}throw Error('Job did not stop');};
  try{
    const user=await call('/auth/signup',{name:'Failure QA',email:'failure-site@example.invalid',password:'failure-website-test-2026'});cookie=user.response.headers.get('set-cookie')!.split(';')[0];
    const first=await call('/website-intake',{website:'https://safe.example.com'}),failed=await wait(first.data.id);assert.equal(failed.status,'failed');assert.equal(failed.websiteIntake,undefined);
    mode='cancel';entered=false;const second=await call('/website-intake',{website:'https://safe.example.com'});for(let i=0;i<50&&!entered;i++)await new Promise(resolve=>setTimeout(resolve,20));assert(entered);await call('/jobs/'+second.data.id+'/cancel',{});const cancelled=await wait(second.data.id);assert.equal(cancelled.status,'cancelled');assert.equal(cancelled.websiteIntake,undefined);assert.equal((await call('/projects')).data.length,0);assert((await call('/audit')).data.some((event:{action:string})=>event.action==='WEBSITE_INTAKE_CANCELLED'));
  }finally{await new Promise<void>(resolve=>server.close(()=>resolve()));store.close();rmSync(directory,{recursive:true,force:true});}
});
