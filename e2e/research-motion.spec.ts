import {test,expect,type Page} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {blankCompany,type Project} from '../src/core/types.ts';
import type {Job,Activity} from '../src/core/activity.ts';

const origin=process.env.E2E_BASE_URL??'http://127.0.0.1:4310';
async function ownerProject(page:Page){
  const signup=await page.request.post('/api/auth/signup',{headers:{Origin:origin},data:{name:'Animation QA',email:'motion-'+randomUUID()+'@example.invalid',password:'animation-quality-check-2026'}});
  expect(signup.status()).toBe(201);
  const created=await page.request.post('/api/projects',{headers:{Origin:origin},data:{...blankCompany,name:'Animation QA business',product:'Team planning software',description:'A fictional business used only to check the interface.',audience:'Small professional teams',geography:'India',market:10000,marketBasis:'provided',existingAdopters:120,existingAdoptersBasis:'provided'}});
  expect(created.status()).toBe(201);const p=await created.json() as Project;
  const review=await page.request.put('/api/projects/'+p.id+'/observations',{headers:{Origin:origin},data:[]});
  expect(review.status()).toBe(200);return await review.json() as Project;
}
function activity(input:Omit<Activity,'at'>):Activity{return {...input,at:new Date().toISOString()};}
function runningJob(projectId:string):Job{return {id:'animation-fixture',projectId,kind:'research',status:'running',stage:2,completed:[0,1],message:'Research request accepted',startedAt:new Date().toISOString(),activities:[activity({id:'phase:0',kind:'stage',state:'completed',title:'Validate company profile'}),activity({id:'phase:1',kind:'stage',state:'completed',title:'Review supplied evidence'}),activity({id:'phase:2',kind:'stage',state:'running',title:'Research company and market'})]};}
async function fixtureStream(page:Page){
  // Controlled browser events test presentation without making an external AI call.
  await page.addInitScript(()=>{
    const streams:EventTarget[]=[];
    class TestEventSource extends EventTarget{constructor(_url:string){super();streams.push(this);}close(){const i=streams.indexOf(this);if(i>=0)streams.splice(i,1);}}
    Object.defineProperty(window,'EventSource',{value:TestEventSource,configurable:true});
    Object.defineProperty(window,'researchSnapshot',{value:(value:unknown)=>streams.forEach(s=>s.dispatchEvent(new MessageEvent('snapshot',{data:JSON.stringify(value)})))});
  });
}
async function snapshot(page:Page,job:Job){await page.evaluate(job=>(window as unknown as {researchSnapshot:(j:unknown)=>void}).researchSnapshot(job),job);}

