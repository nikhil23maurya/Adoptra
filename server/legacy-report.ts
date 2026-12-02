import PDFDocument from 'pdfkit';
import {fileURLToPath} from 'node:url';
import {verifyCompletedExperiment} from '../src/core/experiment-integrity.ts';
import {brand} from '../src/brand.ts';
import type {Project,Results} from '../src/core/types.ts';
import {marketSummary,plainText} from '../src/business.ts';
import {buildReportModel,levelLabel,type Level} from '../src/report-model.ts';
import {methodologySources} from './research.ts';

// Short analysis report typeset in Latin Modern (the TeX default family): numbered sections,
// booktabs-style tables, captioned figures. Drawn with vector graphics, so it needs no TeX install.
const font=(name:string)=>fileURLToPath(new URL('./fonts/'+name+'.otf',import.meta.url));
const C={ink:'#111827',text:'#1f2937',muted:'#6b7280',rule:'#9ca3af',hair:'#e5e7eb',blue:brand.palette.forest,band:'#dbe6fb',good:'#2c7c69',watch:'#b7791f',gap:'#c2410c',grey:'#94a3b8'};
const tone:Record<Level,string>={good:C.good,watch:C.watch,gap:C.gap};
const L=54,W=487,TOP=54,LIMIT=782;
const clean=(s:string)=>s.replace(/₹/g,'Rs ').replace(/[^\x20-\x7e\n -ÿ–—‘’“”…•]/g,'-');
type Cell=string|{t:string;color?:string;bold?:boolean};
const pct=(v:number,d=1)=>v.toFixed(d)+'%';

