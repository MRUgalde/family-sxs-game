// Seasons and holidays, by the date on the phone (Michael's ask, Dec 20).
// Weather follows the season. For two weeks before each holiday and on the day itself, themed critters cross the road,
// themed pickups lie on the trail, and the General and the finish line get decorated. Every critter always gets away unharmed.
import * as THREE from 'three';
import { M, canvasTex, ROAD_W, glint, twinkle } from './world.js?v=20261226-1412';
import * as MD from './models.js?v=20261226-1412';

const DAY = 864e5;
export const SEASONS = { winter: 'Winter', spring: 'Spring', summer: 'Summer', fall: 'Fall' };
export function seasonOf(d = new Date()) { const m = d.getMonth(); return m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'fall'; }
// weather each season can roll (a key listed twice comes up twice as often)
export const SEASON_WX = {
  winter: ['morning', 'overcast', 'sunset', 'dusk', 'night', 'snow', 'snow', 'snow', 'wind'],
  spring: ['morning', 'midday', 'sunset', 'dusk', 'night', 'rain', 'rain', 'overcast', 'wind'],
  summer: ['morning', 'midday', 'midday', 'sunset', 'dusk', 'night', 'dust'],
  fall:   ['morning', 'sunset', 'dusk', 'night', 'wind', 'wind', 'dust', 'overcast'] };

function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); }
function thanksgiving(y) { const d = new Date(y, 10, 1); return new Date(y, 10, 1 + ((4 - d.getDay() + 7) % 7) + 21); }
export const HOLIDAYS = [
  { id: 'newyear',   name: "New Year's",           date: y => new Date(y, 0, 1),   what: 'Fireworks over the desert at dusk and night, a Happy New Year banner at the finish' },
  { id: 'valentine', name: "Valentine's Day",      date: y => new Date(y, 1, 14),  what: 'Hearts on the trail that settle Barrett, red and pink balloons at the finish' },
  { id: 'stpat',     name: "St. Patrick's Day",    date: y => new Date(y, 2, 17),  what: 'Shamrock pickups for a short burst of speed, leprechauns darting across the road, a rainbow' },
  { id: 'easter',    name: 'Easter',               date: easter,                   what: 'Bunnies hopping across the road, painted eggs to collect' },
  { id: 'july4',     name: 'Fourth of July',       date: y => new Date(y, 6, 4),   what: 'American flags on the General, red, white and blue bunting, fireworks at dusk and night' },
  { id: 'basque',    name: 'Basque festival season', date: y => new Date(y, 6, 31), what: 'Ikurriña flags on the General and at the finish' },
  { id: 'halloween', name: 'Halloween and Nevada Day', date: y => new Date(y, 9, 31), what: 'Pumpkins rolling across the road, jack-o-lanterns that glow at night, Battle Born flags on the General' },
  { id: 'muertos',   name: 'Día de los Muertos',   date: y => new Date(y, 10, 2),  what: 'Marigold garlands, papel picado banners and candles at the finish' },
  { id: 'thanks',    name: 'Thanksgiving',         date: thanksgiving,             what: 'Wild turkeys crossing the road' },
  { id: 'xmas',      name: 'Christmas',            date: y => new Date(y, 11, 25), what: 'Santa, his sleigh and reindeer flying across the sky, Christmas lights on the General, reindeer crossing the road, lights on the finish line' }];
export function holidaysOn(d = new Date()) { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); const on = [];
  for (const h of HOLIDAYS) for (const y of [d.getFullYear(), d.getFullYear() + 1]) { const left = Math.round((h.date(y).getTime() - t) / DAY); if (left >= 0 && left <= 14) { on.push(h.id); break; } }
  return on; }

// ---------- small builders ----------
const box = (w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.castShadow = true; return o; };
const ball = (r, m) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), m); o.castShadow = true; return o; };
function legs4(g, m, w, l, h, r = .05) { const legs = []; for (const [x, z] of [[-w, -l], [w, -l], [-w, l], [w, l]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .8, h, 5), m); p.position.set(x, h / 2, z); g.add(p); legs.push(p); } return legs; }
// a lifelike reindeer from the elk or mule deer model, a little smaller and greyer, Rudolph with his glowing nose (Batch 13:
// the box-built ones looked like blocks). The old box version stays only for a phone that hasn't loaded the models.
function reindeer(red = false) { const nm = MD.has('elk') ? 'elk' : MD.has('muledeer') ? 'muledeer' : null;
  if (nm) { const m = MD.mesh(nm, nm === 'elk' ? 1.95 : 1.8); m.material = m.material.clone(); m.material.color.set('#cbc2b6'); const g = new THREE.Group(); g.add(m);
    if (red) { const pa = m.geometry.attributes.position; let top = 0; for (let i = 0; i < pa.count; i++) top = Math.max(top, pa.getY(i)); let bi = -1, bs = 0; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y > top * .63 && y < top * .71 && pa.getZ(i) < 0) { const sc = -pa.getZ(i) + Math.abs(pa.getX(i)) * .6; if (bi < 0 || sc > bs) { bi = i; bs = sc; } } } if (bi < 0) bi = 0;   // below the antlers   // the tip of the muzzle
      const nose = ball(.06, M({ color: '#ff2a1a', emissive: '#ff2a1a', emissiveIntensity: 1.4 })); nose.position.set(pa.getX(bi) * m.scale.x, pa.getY(bi) * m.scale.y, pa.getZ(bi) * m.scale.z - .01); g.add(nose); }
    return { g, legs: [], model: true }; }
  return reindeerBox(red); }
