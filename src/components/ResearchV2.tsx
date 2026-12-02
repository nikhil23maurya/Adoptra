import {useEffect,useState} from 'react';
import {ArrowRight,ArrowUpRight,Check,Search,Square,X,Activity as ActivityIcon} from 'lucide-react';
import type {Job} from '../core/activity.ts';
import type {Project} from '../core/types.ts';
import {api} from '../api.ts';

const names=['Business','Customers','Competitors','Market'];
const nodes=[[190,150],[600,150],[190,430],[600,430]];
function host(url:string){try{return new URL(url).hostname.replace(/^www\./,'');}catch{return 'Source';}}
export function ResearchV2({project,job,aiAvailable,onStart,onReview,onCancel}:{project:Project;job:Job|null;aiAvailable:boolean;onStart:(mode:'live'|'sample')=>void;onReview:()=>void;onCancel:()=>void}){
  const [record,setRecord]=useState<Job|null>(null),[logs,setLogs]=useState(false);
  useEffect(()=>{let alive=true;void api<Job|null>(`/projects/${project.id}/research-record`).then(v=>{if(alive)setRecord(v);}).catch(()=>null);return()=>{alive=false;};},[project.id,project.research]);
  const observed=job??record,running=job?.status==='running',complete=!job&&!!project.research;
  const activities=observed?.activities??[],phases=activities.filter(a=>a.id.startsWith('phase:'));
  const current=phases.find(a=>a.state==='running'),queries=activities.filter(a=>a.kind==='search'&&a.state!=='skipped');
  const sources=activities.filter(a=>a.kind==='source'&&a.url&&a.state==='completed');
  const sourceList=sources.length?sources.map(a=>({title:a.title,url:a.url!})):complete?project.research!.sources:[];
  const evidence=activities.filter(a=>a.kind==='finding');
  const done=phases.filter(a=>a.state==='completed'||a.state==='skipped').length;
  return <section className={`v2-research ${running?'v2-research-active':''}`} data-testid="research-workspace" data-state={job?.status??(complete?'complete':'ready')}>
    <div className="v2-heading"><div><span className="eyebrow">02 / MARKET INTELLIGENCE</span><h1>{running?'Researching your market.':complete?'Research completed.':job?'Research stopped.':'Investigate your market.'}</h1><p>{running?current?.detail??'Provider request processing.':complete?'Your evidence and model inputs are ready to review.':'Your business, customers, competitors and market evidence.'}</p></div>
      {running?<button className="button secondary" onClick={onCancel}><Square size={14}/>Cancel research</button>:complete?<button className="button dark" onClick={onReview}>Review model inputs<ArrowRight size={15}/></button>:<button className="button dark" disabled={!aiAvailable||!project.reviewed} onClick={()=>onStart('live')}>Research my market<ArrowRight size={15}/></button>}
    </div>
    {job?.error&&<div className="error" role="alert">{job.error}</div>}
    {!aiAvailable&&!complete&&<div className="notice">The AI provider is unavailable. Your business is saved. <button className="text-button" onClick={()=>onStart('sample')}>Use explicitly labelled sample assumptions</button></div>}
    <div className="v2-research-layout">
      <div className="v2-intelligence" aria-label="Research intelligence system">
        <div className="v2-intelligence-top"><span><i className={running?'v2-pulse':''}/>{running?'PROVIDER REQUEST ACTIVE':complete?'EVIDENCE PREPARED':'READY'}</span><span>{project.company.name}</span></div>
        <svg viewBox="0 0 790 580" aria-hidden="true">
          <defs><pattern id="research-grid" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#dce4f1"/></pattern></defs>
          <rect width="790" height="580" fill="url(#research-grid)"/>
          <g className="v2-research-connections">{nodes.map(([x,y],i)=><g key={i}><path d={`M395 290 Q${x} 290 ${x} ${y}`} className="v2-connection-track"/><path d={`M395 290 Q${x} 290 ${x} ${y}`} className="v2-evidence-flow" style={{animationDelay:`${i*.35}s`}}/></g>)}</g>
          <g className="v2-engine-orbit"><circle cx="395" cy="290" r="105"/><circle cx="395" cy="290" r="85"/></g>
          <circle cx="395" cy="290" r="63" fill="#244bd5"/>
          <image href="/brand/adoptra-icon.svg" x="368" y="245" width="54" height="54"/>
          <text x="395" y="318" textAnchor="middle" fill="white" fontSize="13" fontWeight="600">ADOPTRA AI</text>
          {nodes.map(([x,y],i)=><g key={i}><rect x={x-79} y={y-32} width="158" height="64" rx="8" fill="white" stroke="#ced8ec"/><circle cx={x-53} cy={y} r="5" fill={running?'#315cec':'#94a3b8'}/><text x={x-36} y={y+5} fill="#16233f" fontSize="16" fontWeight="600">{names[i]}</text></g>)}
          <g className="v2-scan" opacity=".35"><path d="M100 290 H690" stroke="#315cec" strokeWidth="1"/></g>
        </svg>
        <div className="v2-intelligence-bottom"><strong>{running?current?.title??'Request processing':complete?'Evidence ready for review':'Research starts with your business'}</strong><span>Processing animation · only returned activity is listed</span></div>
      </div>
      <aside className="v2-research-feed" data-testid="research-activity" data-state={observed?.status??(complete?'complete':'ready')}>
        <div className="v2-feed-heading"><ActivityIcon size={17}/><strong>Observed activity</strong><button className="text-button" onClick={()=>setLogs(true)}>Full log</button></div>
        <div className="v2-research-counts"><span><b>{done}</b> / 7 stages</span><span><b>{queries.length}</b> searches</span><span><b>{sourceList.length}</b> sources</span></div>
        <div className="v2-stage-track">{Array.from({length:7},(_,i)=>{const p=phases.find(a=>a.id===`phase:${i}`);return <span key={i} className={p?.state??'pending'} title={p?.title??'Upcoming stage'}/>;})}</div>
        <div className="v2-feed-scroll">
          <span className="eyebrow">SEARCH QUERIES</span>
          {queries.length?queries.slice(-4).map(a=><article className="v2-query" key={a.id} data-testid="research-search" data-state={a.state}><Search size={15}/><div><strong>{a.query??'Query metadata not supplied'}</strong><small>{a.state}</small>{a.url&&<a href={a.url} target="_blank" rel="noreferrer">Returned source<ArrowUpRight size={12}/></a>}</div></article>):<p className="caption">{running?'Waiting for provider search metadata.':'No search queries recorded.'}</p>}
          <span className="eyebrow">RETURNED SOURCES</span>
          {sourceList.slice(-5).map(s=><a className="v2-source" href={s.url} key={s.url} target="_blank" rel="noreferrer"><span>{host(s.url)}<ArrowUpRight size={12}/></span><strong>{s.title}</strong></a>)}
          {!!evidence.length&&<div className="v2-incoming-evidence"><Check size={14}/><span>{evidence.length} findings validated</span><p>{evidence.at(-1)?.title}</p></div>}
        </div>
      </aside>
    </div>
    {logs&&<div className="v2-drawer-backdrop" onClick={()=>setLogs(false)}><aside className="v2-drawer" role="dialog" aria-modal="true" aria-label="Full research log" onClick={e=>e.stopPropagation()}><header><h2>Research record</h2><button aria-label="Close research log" className="icon-button" onClick={()=>setLogs(false)}><X size={20}/></button></header><p className="caption">Observed provider events and validated outputs. No internal AI reasoning is shown.</p>{activities.map(a=><article className="v2-log" key={a.id}><span>{a.kind} · {a.state}</span><strong>{a.query??a.title}</strong><p>{a.detail}</p>{a.url&&<a href={a.url} target="_blank" rel="noreferrer">{host(a.url)}</a>}</article>)}</aside></div>}
  </section>;
}
