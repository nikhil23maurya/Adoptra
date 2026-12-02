import type {Results,Scenario} from './types.ts';
import type {DecisionInputs} from './decision.ts';
export function targetOutcome(scenario:Scenario,params:Results['params'],decision?:DecisionInputs){
  if(!decision?.targetCustomers)return null;
  if(decision.targetKind==='paying'&&decision.paidConversion===null)return {median:null,reached:0,total:scenario.runs.length,supported:false,percentage:null,reason:'Paying-customer conversion is unknown. Modelled product adopters are not paying subscribers.'};
  const conversion=decision.targetKind==='paying'?decision.paidConversion!:1;
  const percentage=conversion>0?decision.targetCustomers/params.market/conversion*100:Infinity;
  const weeks=scenario.runs.map(run=>run.series.find(w=>w.percentage>=percentage)?.week).filter((v):v is number=>v!==undefined).sort((a,b)=>a-b);
  return {supported:true,percentage,median:weeks.length?(weeks[Math.floor((weeks.length-1)/2)]+weeks[Math.ceil((weeks.length-1)/2)])/2:null,reached:weeks.length,total:scenario.runs.length,reason:decision.targetKind==='paying'?'Conditional on the supplied paying conversion; not proven subscribers.':'Modelled product adoption under the reviewed audience assumption.'};
}
