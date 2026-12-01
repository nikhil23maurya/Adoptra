import {test,expect} from '@playwright/test';

test('Adoptra identity, supplied logo, brand palette and responsive account entry',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect(page).toHaveTitle('Adoptra — Market & Growth Intelligence');
  await expect(page.getByRole('heading',{name:'Explore your market. Discover your growth.',exact:true})).toBeVisible();
  await expect(page.getByRole('img',{name:'adoptra.',exact:true}).first()).toBeVisible();
  await expect.poll(()=>page.locator('.public-nav .brand-image').first().evaluate((node:HTMLImageElement)=>node.complete&&node.naturalWidth>0)).toBe(true);
  await expect(page.locator('.public-nav').getByRole('button',{name:'Get started',exact:false})).toHaveCSS('background-color','rgb(29, 78, 216)');
  await expect(page.locator('body')).not.toContainText('Diffra');
  await expect(page.getByTestId('population-canvas')).toHaveAttribute('data-agents','1000');
  await page.getByRole('button',{name:'Pause growth',exact:true}).click();
  await page.screenshot({path:'output/branding/adoptra-desktop.png'});
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Welcome back.',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Back to Adoptra',exact:false})).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Diffra');
  await page.screenshot({path:'output/branding/adoptra-login.png'});
  await page.goto('/');
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.getByRole('heading',{name:'Explore your market. Discover your growth.',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'output/branding/adoptra-mobile.png',fullPage:true});
  expect(errors).toEqual([]);
});
