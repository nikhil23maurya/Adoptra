import type {Params,Run,WeekData} from './types.ts';
import {populationLayout,type Population} from './population.ts';
export type AgentChange={id:number;state:1|2|3};
type Identity={experimentId:string;scenario:string;seed:number};
export type SimulationEvent=
  | (Identity&{type:'population';params:Params;graph:number[][];changes:AgentChange[];statistics:WeekData})
  | (Identity&{type:'week';week:number;changes:AgentChange[];statistics:WeekData})
  | (Identity&{type:'representative-complete';week:number});
export type SimulationSnapshot=Identity&{params:Params;graph:number[][];frames:{week:number;changes:AgentChange[];statistics:WeekData}[];complete:boolean};
export function applySimulationEvent(previous:SimulationSnapshot|undefined,event:SimulationEvent):SimulationSnapshot{
  if(event.type==='population'){
    if(previous||event.graph.length!==event.params.n||event.statistics.week!==0||event.changes.length!==event.params.initial||event.statistics.cumulative!==event.params.initial||event.changes.some(c=>c.state!==3))throw Error('Invalid population initialization.');
    validateChanges(event.changes,event.params.n,new Set());
    return {experimentId:event.experimentId,scenario:event.scenario,seed:event.seed,params:event.params,graph:event.graph,frames:[{week:0,changes:event.changes,statistics:event.statistics}],complete:false};
  }
  if(!previous||previous.experimentId!==event.experimentId||previous.seed!==event.seed||previous.scenario!==event.scenario||previous.complete)throw Error('Simulation event does not belong to this active experiment.');
  const last=previous.frames.at(-1)!;
  if(event.type==='representative-complete'){
    if(event.week!==previous.params.weeks||last.week!==event.week)throw Error('Representative run is incomplete.');
    return {...previous,complete:true};
  }
  const seen=new Set(previous.frames.flatMap(f=>f.changes.map(c=>c.id)));
  validateChanges(event.changes,previous.params.n,seen);
  if(event.week!==last.week+1||event.week>previous.params.weeks||event.statistics.week!==event.week||event.changes.some(c=>c.state===3)||event.statistics.newAdopters!==event.changes.length||event.statistics.cumulative!==last.statistics.cumulative+event.changes.length||event.statistics.external!==event.changes.filter(c=>c.state===1).length||event.statistics.peer!==event.changes.filter(c=>c.state===2).length||Math.abs(event.statistics.percentage-event.statistics.cumulative/previous.params.n*100)>1e-9)throw Error('Weekly agent changes do not reconcile.');
  return {...previous,frames:[...previous.frames,{week:event.week,changes:event.changes,statistics:event.statistics}]};
}
function validateChanges(changes:AgentChange[],n:number,seen:Set<number>){for(const c of changes){if(!Number.isInteger(c.id)||c.id<0||c.id>=n||![1,2,3].includes(c.state)||seen.has(c.id))throw Error('Invalid or repeated agent change.');seen.add(c.id);}}
export function streamedPopulation(snapshot:SimulationSnapshot,layout?:Pick<Population,'positions'|'groups'|'hubs'>):Population{
  const adoptionWeek=new Array<number>(snapshot.params.n).fill(-1),classification=new Array<number>(snapshot.params.n).fill(0);
  for(const frame of snapshot.frames)for(const change of frame.changes){adoptionWeek[change.id]=frame.week;classification[change.id]=change.state;}
  const series=snapshot.frames.map(f=>f.statistics),end=series.at(-1)!,milestones:Run['milestones']={};
  for(const threshold of ['25','50','75','90'])milestones[threshold]=series.find(s=>s.percentage>=Number(threshold))?.week??null;
  const graph=snapshot.graph,networkStats=snapshot.params.topology==='fully-mixed'?{meanDegree:snapshot.params.n-1,maxDegree:snapshot.params.n-1,isolated:0}:{meanDegree:graph.reduce((sum,g)=>sum+g.length,0)/graph.length,maxDegree:Math.max(...graph.map(g=>g.length)),isolated:graph.filter(g=>!g.length).length};
  const run:Run={seed:snapshot.seed,series,milestones,final:end.percentage,external:series.reduce((sum,s)=>sum+s.external,0),peer:series.reduce((sum,s)=>sum+s.peer,0),agents:{adoptionWeek,classification},networkStats};
  // A caller may pass a full previous Population. Carry over geometry only.
  const geometry=layout?{positions:layout.positions,groups:layout.groups,hubs:layout.hubs}:populationLayout(graph,snapshot.params,snapshot.seed);
  return {params:snapshot.params,graph,run,...geometry};
}