function reindeerBox(red = false) { const g = new THREE.Group(); const fur = M({ color: '#7a5434', roughness: .9 }), pale = M({ color: '#d9c8ae', roughness: .9 }), ant = M({ color: '#d8ccb4', roughness: .8 });
  const body = box(.5, .5, 1.1, fur); body.position.y = 1.05; g.add(body); const legs = legs4(g, fur, .18, .4, .8);
  const neck = box(.2, .5, .22, fur); neck.position.set(0, 1.45, -.5); neck.rotation.x = .4; g.add(neck); const head = box(.24, .24, .42, fur); head.position.set(0, 1.7, -.68); g.add(head);
  const chest = box(.42, .3, .2, pale); chest.position.set(0, 1.05, -.52); g.add(chest);
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .5, 4), ant); a.position.set(s * .14, 2.02, -.6); a.rotation.z = s * .5; g.add(a); const t = a.clone(); t.scale.set(.8, .6, .8); t.position.set(s * .26, 2.1, -.7); t.rotation.set(-.5, 0, s * 1.1); g.add(t); }
  const nose = ball(.07, M({ color: red ? '#ff2a1a' : '#2a1a10', emissive: red ? '#ff2a1a' : '#000', emissiveIntensity: red ? 1.2 : 0 })); nose.position.set(0, 1.68, -.9); g.add(nose);
  return { g, legs }; }
function turkey() { const g = new THREE.Group(); const br = M({ color: '#4a3424', roughness: .8 }), fan = M({ color: '#6a4a2e', roughness: .8 });
  const body = ball(.32, br); body.scale.set(1, .9, 1.2); body.position.y = .62; g.add(body);
  const tail = new THREE.Mesh(new THREE.CircleGeometry(.5, 12, 0, Math.PI), fan); tail.position.set(0, .7, .32); tail.rotation.set(-.3, 0, 0); g.add(tail);
  for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.08, .5), M({ color: k % 2 ? '#c88a3a' : '#2a1c12', side: THREE.DoubleSide })); s.position.set(-.3 + k * .12, .9, .3); s.rotation.set(-.3, 0, (k - 2.5) * -.25); g.add(s); }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .35, 6), M({ color: '#5a6a8a' })); neck.position.set(0, .95, -.3); neck.rotation.x = -.3; g.add(neck);
  const head = ball(.08, M({ color: '#8aa0c8' })); head.position.set(0, 1.13, -.38); g.add(head); const w = ball(.05, M({ color: '#d42a1a' })); w.position.set(0, 1.04, -.44); w.scale.y = 1.6; g.add(w);
  const legs = []; for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.025, .02, .4, 4), M({ color: '#c88a5a' })); l.position.set(s * .1, .2, 0); g.add(l); legs.push(l); } return { g, legs }; }
function bunny() { const g = new THREE.Group(); const f = M({ color: ['#a88e72', '#d9d2c6', '#8a7a68'][Math.floor(Math.random() * 3)], roughness: .9 });
  const b = ball(.2, f); b.scale.set(1, .9, 1.3); b.position.y = .22; g.add(b); const h = ball(.12, f); h.position.set(0, .4, -.22); g.add(h);
  for (const s of [-1, 1]) { const e = box(.05, .28, .09, f); e.position.set(s * .05, .6, -.2); e.rotation.z = s * .15; g.add(e); }
  const t = ball(.07, M({ color: '#ffffff' })); t.position.set(0, .26, .26); g.add(t); return { g, legs: [] }; }
function leprechaun() { const g = new THREE.Group(); const gr = M({ color: '#1f7a3a', roughness: .8 }), sk = M({ color: '#e8b898' }), bd = M({ color: '#c8642a' }), bl = M({ color: '#141414' });
  const body = box(.36, .44, .26, gr); body.position.y = .55; g.add(body); const belt = box(.38, .07, .28, bl); belt.position.y = .45; g.add(belt); const buck = box(.09, .07, .02, M({ color: '#f2c21b' })); buck.position.set(0, .45, -.15); g.add(buck);
  const head = ball(.15, sk); head.position.y = .9; g.add(head); const beard = ball(.13, bd); beard.position.set(0, .82, -.07); beard.scale.set(1, 1.2, .7); g.add(beard);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .03, 14), gr); brim.position.y = 1.02; g.add(brim); const top = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, .26, 14), gr); top.position.y = 1.15; g.add(top);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.152, .152, .05, 14), bl); band.position.y = 1.06; g.add(band);
  const legs = []; for (const s of [-1, 1]) { const l = box(.1, .34, .1, gr); l.position.set(s * .09, .17, 0); g.add(l); legs.push(l); } return { g, legs }; }
