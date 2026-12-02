import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {origin,prepared,snapshot} from './helpers/experience-v2.ts';

test.afterEach(async({page})=>{
  const response=await page.request.get('/api/projects');if(!response.ok())return;
  for(const project of await response.json()){
    const active=await (await page.request.get('/api/projects/'+project.id+'/active-job')).json();
    if(active?.status==='running')await page.request.post('/api/jobs/'+active.id+'/cancel',{headers:{Origin:origin},data:{}});
  }
});

for(const viewport of [{name:'desktop',width:1366,height:768},{name:'mobile',width:390,height:844}]){
  test('business simulation waits for Start at 1x and both Next actions, including refresh on '+viewport.name,async({page})=>{
    test.setTimeout(90000);await page.setViewportSize(viewport);
    const project=await prepared(page),params={...project.params,n:100,degree:4,weeks:3,repetitions:2};
    const response=await page.request.post('/api/projects/'+project.id+'/simulate',{headers:{Origin:origin,'Idempotency-Key':randomUUID()},data:{params,analysisRevision:project.analysisRevision,mode:'business'}});
    expect(response.status()).toBe(202);const created=await response.json();
    const simulationPath='/app/projects/'+project.id+'/simulation/'+created.id;
    await page.goto(simulationPath);
    const lab=page.getByTestId('interactive-laboratory'),canvas=page.getByTestId('population-canvas');
    await expect(lab).toHaveAttribute('data-state','paused');await expect(canvas).toHaveAttribute('data-week','0');
    await expect(page.getByLabel('Execution rate',{exact:true})).toHaveValue('1000');
    await expect(page.getByLabel('Execution rate',{exact:true}).locator('option:checked')).toHaveText('1× · 1 week / second');
    await page.waitForTimeout(700);await expect(canvas).toHaveAttribute('data-week','0');
    expect((await snapshot(page,project.id)).history).toHaveLength(0);
    const output=resolve('output/decision-intelligence/manual-controls');mkdirSync(output,{recursive:true});
    await page.screenshot({path:resolve(output,viewport.name+'-ready.png'),fullPage:true});

    await page.getByRole('button',{name:'Start simulation',exact:true}).click();
    await expect(lab).toHaveAttribute('data-state','running');
    await page.waitForTimeout(200);await expect(canvas).toHaveAttribute('data-week','0');
    await expect.poll(async()=>Number(await canvas.getAttribute('data-week'))).toBeGreaterThan(0);
    await page.screenshot({path:resolve(output,viewport.name+'-running.png'),fullPage:true});
    await expect(page.getByRole('heading',{name:'Your experiment is complete.',exact:true})).toBeVisible();
    await expect(canvas).toHaveAttribute('data-week','3');await page.waitForTimeout(500);
    await expect(page).toHaveURL(origin+simulationPath);await expect(page.getByTestId('statistical-computation')).toHaveCount(0);
    const held=await (await page.request.get('/api/jobs/'+created.id)).json();
    expect(held.laboratory.state).toBe('representative-complete');expect(held.resultId).toBeUndefined();
    expect((await snapshot(page,project.id)).history).toHaveLength(0);
    await page.screenshot({path:resolve(output,viewport.name+'-representative-complete.png'),fullPage:true});

    await page.getByRole('button',{name:'Next: compare growth outcomes',exact:true}).click();
    await expect(page.getByTestId('statistical-computation')).toHaveAttribute('data-state','complete');
    await page.waitForTimeout(500);await expect(page).toHaveURL(origin+simulationPath);
    await expect(page.getByTestId('decision-dashboard')).toHaveCount(0);
    const saved=await snapshot(page,project.id);expect(saved.history).toHaveLength(1);expect(saved.history[0].params).toEqual(params);
    await page.reload();await expect(page.getByTestId('statistical-computation')).toHaveAttribute('data-state','complete');
    await expect(page).toHaveURL(origin+simulationPath);
    await page.screenshot({path:resolve(output,viewport.name+'-comparisons-complete.png'),fullPage:true});
    await page.getByRole('button',{name:'Next: business decision',exact:true}).click();
    await expect(page.getByTestId('decision-dashboard')).toBeVisible();
    await expect(page).toHaveURL(origin+'/app/projects/'+project.id+'/dashboard/'+saved.history[0].id);
    expect((await snapshot(page,project.id)).history).toEqual(saved.history);
  });
}
