import { defaultParams,simulate,aggregate } from '../src/core/simulation.ts';
import { writeFileSync,mkdirSync } from 'node:fs';
const rows=[];
for(const [experiment,settings,reference]of [
  ['E6 baseline',{p:.03,q:.4,topology:'small-world'},8.3],['E6 advertising x3',{p:.09,q:.4,topology:'small-world'},4.9],['E6 cashback x2',{p:.03,q:.8,topology:'small-world'},6.1],['E6 combined',{p:.09,q:.8,topology:'small-world'},4.0],
  ['E7 no seeds',{p:.005,q:.4,topology:'scale-free',initial:0},15.2],['E7 random seeds',{p:.005,q:.4,topology:'scale-free',initial:10},13.2],['E7 hub seeds',{p:.005,q:.4,topology:'scale-free',initial:10},7.5]
]as const){const params={...defaultParams,...settings,degree:10,weeks:52,repetitions:30};const runs=Array.from({length:30},(_,i)=>simulate(params,(2026+Math.imul(i,2654435761))>>>0,experiment.includes('hub')?'hub':'random'));const s=aggregate(experiment,experiment,params,'random',runs);rows.push({experiment,reference,observed:s.milestones['50'].mean,reached:s.milestones['50'].reached,runs:30,degree:10});}
mkdirSync('output',{recursive:true});writeFileSync('output/benchmarks.json',JSON.stringify(rows,null,2));console.table(rows);