export async function makeReport(project:Project,result:Results):Promise<Buffer>{
 verifyCompletedExperiment(result);
 if(result.context)project={...project,...result.context};
 const m=buildReportModel(project,result),c=m.company,r=m.research,params=result.params;
 const doc=new PDFDocument({size:'A4',margins:{top:TOP,left:L,right:L,bottom:54},bufferPages:true,info:{Title:`${c.name} - growth analysis`,Author:brand.name,Subject:'Technology adoption and growth analysis',Keywords:'adoption, growth, market analysis'}});
 doc.registerFont('R',font('lmroman10-regular'));doc.registerFont('RB',font('lmroman10-bold'));doc.registerFont('RI',font('lmroman10-italic'));doc.registerFont('RBI',font('lmroman10-bolditalic'));doc.registerFont('S',font('lmsans10-regular'));doc.registerFont('SB',font('lmsans10-bold'));
 const chunks:Buffer[]=[];doc.on('data',b=>chunks.push(b));const finished=new Promise<Buffer>((resolve,reject)=>{doc.on('end',()=>resolve(Buffer.concat(chunks)));doc.on('error',reject);});

 // ---------- primitives ----------
 const rule=(y:number,x=L,w=W,lw=.5,color=C.ink)=>{doc.save().lineWidth(lw).strokeColor(color).moveTo(x,y).lineTo(x+w,y).stroke().restore();};
 const ensure=(h:number)=>{if(doc.y+h>LIMIT){doc.addPage();doc.y=TOP;runningHead();}};
 const runningHead=()=>{doc.font('SB').fontSize(7).fillColor(C.blue).text('ADOPTRA  /  GROWTH ANALYSIS',L,34,{characterSpacing:1.2,lineBreak:false});doc.font('S').fontSize(7).fillColor(C.muted).text(clean(c.name),L,34,{width:W,align:'right',lineBreak:false});rule(46,L,W,.4,C.rule);doc.y=TOP+8;};
 const para=(t:string,o:{size?:number;color?:string;width?:number;x?:number;italic?:boolean;gap?:number}={})=>{if(!t)return;const x=o.x??L,w=o.width??W;doc.font(o.italic?'RI':'R').fontSize(o.size??9.8);const h=doc.heightOfString(clean(t),{width:w,lineGap:2.4});ensure(h+4);doc.fillColor(o.color??C.text).text(clean(t),x,doc.y,{width:w,lineGap:2.4,align:'left'});doc.y+=o.gap??5;};
 let sec=0;
 const section=(title:string,numbered=true,keep=110)=>{ensure(keep);doc.y+=8;const y=doc.y;if(numbered){sec++;doc.font('RB').fontSize(13).fillColor(C.blue).text(String(sec),L,y,{width:18,lineBreak:false});}doc.font('RB').fontSize(13).fillColor(C.ink).text(title,L+(numbered?20:0),y,{width:W-20,lineBreak:false});doc.y=y+22;};
 const caption=(label:string,text:string,x=L,w=W)=>{doc.font('RB').fontSize(8.3);const lw=doc.widthOfString(label+' ');doc.fillColor(C.text).text(label+' ',x,doc.y,{width:w,continued:true,lineGap:1.5});doc.font('RI').fontSize(8.3).fillColor(C.muted).text(clean(text),{width:w,lineGap:1.5});void lw;doc.y+=8;};
 const table=(cols:{w:number;head:string;align?:'left'|'right'|'center'}[],rows:Cell[][],o:{size?:number;x?:number}={})=>{
  const size=o.size??8.4,x0=o.x??L,pad=4.2,tw=cols.reduce((s,k)=>s+k.w,0);
  const cell=(v:Cell)=>typeof v==='string'?{t:v}:v;
  const hh=(r:Cell[])=>Math.max(...r.map((v,i)=>{const k=cell(v);doc.font(k.bold?'SB':'S').fontSize(size);return doc.heightOfString(clean(k.t),{width:cols[i].w-pad*2,lineGap:1.4});}))+pad*2;
  const total=rows.reduce((t,r)=>t+hh(r),0)+30;ensure(total<330?total:30+hh(rows[0]??[]));
  rule(doc.y,x0,tw,1.1);let y=doc.y+pad;doc.font('SB').fontSize(size-.4).fillColor(C.ink);
  let x=x0;for(const k of cols){doc.text(k.head,x+pad,y,{width:k.w-pad*2,align:k.align??'left',lineBreak:false});x+=k.w;}
  y+=size+pad+2;rule(y,x0,tw,.5);
  rows.forEach((row,ri)=>{const h=hh(row);if(y+h>LIMIT){rule(y,x0,tw,.5,C.rule);doc.addPage();runningHead();y=doc.y;rule(y,x0,tw,.5);}
   let cx=x0;row.forEach((v,i)=>{const k=cell(v);doc.font(k.bold?'SB':'S').fontSize(size).fillColor(k.color??C.text).text(clean(k.t),cx+pad,y+pad,{width:cols[i].w-pad*2,align:cols[i].align??'left',lineGap:1.4});cx+=cols[i].w;});
   y+=h;if(ri<rows.length-1)rule(y,x0,tw,.25,C.hair);});
  rule(y,x0,tw,1.1);doc.y=y+6;
 };
 const note=(x:number,y:number,t:string,size=7.4,color=C.muted,w=120,align:'left'|'right'|'center'='left')=>{doc.font('S').fontSize(size).fillColor(color).text(clean(t),x,y,{width:w,align,lineBreak:false});};

 // ---------- figures ----------
 const lineChart=(x:number,y:number,w:number,h:number)=>{
  const base=m.base.series,all=m.forecast.flatMap(s=>s.series.map(p=>p.high)),top=Math.max(10,Math.min(100,Math.ceil(Math.max(...all)/10)*10)),weeks=params.weeks;
  const px=(wk:number)=>x+wk/weeks*w,py=(v:number)=>y+h-Math.min(v,top)/top*h;
  const steps=top<=20?5:top<=50?10:25;
  for(let v=0;v<=top;v+=steps){doc.save().lineWidth(.35).strokeColor(C.hair).moveTo(x,py(v)).lineTo(x+w,py(v)).stroke().restore();note(x-30,py(v)-3,v+'%',7,C.muted,26,'right');}
  rule(y+h,x,w,.7,C.ink);
  for(let i=0;i<=4;i++){const wk=Math.round(weeks*i/4);note(px(wk)-14,y+h+4,String(wk),7,C.muted,28,'center');}
  note(x,y+h+14,'Weeks from the start',7.4,C.muted,w,'center');
  doc.save();doc.fillColor(C.blue).fillOpacity(.13);base.forEach((p,i)=>{const X=px(p.week),Y=py(p.high);i?doc.lineTo(X,Y):doc.moveTo(X,Y);});[...base].reverse().forEach(p=>doc.lineTo(px(p.week),py(p.low)));doc.closePath().fill();doc.restore();
  const style:Record<string,{color:string;dash:boolean;w:number}>={conservative:{color:C.grey,dash:true,w:1.1},baseline:{color:C.blue,dash:false,w:1.8},optimistic:{color:C.good,dash:true,w:1.1}};
  for(const s of m.forecast){const st=style[s.id];doc.save().lineWidth(st.w).strokeColor(st.color);if(st.dash)doc.dash(3,{space:2.2});s.series.forEach((p,i)=>{const X=px(p.week),Y=py(p.mean);i?doc.lineTo(X,Y):doc.moveTo(X,Y);});doc.stroke().restore();}
  let lx=x+8;const ly=y-18;for(const [id,label] of [['conservative','Slower growth'],['baseline','Current assumptions'],['optimistic','Faster growth']] as const){const st=style[id];doc.save().lineWidth(st.w).strokeColor(st.color);if(st.dash)doc.dash(3,{space:2.2});doc.moveTo(lx,ly+8).lineTo(lx+16,ly+8).stroke().restore();note(lx+20,ly+4.6,label,7.4,C.text,90);lx+=116;}
  doc.save().fillColor(C.blue).fillOpacity(.13).rect(lx,ly+4,12,8).fill().restore();note(lx+16,ly+4.6,'Range of outcomes',7.4,C.text,90);
 };
 const barChart=(x:number,y:number,w:number,rows:{label:string;value:number;color:string;text:string}[],labelW=168)=>{
  const max=Math.max(10,Math.ceil(Math.max(...rows.map(r=>r.value))/10)*10),rowH=17,bw=w-labelW-44;
  rows.forEach((row,i)=>{const yy=y+i*rowH;doc.font('S').fontSize(7.8);const label=doc.widthOfString(clean(row.label))>labelW-8?clean(row.label).slice(0,Math.floor((labelW-12)/3.9))+'...':clean(row.label);note(x,yy+3.5,label,7.8,C.text,labelW-6,'right');const len=Math.max(1.5,row.value/max*bw);doc.save().fillColor(row.color).rect(x+labelW,yy+2,len,rowH-6).fill().restore();note(x+labelW+len+4,yy+3.5,row.text,7.6,C.ink,48);});
  doc.save().lineWidth(.7).strokeColor(C.ink).moveTo(x+labelW,y).lineTo(x+labelW,y+rows.length*rowH).stroke().restore();
  return y+rows.length*rowH;
 };
 const donut=(cx:number,cy:number,R:number,r:number,parts:{v:number;color:string}[])=>{
  const total=parts.reduce((s,p)=>s+p.v,0);if(!total)return;let a=-Math.PI/2;
  const pt=(rad:number,ang:number)=>`${(cx+rad*Math.cos(ang)).toFixed(2)} ${(cy+rad*Math.sin(ang)).toFixed(2)}`;
  for(const p of parts.filter(p=>p.v>0)){const sweep=p.v/total*Math.PI*2;if(p.v===total){doc.save().fillColor(p.color).circle(cx,cy,R).fill().restore();doc.save().fillColor('#ffffff').circle(cx,cy,r).fill().restore();break;}const e=a+sweep,big=sweep>Math.PI?1:0;doc.save().fillColor(p.color).path(`M ${pt(R,a)} A ${R} ${R} 0 ${big} 1 ${pt(R,e)} L ${pt(r,e)} A ${r} ${r} 0 ${big} 0 ${pt(r,a)} Z`).fill().restore();a=e;}
 };

 // ---------- page 1: title block ----------
 doc.image(fileURLToPath(new URL('../public/brand/adoptra-logo.png',import.meta.url)),L+W-88,30,{width:88});
 doc.font('SB').fontSize(7.2).fillColor(C.blue).text('GROWTH ANALYSIS  /  CONFIDENTIAL',L,38,{characterSpacing:1.3,lineBreak:false});
 rule(60,L,W,.8);
 doc.font('RB').fontSize(27).fillColor(C.ink).text(clean(c.name),L,76,{width:W});
 doc.font('RI').fontSize(12.5).fillColor(C.muted).text(clean(c.product),L,doc.y+1,{width:W});
 doc.font('S').fontSize(7.6).fillColor(C.muted).text(clean([c.geography,c.industry,'Prepared '+new Date(result.createdAt).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'long',year:'numeric'}),'Run '+result.id.slice(0,8)].join('   |   ')),L,doc.y+7,{width:W});
 doc.y+=10;rule(doc.y,L,W,.4,C.rule);doc.y+=6;

 section('Summary');
 para(`${m.summary.headline} ${m.summary.explanation}`);
 para(`Readiness for acting on this analysis is ${m.overall} out of 100 (${levelLabel[m.overallLevel].toLowerCase()}). `+(m.gaps.filter(g=>g.priority==='High').length?`${m.gaps.filter(g=>g.priority==='High').length} high-priority gap${m.gaps.filter(g=>g.priority==='High').length===1?'':'s'} should be closed before committing budget (section 4).`:'No high-priority gaps were found; section 4 lists smaller improvements.'),{gap:8});
 // headline numbers, booktabs rows
 {const y0=doc.y,cw=W/4;rule(y0,L,W,1.1);const kp:[string,string,string][]=[[pct(m.base.final),`using it by week ${params.weeks}`,`range ${m.end.low.toFixed(0)} to ${m.end.high.toFixed(0)}%`],[m.summary.time===null?'n/a':m.summary.time.toFixed(1)+' wk','to reach half the audience',`${m.summary.reached} of ${m.summary.total} runs got there`],[String(m.overall),'readiness score',`${m.readiness.reduce((s,x)=>s+x.passed,0)} of ${m.readiness.reduce((s,x)=>s+x.total,0)} checks passed`],[String(m.gaps.length),'improvements listed',`${m.gaps.filter(g=>g.priority==='High').length} high priority`]];
  kp.forEach((k,i)=>{const x=L+i*cw;doc.font('RB').fontSize(21).fillColor(i===2?tone[m.overallLevel]:C.ink).text(k[0],x+6,y0+8,{width:cw-8,lineBreak:false});note(x+6,y0+35,k[1].toUpperCase(),6.6,C.muted,cw-10);note(x+6,y0+45,k[2],7.4,C.text,cw-10);if(i)doc.save().lineWidth(.3).strokeColor(C.hair).moveTo(x,y0+6).lineTo(x,y0+56).stroke().restore();});
  rule(y0+62,L,W,1.1);doc.y=y0+72;}
 // profile table (left) + readiness bars (right)
 {const y0=doc.y;ensure(190);const top=doc.y;
  table([{w:66,head:'Item'},{w:170,head:'Detail'}],[['Product',c.product],['Customers',c.audience==='Not sure yet'?'Not yet defined':c.audience],['Location',c.geography==='Not sure yet'?'Not yet defined':c.geography],['Audience',marketSummary(c)],['Stage',c.type==='existing'?(c.existingAdoptersBasis==='placeholder'?'Launched, customer count unknown':`Launched, ${c.existingAdopters.toLocaleString('en-IN')} customers`):'Not launched yet'],['Revenue',c.businessModel||'Not stated'],['Channels',c.channels||'Not stated']],{x:L});
  caption('Table 1.','Business profile used for this analysis.',L,236);const leftEnd=doc.y;
  const fx=L+262,fw=225;let yy=top+2;doc.font('SB').fontSize(7.8).fillColor(C.ink).text('Readiness by area',fx,yy,{lineBreak:false});yy+=16;
  for(const rd of m.readiness){note(fx,yy+2.5,rd.label,7.8,C.text,78);doc.save().fillColor('#eef2f9').rect(fx+82,yy,100,10).fill().restore();doc.save().fillColor(tone[rd.level]).rect(fx+82,yy,Math.max(1.5,rd.score),10).fill().restore();note(fx+188,yy+2.2,`${rd.score}  (${rd.passed}/${rd.total})`,7.4,C.ink,40);yy+=22;}
  rule(yy-4,fx,fw,.4,C.hair);note(fx,yy+2,'Each bar is the share of checks passed. Green 75+, amber 45 to 74, red below 45.',7,C.muted,fw);
  doc.y=Math.max(leftEnd,yy+28);doc.save();doc.font('RB').fontSize(8.3).fillColor(C.text).text('Figure 1. ',fx,yy+30,{continued:true,width:fw}).font('RI').fillColor(C.muted).text('Readiness scores.',{width:fw});doc.restore();doc.y=Math.max(leftEnd,yy+44);void y0;}

 // at a glance: what holds up, what to fix first
 {const solid=[...m.readiness.filter(x=>x.id!=='profile'),...m.readiness.filter(x=>x.id==='profile')].flatMap(x=>x.checks.filter(k=>k.ok).map(k=>k.label)).slice(0,4),fix=m.gaps.slice(0,3).map(g=>`${g.area}: ${g.fix}`);
  const colW=236,render=(x:number,y:number,title:string,color:string,items:string[],empty:string)=>{doc.font('RB').fontSize(10).fillColor(C.ink).text(title,x,y,{width:colW,lineBreak:false});rule(y+14,x,colW,.5,color);let yy=y+20;(items.length?items:[empty]).forEach(t=>{doc.font('R').fontSize(9).fillColor(C.text);const h=doc.heightOfString(clean(t),{width:colW-12,lineGap:1.8});doc.save().fillColor(color).circle(x+3,yy+5,2).fill().restore();doc.text(clean(t),x+12,yy,{width:colW-12,lineGap:1.8});yy+=h+5;});return yy;};
  doc.font('R').fontSize(9);const need=(arr:string[])=>arr.reduce((t,v)=>t+doc.heightOfString(clean(v),{width:colW-12,lineGap:1.8})+5,0)+30;ensure(Math.max(need(solid),need(fix),50)+8);
  const y=doc.y+4,e1=render(L,y,'What holds up',C.good,solid,'Nothing is fully in place yet.'),e2=render(L+W-colW,y,'Fix first',C.gap,fix,'No gaps found.');doc.y=Math.max(e1,e2)+2;}

 // ---------- growth outlook ----------
 section('Growth outlook',true,300);
 para(`With current assumptions, an average of ${pct(m.base.final)} of the audience uses the product by week ${params.weeks}. Most of the ${params.repetitions} repeated runs end between ${m.end.low.toFixed(0)}% and ${m.end.high.toFixed(0)}%. These are possible outcomes to test, not forecasts.`);
 ensure(235);{const y=doc.y+24;lineChart(L+32,y,W-34,150);doc.y=y+184;}
 caption('Figure 2.',`Share of the audience using the product over ${params.weeks} weeks, three scenarios. The shaded band is the spread across repeated runs of the current assumptions.`);

 // ---------- ways to grow ----------
 section('Ways to grow',true,250);
 para(m.decision.explanation);
 {ensure(40+m.strategies.length*17);const y=doc.y+2;const end=barChart(L,y,W,m.strategies.map(s=>({label:s.name,value:s.final,color:s.recommended?C.good:s.id==='baseline'?C.grey:C.blue,text:pct(s.final)})));doc.y=end+8;}
 caption('Figure 3.','Share of the audience using the product at the end, by approach. Green marks the approach that improved the comparison; grey is the baseline.');
 table([{w:195,head:'Approach'},{w:72,head:'Using it at end',align:'right'},{w:72,head:'Weeks to half',align:'right'},{w:78,head:'Runs reaching half',align:'right'},{w:70,head:'vs baseline',align:'right'}],m.strategies.map(s=>[{t:s.name+(s.recommended?'  (suggested test)':''),bold:s.recommended,color:s.recommended?C.good:undefined},pct(s.final),s.week===null?'n/a':s.week.toFixed(1),`${s.reached} of ${s.total}`,s.id==='baseline'?'-':(s.deltaFinal>=0?'+':'')+s.deltaFinal.toFixed(1)+' pts']));
 caption('Table 2.','Outcomes by approach. Weeks to half is the median among runs that reached half the audience.');

 // ---------- what to improve ----------
 section('What to improve',true,230);
 para(m.gaps.length?'Gaps are ranked by how much they limit trust in the numbers above. Close the high-priority items first; they change the answer the most.':'No gaps were found in the saved inputs.');
 if(m.gaps.length)table([{w:46,head:'Priority'},{w:74,head:'Area'},{w:187,head:'Gap'},{w:180,head:'What to do'}],m.gaps.slice(0,8).map(g=>[{t:g.priority,bold:true,color:g.priority==='High'?C.gap:g.priority==='Medium'?C.watch:C.muted},{t:g.area,bold:true},g.issue,g.fix]));
 caption('Table 3.',m.gaps.length>8?`The eight most important of ${m.gaps.length} gaps.`:'Gaps in the saved inputs, most important first.');
 {const total=m.mix.source+m.mix.user+m.mix.assumption,cal=project.calibration;ensure(120);const y=doc.y+2;
  note(L,y,'Evidence behind the findings',7.8,C.ink,200);
  if(total){donut(L+48,y+58,40,24,[{v:m.mix.source,color:C.blue},{v:m.mix.user,color:C.good},{v:m.mix.assumption,color:'#cbd5e1'}]);doc.font('RB').fontSize(13).fillColor(C.ink).text(String(total),L+28,y+51,{width:40,align:'center',lineBreak:false});[['From cited sources',m.mix.source,C.blue],['From your details',m.mix.user,C.good],['Assumptions',m.mix.assumption,'#cbd5e1']].forEach(([lab,v,col],i)=>{doc.save().fillColor(col as string).rect(L+104,y+34+i*16,9,9).fill().restore();note(L+118,y+34.6+i*16,`${lab}: ${v}`,7.8,C.text,130);});}
  else note(L,y+30,'No findings were recorded.',8,C.muted,200);
  if(cal&&cal.fitted.length>1){const gx=L+290,gw=190,gh=82,gy=y+16,max=Math.max(...cal.fitted.flatMap(p=>[p.actual,p.fitted]),1),n=cal.fitted.length;const X=(i:number)=>gx+i/(n-1)*gw,Y=(v:number)=>gy+gh-v/max*gh;
   note(gx,y,'Fitted growth against your records',7.8,C.ink,200);rule(gy+gh,gx,gw,.6);doc.save().lineWidth(.6).strokeColor(C.ink).moveTo(gx,gy).lineTo(gx,gy+gh).stroke().restore();
   doc.save().lineWidth(1.4).strokeColor(C.blue);cal.fitted.forEach((p,i)=>{i?doc.lineTo(X(i),Y(p.fitted)):doc.moveTo(X(i),Y(p.fitted));});doc.stroke().restore();
   doc.save().fillColor(C.ink);cal.fitted.forEach((p,i)=>{doc.circle(X(i),Y(p.actual),1.5).fill();});doc.restore();
   note(gx,gy+gh+4,`Weeks 0 to ${cal.fitted.at(-1)!.week}.  Dots: your records.  Line: fitted curve.  R² ${cal.r2===null?'n/a':cal.r2.toFixed(2)}`,6.9,C.muted,gw+10);}
  doc.y=y+126;}
 caption('Figure 4.',(project.calibration?.fitted.length??0)>1?'Left: what the research findings rest on. Right: the fitted growth curve against your own weekly records.':'What the research findings rest on.');

 // ---------- next steps ----------
 section('Next steps',true,200);
 para('Each step is a small test. Track actual customer use before expanding it.',{gap:3});
 table([{w:62,head:'When'},{w:178,head:'Test'},{w:117,head:'Measure'},{w:130,head:'It is working if'}],m.plan.map(a=>[{t:a.stage,bold:true},a.title,a.measure.slice(0,3).join('; '),a.success]));
 caption('Table 4.',project.research&&r?.mode==='live'&&result.recommendations.mode==='ai'?'Suggested tests, interpreted from the saved research and comparison.':'Suggested tests, derived from the saved comparison.');
 {const bullets=['Advertising and recommendation effects are assumed changes, not measured campaign results.','The model assumes people keep using the product after starting. Real customers may stop.','Cost, price and profit are not part of the comparison.',project.calibration?'Past records helped fit the growth rate; a good fit does not prove what happens next.':'No past customer records fitted the growth rate, so it rests on research and assumptions.'].map(t=>'\u2022  '+t).join('\n');doc.font('R').fontSize(8.7);const bh=doc.heightOfString(clean(bullets),{width:W-28,lineGap:2.2})+36;ensure(bh+8);const y=doc.y+2;doc.save().fillColor('#f1f6ff').roundedRect(L,y,W,bh,4).fill().restore();doc.save().fillColor(C.blue).rect(L,y,2.5,bh).fill().restore();
  doc.font('RB').fontSize(9.6).fillColor(C.ink).text('How much to rely on this',L+14,y+8,{lineBreak:false});
  doc.font('R').fontSize(8.7).fillColor(C.text).text(clean(bullets),L+14,y+23,{width:W-28,lineGap:2.2});doc.y=y+bh+8;}

 // ---------- method and sources ----------
 section('Method and sources',false);
 table([{w:90,head:'Setting'},{w:153,head:'Value'},{w:90,head:'Setting'},{w:154,head:'Value'}],[
  ['Horizon',`${params.weeks} weeks`,'Repeated runs',String(params.repetitions)],
  ['Simulated people',params.n.toLocaleString('en-IN'),'Audience size',params.market.toLocaleString('en-IN')],
  ['Network',`${params.topology}, ${params.degree} links`,'Random seed',String(params.seed)],
  ['Discovery rate (p)',params.p.toFixed(4),'Recommendation rate (q)',params.q.toFixed(4)]],{size:7.8});
 caption('Table 5.',`Engine ${result.version}. The same seed and inputs reproduce the same results.`);
 const sources=[...(r?.sources??[]),...methodologySources].filter((s,i,a)=>a.findIndex(v=>v.url===s.url)===i);
 if(r?.rationale)para(plainText(r.rationale).slice(0,420),{size:8.6,color:C.muted});
 doc.font('RB').fontSize(9).fillColor(C.ink);ensure(30);doc.text('References',L,doc.y,{lineBreak:false});doc.y+=14;
 sources.slice(0,9).forEach((s,i)=>{let title=s.title;if(title===s.url){try{title=new URL(s.url).hostname;}catch{/* keep url */}}doc.font('R').fontSize(8).fillColor(C.text);const h=doc.heightOfString(clean(`[${i+1}] ${title}`),{width:W-4,lineGap:1.5});ensure(h+3);doc.fillColor(C.blue).text(clean(`[${i+1}] ${title}`),L,doc.y,{width:W-4,link:s.url,lineGap:1.5});doc.y+=2.5;});

 // ---------- footers ----------
 const pages=doc.bufferedPageRange();
 for(let i=0;i<pages.count;i++){doc.switchToPage(i);doc.page.margins.bottom=0;rule(806,L,W,.4,C.rule);doc.font('S').fontSize(7).fillColor(C.muted).text(`Adoptra  |  ${clean(c.name)}  |  Possible outcomes, not guaranteed results`,L,813,{lineBreak:false});doc.text(`Page ${i+1} of ${pages.count}`,L,813,{width:W,align:'right',lineBreak:false});}
 doc.end();return finished;
}
