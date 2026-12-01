// One data model behind both the on-screen report workflow and the PDF.
// Everything here is derived from the saved project and experiment: no new inputs.
import {strategyDecision} from './core/strategy-policy.ts';
import type {Project,Results,Scenario} from './core/types.ts';
import {growthPlan,growthSummary,isTechnical,medianWeek,plainText,strategyName,visibleFindings,type GrowthAction} from './business.ts';

export type Level='good'|'watch'|'gap';
export type StageId='profile'|'data'|'evidence'|'outcome'|'strategy'|'next';
export type Gap={priority:'High'|'Medium'|'Low';stage:StageId;area:string;issue:string;fix:string};
export type Readiness={id:StageId;label:string;passed:number;total:number;score:number;level:Level;checks:{label:string;ok:boolean}[]};
export type StrategyRow={id:string;name:string;final:number;week:number|null;reached:number;total:number;deltaFinal:number;recommended:boolean};
export type Stage={id:StageId;step:number;title:string;stat:string;caption:string;level:Level;details:string[];needs:Gap[]};

export const levelOf=(score:number):Level=>score>=75?'good':score>=45?'watch':'gap';
export const levelLabel:Record<Level,string>={good:'On track',watch:'Needs work',gap:'Missing'};
const order={High:0,Medium:1,Low:2};
const unknown=(v:string)=>!v.trim()||/^not sure yet$/i.test(v.trim());

