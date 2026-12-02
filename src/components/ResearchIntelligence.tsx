import {useEffect,useId,useState} from 'react';
import {ArrowUpRight,Check,Compass} from 'lucide-react';
import type {Company,Research} from '../core/types.ts';

const topics=[
  {name:'Your business',caption:'Product & positioning',x:172,y:105,glyph:'B'},
  {name:'Customers',caption:'Needs & buying behaviour',x:618,y:105,glyph:'C'},
  {name:'Competitors',caption:'Comparable products',x:172,y:325,glyph:'P'},
  {name:'Market',caption:'Channels & geography',x:618,y:325,glyph:'M'},
];
// Decorative geometry only. It represents the research workspace, never model data or provider progress.
const stars=Array.from({length:48},(_,i)=>{const angle=i*Math.PI*2/48,radius=146+(i%5)*11;return {x:395+Math.cos(angle)*radius,y:215+Math.sin(angle)*radius*.82,radius:i%7===0?2.4:1.15};});

export function ResearchIntelligence({company,research,running,status,phaseTitle,sourceCount,queryCount}:{company:Company;research:Research|null;running:boolean;status:string;phaseTitle:string;sourceCount:number;queryCount:number}){
  const [selected,setSelected]=useState(0),[visible,setVisible]=useState(()=>!document.hidden),[compact,setCompact]=useState(()=>matchMedia('(max-width: 760px)').matches);
  const prefix=useId().replace(/:/g,''),complete=status==='complete';
  useEffect(()=>{const changed=()=>setVisible(!document.hidden);document.addEventListener('visibilitychange',changed);return()=>document.removeEventListener('visibilitychange',changed);},[]);
  useEffect(()=>{const media=matchMedia('(max-width: 760px)'),changed=()=>setCompact(media.matches);media.addEventListener('change',changed);return()=>media.removeEventListener('change',changed);},[]);
  const nodes=topics.map((topic,i)=>({...topic,x:compact?(i%2===0?270:520):topic.x,y:compact?(i<2?95:335):topic.y}));
  const details=[
    company.product,
    company.audience,
    research?.comparables.length?research.comparables.slice(0,2).join(' · '):running?'Comparable-product evidence will appear when research returns.':'Comparable-product evidence has not been returned.',
    company.geography,
  ];
  return <div className="v2-intelligence premium-intelligence" data-testid="premium-intelligence" data-animating={running&&visible} data-status={status} aria-label="Research intelligence system">
    <div className="v2-intelligence-top"><span className="rp-system-status"><i/>{running?'RESEARCH IN MOTION':complete?'EVIDENCE CONNECTED':'MARKET INTELLIGENCE'}</span><span className="rp-company" title={company.name}>{company.name}</span></div>
    <svg viewBox={compact?'145 0 500 430':'0 0 790 430'} role="group" aria-label="Interactive research areas">
      <defs>
        <pattern id={prefix+'grid'} width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".75" fill="#cad7ef"/></pattern>
        <radialGradient id={prefix+'field'}><stop stopColor="#dbe7ff" stopOpacity=".8"/><stop offset="1" stopColor="#f8fbff" stopOpacity="0"/></radialGradient>
        <linearGradient id={prefix+'core'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5b85ff"/><stop offset=".52" stopColor="#315cec"/><stop offset="1" stopColor="#183fb7"/></linearGradient>
        <linearGradient id={prefix+'beam'}><stop stopColor="#315cec" stopOpacity="0"/><stop offset=".5" stopColor="#668dff" stopOpacity=".3"/><stop offset="1" stopColor="#315cec" stopOpacity="0"/></linearGradient>
        <filter id={prefix+'shadow'} x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="7" stdDeviation="9" floodColor="#2449ae" floodOpacity=".14"/></filter>
      </defs>
      <g aria-hidden="true">
        <rect width="790" height="430" fill={'url(#'+prefix+'grid)'}/>
        <ellipse cx="395" cy="215" rx="290" ry="205" fill={'url(#'+prefix+'field)'}/>
        <path d="M20 215H770M395 16V414" className="rp-crosshair"/>
        <g className="rp-constellation">{stars.map((star,i)=><circle key={i} cx={star.x} cy={star.y} r={star.radius} style={{animationDelay:-(i%8)*.4+'s'}}/>)}</g>
        <g className="rp-radar"><path d="M395 215L527 121A162 162 0 0 1 557 215Z" fill={'url(#'+prefix+'beam)'}/><circle cx="395" cy="215" r="162"/></g>
        <g className="rp-scan-bands"><path d="M85 155Q395 75 705 155"/><path d="M85 275Q395 355 705 275"/></g>
        {nodes.map((topic,i)=><g key={topic.name} className={selected===i?'rp-route rp-route-selected':'rp-route'}>
          <path d={`M395 215C${395+(i%2===0?-130:130)} 215 ${topic.x} 215 ${topic.x} ${topic.y}`} className="v2-connection-track"/>
          <path d={`M395 215C${395+(i%2===0?-130:130)} 215 ${topic.x} 215 ${topic.x} ${topic.y}`} className="v2-evidence-flow" style={{animationDelay:-i*.6+'s'}}/>
        </g>)}
        <g className="v2-engine-orbit"><circle cx="395" cy="215" r="112"/><circle cx="395" cy="215" r="94"/><path d="M395 103A112 112 0 0 1 507 215"/><circle cx="395" cy="103" r="4" className="rp-orbit-marker"/></g>
        <g className="rp-orbit-inner"><ellipse cx="395" cy="215" rx="133" ry="57" transform="rotate(-28 395 215)"/><ellipse cx="395" cy="215" rx="133" ry="57" transform="rotate(28 395 215)"/></g>
        <circle cx="395" cy="215" r="78" className="rp-core-halo"/>
        <g className="rp-core" filter={'url(#'+prefix+'shadow)'}>
          <circle cx="395" cy="215" r="66" fill={'url(#'+prefix+'core)'}/>
          <path d="M345 187A54 54 0 0 1 442 187" className="rp-core-shine"/>
          <circle cx="395" cy="202" r="34" fill="white"/>
          <image href="/brand/adoptra-icon.svg" x="372" y="179" width="46" height="46"/>
          <text x="395" y="255" textAnchor="middle" className="rp-engine-name">ADOPTRA AI</text>
        </g>
      </g>
      {nodes.map((topic,i)=><g key={topic.name} className={'rp-topic '+(selected===i?'rp-topic-selected':'')} role="button" tabIndex={0} aria-label={'Inspect '+topic.name.toLowerCase()} aria-pressed={selected===i} onClick={()=>setSelected(i)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setSelected(i);}}}>
        <rect x={topic.x-95} y={topic.y-37} width="190" height="74" rx="13" className="rp-topic-card"/>
        <rect x={topic.x-79} y={topic.y-19} width="30" height="34" rx="8" className="rp-topic-icon"/>
        <g transform={`translate(${topic.x-76} ${topic.y-14})`} className="rp-topic-symbol" aria-hidden="true">{i===0?<path d="M4 21V4h10v17M14 9h6v12M2 21h20M7 7h4M7 11h4M7 15h4M7 19h4M17 12h1M17 16h1"/>:i===1?<><circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v2"/></>:i===2?<path d="M4 21V10h4v11M10 21V4h4v17M16 21V13h4v8M2 21h20"/>:<><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6h14M5 18h14"/></>}</g>
        <text x={topic.x-36} y={topic.y-1} className="rp-topic-title">{topic.name}</text>
        <text x={topic.x-36} y={topic.y+17} className="rp-topic-caption">{topic.caption}</text>
        <circle cx={topic.x+80} cy={topic.y-23} r="3" className="rp-topic-indicator"/>
      </g>)}
      <g aria-hidden="true" className="rp-core-caption"><text x="395" y="309" textAnchor="middle">{running?'CONNECTING YOUR MARKET':complete?'READY FOR YOUR NEXT DECISION':'BUILT AROUND YOUR BUSINESS'}</text></g>
    </svg>
    <div className="v2-intelligence-bottom">
      <div className="rp-current-phase"><span className="rp-phase-icon">{complete?<Check size={15}/>:<Compass size={15}/>}</span><strong>{phaseTitle}</strong>{running&&<span className="rp-processing-dots" aria-hidden="true"><i/><i/><i/></span>}</div>
      <div className="rp-context-detail" role="status"><span>{topics[selected].name}</span><p title={details[selected]}>{details[selected]}</p><ArrowUpRight size={13} aria-hidden="true"/></div>
      <div className="rp-evidence-summary"><span>{sourceCount} returned {sourceCount===1?'source':'sources'}</span><span>{queryCount} recorded {queryCount===1?'search':'searches'}</span></div>
    </div>
  </div>;
}