function pumpkin(lit = false) { const g = new THREE.Group(); const om = M({ color: '#e8761c', roughness: .7, emissive: '#ff8a1a', emissiveIntensity: 0 });
  for (let k = 0; k < 6; k++) { const s = ball(.32, om); s.scale.set(.55, .85, 1); s.rotation.y = k * Math.PI / 6; s.position.y = .3; g.add(s); }
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .14, 5), M({ color: '#4a6a2a' })); st.position.y = .62; g.add(st);
  if (lit) { const face = canvasTex(64, 64, c => { c.clearRect(0, 0, 64, 64); c.fillStyle = '#ffd25a'; c.beginPath(); c.moveTo(14, 24); c.lineTo(24, 14); c.lineTo(28, 26); c.fill(); c.beginPath(); c.moveTo(50, 24); c.lineTo(40, 14); c.lineTo(36, 26); c.fill(); c.beginPath(); c.moveTo(10, 38); for (let k = 0; k <= 6; k++) c.lineTo(10 + k * 7.3, k % 2 ? 48 : 40); c.lineTo(54, 38); c.lineTo(52, 52); c.lineTo(12, 52); c.fill(); });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: face, transparent: true, toneMapped: false })); f.position.set(0, .32, -.33); g.add(f); g.userData.face = f; }
  return { g, legs: [], mat: om }; }

