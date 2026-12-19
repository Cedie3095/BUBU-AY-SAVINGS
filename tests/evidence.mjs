// Money & Proof, end to end in the real page: accounts, transfers with photos, receipts, counts,
// monthly review, translated pages, backup fingerprint, photo encryption with a PIN, reminders, proof report.
import fs from 'fs';
export default async function run(page){
  await page.evaluate(()=>sessionStorage.setItem('pondo_test','1')); await page.reload(); await page.waitForTimeout(300); // skip first-run setup
  const errs=[], fails=[], log={}; const ok=(c,m)=>{ if(!c) fails.push(m); };
  page.on('pageerror',e=>errs.push(String(e)));
  await page.setViewportSize({width:1366,height:900}); await page.emulateMedia({reducedMotion:'reduce'});
  const toast=async()=>{ await page.waitForTimeout(250); const t=await page.$$eval('.toast',n=>n.map(x=>x.textContent)); await page.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); return t.join(' | '); };
  const foot=async name=>page.locator('.modal-foot button',{hasText:name}).first().click();
  // a real photo (64x48 PNG drawn in the page) for the file inputs
  const png=Buffer.from(await page.evaluate(()=>{ const c=document.createElement('canvas'); c.width=64; c.height=48; const g=c.getContext('2d'); g.fillStyle='#2b6'; g.fillRect(0,0,64,48); g.fillStyle='#fff'; g.font='20px sans-serif'; g.fillText('₱',22,32); return c.toDataURL('image/png').split(',')[1]; }),'base64');
  const photo={name:'slip.png',mimeType:'image/png',buffer:png};
  await page.evaluate(()=>{ S=buildDemo({money:false}); save(); UI.go('money'); });
  await page.waitForTimeout(300);
  const names=await page.evaluate(()=>S.members.map(m=>m.name));
  // accounts
  await page.getByRole('button',{name:'Add account'}).click();
  await page.fill('#ac-name','GCash'); await page.selectOption('#ac-kind','ewallet'); await page.fill('#ac-prov','GCash'); await page.fill('#ac-ref','0917 555 1234'); await page.fill('#ac-holder','Treasurer');
  await foot('Add account'); log.addGcash=await toast();
  await page.getByRole('button',{name:'Add account'}).click();
  await page.fill('#ac-name','BDO savings'); await page.selectOption('#ac-kind','bank'); await page.fill('#ac-prov','BDO'); await page.fill('#ac-ref','001122334455'); await foot('Add account'); await toast();
  const accs=await page.evaluate(()=>S.accounts.map(a=>a.name+':'+a.ref));
  ok(accs.length===3&&accs.includes('GCash:1234')&&accs.includes('BDO savings:4455'),'accounts added, last 4 digits only: '+accs);
  // transfer with a photo
  await page.getByRole('button',{name:'Move money'}).click();
  const bdo=await page.evaluate(()=>S.accounts.find(a=>a.name==='BDO savings').id), gc=await page.evaluate(()=>S.accounts.find(a=>a.name==='GCash').id);
  await page.selectOption('#tf-to',bdo); await page.fill('#tf-amount','5000'); await page.fill('#tf-note','Deposited collections'); await page.fill('#tf-ref','DS-0091');
  await page.setInputFiles('#tf-proof',photo); await foot('Record transfer'); log.transfer=await toast();
  const tr=await page.evaluate(()=>{ const t=S.txns.find(x=>x.type==='transfer'); return t&&{amount:t.amount,ref:t.ref,proof:(t.proof||[]).length,bal:acctBalances(S)}; });
  ok(tr&&tr.amount===500000&&tr.ref==='DS-0091'&&tr.proof===1,'transfer saved with ref and photo '+JSON.stringify(tr));
  await page.waitForTimeout(400);
  const thumb=await page.evaluate(()=>{ const i=document.querySelector('#page .proofs img'); return i&&i.src.slice(0,15); });
  ok(thumb==='data:image/jpeg','proof thumbnail shows on the Money page: '+thumb);
  await page.screenshot({path:'ev-money.png',fullPage:true});
  // overdraw blocked
  await page.getByRole('button',{name:'Move money'}).click(); await page.selectOption('#tf-from',gc); await page.selectOption('#tf-to','cash'); await page.fill('#tf-amount','10'); await foot('Record transfer');
  log.overdraw=await toast(); ok(/below ₱0/.test(log.overdraw),'overdraw blocked: '+log.overdraw); await page.evaluate(()=>closeModal());
  // contribution into GCash, receipt
  const mid=await page.evaluate(()=>S.members.find(m=>m.active).id);
  await page.evaluate(id=>UI.contributeModal(id),mid); await page.selectOption('#cm-acct',gc); await page.fill('#cm-amount','750.50'); await page.fill('#cm-ref','GC 8812 3456'); await foot('Record');
  log.contrib=await page.$$eval('.toast',n=>n.map(x=>x.textContent).join('|')); ok(/OR \d{5}/.test(log.contrib),'contribution toast shows receipt number: '+log.contrib);
  await page.locator('.toast-act',{hasText:'Receipt'}).click(); await page.waitForTimeout(200);
  const rc=await page.evaluate(()=>document.querySelector('.receipt')?.innerText||'');
  ok(/Official receipt/.test(rc)&&/Seven hundred fifty pesos and 50\/100 only/.test(rc)&&/GCash/.test(rc)&&/GC 8812 3456/.test(rc),'receipt content: '+rc.replace(/\n/g,' / '));
  await page.screenshot({path:'ev-receipt.png'}); await page.evaluate(()=>closeModal()); await toast();
  // count with a difference, then explain, then fix with a charge, then count again
  await page.evaluate(()=>UI.go('money')); await page.getByRole('button',{name:'Count money now'}).click(); await page.waitForTimeout(200);
  const books=await page.evaluate(()=>acctBalances(S));
  for(const [id,v] of Object.entries(books)) await page.fill('#ck-a-'+id,String((v-(id===gc?1500:0))/100));
  await page.setInputFiles('#ck-p-'+bdo,photo);
  const diffTxt=await page.evaluate(id=>document.getElementById('ck-d-'+id).innerText,gc); ok(/−₱15/.test(diffTxt),'live difference shown: '+diffTxt);
  await page.screenshot({path:'ev-count.png'});
  await foot('Save count'); log.countNoNote=await toast(); ok(/do not match/.test(log.countNoNote),'mismatch needs a note: '+log.countNoNote);
  await page.fill('#ck-note','GCash cash-in fee ₱15 not recorded yet'); await foot('Save count'); log.count1=await toast();
  const k1=await page.evaluate(()=>{ const k=lastCheck(S); return {matched:k.matched,diff:k.diff,photos:k.items.reduce((a,i)=>a+i.photos.length,0)}; });
  ok(!k1.matched&&k1.diff===-1500&&k1.photos===1,'count with difference saved '+JSON.stringify(k1));
  await page.evaluate(()=>UI.go('dashboard')); await page.waitForTimeout(200);
  ok(await page.locator('.alert-item',{hasText:'last count found a difference'}).count()===1,'dashboard warns about the difference');
  await page.evaluate(()=>UI.go('money')); await page.getByRole('button',{name:'Bank / e-wallet charge'}).click();
  await page.fill('#ch-amount','15'); await page.fill('#ch-note','GCash cash-in fee'); await page.selectOption('#ch-acct',gc); await foot('Record'); log.charge=await toast();
  await page.getByRole('button',{name:'Count money now'}).click(); const books2=await page.evaluate(()=>acctBalances(S));
  for(const [id,v] of Object.entries(books2)) await page.fill('#ck-a-'+id,String(v/100));
  await foot('Save count'); log.count2=await toast(); ok(/every account matches/.test(log.count2),'second count matches: '+log.count2);
  await page.evaluate(()=>UI.go('dashboard')); await page.waitForTimeout(200);
  ok(await page.locator('.alert-item',{hasText:'last count found a difference'}).count()===0,'difference alert cleared after a matching count');
  // monthly review of a past month with entries
  const pm=await page.evaluate(()=>reviewMonths(S).find(mk=>S.txns.some(t=>monthKey(t.date)===mk)));
  ok(!!pm,'a month is available for review');
  if(pm){ await page.evaluate(mk=>UI.signoffModal(mk),pm); await page.waitForTimeout(200);
    await foot('Sign off'); log.soEmpty=await toast();
    await page.check('#so-1'); await page.check('#so-2'); await page.check('#so-3'); await page.fill('#so-by','Maria Auditor'); await page.selectOption('#so-role','Auditor'); await foot('Sign off'); log.so=await toast();
    const so=await page.evaluate(()=>S.signoffs[0]); ok(so&&so.by==='Maria Auditor'&&/^[0-9a-f]{64}$/.test(so.seal),'sign-off stored with fingerprint'); }
  // pages: English group page shows where the money is; no member names; Tagalog member page
  const g=await page.evaluate(()=>groupPageHTML());
  ok(/Where the money is/.test(g)&&/BDO savings/.test(g)&&/GCash/.test(g),'group page shows accounts');
  ok(!/··1234|··4455|1234<|4455</.test(g),'group page never shows account digits');
  ok(!names.some(n=>g.includes(n)),'group page has no member names');
  const gtl=await page.evaluate(()=>groupPageHTML('tl')), mtl=await page.evaluate(id=>memberPageHTML(id,'tl'),mid), gce=await page.evaluate(()=>groupPageHTML('ceb'));
  ok(/Nasaan ang pera/.test(gtl)&&/lang="tl"/.test(gtl),'Tagalog group page'); ok(/Ang iyong ipon/.test(mtl),'Tagalog member page'); ok(/Asa ang kwarta/.test(gce),'Cebuano group page');
  // reminders
  await page.evaluate(()=>UI.go('contributions')); await page.getByRole('button',{name:'Send reminders'}).click(); await page.waitForTimeout(200);
  log.rem=await page.evaluate(()=>({n:document.querySelectorAll('.rem-item').length,sms:[...document.querySelectorAll('.rem-item a[href^="sms:"]')].length,first:document.querySelector('.rem-msg')?.textContent}));
  await page.screenshot({path:'ev-reminders.png'}); await page.evaluate(()=>closeModal());
  // proof report: photos embedded, no member names
  const pr=await page.evaluate(()=>proofReportHTML()); fs.writeFileSync('proof-report.html',pr);
  ok(/<img src="data:image\/jpeg/.test(pr),'proof report embeds photos'); ok(!names.some(n=>pr.includes(n)),'proof report has no member names');
  // backup has photos + fingerprint; tampering is detected on restore
  await page.evaluate(()=>UI.go('settings')); await page.waitForTimeout(200);
  const [dl]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download backup'}).click()]);
  const raw=fs.readFileSync(await dl.path(),'utf8'), bk=JSON.parse(raw);
  ok(bk._seal&&/^[0-9a-f]{64}$/.test(bk._seal.hash),'backup has a fingerprint'); ok(Object.keys(bk._files||{}).length===2,'backup carries the 2 proof photos: '+Object.keys(bk._files||{}).length);
  fs.writeFileSync('bk-good.json',raw); const bad=JSON.parse(raw); bad.txns.find(t=>t.type==='contribution').amount+=100000; fs.writeFileSync('bk-bad.json',JSON.stringify(bad));
  const restoreText=async f=>{ await page.setInputFiles('input[type=file][accept*=json]',f); await page.waitForTimeout(600); const t=await page.evaluate(()=>document.querySelector('.modal-body')?.innerText||''); return t; };
  log.restoreBad=await restoreText('bk-bad.json'); ok(/changed after it was made/.test(log.restoreBad),'tampered backup detected');
  await page.evaluate(()=>closeModal());
  log.restoreGood=await restoreText('bk-good.json'); ok(/matches/.test(log.restoreGood),'untouched backup verified');
  // wipe photos, then restore: photos come back from the backup
  await page.evaluate(async()=>{ for(const r of await fileAll()) await fileDel(r.k); });
  await foot('Replace & restore'); await page.waitForTimeout(800);
  const nfiles=await page.evaluate(async()=>(await fileAll()).length); ok(nfiles===2,'photos restored from backup: '+nfiles);
  // PIN: photos get encrypted, and still open after lock/unlock
  await page.evaluate(()=>UI.go('settings')); await page.getByText('Set admin PIN').click(); await page.fill('#pn-1','4321'); await page.fill('#pn-2','4321'); await foot('Save PIN'); await page.waitForTimeout(2500);
  const enc=await page.evaluate(async()=>(await fileAll()).map(r=>String(r.v).slice(0,11)));
  ok(enc.length===2&&enc.every(v=>v==='pondo_enc2:'),'photos encrypted with the PIN: '+enc);
  await page.evaluate(()=>UI.lock()); await page.waitForTimeout(300); await page.fill('#lock-pin','4321'); await page.click('#lock-btn'); await page.waitForTimeout(2500);
  const fid=await page.evaluate(()=>S.txns.find(t=>t.type==='transfer').proof[0]); const opened=await page.evaluate(async id=>(await fileData(id)||'').slice(0,15),fid);
  ok(opened==='data:image/jpeg','photo opens after unlock: '+opened);
  // removing the PIN decrypts them again
  await page.evaluate(()=>UI.go('settings')); await page.waitForTimeout(200); await page.evaluate(()=>UI.removePin()); await page.fill('#pn-old','4321'); await foot('Remove'); await page.waitForTimeout(2500);
  const plain=await page.evaluate(async()=>(await fileAll()).map(r=>String(r.v).slice(0,11)));
  ok(plain.every(v=>v.startsWith('data:image')),'photos decrypted when the PIN is removed: '+plain);
  // screenshots: money page dark + phone
  await page.evaluate(()=>{ setTheme('dark'); UI.go('money'); }); await page.waitForTimeout(500); await page.screenshot({path:'ev-money-dark.png'});
  await page.evaluate(()=>setTheme('auto')); await page.setViewportSize({width:390,height:844}); await page.evaluate(()=>UI.go('money')); await page.waitForTimeout(500);
  await page.screenshot({path:'ev-money-phone.png',fullPage:true});
  fs.writeFileSync('group-tl.html',gtl); fs.writeFileSync('member-tl.html',mtl);
  return {fails,errs,log};
}
