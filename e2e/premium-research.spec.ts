import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {origin,signup,snapshot} from './helpers/experience-v2.ts';
import {blankCompany} from '../src/core/types.ts';
test.use({viewport:{width:1366,height:768},video:{mode:'on',size:{width:1366,height:768}}});

test('live Azure premium research shows real sources and stops its animation',async({page})=>{
  test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await signup(page,'premium-live-'+randomUUID()+'@example.invalid');
  const response=await page.request.post('/api/projects',{headers:{Origin:origin},data:{...blankCompany,name:'CampusBite',product:'Affordable meal subscriptions for college students',audience:'College students in Delhi NCR',geography:'Delhi NCR',description:'Fictional pre-launch CampusBite is testing affordable and reliable meal subscriptions near college campuses in Delhi NCR. This is a UI acceptance test, not verified business or market data.',market:10000,marketBasis:'placeholder',existingAdopters:0}});
  expect(response.status()).toBe(201);const project=await response.json();
  await page.request.put('/api/projects/'+project.id+'/observations',{headers:{Origin:origin},data:[]});
  await page.goto('/app/projects/'+project.id+'/research');
  const started=page.waitForResponse(r=>r.url().endsWith('/research')&&r.request().method()==='POST');
  await page.getByRole('button',{name:'Research my market',exact:true}).click();const accepted=await started;expect(accepted.status()).toBe(202);const job=await accepted.json();
  const scene=page.getByTestId('premium-intelligence');await expect(scene).toHaveAttribute('data-animating','true');
  for(const size of [{name:'laptop',width:1366,height:768},{name:'desktop',width:1920,height:1080},{name:'mobile',width:390,height:844}]){
    await page.setViewportSize(size);await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:resolve('output/premium-research/live-active-'+size.name+'.png'),fullPage:true});
  }
  await expect(page.getByTestId('model-inputs')).toBeVisible({timeout:240000});
  const prepared=await snapshot(page,project.id);expect(prepared.research?.mode).toBe('live');expect(prepared.research?.externalResearch).toBe(true);expect(prepared.research!.sources.length).toBeGreaterThan(0);
  await page.goto('/app/projects/'+project.id+'/research');await expect(scene).toHaveAttribute('data-status','complete');await expect(scene).toHaveAttribute('data-animating','false');
  await expect(page.locator('.rp-radar')).toHaveCSS('animation-name','none');await expect(page.locator('.v2-engine-orbit')).toHaveCSS('animation-name','none');
  await page.setViewportSize({width:1366,height:768});await page.screenshot({path:resolve('output/premium-research/live-complete-laptop.png'),fullPage:true});
  const observed=await (await page.request.get('/api/jobs/'+job.id)).json();expect(observed.status).toBe('complete');
  writeFileSync(resolve('output/premium-research/live-evidence.json'),JSON.stringify({projectId:project.id,jobId:job.id,mode:prepared.research!.mode,externalResearch:true,sources:prepared.research!.sources,queries:observed.activities.filter((activity:{query?:string})=>activity.query).map((activity:{query:string})=>activity.query),parameters:prepared.params},null,2));
  expect(errors).toEqual([]);
});
