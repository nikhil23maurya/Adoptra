import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,Info} from 'lucide-react';
import type {Scenario} from '../core/types.ts';
import type {GrowthAction} from '../business.ts';

type Pane='why'|'how'|'measure';
const PANES:{id:Pane;label:string}[]=[{id:'why',label:'Why'},{id:'how',label:'How'},{id:'measure',label:'Measure'}];
const BASIS:Record<GrowthAction['basis'],string>={research:'From research',calculation:'From the comparison','missing information':'Needs your input'};
const reduced=()=>typeof window!=='undefined'&&!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Shorten to whole sentences so a cut never lands mid-thought. */
export function brief(text:string,max=150){
 const clean=text.replace(/\s+/g,' ').trim();
 if(clean.length<=max)return clean;
 const sentences=clean.match(/[^.!?]+[.!?]+(\s|$)/g)??[clean];
 let out='';
 for(const s of sentences){if((out+s).length>max&&out)break;out+=s;}
 return (out||clean.slice(0,max)).trim();
}

function useCountUp(target:number,digits=0){
 const [v,setV]=useState(reduced()?target:0);
 useEffect(()=>{
  if(reduced()){setV(target);return;}
  let raf=0;const t0=performance.now(),dur=900;
  const tick=(t:number)=>{const p=Math.min(1,(t-t0)/dur);setV(target*(1-Math.pow(1-p,3)));if(p<1)raf=requestAnimationFrame(tick);};
  raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
 },[target]);
 return v.toFixed(digits);
}

