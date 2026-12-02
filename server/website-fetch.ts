import {lookup} from 'node:dns/promises';
import {request} from 'node:https';
import {BlockList,isIP} from 'node:net';
import {createHash} from 'node:crypto';
import {readWebsiteBody} from './website-response.ts';
import {websiteMetadata} from './website-metadata.ts';
import {normalizeIntakeUrl,type WebsitePage} from '../src/core/website-intake.ts';

const blocked=new BlockList();
for(const [network,prefix]of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]] as const)blocked.addSubnet(network,prefix,'ipv4');
const globalV6=new BlockList();globalV6.addSubnet('2000::',3,'ipv6');blocked.addSubnet('2001::',23,'ipv6');blocked.addSubnet('2001:db8::',32,'ipv6');
blocked.addAddress('168.63.129.16','ipv4');blocked.addSubnet('2002::',16,'ipv6');
export function publicAddress(address:string){const family=isIP(address);return family===4?!blocked.check(address,'ipv4'):family===6&&globalV6.check(address,'ipv6')&&!blocked.check(address,'ipv6');}
type Address={address:string;family:number};
type PageResponse={status:number;headers:Record<string,string>;body:string};
export type WebsiteNetwork={resolve?:(host:string)=>Promise<Address[]>;transport?:(url:URL,address:Address,signal:AbortSignal)=>Promise<PageResponse>};
async function transport(url:URL,address:Address,signal:AbortSignal):Promise<PageResponse>{
  return new Promise((resolve,reject)=>{
    const req=request(url,{agent:false,servername:url.hostname,signal,lookup:((_host:unknown,options:unknown,callback:Function)=>{if((options as {all?:boolean}).all)callback(null,[address]);else callback(null,address.address,address.family);}) as never,headers:{'User-Agent':'AdoptraWebsiteIntake/1.0','Accept':'text/html,application/xhtml+xml,text/plain','Accept-Encoding':'br, gzip, deflate'}},res=>{
      const status=res.statusCode??0,headers=Object.fromEntries(Object.entries(res.headers).filter(([,v])=>typeof v==='string')) as Record<string,string>;
      if(status!==200){res.on('error',()=>{});res.destroy();resolve({status,headers,body:''});return;}
      void readWebsiteBody(res,res.headers['content-encoding']??'',signal).then(body=>resolve({status,headers,body}),reject);
    });req.setTimeout(8000,()=>req.destroy(Error('Website page timed out.')));req.on('error',reject);req.end();
  });
}
export async function publicGet(raw:string,signal:AbortSignal,network:WebsiteNetwork={},root?:string,allowedPath?:(path:string)=>boolean):Promise<PageResponse&{url:string}>{
  let url=new URL(normalizeIntakeUrl(raw));const permittedHost=new URL(root??url).hostname.replace(/^www\./,'');
  for(let redirects=0;redirects<=3;redirects++){
    signal.throwIfAborted();if(url.hostname.replace(/^www\./,'')!==permittedHost)throw Error('A redirect left the supplied public website.');
    if(allowedPath&&!allowedPath(url.pathname))throw Error('A page was excluded by the website crawl policy.');
    const addresses=await Promise.race([(network.resolve??(host=>lookup(host,{all:true,verbatim:true})))(url.hostname),new Promise<never>((_,reject)=>{const timer=setTimeout(()=>reject(Error('Public domain lookup timed out.')),3000);timer.unref();})]);
    signal.throwIfAborted();if(!addresses.length||addresses.some(value=>!publicAddress(value.address)))throw Error('The website does not resolve exclusively to public addresses.');
    const address=addresses.find(a=>a.family===4)??addresses[0],response=await (network.transport??transport)(url,address,signal);
    if([301,302,303,307,308].includes(response.status)){if(!response.headers.location||redirects===3)throw Error('The website has too many redirects.');url=new URL(normalizeIntakeUrl(new URL(response.headers.location,url).toString()));continue;}
    return {...response,url:url.toString()};
  }throw Error('The website could not be read.');
}
const decode=(text:string)=>text.replace(/&#(x[0-9a-f]+|\d+);/gi,(_,value:string)=>{const n=value[0].toLowerCase()==='x'?parseInt(value.slice(1),16):Number(value);return n>0&&n<=0x10ffff?String.fromCodePoint(n):' ';}).replace(/&(?:amp|nbsp|quot|apos|lt|gt);/g,value=>({'&amp;':'&','&nbsp;':' ','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>'}[value]!));
export function htmlText(html:string){return decode(html.replace(/<!--[^]*?-->/g,' ').replace(/<(script|style|noscript|svg|template)\b[^>]*>[^]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();}
function publicPage(raw:string,base:string){try{const url=new URL(decode(raw),base);if(url.hostname.replace(/^www\./,'')!==new URL(base).hostname.replace(/^www\./,'')||url.pathname.split('/').some(segment=>decodeURIComponent(segment).startsWith('.'))||/(?:^|\/)(?:api|admin|login|logout|account|checkout|cart|auth|privacy|terms|careers)(?:\/|$)/i.test(url.pathname)||/\.(?:xml|pdf|zip|exe|js|css|png|jpe?g|gif|svg|webp|mp4)$/i.test(url.pathname))return;return normalizeIntakeUrl(url.toString());}catch{return;}}
export function publicLinks(html:string,base:string){const result=new Set<string>();for(const match of html.matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)){const url=publicPage(match[1]??match[2]??match[3],base);if(url)result.add(url);}return [...result].slice(0,80);}
export function sitemapLinks(xml:string,base:string){const result=new Set<string>();for(const match of xml.matchAll(/<loc\b[^>]*>([^]*?)<\/loc>/gi)){const url=publicPage(match[1].trim(),base);if(url)result.add(url);if(result.size>=40)break;}return [...result];}
export function robotsAllows(text:string,path:string){
  const groups:{agents:string[];rules:{allow:boolean;path:string}[]}[]=[];let group=groups[0];
  for(const raw of text.split(/\r?\n/)){const line=raw.split('#')[0].trim(),match=line.match(/^(user-agent|allow|disallow):\s*(.*)$/i);if(!match)continue;if(match[1].toLowerCase()==='user-agent'){if(!group||group.rules.length){group={agents:[],rules:[]};groups.push(group);}group.agents.push(match[2].toLowerCase());}else if(group&&match[2])group.rules.push({allow:match[1].toLowerCase()==='allow',path:match[2]});}
  const specific=groups.filter(g=>g.agents.some(a=>a!=='*'&&'adoptrawebsiteintake'.includes(a))),selected=specific.length?specific:groups.filter(g=>g.agents.includes('*'));
  const rules=selected.flatMap(g=>g.rules).filter(r=>new RegExp('^'+r.path.replace(/[.+?^{}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\$$/,'$')).test(path)).sort((a,b)=>b.path.length-a.path.length||Number(b.allow)-Number(a.allow));return !rules.length||rules[0].allow;
}
export async function crawlWebsite(raw:string,signal:AbortSignal,onPage:(page:WebsitePage)=>void,network:WebsiteNetwork={}):Promise<{website:string;pages:WebsitePage[];limitations:string[]}>{
  const initial=normalizeIntakeUrl(raw),start=Date.now(),pages:WebsitePage[]=[],limitations:string[]=[],queue=[initial],seen=new Set<string>();
  let robots:string='';const policy=await publicGet(new URL('/robots.txt',initial).toString(),signal,network,initial);
  if(policy.status===200)robots=policy.body;else if(policy.status!==404)throw Error('The site did not allow its public crawl policy to be read.');
  const origin=new URL(policy.url).origin;
  while(queue.length&&pages.length<8&&Date.now()-start<30000){
    signal.throwIfAborted();const url=queue.shift()!;if(seen.has(url))continue;seen.add(url);if(!robotsAllows(robots,new URL(url).pathname)){limitations.push('A page was excluded by the website crawl policy.');continue;}
    try{const page=await publicGet(url,signal,network,initial,path=>robotsAllows(robots,path));if(page.status!==200||!/(?:text\/html|application\/xhtml\+xml)/i.test(page.headers['content-type']??'')){limitations.push('A linked page was unavailable or was not public HTML.');continue;}
      const visible=htmlText(page.body),metadata=websiteMetadata(page.body,htmlText),text=(visible.length<80?[metadata,visible]:[visible,metadata]).join(' ').replace(/\s+/g,' ').trim().slice(0,7000);if(text.length<80){limitations.push('A page had insufficient readable text or published metadata; JavaScript-only content is not executed.');continue;}
      if(visible.length<80)limitations.push('Some pages were read from published descriptions and business schema. Interactive JavaScript content was not executed.');
      const item={url:page.url,title:htmlText(page.body.match(/<title\b[^>]*>([^]*?)<\/title>/i)?.[1]??new URL(page.url).pathname).slice(0,200),text,sha256:createHash('sha256').update(page.body).digest('hex')};pages.push(item);onPage(item);
      let candidates=publicLinks(page.body,page.url);
      if(!candidates.length&&pages.length===1){
        const hints=[...robots.matchAll(/^sitemap:\s*(\S+)/gim)].map(match=>match[1]).slice(0,2);if(!hints.length)hints.push(new URL('/sitemap.xml',page.url).toString());
        for(const hint of hints){try{const map=await publicGet(hint,signal,network,initial,path=>robotsAllows(robots,path));if(map.status===200&&/<urlset\b/i.test(map.body))candidates.push(...sitemapLinks(map.body,initial).filter(url=>new URL(url).pathname!==new URL(initial).pathname));}catch(error){if(signal.aborted)throw error;limitations.push('A published sitemap could not be read within the safe limits.');}}
      }
      candidates.sort((a,b)=>Number(/about|product|service|pricing|solution|features|faq|contact|customer|use-case/i.test(b))-Number(/about|product|service|pricing|solution|features|faq|contact|customer|use-case/i.test(a)));queue.push(...candidates.filter(candidate=>!seen.has(candidate)&&!queue.includes(candidate)));
    }catch(error){if(signal.aborted)throw error;if(!pages.length)throw error;limitations.push('A linked page could not be read within the safe limits.');}
  }
  if(!pages.length)throw Error('No readable public business pages were found. Enter the business details manually.');
  if(queue.length)limitations.push('Reading is limited to eight relevant public pages and a bounded time budget.');
  return {website:new URL(initial).origin===origin?initial:new URL(initial).pathname==='/'?origin+'/':initial,pages,limitations:[...new Set(limitations)]};
}
