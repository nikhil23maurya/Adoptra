import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createApp} from '../server/app.ts';
test('one Render edge hop identifies the actual client and ignores forged earlier forwarding entries',async()=>{
  const directory=mkdtempSync(join(tmpdir(),'adoptra-proxy-')),{app,store}=createApp({origin:'https://adoptra.example',directory,secure:true,model:'test',web:false,trustedProxyHops:1});app.get('/test-client-ip',(req,res)=>res.json({ip:req.ip}));const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.on('listening',r));
  try{const port=(server.address() as {port:number}).port;for(const prefix of ['198.51.100.44','198.51.100.55']){const r=await fetch('http://127.0.0.1:'+port+'/test-client-ip',{headers:{'X-Forwarded-For':prefix+', 203.0.113.20'}});assert.equal((await r.json()).ip,'203.0.113.20');}}finally{await new Promise<void>((r,e)=>server.close(error=>error?e(error):r()));store.close();rmSync(directory,{recursive:true,force:true});}
});
