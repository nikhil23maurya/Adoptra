import {useEffect,useState} from 'react';
import {Globe,FileText,ScanLine,WandSparkles,Check,ShieldCheck,ArrowRight} from 'lucide-react';
import type {Job} from '../core/activity.ts';

const stages=['Check website','Read public pages','Extract business details','Ready to review'];
export function WebsiteResearchScene({job,website}:{job:Job;website:string}){
  const [visible,setVisible]=useState(()=>!document.hidden);
  useEffect(()=>{const changed=()=>setVisible(!document.hidden);document.addEventListener('visibilitychange',changed);return()=>document.removeEventListener('visibilitychange',changed);},[]);
  const running=job.status==='running',pages=(job.activities??[]).filter(activity=>activity.kind==='source'),latest=pages.slice(-3);
  let domain=website;try{domain=new URL(/^https:\/\//.test(website)?website:'https://'+website).hostname;}catch{/* The entry form validates the address. */}
  return <div className="website-research-scene" data-testid="website-research-scene" data-animating={running&&visible} data-status={job.status} aria-label="Website reading and business profile extraction">
    <div className="website-scene-status"><span><i/>{running?'WEBSITE RESEARCH IN PROGRESS':'WEBSITE RESEARCH COMPLETE'}</span><span><ShieldCheck size={13}/>Public pages only</span></div>
    <div className="website-scene-workspace">
      <div className="website-scan-browser">
        <div className="website-browser-toolbar"><span className="website-browser-dots"><i/><i/><i/></span><span><Globe size={12}/>{domain}</span></div>
        <div className="website-browser-page" aria-hidden="true"><div className="website-wire-nav"><b/><span/><span/><span/></div><div className="website-wire-hero"><div><b/><b/><span/><span/><i/></div><div className="website-wire-art"><Globe size={46}/><span/><span/></div></div><div className="website-wire-cards"><i/><i/><i/></div><div className="website-page-scan"/></div>
        <div className="website-browser-reading"><ScanLine size={15}/>{job.stage<2?'Reading published website content':'Matching details to source evidence'}<span className="website-live-dots" aria-hidden="true"><i/><i/><i/></span></div>
      </div>
      <div className="website-extraction-connector" aria-hidden="true"><span/><ArrowRight size={20}/></div>
      <div className="website-extraction-card"><span className="website-extraction-icon"><WandSparkles size={22}/></span><h3>Your business profile</h3><p>AI organises the details supported by your website.</p><div className="website-extraction-fields">{['Product & use case','Customers & their problem','Differentiation & alternatives','Business model & channels'].map((field,index)=><div key={field} style={{animationDelay:index*.22+'s'}}><FileText size={13}/><span>{field}</span><i/></div>)}</div><small>Source quotes attached · review before saving</small></div>
    </div>
    <div className="website-scene-pages"><strong>{job.websiteProgress?.pagesRead??0} public pages read</strong><div>{latest.length?latest.map(page=><span key={page.id} title={page.url}><FileText size={12}/>{page.title}</span>):<span className="website-pages-pending">Page titles appear as they are retrieved.</span>}</div></div>
    <div className="website-scene-stages">{stages.map((stage,index)=><span key={stage} data-state={job.completed.includes(index)?'complete':running&&job.stage===index?'active':'pending'}><i>{job.completed.includes(index)?<Check size={11}/>:index+1}</i>{stage}</span>)}</div>
    <div className="website-scene-message" role="status">{job.message}</div>
  </div>;
}
