import { parse } from 'csv-parse/sync';
import { createHash,randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { validateObservations } from '../src/core/calibration.ts';
import type { DocumentData,Observation } from '../src/core/types.ts';
const normalize=(s:string)=>s.toLowerCase().trim().replace(/[^a-z0-9]/g,'');
const aliases={week:['week','weeks','period','tick','date','month'],cumulative:['cumulative','cumulativeadopters','totaladopters','totalcustomers','existingcustomers'],newAdopters:['newadopters','newcustomers','acquisitions','new'],marketing:['marketing','marketingspend','advertising'],referrals:['referrals','referraladopters']};
function number(value:unknown) {const s=String(value??'').trim().replace(/,/g,'');return s===''?NaN:Number(s);}
export function extractTable(table:unknown[][],market:number):Pick<DocumentData,'observations'|'issues'|'warnings'|'interval'> {
  const observations:Observation[]=[],issues:string[]=[],warnings:string[]=[];
  if(!table.length)return {observations,issues:['No records found.'],warnings,interval:'unknown'};
  const headers=table[0].map(v=>normalize(String(v??''))),index=(key:keyof typeof aliases)=>headers.findIndex(h=>aliases[key].includes(h));
  const time=index('week'),cumulative=index('cumulative'),acquisition=index('newAdopters');
  if(time<0||cumulative<0&&acquisition<0)return {observations,issues:['Missing structured columns. Use week or date, and cumulative_adopters or new_adopters.'],warnings,interval:'unknown'};
  if(table.length>1001)issues.push('More than 1,000 records; reduce the upload.');
  let total=0,firstDate:number|undefined;const isMonth=headers[time]==='month';
  for(const row of table.slice(1,1001)) {
    if(row.every(v=>String(v??'').trim()===''))continue;
    let week=number(row[time]);
    if(!Number.isFinite(week)) {
      const raw=String(row[time]??'');
      const date=row[time] instanceof Date?row[time].getTime():/^\d{4}-\d{2}-\d{2}/.test(raw)?Date.parse(raw):NaN;
      if(Number.isFinite(date)){firstDate??=date;week=Math.round((date-firstDate)/(7*86400000));}
    } else if(isMonth)week=Math.round(week*52/12);
    const fresh=acquisition>=0?number(row[acquisition]):undefined;
    total=cumulative>=0?number(row[cumulative]):total+(fresh??0);
    const observation:Observation={week,cumulative:total,...(fresh!==undefined?{newAdopters:fresh}:{} )};
    for(const key of ['marketing','referrals'] as const){const i=index(key);if(i>=0){const value=number(row[i]);if(Number.isFinite(value)&&value>=0)observation[key]=value;else issues.push(`Invalid ${key} value at period ${String(row[time])}.`);}}
    observations.push(observation);
  }
  if(cumulative<0)warnings.push('Only new acquisitions were found. Cumulative totals start from zero; review and correct the initial customer count.');
  if(isMonth)warnings.push('Numeric months mapped to weeks using 52/12 and rounded; supply calendar dates for exact intervals.');
  if(firstDate!==undefined)warnings.push('Calendar dates converted to elapsed weeks from the first observation, rounded to nearest week.');
  const gaps=observations.slice(1).map((r,i)=>r.week-observations[i].week);
  if(new Set(gaps).size>1)warnings.push('Irregular time intervals detected. Calibration uses each observed week directly.');
  issues.push(...validateObservations(observations,market));
  return {observations,issues:[...new Set(issues)],warnings,interval:isMonth?'monthly → weekly':firstDate!==undefined?'calendar → weekly':'weekly'};
}
function checkZip(buffer:Buffer) {
  // Inspect central directory expansion sizes before XLSX decompression.
  let expanded=0,entries=0;
  for(let i=0;i<buffer.length-46;i++) if(buffer.readUInt32LE(i)===0x02014b50) {
    expanded+=buffer.readUInt32LE(i+24);entries++;const name=buffer.readUInt16LE(i+28),extra=buffer.readUInt16LE(i+30),comment=buffer.readUInt16LE(i+32);i+=45+name+extra+comment;
  }
  if(!entries||entries>2000||expanded>30*1024*1024)throw Error('Workbook expansion exceeds the safe parsing limit.');
}
export async function parseDocument(name:string,buffer:Buffer,market:number):Promise<DocumentData> {
  if(buffer.length>5*1024*1024)throw Error('Each file must be 5 MB or smaller.');
  const extension=extname(name).toLowerCase();let text='',table:unknown[][]=[];
  if(extension==='.csv'||extension==='.txt') {
    if(buffer.includes(0))throw Error('Binary content cannot be parsed as text.');
    text=buffer.toString('utf8');
    if(extension==='.csv')table=parse(text,{bom:true,relax_column_count:false,skip_empty_lines:true,max_record_size:100000});
    else {const lines=text.split(/\r?\n/),header=lines.findIndex(l=>/cumulative[_\s]?adopters|new[_\s]?adopters/i.test(l)&&/[,\t]/.test(l));if(header>=0)table=parse(lines.slice(header).join('\n'),{delimiter:lines[header].includes('\t')?'\t':',',relax_column_count:true,skip_empty_lines:true,max_record_size:100000});}
  } else if(extension==='.xlsx') {
    if(buffer[0]!==0x50||buffer[1]!==0x4b)throw Error('File content is not an XLSX workbook.');checkZip(buffer);
    const {default:ExcelJS}=await import('exceljs');const workbook=new ExcelJS.Workbook();await workbook.xlsx.load(buffer as never);
    if(workbook.worksheets.length>20)throw Error('At most 20 workbook sheets are supported.');
    const sheets=workbook.worksheets;
    for(const sheet of sheets) {
      if(sheet.rowCount>1001||sheet.columnCount>100)throw Error('Workbook exceeds 1,000 observations or 100 columns.');
      const candidate:unknown[][]=[];sheet.eachRow(row=>candidate.push((row.values as unknown[]).slice(1).map(v=>v&&typeof v==='object'&&'formula' in v?'':v)));
      text+=`Sheet: ${sheet.name}\n${candidate.map(r=>r.join(' | ')).join('\n')}\n`;
      if(!table.length||extractTable(table,market).observations.length===0)table=candidate;
    }
    if(sheets.length>1)text+='\nOnly the first usable adoption table is selected. Other sheets remain supporting context.';
  } else if(extension==='.pdf') {
    if(buffer.subarray(0,5).toString()!=='%PDF-')throw Error('File content is not a PDF.');
    const {PDFParse}=await import('pdf-parse');const parser=new PDFParse({data:buffer});try{const info=await parser.getInfo();if(info.total>60)throw Error('PDFs are limited to 60 pages.');text=(await parser.getText()).text;}finally{await parser.destroy();}
    const lines=text.split('\n').filter(l=>l.trim()),header=lines.findIndex(l=>/cumulative[_\s]?adopters|new[_\s]?adopters/i.test(l));
    if(header>=0){const separator=lines[header].includes('\t')?/\t+/:/\s{2,}|\s*\|\s*/;const split=(s:string)=>s.trim().split(separator);table=lines.slice(header).map(split).filter(r=>r.length>=2);}
  } else throw Error('Supported files: CSV, XLSX, PDF and TXT.');
  if(text.length>150000)text=text.slice(0,150000)+'\n[Content truncated at parsing safety limit]';
  const extracted=table.length?extractTable(table,market):{observations:[],issues:[],warnings:[text.trim()?'Supporting text extracted. No structured adoption table detected; add or review observations manually.':'No readable text found. Scanned PDFs require a text layer; OCR is not available.'],interval:'unknown'};
  return {id:randomUUID(),name:name.replace(/[\x00-\x1f]/g,'').slice(0,180),kind:extension.slice(1),text,...extracted,sha256:createHash('sha256').update(buffer).digest('hex')};
}
