import {test} from 'node:test';
import assert from 'node:assert/strict';
import {websiteMetadata} from '../server/website-metadata.ts';
import {htmlText,sitemapLinks,crawlWebsite,type WebsiteNetwork} from '../server/website-fetch.ts';
import {blankCompany} from '../src/core/types.ts';
import {clearWebsiteSuggestions} from '../src/core/website-intake.ts';

const site='https://www.business.example.com/';
const shell='<title>Print business</title><meta name="description" content="Print documents, photos &amp; posters with doorstep delivery across Delhi."><script type="application/ld+json">{"@type":"LocalBusiness","name":"Print business","description":"Online document printing with doorstep delivery.","address":{"addressLocality":"Delhi"},"aggregateRating":{"reviewCount":"999999"}}</script><script>throw Error("NEVER EXECUTE THIS");</script><div id="root"></div>';

test('SPA descriptions and JSON-LD are sourced data, without executing scripts or importing customer/rating claims',()=>{
  const text=websiteMetadata(shell,htmlText);assert(text.includes('photos & posters'));assert(text.includes('name: Print business'));assert(text.includes('addressLocality: Delhi'));assert(!text.includes('NEVER EXECUTE'));assert(!text.includes('999999'));
  assert.doesNotThrow(()=>websiteMetadata('<script type="application/ld+json">malformed</script>',htmlText));
  assert.equal(websiteMetadata('<meta name="viewport" content="no business evidence">',htmlText),'');
});

test('SPA crawling follows owned sitemap pages, respects robots and preserves metadata quotes',async()=>{
  const visited:string[]=[];
  const network:WebsiteNetwork={resolve:async()=>[{address:'93.184.216.34',family:4}],transport:async url=>{visited.push(url.toString());if(url.pathname==='/robots.txt')return {status:200,headers:{'content-type':'text/plain'},body:'User-agent: *\nDisallow: /private\nSitemap: https://business.example.com/sitemap.xml'};if(url.pathname==='/sitemap.xml')return {status:200,headers:{'content-type':'application/xml'},body:'<urlset><url><loc>https://business.example.com/</loc></url><url><loc>https://business.example.com/services</loc></url><url><loc>https://business.example.com/private</loc></url><url><loc>https://other.example.com/about</loc></url><url><loc>https://business.example.com/login</loc></url></urlset>'};return {status:200,headers:{'content-type':'text/html'},body:shell};}};
  const result=await crawlWebsite(site,AbortSignal.timeout(5000),()=>{},network);assert.equal(result.pages.length,2);assert(result.pages[0].text.includes('Print documents, photos & posters'));assert(result.limitations.some(value=>value.includes('business schema')));assert(!visited.some(value=>value.includes('other.example.com')||value.endsWith('/private')||value.endsWith('/login')));
  assert.deepEqual(sitemapLinks('<loc>https://business.example.com/.git/config</loc><loc>https://business.example.com/services</loc><loc>https://127.0.0.1/admin</loc>',site),['https://business.example.com/services']);
});

test('changing websites removes unchanged AI suggestions while preserving manual entries and numerical inputs',()=>{
  const company={...blankCompany,name:'Manual name',product:'Old AI product',industry:'AI sector',description:'Manually revised product description',audience:'Old AI audience',market:12345,existingAdopters:123};
  const next=clearWebsiteSuggestions(company,{name:'Manual name',product:'Old AI product',industry:'AI sector',description:'Original AI description',audience:'Old AI audience'},new Set(['name']));
  assert.equal(next.name,'Manual name');assert.equal(next.product,'');assert.equal(next.industry,'Other');assert.equal(next.audience,'');assert.equal(next.description,company.description);assert.equal(next.market,12345);assert.equal(next.existingAdopters,123);assert.equal(company.product,'Old AI product');
});
