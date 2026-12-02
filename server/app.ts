import {decisionSchema} from '../src/core/decision.ts';
import {proposeBudget,reviseBudget,verifyBudget} from '../src/core/budget.ts';
import {recoverInterruptedJobs} from './recover-jobs.ts';
import express,{type Request,type Response,type NextFunction} from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { scrypt,randomBytes,randomUUID,timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { fork } from 'node:child_process';
import { Worker } from 'node:worker_threads';
import { resolve } from 'node:path';
import { z } from 'zod';
import { openStore,hash } from './store.ts';
import { demoCompanies,newProject,demoCsv } from './demo.ts';
import { sampleResearch,liveResearch,recommend,safePublicUrl } from './research.ts';
import { calibrate,validateObservations } from '../src/core/calibration.ts';
import {sensitivityRanges} from '../src/core/model-inputs.ts';
import { paramsSchema } from '../src/core/simulation.ts';
import { makeReport } from './report.ts';
import {jobStream} from './job-stream.ts';
import {analysisRevision,invalidateAnalysis,currentResult} from '../src/core/analysis.ts';
import {applySimulationEvent,streamedPopulation} from '../src/core/simulation-events.ts';
import {verifyCompletedExperiment} from '../src/core/experiment-integrity.ts';
import {growthPlan} from '../src/business.ts';
import type {Job,Activity} from '../src/core/activity.ts';
import type { AITransport } from './provider.ts';
import type { Company,DocumentData,Params,Project,Results } from '../src/core/types.ts';
import {registerWebsiteIntake,savedWebsiteIntake} from './website-intake.ts';
import type {WebsiteNetwork} from './website-fetch.ts';
import {objectiveActions} from '../src/core/business-objective.ts';
const derive=promisify(scrypt);
type User={id:string;name:string;email:string;is_demo:number};
declare global { namespace Express { interface Request { user:User } } }
type Authed=Request&{user:User};
export type Config={sessionCookieName?:string;trustedProxyHops?:1;origin:string;directory:string;secure:boolean;key?:string;model:string;web:boolean;production?:boolean}&AITransport;
const companySchema=z.object({marketBasis:z.enum(['provided','placeholder']).optional(),existingAdoptersBasis:z.enum(['provided','placeholder']).optional(),type:z.enum(['existing','startup']),name:z.string().trim().min(2).max(120),website:z.string().max(300).refine(v=>!v||safePublicUrl(v),'Use a public HTTPS company domain.'),industry:z.string().min(2).max(120),product:z.string().trim().min(2).max(160),description:z.string().trim().min(10).max(5000),geography:z.string().trim().min(2).max(160),audience:z.string().trim().min(2).max(500),market:z.number().int().min(1).max(1e10),existingAdopters:z.number().int().min(0),launchDate:z.string().max(20),channels:z.string().max(3000),problem:z.string().max(3000),businessModel:z.string().max(3000),competitors:z.string().max(3000),context:z.string().max(5000)}).refine(c=>c.existingAdopters<=c.market,'Existing customers cannot exceed the market.');
const observationSchema=z.array(z.object({week:z.number().int(),cumulative:z.number().int(),newAdopters:z.number().int().optional(),marketing:z.number().min(0).optional(),referrals:z.number().min(0).optional()})).max(1000);
export function createApp(config:Config,fetcher:typeof fetch=fetch,websiteNetwork?:WebsiteNetwork) {
  const app=express(),store=openStore(config.directory),stream=jobStream();let activeComputations=0,activeParsing=0;const parsingProjects=new Set<string>();recoverInterruptedJobs(store);
  if(config.trustedProxyHops===1)app.set('trust proxy',1);
  app.disable('x-powered-by');app.use(helmet({contentSecurityPolicy:config.production?{directives:{defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'",'data:'],fontSrc:["'self'"],connectSrc:["'self'"],workerSrc:["'self'"],objectSrc:["'none'"],upgradeInsecureRequests:config.secure?[]:null}}:false}));
  app.use('/api',rateLimit({windowMs:60000,limit:180,standardHeaders:true,legacyHeaders:false}));
  app.use(express.json({limit:'2mb'}));
  app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('origin')!==config.origin){res.status(403).json({error:'Request origin rejected.'});return;}next();});
  const cookieName=config.sessionCookieName??'diffra_session';
  if(!/^[a-zA-Z0-9_]{1,64}$/.test(cookieName))throw Error('Invalid session cookie name.');
  const laboratoryControls=new Map<string,(command:string,delay?:number,experimentId?:string)=>Promise<Job>>();
  const auth=(req:Request,res:Response,next:NextFunction)=>{
    const token=req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1);
    const row=token?store.db.prepare('SELECT u.id,u.name,u.email,u.is_demo FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires>?').get(hash(token),Date.now()) as User|undefined:undefined;
    if(!row){res.status(401).json({error:'Sign in to continue.'});return;}(req as Authed).user=row;next();
  };
  const session=(user:string,res:Response)=>{const token=randomBytes(32).toString('hex');store.db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now());store.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),user,Date.now()+7*86400000);res.cookie(cookieName,token,{httpOnly:true,sameSite:'strict',secure:config.secure,maxAge:7*86400000,path:'/'});};
  const authLimit=rateLimit({windowMs:15*60000,limit:25,standardHeaders:true,legacyHeaders:false});
  app.get('/api/health',(_req,res)=>res.json({ok:true,product:'Diffra'}));
  app.get('/api/config',(_req,res)=>res.json({aiAvailable:!!config.key,webSearch:!!config.key&&config.web,model:config.model,provider:config.provider??'openai'}));
  app.post('/api/auth/signup',authLimit,async(req,res)=>{
    const input=z.object({name:z.string().trim().min(2).max(100),email:z.email().max(200).transform(v=>v.toLowerCase()),password:z.string().min(12).max(128)}).parse(req.body);
    const salt=randomBytes(16).toString('hex'),password=(await derive(input.password,salt,64) as Buffer).toString('hex'),id=randomUUID();
    try{store.db.prepare('INSERT INTO users VALUES(?,?,?,?,0,?)').run(id,input.email,input.name,`${salt}:${password}`,new Date().toISOString());}catch{res.status(409).json({error:'Unable to register this email. Try signing in.'});return;}
    session(id,res);store.audit(id,'ACCOUNT_CREATED');res.status(201).json({id,name:input.name,email:input.email,is_demo:0});
  });
  app.post('/api/auth/login',authLimit,async(req,res)=>{
    const input=z.object({email:z.email().max(200).transform(v=>v.toLowerCase()),password:z.string().min(1).max(128)}).parse(req.body);
    const user=store.db.prepare('SELECT * FROM users WHERE email=? AND is_demo=0').get(input.email) as (User&{password:string})|undefined;
    const [salt,stored]=(user?.password??`${'0'.repeat(32)}:${'0'.repeat(128)}`).split(':');const actual=await derive(input.password,salt,64) as Buffer;
    if(!user||!timingSafeEqual(actual,Buffer.from(stored,'hex'))){res.status(401).json({error:'Email or password is incorrect.'});return;}
    session(user.id,res);store.audit(user.id,'SIGNED_IN');const {password:_password,...publicUser}=user;res.json(publicUser);
  });
  app.post('/api/auth/demo',authLimit,(_req,res)=>{const id=randomUUID();store.db.prepare('INSERT INTO users VALUES(?,?,?,?,1,?)').run(id,`${id}@demo.invalid`,'Demo workspace',null,new Date().toISOString());demoCompanies.forEach(c=>store.save(id,newProject(c)));session(id,res);store.audit(id,'DEMO_CREATED');res.status(201).json({id,name:'Demo workspace',email:'',is_demo:1});});
  app.get('/api/auth/me',auth,(req,res)=>res.json((req as Authed).user));
  app.post('/api/auth/logout',auth,(req,res)=>{const token=req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith(cookieName+'='))?.slice(cookieName.length+1);if(token)store.db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(token));res.clearCookie(cookieName,{path:'/'});res.json({ok:true});});
  app.get('/api/sample/payline.csv',(_req,res)=>res.type('text/csv').attachment('payline-synthetic-weekly.csv').send(demoCsv().split('\n').slice(1).join('\n')));
  app.get('/api/sample/forma.txt',(_req,res)=>res.type('text/plain').attachment('forma-synthetic-brief.txt').send('SYNTHETIC DEMONSTRATION BRIEF\nCompany: Forma AI\nProduct: AI workflow assistant\nMarket assumption: 20,000 small professional service teams\nBusiness model: monthly team subscription\nAdoption barriers: trust, integration effort, change management\nMarketing: community, content and partner referrals\nNo live market research or external company statistics are included.'));
  app.use('/api/projects',auth);
  app.get('/api/projects',(req,res)=>res.json(store.list((req as Authed).user.id).map(p=>({...p,websiteIntake:undefined,history:p.history.map(h=>({id:h.id,createdAt:h.createdAt,params:h.params,version:h.version})),documents:p.documents.map(d=>({...d,text:''}))}))));
  app.post('/api/projects',(req,res)=>{const user=(req as Authed).user.id;if(store.list(user).length>=30){res.status(400).json({error:'This workspace supports at most 30 projects.'});return;}const company=companySchema.parse(req.body) as Company,p=newProject(company);if(req.body.decision!==undefined)p.decision=decisionSchema.parse(req.body.decision);p.websiteIntake=savedWebsiteIntake(store,user,req.body.websiteIntakeJobId,company.website);store.save(user,p);store.audit(user,'PROJECT_CREATED',p.id);res.status(201).json(p);});
  app.use('/api/projects/:id',(req,res,next)=>{const p=store.get((req as Authed).user.id,String(req.params.id));if(!p){res.status(404).json({error:'Project not found.'});return;}res.locals.project=p;next();});
  const busy=(p:Project)=>parsingProjects.has(p.id)||store.db.prepare("SELECT id FROM jobs WHERE project_id=? AND status='running'").get(p.id);
  app.get('/api/projects/:id',(req,res)=>res.json(res.locals.project));
  app.put('/api/projects/:id',(req,res)=>{const p:Project=res.locals.project;if(busy(p)){res.status(409).json({error:'Wait for the active operation before changing project inputs.'});return;}const company=companySchema.parse(req.body) as Company;const websiteIntake=req.body.websiteIntakeJobId?savedWebsiteIntake(store,req.user.id,req.body.websiteIntakeJobId,company.website):company.website===p.company.website?p.websiteIntake:undefined;invalidateAnalysis(p);p.company=company;p.websiteIntake=websiteIntake;if(req.body.decision!==undefined)p.decision=decisionSchema.parse(req.body.decision);p.research=null;p.calibration=null;p.reviewed=false;p.params.market=company.market;store.save((req as Authed).user.id,p);store.audit((req as Authed).user.id,'COMPANY_UPDATED',p.id);res.json(p);});
  app.put('/api/projects/:id/decision-inputs',(req,res)=>{const p:Project=res.locals.project;if(busy(p)){res.status(409).json({error:'Wait for the active operation.'});return;}const decision=decisionSchema.parse(req.body);invalidateAnalysis(p);p.decision=decision;p.params.weeks=decision.horizonWeeks;store.save(req.user.id,p);store.audit(req.user.id,'DECISION_INPUTS_UPDATED',p.id);res.json(p);});
  const aiLimiter=rateLimit({windowMs:15*60000,limit:12,keyGenerator:req=>req.user.id,standardHeaders:true,legacyHeaders:false});
  const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:8,fields:0,parts:8}});
  app.post('/api/projects/:id/documents',upload.array('files',8),async(req,res)=>{
    const p:Project=res.locals.project;if(busy(p)||activeParsing>=2){res.status(409).json({error:'Document processing is busy. Retry shortly.'});return;}
    const files=req.files as Express.Multer.File[];if(!files?.length||p.documents.length+files.length>12){res.status(400).json({error:'Select files; at most 12 documents per project.'});return;}
    activeParsing++;parsingProjects.add(p.id);try {
      const documents:DocumentData[]=[];
      for(const file of files) {const document=await new Promise<DocumentData>((resolvePromise,reject)=>{const parser=fork(new URL('./parse-process.ts',import.meta.url),[],{execArgv:['--import','tsx'],stdio:['ignore','ignore','ignore','ipc'],env:Object.fromEntries(Object.entries(process.env).filter(([key,value])=>value!==undefined&&!/OPENAI|AUTH|KEY|SECRET|TOKEN|PASSWORD|DATABASE|CREDENTIAL|SUPABASE|AZURE|AWS|STORAGE/i.test(key))) as NodeJS.ProcessEnv});let settled=false;const timeout=setTimeout(()=>{settled=true;parser.kill();reject(Error('Document parsing timed out. Use a smaller document.'));},20000);parser.on('message',(raw:unknown)=>{const m=raw as {error?:string;document:DocumentData};settled=true;clearTimeout(timeout);m.error?reject(Error(m.error)):resolvePromise(m.document);});parser.on('error',e=>{settled=true;clearTimeout(timeout);reject(e);});parser.on('exit',()=>{if(!settled){clearTimeout(timeout);reject(Error('Document parser stopped safely. Retry with a smaller file.'));}});parser.send({name:file.originalname,buffer:file.buffer.toString('base64'),market:p.company.market});});if(!p.documents.some(d=>d.sha256===document.sha256)&&!documents.some(d=>d.sha256===document.sha256))documents.push(document);}
      invalidateAnalysis(p);p.documents.push(...documents);if(!p.observations.length){const first=documents.find(d=>d.observations.length);if(first)p.observations=first.observations;}
      p.reviewed=false;p.research=null;p.calibration=null;store.save((req as Authed).user.id,p);store.audit((req as Authed).user.id,'DOCUMENTS_PARSED',p.id);res.json(p);
    }finally{activeParsing--;parsingProjects.delete(p.id);}
  });
  app.delete('/api/projects/:id/documents/:docId',(req,res)=>{const p:Project=res.locals.project;if(busy(p)){res.status(409).json({error:'Wait for the active operation.'});return;}invalidateAnalysis(p);p.documents=p.documents.filter(d=>d.id!==req.params.docId);p.reviewed=false;p.research=null;p.calibration=null;store.save((req as Authed).user.id,p);store.audit((req as Authed).user.id,'DOCUMENT_REMOVED',p.id);res.json(p);});
  app.put('/api/projects/:id/observations',(req,res)=>{const p:Project=res.locals.project;if(busy(p)){res.status(409).json({error:'Wait for the active operation.'});return;}const rows=observationSchema.parse(req.body);const errors=validateObservations(rows,p.company.market);if(errors.length){res.status(400).json({error:errors.join(' ')});return;}invalidateAnalysis(p);p.observations=rows;p.reviewed=true;p.research=null;p.calibration=null;store.save((req as Authed).user.id,p);store.audit((req as Authed).user.id,'DATA_REVIEWED',p.id);res.json(p);});
  const saveJob=(user:string,p:string,key:string,job:Job)=>{if(job.laboratory)job.snapshotVersion=(job.snapshotVersion??0)+1;stream.publish(job);store.db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,payload=excluded.payload').run(job.id,user,p,key,job.status,JSON.stringify(job));};
  registerWebsiteIntake(app,{auth,limiter:aiLimiter,store,stream,persist:(owner,key,job)=>saveJob(owner,job.id,key,job),config,fetcher,network:websiteNetwork});
  const prepareJob=(req:Request,res:Response):{job:Job;key:string;user:string;p:Project}|null=>{
    const p:Project=res.locals.project,user=(req as Authed).user.id,key=z.string().uuid().parse(req.get('Idempotency-Key'));
    const existing=store.db.prepare('SELECT payload,project_id FROM jobs WHERE user_id=? AND key=?').get(user,key) as {payload:string;project_id:string}|undefined;
    if(existing){if(existing.project_id!==p.id){res.status(409).json({error:'Operation key belongs to another project.'});return null;}res.json(JSON.parse(existing.payload));return null;}
    if(req.path.endsWith('simulate')&&req.body.analysisRevision!==undefined&&req.body.analysisRevision!==analysisRevision(p)){res.status(409).json({error:'Business inputs changed. Review the current assumptions before running.'});return null;}
    if(busy(p)){res.status(409).json({error:'An operation is already running for this project.'});return null;}
    const job:Job={id:randomUUID(),status:'running',stage:0,completed:[],message:'Validating company information',projectId:p.id,kind:req.path.endsWith('simulate')?'simulation':req.path.endsWith('research')?'research':'recommendations',startedAt:new Date().toISOString(),activities:[],ensembles:[]};if(job.kind==='simulation'&&['business','laboratory'].includes(req.body.mode)){job.businessFlow=req.body.mode==='business';job.laboratory={state:'paused',scenario:req.body.scenario??'baseline',week:0,delay:1000};}saveJob(user,p.id,key,job);res.status(202).json(job);return {job,key,user,p};
  };
  app.post('/api/projects/:id/research',aiLimiter,(req,res)=>{
    const mode=z.enum(['sample','live']).parse(req.body.mode);const p:Project=res.locals.project;
    if(!p.reviewed){res.status(400).json({error:'Review and confirm project data before research.'});return;}
    if(mode==='live'&&!config.key){res.status(503).json({error:'Live AI is not configured. Select prepared sample research explicitly.'});return;}
    const prepared=prepareJob(req,res);if(!prepared)return;const {job,key,user}=prepared;invalidateAnalysis(p);p.research=null;p.calibration=null;job.analysisRevision=analysisRevision(p);store.save(user,p);store.audit(user,'RESEARCH_STARTED',p.id);
    const controller=new AbortController();stream.control(job.id,()=>controller.abort());
    const activity=(input:Omit<Activity,'at'>)=>{stream.activity(job,input);saveJob(user,p.id,key,job);};
    const titles=['Validate company profile','Review supplied evidence','Research company and market','Validate findings and sources','Calibrate historical adoption','Establish model assumptions','Prepare scenario inputs'];
    const phase=(stage:number,state:Activity['state'],detail?:string)=>{job.stage=stage;job.message=detail??titles[stage];if(state==='completed'||state==='skipped'){if(!job.completed.includes(stage))job.completed.push(stage);}activity({id:`phase:${stage}`,kind:'stage',title:titles[stage],state,detail});};
    void(async()=>{try{
      titles.forEach((title,i)=>stream.activity(job,{id:`phase:${i}`,kind:'stage',title,state:'pending'}));
      phase(0,'running');companySchema.parse(p.company);phase(0,'completed',`${p.company.name}: company and market inputs validated`);
      phase(1,'running');const errors=validateObservations(p.observations,p.company.market);if(errors.length)throw Error(errors.join(' '));
      for(const document of p.documents)activity({id:`document:${document.id}`,kind:'stage',state:'completed',title:document.name,detail:`Loaded extracted text and ${document.observations.length} observations`,basis:'user'});
      phase(1,'completed',`${p.documents.length} supporting documents · ${p.observations.length} reviewed observations`);
      phase(2,'running',mode==='live'?'Research request sent to the configured AI provider':'Reading the explicitly selected sample research');
      if(mode==='sample')activity({id:'external-search',kind:'search',state:'skipped',title:'External web research',detail:'Prepared sample selected. No external searches were executed.'});
      p.research=mode==='live'?await liveResearch(p,{key:config.key!,model:config.model,web:config.web,provider:config.provider,endpoint:config.endpoint,signal:controller.signal,observe:event=>activity({...event,kind:event.kind==='provider'?'stage':event.kind})},fetcher):sampleResearch(p.company);
      controller.signal.throwIfAborted();activity({id:'provider-response',kind:'stage',state:'completed',title:'Research response validated'});phase(2,'completed',p.research.externalResearch?'Provider research and external search completed':'Research context returned; no external web search performed');
      phase(3,'running');if(!p.research.comparables.length)p.research.missing.push('Comparable technologies');
      for(const source of p.research.sources)activity({id:`source:${source.url}`,kind:'source',state:'completed',title:source.title,url:source.url,detail:mode==='sample'?'Prepared methodological reference':'Source returned by the research provider',basis:'source'});
      p.research.findings.forEach((finding,i)=>activity({id:`finding:${i}`,kind:'finding',state:'completed',title:finding.text,detail:finding.whyItMatters,url:finding.sourceUrl,basis:finding.basis}));
      phase(3,'completed','Structured findings validated and associated with their evidence');
      phase(4,'running');p.calibration=calibrate(p.observations,p.company.market);phase(4,p.calibration?'completed':'skipped',p.calibration?`Fitted ${p.calibration.count} observations; in-sample RMSE ${p.calibration.rmse.toFixed(2)}`:'Historical evidence is insufficient for calibration; research assumptions will be used');
      phase(5,'running');const r=p.research,c=p.calibration;
      p.params={...p.params,market:p.company.market,p:c?.p??(r.pRange[0]+r.pRange[1])/2,q:c?.q??(r.qRange[0]+r.qRange[1])/2,initial:Math.round((p.observations.at(-1)?.cumulative??p.company.existingAdopters)/p.company.market*p.params.n),topology:r.topology,degree:r.topology==='small-world'?Math.floor(r.degree/2)*2:r.degree,weeks:p.decision?.horizonWeeks??r.weeks};paramsSchema.parse(p.params);phase(5,'completed','Weekly coefficients and network assumptions prepared for review');
      phase(6,'running');controller.signal.throwIfAborted();phase(6,'completed','Conservative, baseline and optimistic inputs validated');
      store.save(user,p);store.audit(user,'RESEARCH_PREPARED',p.id);job.status='complete';job.message='Research and parameters are ready for review';saveJob(user,p.id,key,job);
    }catch(e){job.status=controller.signal.aborted?'cancelled':'failed';job.error=controller.signal.aborted?'Research cancelled. Completed observations remain in the activity record.':e instanceof Error?e.message:'Research failed';for(const entry of job.activities??[])if(entry.state==='running')entry.state='failed';store.audit(user,controller.signal.aborted?'RESEARCH_CANCELLED':'RESEARCH_FAILED',p.id);saveJob(user,p.id,key,job);}})();
  });
  app.post('/api/projects/:id/simulate',(req,res)=>{
    const p:Project=res.locals.project,params=paramsSchema.parse(req.body.params) as Params;
    const interactive=req.body.mode==='laboratory'||req.body.mode==='business',scenario=z.enum(['baseline','advertising','referral','influencer','random-seed','combined']).parse(req.body.scenario??'baseline');
    if(!p.research||!p.reviewed){res.status(400).json({error:'Review research and data before simulation.'});return;}
    if(params.market!==p.company.market){res.status(400).json({error:'Addressable market must match the reviewed company information.'});return;}
    if(p.history.length>=12){res.status(400).json({error:'This project supports at most 12 saved experiments. Create another project.'});return;}
    if(activeComputations>=2){res.status(429).json({error:'Compute capacity is busy. Retry shortly.'});return;}
    if(p.decision?.budgetMinor!==null&&p.decision){try{proposeBudget({...p.decision,horizonWeeks:params.weeks},{...p.company,existingAdopters:p.observations.at(-1)?.cumulative??p.company.existingAdopters},p.research);}catch(e){res.status(400).json({error:e instanceof Error?e.message:'Invalid budget constraints.'});return;}}
    const prepared=prepareJob(req,res);if(!prepared)return;const {job,key,user}=prepared;invalidateAnalysis(p);p.params=params;if(p.decision)p.decision={...p.decision,horizonWeeks:params.weeks};job.analysisRevision=analysisRevision(p);job.experimentId=randomUUID();store.save(user,p);store.audit(user,'SIMULATION_STARTED',p.id);activeComputations++;
    const ranges=sensitivityRanges(p,params);
    job.businessFlow=req.body.mode==='business';if(interactive)job.laboratory={state:'paused',scenario,week:0,delay:1000};
    let worker:Worker;try{worker=new Worker(new URL(interactive?'./laboratory-worker.ts':'./simulation-worker.ts',import.meta.url),{workerData:{experimentId:job.experimentId,params,...ranges,scenario}});}catch{activeComputations--;job.status='failed';job.error='Unable to start the calculation worker. Retry the operation.';store.audit(user,'SIMULATION_FAILED',p.id);saveJob(user,p.id,key,job);return;}
    const context=structuredClone({company:p.company,research:p.research,calibration:p.calibration,documents:p.documents,observations:p.observations,decision:p.decision,websiteIntake:p.websiteIntake});
    let persistenceTimer:ReturnType<typeof setTimeout>|undefined,done=false;
    const acknowledgements=new Map<string,{resolve:(job:Job)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
    const progress=()=>{if(job.laboratory)job.snapshotVersion=(job.snapshotVersion??0)+1;stream.publish(job);if(!persistenceTimer)persistenceTimer=setTimeout(()=>{persistenceTimer=undefined;if(!done)saveJob(user,p.id,key,job);},500);};
    const finish=(error?:string,result?:Results,cancelled=false)=>{
      if(done)return;
      if(result){try{result.context=context;result.analysisRevision=job.analysisRevision;verifyCompletedExperiment(result);const representative=streamedPopulation(job.representative!);if(!job.representative?.complete||result.id!==job.experimentId||JSON.stringify(representative.run.series)!==JSON.stringify(result.scenarios.find(s=>s.id===(job.representative?.scenario??'baseline'))!.runs[0].series)||JSON.stringify(representative.run.agents)!==JSON.stringify(result.scenarios.find(s=>s.id===(job.representative?.scenario??'baseline'))!.runs[0].agents))throw Error('Representative run does not match its ensemble.');}catch(e){error=e instanceof Error?e.message:'Experiment validation failed';result=undefined;}}
      done=true;laboratoryControls.delete(job.id);for(const pending of acknowledgements.values()){clearTimeout(pending.timer);pending.reject(Error(error??'The experiment finished.'));}acknowledgements.clear();clearTimeout(timer);if(persistenceTimer)clearTimeout(persistenceTimer);activeComputations--;void worker.terminate();
      if(error){job.status=cancelled?'cancelled':'failed';job.error=error;store.audit(user,cancelled?'SIMULATION_CANCELLED':'SIMULATION_FAILED',p.id);}
      else if(result){if(p.decision?.budgetMinor!==null&&p.decision){const plan=proposeBudget(p.decision,{...p.company,existingAdopters:p.observations.at(-1)?.cumulative??p.company.existingAdopters},p.research);if(plan)result.budgetPlans=[plan];}result.recommendations.actions=objectiveActions(p,result,growthPlan(p,result)).map(a=>({...a,uncertainty:a.uncertainty??'Assumed promotion and customer behavior must be checked against actual customer records.'}));p.history.push(result);p.currentResultId=result.id;store.save(user,p);store.audit(user,'SIMULATION_COMPLETED',p.id);job.status='complete';job.resultId=result.id;job.message='All simulation repetitions completed';}
      saveJob(user,p.id,key,job);
    };
    stream.control(job.id,()=>finish('Experiment cancelled. Completed repetitions remain visible; no result was committed.',undefined,true));
    let timer=setTimeout(()=>finish(interactive?'The laboratory expired after 30 minutes. Start a new experiment.':'Simulation exceeded the 120-second budget. Reduce the population or repetitions.'),interactive?1800000:120000);
    if(interactive)laboratoryControls.set(job.id,(command,delay,expectedId)=>new Promise((resolve,reject)=>{
      if(done||job.experimentId!==expectedId){reject(Error('This control belongs to an earlier experiment. Refresh the laboratory.'));return;}
      if(job.laboratory?.state==='statistics'){reject(Error('Repeated comparisons run automatically. Cancel to stop them.'));return;}
      const id=randomUUID(),timeout=setTimeout(()=>{acknowledgements.delete(id);reject(Error('Control acknowledgement timed out. Refresh the laboratory.'));},5000);
      acknowledgements.set(id,{resolve,reject,timer:timeout});worker.postMessage({id,command,delay,experimentId:expectedId});
    }));
    worker.on('message',m=>{if(done)return;if(m.type==='laboratory-reset'){job.experimentId=m.experimentId;job.representative=undefined;job.ensembles=[];job.progress=0;job.total=undefined;store.audit(user,'LABORATORY_RESET',p.id);progress();}
    else if(m.type==='laboratory-state'){if(m.experimentId!==job.experimentId)return;if(m.laboratory.state==='statistics'&&job.laboratory?.state!=='statistics'){clearTimeout(timer);timer=setTimeout(()=>finish('Statistical computation exceeded the 120-second budget.'),120000);}job.laboratory=m.laboratory;job.message=m.laboratory.state==='representative-complete'?'Your experiment is complete.':m.laboratory.state==='paused'?'Computationally paused':m.laboratory.state==='statistics'?'Computing repeated comparisons':'Advancing one simulation week at a time';progress();}
    else if(m.type==='control-ack'||m.type==='control-error'){const pending=acknowledgements.get(m.id);if(!pending)return;clearTimeout(pending.timer);acknowledgements.delete(m.id);if(m.type==='control-error')pending.reject(Error(m.error));else{if(m.laboratory.state==='statistics'){clearTimeout(timer);timer=setTimeout(()=>finish('Statistical computation exceeded the 120-second budget.'),120000);}saveJob(user,p.id,key,job);pending.resolve(structuredClone(job));}}
    else if(m.type==='simulation-event'){try{job.representative=applySimulationEvent(job.representative,m.event);progress();}catch(e){finish(e instanceof Error?e.message:'Simulation event validation failed');}}else if(m.type==='progress'){job.progress=m.current;job.total=m.total;if(m.ensemble){job.activeScenarioId=m.ensemble.id;job.ensembles??=[];const i=job.ensembles.findIndex(s=>s.id===m.ensemble.id);if(i>=0)job.ensembles[i]=m.ensemble;else job.ensembles.push(m.ensemble);}job.message=`Computing ${m.label}: run ${m.current} of ${m.total}`;progress();}else if(m.type==='result')finish(undefined,m.result);else if(m.type==='error')finish(m.error);});worker.on('error',e=>finish(e.message));worker.on('exit',code=>{if(!done)finish(`Simulation worker stopped (${code}). Retry the operation.`);});
  });
  app.post('/api/jobs/:jobId/control',auth,async(req,res)=>{
    const row=store.db.prepare('SELECT payload FROM jobs WHERE id=? AND user_id=?').get(String(req.params.jobId),req.user.id) as {payload:string}|undefined;
    if(!row){res.status(404).json({error:'Operation not found.'});return;}
    const input=z.object({command:z.enum(['pause','resume','step','reset','speed','compare']),delay:z.number().int().min(50).max(1500).optional(),experimentId:z.string().uuid()}).parse(req.body);
    if(input.command==='speed'&&input.delay===undefined){res.status(400).json({error:'Execution delay is required.'});return;}
    const control=laboratoryControls.get(String(req.params.jobId));if(!control){res.status(409).json({error:'This operation is not an active interactive experiment.'});return;}
    try{const acknowledged=await control(input.command,input.delay,input.experimentId);store.audit(req.user.id,'LABORATORY_'+input.command.toUpperCase(),acknowledged.projectId);res.json(acknowledged);}catch(e){res.status(409).json({error:e instanceof Error?e.message:'Control failed.'});}
  });
  app.get('/api/jobs/:jobId',auth,(req,res)=>{const row=store.db.prepare('SELECT payload FROM jobs WHERE id=? AND user_id=?').get(String(req.params.jobId),(req as Authed).user.id) as {payload:string}|undefined;if(!row){res.status(404).json({error:'Operation not found.'});return;}res.json(stream.latest(String(req.params.jobId))??JSON.parse(row.payload));});
  app.get('/api/projects/:id/active-job',(req,res)=>{const row=store.db.prepare("SELECT payload FROM jobs WHERE project_id=? AND user_id=? AND status='running' ORDER BY rowid DESC LIMIT 1").get(String(req.params.id),req.user.id) as {payload:string}|undefined;res.json(row?(stream.latest((JSON.parse(row.payload) as Job).id)??JSON.parse(row.payload)):null);});
  app.get('/api/projects/:id/research-record',(req,res)=>{const row=store.db.prepare("SELECT payload FROM jobs WHERE project_id=? AND user_id=? AND status='complete' ORDER BY rowid DESC").all(String(req.params.id),req.user.id) as {payload:string}[];const job=row.map(v=>JSON.parse(v.payload) as Job).find(j=>j.kind==='research');res.json(job??null);});
  app.get('/api/jobs/:jobId/events',auth,(req,res)=>{const row=store.db.prepare('SELECT payload FROM jobs WHERE id=? AND user_id=?').get(String(req.params.jobId),req.user.id) as {payload:string}|undefined;if(!row){res.status(404).json({error:'Operation not found.'});return;}stream.subscribe(stream.latest(String(req.params.jobId))??JSON.parse(row.payload),res);});
  app.post('/api/jobs/:jobId/cancel',auth,(req,res)=>{const row=store.db.prepare('SELECT payload FROM jobs WHERE id=? AND user_id=?').get(String(req.params.jobId),req.user.id) as {payload:string}|undefined;if(!row){res.status(404).json({error:'Operation not found.'});return;}const job:Job=JSON.parse(row.payload);if(job.status!=='running'){res.json(job);return;}if(!stream.cancel(job.id)){res.status(409).json({error:'This operation has already finished or cannot be cancelled.'});return;}res.status(202).json({ok:true});});
  app.post('/api/projects/:id/results/:resultId/recommendations',aiLimiter,rateLimit({windowMs:60000,limit:3}),async(req,res)=>{const p:Project=res.locals.project,result=p.history.find(h=>h.id===req.params.resultId);if(!result){res.status(404).json({error:'Result not found.'});return;}if(result.finalizedAt||currentResult(p)?.id!==result.id){res.status(409).json({error:'A finalized or historical experiment cannot be reinterpreted. Run a new analysis.'});return;}if(!config.key){res.status(503).json({error:'Live AI is not configured. Computed recommendations remain available.'});return;}if(busy(p)){res.status(409).json({error:'Wait for the active operation.'});return;}const prepared=prepareJob(req,res);if(!prepared)return;const {job,key,user}=prepared;job.targetResultId=result.id;const controller=new AbortController();stream.control(job.id,()=>controller.abort());job.message='Interpreting the saved experiment outcomes';saveJob(user,p.id,key,job);void(async()=>{try{const recommendations=await recommend(p,result,config.key!,config.model,fetcher,{...config,signal:controller.signal,observe:event=>{stream.activity(job,{...event,kind:event.kind==='provider'?'stage':event.kind});saveJob(user,p.id,key,job);}});controller.signal.throwIfAborted();result.recommendations=recommendations;store.save(user,p);store.audit(user,'AI_RECOMMENDATIONS_CREATED',p.id);job.status='complete';job.resultId=result.id;}catch(e){job.status=controller.signal.aborted?'cancelled':'failed';job.error=controller.signal.aborted?'Interpretation cancelled. The saved results are preserved.':e instanceof Error?e.message:'Recommendation generation failed';store.audit(user,controller.signal.aborted?'AI_RECOMMENDATIONS_CANCELLED':'AI_RECOMMENDATIONS_FAILED',p.id);}saveJob(user,p.id,key,job);})();});
  app.post('/api/projects/:id/results/:resultId/budget-plans',(req,res)=>{
    const p:Project=res.locals.project,result=p.history.find(r=>r.id===req.params.resultId);
    if(!result){res.status(404).json({error:'Result not found.'});return;}
    if(result.finalizedAt||currentResult(p)?.id!==result.id||busy(p)){res.status(409).json({error:'Use an active unfinished analysis to revise its budget plan.'});return;}
    const previous=result.budgetPlans?.at(-1);if(!previous){res.status(400).json({error:'This experiment has no supplied budget.'});return;}
    if((result.budgetPlans?.length??0)>=30){res.status(400).json({error:'At most 30 budget revisions are supported per experiment.'});return;}
    const input=z.object({planId:z.string().uuid(),totalMinor:z.number().int().min(0).max(1e12),activities:z.array(z.object({id:z.string(),amountMinor:z.number().int().min(0).max(1e12),locked:z.boolean()})).max(20)}).parse(req.body);
    if(input.planId!==previous.id){res.status(409).json({error:'The plan changed in another window. Refresh before saving.'});return;}
    try{const plan=reviseBudget(previous,input.activities,input.totalMinor,result.context?.research??p.research);verifyBudget(plan);result.budgetPlans!.push(plan);store.save(req.user.id,p);store.audit(req.user.id,'BUDGET_PLAN_REVISED',p.id);res.json(plan);}catch(e){res.status(400).json({error:e instanceof Error?e.message:'Invalid budget plan.'});}
  });
  app.get('/api/projects/:id/results/:resultId/report',async(req,res)=>{const p:Project=res.locals.project,result=p.history.find(h=>h.id===req.params.resultId);if(!result){res.status(404).json({error:'Result not found.'});return;}const active=store.db.prepare("SELECT payload FROM jobs WHERE project_id=? AND user_id=? AND status='running'").all(p.id,req.user.id) as {payload:string}[];if(active.some(j=>(JSON.parse(j.payload) as Job).targetResultId===result.id)){res.status(409).json({error:'Wait for this business plan to finish.'});return;}try{verifyCompletedExperiment(result);for(const plan of result.budgetPlans??[])verifyBudget(plan);}catch(e){res.status(409).json({error:e instanceof Error?e.message:'Experiment is incomplete'});return;}if(!result.finalizedAt){result.finalizedAt=new Date().toISOString();store.save(req.user.id,p);}const buffer=await makeReport(p,result);store.audit(req.user.id,'REPORT_EXPORTED',p.id);res.type('application/pdf').attachment(`adoptra-${result.context!.company.name.replace(/[^a-z0-9]/gi,'-')}.pdf`).send(buffer);});
  app.get('/api/audit',auth,(req,res)=>res.json(store.db.prepare('SELECT action,at,project_id FROM audit WHERE user_id=? ORDER BY at DESC LIMIT 100').all((req as Authed).user.id)));
  app.use('/api',(_req,res)=>res.status(404).json({error:'Endpoint not found.'}));
  app.use((error:unknown,_req:Request,res:Response,_next:NextFunction)=>{if(res.headersSent)return;const message=error instanceof z.ZodError?error.issues.map(i=>i.message).join(' '):error instanceof Error?error.message:'Operation failed';res.status(error instanceof z.ZodError||error instanceof multer.MulterError?400:500).json({error:message.slice(0,500)});});
  return {app,store};
}
