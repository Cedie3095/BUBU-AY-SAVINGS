export default async function run(page){
  await page.evaluate(()=>sessionStorage.setItem('pondo_test','1')); await page.reload(); await page.waitForTimeout(300); // skip first-run setup
  const out=[]; const errs=[];
  page.on('pageerror',e=>errs.push('pageerror: '+e.message));
  page.on('console',m=>{ if(m.type()==='error') errs.push('console: '+m.text()); });
  const T=async()=>{ await page.waitForTimeout(150); const t=await page.evaluate(()=>[...document.querySelectorAll('.toast')].map(x=>x.className.replace('toast ','')+': '+x.textContent)); await page.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); return t; };
  const foot=l=>page.locator('.modal-foot button',{hasText:l}).first().click();
  const info=()=>page.evaluate(()=>({members:S?S.members.length:null,locked:!document.querySelector('#lock').classList.contains('hidden'),stored:(localStorage.getItem('pondo_v3')||'').slice(0,12),plainLeak:(localStorage.getItem('pondo_v3')||'').includes('Maria'),err:document.querySelector('#lock-err').textContent,title:document.querySelector('#page-title').textContent,welcome:!!document.body.innerText.match(/Welcome to Pondo/)}));
  const unlock=async pin=>{ await page.fill('#lock-pin',pin); await page.click('#lock-btn'); await page.waitForTimeout(1500); };
  const reset=async()=>{ await page.evaluate(()=>{ localStorage.clear(); indexedDB.deleteDatabase('pondo_v3'); }); await page.reload(); await page.waitForTimeout(300); };
  await reset();

  // A: no PIN, data survives reload (the reported bug)
  await page.evaluate(()=>UI.loadDemo()); await page.waitForTimeout(200);
  await page.reload(); await page.waitForTimeout(300); out.push(['A reload keeps data',await info()]);

  // B: data saved by the original build (plain JSON) loads
  await page.evaluate(()=>{ const d=buildDemo(); d.members[0].name='Legacy Plain'; localStorage.setItem('pondo_v3',JSON.stringify(d)); });
  await page.reload(); await page.waitForTimeout(300); out.push(['B old plain data', await page.evaluate(()=>S.members[0].name)]);

  // C: set PIN -> encrypted at rest -> lock on reload
  await page.evaluate(()=>{ const d=buildDemo(); localStorage.setItem('pondo_v3',JSON.stringify(d)); }); await page.reload(); await page.waitForTimeout(300);
  await page.evaluate(()=>UI.go('settings')); await page.getByText('Set admin PIN').click();
  await page.fill('#pn-1','482913000111'); await page.fill('#pn-2','482913000111'); await foot('Save PIN'); await page.waitForTimeout(1500); out.push(['C set pin',await T(),await info()]);
  await page.reload(); await page.waitForTimeout(300); out.push(['C after reload',await info()]);
  await unlock('111111'); out.push(['C wrong',await info()]);
  await unlock('482913000111'); out.push(['C right',await info()]);

  // E: lock now clears memory
  await page.evaluate(()=>UI.lock()); await page.waitForTimeout(300);
  out.push(['E lock now', await page.evaluate(()=>({S:S===null,pageEmpty:document.querySelector('#page').innerHTML==='',locked:!document.querySelector('#lock').classList.contains('hidden')}))]);
  await unlock('482913000111'); out.push(['E unlock',await info()]);

  // record something, reload, verify encrypted persisted
  await page.evaluate(()=>UI.contributeModal(S.members[0].id)); await page.fill('#cm-amount','777'); await foot('Record'); await page.waitForTimeout(800);
  const tx1=await page.evaluate(()=>S.txns.length);
  await page.reload(); await unlock('482913000111'); out.push(['saved while encrypted', tx1, await page.evaluate(()=>S.txns.length)]);

  // F: change pin, then remove
  await page.evaluate(()=>UI.go('settings')); await page.getByText('Change PIN').click();
  await page.fill('#pn-old','000000'); await page.fill('#pn-1','5555'); await page.fill('#pn-2','5555'); await foot('Save PIN'); await page.waitForTimeout(1500); out.push(['F change wrong old',await T()]);
  await page.fill('#pn-old','482913000111'); await foot('Save PIN'); await page.waitForTimeout(2500); out.push(['F changed',await T()]);
  await page.reload(); await unlock('482913000111'); out.push(['F old pin rejected',(await info()).err]);
  await unlock('5555'); out.push(['F new pin ok',(await info()).locked]);
  await page.evaluate(()=>UI.go('settings')); await page.getByText('Remove PIN').click(); await page.fill('#pn-old','5555'); await foot('Remove'); await page.waitForTimeout(1500);
  await page.reload(); await page.waitForTimeout(300); out.push(['F removed -> plain',await info()]);

  // D: lockout persists across reload
  await page.evaluate(()=>UI.go('settings')); await page.getByText('Set admin PIN').click(); await page.fill('#pn-1','2468'); await page.fill('#pn-2','2468'); await foot('Save PIN'); await page.waitForTimeout(1500);
  await page.reload(); for(let i=0;i<5;i++) await unlock('9999');
  await page.reload(); await page.waitForTimeout(300); out.push(['D lockout after reload',(await info()).err]);
  await unlock('2468'); out.push(['D correct pin refused during lockout',(await info()).locked]);
  await page.evaluate(()=>localStorage.removeItem('pondo_lockout'));

  // G: original build with pinHash (plain data)
  await page.evaluate(async()=>{ const d=buildDemo(); d.members[0].name='Legacy Hash'; d.pinHash=await hashPin('1234'); localStorage.setItem('pondo_v3',JSON.stringify(d)); });
  await page.reload(); await page.waitForTimeout(300); out.push(['G locked',(await info()).locked]);
  await unlock('1234'); await page.waitForTimeout(800); out.push(['G upgraded',await page.evaluate(()=>S.members[0].name),await info()]);

  // H: the broken 'pondo_enc:' build
  await page.evaluate(async()=>{
    const d=buildDemo(); d.members[0].name='Legacy Enc1'; const h=await hashPin('1234'); d.pinHash=h;
    const pw='pondo_'+h.slice(0,16), salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
    const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:200000},km,{name:'AES-GCM',length:256},true,['encrypt','decrypt']);
    const enc=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(d))));
    const all=new Uint8Array(28+enc.length); all.set(salt,0); all.set(iv,16); all.set(enc,28);
    localStorage.setItem('pondo_v3','pondo_enc:'+btoa(String.fromCharCode(...all))); localStorage.setItem('pondo_pin',h);
  });
  await page.reload(); await page.waitForTimeout(300); await unlock('1234'); await page.waitForTimeout(800);
  out.push(['H enc1 recovered',await page.evaluate(()=>S&&S.members[0].name),await info(),await page.evaluate(()=>localStorage.getItem('pondo_pin'))]);

  // K: restore auto-backup (IndexedDB)
  await page.evaluate(()=>UI.go('settings')); await page.getByText('Restore auto-backup').click(); await page.waitForTimeout(600);
  out.push(['K idb modal', await page.evaluate(()=>document.querySelector('.modal h3')?.textContent)]); await foot('Cancel');

  // J: forgot pin
  await page.reload(); await page.waitForTimeout(300); await page.getByText('Forgot PIN?').click(); await page.fill('#fp-confirm','ERASE'); await foot('Erase & start over'); await page.waitForTimeout(400);
  out.push(['J forgot',await T(),await info()]);

  // I: secure wipe
  await page.evaluate(()=>UI.loadDemo()); await page.waitForTimeout(200); await page.evaluate(()=>UI.go('settings'));
  await page.getByText('Secure wipe').click(); await page.fill('#sw-confirm','WIPE'); await foot('WIPE EVERYTHING'); await page.waitForTimeout(300);
  await page.reload(); await page.waitForTimeout(300); out.push(['I wiped',await info()]);
  return {out,errs};
}
