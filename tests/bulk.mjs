import yearRun from './year.mjs';
import fs from 'fs';
export default async function run(page,ui){
  await page.evaluate(()=>sessionStorage.setItem('pondo_test','1')); await page.reload(); await page.waitForTimeout(300); // skip first-run setup
  const y=await yearRun(page,ui);
  const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
  await page.emulateMedia({media:'screen'}); await page.setViewportSize({width:1366,height:900});
  await page.evaluate(()=>{UIS.reportTab='member';UI.go('reports');}); await page.waitForTimeout(400);
  await page.screenshot({path:'b1.png'});
  await page.getByText("Lock each page with the member's own code").click(); await page.waitForTimeout(500);
  const codes=await page.evaluate(()=>S.members.filter(m=>m.active).map(m=>[m.name,m.pageCode]));
  await page.screenshot({path:'b2.png'});
  // unselect one
  await page.locator('tbody input[type=checkbox]').last().uncheck(); await page.waitForTimeout(300);
  const n=await page.evaluate(()=>selIds().length);
  // queue
  const dls=[]; page.on('download',d=>dls.push(d));
  await page.getByRole('button',{name:/Send one by one/}).click(); await page.waitForTimeout(400);
  await page.screenshot({path:'b3.png'});
  for(let i=0;i<n;i++){ await page.locator('.modal-foot .btn-primary').click(); await page.waitForTimeout(700); }
  await page.waitForTimeout(500);
  const qnames=dls.map(d=>d.suggestedFilename());
  const toasts=await page.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent));
  // save one locked file
  const benId=await page.evaluate(()=>S.members.find(m=>m.name==='Ben').id);
  const ben=dls.find(d=>d.suggestedFilename().startsWith('ben-')); if(ben) await ben.saveAs(process.cwd()+'/ben-locked.html');
  // zip
  const [z]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/as ZIP/}).click()]);
  await z.saveAs(process.cwd()+'/pages.zip');
  // open locked page
  const benCode=codes.find(c=>c[0]==='Ben')[1];
  await page.goto((await import('url')).pathToFileURL(process.cwd()+'/ben-locked.html').href);
  await page.setViewportSize({width:390,height:844}); await page.screenshot({path:'b4.png'});
  await page.fill('#c','000000'); await page.click('#b'); await page.waitForTimeout(2500);
  const wrong=await page.locator('#e').innerText();
  await page.fill('#c',benCode); await page.click('#b'); await page.waitForTimeout(2500);
  const opened=await page.evaluate(()=>document.querySelector('h1')&&document.querySelector('h1').textContent);
  await page.screenshot({path:'b5.png'});
  const raw=fs.readFileSync(process.cwd()+'/ben-locked.html','utf8');
  return {fails:y.L.filter(x=>x[0]==='FAILED'),errs:[...y.errs,...errs],codes,n,qnames,toasts,wrong,opened,leaksName13105:raw.includes('13,105'),zip:z.suggestedFilename()};
}