test('observable searches and sources animate as they arrive and stop on cancellation',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));const p=await ownerProject(page),job=runningJob(p.id);
  await fixtureStream(page);
  await page.route('**/api/config',r=>r.fulfill({json:{aiAvailable:true,webSearch:true,model:'UI fixture'}}));
  await page.route('**/api/projects/'+p.id+'/research',r=>r.fulfill({status:202,json:job}));
  await page.goto('/app/projects/'+p.id+'/research');await page.getByRole('button',{name:'Research my market',exact:true}).click();
  await expect(page.getByTestId('research-activity')).toHaveAttribute('data-state','running');
  await expect(page.getByText('Waiting for search updates',{exact:true})).toBeVisible();
  await expect(page.getByTestId('research-search')).toHaveCount(0);
  await expect(page.locator('.research-orbit>span').first()).toHaveCSS('animation-name','research-orbit');
  await expect(page.locator('.intelligence-map path').first()).toHaveCSS('animation-name','adoptra-evidence-flow');
  job.activities!.push(activity({id:'web-1',kind:'search',state:'running',title:'Web search'}));await snapshot(page,job);
  await expect(page.getByTestId('research-search').first()).toContainText('Query details have not been supplied');
  job.activities![3]=activity({id:'web-1',kind:'search',state:'completed',title:'Web search',query:'team planning software adoption India'});
  job.activities!.push(activity({id:'source:https://example.org/evidence',kind:'source',state:'completed',title:'QA source supplied by fixture',url:'https://example.org/evidence'}));await snapshot(page,job);
  await expect(page.getByTestId('research-search').first()).toContainText('team planning software adoption India');
  await expect(page.getByTestId('research-search').first()).toHaveAttribute('data-state','completed');
  await expect(page.locator('.source-discovery-card')).toHaveAttribute('href','https://example.org/evidence');
  job.activities!.push(activity({id:'web-2',kind:'search',state:'running',title:'Web search',query:'small team workflow software comparison'}));await snapshot(page,job);
  await expect(page.getByTestId('research-search')).toHaveCount(2);
  await expect(page.getByTestId('research-search').last()).toContainText('small team workflow software comparison');
  await page.getByTestId('research-activity').screenshot({path:resolve('output/ui-motion-restoration/research-active.png')});
  await page.route('**/api/jobs/animation-fixture/cancel',r=>r.fulfill({status:202,json:{ok:true}}));
  await page.getByRole('button',{name:'Stop research',exact:true}).click();
  job.status='cancelled';job.error='Research cancelled.';job.endedAt=new Date().toISOString();job.activities=job.activities!.map(a=>a.state==='running'?{...a,state:'failed'}:a);await snapshot(page,job);
  await expect(page.getByTestId('research-activity')).toHaveAttribute('data-state','cancelled');
  await expect(page.locator('.research-orbit>span').first()).toHaveCSS('animation-name','none');
  await expect(page.locator('.intelligence-map path').first()).toHaveCSS('animation-name','none');
  await expect(page.getByText('team planning software adoption India',{exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});

test('research failure preserves evidence and reduced-motion mobile keeps all updates readable',async({page})=>{
  const p=await ownerProject(page),job=runningJob(p.id);await fixtureStream(page);await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/api/config',r=>r.fulfill({json:{aiAvailable:true,webSearch:true,model:'UI fixture'}}));
  await page.route('**/api/projects/'+p.id+'/research',r=>r.fulfill({status:202,json:job}));
  await page.goto('/app/projects/'+p.id+'/research');await page.getByRole('button',{name:'Research my market',exact:true}).click();
  await expect(page.getByTestId('research-activity')).toHaveAttribute('data-state','running');
  await expect(page.locator('.research-orbit>span').first()).toHaveCSS('animation-name','none');
  job.activities!.push(activity({id:'web-1',kind:'search',state:'completed',title:'Web search',query:'a long market query that remains visible on a narrow mobile screen'}));await snapshot(page,job);
  await expect(page.getByTestId('research-search')).toContainText('a long market query');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByTestId('research-activity').screenshot({path:resolve('output/ui-motion-restoration/research-mobile.png')});
  job.status='failed';job.error='The AI research stream failed.';job.activities=job.activities!.map(a=>a.state==='running'?{...a,state:'failed'}:a);await snapshot(page,job);
  await expect(page.getByRole('heading',{name:'Research could not finish',exact:true})).toBeVisible();
  await expect(page.getByTestId('research-search')).toContainText('a long market query');
});

test('optional replay preserves recorded human agents and reconciles to the saved run',async({page})=>{
  test.setTimeout(120000);const p=await ownerProject(page);
  const research=await page.request.post('/api/projects/'+p.id+'/research',{headers:{Origin:origin,'Idempotency-Key':randomUUID()},data:{mode:'sample'}});expect(research.status()).toBe(202);
  const researchJob=await research.json();await expect.poll(async()=>{const r=await page.request.get('/api/jobs/'+researchJob.id);return (await r.json()).status;},{timeout:45000}).toBe('complete');
  const prepared=await (await page.request.get('/api/projects/'+p.id)).json() as Project;
  await page.goto('/app/projects/'+p.id+'/research');
  await expect(page.getByTestId('research-output')).toBeVisible();await page.getByTestId('research-evidence').locator('summary').first().click();await expect(page.getByTestId('research-activity')).toHaveAttribute('data-state','complete');
  await expect(page.locator('.research-orbit>span').first()).toHaveCSS('animation-name','none');
  const params={...prepared.params,n:1000,weeks:26,repetitions:2};
  const calculation=await page.request.post('/api/projects/'+p.id+'/simulate',{headers:{Origin:origin,'Idempotency-Key':randomUUID()},data:{params}});expect(calculation.status()).toBe(202);
  const calculationJob=await calculation.json();await expect.poll(async()=>{const r=await page.request.get('/api/jobs/'+calculationJob.id);return (await r.json()).status;},{timeout:60000}).toBe('complete');
  const saved=await (await page.request.get('/api/projects/'+p.id)).json() as Project,result=saved.history.at(-1)!,baseline=result.scenarios.find(s=>s.id==='baseline')!;
  await page.goto('/app/projects/'+p.id+'/growth/'+result.id);
  await expect(page.getByTestId('population-canvas')).toHaveCount(0);await page.getByRole('button',{name:'Replay experiment',exact:true}).click();const view=page.locator('.live-result'),canvas=view.getByTestId('population-canvas');
  await expect(view).toBeVisible();await expect(canvas).toHaveAttribute('data-agents','1000');await expect(canvas).toHaveAttribute('data-mode','population');
  await expect(view.locator('.population-instrument')).toHaveAttribute('data-saved-run','true');
  await view.getByRole('button',{name:'Pause growth',exact:true}).click();const timeline=view.getByLabel('Weeks from the start',{exact:true});await timeline.press('Home');for(let i=0;i<5;i++)await timeline.press('ArrowRight');
  await expect(canvas).toHaveAttribute('data-week','5');
  await expect(view.locator('.instrument-telemetry')).toContainText(baseline.runs[0].series[5].cumulative.toLocaleString());
  await view.getByLabel('Person number',{exact:true}).fill('120');await expect(view.getByRole('heading',{name:'Person 0120',exact:true})).toBeVisible();
  await view.screenshot({path:resolve('output/ui-motion-restoration/customer-agents.png'),style:'.app-header{visibility:hidden}'});
  const account=await (await page.request.get('/api/auth/me')).json();
  writeFileSync(resolve('output/ui-motion-restoration/preview.json'),JSON.stringify({email:account.email,path:'/app/projects/'+p.id+'/growth/'+result.id}));
  await expect(page).toHaveURL(new RegExp('/live/'+result.id+'$'));
  await expect(page.getByTestId('population-canvas')).toHaveAttribute('data-agents','1000');
});
