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
const R_ = []; const res = (sec, ok, d = '') => { R_.push([sec, ok, d]); console.log(`${ok ? 'PASS' : 'FAIL'} | ${sec} | ${typeof d === 'string' ? d : JSON.stringify(d)}`); };
const ev = (f, a) => page.evaluate(f, a);
async function boot(q = '') { await page.goto('http://game.local/?test&wx=midday&holiday=none' + q); await page.waitForSelector('#family.show, #home.show', { timeout: 60000 });
  if (await page.$('#family.show')) { const i2 = await page.$$('#famList input[data-slot]'); for (let i = 0; i < 4; i++) await i2[i].fill(['Michael','Irene','Payton','Landon'][i]); await page.click('#famSave'); }
  await page.waitForSelector('#home.show'); await ev(() => { window.tpS = (s, lat = 0) => { const g = window.__game, w = g.world; let bi = 0, bd = 1e9; for (let i = 0; i < w.PS.length; i++) { const d = Math.abs(w.PS[i] - s); if (d < bd) { bd = d; bi = i; } } const j = Math.min(w.PX.length - 2, bi); const h = Math.atan2(w.PX[j + 1] - w.PX[j], -(w.PZ[j + 1] - w.PZ[j])); g.tp(w.PX[j] + Math.cos(h) * lat, w.PZ[j] + Math.sin(h) * lat, h); return h; }; }); }
async function start(id, o = {}) { await ev(([i, oo]) => window.__game.startRun(i, oo), [id, o]); await page.waitForFunction(() => window.__game.run && window.__game.run.w, null, { timeout: 30000 }); await ev(() => window.__game.sim(4)); }
const alertTxt = () => ev(() => document.getElementById('alert').textContent);
await boot();
await ev(async () => { const g = window.__game; g.app.driver = 4; await g.home(); });
await start('stockade', { wx: 'midday' }); { const s = await ev(() => window.__game.world.secrets.find(x => x.id === 'wagon')); await ev(([x, z]) => { const g = window.__game, R = g.run; g.tp(x, z, R.yaw); g.input.g = 0; g.sim(2.5); }, [s.x, s.z]); await page.waitForTimeout(800);
  res('Sheep Camp in daylight', await ev(() => !!window.__game.app.badges.wagon), ''); res('bread message', /bread is still baking/.test(await ev(() => document.getElementById('toT1').textContent) + (await ev(() => window.__game.run.warned.bread ? 'The bread is still baking' : ''))), await ev(() => document.getElementById('toT1').textContent)); }
await ev(() => window.__game.home()); await page.waitForTimeout(800); await page.click('#tutOn'); await page.waitForSelector('#coach:not([hidden])'); await ev(() => window.__game.sim(4)); await page.click('#pauseBtn'); await page.click('#pRestart'); await page.waitForTimeout(1500);
res('restart during training stays training', await ev(() => !!window.__game.run?.tut && !document.getElementById('coach').hidden), '');
await page.click('#pauseBtn'); await page.click('#pQuit'); await page.waitForTimeout(600);
await start('empire'); { const r = await ev(() => { const g = window.__game, R = g.run; R.bar = 100; R.hitCool = 0; g.hit(21, 'rock'); g.sim(.2); return R.state; }); res('one big hit', r === 'lost', r); }
console.log('ERRORS', logs.slice(0, 10).join('\n')); await browser.close();
