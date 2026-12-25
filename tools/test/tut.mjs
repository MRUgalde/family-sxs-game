import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
import fs from 'fs'; import path from 'path';
const [,, out, list] = process.argv;
const root = process.env.ROOT || '/home/claude/family-sxs-game', threeDir = '/home/user/work/node_modules/three';
const browser = await pw.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], headless: true });
const page = await (await browser.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true })).newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERR ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) logs.push(m.text()); });
await page.route('**/*', async r => { const u = new URL(r.request().url());
  if (u.hostname === 'game.local') { const f = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)); if (!fs.existsSync(f)) return r.fulfill({ status: 404 }); const ct = f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html'; return r.fulfill({ body: fs.readFileSync(f), contentType: ct }); }
  if (u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('three@0.160.0')) { const rel = u.pathname.split('three@0.160.0/')[1]; return r.fulfill({ body: fs.readFileSync(path.join(threeDir, rel)), contentType: 'text/javascript' }); }
  return r.abort(); });
const W = +(process.argv[4] || 402), H = +(process.argv[5] || 874); await page.setViewportSize({ width: W, height: H });
await page.goto('http://game.local/?test&tut');
await page.waitForSelector('#family.show, #home.show, #tutIntro.show', { timeout: 60000 });
if (await page.$('#family.show')) { const i2 = await page.$$('#famList input[data-slot]'); for (let i = 0; i < 4; i++) await i2[i].fill(['Michael','Irene','Payton','Landon'][i]); await page.click('#famSave'); }
await page.waitForSelector('#tutIntro.show', { timeout: 20000 }); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/t0-intro.png` });
await page.click('#tiGo'); await page.waitForSelector('#coach:not([hidden])', { timeout: 60000 }); await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/t1-gas.png` });
const st = () => page.evaluate(() => { const g = window.__game; return { i: g.run?.tut?.i, coach: document.getElementById('coT').textContent, hi: [...document.querySelectorAll('.tut-hi')].map(e => e.id) }; });
const sim = (f) => page.evaluate(f);
await sim(() => { const g = window.__game; g.sim(4); g.input.g = 1; g.sim(3); }); console.log('after gas', JSON.stringify(await st())); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/t2-steer.png` });
await sim(() => { const g = window.__game; g.input.ax = -.6; g.sim(.4); g.input.ax = .6; g.sim(.4); g.input.ax = null; g.sim(.2); }); console.log('after steer', JSON.stringify(await st())); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/t3-brake.png` });
await sim(() => { const g = window.__game; g.input.g = 0; g.input.b = 1; g.sim(1); g.input.b = 0; }); console.log('after brake', JSON.stringify(await st()));
await page.dispatchEvent('#cHorn', 'pointerdown'); await sim(() => window.__game.sim(.3)); console.log('after horn', JSON.stringify(await st())); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/t4-barrett.png` });
await sim(() => { const g = window.__game; g.input.g = 1; g.sim(7.2); }); console.log('after barrett', JSON.stringify(await st())); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/t5-cans.png` });
await page.click('#coNext'); console.log('after next', JSON.stringify(await st())); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/t6-ghost.png` });
await sim(() => { const g = window.__game; g.sim(7.2); }); console.log('ghost done', JSON.stringify(await st())); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/t7-y.png` });
await sim(() => { const g = window.__game; g.sim(6.2); g.input.g = 0; }); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/t8-done.png` });
await page.waitForSelector('#licScreen.show', { timeout: 15000 }); await page.waitForTimeout(1200); await page.screenshot({ path: `${out}/t9-license.png` });
await page.click('#lsCard'); await page.waitForTimeout(1000); await page.screenshot({ path: `${out}/t10-back.png` });
await page.click('#lsBack'); await page.waitForSelector('#home.show'); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/t11-home.png` });
await page.click('#tabbar [data-tab="family"]'); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/t12-family.png` });
console.log('lic', await page.evaluate(() => JSON.stringify(window.__game.app.licenses)));
console.log(logs.slice(0, 8).join('\n')); await browser.close();