// ---------- the trail's themed critters, pickups and decorations ----------
export function buildHolidays(scene, w, ids, rnd = Math.random) {
  const out = { ids, crossers: [], pickups: [], fx: [], lit: [] }; if (!ids.length) return out;
  const g = new THREE.Group(); scene.add(g); out.group = g; const N = w.PS.length;
  const atS = s => { let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (w.PS[m] < s) lo = m + 1; else hi = m; } return lo; };
  const at = (s, off) => { const i = atS(s), j = Math.min(N - 1, i + 1); let tx = w.PX[j] - w.PX[i], tz = w.PZ[j] - w.PZ[i]; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n; return { x: w.PX[i] + -tz * off, z: w.PZ[i] + tx * off, tx, tz, rx: -tz, rz: tx }; };
  const L = w.finish.s; const has = id => ids.includes(id);
  // critters that cross the road in small groups
  const kinds = []; if (has('xmas')) kinds.push(['reindeer', 4]); if (has('stpat')) kinds.push(['leprechaun', 3]); if (has('easter')) kinds.push(['bunny', 5]); if (has('thanks')) kinds.push(['turkey', 5]); if (has('halloween')) kinds.push(['pumpkin', 3]);
  kinds.forEach(([kind, n], ki) => { for (const f of [.22, .5, .78]) { const s = L * (f + ki * .04); const side = rnd() < .5 ? -1 : 1; const a = at(s, 0);
    const grp = { s, x: a.x, z: a.z, rx: a.rx * side, rz: a.rz * side, tx: a.tx, tz: a.tz, prog: -ROAD_W - 7, state: 'wait', kind, members: [] };
    for (let k = 0; k < n; k++) { const c = kind === 'reindeer' ? reindeer(k === 0) : kind === 'turkey' ? turkey() : kind === 'bunny' ? bunny() : kind === 'leprechaun' ? leprechaun() : pumpkin(); scene.add(c.g);
      c.oa = -k * 1.6 - rnd() * 1.2; c.ob = (rnd() - .5) * 5; c.hop = 0; c.away = 0; c.ph = rnd() * 6; grp.members.push(c); }
    out.crossers.push(grp); } });
  // pickups: shamrocks, eggs, hearts
  const pk = has('stpat') ? 'shamrock' : has('easter') ? 'egg' : has('valentine') ? 'heart' : null;
  if (pk) for (let k = 0; k < 6; k++) { const s = L * (.12 + k * .14 + rnd() * .04), a = at(s, (rnd() - .5) * 3.4); const o = new THREE.Group(); let m;
    if (pk === 'shamrock') { m = M({ color: '#2fa84a', emissive: '#1a7a2a', emissiveIntensity: .6 }); for (let q = 0; q < 3; q++) { const l = ball(.28, m); l.scale.set(1, 1, .3); const an = q * 2.094 + Math.PI / 2; l.position.set(Math.cos(an) * .26, Math.sin(an) * .26, 0); o.add(l); } const st = box(.06, .4, .04, m); st.position.y = -.35; st.rotation.z = .3; o.add(st); }
    else if (pk === 'egg') { m = M({ color: ['#f4a6c8', '#9ad6f0', '#f2e07a', '#b8e2a0', '#c8a8f0'][k % 5], emissive: '#ffffff', emissiveIntensity: .12 }); const e = ball(.3, m); e.scale.set(.8, 1.05, .8); o.add(e); const band = new THREE.Mesh(new THREE.TorusGeometry(.245, .03, 6, 18), M({ color: '#ffffff' })); band.rotation.x = Math.PI / 2; o.add(band); }
    else { m = M({ color: '#e8263a', emissive: '#ff3a5a', emissiveIntensity: .5 }); const sh = new THREE.Shape(); sh.moveTo(0, -.35); sh.bezierCurveTo(-.5, -.05, -.35, .35, 0, .15); sh.bezierCurveTo(.35, .35, .5, -.05, 0, -.35); const h = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), m); h.position.z = -.07; o.add(h); }
    o.position.set(a.x, w.ground(a.x, a.z) + 1, a.z); glint(o, .45, .5); g.add(o); out.pickups.push({ kind: pk, o, x: a.x, z: a.z, taken: false }); }
  // decorations by the finish line and at the start
  const fin = at(L, 0), start = at(14, 0); const ys = (p, off) => w.ground(p.x + p.rx * off, p.z + p.rz * off);
  // Batch 22: the finish is two stone boys with no banner, so lights and flags wind around the stone boys instead of hanging across the road
  const SB = w.finDecor?.sbs;
  const sbWrap = (make, n = 16) => { const out = []; for (const b of SB) for (let k = 0; k < n; k++) { const u = k / (n - 1), y = b.y + .3 + u * (b.h * .8 - .3), a = k * 1.2 + (b.sd > 0 ? 0 : 1.7), r = b.half * (1 - u * .4) + .04;
      const o = make(k); o.position.set(b.x + Math.cos(a) * r, y, b.z + Math.sin(a) * r); o.rotation.y = -a; g.add(o); out.push(o); } return out; };
  const flagWrap = cols => { const grp = new THREE.Group(); sbWrap(k => { const f = new THREE.Mesh(new THREE.ConeGeometry(.13, .26, 3), M({ color: cols[k % cols.length], side: THREE.DoubleSide })); f.rotation.z = Math.PI; f.scale.z = .1; return f; }, 14).forEach(f => grp.add(f)); g.add(grp); return grp; };
  const bunting = (p, cols, off = ROAD_W / 2 + 1.4) => { const strand = new THREE.Group(); const pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16, sag = Math.sin(u * Math.PI) * .9; pts.push([-off + u * off * 2, 5.4 - sag]); }
    for (let k = 0; k < pts.length - 1; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.22, .45, 3), M({ color: cols[k % cols.length], side: THREE.DoubleSide })); f.rotation.z = Math.PI; f.scale.z = .1; f.position.set((pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2 - .28, 0); strand.add(f); }
    strand.position.set(p.x, w.ground(p.x, p.z), p.z); strand.rotation.y = Math.atan2(p.rx, p.rz) - Math.PI / 2; g.add(strand); return strand; };
  const flagTex = kind => canvasTex(192, 120, c => { if (kind === 'us') { for (let k = 0; k < 13; k++) { c.fillStyle = k % 2 ? '#ffffff' : '#b22234'; c.fillRect(0, k * 120 / 13, 192, 120 / 13 + 1); } c.fillStyle = '#3c3b6e'; c.fillRect(0, 0, 78, 65); c.fillStyle = '#fff'; for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) c.fillRect(7 + x * 12 + (y % 2) * 6, 7 + y * 12, 3, 3); }
    else if (kind === 'nv') { c.fillStyle = '#16368a'; c.fillRect(0, 0, 192, 120); c.fillStyle = '#f2f2f2'; c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 16, a = k * Math.PI / 5 - Math.PI / 2; c.lineTo(36 + Math.cos(a) * r, 34 + Math.sin(a) * r); } c.fill(); c.font = '800 11px Arial'; c.fillStyle = '#f2c21b'; c.textAlign = 'center'; c.fillText('BATTLE BORN', 36, 64); c.fillStyle = '#fff'; c.font = '800 15px Arial'; c.fillText('NEVADA', 36, 82); }
    else { c.fillStyle = '#d52b1e'; c.fillRect(0, 0, 192, 120); c.strokeStyle = '#009b48'; c.lineWidth = 18; c.beginPath(); c.moveTo(0, 0); c.lineTo(192, 120); c.moveTo(192, 0); c.lineTo(0, 120); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 16; c.beginPath(); c.moveTo(96, 0); c.lineTo(96, 120); c.moveTo(0, 60); c.lineTo(192, 60); c.stroke(); } });
  out.flagTex = flagTex;
  if (has('xmas')) { const bulbs = []; if (SB) bulbs.push(...sbWrap(k => ball(.07, M({ color: '#222', emissive: ['#ff3030', '#30ff60', '#ffd030', '#3070ff'][k % 4], emissiveIntensity: 1.5 })), 22)); for (const p of (SB ? [] : [fin])) {   // the start banner is gone (Michael, Dec 21), so the lights hang at the finish only
 for (const sd of [-1, 1]) for (let k = 0; k < 14; k++) { const y = .4 + k * .34, b = ball(.09, M({ color: '#222', emissive: ['#ff3030', '#30ff60', '#ffd030', '#3070ff'][k % 4], emissiveIntensity: 1.5 })); const q = { x: p.x + p.rx * sd * (ROAD_W / 2 + 1.5), z: p.z + p.rz * sd * (ROAD_W / 2 + 1.5) }; b.position.set(q.x, w.ground(q.x, q.z) + y, q.z); g.add(b); bulbs.push(b); }
      for (let k = 0; k < 22; k++) { const u = k / 21, off = -(ROAD_W / 2 + 1.5) + u * (ROAD_W + 3), b = ball(.1, M({ color: '#222', emissive: ['#ff3030', '#30ff60', '#ffd030', '#3070ff'][k % 4], emissiveIntensity: 1.5 })); b.position.set(p.x + p.rx * off, ys(p, 0) + 5.1 - Math.sin(u * Math.PI) * .6, p.z + p.rz * off); g.add(b); bulbs.push(b); } }
    out.lit.push(t => bulbs.forEach((b, k) => b.material.emissiveIntensity = (Math.sin(t * 3 + k * 1.7) > 0 ? 1.8 : .5)));
    // a snowman at the start, and a wreath on the finish post
    const sm = new THREE.Group(); const snowM = M({ color: '#f4f6f8', roughness: .9 }); [[.6, .55], [.44, 1.4], [.3, 2.05]].forEach(([r, y]) => { const b = ball(r, snowM); b.position.y = y; sm.add(b); }); const carrot = new THREE.Mesh(new THREE.ConeGeometry(.05, .3, 6), M({ color: '#e8761c' })); carrot.rotation.x = -Math.PI / 2; carrot.position.set(0, 2.05, -.35); sm.add(carrot);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(.32, .07, 6, 16), M({ color: '#c42a2a' })); scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.72; sm.add(scarf); const hat = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, .32, 12), M({ color: '#1a1a1a' })); hat.position.y = 2.45; sm.add(hat);
    const sp = at(30, ROAD_W / 2 + 4); sm.position.set(sp.x, w.ground(sp.x, sp.z), sp.z); g.add(sm); }
  if (has('july4')) { (SB ? flagWrap : cl => bunting(fin, cl))(['#b22234', '#ffffff', '#3c3b6e']); }
  if (has('basque')) { (SB ? flagWrap : cl => bunting(fin, cl))(['#d52b1e', '#009b48', '#ffffff']); }
  if (has('valentine')) { for (let k = 0; k < 18; k++) { const sd = k % 2 ? 1 : -1, q = { x: fin.x + fin.rx * sd * (ROAD_W / 2 + 1 + Math.random()), z: fin.z + fin.rz * sd * (ROAD_W / 2 + 1 + Math.random()) }; const b = ball(.35, M({ color: ['#e8263a', '#f48aa8', '#ffffff'][k % 3], roughness: .3 })); b.scale.y = 1.2; const y = 3 + Math.random() * 2.5; b.position.set(q.x + (Math.random() - .5), w.ground(q.x, q.z) + y, q.z + (Math.random() - .5)); g.add(b);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, y, 3), M({ color: '#ddd' })); str.position.set(b.position.x, w.ground(q.x, q.z) + y / 2, b.position.z); g.add(str); } }
  if (has('halloween')) { const lanterns = []; for (let k = 0; k < 10; k++) { const s = L - 10 - k * 9, sd = k % 2 ? 1 : -1, a = at(s, sd * (ROAD_W / 2 + 1.2)); const p = pumpkin(true); p.g.position.set(a.x, w.ground(a.x, a.z), a.z); p.g.rotation.y = Math.atan2(-a.rx * sd, -a.rz * sd); p.g.scale.setScalar(.9 + Math.random() * .4); g.add(p.g); lanterns.push(p); }
    out.lanterns = lanterns; }
  if (has('muertos')) { const cols = ['#ff8a1a', '#f2c21b', '#e8263a', '#c83ab0', '#2aa8d8', '#3ac85a']; const pic = SB ? flagWrap(cols) : bunting(fin, cols); pic.children.forEach(f => { f.geometry = new THREE.PlaneGeometry(.5, .42); f.rotation.z = 0; f.scale.z = 1; f.material.side = THREE.DoubleSide; });
    const mg = new THREE.SphereGeometry(.12, 6, 5), mm = M({ color: '#ff9a1a', roughness: .8 }); const n = 160; const im = new THREE.InstancedMesh(mg, mm, n); const o = new THREE.Object3D(); for (let k = 0; k < n; k++) { const sd = k % 2 ? 1 : -1, s = L - 4 - Math.random() * 40, a = at(s, sd * (ROAD_W / 2 + .6 + Math.random() * 1.2)); o.position.set(a.x, w.ground(a.x, a.z) + .1, a.z); o.scale.setScalar(.8 + Math.random() * .6); o.updateMatrix(); im.setMatrixAt(k, o.matrix); } g.add(im);
    const candles = []; for (let k = 0; k < 12; k++) { const sd = k % 2 ? 1 : -1, a = at(L - 2 - k * 2.5, sd * (ROAD_W / 2 + 1.1)); const c = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .25, 8), M({ color: '#f4ead2' })); c.position.set(a.x, w.ground(a.x, a.z) + .13, a.z); g.add(c); const fl = ball(.05, new THREE.MeshBasicMaterial({ color: '#ffcf5a' })); fl.position.set(a.x, w.ground(a.x, a.z) + .32, a.z); g.add(fl); candles.push(fl); }
    out.lit.push(t => candles.forEach((c, k) => c.scale.setScalar(.8 + Math.sin(t * 12 + k) * .25))); }
  if (has('newyear') && SB) { const nyB = sbWrap(k => ball(.06, M({ color: '#222', emissive: k % 3 ? '#ffd770' : '#ffffff', emissiveIntensity: 1.6 })), 24); out.lit.push(t => nyB.forEach((b, k) => b.material.emissiveIntensity = .5 + 1.5 * Math.max(0, Math.sin(t * 2.2 + k * 2.39))));
    const sg = w.finDecor.sign, bd = new THREE.Group(); bd.position.set(sg.x, sg.y, sg.z); bd.rotation.y = sg.rot; g.add(bd);
    const nt = canvasTex(512, 110, c => { c.fillStyle = '#16121c'; c.fillRect(0, 0, 512, 110); c.strokeStyle = '#c9a23a'; c.lineWidth = 6; c.strokeRect(6, 6, 500, 98); let fs = 52; do { c.font = `900 ${fs}px Georgia,serif`; } while (c.measureText('HAPPY NEW YEAR').width > 460 && --fs > 20); c.fillStyle = '#f2c21b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HAPPY NEW YEAR', 256, 58); });
    const fm = M({ map: nt, emissive: '#ffffff', emissiveMap: nt, emissiveIntensity: .35, roughness: .6 }), em = M({ color: '#16121c' });
    const nb = new THREE.Mesh(new THREE.BoxGeometry(1.25, .27, .04), [em, em, em, em, fm, fm]); nb.position.y = .62; bd.add(nb);
    for (const px of [-.5, .5]) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .17, 4), M({ color: '#3a3530', metalness: .6 })); ch.position.set(px, .8, 0); bd.add(ch); } }
  else if (has('newyear')) { const ban = new THREE.Mesh(new THREE.PlaneGeometry(4.4, .9), M({ map: canvasTex(512, 104, c => { c.fillStyle = '#141018'; c.fillRect(0, 0, 512, 104); let fs = 54; do { c.font = `900 ${fs}px Georgia,serif`; } while (c.measureText('HAPPY NEW YEAR').width > 468 && --fs > 20); c.fillStyle = '#f2c21b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HAPPY NEW YEAR', 256, 54);   /* the words used to run off both ends of the banner */ }), side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .25 }));
    ban.position.set(fin.x, ys(fin, 0) + 6.4, fin.z); ban.rotation.y = Math.atan2(fin.rx, fin.rz) - Math.PI / 2; g.add(ban); ban.material.emissiveMap = ban.material.map; }
  if (has('stpat')) { const cols = ['#e8263a', '#ff8a1a', '#f2d23a', '#3ac85a', '#2a8ad8', '#6a3ab8']; const rb = new THREE.Group(); cols.forEach((c, k) => { const t = new THREE.Mesh(new THREE.TorusGeometry(260 - k * 9, 4.5, 6, 48, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .35, depthWrite: false, fog: false })); rb.add(t); });
    const p = at(L * .6, 600); rb.position.set(p.x, w.ground(p.x, p.z) - 20, p.z); rb.rotation.y = Math.atan2(p.tx, p.tz); g.add(rb); }
  // Santa and the sleigh, and fireworks
  out.sky = { sleigh: has('xmas') ? buildSleigh(scene) : null, next: 6 + Math.random() * 8, fw: (has('newyear') || has('july4')) ? buildFireworks(scene) : null };
  return out; }

