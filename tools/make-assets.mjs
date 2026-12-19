// Builds the logo icons, social preview and landing-page screenshots from the app itself.
// Run from the project folder:
//   node <browser-automation>/browser.mjs "file:///<full path>/index.html" --script tools/make-assets.mjs
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const OUT = path.join(process.cwd(), 'assets');
const APP = pathToFileURL(path.join(process.cwd(), 'index.html')).href;
const FONTS = '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Source+Serif+4:opsz,wght@8..60,600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">';

export default async function run(page) {
  fs.mkdirSync(OUT, { recursive: true });
  const made = [];
  const shot = async (name, opts = {}) => { await page.screenshot({ path: path.join(OUT, name), ...opts }); made.push(name); };

  await page.goto(APP); await page.waitForTimeout(800);
  const { logo, art } = await page.evaluate(() => ({ logo: LOGO_SVG, art: lockArt() }));
  const bare = logo.replace(/<rect[^>]*\/>/, '');          // the mark without its tile
  fs.writeFileSync(path.join(OUT, 'logo.svg'), logo.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); made.push('logo.svg');

  // App icons: tile with rounded corners (any) and full-bleed with safe padding (maskable, Apple)
  const icon = async (name, size, { bleed = false, pad = 0 } = {}) => {
    await page.setViewportSize({ width: size, height: size });
    const inner = bleed ? `<div style="width:100%;height:100%;background:#111214;display:grid;place-items:center"><svg viewBox="0 0 64 64" style="width:${100 - pad * 2}%;height:${100 - pad * 2}%">${bare.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></div>` : logo;
    await page.setContent(`<html><body style="margin:0;background:transparent">${inner.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await shot(name, { omitBackground: true });
  };
  await icon('icon-192.png', 192);
  await icon('icon-512.png', 512);
  await icon('icon-maskable-512.png', 512, { bleed: true, pad: 12 });
  await icon('apple-touch-icon.png', 180, { bleed: true, pad: 6 });
  await icon('favicon-32.png', 32);

  // Social preview (1200x630)
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(`<html><head>${FONTS}</head><body style="margin:0;width:1200px;height:630px;background:#111214;color:#fff;font-family:Inter,sans-serif;display:grid;grid-template-columns:1fr 1fr;align-items:center;overflow:hidden;position:relative">
    <div style="position:absolute;inset:0;background:radial-gradient(40% 50% at 78% 40%,rgba(143,138,252,.25),transparent 70%)"></div>
    <div style="padding:0 0 0 72px;position:relative">
      <div style="display:flex;align-items:center;gap:14px;font-family:'Source Serif 4',serif;font-size:34px;font-weight:600">${logo.replace('<svg ', '<svg width="60" height="60" ')}Pondo</div>
      <div style="font-family:'Source Serif 4',serif;font-weight:600;font-size:58px;line-height:1.08;margin:34px 0 20px;letter-spacing:-.01em">Every peso,<br>accounted for.</div>
      <div style="font-size:23px;color:rgba(255,255,255,.7);line-height:1.45">Savings, loans and proof of funds for community savings groups. Free and works offline.</div>
    </div>
    <div style="padding-right:56px;position:relative">${art}</div></body></html>`);
  await page.waitForTimeout(2500);
  await shot('og.png');

  // Screenshots of the real app with demo data
  await page.goto(APP); await page.waitForTimeout(600);
  await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('pondo_v3'); sessionStorage.setItem('pondo_test', '1'); });
  await page.reload(); await page.waitForTimeout(800);
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; UI.loadDemo(); });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.evaluate(() => UI.go('dashboard')); await page.waitForTimeout(2200);
  await shot('screen-dashboard.jpg', { type: 'jpeg', quality: 82 });
  await page.evaluate(() => UI.go('money')); await page.waitForTimeout(1800);
  await shot('screen-money.jpg', { type: 'jpeg', quality: 82 });
  await page.evaluate(() => UI.go('reports')); await page.waitForTimeout(2200);
  await shot('screen-reports.jpg', { type: 'jpeg', quality: 82 });
  const member = await page.evaluate(() => memberPageHTML(S.members[0].id, 'en'));
  await page.evaluate(() => { localStorage.clear(); indexedDB.deleteDatabase('pondo_v3'); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.setContent(member); await page.waitForTimeout(2200);
  await shot('screen-member-phone.jpg', { type: 'jpeg', quality: 85 });
  return { made };
}
