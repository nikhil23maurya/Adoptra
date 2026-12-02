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
  await page.setViewportSize({width:1366,height:768});
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));const p=await ownerProject(page),job=runningJob(p.id);
  await fixtureStream(page);
  await page.route('**/api/config',r=>r.fulfill({json:{aiAvailable:true,webSearch:true,model:'UI fixture'}}));
  await page.route('**/api/projects/'+p.id+'/research',r=>r.fulfill({status:202,json:job}));
  await page.goto('/app/projects/'+p.id+'/research');await page.getByRole('button',{name:'Research my market',exact:true}).click();
  await expect(page.getByTestId('research-activity')).toHaveAttribute('data-state','running');
  await expect(page.getByText('Waiting for returned search details.',{exact:true})).toBeVisible();
  await expect(page.getByTestId('research-search')).toHaveCount(0);
  await expect(page.locator('.v2-engine-orbit').first()).toHaveCSS('animation-name','v2-orbit');
  await expect(page.locator('.v2-evidence-flow').first()).toHaveCSS('animation-name','v2-evidence');
  await expect(page.locator('.rp-radar')).toHaveCSS('animation-name','rp-radar');
  await expect(page.locator('.rp-core')).toHaveCSS('animation-name','rp-core-breathe');
  await page.getByRole('button',{name:'Inspect customers',exact:true}).click();await expect(page.locator('.rp-context-detail')).toContainText(p.company.audience);
  await page.getByRole('button',{name:'Inspect market',exact:true}).focus();await page.keyboard.press('Enter');await expect(page.locator('.rp-context-detail')).toContainText(p.company.geography);
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
  await expect(page.getByTestId('premium-intelligence')).toHaveAttribute('data-animating','false');await expect(page.locator('.rp-radar')).toHaveCSS('animation-name','none');
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
  await expect(page.getByTestId('premium-intelligence')).toHaveAttribute('data-animating','true');
  const diagram=await page.locator('.v2-intelligence>svg').boundingBox(),caption=await page.locator('.v2-intelligence-bottom').boundingBox();
  expect(diagram!.y+diagram!.height).toBeLessThanOrEqual(caption!.y+1);
  expect(caption!.y+caption!.height).toBeLessThanOrEqual(768);
  job.activities!.push(activity({id:'web-1',kind:'search',state:'running',title:'Web search'}));await snapshot(page,job);
  await expect(page.getByTestId('research-search').first()).toContainText('Query metadata not supplied');
  job.activities![3]=activity({id:'web-1',kind:'search',state:'completed',title:'Web search',query:'team planning software adoption India'});
  job.activities!.push(activity({id:'source:https://example.org/evidence',kind:'source',state:'completed',title:'QA source supplied by fixture',url:'https://example.org/evidence'}));await snapshot(page,job);
  await expect(page.getByTestId('research-search').first()).toContainText('team planning software adoption India');
  await expect(page.getByTestId('research-search').first()).toHaveAttribute('data-state','completed');
  await expect(page.locator('.v2-source')).toHaveAttribute('href','https://example.org/evidence');
  job.activities!.push(activity({id:'web-2',kind:'search',state:'running',title:'Web search',query:'small team workflow software comparison'}));await snapshot(page,job);
  await expect(page.getByTestId('research-search')).toHaveCount(2);
  await expect(page.getByTestId('research-search').last()).toContainText('small team workflow software comparison');
  for(const size of [{name:'laptop',width:1366,height:768},{name:'desktop',width:1920,height:1080},{name:'mobile',width:390,height:844}]){
    await page.setViewportSize(size);await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const bounds=await page.locator('.premium-intelligence').boundingBox();for(const card of await page.locator('.rp-topic-card').all()){const box=await card.boundingBox();expect(box!.x).toBeGreaterThanOrEqual(bounds!.x);expect(box!.x+box!.width).toBeLessThanOrEqual(bounds!.x+bounds!.width);}
    await page.screenshot({path:resolve('output/premium-research/active-'+size.name+'.png'),fullPage:true});
  }
  await page.setViewportSize({width:1366,height:768});await page.getByRole('button',{name:'Full log',exact:true}).click();await expect(page.getByRole('dialog',{name:'Full research log'})).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.getByRole('button',{name:'Full log',exact:true})).toBeFocused();
  await page.getByTestId('research-activity').screenshot({path:resolve('output/ui-motion-restoration/research-active.png')});
  await page.route('**/api/jobs/animation-fixture/cancel',r=>r.fulfill({status:202,json:{ok:true}}));
  await page.getByRole('button',{name:'Cancel research',exact:true}).click();
  job.status='cancelled';job.error='Research cancelled.';job.endedAt=new Date().toISOString();job.activities=job.activities!.map(a=>a.state==='running'?{...a,state:'failed'}:a);await snapshot(page,job);
  await expect(page.getByTestId('research-activity')).toHaveAttribute('data-state','cancelled');
  await expect(page.locator('.v2-engine-orbit').first()).toHaveCSS('animation-name','none');
  await expect(page.locator('.v2-evidence-flow').first()).toHaveCSS('animation-name','none');
  await expect(page.locator('.rp-radar')).toHaveCSS('animation-name','none');await expect(page.locator('.rp-core')).toHaveCSS('animation-name','none');
  await expect(page.getByText('team planning software adoption India',{exact:true})).toBeVisible();
  expect(errors).toEqual([]);
});

