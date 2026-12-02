import {useEffect,useRef,useState} from 'react';
import {ArrowRight,ArrowUpRight,Check,Search,Square,X,Activity as ActivityIcon} from 'lucide-react';
import type {Job} from '../core/activity.ts';
import type {Project} from '../core/types.ts';
import {api} from '../api.ts';
import {ResearchIntelligence} from './ResearchIntelligence.tsx';

function host(url:string){try{return new URL(url).hostname.replace(/^www\./,'');}catch{return 'Source';}}
export function ResearchV2({project,job,aiAvailable,onStart,onReview,onCancel}:{project:Project;job:Job|null;aiAvailable:boolean;onStart:(mode:'live'|'sample')=>void;onReview:()=>void;onCancel:()=>void}){
  const [record,setRecord]=useState<Job|null>(null),[logs,setLogs]=useState(false);
  const dialog=useRef<HTMLElement>(null),closeButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{if(!logs)return;const previous=document.activeElement as HTMLElement|null;closeButton.current?.focus();const keyboard=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();setLogs(false);}if(event.key==='Tab'){const controls=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button,a[href]')??[]),first=controls[0],last=controls.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};document.addEventListener('keydown',keyboard);return()=>{document.removeEventListener('keydown',keyboard);previous?.focus();};},[logs]);
  useEffect(()=>{let alive=true;void api<Job|null>(`/projects/${project.id}/research-record`).then(v=>{if(alive)setRecord(v);}).catch(()=>null);return()=>{alive=false;};},[project.id,project.research]);
  const observed=job??record,running=job?.status==='running',complete=!job&&!!project.research;
  const activities=observed?.activities??[],phases=activities.filter(a=>a.id.startsWith('phase:'));
  const current=phases.find(a=>a.state==='running'),queries=activities.filter(a=>a.kind==='search'&&a.state!=='skipped');
  const phaseDescriptions:Record<string,string>={'phase:0':'Checking your business details.','phase:1':'Reviewing the business context you supplied.','phase:2':'Investigating customer needs, comparable products and routes to market.','phase:3':'Organising returned findings and their references.','phase:4':'Checking available historical customer records.','phase:5':'Preparing the growth assumptions for your review.','phase:6':'Checking the research inputs before your growth analysis.'};
  const sources=activities.filter(a=>a.kind==='source'&&a.url&&a.state==='completed');
  const sourceList=sources.length?sources.map(a=>({title:a.title,url:a.url!})):complete?project.research!.sources:[];
  const evidence=activities.filter(a=>a.kind==='finding');
  const done=phases.filter(a=>a.state==='completed'||a.state==='skipped').length;
  return <section className={`v2-research ${running?'v2-research-active':''}`} data-testid="research-workspace" data-state={job?.status??(complete?'complete':'ready')}>
    <div className="v2-heading"><div><span className="eyebrow">02 / MARKET INTELLIGENCE</span><h1>{running?'Researching your market.':complete?'Research completed.':job?'Research stopped.':'Investigate your market.'}</h1><p>{running?phaseDescriptions[current?.id??'']??'Connecting your business with market evidence.':complete?'Your evidence and model inputs are ready to review.':'Your business, customers, competitors and market evidence.'}</p></div>
      {running?<button className="button secondary" onClick={onCancel}><Square size={14}/>Cancel research</button>:complete?<button className="button dark" onClick={onReview}>Review model inputs<ArrowRight size={15}/></button>:<button className="button dark" disabled={!aiAvailable||!project.reviewed} onClick={()=>onStart('live')}>Research my market<ArrowRight size={15}/></button>}
    </div>
    {job?.error&&<div className="error" role="alert">{job.error}</div>}
    {!aiAvailable&&!complete&&<div className="notice">The AI provider is unavailable. Your business is saved. <button className="text-button" onClick={()=>onStart('sample')}>Use explicitly labelled sample assumptions</button></div>}
    {complete&&project.research?.mode==='sample'&&<div className="notice">Sample assumptions — no live market research was performed.</div>}
    <div className="v2-research-layout">
      <ResearchIntelligence company={project.company} research={complete?project.research:null} running={running} status={job?.status??(complete?"complete":"ready")} phaseTitle={running?current?.title??"Connecting business context and evidence":complete?"Evidence ready for review":"Your business is the starting point"} sourceCount={sourceList.length} queryCount={queries.length}/>
      <aside className="v2-research-feed" data-testid="research-activity" data-state={observed?.status??(complete?'complete':'ready')}>
        <div className="v2-feed-heading"><ActivityIcon size={17}/><strong>Evidence stream</strong><button className="text-button" onClick={()=>setLogs(true)}>Full log</button></div>
        <div className="v2-research-counts"><span><b>{done}</b> / 7 stages</span><span><b>{queries.length}</b> {queries.length===1?'search':'searches'}</span><span><b>{sourceList.length}</b> {sourceList.length===1?'source':'sources'}</span></div>
        <div className="v2-stage-track">{Array.from({length:7},(_,i)=>{const p=phases.find(a=>a.id===`phase:${i}`);return <span key={i} className={p?.state??'pending'} title={p?.title??'Upcoming stage'}/>;})}</div>
        <div className="v2-feed-scroll">
          <span className="eyebrow">SEARCH QUERIES</span>
          {queries.length?queries.slice(-4).map(a=><article className="v2-query" key={a.id} data-testid="research-search" data-state={a.state}><Search size={15}/><div><strong>{a.query??'Query metadata not supplied'}</strong><small>{a.state}</small>{a.url&&<a href={a.url} target="_blank" rel="noreferrer">Returned source<ArrowUpRight size={12}/></a>}</div></article>):<p className="caption">{running?'Waiting for returned search details.':'No search queries recorded.'}</p>}
          <span className="eyebrow">RETURNED SOURCES</span>
          {running&&sourceList.length===0&&<div className="rp-feed-wait"><div className="rp-wait-signal" aria-hidden="true"><i/><i/><i/><i/><i/></div><strong>Connecting market evidence</strong><p>Returned sources will appear here as the research progresses.</p></div>}
          {sourceList.slice(-5).map(s=><a className="v2-source" href={s.url} key={s.url} target="_blank" rel="noreferrer"><span>{host(s.url)}<ArrowUpRight size={12}/></span><strong>{s.title}</strong></a>)}
          {!!evidence.length&&<div className="v2-incoming-evidence"><Check size={14}/><span>{evidence.length} findings validated</span><p>{evidence.at(-1)?.title}</p></div>}
        </div>
      </aside>
    </div>
    {logs&&<div className="v2-drawer-backdrop" onClick={()=>setLogs(false)}><aside ref={dialog} className="v2-drawer" role="dialog" aria-modal="true" aria-label="Full research log" onClick={e=>e.stopPropagation()}><header><h2>Research record</h2><button ref={closeButton} aria-label="Close research log" className="icon-button" onClick={()=>setLogs(false)}><X size={20}/></button></header><p className="caption">Observed provider events and validated outputs. No internal AI reasoning is shown.</p>{activities.map(a=><article className="v2-log" key={a.id}><span>{a.kind} · {a.state}</span><strong>{a.query??a.title}</strong><p>{a.detail}</p>{a.url&&<a href={a.url} target="_blank" rel="noreferrer">{host(a.url)}</a>}</article>)}</aside></div>}
  </section>;
}
