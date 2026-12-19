// First-run setup (PIN required before real records), demo mode, lock screen keypad,
// logo, and the landing-page link. Runs WITHOUT the test switch, like a real visitor.
import { pathToFileURL } from 'url';
import path from 'path';
import fs from 'fs';
export default async (page) => {
  const fails = [], log = {};
  const ok = (c, m) => { if (!c) fails.push(m); };
  const stored = () => page.evaluate(() => (localStorage.getItem('pondo_v3') || '').slice(0, 11));
  const fresh = async () => { await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); indexedDB.deleteDatabase('pondo_v3'); }); await page.reload(); await page.waitForTimeout(700); };
  const visible = sel => page.evaluate(s => !document.querySelector(s).classList.contains('hidden'), sel);
  const pins = async (a, b) => { await page.fill('#su-1', a); await page.fill('#su-2', b); await page.click('#su-create'); await page.waitForTimeout(400); return page.innerText('#su-err'); };

  // 1. A new device opens to setup, with nothing behind it
  await fresh();
  ok(await visible('#setup'), 'new device shows the setup screen');
  ok(await page.evaluate(() => S === null && document.querySelector('#page').innerHTML === ''), 'no app content behind setup');
  ok(await page.locator('#setup-ill svg').count() === 1, 'setup illustration drawn');
  ok(/at least 6/.test(await pins('1234', '1234')), 'short PIN refused');
  ok(/easy to guess/.test(await pins('123456', '123456')), 'sequential PIN refused');
  ok(/easy to guess/.test(await pins('777777', '777777')), 'repeated PIN refused');
  ok(/do not match/.test(await pins('583920', '583921')), 'mismatched PINs refused');
  await page.fill('#su-1', '58392017'); log.meter = await page.innerText('#su-meter');
  ok(/Strong/.test(log.meter), 'strength meter: ' + log.meter);

  // 2. Demo: usable without a PIN, clearly marked, survives reload, "Start for real" returns to setup
  await page.getByRole('button', { name: 'Try the demo' }).click(); await page.waitForTimeout(800);
  ok(!(await visible('#setup')), 'demo opens the app');
  ok(await page.locator('.demo-bar').count() === 1, 'demo banner shown');
  await page.reload(); await page.waitForTimeout(700);
  ok(!(await visible('#setup')) && await page.locator('.demo-bar').count() === 1, 'demo reopens without setup');
  await page.getByRole('button', { name: 'Start for real' }).click(); await page.locator('.modal-foot button', { hasText: 'Delete demo and set up' }).click(); await page.waitForTimeout(500);
  ok(await visible('#setup') && await stored() === '', 'start for real erases demo and shows setup');

  // 3. Create a PIN: records encrypted, reload locks, keypad unlocks
  await pins('58392017', '58392017'); await page.waitForTimeout(1200);
  ok(!(await visible('#setup')), 'PIN created, app opens');
  ok(await stored() === 'pondo_enc2:', 'records encrypted after setup: ' + await stored());
  ok(/Welcome to Pondo/.test(await page.innerText('#page')), 'empty book ready');
  await page.reload(); await page.waitForTimeout(600);
  ok(await visible('#lock') && !(await visible('#setup')), 'reload shows the lock screen');
  for (const k of ['1', '2', '9', 'del', '3']) await page.click(`#keypad .key[data-k="${k}"]`);
  ok(await page.inputValue('#lock-pin') === '123', 'keypad types and deletes digits');
  await page.click('#lock-btn'); await page.waitForTimeout(1500);
  ok(/Wrong PIN/.test(await page.innerText('#lock-err')), 'wrong PIN message');
  ok(await page.evaluate(() => document.querySelector('#lock-box').classList.contains('shake')), 'lock box shakes on a wrong PIN');
  for (const k of '58392017') await page.click(`#keypad .key[data-k="${k}"]`);
  await page.click('#lock-btn'); await page.waitForTimeout(2000);
  ok(!(await visible('#lock')), 'unlocks with the keypad');

  // 4. Unprotected real records found on the device: must get a PIN first, records kept
  await fresh();
  await page.evaluate(() => { const d = buildDemo({ money: false }); delete d.demo; localStorage.setItem('pondo_v3', JSON.stringify(d)); });
  await page.reload(); await page.waitForTimeout(700);
  ok(await visible('#setup') && /need a PIN/.test(await page.innerText('#su-title')), 'unprotected records ask for a PIN');
  ok(await page.locator('#su-alt').isHidden(), 'no demo / restore shortcut when protecting');
  ok(await page.evaluate(() => document.querySelector('#page').innerHTML === ''), 'records hidden until protected');
  await pins('40719358', '40719358'); await page.waitForTimeout(1200);
  ok(await stored() === 'pondo_enc2:' && await page.evaluate(() => S.members.length === 7), 'records kept and encrypted');

  // 5. Restore a backup straight from setup: PIN first, then the file
  await fresh();
  const backup = await page.evaluate(() => { const d = buildDemo({ money: false }); delete d.demo; return JSON.stringify(d); });
  const file = path.join(process.cwd(), 'brand-backup.json'); fs.writeFileSync(file, backup);
  await page.fill('#su-1', '61830274'); await page.fill('#su-2', '61830274');
  await page.setInputFiles('#su-file', file); await page.waitForTimeout(1500);
  await page.locator('.modal-foot button', { hasText: 'Replace & restore' }).click(); await page.waitForTimeout(1500);
  ok(await stored() === 'pondo_enc2:' && await page.evaluate(() => S.members.length === 7 && !S.demo), 'backup restored into an encrypted book');

  // 6. Restoring real records while in the demo (no PIN) asks for a PIN first
  await fresh(); await page.getByRole('button', { name: 'Try the demo' }).click(); await page.waitForTimeout(600);
  await page.evaluate(() => UI.go('settings')); await page.waitForTimeout(300);
  await page.setInputFiles('input[type=file][onchange*="importData"]', file); await page.waitForTimeout(1500);
  await page.locator('.modal-foot button', { hasText: 'Replace & restore' }).click(); await page.waitForTimeout(600);
  ok(await page.locator('#pn-1').count() === 1, 'restore from demo asks for a PIN');
  await page.fill('#pn-1', '61830274'); await page.fill('#pn-2', '61830274');
  await page.locator('.modal-foot button', { hasText: 'Save PIN' }).click(); await page.waitForTimeout(2500);
  ok(await stored() === 'pondo_enc2:' && await page.evaluate(() => S.members.length === 7 && !S.demo), 'restore finished after the PIN, encrypted');

  // 7. Logo, favicon, group page, landing link
  ok(await page.locator('.sidebar .brand-mark svg').count() === 1, 'sidebar shows the logo');
  ok((await page.getAttribute('link[rel=icon]', 'href')).startsWith('data:image/svg+xml'), 'favicon is the logo');
  ok(await page.locator('link[rel=manifest]').count() === 0, 'no manifest link on file://');
  const pg = await page.evaluate(() => groupPageHTML());
  ok(pg.includes('<span class="mark"><svg') && pg.includes('rel="icon"'), 'group page carries the logo and favicon');
  await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); indexedDB.deleteDatabase('pondo_v3'); });
  await page.goto(pathToFileURL(path.join(process.cwd(), '..', '..', 'landing.html')).href); await page.waitForTimeout(600);
  ok(await page.getAttribute('[data-app]', 'href') === 'index.html', 'landing page opens the local app');
  return { fails, log };
};
