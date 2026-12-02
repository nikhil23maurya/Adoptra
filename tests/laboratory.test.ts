import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../server/app.ts';
import {simulationSession,simulate,execute,scenarioConfigurations,defaultParams} from '../src/core/simulation.ts';
import {applySimulationEvent,streamedPopulation,type SimulationSnapshot} from '../src/core/simulation-events.ts';
import {blankCompany,type Params} from '../src/core/types.ts';
import {strategyDecision} from '../src/core/strategy-policy.ts';
import type {Job} from '../src/core/activity.ts';

test('one-week kernel stepping preserves all 24 original seeded runs and forbids partial finalization',()=>{
  const fixtures=JSON.parse(readFileSync(new URL('./fixtures/physics-before-overhaul.json',import.meta.url),'utf8')) as {params:Params;seed:number;seeding:'random'|'hub';baselineInitial:number}[];
  for(const f of fixtures){let snapshot:SimulationSnapshot|undefined;const session=simulationSession(f.params,f.seed,f.seeding,true,undefined,f.baselineInitial,{experimentId:'stepped',observe:e=>{snapshot=applySimulationEvent(snapshot,e);}});assert.equal(session.week,0);assert.throws(()=>session.result(),/incomplete/);for(let w=1;w<=f.params.weeks;w++){assert(session.step());assert.equal(session.week,w);assert.equal(snapshot!.frames.at(-1)!.week,w);}assert.equal(session.step(),false);assert.deepEqual(session.result(),simulate(f.params,f.seed,f.seeding,true,undefined,f.baselineInitial));assert.deepEqual(streamedPopulation(snapshot!).run.agents,session.result().agents);}
});
test('every intervention representative is reused exactly once without modifying the organic comparison',()=>{
  const params={...defaultParams,n:60,degree:4,weeks:6,repetitions:3,p:.011,q:.21};
  const automatic=execute(params);
  for(const c of scenarioConfigurations(params).filter(c=>c.id in {baseline:1,advertising:1,referral:1,influencer:1,'random-seed':1,combined:1})){
    const representative=simulate(c.p,params.seed,c.seeding,true,undefined,params.initial),progress:number[]=[];
    const result=execute(params,undefined,undefined,i=>progress.push(i),undefined,{scenario:c.id,run:representative});
    assert.deepEqual(result.scenarios,automatic.scenarios);assert.deepEqual(result.params,params);assert.deepEqual(result.scenarios.find(s=>s.id===c.id)!.runs[0],representative);assert.deepEqual(progress,Array.from({length:33},(_,i)=>i+1));
  }
});
test('cached geometry never overwrites new streamed weekly states or aggregate counts',()=>{
  let snapshot:SimulationSnapshot|undefined;
  const session=simulationSession({...defaultParams,n:50,degree:4,weeks:3},2026,'random',true,undefined,0,{experimentId:'layout-cache',observe:e=>{snapshot=applySimulationEvent(snapshot,e);}});
  const original=streamedPopulation(snapshot!);session.step();const next=streamedPopulation(snapshot!,original);
  assert.equal(next.run.series.at(-1)!.week,1);assert.equal(original.run.series.at(-1)!.week,0);assert.equal(next.positions,original.positions);
  assert.equal(next.run.agents!.classification.filter(s=>s>0).length,snapshot!.frames.at(-1)!.statistics.cumulative);
});
test('negligible improvements fail the practical policy and genuinely stronger outcomes can pass',()=>{
  const result=execute({...defaultParams,n:100,degree:4,weeks:12,repetitions:3,p:.015,q:.13});
  const base=result.scenarios.find(s=>s.id==='baseline')!,tiny=structuredClone(base);tiny.id='advertising';tiny.final+=.01;tiny.series.at(-1)!.mean+=.01;
  assert.equal(strategyDecision([base,tiny]).candidate,null);tiny.final=base.final+5;tiny.series.at(-1)!.mean=tiny.final;assert.equal(strategyDecision([base,tiny]).candidate?.id,'advertising');
});
test('API controls pause computation, step exactly once, reset safely, reconnect, enforce ownership and retain ensemble integrity',async()=>{
  const directory=mkdtempSync(join(tmpdir(),'adoptra-lab-v2-')),origin='http://127.0.0.1:4334';
  const {app,store}=createApp({origin,directory,secure:false,sessionCookieName:'adoptra_v2_test',model:'test',web:false}),server=app.listen(4334,'127.0.0.1');await new Promise<void>(r=>server.on('listening',r));
  let cookie='';
  const call=async(path:string,method='GET',body?:unknown,override=cookie,key?:string)=>{const response=await fetch(origin+'/api'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:override,...(key?{'Idempotency-Key':key}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {response,data:await response.json()};};
  const wait=async(id:string,predicate:(job:Job)=>boolean)=>{for(let i=0;i<100;i++){const {data}=await call('/jobs/'+id);if(predicate(data))return data as Job;await new Promise(r=>setTimeout(r,40));}throw Error('Laboratory state timed out');};
  try{
    const user=await call('/auth/signup','POST',{name:'Lab QA',email:'lab@example.invalid',password:'laboratory-test-password-2026'});cookie=user.response.headers.get('set-cookie')!.split(';')[0];assert(cookie.startsWith('adoptra_v2_test='));
    assert.equal((await call('/auth/me','GET',undefined,cookie.replace('adoptra_v2_test','diffra_session'))).response.status,401);
    const other=await call('/auth/signup','POST',{name:'Other QA',email:'lab-other@example.invalid',password:'laboratory-test-password-2026'}),otherCookie=other.response.headers.get('set-cookie')!.split(';')[0];
    const created=await call('/projects','POST',{...blankCompany,name:'CampusBite',product:'Affordable meal subscriptions',description:'A fictional pre-launch meal subscription for Delhi NCR college students.',audience:'Delhi NCR college students',geography:'Delhi NCR',market:10000,marketBasis:'placeholder',existingAdopters:0}),id=created.data.id;
    await call(`/projects/${id}/observations`,'PUT',[]);const research=await call(`/projects/${id}/research`,'POST',{mode:'sample'},cookie,crypto.randomUUID());await wait(research.data.id,j=>j.status==='complete');
    const p=(await call(`/projects/${id}`)).data,params={...p.params,n:64,degree:4,weeks:8,repetitions:3,p:.009,q:.17},key=crypto.randomUUID(),request={params,analysisRevision:p.analysisRevision,mode:'laboratory',scenario:'referral'};
    const started=await call(`/projects/${id}/simulate`,'POST',request,cookie,key);assert.equal(started.response.status,202);const jobId=started.data.id;
    let job=await wait(jobId,j=>!!j.representative&&j.laboratory?.state==='paused');assert.equal(job.representative!.params.q,params.q*params.referral);assert.equal(job.representative!.frames.length,1);
    const duplicate=await call(`/projects/${id}/simulate`,'POST',request,cookie,key);assert.equal(duplicate.data.id,jobId);
    const control=(command:string,delay?:number,expected=job.experimentId)=>call(`/jobs/${jobId}/control`,'POST',{command,delay,experimentId:expected});
    assert.equal((await call(`/jobs/${jobId}/control`,'POST',{command:'step',experimentId:job.experimentId},otherCookie)).response.status,404);
    assert.equal((await control('compare')).response.status,409);assert.equal((await control('speed',0)).response.status,400);
    await control('speed',50);await control('resume');await wait(jobId,j=>(j.representative?.frames.at(-1)?.week??0)>=2);
    job=(await control('pause')).data;const pausedWeek=job.representative!.frames.at(-1)!.week;await new Promise(r=>setTimeout(r,180));assert.equal((await call('/jobs/'+jobId)).data.representative.frames.at(-1).week,pausedWeek);
    const stepped=(await control('step')).data;assert.equal(stepped.representative.frames.at(-1).week,pausedWeek+1);assert.equal(stepped.laboratory.state,'paused');
    const oldId=job.experimentId;job=(await control('reset')).data;assert.notEqual(job.experimentId,oldId);assert.equal(job.representative!.frames.length,1);assert.equal((await control('step',undefined,oldId)).response.status,409);
    assert.equal((await call(`/projects/${id}`)).data.history.length,0);
    await control('resume');job=await wait(jobId,j=>j.laboratory?.state==='representative-complete');assert(job.representative?.complete);
    const actual=streamedPopulation(job.representative!).run;await control('compare');job=await wait(jobId,j=>j.status!=='running');assert.equal(job.status,'complete',job.error);assert.equal(job.progress,33);
    const saved=(await call(`/projects/${id}`)).data,result=saved.history[0];assert.deepEqual(result.params,params);assert.deepEqual(result.scenarios.find((s:{id:string})=>s.id==='referral').runs[0].series,actual.series);assert.deepEqual(result.scenarios.find((s:{id:string})=>s.id==='referral').runs[0].agents,actual.agents);assert.deepEqual(result.scenarios.find((s:{id:string})=>s.id==='baseline').runs[0],simulate(params,params.seed,'random',true));
    const previous=JSON.stringify(result),next=await call(`/projects/${id}/simulate`,'POST',{params:{...params,p:.02,seed:params.seed+1},analysisRevision:saved.analysisRevision,mode:'laboratory',scenario:'baseline'},cookie,crypto.randomUUID());assert.equal(next.response.status,202);const nextJob=await wait(next.data.id,j=>!!j.representative);assert.equal(nextJob.representative!.params.p,.02);assert.equal(nextJob.representative!.seed,params.seed+1);await call('/jobs/'+nextJob.id+'/cancel','POST',{});assert.equal((await call(`/projects/${id}`)).data.history.length,1);assert.equal(JSON.stringify((await call(`/projects/${id}`)).data.history[0]),previous);
    await call('/auth/logout','POST',{});assert.equal((await call('/auth/me')).response.status,401);
  }finally{await new Promise<void>(r=>server.close(()=>r()));store.close();rmSync(directory,{recursive:true,force:true});}
});
