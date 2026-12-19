export default async function run(page){
  await page.evaluate(()=>sessionStorage.setItem('pondo_test','1')); await page.reload(); await page.waitForTimeout(300); // skip first-run setup
  await page.setViewportSize({width:1366,height:768});
  const L=[]; const errs=[];
  page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
  const toasts=async()=>{ await page.waitForTimeout(150); const t=await page.evaluate(()=>[...document.querySelectorAll('.toast')].map(x=>x.className.replace('toast ','')+': '+x.textContent)); await page.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); return t.filter(x=>!x.includes('since the last backup')); };
  const foot=l=>page.locator('.modal-foot button',{hasText:l}).first().click({timeout:4000});
  const go=async p=>{ await page.evaluate(p=>UI.go(p),p); await page.waitForTimeout(120); };
  const day=async d=>{ await page.clock.setFixedTime(new Date(d+'T09:00:00')); await page.reload(); await page.waitForTimeout(250); };
  const collect=async(skip=[])=>{ await go('contributions'); await page.getByText('Collection day (record all)').click(); await page.waitForTimeout(80);
    for(const n of skip) await page.locator('#bt-body tr',{hasText:n}).locator('.bt-chk').uncheck();
    await foot('Record selected'); return await toasts(); };
  const alerts=()=>page.evaluate(()=>{ UI.go('dashboard'); return [...document.querySelectorAll('.alert-item')].map(a=>a.innerText.replace(/\s+/g,' ').replace(/ (Open|Act|Back up) →$/,'')); });
  const loan=async(who,amt,term,sponsor)=>{ await go('loans'); await page.selectOption('#lf-member',{label:who}); await page.fill('#lf-amount',String(amt)); await page.selectOption('#lf-term',String(term));
    if(sponsor) await page.selectOption('#lf-sponsor',{label:sponsor}); await page.waitForTimeout(80);
    if(await page.locator('#lf-submit').isDisabled()) return 'BLOCKED: '+await page.evaluate(()=>[...document.querySelectorAll('.check-row.bad')].map(x=>x.innerText).join(' | '));
    await page.click('#lf-submit'); await foot('Release loan'); const t=await toasts(); await page.keyboard.press('Escape'); return t; };

  try{
  await page.evaluate(()=>{ localStorage.clear(); indexedDB.deleteDatabase('pondo_v3'); });
  await day('2026-01-05');
  await go('settings'); await page.fill('#cy-name','Cycle 2026'); await page.getByText('Save cycle').click(); await toasts();
  await go('members');
  for(const [n,mo] of [['Rosa',500],['Ben',1000],['Carmen',500],['Dodong',300],['Elena',1000]]){ await page.getByRole('button',{name:'Add Member'}).click(); await page.fill('#mm-name',n); await page.fill('#mm-monthly',String(mo)); await page.keyboard.press('Enter'); }
  await toasts();
  L.push(['Jan collect',await collect()]);
  for(const m of ['02','03','04','05','06','07','08','09','10','11','12']){
    await day(`2026-${m}-05`);
    L.push([m+' collect',await collect(m==='04'?['Dodong']:[])]);
    if(m==='03') L.push(['Mar loan Ben 1.5k/1mo',await loan('Ben',1500,1)]);
    if(m==='04'){
      L.push(['Apr loan Carmen 3k w/ Elena',await loan('Carmen',3000,2,'Elena')]);
      await day('2026-04-20');
      L.push(['Apr 20 alerts',await alerts()]);
      L.push(['badge',await page.evaluate(()=>document.querySelector('.nav-item .badge')?.textContent)]);
      await page.screenshot({path:'y1.png'});
      await page.evaluate(()=>UI.loanView(1)); await page.waitForTimeout(100);
      L.push(['Ben loan view',await page.evaluate(()=>[document.querySelector('.modal .desc').innerText,document.querySelector('.callout.warn')?.innerText])]);
      await foot('Late fee'); L.push(['suggested fee',await page.inputValue('#lf2-amount')]); await foot('Charge fee'); L.push(['fee',await toasts()]);
      await foot('Record repayment'); L.push(['repay amount prefilled',await page.inputValue('#rp-amount')]); await foot('Record repayment'); L.push(['repaid',await toasts()]);
      await page.keyboard.press('Escape');
    }
    if(m==='05') L.push(['May alerts (Dodong Apr miss)',await alerts()]);
    if(m==='06'){ // Carmen due Jun 5 -> overdue, default
      await day('2026-06-20'); L.push(['Jun 20 alerts',await alerts()]);
      await page.evaluate(()=>UI.defaultModal(2)); await page.waitForTimeout(100);
      L.push(['default preview',await page.evaluate(()=>document.querySelector('.modal .kv').innerText.replace(/\n/g,' | '))]);
      await foot('Confirm default'); L.push(['default',await toasts()]); await page.keyboard.press('Escape');
      L.push(['Carmen after default',await page.evaluate(()=>{ const c=compute(S); const m=S.members.find(x=>x.name==='Carmen'); return {savings:c.M[m.id].savings/100,status:S.loans[1].status}; })]);
    }
    if(m==='07'){ await go('distributions'); await page.selectOption('#mid-mode','credit'); await page.getByText('Preview mid-year payout').click(); await page.waitForTimeout(120);
      L.push(['mid preview',await page.evaluate(()=>document.querySelector('.modal .kv').innerText.replace(/\n/g,' | '))]);
      await foot('Confirm & record'); L.push(['mid',await toasts()]); await foot('Close'); }
    if(m==='09') L.push(['Sep loan Rosa',await loan('Rosa',1500,2)]);
    if(m==='11'){ await page.evaluate(()=>UI.repayModal(3)); await foot('Record repayment'); L.push(['Rosa repaid',await toasts()]); await page.keyboard.press('Escape'); }
  }
  // Year end
  await day('2027-01-06');
  L.push(['Jan 2027 alerts',await alerts()]);
  await go('distributions'); await page.selectOption('#ye-cash','0'); await page.fill('#ye-name','Cycle 2027');
  await page.getByText('Preview year-end share-out').click(); await page.waitForTimeout(150);
  await page.screenshot({path:'y2.png'});
  L.push(['YE preview',await page.evaluate(()=>[document.querySelector('.modal .kv').innerText.replace(/\n/g,' | '),[...document.querySelectorAll('.modal .callout')].map(x=>x.innerText)])]);
  const before=await page.evaluate(()=>{ const c=compute(S); return {total:c.totalSavings,pool:c.pool,cash:c.cash}; });
  await foot('Confirm & record'); L.push(['YE',await toasts()]);
  await foot('Print report'); await page.waitForTimeout(300); await page.emulateMedia({media:'print'}); await page.screenshot({path:'y3.png'}); await page.emulateMedia({media:'screen'});
  L.push(['after YE',before,await page.evaluate(()=>{ const c=compute(S); return {cycle:S.cycle.name,start:S.cycle.start,total:c.totalSavings,pool:c.pool,fbf:c.fbf,cash:c.cash,bal:c.balanced,members:S.members.map(m=>m.name+':'+c.M[m.id].savings/100)}; })]);
  // New cycle works
  await day('2027-02-05'); L.push(['new cycle collect',await collect()]);
  await go('contributions'); await page.screenshot({path:'y4.png'});
  L.push(['old-cycle void blocked',await page.evaluate(()=>{ try{ const d=clone(S); opVoid(d,S.txns[0].id,'x'); return 'NOT BLOCKED'; }catch(e){ return e.message; } })]);
  // prints
  await page.evaluate(()=>UI.printAgreement(2)); await page.waitForTimeout(200); await page.emulateMedia({media:'print'}); await page.screenshot({path:'y5.png'});
  await page.evaluate(()=>UI.printStatement(S.members.find(m=>m.name==='Carmen').id)); await page.waitForTimeout(200); await page.screenshot({path:'y6.png',fullPage:true}); await page.emulateMedia({media:'screen'});
  await go('ledger'); await page.screenshot({path:'y7.png'}); await go('fund'); await page.screenshot({path:'y8.png'});
  }catch(e){ L.push(['FAILED',e.message.split('\n')[0], await page.evaluate(()=>({modal:document.querySelector('.modal h3')?.textContent, foot:[...document.querySelectorAll('.modal-foot button')].map(b=>b.textContent), today:today(), loans:S.loans.map(l=>l.id+':'+l.status)}))]); }
  return {L,errs};
}
