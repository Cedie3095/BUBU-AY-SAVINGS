export default async function run(page){
  await page.evaluate(()=>sessionStorage.setItem('pondo_test','1')); await page.reload(); await page.waitForTimeout(300); // skip first-run setup
  const errs=[]; page.on('pageerror',e=>errs.push(String(e))); page.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
  await page.setViewportSize({width:1366,height:900});
  await page.evaluate(()=>{ window.confirm=()=>true; S=buildDemo(); save(); render(); });
  const T=async()=>{ await page.waitForTimeout(200); const t=await page.evaluate(()=>[...document.querySelectorAll('.toast')].map(x=>x.className.replace('toast ','')+': '+x.textContent)); await page.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); return t; };
  const out={};
  // settings: monthly fee
  await page.evaluate(()=>UI.go('settings')); await page.waitForTimeout(300);
  await page.selectOption('#s-feeMode','monthly'); await page.fill('#s-feeMonthly','100'); await page.fill('#s-feeTo','Treasurer Ana');
  await page.screenshot({path:'f1.png'});
  await page.getByRole('button',{name:'Save rules'}).click(); out.save=await T();
  out.saved=await page.evaluate(()=>[S.settings.feeMode,S.settings.feeMonthly,S.settings.feeTo]);
  // payouts page
  await page.evaluate(()=>UI.go('distributions')); await page.waitForTimeout(300);
  await page.screenshot({path:'f2.png',fullPage:true});
  await page.getByRole('button',{name:'Pay fee'}).click(); await page.waitForTimeout(300);
  await page.screenshot({path:'f3.png'});
  await page.getByRole('button',{name:'Record payment'}).click(); out.pay=await T();
  // mid-year preview with fee
  await page.evaluate(()=>UI.previewDist('mid')); await page.waitForTimeout(300); await page.screenshot({path:'f4.png'});
  await page.evaluate(()=>closeModal());
  // fund levy
  await page.evaluate(()=>UI.go('fund')); await page.waitForTimeout(300);
  await page.getByRole('button',{name:'Collect from savings'}).click(); await page.waitForTimeout(300);
  await page.fill('#lv-value','200'); await page.waitForTimeout(200);
  await page.screenshot({path:'f5.png'});
  out.levyMsg=await page.locator('#lv-msg').innerText();
  await page.getByRole('button',{name:'Record contribution'}).click(); out.noNote=await T();
  await page.fill('#lv-note','Voted at the 5 March meeting, for the rice mill');
  await page.getByRole('button',{name:'Record contribution'}).click(); out.levy=await T();
  await page.screenshot({path:'f6.png',fullPage:true});
  out.bal=await page.evaluate(()=>{const c=compute(S);return {bal:c.balanced,fbf:c.fbf,pool:c.pool};});
  // ledger & member statement & reports & group page
  await page.evaluate(()=>UI.go('ledger')); await page.waitForTimeout(300); await page.screenshot({path:'f7.png'});
  out.member=await page.evaluate(()=>{ const h=memberPageHTML(S.members[0].id); return h.includes('Fund contribution from savings'); });
  out.group=await page.evaluate(()=>{ const h=groupPageHTML(); const i=h.indexOf('Does anyone get paid'); return h.slice(i,i+260).replace(/<[^>]+>/g,' '); });
  await page.evaluate(()=>{UIS.reportTab='report';UI.go('reports');}); await page.waitForTimeout(300);
  out.reportInterest=await page.evaluate(()=>reportHeadlines(currentReport()).interest);
  out.errs=errs; return out;
}
