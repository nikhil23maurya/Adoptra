import type {Results} from './types.ts';
export function verifyCompletedExperiment(result:Results){
  if(!result.context?.research||!result.scenarios.some(s=>s.id==='baseline'))throw Error('The completed experiment context is unavailable.');
  for(const scenario of [...result.scenarios,...result.networkComparisons]){
    if(scenario.runs.length!==result.params.repetitions||scenario.series.length!==result.params.weeks+1)throw Error('The experiment is incomplete.');
    if(new Set(scenario.runs.map(r=>r.seed)).size!==scenario.runs.length)throw Error('Repeated runs need distinct seeds.');
    for(const run of scenario.runs){if(run.series.length!==result.params.weeks+1||run.series.at(-1)!.percentage!==run.final)throw Error('The recorded run is incomplete.');for(const [i,point]of run.series.entries()){if(point.week!==i||point.cumulative<0||point.cumulative>scenario.params.n||Math.abs(point.percentage-point.cumulative/scenario.params.n*100)>1e-9||point.external+point.peer!==point.newAdopters||i>0&&point.cumulative!==run.series[i-1].cumulative+point.newAdopters)throw Error('Experiment numbers do not reconcile.');}}
    for(const point of scenario.series){const average=scenario.runs.reduce((sum,run)=>sum+run.series[point.week].percentage,0)/scenario.runs.length;if(Math.abs(point.mean-average)>1e-9)throw Error('The weekly ensemble mean does not reconcile.');}
    for(const threshold of ['25','50','75','90'])if(scenario.milestones[threshold].total!==scenario.runs.length||scenario.milestones[threshold].reached!==scenario.runs.filter(r=>r.milestones[threshold]!==null).length)throw Error('Threshold attainment does not reconcile.');
    const average=scenario.runs.reduce((sum,r)=>sum+r.final,0)/scenario.runs.length;if(Math.abs(average-scenario.final)>1e-9)throw Error('The ensemble does not reconcile with its runs.');
  }
}