function buildSleigh(scene) { const g = new THREE.Group(); const red = M({ color: '#c42a2a', roughness: .5 }), gold = M({ color: '#e8b830', metalness: .6, roughness: .3 });
  const body = box(1.4, .7, 2.2, red); body.position.y = .55; g.add(body); const back = box(1.4, .8, .3, red); back.position.set(0, 1.1, 1); g.add(back);
  for (const s of [-1, 1]) { const run = new THREE.Mesh(new THREE.TorusGeometry(.4, .05, 6, 12, Math.PI), gold); run.position.set(s * .6, .15, -1.1); run.rotation.y = Math.PI / 2; g.add(run); const rail = box(.08, .08, 2.6, gold); rail.position.set(s * .6, .05, 0); g.add(rail); }
  const santa = ball(.4, red); santa.position.set(0, 1.25, .3); g.add(santa); const face = ball(.2, M({ color: '#f2c8a8' })); face.position.set(0, 1.75, .25); g.add(face); const beard = ball(.2, M({ color: '#ffffff' })); beard.position.set(0, 1.62, .1); beard.scale.set(1, 1, .6); g.add(beard);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(.2, .45, 10), red); hat.position.set(0, 2.05, .3); g.add(hat); const pom = ball(.07, M({ color: '#fff' })); pom.position.set(0, 2.3, .3); g.add(pom);
  const sack = ball(.45, M({ color: '#8a6a3a' })); sack.position.set(0, 1.2, .9); g.add(sack);
  const team = []; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { if (k === 3 && s === 1) continue; const r = reindeer(k === 3); r.g.position.set(k === 3 ? 0 : s * .5, -.3, -2.2 - k * 1.6); g.add(r.g); team.push(r); }
  g.visible = false; g.scale.setScalar(2.2); scene.add(g); return { g, team, t: -1 }; }
