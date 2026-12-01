import {expect,type Page} from '@playwright/test';
export async function finishHumanStage(page:Page){
  await expect(page.getByTestId('representative-experience')).toBeVisible({timeout:90000});
  await expect(page.getByTestId('population-canvas')).toHaveAttribute('data-mode','population');
  await expect(page.getByRole('button',{name:'Review my growth comparisons',exact:true})).toBeVisible({timeout:90000});
  await expect(page.getByTestId('population-canvas').locator('..')).toBeVisible();
  await page.getByRole('button',{name:'Review my growth comparisons',exact:true}).click();
}