export function buildReportModel(project:Project,result:Results){
 const ctx=result.context??project,c=ctx.company,r=ctx.research,cal=ctx.calibration,obs=ctx.observations??[];
 const base=result.scenarios.find(s=>s.id==='baseline')!,end=base.series.at(-1)!,summary=growthSummary(base),decision=strategyDecision(result.scenarios),plan:GrowthAction[]=growthPlan(project,result);
 const findings=visibleFindings(r),mix={source:findings.filter(f=>f.basis==='source').length,user:findings.filter(f=>f.basis==='user').length,assumption:findings.filter(f=>f.basis==='assumption').length};
 const width=end.high-end.low,reachedShare=summary.total?summary.reached/summary.total:0;
 const hasDescription=c.description.trim().length>=10&&c.description!=='Not provided yet.';
 const sources=r?.sources.length??0;

 const mk=(id:StageId,label:string,checks:{label:string;ok:boolean}[]):Readiness=>{const passed=checks.filter(x=>x.ok).length,score=Math.round(passed/checks.length*100);return {id,label,passed,total:checks.length,score,level:levelOf(score),checks};};
 const readiness:Readiness[]=[
  mk('profile','Business profile',[{label:'Customer group described',ok:!unknown(c.audience)},{label:'Location named',ok:!unknown(c.geography)},{label:'Product description',ok:hasDescription},{label:'Website linked',ok:!!c.website},{label:'Promotion channels',ok:!!c.channels.trim()},{label:'Revenue model',ok:!!c.businessModel.trim()},{label:'Competitors listed',ok:!!c.competitors.trim()}]),
  mk('data','Customer data',[{label:'Audience size provided',ok:c.marketBasis!=='placeholder'},{label:'Current customers provided',ok:c.type==='startup'||c.existingAdoptersBasis!=='placeholder'},{label:'8+ weekly customer records',ok:obs.length>=8},{label:'Growth rate fitted to records',ok:!!cal}]),
  mk('evidence','Market evidence',[{label:'Live market research run',ok:!!r?.externalResearch},{label:'Cited sources',ok:sources>=3&&!!r?.externalResearch},{label:'A finding backed by a source',ok:mix.source>0},{label:'Mostly evidence, not assumptions',ok:findings.length>0&&mix.assumption<=findings.length/2}]),
  mk('outcome','Outcome certainty',[{label:'Narrow outcome range',ok:width<=20},{label:'Most runs reach half the audience',ok:reachedShare>=.8},{label:'Backed by past records',ok:!!cal}])
 ];
 const overall=Math.round(readiness.reduce((s,x)=>s+x.score,0)/readiness.length);

 const gaps:Gap[]=[];
 const add=(priority:Gap['priority'],stage:StageId,area:string,issue:string,fix:string)=>gaps.push({priority,stage,area,issue,fix});
 if(c.marketBasis==='placeholder')add('High','data','Audience size',`The audience size (${result.params.market.toLocaleString('en-IN')}) is a placeholder, so every percentage rests on a guess.`,'Estimate the customers you can really reach, for example people at your pilot sites, and update the business details.');
 if(!obs.length)add('High','data','Customer records','No past customer records were added, so the growth rate is assumed rather than measured.','Upload weekly customer counts as CSV or Excel. Eight to twelve weeks is enough to fit a rate.');
 else if(obs.length<8)add('Medium','data','Customer records',`Only ${obs.length} weekly records were used, which is thin for fitting a growth rate.`,'Add more weeks of customer counts before relying on the fitted rate.');
 if(c.type==='existing'&&c.existingAdoptersBasis==='placeholder')add('Medium','data','Current customers','Your current customer count is unknown, so the starting point is set to zero.','Add the number of customers using the product today, even approximately.');
 if(!r?.externalResearch)add('Medium','evidence','Market research','No live market research supports these inputs.','Run live research, or add sources about your market and competitors.');
 else if(!mix.source)add('Medium','evidence','Market research','Research ran, but no finding is tied to a cited source.','Add documents or links that show demand, and rerun the research.');
 const missing=(r?.missing??[]).filter(t=>!isTechnical(t)).slice(0,3).map(t=>plainText(t).replace(/\.$/,''));
 if(missing.length)add('Medium','evidence','Missing evidence','Still unknown: '+missing.map(t=>t.charAt(0).toLowerCase()+t.slice(1)).join('; ')+'.','Collect these and add them to your business details or files.');
 if(width>20)add('Medium','outcome','Outcome range',`Outcomes by week ${result.params.weeks} range from ${end.low.toFixed(0)}% to ${end.high.toFixed(0)}%, which is wide.`,'Narrow the assumptions with real conversion and recommendation data before committing budget.');
 if(!decision.candidate)add('Medium','strategy','Growth strategy','No tested way of promoting the product clearly beat the baseline.','Run one small channel test and record where each new customer heard about you.');
 if(unknown(c.audience))add('Medium','profile','Customer group','The customer group is marked as not yet known.','Name the first group you would sell to, such as a role, age group or business type.');
 if(unknown(c.geography))add('Medium','profile','Location','The location is marked as not yet known.','Pick the first city or region you will sell in.');
 if(!c.website)add('Low','profile','Website','No website is linked.','Add your site so research can compare how you describe the product.');
 if(!c.competitors.trim())add('Low','profile','Competitors','No similar products are listed.','List two or three alternatives your customers use today.');
 if(!c.channels.trim())add('Low','profile','Channels','No promotion channels are listed.','Name where customers currently hear about you.');
 if(!c.businessModel.trim())add('Low','profile','Revenue model','The revenue model is blank.','State how you earn money, for example a monthly subscription.');
 gaps.sort((a,b)=>order[a.priority]-order[b.priority]);

 const strategies:StrategyRow[]=result.scenarios.filter(s=>!['conservative','optimistic'].includes(s.id)).map((s:Scenario)=>({id:s.id,name:strategyName(s.id,s.label),final:s.final,week:medianWeek(s),reached:s.milestones['50'].reached,total:s.milestones['50'].total,deltaFinal:s.final-base.final,recommended:decision.candidate?.id===s.id}));
 const forecast=result.scenarios.filter(s=>['conservative','baseline','optimistic'].includes(s.id)).map(s=>({id:s.id,label:strategyName(s.id,s.label),series:s.series}));

 const need=(id:StageId)=>gaps.filter(g=>g.stage===id);
 const rd=(id:StageId)=>readiness.find(x=>x.id===id)!;
 const stages:Stage[]=[
  {id:'profile',step:1,title:'Business profile',stat:`${rd('profile').passed}/${rd('profile').total} details`,caption:'Who you are and who you sell to',level:rd('profile').level,details:[`${c.name}: ${c.product}`,`Customers: ${unknown(c.audience)?'not yet defined':c.audience}`,`Location: ${unknown(c.geography)?'not yet defined':c.geography}`,`Model: ${c.businessModel||'not stated'}`],needs:need('profile')},
  {id:'data',step:2,title:'Customer data',stat:obs.length?`${obs.length} weekly records`:'None added',caption:'What is measured, not assumed',level:rd('data').level,details:[c.marketBasis==='placeholder'?'Audience size: placeholder':`Audience: ${c.market.toLocaleString('en-IN')} potential customers`,c.type==='existing'?(c.existingAdoptersBasis==='placeholder'?'Current customers: unknown':`Current customers: ${c.existingAdopters.toLocaleString('en-IN')}`):'Not launched yet',cal?`Fitted to records, R² ${cal.r2===null?'n/a':cal.r2.toFixed(2)}`:'Growth rate not fitted to records'],needs:need('data')},
  {id:'evidence',step:3,title:'Market evidence',stat:`${sources} source${sources===1?'':'s'}`,caption:'What the research found',level:rd('evidence').level,details:[r?.externalResearch?'Live research completed':'No live research',`${mix.source} sourced, ${mix.user} from your details, ${mix.assumption} assumptions`],needs:need('evidence')},
  {id:'outcome',step:4,title:'Growth outlook',stat:`${base.final.toFixed(1)}% by week ${result.params.weeks}`,caption:'How far adoption could get',level:rd('outcome').level,details:[summary.headline,`Likely range ${end.low.toFixed(0)} to ${end.high.toFixed(0)}% of the audience`,`${summary.reached} of ${summary.total} runs reached half the audience`],needs:need('outcome')},
  {id:'strategy',step:5,title:'Ways to grow',stat:decision.candidate?strategyName(decision.candidate.id,decision.candidate.label):'No clear winner',caption:'Which lever helps most',level:decision.candidate?'good':'watch',details:[decision.explanation],needs:need('strategy')},
  {id:'next',step:6,title:'Next steps',stat:`${plan.length} small tests`,caption:'What to do this month',level:gaps.some(g=>g.priority==='High')?'watch':'good',details:plan.map(a=>a.title),needs:gaps.filter(g=>g.priority==='High')}
 ];
 return {company:c,research:r,summary,decision,plan,readiness,overall,overallLevel:levelOf(overall),gaps,strategies,forecast,mix,stages,base,end,sources};
}
export type ReportModel=ReturnType<typeof buildReportModel>;
