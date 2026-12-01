import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execute,defaultParams} from '../src/core/simulation.ts';
import {growthSummary,growthPlan,marketSummary,startingCustomerSummary,publicError,visibleFindings,plainText} from '../src/business.ts';
import {newProject,demoCompanies} from '../server/demo.ts';
import {sampleResearch} from '../server/research.ts';
const project=newProject(demoCompanies[1]);
test('legacy research wording describes customer records without awkward mechanical replacements',()=>{
 assert.equal(plainText('No first-adoption observations or adoption records were supplied.'),'No records of people first using the product or customer records were supplied.');
 assert.equal(plainText('Existing adopters and potential adopters use acquisition channels.'),'existing customers and potential customers use ways to reach customers.');
});
test('the displayed growth starting point uses the calculation and preserves its actual source',()=>{
 const p={...project,company:{...project.company,existingAdopters:120},observations:[{week:12,cumulative:4090}],params:{...project.params,market:10000,n:1000,initial:409}};
 assert.match(startingCustomerSummary(p),/^40.9%.*latest reviewed customer record/);
 assert.match(startingCustomerSummary(p,{...p.params,initial:10}),/^1.0%.*chosen for the calculation/);
 const unknown={...p,observations:[],company:{...p.company,existingAdoptersBasis:'placeholder' as const},params:{...p.params,initial:0}};
 assert.match(startingCustomerSummary(unknown),/^0.0%.*unknown; zero is used as a starting assumption/);
 assert(!startingCustomerSummary(unknown,{...unknown.params,initial:5}).includes('zero is used'));
});
test('business summaries preserve unreached outcomes and correctly explain an already reached milestone',()=>{
 const never=execute({...defaultParams,n:20,degree:2,weeks:4,repetitions:2,p:0,q:0,initial:0,seeds:0}),b=never.scenarios.find(s=>s.id==='baseline')!;
 assert.equal(growthSummary(b).time,null);assert.equal(growthSummary(b).unreached,2);assert.match(growthSummary(b).headline,/not reached/);
 const seeded=execute({...defaultParams,n:20,degree:2,weeks:4,repetitions:2,p:0,q:0,initial:10,seeds:0}).scenarios.find(s=>s.id==='baseline')!;
 assert.equal(growthSummary(seeded).time,0);assert.match(growthSummary(seeded).headline,/at the start/);
});
test('unknown audience size stays explicit, and action plans refer to the actual product and customer group',()=>{
 const p={...project,company:{...project.company,marketBasis:'placeholder' as const}},result=execute({...defaultParams,n:64,degree:4,weeks:26,repetitions:3});
 assert.equal(marketSummary(p.company),'Audience size not known yet');const plan=growthPlan(p,result);assert.equal(plan.length,3);assert(plan[0].how.includes(p.company.product)||plan[0].title.includes(p.company.product));assert(plan[0].how.includes(p.company.audience));assert.match(plan[2].why,/temporary assumption/);
 for(const action of plan){assert(action.why&&action.how&&action.measure.length&&action.success);assert(!action.how.includes('₹'));assert(!action.why.includes('guaranteed'));}
});
test('a strategy with fewer reached runs is not ranked ahead using only its fast conditional timing',()=>{
 const result=execute({...defaultParams,n:64,degree:4,weeks:26,repetitions:3});const baseline=result.scenarios.find(s=>s.id==='baseline')!;assert.equal(baseline.milestones['50'].reached,3);const bad=result.scenarios.find(s=>s.id==='advertising')!;bad.milestones['50'].reached=1;bad.runs.forEach((r,i)=>r.milestones['50']=i===0?1:null);
 const plan=growthPlan(project,result);assert.notEqual(plan[1].title,'Test a focused advertising message.');
});
test('business findings hide mathematical material; failures do not expose provider or database details',()=>{
 const research=sampleResearch(project.company);research.findings.push({text:'Stochastic coefficient p=0.03',basis:'assumption'});assert(!visibleFindings(research).some(f=>f.text.includes('Stochastic')));
 const message=publicError('Azure HTTP 500 / SQLITE_ERROR / secret=not-for-ui','research',500);assert.match(message,/Try again/);assert(!/Azure|SQLITE|secret|HTTP/.test(message));assert.match(publicError('missing','create',500),/still in this form/);
});
