import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execute,simulate,defaultParams} from '../src/core/simulation.ts';
import {applySimulationEvent,streamedPopulation,type SimulationEvent,type SimulationSnapshot} from '../src/core/simulation-events.ts';
import {strategyDecision,strategyLabels} from '../src/core/strategy-policy.ts';
import {analysisRevision,invalidateAnalysis,currentResult,selectedResult} from '../src/core/analysis.ts';
import {verifyCompletedExperiment} from '../src/core/experiment-integrity.ts';
import {newProject} from '../server/demo.ts';
import {sampleResearch,recommend} from '../server/research.ts';
import {blankCompany,type Results} from '../src/core/types.ts';
import {growthPlan} from '../src/business.ts';
export const campusBite={...blankCompany,name:'CampusBite',product:'Pre-order meals from campus canteens',description:'A fictional pre-launch meal ordering service used for regression testing.',audience:'College students between lectures',geography:'Bengaluru college campuses',problem:'Students wait in long canteen queues between lectures',channels:'College societies and canteen partners',marketBasis:'provided' as const,existingAdoptersBasis:'provided' as const,existingAdopters:0};
const small={...defaultParams,n:100,degree:4,weeks:12,repetitions:3,p:.013,q:.19,initial:0};
function completed(){const project=newProject(campusBite);project.reviewed=true;project.research=sampleResearch(campusBite);const result=execute(small);result.context=structuredClone({company:project.company,research:project.research,calibration:project.calibration,documents:project.documents,observations:project.observations});result.analysisRevision=analysisRevision(project);project.history=[result];project.currentResultId=result.id;return {project,result};}

