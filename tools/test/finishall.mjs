// Release check: the test autopilot must drive every run from the start line to the finish line.
// Prints each run's time so run times can be checked to rise in unlock order (Empire about 1 minute, Alturas no more than 4).
// Q='&grip' runs with the ground grip test switch on; WX sets the weather.
// The test driver doesn't steer for fuel and water cans, so by default both are kept topped up (KEEP=0 turns that off):
// this checks the road can be driven to the end, not the driver's can-collecting.
import { page, ev, browser, logs } from './boot.mjs';
const IDS = (process.env.IDS || 'empire,granite,red,squaw,stockade,fox,hole,boulder,highrock,vya,cedarville,alturas').split(',');
let bad = 0;
for (const id of IDS) {
  await ev(([i, wx]) => window.__game.startRun(i, { wx, quick: true }), [id, process.env.WX || 'midday']);
  await page.waitForFunction(i => window.__game.run && window.__game.run.w && window.__game.run.trail.id === i, id, { timeout: 300000 });
  const r = await ev(keep => { const g = window.__game, R = g.run; g.auto = true; let n = 0;
    for (; n < 4000 && !['done', 'lost'].includes(R.state); n++) { if (keep) { R.fuel = Math.max(R.fuel, 60); R.water = Math.max(R.water, 60); } g.sim(.1); }
    const inf = g.world.info(R.x, R.z); return { st: R.state, t: +(n * .1).toFixed(1), s: Math.round(inf.s), L: Math.round(g.world.length), dmg: Math.round(R.dmg), bar: Math.round(R.bar) }; }, process.env.KEEP !== '0');
  const ok = r.st === 'done'; if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', id, JSON.stringify(r));
}
console.log(bad ? `FINISH FAILED on ${bad} run(s)` : 'FINISH OK', '| ERR', logs.join(' | ').slice(0, 300)); await browser.close(); process.exit(bad ? 1 : 0);
