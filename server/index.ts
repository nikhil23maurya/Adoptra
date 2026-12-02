import 'dotenv/config';
import { resolve,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { providerSettings } from './provider.ts';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),production=process.argv.includes('--production'),port=Number(process.env.PORT??4310),host=process.env.HOST??'127.0.0.1';
const {app}=createApp({sessionCookieName:process.env.SESSION_COOKIE_NAME,trustedProxyHops:process.env.RENDER==='true'?1:undefined,origin:process.env.APP_ORIGIN??`http://127.0.0.1:${port}`,directory:resolve(root,process.env.DATA_DIR??'data'),secure:process.env.COOKIE_SECURE==='true',...providerSettings(process.env),production});
if(production){const express=(await import('express')).default;app.use(express.static(resolve(root,'dist')));app.get('/{*path}',(_req,res)=>res.sendFile(resolve(root,'dist/index.html')));}else{const {createServer}=await import('vite');const vite=await createServer({root,server:{middlewareMode:true,hmr:process.env.DEV_HMR_PORT?{port:Number(process.env.DEV_HMR_PORT)}:undefined},appType:'spa'});app.use(vite.middlewares);}
app.listen(port,host,()=>console.log(`Diffra running at http://${host}:${port} (${production?'production build':'development'})`));
