import {test,expect} from '@playwright/test';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {signup} from './helpers/experience-v2.ts';
import type {Job} from '../src/core/activity.ts';

test('PrintRocket JavaScript website completes live autofill from published metadata and sitemap',async({page})=>{
  test.skip(process.env.E2E_LIVE_WEBSITE!=='1','Explicit live-provider acceptance only.');test.setTimeout(150000);
  await signup(page);await page.goto('/app/new');await page.getByLabel('Business website (optional)',{exact:true}).fill('https://www.printrocket.in/');
  const accepted=page.waitForResponse(response=>response.url().endsWith('/api/website-intake')&&response.request().method()==='POST');await page.getByRole('button',{name:'Fetch business details',exact:true}).click();
  const response=await accepted;expect(response.status()).toBe(202);const initial=await response.json() as Job;
  await expect.poll(async()=>(await (await page.request.get('/api/jobs/'+initial.id)).json()).status,{timeout:120000,intervals:[1500,2500]}).not.toBe('running');
  const done=await (await page.request.get('/api/jobs/'+initial.id)).json() as Job;expect(done.status,done.error).toBe('complete');expect(done.websiteIntake!.pages.length).toBeGreaterThan(0);
  for(const field of done.websiteIntake!.fields)expect(done.websiteIntake!.pages.some(source=>source.url===field.sourceUrl&&source.text.toLowerCase().includes(field.quote.replace(/\s+/g,' ').toLowerCase()))).toBe(true);
  await expect(page.getByLabel('Business name',{exact:true})).toHaveValue(/printrocket/i);await expect(page.getByLabel('Product or service',{exact:true})).toHaveValue(/print/i);await expect(page.getByTestId('website-intake')).toHaveAttribute('data-state','complete');await expect(page.getByRole('alert')).toHaveCount(0);
  expect(done.websiteIntake!.limitations.some(value=>value.includes('business schema'))).toBe(true);
  await page.setViewportSize({width:1366,height:768});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:resolve('output/business-intake/printrocket-autofill.png'),fullPage:true});
  writeFileSync(resolve('output/business-intake/printrocket-acceptance.json'),JSON.stringify({jobId:done.id,status:done.status,pages:done.websiteIntake!.pages.map(({url,title,sha256})=>({url,title,sha256})),fields:done.websiteIntake!.fields,limitations:done.websiteIntake!.limitations},null,2));
});
