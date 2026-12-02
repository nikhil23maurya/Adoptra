import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../server/app.ts';
import {blankCompany} from '../src/core/types.ts';
import {decisionSchema} from '../src/core/decision.ts';
test('automatic business execution, exact decision context, immutable budget revisions, ownership and report export',async()=>{
  const directory=mkdtempSync(join(tmpdir(),'adoptra-decision-api-')),origin='http://127.0.0.1:4336';
  const {app,store}=createApp({origin,directory,secure:false,sessionCookieName:'decision_api_test',model:'test',web:false}),server=app.listen(4336,'127.0.0.1');await new Promise<void>(r=>server.on('listening',r));let cookie='';
  const call=async(path:string,method='GET',body?:unknown,owner=cookie,key?:string)=>{const r=await fetch(origin+'/api'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:owner,...(key?{'Idempotency-Key':key}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {response:r,data:r.headers.get('content-type')?.includes('pdf')?Buffer.from(await r.arrayBuffer()):await r.json()};};
  const wait=async(id:string)=>{for(let i=0;i<100;i++){const job=(await call('/jobs/'+id)).data;if(job.status!=='running'){assert.equal(job.status,'complete',job.error);return job;}await new Promise(r=>setTimeout(r,50));}throw Error('Operation timed out');};
  try{
    const user=await call('/auth/signup','POST',{name:'Decision QA',email:'decision@example.invalid',password:'decision-api-test-2026'});cookie=user.response.headers.get('set-cookie')!.split(';')[0];
    const other=await call('/auth/signup','POST',{name:'Other owner',email:'decision-other@example.invalid',password:'decision-api-test-2026'}),otherCookie=other.response.headers.get('set-cookie')!.split(';')[0];
    const decision=decisionSchema.parse({objective:'first',budgetMinor:50000000,currency:'INR',horizonWeeks:4,targetCustomers:1000,targetKind:'paying',priceMinor:249900});
    const created=await call('/projects','POST',{...blankCompany,name:'CampusBite',product:'Affordable meal subscriptions',description:'A fictional Delhi NCR college meal subscription startup.',audience:'College students in Delhi NCR',geography:'Delhi NCR',marketBasis:'placeholder',decision}),id=created.data.id;
    assert.deepEqual(created.data.decision,decision);await call('/projects/'+id+'/observations','PUT',[]);const research=await call('/projects/'+id+'/research','POST',{mode:'sample'},cookie,crypto.randomUUID());await wait(research.data.id);const prepared=(await call('/projects/'+id)).data;assert.equal(prepared.params.weeks,4);
    const started=await call('/projects/'+id+'/simulate','POST',{params:{...prepared.params,n:64,degree:4,repetitions:2},analysisRevision:prepared.analysisRevision,mode:'business'},cookie,crypto.randomUUID());assert.equal(started.response.status,202);assert.equal(started.data.businessFlow,true);assert(started.data.laboratory);
    const complete=await wait(started.data.id);assert.equal(complete.representative.frames.length,5);assert(complete.representative.complete);assert.equal(complete.progress,22);
    const saved=(await call('/projects/'+id)).data,result=saved.history[0],plan=result.budgetPlans[0];assert.deepEqual(result.context.decision,decision);assert.equal(plan.inputs.budgetMinor,50000000);assert.equal(plan.estimates.length,0);assert.equal(plan.activities.reduce((sum:number,a:{amountMinor:number})=>sum+a.amountMinor,0),50000000);
    const request={planId:plan.id,totalMinor:50000000,activities:plan.activities.map((a:{id:string;amountMinor:number})=>({id:a.id,amountMinor:a.amountMinor,locked:false}))};
    assert.equal((await call(`/projects/${id}/results/${result.id}/budget-plans`,'POST',request,otherCookie)).response.status,404);
    const updated=await call(`/projects/${id}/results/${result.id}/budget-plans`,'POST',request);assert.equal(updated.response.status,200);const after=(await call('/projects/'+id)).data;assert.equal(after.history[0].budgetPlans.length,2);assert.deepEqual(after.history[0].budgetPlans[0],plan);assert.deepEqual(after.history[0].scenarios,result.scenarios);
    assert.equal((await call(`/projects/${id}/results/${result.id}/budget-plans`,'POST',request)).response.status,409);
    const bad={...request,planId:updated.data.id,activities:request.activities.map((a:{amountMinor:number},i:number)=>i===0?{...a,amountMinor:50000001}:a)};assert.equal((await call(`/projects/${id}/results/${result.id}/budget-plans`,'POST',bad)).response.status,400);
    const pdf=await call(`/projects/${id}/results/${result.id}/report`);assert.equal(pdf.response.status,200);const {PDFParse}=await import('pdf-parse'),parser=new PDFParse({data:pdf.data}),text=(await parser.getText()).text;await parser.destroy();assert(text.includes('INR 5,00,000.00'));assert(text.includes(updated.data.id));assert(text.includes('Paying conversion is unknown'));
    assert.equal((await call(`/projects/${id}/results/${result.id}/budget-plans`,'POST',{...request,planId:updated.data.id})).response.status,409);
    const changed=await call('/projects/'+id+'/decision-inputs','PUT',{...decision,budgetMinor:30000000});assert.equal(changed.response.status,200);assert.equal(changed.data.currentResultId,null);assert.deepEqual(changed.data.history[0].context.decision,decision);
  }finally{await new Promise<void>(r=>server.close(()=>r()));store.close();rmSync(directory,{recursive:true,force:true});}
});
