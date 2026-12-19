export default async function run(page){
  await page.evaluate(()=>sessionStorage.setItem('pondo_test','1')); await page.reload(); await page.waitForTimeout(300); // skip first-run setup
  const log=[]; const errs=[];
  page.on('pageerror',e=>errs.push('pageerror: '+e.message));
  page.on('console',m=>{ if(m.type()==='error') errs.push('console: '+m.text()); });
  await page.evaluate(()=>{ localStorage.clear(); window.print=()=>{ window.__printed=(window.__printed||0)+1; }; });
  await page.reload(); await page.evaluate(()=>{ window.print=()=>{ window.__printed=(window.__printed||0)+1; }; });
  const toast=async()=>{ await page.waitForTimeout(150); const t=await page.evaluate(()=>[...document.querySelectorAll('.toast')].map(x=>x.className+': '+x.textContent)); await page.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); return t; };
  const foot=async(label)=>{ await page.locator('.modal-foot button',{hasText:label}).first().click(); };
  const st=()=>page.evaluate(()=>{ const c=compute(S); return {members:S.members.length,txns:S.txns.length,loans:S.loans.map(l=>l.status).join(','),cash:c.cash,pool:c.pool,bal:c.balanced}; });

  // Fresh: add member via UI
  await page.getByRole('button',{name:'Add first member'}).click();
  await page.fill('#mm-name','Test Alpha'); await page.fill('#mm-monthly','1000'); await foot('Add member'); log.push(['add member',await toast()]);
  await page.evaluate(()=>UI.loadDemo()); await foot('Replace with demo'); log.push(['demo',await toast(), await st()]);

  for(const p of ['dashboard','members','contributions','loans','distributions','fund','ledger','settings']){ await page.evaluate(p=>UI.go(p),p); await page.waitForTimeout(80); }
  log.push(['nav ok', await page.evaluate(()=>document.querySelector('#page-title').textContent)]);

  // contribution via topbar
  await page.evaluate(()=>UI.go('members'));
  await page.getByRole('button',{name:'Contribution',exact:true}).first().click();
  await page.selectOption('#cm-member',{label:'Liza Garcia'}); await page.fill('#cm-amount','1500'); await foot('Record'); log.push(['contrib',await toast()]);
  // batch
  await page.evaluate(()=>UI.go('contributions')); await page.getByText('Collection day (record all)').click(); await foot('Record selected'); log.push(['batch',await toast()]);
  // withdraw too much then ok
  await page.evaluate(()=>UI.withdrawModal(S.members.find(m=>m.name==='Pedro Bautista').id)); await page.fill('#wd-amount','999999'); await foot('Withdraw'); log.push(['withdraw too much',await toast()]);
  await page.fill('#wd-amount','100'); await foot('Withdraw'); log.push(['withdraw',await toast()]);
  // loan
  await page.evaluate(()=>UI.go('loans'));
  await page.selectOption('#lf-member',{label:'Liza Garcia'}); await page.fill('#lf-amount','2000'); await page.waitForTimeout(100);
  log.push(['loan btn disabled?', await page.locator('#lf-submit').isDisabled()]);
  await page.click('#lf-submit'); await foot('Release loan'); log.push(['loan',await toast(), await st()]);
  // in loan view: late fee, repayment partial, void
  const lid=await page.evaluate(()=>S.loans[S.loans.length-1].id);
  await foot('Late fee'); await page.fill('#lf2-amount','50'); await foot('Charge fee'); log.push(['fee',await toast()]);
  await foot('Record repayment'); await page.fill('#rp-amount','500'); await foot('Record repayment'); log.push(['repay',await toast()]);
  // try voiding the fee (paid) — must be blocked
  const feeT=await page.evaluate(lid=>S.txns.find(t=>t.loanId===lid&&t.type==='late_fee').id,lid);
  await page.evaluate(id=>UI.voidModal(id),feeT); await page.fill('#vd-reason','test'); await foot('Void entry'); log.push(['void paid fee',await toast()]);
  // void the repayment instead (allowed)
  const rpT=await page.evaluate(lid=>S.txns.find(t=>t.loanId===lid&&t.type==='repayment').id,lid);
  await page.evaluate(id=>UI.voidModal(id),rpT); await page.fill('#vd-reason','typo'); await foot('Void entry'); log.push(['void repay',await toast()]);
  // default the loan
  await page.evaluate(lid=>UI.defaultModal(lid),lid); log.push(['default preview', await page.locator('.modal-body .kv').innerText()]);
  await foot('Confirm default'); log.push(['default',await toast(), await st()]);
  await foot('Agreement'); log.push(['printed',await page.evaluate(()=>window.__printed)]);
  // FBF
  await page.evaluate(()=>UI.go('fund')); await page.getByRole('button',{name:'Record income'}).click(); await page.fill('#fb-amount','300'); await page.fill('#fb-note','store profit'); await foot('Record'); log.push(['fbf',await toast()]);
  // mid-year
  await page.evaluate(()=>UI.go('distributions')); await page.getByText('Preview mid-year payout').click(); await page.waitForTimeout(100);
  log.push(['mid blockers', await page.evaluate(()=>[...document.querySelectorAll('.callout.err')].map(x=>x.textContent))]);
  await foot('Confirm & record'); log.push(['mid',await toast()]); await foot('Print report');
  // year-end must be blocked with open loan
  await page.getByText('Preview year-end share-out').click(); await page.waitForTimeout(100);
  log.push(['ye blocked', await page.locator('.modal-foot button',{hasText:'Confirm & record'}).isDisabled()]); await foot('Cancel');
  // ledger filter + csv
  await page.evaluate(()=>UI.go('ledger')); await page.fill('#lg-q','Liza'); await page.waitForTimeout(100);
  log.push(['ledger rows', await page.locator('#page tbody tr').count()]);
  const [dl]=await Promise.all([page.waitForEvent('download'), page.getByText('Export CSV',{exact:true}).click()]); log.push(['csv', dl.suggestedFilename()]);
  // settings + pin
  await page.evaluate(()=>UI.go('settings')); await page.fill('#s-rate','2.5'); await page.getByText('Save rules').click(); log.push(['rules',await toast(), await page.evaluate(()=>S.settings.monthlyRate)]);
  const [bk]=await Promise.all([page.waitForEvent('download'), page.getByRole('button',{name:'Download backup'}).click()]); const bpath=await bk.path(); log.push(['backup', bk.suggestedFilename()]);
  await page.getByText('Set admin PIN').click(); await page.fill('#pn-1','1234'); await page.fill('#pn-2','1234'); await foot('Save PIN'); await page.waitForTimeout(1500); log.push(['pin',await toast()]);
  const before=await st();
  await page.reload(); await page.waitForTimeout(200);
  log.push(['locked after reload', await page.evaluate(()=>!document.querySelector('#lock').classList.contains('hidden'))]);
  await page.fill('#lock-pin','0000'); await page.keyboard.press('Enter'); await page.waitForTimeout(1500); log.push(['wrong pin', await page.locator('#lock-err').innerText()]);
  await page.fill('#lock-pin','1234'); await page.keyboard.press('Enter'); await page.waitForTimeout(1500);
  log.push(['unlocked', await page.evaluate(()=>document.querySelector('#lock').classList.contains('hidden'))]);
  const after=await st(); log.push(['persisted', JSON.stringify(before)===JSON.stringify(after), after]);
  // restore backup
  await page.evaluate(()=>UI.go('settings'));
  await page.setInputFiles('input[type=file]', bpath); await page.waitForTimeout(200); await foot('Replace & restore'); log.push(['restore',await toast(), await st()]);
  await page.screenshot({path:'dash.png'}); await page.evaluate(()=>UI.go('dashboard')); await page.waitForTimeout(300); await page.screenshot({path:'dash.png',fullPage:true});
  return {log,errs};
}
