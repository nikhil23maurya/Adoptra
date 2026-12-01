import {network,simulate,rng,paramsSchema} from './simulation.ts';
import type {Params,Run} from './types.ts';
export type Population={run:Run;graph:number[][];positions:[number,number][];groups:number[];hubs:number[];params:Params};
export function populationLayout(graph:number[][],params:Params,seed:number){
  const n=params.n,random=rng(seed^0x536aac),positions:[number,number][]=new Array(n),groups=new Array<number>(n).fill(0);
  const hubs=params.topology==='scale-free'?Array.from({length:n},(_,i)=>i).sort((a,b)=>graph[b].length-graph[a].length||a-b).slice(0,Math.min(8,Math.max(3,Math.round(Math.sqrt(n)/5)))):[];
  if(hubs.length){groups.fill(-1);const queue:number[]=[];hubs.forEach((id,g)=>{groups[id]=g;queue.push(id);});for(let head=0;head<queue.length;head++)for(const neighbor of graph[queue[head]])if(groups[neighbor]<0){groups[neighbor]=groups[queue[head]];queue.push(neighbor);}const members=Array.from({length:hubs.length},()=>[] as number[]);groups.forEach((group,id)=>members[Math.max(0,group)].push(id));members.forEach((ids,g)=>{const sorted=[hubs[g],...ids.filter(i=>i!==hubs[g])];sorted.forEach((id,index)=>{const angle=index*2.399963,radius=Math.sqrt(index)*.64;positions[id]=[(g%3)*16+Math.cos(angle)*radius,Math.floor(g/3)*17+Math.sin(angle)*radius];});});}
  else if(params.topology==='small-world'){const count=Math.ceil(n/64),radius=Math.max(8,Math.sqrt(count)*5.8);for(let id=0;id<n;id++){const g=Math.floor(id/64),local=id%64,angle=g/count*Math.PI*2;groups[id]=g;positions[id]=[Math.cos(angle)*radius+(local%8-3.5)*1.15,Math.sin(angle)*radius+(Math.floor(local/8)-3.5)*1.15];}}
  else{const side=Math.ceil(Math.sqrt(n)),order=Array.from({length:n},(_,i)=>i);if(params.topology==='random')for(let i=n-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}order.forEach((id,index)=>positions[id]=[(index%side)*1.2+(random()-.5)*.16,Math.floor(index/side)*1.2+(random()-.5)*.16]);}
  return {positions,groups,hubs:hubs.length?hubs:params.topology==='fully-mixed'?[]:Array.from({length:n},(_,i)=>i).filter(i=>graph[i].length>0).sort((a,b)=>graph[b].length-graph[a].length||a-b).slice(0,8)};
}
export function buildPopulation(params:Params,seed:number,seeding:'random'|'hub'='random',baselineInitial=0,saved?:Run):Population{
  paramsSchema.parse(params);const graph=network(params,seed^0x93ab2),run=saved?.agents?saved:simulate(params,seed,seeding,true,graph,baselineInitial);
  if(saved&&!saved.agents&&JSON.stringify(run.series)!==JSON.stringify(saved.series))throw Error('This saved run cannot be reproduced by the current engine. Its original results are preserved.');
  if(!run.agents||run.agents.adoptionWeek.length!==params.n||run.agents.classification.length!==params.n)throw Error('Complete agent state is unavailable.');
  return {run,graph,params,...populationLayout(graph,params,seed)};
}
export function agentState(population:Population,id:number,week:number){const data=population.run.agents!;return data.adoptionWeek[id]>=0&&data.adoptionWeek[id]<=week?data.classification[id]:0;}
export function inspectAgent(population:Population,id:number,week:number){
  const {params,graph,run}=population;if(id<0||id>=params.n)throw Error('Agent identifier is outside the population.');const state=agentState(population,id,week),adoptionWeek=run.agents!.adoptionWeek[id],neighbors=graph[id];
  const adoptedNeighbors=params.topology==='fully-mixed'?run.series[week].cumulative-(state?1:0):neighbors.filter(i=>agentState(population,i,week)>0).length;
  const fraction=params.topology==='fully-mixed'?run.series[week].cumulative/params.n:neighbors.length?adoptedNeighbors/neighbors.length:0,potential=Math.min(1,Math.max(0,params.p+params.q*fraction));
  return {id,state,adoptionWeek,degree:params.topology==='fully-mixed'?params.n-1:neighbors.length,adoptedNeighbors,independent:state?0:params.p,peer:state?0:Math.max(0,potential-params.p),probability:state?0:potential,rawPeer:params.q*fraction,fraction};
}
