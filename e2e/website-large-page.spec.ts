import {test,expect} from '@playwright/test';
import {resolve} from 'node:path';
import {writeFileSync} from 'node:fs';
import {signup} from './helpers/experience-v2.ts';
import type {Job} from '../src/core/activity.ts';

test('Cyntrova large public pages complete real website autofill',async({page})=>{
  test.skip(process.env.E2E_LIVE_WEBSITE!=='1','Explicit live-provider acceptance only.');test.setTimeout(150000);
  await signup(page);await page.goto('/app/new');await page.getByLabel('Business website (optional)',{exact:true}).fill('cyntrova.com');
  const accepted=page.waitForResponse(response=>response.url().endsWith('/api/website-intake')&&response.request().method()==='POST');await page.getByLabel('Business website (optional)',{exact:true}).press('Enter');
  const response=await accepted;expect(response.status()).toBe(202);const initial=await response.json() as Job;
  await expect(page.getByTestId('website-research-scene')).toHaveAttribute('data-animating','true');
  await expect.poll(async()=>(await (await page.request.get('/api/jobs/'+initial.id)).json()).status,{timeout:120000,intervals:[1500,2500]}).not.toBe('running');
  const done=await (await page.request.get('/api/jobs/'+initial.id)).json() as Job;expect(done.status,done.error).toBe('complete');expect(done.websiteProgress!.pagesRead).toBeGreaterThan(1);
  expect(done.websiteIntake!.fields.some(field=>field.field==='product'&&/accounting|financial/i.test(field.value))).toBe(true);
  for(const field of done.websiteIntake!.fields)expect(done.websiteIntake!.pages.some(source=>source.url===field.sourceUrl&&source.text.toLowerCase().includes(field.quote.replace(/\s+/g,' ').toLowerCase()))).toBe(true);
  await expect(page.getByLabel('Business name',{exact:true})).toHaveValue(/cyntrova/i);expect(await page.getByLabel('What does your product help people do?',{exact:true}).inputValue()).toBeTruthy();await expect(page.getByTestId('website-intake')).toHaveAttribute('data-state','complete');await expect(page.getByRole('alert')).toHaveCount(0);
  await page.setViewportSize({width:1366,height:768});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:resolve('output/business-intake/cyntrova-large-page-autofill.png'),fullPage:true});
  writeFileSync(resolve('output/business-intake/cyntrova-large-page-acceptance.json'),JSON.stringify({jobId:done.id,status:done.status,pages:done.websiteIntake!.pages.map(({url,title,sha256})=>({url,title,sha256})),fields:done.websiteIntake!.fields,limitations:done.websiteIntake!.limitations},null,2));
});
