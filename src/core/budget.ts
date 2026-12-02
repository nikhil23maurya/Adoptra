import type {Company,Research} from './types.ts';
import {decisionSchema,type DecisionInputs,type ChannelInputs} from './decision.ts';
export type BudgetActivity={id:string;name:string;amountMinor:number;conditional:boolean;locked:boolean;purpose:string;metric:string;expand:string;stop:string;channelId?:string};
export type ResponseEstimate={id:string;name:string;low:number;high:number;customerKind:'adopters'|'paying';basis:string};
export type BudgetPlan={id:string;createdAt:string;inputs:DecisionInputs;declaredTotalMinor?:number;customerCapacity?:number|null;mode:'data-supported'|'exploratory'|'manual';method:string;activities:BudgetActivity[];operationalReserveMinor:number;marketingMinor:number;initialMinor:number;scalingReserveMinor:number;unallocatedMinor:number;estimates:ResponseEstimate[];assumptions:string[]};
/** Allocate integer minor units by largest remainder; every unit is accounted for. */
export function divideMoney(total:number,weights:number[]):number[]{
  if(!Number.isSafeInteger(total)||total<0||!weights.length||weights.some(w=>!Number.isInteger(w)||w<=0))throw Error('Invalid allocation inputs.');
  const sum=weights.reduce((a,b)=>a+b,0),denominator=BigInt(sum),parts=weights.map((w,i)=>{const product=BigInt(total)*BigInt(w);return {i,amount:Number(product/denominator),remainder:product%denominator};});
  let remaining=total-parts.reduce((a,b)=>a+b.amount,0);for(const p of [...parts].sort((a,b)=>a.remainder===b.remainder?a.i-b.i:a.remainder>b.remainder?-1:1)){if(!remaining)break;p.amount++;remaining--;}
  return parts.map(p=>p.amount);
}
function responseReady(c:ChannelInputs,d:DecisionInputs,research:Research|null){
  if(c.basis!=='assumption'&&c.historicalCustomers===0)return false;
  const evidence=c.basis==='business-data'?c.historicalSpendMinor!==undefined&&c.historicalSpendMinor>0&&c.historicalCustomers!==undefined:c.basis==='source'?!!research?.sources.some(s=>s.url===c.sourceUrl):true;
  return c.currency===d.currency&&evidence&&c.responseReviewed&&c.weeks===d.horizonWeeks&&c.capacity!==undefined&&((c.historicalSpendMinor!==undefined&&c.historicalSpendMinor>0&&c.historicalCustomers!==undefined&&c.historicalCustomers>0&&c.historicalCustomers<c.capacity)||(c.cacLowMinor!==undefined&&c.cacHighMinor!==undefined));
}
function response(c:ChannelInputs,spend:number,conservative:boolean){
  const capacity=c.capacity!;
  // Historical anchor is fitted exactly. Capacity and future stability remain reviewed assumptions.
  const scale=c.historicalSpendMinor!==undefined&&c.historicalCustomers!==undefined&&c.historicalCustomers>0?-c.historicalSpendMinor/Math.log1p(-c.historicalCustomers/capacity):(conservative?c.cacHighMinor!:c.cacLowMinor!)*capacity;
  return capacity*(-Math.expm1(-spend/scale));
}
function estimate(activities:BudgetActivity[],inputs:DecisionInputs,research:Research|null):ResponseEstimate[]{
  return activities.flatMap(a=>{const c=inputs.channels.find(c=>c.id===a.channelId);if(!c||!responseReady(c,inputs,research))return [];return [{id:c.id,name:c.name,low:response(c,a.amountMinor,true),high:response(c,a.amountMinor,false),customerKind:c.customerKind,basis:c.basis}];});
}
function envelope(d:DecisionInputs){const total=d.budgetMinor??0,operations=d.budgetKind==='capital'?(d.operationalReserveMinor??divideMoney(total,[80,20])[0]):0;return {operations,marketing:total-operations};}
function activity(id:string,name:string,amountMinor:number,conditional=false):BudgetActivity{return {id,name,amountMinor,conditional,locked:false,purpose:`A bounded ${name.toLowerCase()} experiment for the stated customer group.`,metric:'Cost per acquired customer and continued use',expand:'Expand only after tracked acquisition and continued-use evidence supports the next tranche.',stop:'Stop or redesign when the pre-agreed acquisition, quality or capacity criteria fail.'};}
function constrainProposal(activities:BudgetActivity[],d:DecisionInputs,available:number){
  const constraints=activities.map(a=>d.channels.find(c=>c.id===a.channelId)),amounts=constraints.map(c=>c?.minimumMinor??0);
  let remaining=available-amounts.reduce((a,b)=>a+b,0);if(remaining<0)throw Error('Channel minimums exceed the available marketing budget.');
  for(let iteration=0;remaining>0&&iteration<=activities.length;iteration++){
    const active=activities.map((_,i)=>i).filter(i=>amounts[i]<(constraints[i]?.maximumMinor??available));if(!active.length)break;
    const allocation=divideMoney(remaining,active.map(i=>Math.max(1,activities[i].amountMinor)));
    let committed=0;active.forEach((i,j)=>{const amount=Math.min(allocation[j],(constraints[i]?.maximumMinor??available)-amounts[i]);amounts[i]+=amount;committed+=amount;});remaining-=committed;
  }
  if(remaining>0)throw Error('The declared activity limits leave no feasible allocation.');
  return activities.map((a,i)=>({...a,amountMinor:amounts[i]}));
}
export function proposeBudget(inputs:DecisionInputs,company:Company,research:Research|null):BudgetPlan|null{
  const d=decisionSchema.parse(inputs);if(d.budgetMinor===null)return null;if(d.operationalCapacity!==null&&d.operationalCapacity<company.existingAdopters)throw Error('Capacity is below the reviewed current customer count. Update capacity or the supplied records.');
  const {operations,marketing}=envelope(d),channels=d.channels.filter(c=>responseReady(c,d,research));
  const sameKind=channels.length>0&&new Set(channels.map(c=>c.customerKind)).size===1;
  let activities:BudgetActivity[],mode:BudgetPlan['mode']='exploratory',method:string;
  if(channels.length>=2&&sameKind&&channels.some(c=>c.basis!=='assumption')){
    mode='data-supported';method='Objective: increase conservative conditional acquisitions within the initial spending envelope and declared caps. Incremental bounded-response allocation; no global optimality or ABM financial-validation claim.';
    const minimums=channels.reduce((sum,c)=>sum+c.minimumMinor,0);if(minimums>marketing)throw Error('Channel minimums exceed the available marketing budget.');
    const reserve=Math.min(divideMoney(marketing,[80,20])[1],marketing-minimums),spendable=marketing-reserve;
    const allocations=channels.map(c=>c.minimumMinor);if(allocations.reduce((a,b)=>a+b,0)>spendable)throw Error('Channel minimums exceed the experimental spending envelope. Reduce constraints.');
    const customerCapacity=d.operationalCapacity===null?Infinity:Math.max(0,d.operationalCapacity-company.existingAdopters);
    if(channels.reduce((sum,c,i)=>sum+response(c,allocations[i],false),0)>customerCapacity)throw Error('Required channel commitments exceed the supplied remaining customer capacity.');
    let remaining=spendable-allocations.reduce((a,b)=>a+b,0),iterations=0;const quantum=Math.max(1,Math.ceil(spendable/2000));
    while(remaining>0&&iterations++<2200){let best=-1,gain=-1,step=0;const acquired=channels.reduce((sum,c,i)=>sum+response(c,allocations[i],false),0);for(let i=0;i<channels.length;i++){const delta=Math.min(quantum,remaining,(channels[i].maximumMinor??spendable)-allocations[i]);if(delta<=0||acquired-response(channels[i],allocations[i],false)+response(channels[i],allocations[i]+delta,false)>customerCapacity)continue;const improvement=(response(channels[i],allocations[i]+delta,true)-response(channels[i],allocations[i],true))/delta;if(improvement>gain){best=i;gain=improvement;step=delta;}}if(best<0)break;allocations[best]+=step;remaining-=step;}
    activities=channels.map((c,i)=>({...activity(c.id,c.name,allocations[i]),channelId:c.id,purpose:`Acquisition experiment using ${c.basis} and a reviewed bounded response model.`,metric:`Observed ${c.customerKind==='paying'?'paying customers':'product adopters'} acquired per unit spent`}));activities.push(activity('scaling-reserve','Conditional scaling reserve',reserve+remaining,true));
  }else{
    method='Contextual phased spending proposal. Heuristic weights are not estimated returns or an optimal allocation.';
    const context=[company.product,company.audience,company.industry,company.channels].join(' ').toLowerCase();
    const food=/meal|food|canteen|campus/.test(context),b2b=/business|professional|enterprise|merchant|b2b/.test(context),software=/software|saas|workflow|app/.test(context);
    const defaults=food?['Campus meal-partner trial','Student referral and community test']:b2b?['Targeted customer outreach','Partner-led acquisition trial']:software?['Customer community trial','Search and content experiment']:['Local customer acquisition trial','Referral and partner experiment'];
    const preferred=[...new Set([...d.channels.filter(c=>c.minimumMinor>0).map(c=>c.name),...(d.preferredChannels.length?d.preferredChannels.slice(0,3):d.channels.length?d.channels.slice(0,3).map(c=>c.name):defaults)])];
    const validation=food?'Meal and subscription validation':software?'Product usability and customer validation':'Customer discovery and offer validation';
    // Stage and channels alter the proposal; nothing is inferred about financial returns.
    const validationWeight=food?12:software?8:10,channelWeight=food?18:software?22:b2b?15:20;
    const weights=company.type==='startup'?[validationWeight,...preferred.map(()=>Math.max(1,Math.floor(channelWeight/preferred.length))),5,95-validationWeight-channelWeight]:[10,...preferred.map(()=>Math.max(1,Math.floor(50/preferred.length))),5,35];
    const amounts=divideMoney(marketing,weights);
    activities=[activity('validation',validation,amounts[0]),...preferred.map((name,i)=>({...activity('channel-'+i,name,amounts[i+1]),...(d.channels.find(c=>c.name===name)?{channelId:d.channels.find(c=>c.name===name)!.id}:{})})),activity('measurement','Measurement and experiment setup',amounts.at(-2)!),activity('scaling-reserve','Conditional scaling reserve',amounts.at(-1)!,true)];
    activities=constrainProposal(activities,d,marketing).map(a=>{const c=d.channels.find(c=>c.id===a.channelId);return c?.basis==='business-data'&&c.historicalCustomers===0?{...a,conditional:true,purpose:'The supplied campaign record acquired no customers. Keep this retest allocation conditional on diagnosing the failure.',expand:'Release funds only after a redesigned small test produces tracked acquisition evidence.'}:a;});
    activities[0].metric=food?'Students who try meals, subscribe and continue using the service':'Target customers who complete the core task and return';activities[0].purpose=`Validate ${company.product} with ${company.audience} in ${company.geography} before committing expansion funds.`;
  }
  const plan:BudgetPlan={id:crypto.randomUUID(),createdAt:new Date().toISOString(),inputs:d,mode,method,activities,operationalReserveMinor:operations,marketingMinor:marketing,initialMinor:activities.filter(a=>!a.conditional).reduce((n,a)=>n+a.amountMinor,0),scalingReserveMinor:activities.filter(a=>a.conditional).reduce((n,a)=>n+a.amountMinor,0),unallocatedMinor:0,estimates:[],assumptions:['Spending-response estimates are separate from ABM adoption scenarios. No p/q-to-money or ROI conversion is established.','Release conditional funds only after measured acquisition and continued-use evidence.',...(mode==='exploratory'?['No sufficient comparable channel response data exists. Amounts are a provisional experimental proposal, not an empirically optimized budget.']:['Response capacity, diminishing returns and future stability are reviewed assumptions, not independently validated forecasts. Acquisition estimates exclude organic ABM growth to avoid double counting.']),...(d.budgetKind==='capital'&&d.operationalReserveMinor===null?['80% operational reserve is a conservative provisional envelope. Confirm actual operational needs before releasing the proposed marketing allocation.']:[])]};
  plan.declaredTotalMinor=d.budgetMinor;
  plan.customerCapacity=d.operationalCapacity===null?null:Math.max(0,d.operationalCapacity-company.existingAdopters);
  plan.estimates=estimate(activities,d,research);verifyBudget(plan);return plan;
}
export function verifyBudget(plan:BudgetPlan){
  decisionSchema.parse(plan.inputs);const available=plan.inputs.budgetMinor;if(available===null)throw Error('Budget amount is required.');
  if(plan.declaredTotalMinor!==undefined&&(!Number.isSafeInteger(plan.declaredTotalMinor)||available>plan.declaredTotalMinor))throw Error('The planning envelope exceeds the declared available budget.');
  if(!Number.isSafeInteger(plan.operationalReserveMinor)||plan.operationalReserveMinor<0)throw Error('Operational reserve must be a non-negative integer amount.');
  if(plan.marketingMinor!==available-plan.operationalReserveMinor)throw Error('Marketing and reserve totals do not reconcile.');
  if(plan.estimates.some(e=>!Number.isFinite(e.low)||!Number.isFinite(e.high)||e.low<0||e.high<e.low))throw Error('Invalid conditional acquisition response.');
  if(plan.customerCapacity!==null&&plan.customerCapacity!==undefined&&plan.estimates.reduce((sum,e)=>sum+e.high,0)>plan.customerCapacity+1e-9)throw Error('Acquisition response exceeds the supplied remaining customer capacity.');
  if(new Set(plan.activities.map(a=>a.id)).size!==plan.activities.length)throw Error('Budget categories must be unique.');
  for(const a of plan.activities){if(!Number.isSafeInteger(a.amountMinor)||a.amountMinor<0)throw Error('Allocations must be non-negative integer minor units.');const c=plan.inputs.channels.find(c=>c.id===a.channelId);if(c&&(a.amountMinor<c.minimumMinor||c.maximumMinor!==undefined&&a.amountMinor>c.maximumMinor))throw Error('Channel spending violates its declared constraints.');}
  const sum=plan.activities.reduce((n,a)=>n+a.amountMinor,0);if(!Number.isSafeInteger(sum)||sum+plan.operationalReserveMinor>available)throw Error('Proposed spending exceeds the available budget.');
  if(plan.initialMinor!==plan.activities.filter(a=>!a.conditional).reduce((n,a)=>n+a.amountMinor,0)||plan.scalingReserveMinor!==plan.activities.filter(a=>a.conditional).reduce((n,a)=>n+a.amountMinor,0)||plan.unallocatedMinor!==available-plan.operationalReserveMinor-sum)throw Error('Budget totals do not reconcile.');
}
export function reviseBudget(previous:BudgetPlan,changes:{id:string;amountMinor:number;locked:boolean}[],totalMinor:number,research:Research|null):BudgetPlan{
  if(!Number.isSafeInteger(totalMinor)||totalMinor<0||totalMinor>(previous.declaredTotalMinor??previous.inputs.budgetMinor??0))throw Error('Exploratory budget must be within the declared available budget. Edit business inputs to declare a larger amount.');
  if(changes.length!==previous.activities.length||new Set(changes.map(a=>a.id)).size!==changes.length)throw Error('Keep the original budget categories.');
  const activities=previous.activities.map(a=>{const c=changes.find(c=>c.id===a.id);if(!c)throw Error('Unknown budget category.');if(a.locked&&c.amountMinor!==a.amountMinor)throw Error('Unlock the category in a saved plan before changing its amount.');return {...a,amountMinor:c.amountMinor,locked:c.locked};});
  const inputs={...previous.inputs,budgetMinor:totalMinor};const available=totalMinor-previous.operationalReserveMinor;if(available<0)throw Error('Preserve the declared operational reserve.');
  const plan:BudgetPlan={...previous,id:crypto.randomUUID(),createdAt:new Date().toISOString(),inputs,activities,marketingMinor:available,initialMinor:activities.filter(a=>!a.conditional).reduce((n,a)=>n+a.amountMinor,0),scalingReserveMinor:activities.filter(a=>a.conditional).reduce((n,a)=>n+a.amountMinor,0),unallocatedMinor:available-activities.reduce((n,a)=>n+a.amountMinor,0),estimates:estimate(activities,inputs,research),mode:previous.mode==='data-supported'?'data-supported':previous.estimates.length?'exploratory':'manual',method:previous.estimates.length?'User allocation evaluated with the same reviewed bounded response models.':'Manual spending proposal; adoption outcomes are unchanged because spending response is unknown.'};verifyBudget(plan);return plan;
}