function buildFireworks(scene) { const N = 1200, geo = new THREE.BufferGeometry(); const pos = new Float32Array(N * 3).fill(-9999), col = new Float32Array(N * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dot = canvasTex(32, 32, c => { const r = c.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 32, 32); });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: dot, size: 3.4, vertexColors: true, transparent: true, opacity: .95, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true })); pts.frustumCulled = false; scene.add(pts);
  return { pts, vel: new Float32Array(N * 3), age: new Float32Array(N).fill(99), i: 0, next: 1 }; }

// per-frame: critters cross, pickups spin and get collected, the sleigh flies, fireworks pop
export function stepHolidays(H, R, w, dt, opts) { if (!H || !H.ids.length) return;
  const t = R.t || 0; H.lit.forEach(f => f(t)); if (H.lanterns) H.lanterns.forEach(p => { p.mat.emissiveIntensity = opts.dark ? .9 : .1; if (p.g.userData.face) p.g.userData.face.visible = opts.dark; });
  for (const c of H.crossers) { const d = Math.hypot(R.x - c.x, R.z - c.z); if (c.state === 'wait' && d < 75) c.state = 'cross';
    // anyone waiting behind a fence or a tree stands on the road side of it instead (checked once, before they're seen)
    if (!c.fixed && w.solidAt) { c.fixed = true; for (const m of c.members) { const a0 = c.prog + m.oa; let last = null; for (let a = a0; a < 0; a += .5) { const x = c.x + c.rx * a + c.tx * m.ob, z = c.z + c.rz * a + c.tz * m.ob; if (w.solidAt(x, z, .5)) last = a; } if (last != null) m.oa += last + 1.4 - a0; } }
    if (c.state === 'cross') { c.prog += dt * (c.kind === 'bunny' || c.kind === 'leprechaun' ? 3.4 : c.kind === 'pumpkin' ? 2.6 : 2.2); if (c.prog > ROAD_W + 30) c.state = 'gone'; }
    for (const m of c.members) { let a = c.prog + m.oa; if (m.stop != null) a = Math.min(a, m.stop);
      else if (w.solidAt && c.state === 'cross') { const a2 = a + .9, x2 = c.x + c.rx * a2 + c.tx * m.ob + (m.ax || 0), z2 = c.z + c.rz * a2 + c.tz * m.ob + (m.az || 0); if (w.solidAt(x2, z2, .5)) m.stop = a; }   // a fence, tree or rock ends the walk there: never through it (Batch 12)
      const x = c.x + c.rx * a + c.tx * m.ob + (m.ax || 0), z = c.z + c.rz * a + c.tz * m.ob + (m.az || 0); m.g.visible = c.state !== 'gone' || m.stop != null || m.model;
      const walking = c.state === 'cross' && m.stop == null;
      const hop = c.kind === 'bunny' ? Math.abs(Math.sin((t + m.ph) * 8)) * .35 : c.kind === 'leprechaun' ? Math.abs(Math.sin((t + m.ph) * 10)) * .2 : 0;
      m.g.position.set(x, w.ground(x, z) + hop + (m.model && walking ? Math.abs(Math.sin((t + m.ph) * 6)) * .05 : 0) + (m.hop > 0 ? Math.sin(m.hop * 9) * .4 : 0), z); m.g.rotation.y = c.kind === 'pumpkin' ? Math.atan2(-c.rx, -c.rz) : Math.atan2(-c.rx, -c.rz);
      if (c.kind === 'pumpkin') m.g.rotateX(-dt * 4); m.legs.forEach((l, k) => l.rotation.x = Math.sin((t + m.ph) * 12) * (k % 2 ? .6 : -.6) * (c.state === 'cross' ? 1 : 0));
      m.hop = Math.max(0, m.hop - dt);
      // a critter the General gets close to jumps clear, unharmed; it still costs the driver a moment
      if (c.state === 'cross' && Math.hypot(R.x - x, R.z - z) < 1.7) { const aa = Math.atan2(x - R.x, z - R.z); m.ax = (m.ax || 0) + Math.sin(aa) * 3; m.az = (m.az || 0) + Math.cos(aa) * 3; m.hop = .5; if (Math.abs(R.v) > 3 && !(R.holCool > 0)) { R.holCool = .8; opts.bump(c.kind); } } } }
  R.holCool = Math.max(0, (R.holCool || 0) - dt);
  for (const p of H.pickups) { if (p.taken) continue; p.o.rotation.y += dt * 1.2; p.o.position.y = w.ground(p.x, p.z) + .8 + Math.sin(t * 2.4 + p.x) * .08; twinkle(p.o, t); if (Math.hypot(R.x - p.x, R.z - p.z) < 2.1) { p.taken = true; p.o.visible = false; opts.pickup(p.kind, H.pickups.filter(q => q.taken).length, H.pickups.length); } }
  const sk = H.sky; if (sk?.sleigh) { const s = sk.sleigh; sk.next -= dt; if (s.t < 0 && sk.next <= 0) { s.t = 0; const fx = Math.sin(R.yaw), fz = -Math.cos(R.yaw), side = Math.random() < .5 ? -1 : 1; s.cx = R.x + fx * 120; s.cz = R.z + fz * 120; s.dx = fz * side; s.dz = -fx * side; s.h = w.ground(R.x, R.z) + 38 + Math.random() * 18; }
    if (s.t >= 0) { s.t += dt; const u = s.t * 26 - 150; s.g.visible = true; s.g.position.set(s.cx + s.dx * u, s.h + Math.sin(s.t * 1.3) * 3, s.cz + s.dz * u); s.g.rotation.y = Math.atan2(-s.dx, -s.dz);
      s.team.forEach((r, k) => r.legs.forEach((l, j) => l.rotation.x = Math.sin(s.t * 9 + k) * (j % 2 ? .8 : -.8))); if (u > 150) { s.t = -1; s.g.visible = false; sk.next = 22 + Math.random() * 30; } } }
  if (sk?.fw) { const f = sk.fw; const pa = f.pts.geometry.attributes.position, ca = f.pts.geometry.attributes.color; f.pts.visible = opts.dark;
    if (opts.dark) { f.next -= dt; if (f.next <= 0) { f.next = .5 + Math.random() * 1.6; const fx = Math.sin(R.yaw), fz = -Math.cos(R.yaw); const cx = R.x + fx * (90 + Math.random() * 120) + (Math.random() - .5) * 140, cz = R.z + fz * (90 + Math.random() * 120) + (Math.random() - .5) * 140, cy = w.ground(R.x, R.z) + 22 + Math.random() * 22;
        const c = new THREE.Color().setHSL(Math.random(), .9, .62); const patr = H.ids.includes('july4') ? ['#ff3a3a', '#ffffff', '#4a6aff'][Math.floor(Math.random() * 3)] : null; if (patr) c.set(patr);
        for (let k = 0; k < 110; k++) { const i = f.i = (f.i + 1) % f.age.length; const th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1), sp = 14 + Math.random() * 6; pa.setXYZ(i, cx, cy, cz); f.vel[i * 3] = Math.sin(ph) * Math.cos(th) * sp; f.vel[i * 3 + 1] = Math.cos(ph) * sp; f.vel[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * sp; f.age[i] = 0; ca.setXYZ(i, c.r, c.g, c.b); } }
      for (let i = 0; i < f.age.length; i++) { if (f.age[i] > 2.4) continue; f.age[i] += dt; f.vel[i * 3 + 1] -= 6 * dt; pa.setXYZ(i, pa.getX(i) + f.vel[i * 3] * dt, pa.getY(i) + f.vel[i * 3 + 1] * dt, pa.getZ(i) + f.vel[i * 3 + 2] * dt); const k = Math.max(0, 1 - f.age[i] / 2.4); ca.setXYZ(i, ca.getX(i) * (k > .02 ? 1 : 0), ca.getY(i) * (k > .02 ? 1 : 0), ca.getZ(i) * (k > .02 ? 1 : 0)); if (f.age[i] > 2.4) pa.setXYZ(i, 0, -9999, 0); }
      pa.needsUpdate = true; ca.needsUpdate = true; } } }

