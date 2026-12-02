import type {Project,Results} from './types.ts';
import type {GrowthAction} from '../business.ts';
import {strategyDecision,strategyLabels} from './strategy-policy.ts';
import {defaultDecision,formatMoney} from './decision.ts';
import {targetOutcome} from './decision-summary.ts';

export function objectiveDecision(project:Project,result:Results){
  const company=result.context?.company??project.company,decision=result.context?.decision??defaultDecision(),policy=strategyDecision(result.scenarios),plan=result.budgetPlans?.at(-1),candidate=policy.candidate,label=candidate?strategyLabels[candidate.id]??candidate.label:'a measured customer test';
  const target=targetOutcome(candidate??policy.baseline,result.params,decision);
  const answers={
    launch:{focus:'Launch readiness',title:'Validate the offer before committing to a wider launch.',answer:`Test ${company.product} with ${company.audience} in ${company.geography}. Confirm the customer problem, offer and delivery readiness before scaling.`,view:'overview'},
    first:{focus:'First-customer acquisition',title:`Test ${label.toLowerCase()} to acquire your first customers.`,answer:`Track which ${company.audience} try ${company.product}, become active customers and continue using it. Adoption alone does not establish paying subscriptions.`,view:'overview'},
    grow:{focus:'Growth from your current customer base',title:'Find a repeatable acquisition test that adds to your existing base.',answer:`Compare ${label.toLowerCase()} with organic growth, using the saved starting customer count. Measure new active customers and continued use separately.`,view:'growth'},
    budget:{focus:'Marketing budget decisions',title:plan?'Start with a bounded spending plan and keep scaling funds conditional.':'Declare a usable marketing budget before allocating spending.',answer:plan?`The saved plan proposes ${formatMoney(plan.initialMinor,decision.currency)} initially and keeps ${formatMoney(plan.scalingReserveMinor,decision.currency)} conditional. Edit the allocation and evaluate only supported response models.`:'Acquisition-cost and spending-response estimates remain unknown. Growth scenarios are available; a financial allocation needs an actual budget.',view:plan?'budget':'overview'},
    target:{focus:'Customer-target feasibility',title:!target?'Specify the customer target you want to evaluate.':!target.supported?'Paying conversion is needed before this subscriber target can be evaluated.':target.reached?`${target.reached} of ${target.total} saved runs reached the stated target.`:'The stated target was not reached in these saved runs.',answer:!target?'A customer count, customer definition and horizon make this objective measurable.':target.reason+(target.supported&&target.median!==null?` Conditional median target timing: ${target.median} weeks.`:''),view:'growth'},
    compare:{focus:'Strategy comparison',title:candidate?`Compare ${label.toLowerCase()} with organic growth.`:'No intervention passed the practical improvement screen.',answer:candidate?`Its mean final adoption differs from the baseline by ${(candidate.final-policy.baseline.final).toFixed(1)} percentage points. Compare the actual ranges and target attainment before choosing a field test.`:'The comparison preserves ties and negligible improvements. Use customer evidence to design the next experiment instead of assuming a winner.',view:'growth'},
  };
  return {objective:decision.objective,...answers[decision.objective]};
}
export function objectiveActions(project:Project,result:Results,actions:GrowthAction[]):GrowthAction[]{
  const objective=result.context?.decision?.objective??project.decision?.objective??'launch';
  const company=result.context?.company??project.company,product=company.product;
  const first:Record<string,string>={launch:'Validate launch readiness for '+product+'.',first:'Find and activate the first customers for '+product+'.',grow:'Understand the active customer base before expanding '+product+'.',budget:'Define the evidence needed before releasing marketing funds.',target:'Define and measure the customer target for '+product+'.',compare:'Set a comparable field test for the saved growth strategies.'};
  const last:Record<string,string>={launch:'Review delivery readiness before a wider launch.',first:'Check activation and continued use before scaling acquisition.',grow:'Reconcile incremental growth with actual customer records.',budget:'Release the scaling reserve only after the spending test is supported.',target:'Compare measured target attainment with the saved scenarios.',compare:'Compare field-test results before selecting the next intervention.'};
  return actions.map((action,index)=>({...action,title:index===0?first[objective]:index===2?last[objective]:action.title,how:action.how+(index===0?` The decision objective is ${objectiveDecision(project,result).focus.toLowerCase()}.`:'')}));
}