test('weekly observations preserve the original seeded engine and reconcile every full-population state',()=>{
  for(const topology of ['random','small-world','scale-free','fully-mixed'] as const){
    const params={...small,topology},events:SimulationEvent[]=[],run=simulate(params,2026,'random',true,undefined,0,{experimentId:'test-run',observe:e=>events.push(structuredClone(e))});
    assert.deepEqual(run,simulate(params,2026,'random',true));let snapshot:SimulationSnapshot|undefined;
    for(const event of events){snapshot=applySimulationEvent(snapshot,event);const population=streamedPopulation(snapshot);for(const frame of snapshot.frames){const counts=population.run.agents!.adoptionWeek.filter(w=>w>=0&&w<=frame.week).length;assert.equal(counts,frame.statistics.cumulative);}}
    assert(snapshot?.complete);assert.deepEqual(streamedPopulation(snapshot!).run.series,run.series);assert.deepEqual(streamedPopulation(snapshot!).run.agents,run.agents);
  }
});
test('reviewed parameters reach the representative run that belongs to the repeated ensemble',()=>{
  const events:SimulationEvent[]=[],progress:number[]=[];const result=execute(small,[.005,.02],[.1,.3],(i)=>progress.push(i),{experimentId:'experiment-id',observe:e=>events.push(structuredClone(e))});
  const init=events[0];assert.equal(init.type,'population');if(init.type!=='population')throw Error('missing initialization');assert.deepEqual(init.params,small);assert.equal(init.seed,small.seed);
  const snapshot=events.reduce<SimulationSnapshot|undefined>((p,e)=>applySimulationEvent(p,e),undefined)!,representative=streamedPopulation(snapshot).run,baseline=result.scenarios.find(s=>s.id==='baseline')!;
  assert.equal(result.id,'experiment-id');assert.deepEqual(representative.series,baseline.runs[0].series);assert.deepEqual(representative.agents,baseline.runs[0].agents);assert.equal(baseline.runs.length,small.repetitions);assert.equal(progress.at(-1),33);assert.deepEqual(progress,Array.from({length:33},(_,i)=>i+1));
});
test('stream protocol rejects mixed experiments, repeated agents and inconsistent counts',()=>{
  const events:SimulationEvent[]=[];simulate(small,2026,'random',true,undefined,0,{experimentId:'protocol',observe:e=>events.push(structuredClone(e))});const initial=applySimulationEvent(undefined,events[0]);const week=events.find(e=>e.type==='week'&&e.changes.length)!;
  assert.throws(()=>applySimulationEvent(initial,{...events[1],experimentId:'other'}),/does not belong/);
  if(week.type!=='week')throw Error('missing week');let preceding=initial;for(const event of events.slice(1)){if(event===week)break;preceding=applySimulationEvent(preceding,event);}
  assert.throws(()=>applySimulationEvent(preceding,{...week,changes:[week.changes[0],week.changes[0]]}),/repeated agent/);
  assert.throws(()=>applySimulationEvent(preceding,{...week,statistics:{...week.statistics,cumulative:999}}),/reconcile/);
});
test('large-population event buffers contain bounded irreversible changes without fake timing',()=>{
  let snapshot:SimulationSnapshot|undefined;const params={...small,n:10000,weeks:4};simulate(params,2026,'random',true,undefined,0,{experimentId:'large',observe:e=>{snapshot=applySimulationEvent(snapshot,e);}});
  assert(snapshot?.complete);assert.equal(snapshot!.graph.length,10000);assert(snapshot!.frames.reduce((sum,f)=>sum+f.changes.length,0)<=10000);assert(JSON.stringify(snapshot).length<3*1024*1024);
});
test('input revision changes invalidate the current association and preserve immutable historical context',()=>{
  const {project,result}=completed(),original=JSON.stringify(result);assert.equal(currentResult(project)?.id,result.id);invalidateAnalysis(project);project.company={...project.company,name:'Changed business'};project.research=null;
  assert.equal(currentResult(project),null);assert.equal(selectedResult(project,'missing-id'),null);assert.equal(selectedResult(project,result.id)?.context?.company.name,'CampusBite');assert.equal(JSON.stringify(project.history[0]),original);
  const legacy={...project,analysisRevision:undefined,currentResultId:undefined};assert.equal(currentResult(legacy),null);
});
test('tied or ineffective interventions are never recommended merely because they exist',()=>{
  for(const params of [{...small,p:0,q:0,seeds:0},{...small,p:1,q:0,seeds:0}]){const result=execute(params);assert.equal(strategyDecision(result.scenarios).candidate,null);assert.match(result.recommendations.findings[2],/No intervention clearly improved/);assert.match(growthPlan(newProject(campusBite),result)[1].why,/No intervention/);}
  assert.match(strategyLabels.combined,/Advertising.*recommendations.*well-connected/);
});
test('fast conditional timing with fewer reached runs cannot displace a stronger baseline',()=>{
  const result=execute({...small,p:.1,q:.5,weeks:26}),baseline=result.scenarios.find(s=>s.id==='baseline')!,advertising=result.scenarios.find(s=>s.id==='advertising')!;advertising.milestones['50'].reached=1;advertising.runs.forEach((r,i)=>r.milestones['50']=i===0?1:null);
  assert(baseline.milestones['50'].reached>1);assert.notEqual(strategyDecision(result.scenarios).candidate?.id,'advertising');
});
test('report guards reject partial or mismatched results and preserve the selected context',()=>{
  const {project,result}=completed();verifyCompletedExperiment(result);project.company={...project.company,name:'Unrelated current company'};assert(growthPlan(project,result)[0].how.includes(campusBite.audience));assert(growthPlan(project,result)[0].how.includes(campusBite.geography));
  const incomplete=structuredClone(result);incomplete.scenarios[0].runs.pop();assert.throws(()=>verifyCompletedExperiment(incomplete),/incomplete/);
  const corrupt=structuredClone(result);corrupt.scenarios[0].series[1].mean++;assert.throws(()=>verifyCompletedExperiment(corrupt),/mean does not reconcile/);
});
test('AI interpretation receives the business, evidence and policy; fallback stays explicit and specific',async()=>{
  const {project,result}=completed(),fallback=growthPlan(project,result);let request:Record<string,unknown>|undefined;
  const actions=fallback.map(a=>({...a,title:'Test CampusBite with campus students',why:'The saved business research leaves customer demand uncertain.',how:'Invite students between lectures to try pre-ordering a canteen meal.',measure:['Students who order','Students who return'],success:'Students choose to use CampusBite again without prompting.',uncertainty:'Canteen operations and student willingness to switch remain uncertain.'}));
  const fetcher=async(_url:unknown,init?:RequestInit)=>{request=JSON.parse(String(init?.body));return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({findings:['Campus demand needs a practical test.'],strategies:['Use college societies for a small trial.'],nextSteps:['Measure repeat ordering.'],actions})}]}]});};
  const interpreted=await recommend(project,result,'test-key','test-model',fetcher as typeof fetch);assert.equal(interpreted.mode,'ai');assert.equal(interpreted.actions?.length,3);assert(String(request?.input).includes('Bengaluru'));assert(String(request?.input).includes('decision'));assert(String(request?.input).includes('research'));assert.deepEqual(interpreted.findings,result.recommendations.findings);
  assert(fallback[0].how.includes(campusBite.problem));assert(fallback[0].why.includes('pre-launch'));assert(!fallback[0].why.includes('measured demand exists'));
});
