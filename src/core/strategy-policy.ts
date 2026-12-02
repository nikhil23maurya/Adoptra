import type {Scenario} from './types.ts';
export const strategyLabels:Record<string,string>={baseline:'No extra promotion',conservative:'Slower growth',optimistic:'Faster growth',advertising:'More advertising',referral:'Customer recommendations',influencer:'Well-connected customers','random-seed':'A wider initial launch',combined:'Advertising, recommendations and well-connected launch customers',random:'Scattered customer connections','small-world':'Customer communities','scale-free':'A few well-connected people','fully-mixed':'Everyone can influence everyone'};
export function thresholdMedian(s:Scenario,key='50'){const values=s.runs.map(r=>r.milestones[key]).filter((v):v is number=>v!==null).sort((a,b)=>a-b);return values.length?(values[Math.floor((values.length-1)/2)]+values[Math.ceil((values.length-1)/2)])/2:null;}
const epsilon=1e-9;
// Exploratory decision screens: effects worth a real customer test, not significance tests.
export const practicalThresholds={finalPercentagePoints:5,attainmentPercentagePoints:10,timingWeeks:2,timingFraction:.1};
export function strategyDecision(scenarios:Scenario[]){
  const baseline=scenarios.find(s=>s.id==='baseline');if(!baseline)throw Error('Organic baseline is required.');
  const metrics=(s:Scenario)=>({rate:s.milestones['50'].reached/s.milestones['50'].total,time:thresholdMedian(s),final:s.final,low:s.series.at(-1)!.low,width:s.series.at(-1)!.high-s.series.at(-1)!.low});
  const b=metrics(baseline);
  const eligible=scenarios.filter(s=>!['baseline','conservative','optimistic'].includes(s.id)).filter(s=>{
    const m=metrics(s),moreReached=m.rate>b.rate+epsilon,sameReached=Math.abs(m.rate-b.rate)<epsilon;
    const noTimingLoss=!sameReached||b.time===null||m.time!==null&&m.time<=b.time+epsilon;
    const practical=m.final-b.final>=practicalThresholds.finalPercentagePoints-epsilon||m.rate-b.rate>=practicalThresholds.attainmentPercentagePoints/100-epsilon||sameReached&&m.time!==null&&b.time!==null&&b.time-m.time>=Math.max(practicalThresholds.timingWeeks,b.time*practicalThresholds.timingFraction)-epsilon;
    return m.rate+epsilon>=b.rate&&m.final+epsilon>=b.final&&m.low+epsilon>=b.low&&noTimingLoss&&practical&&(moreReached||m.final>b.final+epsilon||sameReached&&m.time!==null&&b.time!==null&&m.time<b.time-epsilon);
  }).sort((a,c)=>{const x=metrics(a),y=metrics(c);return y.rate-x.rate||(x.time??Infinity)-(y.time??Infinity)||y.final-x.final||x.width-y.width||a.id.localeCompare(c.id);});
  const candidate=eligible[0]??null;
  const explanation=candidate?`${strategyLabels[candidate.id]??candidate.label} passed the practical improvement screen without reducing threshold attainment or the lower outcome band. The screen requires +5 percentage points of final adoption, +10 percentage points of attainment, or at least 2 weeks and 10% faster timing with equal attainment. These are exploratory model outcomes, not statistical significance or proven campaign effects.`:'No intervention clearly improved the original comparison under the practical improvement screen. Start with customer learning rather than treating a negligible, tied or weaker intervention as a winner.';
  return {baseline,candidate,explanation,thresholds:practicalThresholds,baselineMetrics:b,candidateMetrics:candidate?metrics(candidate):null};
}
