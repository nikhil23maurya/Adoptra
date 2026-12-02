import { z } from 'zod';
import { defaultParams, type Params, type Run, type Scenario, type Results } from './types.ts';
import type {Ensemble} from './activity.ts';
import type {SimulationEvent} from './simulation-events.ts';
import {strategyDecision,strategyLabels} from './strategy-policy.ts';
export const paramsSchema = z.object({
  p: z.number().finite().min(0).max(1), q: z.number().finite().min(0).max(1),
  n: z.number().int().min(20).max(10000), market: z.number().int().min(1).max(1e10),
  initial: z.number().int().min(0), topology: z.enum(['random','small-world','scale-free','fully-mixed']),
  degree: z.number().int().min(0).max(50), weeks: z.number().int().min(1).max(156),
  repetitions: z.number().int().min(1).max(100), seed: z.number().int().min(0).max(4294967295),
  interval: z.number().int().min(1).max(52), advertising: z.number().min(1).max(5),
  referral: z.number().min(1).max(5), seeds: z.number().int().min(0)
}).superRefine((v,ctx) => {
  if (v.initial > v.n || v.seeds > v.n) ctx.addIssue({code:'custom',message:'Initial adopters and seeds cannot exceed the population.'});
  if (v.degree >= v.n) ctx.addIssue({code:'custom',message:'Connectivity must be lower than population.'});
  if (v.topology === 'small-world' && v.degree % 2) ctx.addIssue({code:'custom',message:'Small-world connectivity must be even.'});
  if (v.n * v.weeks * v.repetitions * Math.max(1,v.degree) > 240e6) ctx.addIssue({code:'custom',message:'Reduce population, weeks, repetitions or connectivity: this job exceeds the compute budget.'});
});
export function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function network(p: Params, seed: number): number[][] {
  const random = rng(seed), graph = Array.from({length:p.n},()=>new Set<number>());
  const add = (a:number,b:number) => { if(a!==b) {graph[a].add(b);graph[b].add(a);} };
  if (p.topology === 'fully-mixed' || p.degree === 0) return graph.map(s=>[...s]);
  if (p.topology === 'random') {
    // Geometric skipping samples G(n, probability) without scanning every pair.
    const probability = p.degree / (p.n-1), log = Math.log(1-probability);
    let v=1,w=-1;
    while(v<p.n) { w += 1+Math.floor(Math.log(1-random())/log); while(w>=v && v<p.n) {w-=v;v++;} if(v<p.n) add(v,w); }
  } else if(p.topology==='small-world') {
    const k = p.degree/2;
    for(let i=0;i<p.n;i++) for(let d=1;d<=k;d++) add(i,(i+d)%p.n);
    for(let i=0;i<p.n;i++) for(let d=1;d<=k;d++) if(random()<.1) {
      const old=(i+d)%p.n; let next=Math.floor(random()*p.n), tries=0;
      while((next===i||graph[i].has(next)) && tries++<p.n) next=Math.floor(random()*p.n);
      if(next!==i&&!graph[i].has(next)) {graph[i].delete(old);graph[old].delete(i);add(i,next);}
    }
  } else {
    // Barabasi-Albert preferential attachment; degree urn gives O(N*k) sampling.
    const m=Math.max(1,Math.floor(p.degree/2)), start=Math.min(p.n,m+1), urn:number[]=[];
    for(let i=0;i<start;i++) for(let j=0;j<i;j++) {add(i,j);urn.push(i,j);}
    for(let i=start;i<p.n;i++) {const chosen=new Set<number>();while(chosen.size<Math.min(m,i)) chosen.add(urn[Math.floor(random()*urn.length)]);for(const j of chosen){add(i,j);urn.push(i,j);}}
  }
  return graph.map(s=>[...s]);
}
export type ObservationSink={experimentId:string;scenario?:string;observe:(event:SimulationEvent)=>void};
/** The automatic engine and interactive worker advance this same synchronous kernel. */
export function simulationSession(p: Params, seed: number, seeding: 'random'|'hub'='random', trace=false, suppliedGraph?: number[][], baselineInitial=0,observation?:ObservationSink) {
  const graph=suppliedGraph??network(p,seed ^ 0x93ab2), decisions=rng(seed ^ 0xc42f9), seedRandom=rng(seed ^ 0x783fa);
  const state = new Uint8Array(p.n); // 0 non-adopter, 1 external, 2 peer, 3 seed
  const adoptionWeek=trace?new Int16Array(p.n).fill(-1):undefined;
  const ids=Array.from({length:p.n},(_,i)=>i);
  for(let i=ids.length-1;i>0;i--) {const j=Math.floor(seedRandom()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
  if(seeding==='hub') {const existing=ids.slice(0,Math.min(baselineInitial,p.initial));const existingSet=new Set(existing);ids.splice(0,ids.length,...existing,...ids.filter(i=>!existingSet.has(i)).sort((a,b)=>graph[b].length-graph[a].length||a-b));}
  for(let i=0;i<p.initial;i++) state[ids[i]]=3;
  if(adoptionWeek)for(let i=0;i<p.initial;i++)adoptionWeek[ids[i]]=0;
  let count=p.initial, external=0,peer=0;
  const milestones:Record<string,number|null>={'25':null,'50':null,'75':null,'90':null};
  const check=(week:number)=> {for(const key of Object.keys(milestones)) if(milestones[key]===null&&count/p.n>=Number(key)/100) milestones[key]=week;};
  check(0);
  const series:Run['series']=[{week:0,newAdopters:0,cumulative:count,percentage:count/p.n*100,external:0,peer:0}];
  const identity={experimentId:observation?.experimentId??'',scenario:observation?.scenario??'baseline',seed};
  observation?.observe({type:'population',...identity,params:p,graph,changes:ids.slice(0,p.initial).map(id=>({id,state:3})),statistics:series[0]});
  const subset=Math.min(p.n,240), frames:number[][]=trace?[Array.from(state.slice(0,subset))]:[];
  let week=0;
  const step=()=>{
    if(week>=p.weeks)return false;
    week++;
    const next:number[]=[], causes:number[]=[]; let ext=0, social=0;
    for(let i=0;i<p.n;i++) {
      // Consume one decision uniform for every agent each tick, aligning strategies.
      const u=decisions(); if(state[i])continue;
      const neighbors=graph[i]; let fraction=0;
      if(p.topology==='fully-mixed') fraction=count/p.n;
      else if(neighbors.length) {let adopted=0;for(const j of neighbors)if(state[j])adopted++;fraction=adopted/neighbors.length;}
      const probability=Math.min(1,Math.max(0,p.p+p.q*fraction));
      if(u<probability) {next.push(i);if(u<Math.min(p.p,probability)) {causes.push(1);ext++;} else {causes.push(2);social++;}}
    }
    // All decisions read the previous state. Mutate only after all decisions.
    next.forEach((id,i)=>state[id]=causes[i]);
    if(adoptionWeek)for(const id of next)adoptionWeek[id]=week;
    count+=next.length;external+=ext;peer+=social;check(week);
    series.push({week,newAdopters:next.length,cumulative:count,percentage:count/p.n*100,external:ext,peer:social});
    observation?.observe({type:'week',...identity,week,changes:next.map((id,i)=>({id,state:causes[i] as 1|2})),statistics:series.at(-1)!});
    if(trace) frames.push(Array.from(state.slice(0,subset)));
    if(week===p.weeks)observation?.observe({type:'representative-complete',...identity,week});
    return true;
  };
  const result=():Run=>{
  if(week!==p.weeks)throw Error('Cannot finalize an incomplete representative simulation.');
  const edges:[number,number][]=[];
  if(trace) for(let i=0;i<subset;i++) for(const j of graph[i]) if(j<subset&&i<j&&edges.length<1600)edges.push([i,j]);
  const networkStats=p.topology==='fully-mixed'?{meanDegree:p.n-1,maxDegree:p.n-1,isolated:0}:{meanDegree:graph.reduce((s,g)=>s+g.length,0)/p.n,maxDegree:Math.max(...graph.map(g=>g.length)),isolated:graph.filter(g=>!g.length).length};
  return {seed,series,milestones,final:count/p.n*100,external,peer,networkStats,...(trace?{agents:{adoptionWeek:Array.from(adoptionWeek!),classification:Array.from(state)},trace:{frames,edges,degrees:graph.slice(0,subset).map(g=>g.length),population:p.n,subset}}:{})};
  };
  return {step,result,get week(){return week;},get complete(){return week===p.weeks;}};
}
export function simulate(p: Params, seed: number, seeding: 'random'|'hub'='random', trace=false, suppliedGraph?: number[][], baselineInitial=0,observation?:ObservationSink): Run {
  const session=simulationSession(p,seed,seeding,trace,suppliedGraph,baselineInitial,observation);
  while(session.step()){}return session.result();
}
function quantile(values:number[],q:number) {const a=[...values].sort((x,y)=>x-y);const index=(a.length-1)*q;const low=Math.floor(index);return a[low]+(a[Math.ceil(index)]-a[low])*(index-low);}
export function aggregate(id:string,label:string,p:Params,seeding:'random'|'hub',runs:Run[]):Scenario {
  const average=(a:number[])=>a.reduce((x,y)=>x+y,0)/a.length;
  const milestones:Scenario['milestones']={};
  for(const key of ['25','50','75','90']) {const reached=runs.map(r=>r.milestones[key]).filter((v):v is number=>v!==null);milestones[key]={mean:reached.length?average(reached):null,reached:reached.length,total:runs.length};}
  const series=Array.from({length:p.weeks+1},(_,week)=>{const values=runs.map(r=>r.series[week].percentage);return {week,mean:average(values),low:quantile(values,.1),high:quantile(values,.9),newAdopters:average(runs.map(r=>r.series[week].newAdopters))};});
  return {id,label,params:p,seeding,runs,series,final:average(runs.map(r=>r.final)),milestones,external:average(runs.map(r=>r.external)),peer:average(runs.map(r=>r.peer))};
}
export function scenarioConfigurations(p:Params,pRange:[number,number]=[p.p*.65,Math.min(1,p.p*1.4)],qRange:[number,number]=[p.q*.7,Math.min(1,p.q*1.2)]) {
  const configurations:{id:string;label:string;p:Params;seeding:'random'|'hub';network?:boolean}[]=[
    {id:'conservative',label:'Conservative',p:{...p,p:pRange[0],q:qRange[0]},seeding:'random'},
    {id:'baseline',label:'Organic baseline',p,seeding:'random'},
    {id:'optimistic',label:'Optimistic',p:{...p,p:pRange[1],q:qRange[1]},seeding:'random'},
    {id:'advertising',label:'Advertising',p:{...p,p:Math.min(1,p.p*p.advertising)},seeding:'random'},
    {id:'referral',label:'Referrals / cashback',p:{...p,q:Math.min(1,p.q*p.referral)},seeding:'random'},
    {id:'influencer',label:'Influencer seeding',p:{...p,initial:Math.min(p.n,p.initial+p.seeds)},seeding:'hub'},
    {id:'random-seed',label:'Random seeding',p:{...p,initial:Math.min(p.n,p.initial+p.seeds)},seeding:'random'},
    {id:'combined',label:'Advertising, recommendations and well-connected launch customers',p:{...p,p:Math.min(1,p.p*p.advertising),q:Math.min(1,p.q*p.referral),initial:Math.min(p.n,p.initial+p.seeds)},seeding:'hub'},
    ...(['random','small-world','scale-free','fully-mixed'] as const).filter(t=>t!==p.topology).map(t=>({id:t,label:t,p:{...p,topology:t,degree:t==='small-world'?Math.floor(p.degree/2)*2:p.degree},seeding:'random' as const,network:true}))
  ];
  return configurations;
}
export function execute(p:Params,pRange:[number,number]=[p.p*.65,Math.min(1,p.p*1.4)],qRange:[number,number]=[p.q*.7,Math.min(1,p.q*1.2)],onProgress?:(current:number,total:number,label:string,ensemble?:Ensemble)=>void,observation?:ObservationSink,completedRepresentative?:{scenario:string;run:Run}):Results {
  paramsSchema.parse(p);
  const configurations=scenarioConfigurations(p,pRange,qRange);
  const scenarios:Scenario[]=[],networkComparisons:Scenario[]=[];let current=0;const total=configurations.length*p.repetitions;
  const representativeScenario=completedRepresentative?.scenario??'baseline',configuration=configurations.find(c=>c.id===representativeScenario);
  if(!configuration)throw Error('Unknown representative scenario.');
  const representative=completedRepresentative?.run??simulate(p,p.seed,'random',true,undefined,p.initial,observation);
  if(representative.seed!==p.seed||representative.series.length!==p.weeks+1||representative.series[0].cumulative!==configuration.p.initial)throw Error('Representative does not match the reviewed ensemble inputs.');
  current++;
  if(onProgress){const summary=aggregate(configuration.id,configuration.label,configuration.p,configuration.seeding,[representative]);onProgress(current,total,configuration.label,{id:configuration.id,label:configuration.label,completed:1,total:p.repetitions,series:summary.series.map(({week,mean,low,high})=>({week,mean,low,high})),latest:representative.series.map(w=>w.percentage),median50:representative.milestones['50'],reached50:representative.milestones['50']===null?0:1,final:summary.final});}
  for(const c of configurations) {
    const runs:Run[]=[];
    for(let repetition=0;repetition<p.repetitions;repetition++) {
      const seed=(p.seed+Math.imul(repetition,2654435761))>>>0;
      runs.push(c.id===representativeScenario&&repetition===0?representative:simulate(c.p,seed,c.seeding,repetition===0,undefined,p.initial));
      if(c.id===representativeScenario&&repetition===0)continue;
      if(onProgress){const summary=aggregate(c.id,c.label,c.p,c.seeding,runs);const thresholds=runs.map(r=>r.milestones['50']).filter((v):v is number=>v!==null).sort((a,b)=>a-b);const mid=(thresholds.length-1)/2;onProgress(++current,total,c.label,{id:c.id,label:c.label,completed:runs.length,total:p.repetitions,series:summary.series.map(({week,mean,low,high})=>({week,mean,low,high})),latest:runs.at(-1)!.series.map(w=>w.percentage),median50:thresholds.length?(thresholds[Math.floor(mid)]+thresholds[Math.ceil(mid)])/2:null,reached50:thresholds.length,final:summary.final});}else current++;
    }
    const s=aggregate(c.id,c.label,c.p,c.seeding,runs);if(c.network)networkComparisons.push(s);else scenarios.push(s);
  }
  networkComparisons.unshift(scenarios.find(s=>s.id==='baseline')!);
  const decision=strategyDecision(scenarios),baseline=decision.baseline,best=decision.candidate;
  return {...(completedRepresentative?{representativeScenario}:{}),id:observation?.experimentId??crypto.randomUUID(),createdAt:new Date().toISOString(),params:p,scenarios,networkComparisons,version:'diffra-abm-1.0',recommendations:{mode:'computed',findings:[`Organic baseline ends at ${baseline.final.toFixed(1)}% adoption after ${p.weeks} weeks.`,`${baseline.milestones['50'].reached} of ${p.repetitions} baseline runs reached 50% adoption.`,decision.explanation],strategies:[best?`Test ${strategyLabels[best.id]??best.label} with real customers before relying on assumed effects.`:'No intervention clearly improves the baseline. Learn how customers discover the product before expanding promotion.','Threshold timing excludes unreached runs. Compare attainment and final outcomes as well.','These scenarios compare adoption, not profit or statistically proven campaign effectiveness.'],nextSteps:['Collect weekly unique active-customer records.','Check reachable audience size and customer barriers.','Compare a small practical test against the original customer experience.']}};
}
export { defaultParams };
