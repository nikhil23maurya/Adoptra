import {useEffect,useRef} from 'react';
import {ArrowUpRight,Check,Globe2,LoaderCircle,Search,Sparkles,X} from 'lucide-react';
import type {Activity,Job} from '../core/activity.ts';

const labels={pending:'Waiting',running:'Searching',completed:'Completed',failed:'Stopped',skipped:'Not used'};

export function ResearchActivity({job,operations,sourceCount,sample=false}:{job:Job;operations:Activity[];sourceCount:number;sample?:boolean}){
  const running=job.status==='running',searches=(job.activities??[]).filter(a=>a.kind==='search');
  const searchCount=searches.filter(a=>a.state!=='skipped').length;
  const feed=useRef<HTMLOListElement>(null),follow=useRef(true);
  useEffect(()=>{if(running&&follow.current&&feed.current)feed.current.scrollTop=feed.current.scrollHeight;},[job.activities,running]);
  const current=operations.find(a=>a.state==='running');
  const finished=operations.filter(a=>a.state==='completed'||a.state==='skipped').length;
  const title=running?current?.title??'Preparing your research':job.status==='complete'?'Your research is ready to review':job.status==='cancelled'?'Research stopped':'Research could not finish';
  return <section className={'research-activity '+(running?'activity-running':'activity-settled')} data-testid="research-activity" data-state={job.status} aria-label="Research activity">
    <div className="research-live-heading"><span className="eyebrow">{running?'RESEARCH IN MOTION':'RESEARCH ACTIVITY'}</span><span className="research-live-badge"><i/>{running?'Working now':job.status==='complete'?'Complete':'Stopped'}</span></div>
    <div className="research-focus"><div className="research-orbit" aria-hidden="true"><span/><span/><span/>{running?<Sparkles size={25}/>:job.status==='complete'?<Check size={25}/>:<X size={25}/>}</div><div className="research-focus-copy" key={title} role="status" aria-live="polite"><h3>{title}</h3><p>{running?'Your business details, market searches and sources come together here.':sample?'Prepared assumptions were used. No live searches were made.':job.status==='complete'?'Review the returned sources and findings before exploring growth.':'The completed activity below stays available for review.'}</p></div></div>
    <div className="research-step-track" aria-label={`${finished} of ${operations.length} steps finished`}>{operations.map(a=><span key={a.id} className={'track-'+a.state} title={a.title}/>)}</div>
    <div className="research-activity-counts"><span>{finished} of {operations.length} steps finished</span><span><Search size={12}/>{searchCount} {searchCount===1?'search':'searches'}</span><span><Globe2 size={12}/>{sourceCount} {sourceCount===1?'source':'sources'}</span></div>
    <div className="research-search-heading"><h4>Search activity</h4>{running&&<LoaderCircle className="research-spinner" size={14} aria-hidden="true"/>}</div>
    {searches.length?<ol ref={feed} className="research-search-feed" aria-label="Observed market searches" onScroll={e=>{const list=e.currentTarget;follow.current=list.scrollHeight-list.scrollTop-list.clientHeight<48;}}>{searches.map((a,i)=><li key={a.id} className={'research-search-card search-'+a.state} data-testid="research-search" data-state={a.state} style={{animationDelay:Math.min(i,5)*60+'ms'}}>
      <span className="search-card-icon" aria-hidden="true">{a.state==='running'?<LoaderCircle className="research-spinner" size={17}/>:a.state==='completed'?<Check size={17}/>:a.state==='failed'?<X size={17}/>:<Search size={17}/>}</span>
      <div><div className="search-card-heading"><span>SEARCH {String(i+1).padStart(2,'0')}</span><small>{labels[a.state]}</small></div><p key={a.query??a.title}>{a.query??(a.state==='skipped'?'Live search was not used':'Web search activity')}</p>{!a.query&&a.state!=='skipped'&&<small className="search-query-note">Query details have not been supplied by the research service.</small>}{a.url&&<a href={a.url} target="_blank" rel="noreferrer">Open returned source <ArrowUpRight size={12}/></a>}</div>
    </li>)}</ol>:<div className="research-waiting"><span className="research-waiting-icon" aria-hidden="true"><Search size={18}/></span><div><strong>{running?'Waiting for search updates':'No search activity was recorded'}</strong><p>{running?'Queries will appear when the research service shares them.':'The recorded sources and findings remain available below.'}</p>{running&&<div className="research-scan-lines" aria-hidden="true"><span/><span/><span/></div>}</div></div>}
  </section>;
}
