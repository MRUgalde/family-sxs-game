// Release check: nothing solid may sit across the road between the start line and the finish line on any run.
// (Added Dec 24, 2026 after a flat gravel lot at the Empire store became an invisible wall across the road.)
import { page, ev, browser, logs } from './boot.mjs';
const IDS = (process.env.IDS || 'empire,granite,red,squaw,stockade,fox,hole,boulder,highrock,vya,cedarville,alturas').split(',');
let bad = 0;
for (const id of IDS) {
  await ev(i => window.__game.startRun(i, { wx: 'midday', quick: true }), id);
  await page.waitForFunction(i => window.__game.run && window.__game.run.w && window.__game.run.trail.id === i, id, { timeout: 300000 });
  const hits = await ev(() => { const w = window.__game.world, L = w.length, out = [];
    w.solids.forEach((o, k) => { for (let i = 0; i < w.PX.length; i++) { const s = w.PS[i]; if (s < 2 || s > L - 2) continue; const dx = w.PX[i] - o.x, dz = w.PZ[i] - o.z;
      if (Math.abs(dx * o.ax + dz * o.az) < o.hu + 1 && Math.abs(dx * o.bx + dz * o.bz) < o.hv + 1) { out.push({ k, s: Math.round(s), hu: +o.hu.toFixed(1), hv: +o.hv.toFixed(1) }); break; } } });
    return out; });
  if (hits.length) bad++; console.log(hits.length ? 'FAIL' : 'PASS', id, JSON.stringify(hits));
}
console.log(bad ? `ROADBLOCK FAILED on ${bad} run(s)` : 'ROADBLOCK OK', '| ERR', logs.join(' | ').slice(0, 300)); await browser.close(); process.exit(bad ? 1 : 0);
