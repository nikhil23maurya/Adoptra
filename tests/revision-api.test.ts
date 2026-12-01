import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../server/app.ts';
import {blankCompany} from '../src/core/types.ts';
import {sampleResearch} from '../server/research.ts';
test('live research inputs, streamed ensemble, revision invalidation, history and reports reconcile through the API',async()=>{
  const directory=mkdtempSync(join(tmpdir(),'adoptra-correction-')),origin='http://127.0.0.1:4331';
  const research={...sampleResearch({...blankCompany,name:'CampusBite',product:'Campus meal pre-ordering',audience:'College students',geography:'Bengaluru campuses'}),pRange:[.007,.011],qRange:[.13,.17],weeks:12,topology:'random',degree:4,sources:[{title:'Controlled research fixture',url:'https://example.org/qa-evidence'}],findings:[{text:'Campus student demand needs a practical trial.',whyItMatters:'Test the ordering task with students before expansion.',topic:'challenge',basis:'source',sourceUrl:'https://example.org/qa-evidence'}]};
  const fetcher=async()=>Response.json({status:'completed',output:[{id:'query',type:'web_search_call',status:'completed',action:{query:'CampusBite campus canteen ordering',sources:research.sources}},{type:'message',content:[{type:'output_text',text:JSON.stringify(research)}]}]});
  const {app,store}=createApp({origin,directory,secure:false,key:'test-key',model:'test-model',web:true},fetcher as typeof fetch),server=app.listen(4331,'127.0.0.1');await new Promise<void>(r=>server.on('listening',r));
  const call=async(path:string,method='GET',body?:unknown,cookie='',key?:string)=>{const response=await fetch(origin+'/api'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...(key?{'Idempotency-Key':key}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {response,data:response.headers.get('content-type')?.includes('pdf')?Buffer.from(await response.arrayBuffer()):await response.json()};};
  try{
    const user=await call('/auth/signup','POST',{name:'Campus QA',email:'campus-qa@example.invalid',password:'campus-test-password-2026'}),cookie=user.response.headers.get('set-cookie')!.split(';')[0];
    const other=await call('/auth/signup','POST',{name:'Other QA',email:'campus-other@example.invalid',password:'campus-test-password-2026'}),otherCookie=other.response.headers.get('set-cookie')!.split(';')[0];
    const created=await call('/projects','POST',{...blankCompany,name:'CampusBite',product:'Campus meal pre-ordering',description:'A fictional pre-launch business for controlled regression tests.',audience:'College students',geography:'Bengaluru campuses',existingAdopters:0},cookie),id=created.data.id;
    await call('/projects/'+id+'/observations','PUT',[],cookie);
    const wait=async(jobId:string)=>{for(let i=0;i<300;i++){const job=await call('/jobs/'+jobId,'GET',undefined,cookie);if(job.data.status!=='running'){assert.equal(job.data.status,'complete',JSON.stringify(job.data));return job.data;}await new Promise(r=>setTimeout(r,30));}throw Error('Timed out');};
    const researched=await call('/projects/'+id+'/research','POST',{mode:'live'},cookie,crypto.randomUUID());await wait(researched.data.id);
    const prepared=(await call('/projects/'+id,'GET',undefined,cookie)).data;assert.equal(prepared.params.p,.009);assert.equal(prepared.params.q,(research.qRange[0]+research.qRange[1])/2);assert.equal(prepared.params.topology,'random');assert.equal(prepared.currentResultId,null);
    const params={...prepared.params,n:100,repetitions:3},key=crypto.randomUUID(),request={params,analysisRevision:prepared.analysisRevision};
    const calculation=await call('/projects/'+id+'/simulate','POST',request,cookie,key);assert.equal(calculation.response.status,202);const done=await wait(calculation.data.id);
    const duplicate=await call('/projects/'+id+'/simulate','POST',request,cookie,key);assert.equal(duplicate.data.id,calculation.data.id);
    assert.equal((await call('/jobs/'+done.id,'GET',undefined,otherCookie)).response.status,404);
    const saved=(await call('/projects/'+id,'GET',undefined,cookie)).data,result=saved.history[0],baseline=result.scenarios.find((s:{id:string})=>s.id==='baseline');assert.equal(saved.currentResultId,result.id);assert.equal(result.analysisRevision,saved.analysisRevision);assert.equal(done.representative.params.p,.009);assert.equal(done.representative.seed,baseline.runs[0].seed);assert.deepEqual(done.representative.frames.map((f:{statistics:unknown})=>f.statistics),baseline.runs[0].series);
    const original=JSON.stringify(result);const rerun=await call('/projects/'+id+'/research','POST',{mode:'live'},cookie,crypto.randomUUID());await wait(rerun.data.id);const fresh=(await call('/projects/'+id,'GET',undefined,cookie)).data;assert.equal(fresh.currentResultId,null);assert(fresh.analysisRevision>saved.analysisRevision);assert.equal(JSON.stringify(fresh.history[0]),original);
    const stale=await call('/projects/'+id+'/simulate','POST',request,cookie,crypto.randomUUID());assert.equal(stale.response.status,409);
    await call('/projects/'+id,'PUT',{...fresh.company,name:'Updated campus business'},cookie);const changed=(await call('/projects/'+id,'GET',undefined,cookie)).data;assert.equal(changed.currentResultId,null);assert.equal(changed.research,null);assert.equal(changed.history[0].context.company.name,'CampusBite');
    const report=await call('/projects/'+id+'/results/'+result.id+'/report','GET',undefined,cookie);assert.equal(report.response.status,200);assert(report.response.headers.get('content-disposition')?.includes('CampusBite'));assert.equal(report.data.subarray(0,5).toString(),'%PDF-');
    assert.equal((await call('/projects/'+id+'/results/'+result.id+'/report','GET',undefined,otherCookie)).response.status,404);
    assert.equal((await call('/projects/'+id+'/results/'+result.id+'/recommendations','POST',{},cookie,crypto.randomUUID())).response.status,409);
  }finally{await new Promise<void>((r,e)=>server.close(error=>error?e(error):r()));store.close();rmSync(directory,{recursive:true,force:true});}
});