// the General's holiday look: Christmas lights along the roof and rack, flags on the rear rack
const BULB = new THREE.SphereGeometry(.026, 8, 6);   // one shared bulb shape (Dec 25)
// the decorations hang on the General, which stays from run to run, so the last run's set is freed here (it used to leak about 100 bulbs every run)
export function decorateGeneral(G, ids, flagTex) { if (G.decor) { G.body.remove(G.decor); G.decor.traverse(o => { if (o.geometry && o.geometry !== BULB) o.geometry.dispose(); if (o.material) o.material.dispose(); }); G.decor = null; } if (!ids.length) return null;
  const d = new THREE.Group(); G.body.add(d); G.decor = d; const out = { update() {} };
  if (ids.includes('xmas')) { const bulbs = []; const cols = ['#ff3030', '#30ff60', '#ffd030', '#3070ff', '#ffffff'];
    const run = (a, b, n) => { for (let k = 0; k <= n; k++) { const u = k / n; const m = new THREE.MeshStandardMaterial({ color: '#111', emissive: cols[bulbs.length % 5], emissiveIntensity: 2 }); const s = new THREE.Mesh(BULB, m); s.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u); d.add(s); bulbs.push(s); } };
    // fitted to the current General (Dec 25): on top of the roof rails, up the front pillars and along the rack, not floating beside them
    for (const s of [-1, 1]) { run([s * .61, 1.99, -.8], [s * .67, 1.99, 1.05], 16); run([s * .6, 1.32, -.97], [s * .61, 1.95, -.82], 6); run([s * .62, 1.76, 1.15], [s * .6, 1.76, 1.88], 7); }
    run([-.57, 1.99, -.8], [.57, 1.99, -.8], 11); run([-.56, 1.76, 1.9], [.56, 1.76, 1.9], 10);
    out.update = t => bulbs.forEach((b, k) => b.material.emissiveIntensity = Math.sin(t * 2.6 + k * 1.3) > -.2 ? 2.2 : .4); }
  const flags = []; if (ids.includes('july4')) flags.push('us', 'us'); if (ids.includes('halloween')) flags.push('nv', 'nv'); if (ids.includes('basque')) flags.push('ik', 'ik');
  const poles = []; flags.slice(0, 2).forEach((f, k) => { const s = k ? 1 : -1; const pole = new THREE.Mesh(new THREE.CylinderGeometry(.012, .015, 1.4, 6), new THREE.MeshStandardMaterial({ color: '#d8d8d8', metalness: .6 })); pole.position.set(s * .66, 2.42, 1.9); d.add(pole);
    const geo = new THREE.PlaneGeometry(.62, .38, 8, 1); geo.translate(.31, 0, 0); const fm = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: flagTex(f), side: THREE.DoubleSide, roughness: .8 })); fm.position.set(s * .66, 2.92, 1.9); fm.rotation.y = Math.PI / 2; d.add(fm); poles.push(fm); });
  if (poles.length) { const prev = out.update; out.update = (t, v) => { prev(t); poles.forEach((p, k) => { const pa = p.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i); pa.setZ(i, Math.sin(x * 9 - t * (6 + v * .3) + k) * .06 * (x / .62)); } pa.needsUpdate = true; }); }; }
  return out; }
