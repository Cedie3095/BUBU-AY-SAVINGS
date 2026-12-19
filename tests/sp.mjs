import yearRun from './year.mjs';
export default async function run(page,ui){
  await page.evaluate(()=>sessionStorage.setItem('pondo_test','1')); await page.reload(); await page.waitForTimeout(300); // skip first-run setup
  const y=await yearRun(page,ui);
  const errs=[]; page.on('pageerror',e=>errs.push(String(e)));
  await page.emulateMedia({media:'screen'}); await page.setViewportSize({width:1366,height:900});
  await page.evaluate(()=>UI.go('reports')); await page.waitForTimeout(300);
  const stamp=await page.locator('#page .desc').first().innerText();
  await page.locator('.chip',{hasText:'Group page'}).click(); await page.waitForTimeout(400);
  await page.fill('#pf-contactName','Treasurer Ana'); await page.fill('#pf-contactPhone','0917 000 0000');
  await page.fill('#pf-meeting','Every 5th of the month, 4 PM, barangay hall'); await page.fill('#pf-about','We started in 2026 with 6 neighbours.');
  await page.getByRole('button',{name:'Save & refresh preview'}).click(); await page.waitForTimeout(500);
  await page.screenshot({path:'g1.png'});
  const g=await page.evaluate(()=>groupPageHTML());
  const names=await page.evaluate(()=>S.members.map(m=>m.name));
  const leaked=names.filter(n=>g.includes(n));
  // standalone render of group page
  const fs=await import('fs'); fs.writeFileSync('group.html',g);
  // member page
  await page.evaluate(()=>{UI.memberView(S.members[1].id)}); await page.waitForTimeout(300);
  await page.getByRole('button',{name:'Member page'}).click(); await page.waitForTimeout(500);
  await page.screenshot({path:'g2.png'});
  const mid=await page.evaluate(()=>S.members[1].id);
  const m=await page.evaluate(id=>memberPageHTML(id),mid); fs.writeFileSync('member.html',m);
  const others=names.filter((n,i)=>i!==1&&m.includes(n));
  // download path
  const [dl]=await Promise.all([page.waitForEvent('download',{timeout:5000}).catch(()=>null), page.locator('tbody button',{hasText:'Send'}).first().click()]);
  const dlname=dl?dl.suggestedFilename():null;
  // presentation live refresh
  await page.evaluate(()=>{UIS.reportTab='report';render();UI.present();}); await page.waitForTimeout(300);
  const before=await page.evaluate(()=>PRES.slides.length);
  await page.evaluate(()=>{UI.endPresent();});
  return {fails:y.L.filter(x=>x[0]==='FAILED'),errs:[...y.errs,...errs],stamp,leaked,others,dlname,before,glen:g.length,mlen:m.length};
}
