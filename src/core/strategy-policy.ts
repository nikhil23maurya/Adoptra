import type {Scenario} from './types.ts';
export const strategyLabels:Record<string,string>={baseline:'No extra promotion',conservative:'Slower growth',optimistic:'Faster growth',advertising:'More advertising',referral:'Customer recommendations',influencer:'Well-connected customers','random-seed':'A wider initial launch',combined:'Advertising, recommendations and well-connected launch customers',random:'Scattered customer connections','small-world':'Customer communities','scale-free':'A few well-connected people','fully-mixed':'Everyone can influence everyone'};
export function thresholdMedian(s:Scenario,key='50'){const values=s.runs.map(r=>r.milestones[key]).filter((v):v is number=>v!==null).sort((a,b)=>a-b);return values.length?(values[Math.floor((values.length-1)/2)]+values[Math.ceil((values.length-1)/2)])/2:null;}
const epsilon=1e-9;
export function strategyDecision(scenarios:Scenario[]){
  const baseline=scenarios.find(s=>s.id==='baseline');if(!baseline)throw Error('Organic baseline is required.');
  const metrics=(s:Scenario)=>({rate:s.milestones['50'].reached/s.milestones['50'].total,time:thresholdMedian(s),final:s.final,low:s.series.at(-1)!.low,width:s.series.at(-1)!.high-s.series.at(-1)!.low});
  const b=metrics(baseline);
  const eligible=scenarios.filter(s=>!['baseline','conservative','optimistic'].includes(s.id)).filter(s=>{
    const m=metrics(s),moreReached=m.rate>b.rate+epsilon,sameReached=Math.abs(m.rate-b.rate)<epsilon;
    const noTimingLoss=!sameReached||b.time===null||m.time!==null&&m.time<=b.time+epsilon;
    return m.rate+epsilon>=b.rate&&m.final+epsilon>=b.final&&m.low+epsilon>=b.low&&noTimingLoss&&(moreReached||m.final>b.final+epsilon||sameReached&&m.time!==null&&b.time!==null&&m.time<b.time-epsilon);
  }).sort((a,c)=>{const x=metrics(a),y=metrics(c);return y.rate-x.rate||(x.time??Infinity)-(y.time??Infinity)||y.final-x.final||x.width-y.width||a.id.localeCompare(c.id);});
  const candidate=eligible[0]??null;
  const explanation=candidate?`${strategyLabels[candidate.id]??candidate.label} improved the observed comparison without reducing threshold attainment or the lower outcome band. These are model outcomes, not statistical significance or proven campaign effects.`:'No intervention clearly improved the original comparison across threshold attainment, timing and final outcomes. Start with customer learning rather than treating a tied or weaker intervention as a winner.';
  return {baseline,candidate,explanation,baselineMetrics:b,candidateMetrics:candidate?metrics(candidate):null};
}
