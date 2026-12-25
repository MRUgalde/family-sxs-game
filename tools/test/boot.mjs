import chromium from '@sparticuz/chromium';
import { chromium as pw } from 'playwright-core';
import fs from 'fs'; import path from 'path';
const VW = +(process.env.VW || 402), VH = +(process.env.VH || 874);
const root = process.env.ROOT || '/tmp/base', threeDir = '/home/user/work/node_modules/three';
const browser = await pw.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], headless: true });
const page = await (await browser.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: true })).newPage();
const logs = []; page.on('pageerror', e => logs.push('PAGEERR ' + e.message + ' ' + (e.stack || '').slice(0, 400))); page.on('console', m => { if ((m.type() === 'error' || /world /.test(m.text())) && !/ERR_FAILED|Failed to load/.test(m.text())) logs.push(m.text()); });
await page.route('**/*', async r => { const u = new URL(r.request().url());
  if (u.hostname === 'game.local') { const f = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)); if (!fs.existsSync(f)) return r.fulfill({ status: 404 }); const ct = f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : f.endsWith('.glb') ? 'model/gltf-binary' : f.endsWith('.png') ? 'image/png' : f.endsWith('.jpg') ? 'image/jpeg' : f.endsWith('.mp3') ? 'audio/mpeg' : 'text/html'; return r.fulfill({ body: fs.readFileSync(f), contentType: ct }); }
  if (u.hostname === 'cdn.jsdelivr.net' && u.pathname.includes('three@0.160.0')) { const rel = u.pathname.split('three@0.160.0/')[1]; return r.fulfill({ body: fs.readFileSync(path.join(threeDir, rel)), contentType: 'text/javascript' }); }
  return r.abort(); });
const ev = (f, a) => page.evaluate(f, a);
page.setDefaultTimeout(300000);
await page.goto('http://game.local/?test&holiday=' + (process.env.HOL || 'none') + '&season=' + (process.env.SEASON || 'summer') + (process.env.Q || '')); await page.waitForSelector('#family.show, #home.show', { timeout: 60000 });
if (await page.$('#family.show')) { const i2 = await page.$$('#famList input[data-slot]'); for (let i = 0; i < 4; i++) await i2[i].fill(['Michael', 'Irene', 'Payton', 'Landon'][i]); await page.click('#famSave'); }
await page.waitForSelector('#home.show');
export { page, ev, browser, logs };
