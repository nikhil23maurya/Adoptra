import {test} from 'node:test';
import assert from 'node:assert/strict';
import {objectiveDecision,objectiveActions} from '../src/core/business-objective.ts';
import {execute,defaultParams} from '../src/core/simulation.ts';
import {blankCompany,type Project} from '../src/core/types.ts';
import {defaultDecision,objectives} from '../src/core/decision.ts';
import {growthPlan} from '../src/business.ts';
import {proposeBudget} from '../src/core/budget.ts';
test('all business objectives change decision framing and actions without changing scientific or financial results',()=>{
  const result=execute({...defaultParams,n:60,degree:4,weeks:5,repetitions:2}),company={...blankCompany,name:'Acme Tools',product:'Team planning',audience:'Professional teams',geography:'India',description:'Team planning and acquisition reviews for professional teams.'};
  const project={id:'objective-test',company,decision:defaultDecision(),research:null,observations:[],documents:[],params:result.params,history:[result]} as unknown as Project;
  const original=JSON.stringify(result.scenarios),titles:string[]=[],actions:string[]=[];
  for(const objective of Object.keys(objectives) as (keyof typeof objectives)[]){const context={...project.decision!,objective,budgetMinor:50000000,targetCustomers:1000,targetKind:'paying' as const};const selected={...result,context:{company,decision:context,research:null,observations:[],documents:[],calibration:null},budgetPlans:[proposeBudget(context,company,null)!]};const decision=objectiveDecision(project,selected);titles.push(decision.title);actions.push(objectiveActions(project,selected,growthPlan(project,selected))[0].title);assert.equal(JSON.stringify(selected.scenarios),original);assert.equal(selected.budgetPlans[0].inputs.budgetMinor,50000000);if(objective==='budget')assert.equal(decision.view,'budget');if(objective==='target')assert(decision.title.includes('Paying conversion'));}
  assert.equal(new Set(titles).size,6);assert.equal(new Set(actions).size,6);assert.equal(JSON.stringify(result.scenarios),original);
});
