import {expect,type Page} from '@playwright/test';
export async function completeCalculation(page:Page){
 const workspace=page.getByTestId('experiment-workspace');
 await expect(workspace).toBeVisible({timeout:90000});
 const run=page.getByRole('button',{name:'Run calculation',exact:true});
 const complete=page.getByRole('button',{name:'Review my growth comparisons',exact:true});
 const compare=page.getByRole('button',{name:'Run statistical comparisons',exact:true});
 await expect(run.or(compare).or(complete)).toBeVisible({timeout:90000});
 if(await run.isVisible()){await expect(run).toBeEnabled();await run.click();}
 if(!(await complete.isVisible())){await expect(compare).toBeVisible({timeout:150000});await compare.click();}
 await expect(complete).toBeVisible({timeout:90000});
 await page.getByRole('button',{name:'Population',exact:true}).click();
 await expect(page.getByTestId('population-canvas')).toHaveAttribute('data-mode','population');
}
export async function finishHumanStage(page:Page){
 await completeCalculation(page);
 await expect(page.getByTestId('population-canvas').locator('..')).toBeVisible();
 await page.getByRole('button',{name:'Review my growth comparisons',exact:true}).click();
}
