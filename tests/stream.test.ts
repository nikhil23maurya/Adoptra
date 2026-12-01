import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readProviderResponse,type ProviderObservation} from '../server/provider-stream.ts';
const payload={status:'completed',output:[{id:'search',type:'web_search_call',status:'completed',action:{query:'adoption research',sources:[{url:'https://example.org/research',title:'Research evidence'},{url:'http://127.0.0.1/private',title:'Private'}]}}]};
test('provider SSE parses fragmented UTF-8, exposes genuine query/source metadata and ignores private reasoning',async()=>{
  const events:ProviderObservation[]=[],text=['data: '+JSON.stringify({type:'response.created'})+'\r\n\r\n','data: '+JSON.stringify({type:'response.reasoning_summary_text.delta',delta:'private reasoning must not appear'})+'\n\n','data: '+JSON.stringify({type:'response.output_item.done',item:payload.output[0]})+'\n\n','data: '+JSON.stringify({type:'response.completed',response:payload})+'\n\n'].join(''),bytes=new TextEncoder().encode(text);
  const stream=new ReadableStream<Uint8Array>({start(c){for(let i=0;i<bytes.length;i+=7)c.enqueue(bytes.slice(i,i+7));c.close();}});
  assert.deepEqual(await readProviderResponse(new Response(stream,{headers:{'content-type':'text/event-stream'}}),e=>events.push(e)),payload);assert(events.some(e=>e.query==='adoption research'&&e.state==='completed'));assert(events.some(e=>e.url==='https://example.org/research'));assert(!JSON.stringify(events).includes('private reasoning'));assert(!events.some(e=>e.url?.includes('127.0.0.1')));
});
test('provider JSON fallback retains observable operations without fabricating a query',async()=>{
 const events:ProviderObservation[]=[],p={status:'completed',output:[{id:'s',type:'web_search_call',status:'completed'}]};assert.deepEqual(await readProviderResponse(Response.json(p),e=>events.push(e)),p);assert.equal(events.length,1);assert.equal(events[0].query,undefined);assert.equal(events[0].state,'completed');
});
test('incomplete and failed streams are rejected before research can be committed',async()=>{
 await assert.rejects(()=>readProviderResponse(new Response('data: '+JSON.stringify({type:'response.failed'})+'\n\n',{headers:{'content-type':'text/event-stream'}})),/stream failed/);
 await assert.rejects(()=>readProviderResponse(new Response('data: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}})),/without a completed/);
});
