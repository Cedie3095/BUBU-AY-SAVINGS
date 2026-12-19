import yearRun from './year.mjs';
export default async function run(page,ui){
  await page.evaluate(()=>sessionStorage.setItem('pondo_test','1')); await page.reload(); await page.waitForTimeout(300); // skip first-run setup
  const y=await yearRun(page,ui);
  const fails=y.L.filter(x=>x[0]==='FAILED');
  await page.emulateMedia({media:'screen'}); await page.setViewportSize({width:1366,height:800});
  await page.evaluate(()=>UI.go('reports')); await page.waitForTimeout(300);
  const opts=await page.evaluate(()=>[...document.querySelectorAll('#page select option')].map(o=>o.value+':'+o.textContent));
  await page.selectOption('#page select','past1'); await page.waitForTimeout(300);
  await page.screenshot({path:'r1.png',fullPage:true});
  // hover tooltip
  const hb=page.locator('.rc .hb').nth(5); await hb.hover(); await page.waitForTimeout(150);
  const tip=await page.evaluate(()=>document.querySelector('#ctip').style.display+' | '+document.querySelector('#ctip').textContent);
  await page.screenshot({path:'r2.png'});
  // presentation
  await page.getByRole('button',{name:'Present',exact:true}).click(); await page.waitForTimeout(400);
  const shots=[]; for(let i=0;i<9;i++){ await page.screenshot({path:`s${i}.png`}); shots.push(await page.locator('#present-count').innerText()); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(350); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  const closed=await page.evaluate(()=>document.querySelector('#present').classList.contains('hidden'));
  // print report
  await page.evaluate(()=>{ window.print=()=>{}; UI.printReport(); }); await page.waitForTimeout(300);
  await page.emulateMedia({media:'print'}); await page.screenshot({path:'r3.png',fullPage:true});
  await page.evaluate(()=>UI.printSlides()); await page.waitForTimeout(300); await page.screenshot({path:'r4.png',fullPage:true}); await page.emulateMedia({media:'screen'});
  return {fails,errs:y.errs,opts,tip,shots,closed};
}