function Projection({series,half}:{series:Scenario['series'];half:number|null}){
 const W=360,H=112,pad={l:8,r:8,t:12,b:20};
 const [hover,setHover]=useState<number|null>(null);
 const ref=useRef<SVGSVGElement>(null);
 const geo=useMemo(()=>{
  const maxW=Math.max(1,series.at(-1)?.week??1),maxY=Math.max(1,...series.map(p=>p.high),...series.map(p=>p.mean))*1.05;
  const x=(w:number)=>pad.l+(w/maxW)*(W-pad.l-pad.r),y=(v:number)=>H-pad.b-(v/maxY)*(H-pad.t-pad.b);
  const line=series.map((p,i)=>(i?'L':'M')+x(p.week).toFixed(1)+' '+y(p.mean).toFixed(1)).join(' ');
  const band=series.map((p,i)=>(i?'L':'M')+x(p.week).toFixed(1)+' '+y(p.high).toFixed(1)).join(' ')+' '+[...series].reverse().map(p=>'L'+x(p.week).toFixed(1)+' '+y(p.low).toFixed(1)).join(' ')+' Z';
  return {x,y,line,band,maxW};
 },[series]);
 const move=(e:React.PointerEvent)=>{
  const r=ref.current?.getBoundingClientRect();if(!r||!series.length)return;
  const rel=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),i=Math.round(rel*(series.length-1));setHover(i);
 };
 const shown=hover??series.length-1,pt=series[shown];
 const halfX=half!==null?geo.x(half):null;
 return <div className="ns-spark">
  <div className="ns-spark-read"><span className="ns-eyebrow">PROJECTED CUSTOMER USE</span><b>Week {pt?.week??0}</b><strong>{pt?pt.mean.toFixed(1):'0'}%</strong></div>
  <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Projected share of the audience using the product, ${series.at(-1)?.mean.toFixed(0)}% by week ${series.at(-1)?.week}. Drag across the chart to read each week.`} onPointerDown={move} onPointerMove={move} onPointerLeave={()=>setHover(null)} onPointerCancel={()=>setHover(null)}>
   <defs><linearGradient id="ns-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1d4ed8" stopOpacity=".22"/><stop offset="1" stopColor="#1d4ed8" stopOpacity="0"/></linearGradient></defs>
   {[0,.5,1].map(f=><line key={f} className="ns-grid" x1={pad.l} x2={W-pad.r} y1={pad.t+(H-pad.t-pad.b)*f} y2={pad.t+(H-pad.t-pad.b)*f}/>)}
   <path className="ns-band" d={geo.band}/>
   <path className="ns-line" d={geo.line} pathLength={1}/>
   {halfX!==null&&<g className="ns-half"><line x1={halfX} x2={halfX} y1={pad.t} y2={H-pad.b}/><text x={halfX+4} y={pad.t+8}>half</text></g>}
   {pt&&<g className="ns-cursor" style={{transform:`translateX(${geo.x(pt.week)}px)`}}><line y1={pad.t} y2={H-pad.b}/><circle cy={geo.y(pt.mean)} r="4.5"/></g>}
   <text className="ns-axis" x={pad.l} y={H-4}>Week 0</text><text className="ns-axis" x={W-pad.r} y={H-4} textAnchor="end">Week {geo.maxW}</text>
  </svg>
  <small className="ns-hint">Drag across to read any week. Shaded band: most simulated runs.</small>
 </div>;
}

function Ring({done,total}:{done:number;total:number}){
 const r=19,c=2*Math.PI*r;
 return <svg className="ns-ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r={r} className="ns-ring-bg"/><circle cx="24" cy="24" r={r} className="ns-ring-fg" strokeDasharray={c} strokeDashoffset={c*(1-done/Math.max(1,total))} transform="rotate(-90 24 24)"/><text x="24" y="28" textAnchor="middle">{done}/{total}</text></svg>;
}

export function NextSteps({plan,series,half,final,aiMode,storageKey}:{plan:GrowthAction[];series:Scenario['series'];half:number|null;final:number;aiMode:boolean;storageKey:string}){
 const [active,setActive]=useState(0),[pane,setPane]=useState<Pane>('why'),[open,setOpen]=useState(false),[note,setNote]=useState(false),[dir,setDir]=useState<'fwd'|'back'>('fwd');
 const [done,setDone]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem(storageKey)||'[]');}catch{return [];}});
 useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(done));}catch{/* storage unavailable: progress stays in memory */}},[done,storageKey]);
 const a=plan[active],total=plan.length,finalShown=useCountUp(final,1),halfShown=useCountUp(half??0,0);
 const press=useRef<{x:number;y:number}|null>(null),card=useRef<HTMLElement>(null);
 const go=(i:number)=>{if(i<0||i>=total||i===active)return;setDir(i>active?'fwd':'back');setActive(i);setPane('why');setOpen(false);};
 const toggle=()=>setDone(d=>d.includes(a.id)?d.filter(v=>v!==a.id):[...d,a.id]);
 const spot=(e:React.PointerEvent)=>{const r=card.current?.getBoundingClientRect();if(!r)return;card.current!.style.setProperty('--mx',(e.clientX-r.left)+'px');card.current!.style.setProperty('--my',(e.clientY-r.top)+'px');};
 const swipeEnd=(e:React.PointerEvent)=>{const s=press.current;press.current=null;if(!s)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;if(Math.abs(dx)>64&&Math.abs(dx)>Math.abs(dy)*1.6)go(active+(dx<0?1:-1));};
 const onKey=(e:React.KeyboardEvent)=>{if(e.key==='ArrowRight'){e.preventDefault();go(active+1);}if(e.key==='ArrowLeft'){e.preventDefault();go(active-1);}};
 const text=pane==='why'?a.why:pane==='how'?a.how:'';
 const doneCount=plan.filter(p=>done.includes(p.id)).length;
 const fill=total>1?active/(total-1):0;
 return <section className="ns" aria-label="Your next steps">
  <div className="ns-top">
   <Projection series={series} half={half}/>
   <div className="ns-stats">
    <div><span className="ns-eyebrow">BY WEEK {series.at(-1)?.week}</span><strong>{finalShown}<em>%</em></strong><small>of the audience</small></div>
    <div><span className="ns-eyebrow">TO HALF</span><strong>{half===null?'–':halfShown}<em>{half===null?'':' wks'}</em></strong><small>{half===null?'not reached':'median'}</small></div>
    <div className="ns-progress"><Ring done={doneCount} total={total}/><small>tests done</small></div>
   </div>
  </div>

  <div className="ns-route" role="tablist" aria-label="Tests, in order" onKeyDown={onKey}>
   <span className="ns-track" aria-hidden="true"><i style={{transform:`scaleX(${fill})`}}/></span>
   {plan.map((p,i)=><button key={p.id} role="tab" id={'ns-tab-'+i} aria-selected={i===active} aria-controls="ns-panel" tabIndex={i===active?0:-1} className={'ns-stop'+(i===active?' on':'')+(done.includes(p.id)?' done':'')} onClick={()=>go(i)}>
    <span className="ns-node">{done.includes(p.id)?<Check size={14} strokeWidth={3}/>:i+1}</span>
    <span className="ns-stop-label">{p.stage}</span>
   </button>)}
  </div>

  <article ref={card} id="ns-panel" role="tabpanel" aria-labelledby={'ns-tab-'+active} className={'ns-card '+dir} onPointerMove={spot} onPointerDown={e=>{press.current={x:e.clientX,y:e.clientY};}} onPointerUp={swipeEnd} onPointerCancel={()=>{press.current=null;}}>
   <div key={a.id} className="ns-body">
    <div className="ns-meta"><span className="ns-eyebrow">TEST {active+1} OF {total}</span><span className={'ns-basis '+a.basis.replace(' ','-')}>{BASIS[a.basis]}</span></div>
    <h3>{a.title}</h3>
    <div className="ns-seg" role="group" aria-label="Details">{PANES.map(p=><button key={p.id} className={p.id===pane?'on':''} aria-pressed={p.id===pane} onClick={()=>{setPane(p.id);setOpen(false);}}>{p.label}</button>)}</div>
    <div key={pane} className="ns-pane">
     {pane==='measure'?<>
      <ol className="ns-pipe">{a.measure.map((m,i)=><li key={m} style={{'--i':i} as React.CSSProperties}><span className="ns-pipe-dot">{i+1}</span><b>{m}</b></li>)}</ol>
      <p className="ns-done-when"><span className="ns-eyebrow">DONE WHEN</span>{open?a.success:brief(a.success,120)}</p>
      {a.success!==brief(a.success,120)&&<button className="ns-more" onClick={()=>setOpen(o=>!o)}>{open?'Show less':'Read more'}</button>}
     </>:<>
      <p className="ns-text">{open?text:brief(text,pane==='why'?150:170)}</p>
      {text!==brief(text,pane==='why'?150:170)&&<button className="ns-more" onClick={()=>setOpen(o=>!o)}>{open?'Show less':'Read more'}</button>}
     </>}
    </div>
    {a.uncertainty&&<details className="ns-open"><summary>Open question</summary><p>{a.uncertainty}</p></details>}
   </div>
   <footer className="ns-foot">
    <button className={'ns-check'+(done.includes(a.id)?' on':'')} aria-pressed={done.includes(a.id)} onClick={toggle}><span><Check size={13} strokeWidth={3}/></span>{done.includes(a.id)?'Done':'Mark as done'}</button>
    <div className="ns-nav"><button aria-label="Previous test" disabled={active===0} onClick={()=>go(active-1)}><ArrowLeft size={16}/></button><button aria-label="Next test" disabled={active===total-1} onClick={()=>go(active+1)}><ArrowRight size={16}/></button></div>
   </footer>
  </article>

  <div className="ns-note">
   <button onClick={()=>setNote(n=>!n)} aria-expanded={note}><Info size={13}/>{aiMode?'AI-assisted plan':'Calculation-based plan'}</button>
   {note&&<p>{aiMode?'Built from your saved business profile, research and comparison. Each test still needs real customer feedback.':'Built from your product, customers, location and saved comparison. It is not an AI interpretation, and each test still needs real customer feedback.'}</p>}
  </div>
 </section>;
}
