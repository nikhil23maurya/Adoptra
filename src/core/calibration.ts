import type { Observation, Calibration } from './types.ts';
export function validateObservations(rows:Observation[],market:number):string[] {
  const errors:string[]=[];let previous:Observation|undefined;
  if(rows.length>1000) errors.push('At most 1,000 observations are supported.');
  for(const row of rows) {
    if(!Number.isInteger(row.week)||row.week<0||row.week>520) errors.push('Observation weeks must be integers between 0 and 520.');
    if(!Number.isInteger(row.cumulative)||row.cumulative<0||row.cumulative>market)errors.push('Cumulative adopters must be nonnegative integers within the addressable market.');
    if(row.newAdopters!==undefined&&(!Number.isInteger(row.newAdopters)||row.newAdopters<0))errors.push('New adopters must be nonnegative integers.');
    if(previous) {
      if(row.week<=previous.week) errors.push('Observation periods must be unique and increasing.');
      if(row.cumulative<previous.cumulative)errors.push('Cumulative adoption must not decrease in the irreversible baseline model.');
      if(row.newAdopters!==undefined&&row.newAdopters!==row.cumulative-previous.cumulative)errors.push(`New and cumulative adopters disagree at week ${row.week}.`);
    }
    previous=row;
  }
  return [...new Set(errors)];
}
export function expected(p:number,q:number,market:number,initial:number,weeks:number):number[] {
  const values=[initial];let cumulative=initial;
  for(let week=1;week<=weeks;week++){cumulative+=(market-cumulative)*Math.min(1,p+q*cumulative/market);values.push(cumulative);}return values;
}
export function calibrate(rows:Observation[],market:number):Calibration|null {
  const errors=validateObservations(rows,market);if(errors.length)throw Error(errors.join(' '));
  if(rows.length<6||rows.at(-1)!.cumulative===rows[0].cumulative)return null;
  const initial=rows[0].cumulative,origin=rows[0].week,horizon=rows.at(-1)!.week-origin;
  const loss=(p:number,q:number)=>{const values=expected(p,q,market,initial,horizon);return rows.reduce((sum,row)=>sum+(values[row.week-origin]-row.cumulative)**2,0)/rows.length;};
  let best={p:.03,q:.4,loss:Infinity};
  // Deterministic bounded coarse search followed by coordinate/pattern refinement.
  for(let pi=0;pi<=40;pi++)for(let qi=0;qi<=40;qi++){const p=pi/40,q=qi/40,l=loss(p,q);if(l<best.loss)best={p,q,loss:l};}
  // Bounded Nelder-Mead handles the correlated p/q loss valley much better
  // than coordinate descent. Coarse search gives a deterministic starting point.
  const point=(p:number,q:number)=>{p=Math.max(0,Math.min(1,p));q=Math.max(0,Math.min(1,q));return {p,q,loss:loss(p,q)};};
  let simplex=[point(best.p,best.q),point(best.p+.005,best.q),point(best.p,best.q+.02)];
  for(let iteration=0;iteration<600;iteration++){
    simplex.sort((a,b)=>a.loss-b.loss);const [a,b,c]=simplex;
    if(Math.abs(c.loss-a.loss)<1e-12&&Math.max(Math.abs(c.p-a.p),Math.abs(c.q-a.q))<1e-8)break;
    const mid={p:(a.p+b.p)/2,q:(a.q+b.q)/2},reflected=point(2*mid.p-c.p,2*mid.q-c.q);
    if(reflected.loss<a.loss){const expanded=point(mid.p+2*(reflected.p-mid.p),mid.q+2*(reflected.q-mid.q));simplex[2]=expanded.loss<reflected.loss?expanded:reflected;}
    else if(reflected.loss<b.loss)simplex[2]=reflected;
    else {const outside=reflected.loss<c.loss,target=outside?reflected:c,contracted=point(mid.p+.5*(target.p-mid.p),mid.q+.5*(target.q-mid.q));if(contracted.loss<(outside?reflected.loss:c.loss))simplex[2]=contracted;else simplex=[a,point(a.p+.5*(b.p-a.p),a.q+.5*(b.q-a.q)),point(a.p+.5*(c.p-a.p),a.q+.5*(c.q-a.q))];}
  }
  simplex.sort((a,b)=>a.loss-b.loss);best=simplex[0];
  const mean=rows.reduce((s,r)=>s+r.cumulative,0)/rows.length,total=rows.reduce((s,r)=>s+(r.cumulative-mean)**2,0),curve=expected(best.p,best.q,market,initial,horizon);
  return {p:best.p,q:best.q,rmse:Math.sqrt(best.loss),r2:total?1-best.loss*rows.length/total:null,count:rows.length,initial,market,pRange:[best.p*.65,Math.min(1,best.p*1.4)],qRange:[best.q*.7,Math.min(1,best.q*1.2)],fitted:rows.map(r=>({week:r.week,actual:r.cumulative,fitted:curve[r.week-origin]})),limitations:['In-sample fit; predictive accuracy has not been validated.','Market size is held fixed; p and q may be weakly identifiable without the full adoption curve.','Ranges are sensitivity assumptions, not statistical confidence intervals.','Aggregate Bass-inspired coefficients do not necessarily transfer to local network dynamics.','Weekly discrete probabilities are fitted directly; monthly observations use actual calendar gaps, not coefficients divided by four.']};
}
