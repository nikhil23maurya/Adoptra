const metaNames=new Set(['description','og:description','og:title','og:site_name','twitter:description','twitter:title','geo.region','geo.placename']);
const textKeys=new Set(['@type','name','legalName','alternateName','description','slogan','text','streetAddress','addressLocality','addressRegion','addressCountry','postalCode','serviceType','category','applicationCategory','operatingSystem','openingHours','inLanguage']);
const containers=new Set(['@graph','address','areaServed','serviceArea','hasOfferCatalog','itemListElement','itemOffered','offers','mainEntity','acceptedAnswer','brand']);

// Read published data only. JSON-LD is parsed as JSON, never evaluated as JavaScript.
export function websiteMetadata(html:string,plain:(value:string)=>string):string{
  const statements:string[]=[];let size=0,nodes=0;
  const add=(value:string)=>{const text=plain(value).slice(0,1000);if(text&&size+text.length<=6000&&!statements.includes(text)){statements.push(text);size+=text.length;}};
  for(const match of html.matchAll(/<meta\b[^>]*>/gi)){
    const attributes=Object.fromEntries([...match[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(value=>[value[1].toLowerCase(),value[2]??value[3]]));
    if(metaNames.has((attributes.name??attributes.property??'').toLowerCase())&&attributes.content)add(attributes.content);
  }
  const visit=(value:unknown,depth:number)=>{
    if(depth>10||++nodes>400||size>=6000)return;
    if(Array.isArray(value)){for(const item of value.slice(0,40))visit(item,depth+1);return;}
    if(!value||typeof value!=='object')return;
    for(const [key,item]of Object.entries(value)){if(textKeys.has(key)&&typeof item==='string')add(key+': '+item);else if(containers.has(key))visit(item,depth+1);}
  };
  for(const match of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([^]*?)<\/script>/gi)){
    if(match[1].length>200000)continue;try{visit(JSON.parse(match[1]),0);}catch{/* Invalid published schema is omitted. */}
  }
  return statements.join(' ');
}
