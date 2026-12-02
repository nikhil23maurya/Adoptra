import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decisionSchema,parseAmount,formatMoney} from '../src/core/decision.ts';
import {proposeBudget,reviseBudget,verifyBudget,divideMoney} from '../src/core/budget.ts';
import {blankCompany} from '../src/core/types.ts';
import {sampleResearch} from '../server/research.ts';
import {execute,defaultParams} from '../src/core/simulation.ts';
import {targetOutcome} from '../src/core/decision-summary.ts';
const company={...blankCompany,name:'CampusBite',product:'Affordable meal subscriptions',audience:'Delhi NCR college students',geography:'Delhi NCR',marketBasis:'placeholder' as const};
const inputs=decisionSchema.parse({objective:'first',currency:'INR',budgetMinor:50000000,horizonWeeks:26,targetCustomers:1000,targetKind:'paying',priceMinor:249900});
test('money parses exact minor units and rejects invalid currency precision, negative and unsafe amounts',()=>{
  assert.equal(parseAmount('500000','INR'),50000000);assert.equal(parseAmount('2499.99','INR'),249999);assert.equal(parseAmount('101','JPY'),101);assert.equal(parseAmount('','INR'),null);
  for(const amount of ['-1','NaN','1e6','1.001'])assert.throws(()=>parseAmount(amount,'INR'));assert.throws(()=>parseAmount('1.1','JPY'));assert.throws(()=>parseAmount('99999999999999','INR'));assert.match(formatMoney(249900,'INR'),/2,499/);
  for(const n of [0,1,99,50000000,1000000000000]){const parts=divideMoney(n,[20,17,18,5,40]);assert.equal(parts.reduce((a,b)=>a+b,0),n);assert(parts.every(Number.isInteger));}
});
test('CampusBite gets a contextual phased budget with exact totals, uncommitted reserve and no invented acquisitions',()=>{
  const plan=proposeBudget(inputs,company,sampleResearch(company))!;verifyBudget(plan);assert.equal(plan.mode,'exploratory');assert.equal(plan.activities.reduce((n,a)=>n+a.amountMinor,0),50000000);assert.equal(plan.estimates.length,0);assert(plan.scalingReserveMinor>0);assert(plan.activities.some(a=>/student|campus/i.test(a.name)));assert.equal(plan.inputs.priceMinor,249900);
  const software=proposeBudget(inputs,{...company,product:'Workflow SaaS',audience:'Professional teams'},null)!;assert.notDeepEqual(software.activities.map(a=>a.name),plan.activities.map(a=>a.name));
});
test('total capital preserves operational funds while unknown budget remains unknown and zero remains known zero',()=>{
  const capital=proposeBudget(decisionSchema.parse({...inputs,budgetKind:'capital'}),company,null)!;assert.equal(capital.operationalReserveMinor,40000000);assert.equal(capital.marketingMinor,10000000);verifyBudget(capital);
  assert.equal(proposeBudget(decisionSchema.parse({...inputs,budgetMinor:null}),company,null),null);const zero=proposeBudget(decisionSchema.parse({...inputs,budgetMinor:0}),company,null)!;assert.equal(zero.initialMinor,0);assert.equal(zero.scalingReserveMinor,0);
});
test('reviewed historical channel responses are bounded, respect constraints and remain separate from organic adoption',()=>{
  const channels=[{id:'a',name:'Campus partner pilot',currency:'INR',basis:'business-data',historicalSpendMinor:1000000,historicalCustomers:50,capacity:1000,weeks:26,customerKind:'paying',responseReviewed:true,maximumMinor:18000000},{id:'b',name:'Student community pilot',currency:'INR',basis:'business-data',historicalSpendMinor:500000,historicalCustomers:40,capacity:800,weeks:26,customerKind:'paying',responseReviewed:true}];
  const data=decisionSchema.parse({...inputs,channels}),plan=proposeBudget(data,company,null)!;verifyBudget(plan);assert.equal(plan.mode,'data-supported');assert.equal(plan.estimates.length,2);assert(plan.estimates.every(e=>Number.isFinite(e.low)&&e.low>=0&&e.high<=1000));assert(plan.activities.find(a=>a.id==='a')!.amountMinor<=18000000);
  assert.equal(proposeBudget({...data,channels:data.channels.map(c=>({...c,responseReviewed:false}))},company,null)!.mode,'exploratory');assert.equal(proposeBudget({...data,channels:data.channels.map(c=>({...c,currency:'USD' as const}))},company,null)!.mode,'exploratory');
});
test('budget edits preserve prior versions, reject overspend, enforce locks, and update only supported response models',()=>{
  const plan=proposeBudget(inputs,company,null)!,before=JSON.stringify(plan),rows=plan.activities.map(a=>({id:a.id,amountMinor:a.amountMinor,locked:false}));
  const changed=reviseBudget(plan,rows,inputs.budgetMinor!,null);assert.equal(changed.mode,'manual');assert.notEqual(changed.id,plan.id);assert.equal(JSON.stringify(plan),before);
  assert.throws(()=>reviseBudget(plan,rows.map((r,i)=>i===0?{...r,amountMinor:50000001}:r),50000000,null),/exceeds/);
  const locked=reviseBudget(plan,rows.map((r,i)=>({...r,locked:i===0})),50000000,null);assert.throws(()=>reviseBudget(locked,rows.map((r,i)=>i===0?{...r,amountMinor:r.amountMinor+1}:r),50000000,null),/Unlock/);
  assert.throws(()=>verifyBudget({...plan,operationalReserveMinor:-1}),/reserve/);assert.throws(()=>verifyBudget({...plan,unallocatedMinor:1}),/reconcile/);assert.throws(()=>decisionSchema.parse({...inputs,channels:[{id:'x',name:'Broken',basis:'assumption',weeks:26,minimumMinor:20,maximumMinor:10}]}));
});
test('a paying customer objective is not silently replaced by product adoption; target timing uses actual run weeks',()=>{
  const result=execute({...defaultParams,n:50,weeks:8,repetitions:3,degree:4});const base=result.scenarios.find(s=>s.id==='baseline')!;assert.equal(targetOutcome(base,result.params,inputs)!.supported,false);
  const adopters=targetOutcome(base,result.params,{...inputs,targetKind:'adopters',targetCustomers:1})!;assert.equal(adopters.reached,3);assert.equal(adopters.median,1);
});
test('zero campaign outcomes, explicit constraints and the original budget ceiling remain truthful',()=>{
  const d=decisionSchema.parse({...inputs,channels:[{id:'failed',name:'Failed channel',basis:'business-data',historicalSpendMinor:100000,historicalCustomers:0,capacity:1000,weeks:26,responseReviewed:true,minimumMinor:200000,maximumMinor:300000}]});
  const plan=proposeBudget(d,company,null)!;assert.equal(plan.estimates.length,0);const failed=plan.activities.find(a=>a.channelId==='failed')!;assert(failed.conditional);assert(failed.amountMinor>=200000&&failed.amountMinor<=300000);assert.match(failed.purpose,/no customers/);
  const rows=plan.activities.map(a=>({id:a.id,amountMinor:a.amountMinor,locked:false}));const smaller=reviseBudget(plan,rows,50000000,null);assert.equal(smaller.declaredTotalMinor,50000000);
  assert.throws(()=>reviseBudget(plan,rows,50000001,null),/declared/);assert.throws(()=>proposeBudget({...inputs,operationalCapacity:10},{...company,existingAdopters:11},null),/Capacity/);
});
