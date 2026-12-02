import {expect,type Page} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import type {Project} from '../../src/core/types.ts';
import {blankCompany} from '../../src/core/types.ts';
export const origin=process.env.E2E_BASE_URL??'http://localhost:4322';
export const qaPassword='adoptra-experience-test-2026';
export async function signup(page:Page,email=`v2-${randomUUID()}@example.invalid`){
  await page.goto('/signup');await page.getByLabel('Your name',{exact:true}).fill('Experience QA');await page.getByLabel('Email address',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(qaPassword);await page.getByRole('button',{name:'Create account',exact:true}).click();await expect(page.locator('.home-workspace')).toBeVisible();return email;
}
export async function createProject(page:Page,existing=false){
  const response=await page.request.post('/api/projects',{headers:{Origin:origin},data:{...blankCompany,name:existing?'CampusBite existing pilot':'CampusBite',product:'Affordable meal subscriptions for college students',description:'A fictional meal subscription startup providing affordable meals to Delhi NCR college students.',audience:'College students in Delhi NCR',geography:'Delhi NCR',businessModel:'Affordable recurring meal subscriptions',problem:'Students need reliable affordable meals near campus.',channels:'Campus societies, student referrals and meal partners',market:10000,marketBasis:'placeholder',existingAdopters:existing?120:0,existingAdoptersBasis:'provided',type:existing?'existing':'startup'}});expect(response.status()).toBe(201);return await response.json() as Project;
}
export async function prepareResearch(page:Page,p:Project,mode:'sample'|'live'='sample'){
  const response=await page.request.post(`/api/projects/${p.id}/research`,{headers:{Origin:origin,'Idempotency-Key':randomUUID()},data:{mode}});expect(response.status()).toBe(202);const j=await response.json();await expect.poll(async()=>(await (await page.request.get('/api/jobs/'+j.id)).json()).status,{timeout:180000,intervals:[250,500,1500]}).toBe('complete');return await (await page.request.get('/api/projects/'+p.id)).json() as Project;
}
export async function prepared(page:Page,existing=false){await signup(page);const p=await createProject(page,existing);await page.request.put('/api/projects/'+p.id+'/observations',{headers:{Origin:origin},data:[]});return await prepareResearch(page,p);}
export async function finishLab(page:Page){
 await expect(page.getByTestId('interactive-laboratory').or(page.getByTestId('statistical-computation')).or(page.getByTestId('decision-dashboard'))).toBeVisible({timeout:30000});if(await page.getByTestId('decision-dashboard').isVisible())return;
 if(await page.getByTestId('interactive-laboratory').isVisible()){
   const rate=page.getByLabel('Execution rate',{exact:true});await rate.selectOption('50');await expect(rate).toBeEnabled();
   const state=await page.getByTestId('interactive-laboratory').getAttribute('data-state');
   if(state!=='running'&&state!=='representative-complete')await page.getByRole('button',{name:/^(Start simulation|Run|Resume)$/}).click();
   await expect(page.getByRole('heading',{name:'Your experiment is complete.',exact:true})).toBeVisible({timeout:30000});
   await page.getByRole('button',{name:/^(Compare \d+ runs \/ scenario|Next: compare growth outcomes)$/}).click();
 }
 await expect(page.getByTestId('statistical-computation')).toHaveAttribute('data-state','complete',{timeout:90000});
 await page.getByRole('button',{name:'Next: business decision',exact:true}).click();await expect(page.getByTestId('decision-dashboard')).toBeVisible({timeout:30000});
}
export async function startLab(page:Page,p:Project){
 const current=await (await page.request.get('/api/projects/'+p.id)).json() as Project;
 const r=await page.request.post('/api/projects/'+p.id+'/simulate',{headers:{Origin:origin,'Idempotency-Key':randomUUID()},data:{params:current.params,analysisRevision:current.analysisRevision,mode:'laboratory'}});expect(r.status()).toBe(202);const job=await r.json();await page.goto('/app/projects/'+p.id+'/simulation/'+job.id);await expect(page.getByTestId('interactive-laboratory')).toHaveAttribute('data-state','paused');await expect(page.getByTestId('population-canvas')).toHaveAttribute('data-week','0');
}
export async function snapshot(page:Page,id:string){return await (await page.request.get('/api/projects/'+id)).json() as Project;}
