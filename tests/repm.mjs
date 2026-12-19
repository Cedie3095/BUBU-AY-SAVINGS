export default async function run(page){
  await page.evaluate(()=>sessionStorage.setItem('pondo_test','1')); await page.reload(); await page.waitForTimeout(300); // skip first-run setup
  await page.evaluate(()=>{ localStorage.clear(); }); await page.reload(); await page.waitForTimeout(300);
  await page.evaluate(()=>UI.loadDemo()); await page.waitForTimeout(300);
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>UI.go('reports')); await page.waitForTimeout(300); await page.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); await page.screenshot({path:'m1.png'});
  await page.evaluate(()=>UI.present()); await page.waitForTimeout(400); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400);
  await page.screenshot({path:'m2.png'});
  return await page.evaluate(()=>({docW:document.documentElement.scrollWidth}));
}
