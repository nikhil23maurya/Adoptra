import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {simulate,execute,defaultParams} from '../src/core/simulation.ts';
import {buildPopulation,agentState,inspectAgent} from '../src/core/population.ts';
import type {Params} from '../src/core/types.ts';
import type {Ensemble} from '../src/core/activity.ts';
const fixtures=JSON.parse(readFileSync(new URL('./fixtures/physics-before-overhaul.json',import.meta.url),'utf8')) as {params:Params;seed:number;seeding:'random'|'hub';baselineInitial:number;hash:string}[];
test('observation hooks preserve the pre-overhaul series, milestones, attribution and trace in 24 seeded cases',()=>{
  assert.equal(fixtures.length,24);
  for(const f of fixtures){const run=simulate(f.params,f.seed,f.seeding,true,undefined,f.baselineInitial);const hash=createHash('sha256').update(JSON.stringify({series:run.series,milestones:run.milestones,external:run.external,peer:run.peer,trace:run.trace})).digest('hex');assert.equal(hash,f.hash,f.params.topology+' '+f.seed+' '+f.seeding);}
});
test('complete agent states reconcile at every week across every topology and seeded strategy',()=>{
  for(const f of fixtures){const pop=buildPopulation(f.params,f.seed,f.seeding,f.baselineInitial);assert.equal(pop.positions.length,f.params.n);assert.equal(new Set(pop.positions.map(p=>p.join(','))).size,f.params.n);for(let week=0;week<=f.params.weeks;week++){const states=Array.from({length:f.params.n},(_,id)=>agentState(pop,id,week));assert.equal(states.filter(s=>s>0).length,pop.run.series[week].cumulative);assert.equal(states.filter(s=>s===3).length,f.params.initial);const independent=states.filter(s=>s===1).length,peer=states.filter(s=>s===2).length;assert.equal(independent+peer+f.params.initial,pop.run.series[week].cumulative);const sample=week%f.params.n,info=inspectAgent(pop,sample,week);if(info.state){assert.equal(info.probability,0);assert.equal(info.independent,0);assert.equal(info.peer,0);}else{const neighbors=pop.graph[sample],fraction=f.params.topology==='fully-mixed'?pop.run.series[week].cumulative/f.params.n:neighbors.length?neighbors.filter(i=>states[i]>0).length/neighbors.length:0;assert.equal(info.probability,Math.min(1,f.params.p+f.params.q*fraction));}assert.equal(info.degree,f.params.topology==='fully-mixed'?f.params.n-1:pop.graph[sample].length);}}
});
test('older saved populations replay only when their exact series is reproducible; inspection does not mutate runs',()=>{
  const f=fixtures[1],saved=simulate(f.params,f.seed,f.seeding,true,undefined,f.baselineInitial);delete saved.agents;const pop=buildPopulation(f.params,f.seed,f.seeding,f.baselineInitial,saved),before=JSON.stringify(pop.run);for(let id=0;id<f.params.n;id++)inspectAgent(pop,id,10);assert.equal(JSON.stringify(pop.run),before);saved.series[1].cumulative++;assert.throws(()=>buildPopulation(f.params,f.seed,f.seeding,f.baselineInitial,saved),/cannot be reproduced/);
});
test('partial ensembles report completed repetitions and reconcile to the final scenario',()=>{
  const events:Ensemble[]=[];let progress=0;const result=execute({...defaultParams,n:64,weeks:8,repetitions:3,degree:4},undefined,undefined,(current,total,_label,summary)=>{assert.equal(current,++progress);assert.equal(total,33);assert(summary);events.push(summary);assert(summary.completed<=summary.total);assert(summary.reached50<=summary.completed);assert.equal(summary.latest.length,9);});assert.equal(events.length,33);for(const scenario of [...result.scenarios,...result.networkComparisons.filter(s=>s.id!=='baseline')]){const last=events.filter(e=>e.id===scenario.id).at(-1)!;assert.equal(last.completed,3);assert.equal(last.final,scenario.final);assert.deepEqual(last.series,scenario.series.map(({week,mean,low,high})=>({week,mean,low,high})));}
});