test('research failure preserves evidence and reduced-motion mobile keeps all updates readable',async({page})=>{
  const p=await ownerProject(page),job=runningJob(p.id);await fixtureStream(page);await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/api/config',r=>r.fulfill({json:{aiAvailable:true,webSearch:true,model:'UI fixture'}}));
  await page.route('**/api/projects/'+p.id+'/research',r=>r.fulfill({status:202,json:job}));
  await page.goto('/app/projects/'+p.id+'/research');await page.getByRole('button',{name:'Research my market',exact:true}).click();
  await expect(page.getByTestId('research-activity')).toHaveAttribute('data-state','running');
  await expect(page.locator('.v2-engine-orbit').first()).toHaveCSS('animation-name','none');
  await expect(page.locator('.rp-radar')).toHaveCSS('animation-name','none');await expect(page.locator('.rp-core')).toHaveCSS('animation-name','none');
  job.activities!.push(activity({id:'web-1',kind:'search',state:'completed',title:'Web search',query:'a long market query that remains visible on a narrow mobile screen'}));await snapshot(page,job);
  await expect(page.getByTestId('research-search')).toContainText('a long market query');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByTestId('research-activity').screenshot({path:resolve('output/ui-motion-restoration/research-mobile.png')});
  job.status='failed';job.error='The AI research stream failed.';job.activities=job.activities!.map(a=>a.state==='running'?{...a,state:'failed'}:a);await snapshot(page,job);
  await expect(page.getByRole('heading',{name:'Research stopped.',exact:true})).toBeVisible();
  await expect(page.getByTestId('research-search')).toContainText('a long market query');
});

test('completed research stays separate from model inputs and recorded human replay is optional',async({page})=>{
 const {prepared,snapshot}=await import('./helpers/experience-v2.ts');const p=await prepared(page);
 await page.goto('/app/projects/'+p.id+'/research');await expect(page.getByTestId('research-activity')).toHaveAttribute('data-state','complete');await expect(page.locator('.v2-engine-orbit')).toHaveCSS('animation-name','none');await expect(page.getByTestId('model-inputs')).toHaveCount(0);await page.getByRole('button',{name:'Review model inputs',exact:true}).click();await expect(page.getByTestId('model-inputs')).toBeVisible();await expect(page.getByTestId('research-workspace')).toHaveCount(0);await expect(page.getByTestId('coefficient-p')).toHaveAttribute('data-value',String(p.params.p));await expect(page.getByTestId('coefficient-q')).toHaveAttribute('data-value',String(p.params.q));expect((await snapshot(page,p.id)).history).toHaveLength(0);
});
