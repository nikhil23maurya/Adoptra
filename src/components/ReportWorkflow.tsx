import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,Check,Download,TriangleAlert,X} from 'lucide-react';
import {ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Cell,Tooltip,CartesianGrid,PieChart,Pie,RadarChart,PolarGrid,PolarAngleAxis,Radar,LabelList} from 'recharts';
import type {Project,Results} from '../core/types.ts';
import {buildReportModel,levelLabel,type Level,type Stage,type ReportModel} from '../report-model.ts';
import {AdoptionChart,CalibrationChart} from './Charts.tsx';

const tone:Record<Level,string>={good:'#2c7c69',watch:'#b7791f',gap:'#c2410c'};
const blue='#1d4ed8',soft='#dbe6fb';
const tick={fontSize:11,fill:'#64748b'};

function Ring({value,level}:{value:number;level:Level}){
 const r=34,c=2*Math.PI*r;
 return <svg className="rw-ring" viewBox="0 0 88 88" role="img" aria-label={`Overall readiness ${value} out of 100`}><circle cx="44" cy="44" r={r} fill="none" stroke={soft} strokeWidth="8"/><circle cx="44" cy="44" r={r} fill="none" stroke={tone[level]} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${c*value/100} ${c}`} transform="rotate(-90 44 44)"/><text x="44" y="49" textAnchor="middle" className="rw-ring-num">{value}</text></svg>;
}

function Checklist({model,id}:{model:ReportModel;id:'profile'|'data'|'evidence'|'outcome'}){
 const group=model.readiness.find(r=>r.id===id)!;
 return <ul className="rw-checks" aria-label={`${group.label} checks`}>{group.checks.map(c=><li key={c.label} className={c.ok?'ok':'no'}><span aria-hidden="true">{c.ok?<Check size={13}/>:<X size={13}/>}</span>{c.label}<em className="sr-only">{c.ok?' complete':' missing'}</em></li>)}</ul>;
}

function StageChart({stage,model,project,result}:{stage:Stage;model:ReportModel;project:Project;result:Results}){
 const ctx=result.context??project;
 if(stage.id==='outcome')return <div className="rw-chart"><h4>Share of audience using the product</h4><AdoptionChart scenarios={result.scenarios.filter(s=>['baseline','conservative','optimistic'].includes(s.id))} interval={result.params.interval}/></div>;
 if(stage.id==='strategy'){
  const rows=model.strategies.map(s=>({name:s.name.length>26?s.name.slice(0,24)+'…':s.name,full:s.name,final:+s.final.toFixed(1),rec:s.recommended}));
  return <div className="rw-chart"><h4>Share using the product by the end, by approach</h4><ResponsiveContainer width="100%" height={Math.max(190,rows.length*42)}><BarChart data={rows} layout="vertical" margin={{left:6,right:34,top:4,bottom:4}}><CartesianGrid horizontal={false} stroke="#e5ecf8"/><XAxis type="number" tick={tick} axisLine={false} tickLine={false} unit="%"/><YAxis type="category" dataKey="name" width={150} tick={tick} axisLine={false} tickLine={false}/><Tooltip formatter={(v)=>[String(v)+'%','Using the product']} labelFormatter={(_,p)=>p?.[0]?.payload?.full}/><Bar isAnimationActive={false} dataKey="final" radius={[0,5,5,0]}>{rows.map((r,i)=><Cell key={i} fill={r.rec?tone.good:r.name.startsWith('No extra')?'#94a3b8':blue}/>)}<LabelList dataKey="final" position="right" formatter={(v)=>String(v)+'%'} style={{fontSize:11,fill:'#334155'}}/></Bar></BarChart></ResponsiveContainer><p className="rw-legend"><i style={{background:tone.good}}/>Recommended test <i style={{background:'#94a3b8'}}/>Baseline <i style={{background:blue}}/>Other</p></div>;
 }
 if(stage.id==='evidence'){
  const data=[{name:'From sources',value:model.mix.source,fill:blue},{name:'From your details',value:model.mix.user,fill:tone.good},{name:'Assumptions',value:model.mix.assumption,fill:'#cbd5e1'}].filter(d=>d.value>0);
  return <div className="rw-chart"><h4>What the findings rest on</h4>{data.length?<div className="rw-donut"><ResponsiveContainer width={190} height={190}><PieChart><Pie isAnimationActive={false} data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={2} stroke="none">{data.map(d=><Cell key={d.name} fill={d.fill}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><ul>{data.map(d=><li key={d.name}><i style={{background:d.fill}}/>{d.name}<b>{d.value}</b></li>)}</ul></div>:<p className="caption">No findings were recorded yet.</p>}<Checklist model={model} id="evidence"/></div>;
 }
 if(stage.id==='data')return <div className="rw-chart"><h4>{ctx.calibration?'Fitted growth against your records':'Data readiness'}</h4>{ctx.calibration&&<CalibrationChart calibration={ctx.calibration}/>}<Checklist model={model} id="data"/></div>;
 if(stage.id==='profile')return <div className="rw-chart"><h4>Profile completeness</h4><Checklist model={model} id="profile"/></div>;
 return <div className="rw-chart"><h4>Suggested tests, in order</h4><ol className="rw-plan">{model.plan.map(a=><li key={a.id}><span>{a.stage}</span><strong>{a.title}</strong><small>Measure: {a.measure.slice(0,2).join(', ')}</small></li>)}</ol></div>;
}

export function ReportWorkflow({project,result,exporting,error,onDownload,onClose}:{project:Project;result:Results;exporting:boolean;error:string;onDownload:()=>void;onClose:()=>void}){
 const model=useMemo(()=>buildReportModel(project,result),[project,result]);
 const [active,setActive]=useState<Stage['id']>(()=>model.stages.find(s=>s.level!=='good')?.id??'outcome');
 const dialog=useRef<HTMLDivElement>(null),previous=useRef<Element|null>(null);
 useEffect(()=>{previous.current=document.activeElement;const body=document.body.style.overflow;document.body.style.overflow='hidden';dialog.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};window.addEventListener('keydown',key);return()=>{window.removeEventListener('keydown',key);document.body.style.overflow=body;(previous.current as HTMLElement|null)?.focus?.();};},[onClose]);
 const stage=model.stages.find(s=>s.id===active)!,c=model.company;
 const short:Record<string,string>={profile:'Profile',data:'Data',evidence:'Evidence',outcome:'Outcome'},radar=model.readiness.map(r=>({area:short[r.id]??r.label,score:r.score}));
 return createPortal(<div className="rw-overlay" role="dialog" aria-modal="true" aria-labelledby="rw-title" ref={dialog} tabIndex={-1}>
  <div className="rw-sheet">
   <header className="rw-head"><div><span className="eyebrow">GROWTH REPORT</span><h2 id="rw-title">{c.name}</h2><p>{c.product}</p></div><div className="rw-head-actions"><button className="button dark" disabled={exporting} onClick={onDownload}><Download size={15}/>{exporting?'Preparing PDF…':'Download PDF'}</button><button className="icon-button" aria-label="Close report" onClick={onClose}><X size={18}/></button></div></header>
   {error&&<div className="error" role="alert">{error}</div>}
   <section className="rw-kpis" aria-label="Headline numbers">
    <div className="rw-kpi rw-score"><Ring value={model.overall} level={model.overallLevel}/><div><span>READINESS</span><strong style={{color:tone[model.overallLevel]}}>{levelLabel[model.overallLevel]}</strong><small>Share of {model.readiness.reduce((s,r)=>s+r.total,0)} checks passed</small></div></div>
    <div className="rw-kpi"><span>USING IT BY WEEK {result.params.weeks}</span><strong>{model.base.final.toFixed(1)}%</strong><small>Range {model.end.low.toFixed(0)} to {model.end.high.toFixed(0)}%</small></div>
    <div className="rw-kpi"><span>HALF THE AUDIENCE</span><strong>{model.summary.time===null?'Not reached':model.summary.time.toFixed(1)+' wks'}</strong><small>{model.summary.reached} of {model.summary.total} runs got there</small></div>
    <div className="rw-kpi"><span>TO FIX FIRST</span><strong>{model.gaps.filter(g=>g.priority==='High').length||'None'}</strong><small>{model.gaps.length} improvement{model.gaps.length===1?'':'s'} in total</small></div>
    <div className="rw-radar" aria-hidden="true"><ResponsiveContainer width="100%" height={150}><RadarChart data={radar} outerRadius={42} margin={{top:10,right:34,bottom:10,left:34}}><PolarGrid stroke="#d3def5"/><PolarAngleAxis dataKey="area" tick={{fontSize:9,fill:'#64748b'}}/><Radar isAnimationActive={false} dataKey="score" stroke={blue} fill={blue} fillOpacity={.2}/></RadarChart></ResponsiveContainer></div>
   </section>
   <section aria-label="Report workflow"><div className="rw-section-label"><span className="eyebrow">YOUR ANALYSIS, STEP BY STEP</span><small>Select a step to see its details and what to improve.</small></div>
    <ol className="rw-flow">{model.stages.map((s,i)=><li key={s.id} style={{['--i' as string]:i}} className={'rw-step '+s.level+(s.id===active?' active':'')}>
     <button type="button" aria-pressed={s.id===active} aria-label={`Step ${s.step}: ${s.title}. ${levelLabel[s.level]}. ${s.needs.length} to improve.`} onClick={()=>setActive(s.id)}>
      <span className="rw-num">{s.step}</span><strong>{s.title}</strong><span className="rw-stat">{s.stat}</span><span className="rw-chip" style={{['--tone' as string]:tone[s.level]}}><i/>{levelLabel[s.level]}</span>{s.needs.length>0&&<span className="rw-flag" title={`${s.needs.length} to improve`}><TriangleAlert size={12}/>{s.needs.length}</span>}
     </button>{i<model.stages.length-1&&<span className="rw-link" aria-hidden="true"><ArrowRight size={14}/></span>}
    </li>)}</ol>
   </section>
   <section className="rw-detail" key={stage.id} aria-live="polite">
    <div className="rw-detail-main"><span className="eyebrow">STEP {stage.step} OF {model.stages.length}</span><h3>{stage.title}</h3><p className="rw-caption">{stage.caption}</p>
     <ul className="rw-facts">{stage.details.map((d,i)=><li key={i}>{d}</li>)}</ul>
     <h4>{stage.needs.length?'What to improve':'Nothing urgent here'}</h4>
     {stage.needs.length>0?<ul className="rw-needs">{stage.needs.map((g,i)=><li key={i} className={g.priority.toLowerCase()}><span className="rw-prio">{g.priority}</span><div><strong>{g.area}</strong><p>{g.issue}</p><p className="rw-fix"><b>Do this:</b> {g.fix}</p></div></li>)}</ul>:<p className="caption">This step has what it needs. Review the next one.</p>}
    </div>
    <StageChart stage={stage} model={model} project={project} result={result}/>
   </section>
   <footer className="rw-foot"><p>The PDF is a short report with charts and tables: summary, outlook, comparison, what to improve and next steps.</p><div><button className="button secondary" onClick={onClose}>Back to my analysis</button><button className="button dark" disabled={exporting} onClick={onDownload}><Download size={15}/>{exporting?'Preparing PDF…':'Download PDF report'}</button></div></footer>
  </div>
 </div>,document.body);
}
