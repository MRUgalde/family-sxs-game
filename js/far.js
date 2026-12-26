// The last run: built only when it is opened. Everything here is placed along the road the world builder lays out.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as MD from './models.js?v=20261226-1033';

const C = h => new THREE.Color(h), M = o => new THREE.MeshStandardMaterial(o);
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, z, o = 3) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x * f, z * f); n += a; a *= .5; f *= 2.03; } return s / n; };
const lcg = seed => { let q = seed % 2147483647 || 1; return () => (q = q * 16807 % 2147483647) / 2147483647; };
const dec = s => decodeURIComponent(escape(atob(s)));
function tex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export const XB = 7000;   // where the far stretch is laid out, well out of sight of Gerlach
export const T = { id: 'xh', name: dec('V2VsY29tZSBIb21l'), len: 6500, seed: 131, side: 1, hills: .55, fork: 'N', far: true, diff: .55, leisure: true };
export const NAMES = { a: dec('WUVMTE9XU1RPTkU='), b: dec('TkFUSU9OQUwgUEFSSw=='), c: dec('V2VsY29tZSB0bw=='), d: dec('TU9OVEFOQQ=='), e: dec('V2VsY29tZSBIb21l') };
export const BADGE = { id: 'xhome', name: NAMES.e, field: '#24476e', icon: 'hearth', secret: true, hint: dec('VGFrZSB0aGUgbG9uZyB3YXkgaG9tZS4=') };
export const SPOT = { id: 'xspot', name: dec('TGFtYXIgTG9va291dA=='), field: '#2f5a33', icon: 'paw', hint: dec('T3V0IGluIExhbWFyIFZhbGxleSwgc3BvdCBhIGJlYXIgY3ViIGFuZCBhIHdvbGYgb24gdGhlIHNhbWUgcnVuLg==') };
export const FAITH = { id: 'xfaith', name: dec('T2xkIEZhaXRoZnVs'), field: '#6b4a2e', icon: 'geyser', hint: dec('UHVsbCBvdmVyIGJ5IHRoZSBiaWcgZ2V5c2VyIGFuZCBob25rLg==') };
export const RANCH = { ...T, id: 'xr', name: dec('VGhlIFJhbmNo'), roam: true };
export const NOTE = dec('UGljayB0aGUgcmFuY2ggZnJvbSB5b3VyIGxpc3QgYW55dGltZSB0byBjb21lIGJhY2sgYW5kIGxvb2sgYXJvdW5kLg==');
// the family's brand on the gate board (Michael's pick, Dec 22): a U lying on its side, a quarter circle standing beside it
const BRAND = ['M104 64 H70 Q36 64 36 100 Q36 136 70 136 H104', 'M146 40 A85 85 0 0 1 146 160'];
export const PORTAL_Z = -186;   // the car goes through here and comes out at the start of the far stretch

// a line that follows the road at an offset (the rivers), with a quick nearest-point lookup
function line(P, s0, s1, lat, step = 4) { const X = [], Z = [], Y = [], S = [];
  for (let s = s0; s <= s1; s += step) { const i = P.atS(s), a = P.PH[i], q = lat(s); X.push(P.PX[i] + Math.cos(a) * q); Z.push(P.PZ[i] + Math.sin(a) * q); Y.push(P.PY[i]); S.push(s); }
  const CL = 32, grid = new Map(), key = (a, b) => a * 73856093 ^ b * 19349663; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let k = 0; k < X.length; k++) { const kk = key(Math.floor(X[k] / CL), Math.floor(Z[k] / CL)); let a = grid.get(kk); if (!a) grid.set(kk, a = []); a.push(k); x0 = Math.min(x0, X[k]); x1 = Math.max(x1, X[k]); z0 = Math.min(z0, Z[k]); z1 = Math.max(z1, Z[k]); }
  const L = { X, Z, Y, S, s0, s1, x0, x1, z0, z1,
    near(x, z, reach) { if (x < x0 - reach || x > x1 + reach || z < z0 - reach || z > z1 + reach) return null; const r = Math.ceil(reach / CL), cx = Math.floor(x / CL), cz = Math.floor(z / CL); let best = -1, bd = 1e12;
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const arr = grid.get(key(cx + a, cz + b)); if (!arr) continue; for (const k of arr) { const d = (X[k] - x) ** 2 + (Z[k] - z) ** 2; if (d < bd) { bd = d; best = k; } } }
      if (best < 0) return null; const d = Math.sqrt(bd); return d > reach ? null : { k: best, d, s: S[best] }; } };
  return L; }

// ---------- layout: what lies where along the far stretch (distances from where it starts) ----------
export function init(P) {
  const b0 = P.PS[P.JB], S = b => b0 + b, L = P.L;
  const at = (b, lat) => { const i = P.atS(S(b)), a = P.PH[i]; return { x: P.PX[i] + Math.cos(a) * lat, z: P.PZ[i] + Math.sin(a) * lat, y: P.PY[i], head: a, i }; };
  const F = { b0, S, at };
  F.signB = 290;   // ahead of you as the steam thins (review, Dec 25)
  // the geyser basin: flat white sinter ground, the big geyser on the left, the big rainbow hot spring on the right
  F.basin = [460, 700, 930, 1160, 1330].map(b => ({ ...at(b, 0), r: 175 }));
  // Batch 22: the steam clears onto the white basin right where you come out, hot springs on both sides by the park sign
  F.basin.unshift(...[30, 190, 330].map(b => ({ ...at(b, 0), r: 165 })));
  F.cone = at(760, -46); F.pull = at(762, -8.5); F.prism = { ...at(1150, 82), r: 44 };
  { const pr = lcg(901); F.pools = []; for (let k = 0; k < 9; k++) { const b = 420 + pr() * 940, sd = pr() < .5 ? -1 : 1, lat = sd * (26 + pr() * 90); const p = at(b, lat);
      if (Math.hypot(p.x - F.cone.x, p.z - F.cone.z) < 30 || Math.hypot(p.x - F.prism.x, p.z - F.prism.z) < F.prism.r + 20) continue; F.pools.push({ ...p, r: 2.6 + pr() * 3.6, hue: pr() }); } }
  // hot springs right beside the road through the white basin (Michael, Dec 22, his two photos): deep blue pools and green ones with
  // yellow-orange edges, crusty white rims, orange runoff draining away from the road, steam rising
  { const pr = lcg(5507); let b = 360, sd = pr() < .5 ? -1 : 1; while (b < 1360) { const r = 3 + pr() * 3.4, lat = sd * (3.5 + r * 1.35 + 1.5 + pr() * 5), p = at(b, lat);
      if (Math.hypot(p.x - F.cone.x, p.z - F.cone.z) > 26 && Math.hypot(p.x - F.prism.x, p.z - F.prism.z) > F.prism.r + 12) F.pools.push({ ...p, y: P.PY[p.i], r, hue: pr(), rs: true, kind: pr() < .58 ? 'blue' : 'green', side: sd, run: pr() < .65, seed: Math.floor(pr() * 1e6) });
      b += 36 + pr() * 28; sd = pr() < .72 ? -sd : sd; } }
  // the springs the steam comes from, right at the way out: steaming pools close on both sides, clear of the park sign
  { const pr = lcg(2212), sg = at(F.signB, 11.5); for (const [b, sd] of [[18, -1], [34, 1], [62, -1], [78, 1], [104, -1], [150, 1], [172, -1], [205, 1], [228, -1], [262, 1], [290, -1], [322, 1]]) { const r = 3 + pr() * 3, lat = sd * (3.5 + r * 1.35 + 1.5 + pr() * 4), p = at(b, lat);
      if (Math.hypot(p.x - sg.x, p.z - sg.z) < r * 2.5 + 9) continue; F.pools.push({ ...p, y: P.PY[p.i], r, hue: pr(), rs: true, kind: pr() < .55 ? 'blue' : 'green', side: sd, run: pr() < .6, seed: Math.floor(pr() * 1e6), ex: 1 }); } }
  // the river valley, then the meadows, then the wide valley
  F.river = line(P, S(1420), S(2380), s => -(50 + 20 * Math.sin((s - b0) * .006)));
  // the meadows (Michael, Dec 22, his four photos): rolling bright green grass, dark pine groves at the edges, rail and wire fences,
  // big snowcapped peaks behind. mq(x, z) gives how far along and how far off the road a spot is, from a coarse grid made once.
  { const MB0 = 2300, MB1 = 3560, px = [], pz = [], pb = []; for (let b = MB0; b <= MB1; b += 10) { const q = at(b, 0); px.push(q.x); pz.push(q.z); pb.push(b); }
    let x0 = Math.min(...px) - 3600, x1 = Math.max(...px) + 3600, z0 = Math.min(...pz) - 3600, z1 = Math.max(...pz) + 3600; const CS = 40, NXg = Math.ceil((x1 - x0) / CS) + 1, NZg = Math.ceil((z1 - z0) / CS) + 1;
    const GB = new Float32Array(NXg * NZg), GD = new Float32Array(NXg * NZg);
    // coarse pass: every 4th cell finds its nearest road point by brute force; the cells between take the nearest of those
    for (let j = 0; j < NZg; j++) for (let i = 0; i < NXg; i++) { const x = x0 + i * CS, z = z0 + j * CS; let bd = 1e18, bk = 0; for (let k = 0; k < px.length; k += (i % 4 || j % 4) ? 6 : 1) { const d = (px[k] - x) ** 2 + (pz[k] - z) ** 2; if (d < bd) { bd = d; bk = k; } }
      if (i % 4 || j % 4) for (let k = Math.max(0, bk - 6); k < Math.min(px.length, bk + 7); k++) { const d = (px[k] - x) ** 2 + (pz[k] - z) ** 2; if (d < bd) { bd = d; bk = k; } }
      GB[j * NXg + i] = pb[bk]; GD[j * NXg + i] = Math.sqrt(bd); }
    F.mq = (x, z) => { const i = Math.round((x - x0) / CS), j = Math.round((z - z0) / CS); if (i < 0 || j < 0 || i >= NXg || j >= NZg) return null; const k = j * NXg + i; return { b: GB[k], d: GD[k] }; };
    F.meadW = b => ss(2340, 2470, b) * (1 - ss(3390, 3520, b)); }
  F.vly = line(P, S(3460), S(4540), s => 72 + 34 * Math.sin((s - b0) * .005 + 1));
  F.terr = { ...at(4760, -118), r: 150 };
  // the home place at the end: the General stops in front of the house; the pond is on the right
  { const i = P.atS(L + 14), a = P.PH[i], fx = Math.sin(a), fz = -Math.cos(a), rx = Math.cos(a), rz = Math.sin(a), x = P.PX[i], z = P.PZ[i];
    F.home = { i, x, z, y: P.PY[i], fx, fz, rx, rz, a, P: (f, r) => ({ x: x + fx * f + rx * r, z: z + fz * f + rz * r }) };
    const pc = F.home.P(-4, 36); F.pond = { x: pc.x, z: pc.z, fx, fz, rx, rz, A: 21, B: 13, y: P.PY[i] }; }
  F.pondE = (x, z) => { const p = F.pond, dx = x - p.x, dz = z - p.z, u = (dx * p.fx + dz * p.fz) / p.A, v = (dx * p.rx + dz * p.rz) / p.B; return u * u + v * v; };
  F.region = (x, z, n) => { const s = n ? P.PS[n.i] - b0 : -1; return s; };

  // the springs sit at the height the ground already has where they are (Michael, Batch 11: some floated on raised shelves and the
  // General sank beside them). Measured once, from the same ground with the springs left out, so every caller gets the same answer.
  F.levels = base => { if (F._lv || F._np) return; F._np = true; for (const p of [F.prism, ...F.pools]) p.y = base(p.x, p.z); F._np = false; F._lv = true; };
  F.ground = (x, z, h, n, base) => { if (base && !F._lv && !F._np) F.levels(base);
    if (x < XB * .5) return h;
    // geyser basin: nearly flat around the road
    for (const c of F.basin) { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r) { const w = 1 - ss(c.r * .55, c.r, d); h = h * (1 - w) + (c.y + (h - c.y) * .1) * w; } }
    if (!F._np) { const p = F.prism, d = Math.hypot(x - p.x, z - p.z); if (d < p.r + 30) { const w = 1 - ss(p.r + 4, p.r + 30, d); h = h * (1 - w) + p.y * w; if (d < p.r) h = p.y; } }
    // hot springs: the ground is laid flat under the whole spring and its colored mats (Batch 11), with no hollow the drawn ground can't follow
    if (!F._np) for (const p of F.pools) { const d = Math.hypot(x - p.x, z - p.z), r0 = p.rs ? p.r * 2.5 : p.r * 1.4, r1 = r0 + 7; if (d < r1) { const w = 1 - ss(r0, r1, d); h = h * (1 - w) + p.y * w; } }
    { const c = F.cone, d = Math.hypot(x - c.x, z - c.z); if (d < 20) h = Math.max(h, c.y + 3.8 * Math.pow(1 - ss(0, 18, d), 1.3) + (fbm(x * .6, z * .6, 2) - .5) * .3 * (1 - d / 16)); }
    // rivers: a channel below the banks
    // the banks wander in and out, with coves and points and lumpy ground at the water's edge, not two straight lines (Batch 15)
    for (const R of [F.river, F.vly]) { const q = R.near(x, z, 36); if (q) { const bed = R.Y[q.k] - 2.4, wf = .6 + fbm(x * .03 + 5, z * .03 - 3, 3) * .9; h = Math.min(h, bed + (h - bed) * ss(3.6 * wf, 21 * wf, q.d));
      h += (fbm(x * .055, z * .055 + 9, 2) - .5) * 1.6 * ss(1.5, 5, q.d) * (1 - ss(14, 30, q.d)); } }
    // the meadows: long rolling swells of grass, the road kept on easy ground
    { const q = F.mq(x, z); if (q && q.d < 1400) { const w = F.meadW(q.b); if (w > 0) { const sw = (fbm(x * .0042 + 11, z * .0042, 3) - .42) * 34 + (fbm(x * .013, z * .013 + 5, 2) - .5) * 7; h += sw * w * ss(18, 90, q.d) + w * ss(160, 1100, q.d) * 40; } } }
    // the terraces hill
    { const t = F.terr, d = Math.hypot(x - t.x, z - t.z); if (d < t.r) h += 30 * Math.pow(1 - ss(20, t.r, d), 1.6); }
    // the pond at the home place
    { const e = F.pondE(x, z); if (e < 1.5) { const bot = F.pond.y - 1.8; h = Math.min(h, bot + (h - bot) * ss(.7, 1.25, e)); } }
    return h; };

  const cGrass = C('#5e7838'), cGold = C('#a09a58'), cForest = C('#3f5130'), cSinter = C('#d9d6cb'), cMat = C('#b9703a'), cMat2 = C('#8f6a3e'), cGravel = C('#a08a6a'), cLawn = C('#5f8a3a'), tmp = new THREE.Color();
  const cMead = C('#5f9a31'), cMeadY = C('#9cbf45'), cMeadD = C('#3f6f27'), cTrav = C('#ece5d4'), cTravO = C('#c98d4c');
  F.color = (X, Z, Y, col, nr) => {
    const n1 = fbm(X * .012, Z * .012, 3), n2 = fbm(X * .05 + 7, Z * .05, 2);
    col.copy(cGrass).lerp(cGold, ss(.45, .75, n1) * .7).lerp(cForest, ss(.55, .8, fbm(X * .006 + 3, Z * .006, 2)) * .55);
    col.multiplyScalar(.88 + n2 * .24);
    // geyser basin
    let bw = 0; for (const c of F.basin) bw = Math.max(bw, 1 - ss(c.r * .5, c.r * .9, Math.hypot(X - c.x, Z - c.z)));
    if (bw > 0) { tmp.copy(cSinter).lerp(cMat2, ss(.55, .8, n2) * .5); col.lerp(tmp, bw * (.75 + n1 * .25)); }
    for (const p of [F.prism, ...F.pools]) { if (p.rs) continue; const d = Math.hypot(X - p.x, Z - p.z), r = p.r; if (d < r * 2.2) col.lerp(d < r * 1.5 ? cMat : cMat2, (1 - ss(r * 1.1, r * 2.2, d)) * (.6 + .4 * fbm(Math.atan2(Z - p.z, X - p.x) * 6, d * .2, 2))); }
    { const d = Math.hypot(X - F.cone.x, Z - F.cone.z); if (d < 22) col.lerp(cSinter, 1 - ss(10, 22, d)); }
    // a gravel pull-out beside the road facing the big geyser
    { const q = F.pull, d = Math.hypot(X - q.x, Z - q.z); if (d < 16) col.lerp(cGravel, (1 - ss(7, 13, d)) * .9); }
    // the meadows: bright spring green with yellow-green swales and darker hollows
    { const q = F.mq(X, Z); if (q && q.d < 1400) { const w = F.meadW(q.b); if (w > 0) { const n3 = fbm(X * .02 + 3, Z * .02, 3); tmp.copy(cMead).lerp(cMeadY, ss(.5, .75, n1) * .75).lerp(cMeadD, ss(.55, .8, n3) * .45).multiplyScalar(.9 + n2 * .2); col.lerp(tmp, w * (nr ? ss(5, 9, nr.d) : 1)); } } }
    // the terraces: white and orange travertine
    { const t = F.terr, d = Math.hypot(X - t.x, Z - t.z); if (d < t.r * .8) { tmp.copy(cTrav).lerp(cTravO, ss(.5, .75, fbm(X * .08, Z * .08, 2))); col.lerp(tmp, (1 - ss(t.r * .45, t.r * .8, d)) * .9); } }
    // the home place: a mowed lawn, a gravel yard in front of the house
    { const H = F.home, dx = X - H.x, dz = Z - H.z, f = dx * H.fx + dz * H.fz, r = dx * H.rx + dz * H.rz;
      if (f > -30 && f < 110 && Math.abs(r) < 120) { const lw = (1 - ss(70, 95, Math.hypot(f - 30, r * .8))); col.lerp(cLawn, lw * .8);
        const gy = (1 - ss(10, 14, Math.abs(r - 0 * f))) * ss(-26, -18, f) * (1 - ss(22, 26, f)) + (1 - ss(14, 20, Math.hypot(f - 14, r + 14))) ; if (gy > 0) col.lerp(cGravel, Math.min(1, gy)); } }
    if (nr) col.lerp(cGravel, 1 - ss(3.5, 7.5, nr.d));
  };
  const fG = C('#2f4228'), fR = C('#6c6a66'), fS = C('#e6e9ec');
  F.farColor = (X, Z, Y, col) => { col.copy(fG).lerp(C('#4a5a36'), fbm(X * .002, Z * .002, 2) * .6).lerp(fR, ss(220, 380, Y) * .8).lerp(fS, ss(380, 520, Y) * .9); };
  // nothing tall rises straight ahead of the end of the road, so the falls stay in view
  { const e = P.atS(L + 200); F.endX = P.PX[e]; F.endZ = P.PZ[e]; }
  F.farY = (X, Z, Y) => { if (X < XB * .5) return Y;
    const dz = F.endZ - Z; if (dz < 300) return Y; const w = 1 - ss(900, 1900, Math.abs(X - F.endX) - dz * .05); return Y * (1 - w) + Math.min(Y, -8) * w; };
  F.build = (scene, api) => build(scene, api, F, P);
  return F;
}

// ---------- shared pieces ----------
let _soft = null;
function softTex() { return _soft || (_soft = tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })); }
function woodTex(base, grain, w = 512, h = 256, seed = 3) { const R = lcg(seed); return tex(w, h, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 220; k++) { const y = R() * H; g.strokeStyle = `rgba(${grain},${.08 + R() * .18})`; g.lineWidth = .6 + R() * 1.6; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * .02 + k) * 2 + (R() - .5) * 1.2); g.stroke(); }
  for (let k = 0; k < 6; k++) { const x = R() * W, y = R() * H; g.fillStyle = `rgba(${grain},.35)`; g.beginPath(); g.ellipse(x, y, 5 + R() * 5, 2.5 + R() * 2, 0, 0, 7); g.fill(); } }); }
function barkTex() { const R = lcg(77); return tex(128, 256, (g, W, H) => { g.fillStyle = '#7a6550'; g.fillRect(0, 0, W, H); for (let k = 0; k < 160; k++) { const x = R() * W; g.strokeStyle = `rgba(${R() < .5 ? '50,38,28' : '150,130,104'},${.25 + R() * .35})`; g.lineWidth = 1 + R() * 3; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= H; y += 12) g.lineTo(x + (R() - .5) * 5, y); g.stroke(); }
  for (let k = 0; k < 40; k++) { g.fillStyle = 'rgba(214,196,160,.5)'; g.fillRect(R() * W, R() * H, 3 + R() * 10, 2 + R() * 4); } }); }
const add = (par, mesh, x = 0, y = 0, z = 0, cast = true) => { mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; par.add(mesh); return mesh; };

// Old Faithful's water (Michael, Batch 15: "isn't erupting water. Only steam. The eruption needs to look more natural"): a column of
// white water that surges up in pulses, ragged at the edges, with spray falling back around it and the steam rolling off the top.
function buildJet(scene, x, y, z) { const g = new THREE.Group(); g.position.set(x, y - .3, z);  g.visible = false; /* y is the real ground at the vent, the top of the cone: the narrow end sits in the vent */ scene.add(g); const U = { t: { value: 0 }, h: { value: 0 }, a: { value: 0 } };
  const mk = (r0, r1, op, sp) => { const geo = new THREE.CylinderGeometry(r1, r0, 1, 28, 16, true); geo.translate(0, .5, 0);
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, op: { value: op }, sp: { value: sp } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `uniform float t, h; varying vec2 vU; varying float vY;
        void main(){ vU = uv; vec3 p = position; float y = p.y; float wob = sin(y * 6. + t * 3.1 + atan(p.z, p.x) * 3.) * .12 + sin(y * 13. - t * 5.) * .06;
          p.xz *= (1. + wob * y) * (.75 + y * .9); p.y = y * h; p.x += sin(t * .7 + y * 2.) * y * .9; vY = y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform float t, a, op, sp; varying vec2 vU; varying float vY;
        float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }
        void main(){ vec2 q = vec2(vU.x * 14., vY * 6. - t * sp); float s = n(q) * .6 + n(q * 2.3 + 7.) * .4; float streak = smoothstep(.35, .8, s);
          vec3 col = mix(vec3(.80,.86,.9), vec3(1.), streak); float al = op * a * (.45 + .55 * s) * smoothstep(0., .012, vY) * (1. - smoothstep(.62, 1., vY + (s - .5) * .25));
          gl_FragColor = vec4(col, al); }` }); const o = new THREE.Mesh(geo, m); o.renderOrder = 6; o.frustumCulled = false; g.add(o); return o; };
  mk(.55, 1.5, .95, 9); mk(.9, 2.6, .5, 6.5); mk(1.4, 3.8, .22, 4.5);
  // spray: drops thrown off the column that arc out and fall back
  const N = 900, pos = new Float32Array(N * 3).fill(-9999), vel = new Float32Array(N * 3), age = new Float32Array(N).fill(99); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dot = tex(32, 32, c => { const r = c.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(240,248,255,.55)'); r.addColorStop(1, 'rgba(240,248,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 32, 32); });
  const pm = new THREE.PointsMaterial({ map: dot, size: .42, transparent: true, depthWrite: false, opacity: .62, color: '#f4f8fb' }); const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; pts.renderOrder = 6; g.add(pts); let i0 = 0, acc = 0;
  return { g, update(t, k, dt) { g.visible = k > .01; if (!g.visible) return; const H = k * (27 + 7 * Math.sin(t * 1.6) + 3.5 * Math.sin(t * 4.1 + 1) + 2 * Math.sin(t * 9.3)); U.t.value = t; U.h.value = Math.max(.5, H); U.a.value = Math.min(1, k * 1.4);
      acc += dt * 260 * k; while (acc > 1) { acc -= 1; const j = i0++ % N, yy = H * (.35 + Math.random() * .6), a = Math.random() * 6.28, r = .6 + Math.random() * 1.2; pos[j * 3] = Math.cos(a) * r; pos[j * 3 + 1] = yy; pos[j * 3 + 2] = Math.sin(a) * r;
        const out = 2 + Math.random() * 4; vel[j * 3] = Math.cos(a) * out; vel[j * 3 + 1] = 2 + Math.random() * 6; vel[j * 3 + 2] = Math.sin(a) * out; age[j] = 0; }
      for (let j = 0; j < N; j++) { if (age[j] > 6) continue; age[j] += dt; vel[j * 3 + 1] -= 9.8 * dt; pos[j * 3] += vel[j * 3] * dt; pos[j * 3 + 1] += vel[j * 3 + 1] * dt; pos[j * 3 + 2] += vel[j * 3 + 2] * dt; if (pos[j * 3 + 1] < -Math.min(3.8, Math.hypot(pos[j * 3], pos[j * 3 + 2]) * .3)) { age[j] = 99; pos[j * 3 + 1] = -9999; } }
      geo.attributes.position.needsUpdate = true; } }; }
// steam: one cloud of soft puffs for the whole stretch (one draw call), fed by vents, pools and the geyser
function steamSystem(scene) { const NP = 2400, pos = new Float32Array(NP * 3).fill(-9999), size = new Float32Array(NP), alpha = new Float32Array(NP), vel = new Float32Array(NP * 3), age = new Float32Array(NP).fill(99), life = new Float32Array(NP).fill(1), grow = new Float32Array(NP);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('sz', new THREE.BufferAttribute(size, 1)); geo.setAttribute('al', new THREE.BufferAttribute(alpha, 1));
  const U = { map: { value: softTex() }, scale: { value: 800 }, tint: { value: new THREE.Color('#ffffff') } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute float sz; attribute float al; uniform float scale; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv; gl_PointSize = min(900., sz * scale / -mv.z); vA = al * (1. - smoothstep(1200., 2500., -mv.z)); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tint; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(tint, t.a * vA); if (gl_FragColor.a < .01) discard; }` });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.userData.noCull = true; pts.renderOrder = 5; scene.add(pts); let next = 0;   // world-space puffs: never dropped by distance (the geyser went missing on the drive, Michael Dec 22)
  const S = { U, emit(x, y, z, vx, vy, vz, sz, lf, gr = 1.6, a = .5) { const i = next; next = (next + 1) % NP; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; size[i] = sz; age[i] = 0; life[i] = lf; grow[i] = gr; alpha[i] = 0; S.amax[i] = a; },
    amax: new Float32Array(NP), wind: [.6, .2],
    update(dt) { for (let i = 0; i < NP; i++) { if (age[i] >= life[i]) { if (age[i] < 90) { age[i] = 99; pos[i * 3 + 1] = -9999; alpha[i] = 0; } continue; } age[i] += dt; const u = age[i] / life[i];
        pos[i * 3] += (vel[i * 3] + S.wind[0]) * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += (vel[i * 3 + 2] + S.wind[1]) * dt; vel[i * 3 + 1] *= Math.pow(.6, dt); vel[i * 3] *= Math.pow(.7, dt); vel[i * 3 + 2] *= Math.pow(.7, dt);
        size[i] += grow[i] * dt; alpha[i] = S.amax[i] * Math.min(1, u * 6) * (1 - u); }
      geo.attributes.position.needsUpdate = geo.attributes.sz.needsUpdate = geo.attributes.al.needsUpdate = true; } };
  return S; }

// ---------- the whiteout at the Y (Batch 22, Michael's pick; it replaces the wormhole) ----------
// A wall of playa dust stands on the horizon in the low sun once you start rolling out of Gerlach, rolls toward you and swallows
// the General near the Y. The game moves the General to the far stretch while nothing outside can be seen; the dust turns white
// and becomes hot spring steam, which thins to show the springs and the park sign.
function dustWallMat(seed) { return new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: 0 }, base: { value: new THREE.Color('#b9a084') }, shade: { value: new THREE.Color('#86725c') }, lit: { value: new THREE.Color('#f2d3a0') } },
  transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `varying vec2 vUv; uniform float t, a; uniform vec3 base, shade, lit;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
    float fb(vec2 p){ float s = 0., q = .5; for (int i = 0; i < 5; i++){ s += q * n(p); p *= 2.03; q *= .5; } return s; }
    void main(){ vec2 p = vUv; float sd = ${seed.toFixed(1)};
      float b1 = fb(vec2(p.x * 10. + t * .04 + sd, p.y * 3.2 - t * .1)), b2 = fb(vec2(p.x * 26. - t * .07 + sd, p.y * 8. - t * .22));
      float top = .5 + .38 * fb(vec2(p.x * 3.4 + sd + t * .02, sd + t * .03));
      float body = smoothstep(top + .02, top - .2, p.y + (b2 - .5) * .14);
      float ends = smoothstep(0., .16, p.x) * smoothstep(1., .84, p.x);
      float al = body * ends * (.72 + .28 * b1) * a * smoothstep(0., .2, p.y);   // soft foot, no hard line where it meets the ground
      float sunlit = smoothstep(.25, .95, p.y / max(top, .2)) * (.55 + .45 * b2);
      vec3 col = mix(shade, base, b1 * 1.2); col = mix(col, lit, sunlit * .65);
      gl_FragColor = vec4(col, al); }` }); }
function buildDustWall(scene, api, layers = [[0, 95, 1, .95], [-35, 125, 2, .8], [-90, 160, 3, .65]]) { const g = new THREE.Group(); scene.add(g); g.userData.keep = true; g.visible = false;
  const parts = layers.map(([dz, hgt, seed, op], k) => { const m = dustWallMat(seed); const p = new THREE.Mesh(new THREE.PlaneGeometry(1100, hgt), m); p.position.set(0, hgt / 2 - 8, dz); p.renderOrder = 6 - k; p.frustumCulled = false; g.add(p); return { p, m, op }; });
  // a warm haze along its foot where it meets the ground
  const foot = new THREE.Mesh(new THREE.PlaneGeometry(1100, 40), new THREE.MeshBasicMaterial({ map: softTex(), color: '#e8c08a', transparent: true, opacity: 0, depthWrite: false, fog: false })); foot.position.set(0, 6, 8); foot.renderOrder = 7; g.add(foot);
  return { g, update(t, a, x, z, y) { g.visible = a > .003; if (!g.visible) return; g.position.set(x, y, z); for (const q of parts) { q.m.uniforms.t.value = t; q.m.uniforms.a.value = a * q.op; } foot.material.opacity = .14 * a; } }; }


// ---------- signs ----------
function routed(g, text, x, y, size, font = 'Georgia, "Times New Roman", serif', spacing = 0, maxW = 0) { g.textAlign = 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = spacing + 'px'; g.font = `700 ${size}px ${font}`;
  if (maxW) while (g.measureText(text).width > maxW && size > 20) { size -= 4; g.font = `700 ${size}px ${font}`; }
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(text, x + size * .03, y + size * .04); g.fillStyle = '#2a1a10'; g.fillText(text, x - size * .015, y - size * .02); g.fillStyle = '#f4efe4'; g.fillText(text, x, y); }
function medallion(g, cx, cy, R) { // a round carved and painted picture of the falls in the yellow canyon
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
  const sky = g.createLinearGradient(0, cy - R, 0, cy); sky.addColorStop(0, '#5f9bd4'); sky.addColorStop(1, '#bcd8ec'); g.fillStyle = sky; g.fillRect(cx - R, cy - R, R * 2, R * 2);
  g.fillStyle = '#2f4a2c'; g.beginPath(); g.moveTo(cx - R, cy - R * .18); for (let k = 0; k <= 20; k++) { const x = cx - R + k * R / 10; g.lineTo(x, cy - R * .2 - (k % 2 ? R * .1 : 0)); } g.lineTo(cx + R, cy + R); g.lineTo(cx - R, cy + R); g.fill();
  const wall = (side) => { g.beginPath(); g.moveTo(cx + side * R, cy - R * .12); g.quadraticCurveTo(cx + side * R * .35, cy - R * .05, cx + side * R * .12, cy + R * .1); g.lineTo(cx + side * R * .08, cy + R); g.lineTo(cx + side * R, cy + R); g.closePath();
    const gr = g.createLinearGradient(cx + side * R, 0, cx, 0); gr.addColorStop(0, '#c98a32'); gr.addColorStop(.5, '#e7c25c'); gr.addColorStop(1, '#f0dc9a'); g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(160,90,40,.55)'; g.lineWidth = R * .02; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(cx + side * R, cy - R * .05 + k * R * .17); g.quadraticCurveTo(cx + side * R * .4, cy + k * R * .16, cx + side * R * .1, cy + R * .05 + k * R * .16); g.stroke(); } };
  wall(-1); wall(1);
  const fw = R * .09; const fg = g.createLinearGradient(cx - fw, 0, cx + fw, 0); fg.addColorStop(0, '#dfeef2'); fg.addColorStop(.5, '#ffffff'); fg.addColorStop(1, '#d4e6ec'); g.fillStyle = fg; g.fillRect(cx - fw, cy - R * .02, fw * 2, R * .62);
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(cx, cy + R * .62, R * .26, R * .12, 0, 0, 7); g.fill(); g.fillStyle = '#3f7d73'; g.fillRect(cx - R * .1, cy + R * .7, R * .2, R * .4);
  g.restore();
  g.lineWidth = R * .12; g.strokeStyle = '#3a2416'; g.beginPath(); g.arc(cx, cy, R * .97, 0, 7); g.stroke(); g.lineWidth = R * .035; g.strokeStyle = '#a87a4e'; g.beginPath(); g.arc(cx, cy, R * .9, 0, 7); g.stroke(); }
function buildParkSign(api) { const g = new THREE.Group();
  const face = tex(2048, 560, (c, W, H) => { const R = lcg(19); const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#4a3020'); gr.addColorStop(1, '#3a2416'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, k * H / 7, W, 3); }   // boards
      for (let k = 0; k < 500; k++) { const y = R() * H; c.strokeStyle = `rgba(${R() < .5 ? '20,10,4' : '110,74,46'},${.1 + R() * .2})`; c.lineWidth = .6 + R() * 1.4; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 24) c.lineTo(x, y + Math.sin(x * .01 + k) * 3); c.stroke(); }
      medallion(c, 300, H / 2, 220);
      routed(c, NAMES.a, 1270, 218, 230, undefined, 10, 1380); routed(c, NAMES.b, 1270, 420, 120, undefined, 24, 1100);
      c.strokeStyle = 'rgba(244,239,228,.8)'; c.lineWidth = 6; c.strokeRect(40, 36, W - 80, H - 72); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3; c.strokeRect(46, 42, W - 92, H - 84); });
  const BW = 9.6, BH = 2.62; const side = M({ color: '#3a2416', roughness: .85 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, .24), [side, side, side, side, M({ map: face, roughness: .62 }), side]); add(g, board, 0, 2.55, 0);
  const bark = barkTex(); bark.wrapS = bark.wrapT = THREE.RepeatWrapping; const logM = M({ map: bark, roughness: .95, color: '#c8b8a2' }); const endM = M({ color: '#c9a77c', roughness: .9 });
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.34, .4, 4.9, 14), [logM, endM, endM]); add(g, p, sx * (BW / 2 + .32), 2.45, 0); }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(.27, .29, BW + 2.4, 14), [logM, endM, endM]); top.rotation.z = Math.PI / 2; add(g, top, 0, 4.12, 0);
  const low = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, BW + .9, 12), [logM, endM, endM]); low.rotation.z = Math.PI / 2; add(g, low, 0, 1.1, 0);
  // river rock piled at the foot of each post and along the base
  const rg = api.boulderGeo(), rm = M({ color: '#ffffff', roughness: .9 }); const R = lcg(41), n = 34, inst = new THREE.InstancedMesh(rg, rm, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  for (let k = 0; k < n; k++) { const at = k < 20 ? (k % 2 ? -1 : 1) * (BW / 2 + .3) + (R() - .5) * 1.6 : (R() - .5) * BW; const r = k < 20 ? .35 + R() * .3 : .22 + R() * .2; p.set(at, r * .3 + (k < 20 && k % 4 > 1 ? r * .7 : 0), (R() - .5) * 1.2); s.set(r * 1.2, r * .8, r); q.setFromEuler(new THREE.Euler(R(), R() * 6, R())); m.compose(p, q, s); inst.setMatrixAt(k, m); col.set(['#8b847a', '#6f6a63', '#a29a8c', '#7d6e5e'][k % 4]); inst.setColorAt(k, col); }
  inst.castShadow = true; g.add(inst);
  return g; }
function lineShape() { // the state outline, simplified, about 6 m wide
  const P = [[0, 1], [1, 1], [1, .08], [.6, .04], [.46, -.05], [.36, .02], [.31, 0], [.27, .1], [.2, .17], [.17, .3], [.12, .38], [.13, .5], [.07, .55], [.04, .7], [0, .74]];
  return P.map(([x, y]) => new THREE.Vector2((x - .5) * 6.2, (y - .5) * 3.6)); }
function buildLineSign() { const g = new THREE.Group(); const shp = new THREE.Shape(lineShape());
  const faceT = tex(1536, 900, (c, W, H) => { c.fillStyle = '#1d4c9c'; c.fillRect(0, 0, W, H); const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.15)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      const cx = W * .3, cy = H * .5, R = H * .27; c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip(); const s = c.createLinearGradient(0, cy - R, 0, cy + R); s.addColorStop(0, '#f0a65a'); s.addColorStop(.5, '#ffd9a0'); s.addColorStop(1, '#ffe9c8'); c.fillStyle = s; c.fillRect(cx - R, cy - R, R * 2, R * 2);
      c.fillStyle = '#4a5f86'; c.beginPath(); c.moveTo(cx - R, cy + R * .2); c.lineTo(cx - R * .45, cy - R * .45); c.lineTo(cx - R * .1, cy - R * .05); c.lineTo(cx + R * .25, cy - R * .6); c.lineTo(cx + R, cy + R * .1); c.lineTo(cx + R, cy + R); c.lineTo(cx - R, cy + R); c.fill();
      c.fillStyle = '#eef2f6'; c.beginPath(); c.moveTo(cx - R * .55, cy - R * .33); c.lineTo(cx - R * .45, cy - R * .45); c.lineTo(cx - R * .33, cy - R * .3); c.fill(); c.beginPath(); c.moveTo(cx + R * .12, cy - R * .45); c.lineTo(cx + R * .25, cy - R * .6); c.lineTo(cx + R * .4, cy - R * .42); c.fill();
      c.fillStyle = '#2d4a2a'; c.fillRect(cx - R, cy + R * .45, R * 2, R); c.restore(); c.lineWidth = 10; c.strokeStyle = '#f2d36b'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 700 92px Georgia, serif'; c.fillText(NAMES.c, W * .68, H * .36); c.font = '900 168px "Arial Black", Arial, sans-serif'; c.fillText(NAMES.d, W * .66, H * .6); });
  const fm = M({ map: faceT, roughness: .5, metalness: .1 }), em = M({ color: '#e9ecef', roughness: .4, metalness: .4 });
  const geo = new THREE.ExtrudeGeometry(shp, { depth: .1, bevelEnabled: true, bevelThickness: .03, bevelSize: .06, bevelSegments: 2 });
  { const pa = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, pa.getX(i) / 6.2 + .5, pa.getY(i) / 3.6 + .5); }
  const face = new THREE.Mesh(geo, [fm, em]); add(g, face, 0, 3.6, 0);
  const pm = M({ color: '#7b8087', roughness: .5, metalness: .6 }); for (const sx of [-1.7, 1.7]) add(g, new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, 4.4, 10), pm), sx, 2.2, -.12);
  return g; }

// ---------- trees: lodgepole pines, standing dead snags ----------
function forest(scene, api, F, P) { const R = lcg(2027); const spots = [];
  const ok = (x, z) => { if (x < XB * .5) return false;   // never back by Gerlach: the lead-in to the swirl looks like any other run (Batch 12)
    const n = api.nearest(x, z, 3); if (n && n.d < 10) return false; for (const Lr of [F.river, F.vly]) { const q = Lr.near(x, z, 14); if (q) return false; }
    for (const p of [F.prism, ...F.pools]) if (Math.hypot(x - p.x, z - p.z) < p.r + 10) return false; if (Math.hypot(x - F.cone.x, z - F.cone.z) < 34) return false;
    const H = F.home, dx = x - H.x, dz = z - H.z, f = dx * H.fx + dz * H.fz, r = dx * H.rx + dz * H.rz; if (f > -40 && f < 130 && Math.abs(r) < 120 && Math.hypot(f - 30, r * .85) < 105) return false; if (F.pondE(x, z) < 2) return false; return true; };
  const dens = (b, lat) => { const a = Math.abs(lat); if (b < 360) return .9 * ss(12, 30, a); if (b < 1380) return a < 150 ? .03 : .75; if (b < 2400) return .45 * ss(16, 40, a); if (b < 3440) { const w = F.meadW(b); const grove = ss(.5, .6, fbm(b * .007 + 2, lat * .01 + 7, 3)) * ss(45, 80, a) * 1.1 + ss(190, 260, a) * .85 + .012; return .75 * ss(14, 30, a) * (1 - w) + grove * w; } if (b < 4560) return a > 210 ? .35 : .025; if (b < 5300) return .35 * ss(20, 50, a); return .18 * ss(40, 80, a); };
  const B1 = P.L - F.b0 + 120; for (let b = -40; b < B1; b += 3) { for (const sd of [-1, 1]) for (let t = 0; t < 3; t++) { const lat = sd * (10 + Math.pow(R(), 1.3) * 280); if (R() > dens(b, lat)) continue; const p = F.at(b + (R() - .5) * 3, lat); p.x += (R() - .5) * 6; p.z += (R() - .5) * 6; if (!ok(p.x, p.z)) continue; spots.push(p); } }
  // lodgepole: a tall straight trunk, the crown in its upper half
  const crownG = (() => { const parts = []; const RR = lcg(5); for (let k = 0; k < 9; k++) { const y = 3.9 + k * 1.0, r = (1.65 - k * .14) * (.85 + RR() * .3); const q = new THREE.ConeGeometry(r, 2.3, 8, 1); q.rotateY(RR() * 3); q.translate((RR() - .5) * .25, y + 1, (RR() - .5) * .25); parts.push(q.toNonIndexed()); }
    const tip = new THREE.ConeGeometry(.45, 2.2, 6, 1); tip.translate(0, 13.2, 0); parts.push(tip.toNonIndexed()); const pos = []; for (const q of parts) pos.push(...q.attributes.position.array);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + (Math.sin(x * 7 + y * 3) + Math.cos(z * 6 - y * 2)) * .08; p.setXYZ(i, x * n, y, z * n); } g.computeVertexNormals(); return g; })();
  // a full fir/spruce shape for the groves (Batch 13: fuller pines, like his meadow photos): dense right down near the ground
  const crownF = (() => { const parts = []; const RR = lcg(11); for (let k = 0; k < 12; k++) { const y = 1.2 + k * .98, r = (2.5 - k * .19) * (.88 + RR() * .24); const q = new THREE.ConeGeometry(Math.max(.35, r), 2.5, 9, 1); q.rotateY(RR() * 3); q.translate((RR() - .5) * .2, y + 1.1, (RR() - .5) * .2); parts.push(q.toNonIndexed()); }
    const tip = new THREE.ConeGeometry(.4, 2, 6, 1); tip.translate(0, 13.9, 0); parts.push(tip.toNonIndexed()); const pos = []; for (const q of parts) pos.push(...q.attributes.position.array);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + (Math.sin(x * 5 + y * 3) + Math.cos(z * 4 - y * 2)) * .1; p.setXYZ(i, x * n, y - Math.hypot(x, z) * .18, z * n); } g.computeVertexNormals(); return g; })();
  const trunkG = new THREE.CylinderGeometry(.09, .2, 13.5, 6, 1); trunkG.translate(0, 6.75, 0);
  const crownM = M({ color: '#ffffff', roughness: .95 }), trunkM = M({ color: '#6f5d4c', roughness: 1 }), snagM = M({ color: '#9a948a', roughness: 1 });
  const CH = 500; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  for (let k0 = 0; k0 < spots.length; k0 += CH) { const part = spots.slice(k0, k0 + CH); const cr = new THREE.InstancedMesh(crownG, crownM, part.length), cf = new THREE.InstancedMesh(crownF, crownM, part.length), tr = new THREE.InstancedMesh(trunkG, trunkM, part.length), sn = new THREE.InstancedMesh(trunkG, snagM, part.length); let nc = 0, ns = 0, nf = 0, RF = lcg(k0 + 77);
    for (const sp of part) { const h = .75 + R() * .65, y = api.ground(sp.x, sp.z) - .2; q.setFromAxisAngle(up, R() * 6); p.set(sp.x, y, sp.z);
      if (R() < .05) { s.set(h * .9, h * (.6 + R() * .5), h * .9); m.compose(p, q, s); sn.setMatrixAt(ns++, m); continue; }
      s.set(h * (.85 + R() * .3), h, h * (.85 + R() * .3)); m.compose(p, q, s); col.set(R() < .5 ? '#2d4628' : R() < .5 ? '#34502c' : '#3c5532').multiplyScalar(.85 + R() * .25);
      if (RF() < .45) { col.multiplyScalar(.82); cf.setMatrixAt(nf, m); cf.setColorAt(nf, col); nf++; continue; }
      cr.setMatrixAt(nc, m); tr.setMatrixAt(nc, m); cr.setColorAt(nc, col); nc++; }
    for (const im of [cr, cf, tr, sn]) { im.count = im === sn ? ns : im === cf ? nf : nc; im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); } }
  F.treeSpots = spots; return spots.length; }

// ---------- the ground cover (Michael, Batch 13: "richer ground and trees", to match his meadow photos) ----------
// tufts of grass that sway in the wind, patches of wildflowers, round grey-green sage. Built in pieces along the road;
// only the pieces near the camera are drawn.
function meadowLife(scene, api, F, P) { const R = lcg(4242), CB = 140, chunks = new Map(), windU = { value: 0 };
  const H = F.home, yAt = (x, z) => (api.topY ? api.topY(x, z) : api.ground(x, z)) - .04;
  const clear = (x, z, pad) => { for (const p of [F.prism, ...F.pools]) if (Math.hypot(x - p.x, z - p.z) < (p.rs ? p.r * 2.6 : p.r + 3) + pad) return false;
    if (Math.hypot(x - F.cone.x, z - F.cone.z) < 24) return false; for (const Lr of [F.river, F.vly]) if (Lr.near(x, z, 9)) return false; if (F.pondE(x, z) < 1.7) return false;
    const dx = x - H.x, dz = z - H.z, f = dx * H.fx + dz * H.fz, r = dx * H.rx + dz * H.rz; if (Math.hypot(f - 30, r * .85) < 62) return false; return true; };
  const B1 = P.L - F.b0 - 20;
  const dens = b => b < 1400 ? 0 : b < 2380 ? .45 : b < 3460 ? .45 + .55 * F.meadW(b) : b < 4540 ? .85 : .6;
  const sway = mat => { mat.onBeforeCompile = sh => { sh.uniforms.uT = windU; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float hh = max(0., position.y); vec3 ip = vec3(0.);
      #ifdef USE_INSTANCING
      ip = vec3(instanceMatrix[3][0], 0., instanceMatrix[3][2]);
      #endif
      float wv = sin(uT * 1.7 + ip.x * .23 + ip.z * .17) * .6 + sin(uT * 2.9 + ip.x * .07 - ip.z * .11) * .4;
      transformed.x += wv * .2 * hh * hh; transformed.z += wv * .11 * hh * hh;`);
    // both faces lit as if facing the sky, so the back of a blade isn't dark
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize( vNormal );'); }; return mat; };
  const quads = (w, h, n) => { const parts = []; for (let k = 0; k < n; k++) { const q = new THREE.PlaneGeometry(w, h, 1, 2); q.translate(0, h / 2, 0); q.rotateY(k * Math.PI / n); parts.push(q.toNonIndexed()); }
    const g = new THREE.BufferGeometry(), pos = [], uv = [], nr = []; for (const q of parts) { pos.push(...q.attributes.position.array); uv.push(...q.attributes.uv.array); for (let i = 0; i < q.attributes.position.count; i++) nr.push(0, 1, 0); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); return g; };
  const grassT = tex(128, 128, (g, W, Hh) => { g.clearRect(0, 0, W, Hh); const RR = lcg(9); for (let k = 0; k < 46; k++) { const x0 = 10 + RR() * 108, lean = (RR() - .5) * 34, ht = 60 + RR() * 66, w0 = 2 + RR() * 2.6;
      const gr = g.createLinearGradient(0, Hh, 0, Hh - ht); gr.addColorStop(0, '#7f9e44'); gr.addColorStop(.5, '#a3c25c'); gr.addColorStop(1, RR() < .3 ? '#e0dc92' : '#cfe286'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(x0 - w0, Hh); g.quadraticCurveTo(x0 + lean * .3, Hh - ht * .55, x0 + lean, Hh - ht); g.quadraticCurveTo(x0 + lean * .3 + w0 * .4, Hh - ht * .55, x0 + w0, Hh); g.fill(); } });
  const flowerT = tex(128, 128, (g, W, Hh) => { g.clearRect(0, 0, W, Hh); const RR = lcg(21); const cols = ['#f3c623', '#f3c623', '#7b5cc4', '#8e6ad8', '#d8432f', '#f4f1e8'];
    for (let k = 0; k < 16; k++) { const x0 = 8 + RR() * 112, ht = 40 + RR() * 70, top = Hh - ht; g.strokeStyle = '#557a30'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x0, Hh); g.lineTo(x0 + (RR() - .5) * 10, top); g.stroke();
      const c = cols[Math.floor(RR() * cols.length)]; g.fillStyle = c; if (c === '#7b5cc4' || c === '#8e6ad8') for (let j = 0; j < 6; j++) { g.beginPath(); g.arc(x0 + (RR() - .5) * 4, top + j * 4, 3.2 - j * .3, 0, 7); g.fill(); }
      else { for (let j = 0; j < 6; j++) { const a = j * 1.047; g.beginPath(); g.ellipse(x0 + Math.cos(a) * 4.5, top + Math.sin(a) * 4.5, 3.6, 2.2, a, 0, 7); g.fill(); } g.fillStyle = '#8a5a1a'; g.beginPath(); g.arc(x0, top, 2.4, 0, 7); g.fill(); } } });
  const grassG = quads(1.35, .62, 3), flowerG = quads(.7, .55, 2);
  // sage: a low, lumpy, many-stemmed bush sitting on the ground (Batch 15: the first ones floated a hand's width up and read as rocks)
  const sageG = (() => { const parts = []; const RR = lcg(33); for (let k = 0; k < 5; k++) { const q = new THREE.IcosahedronGeometry(.34 + RR() * .14, 1); const a = k * 1.26 + RR(), d = k ? .22 + RR() * .12 : 0; q.translate(Math.cos(a) * d, .18 + RR() * .12, Math.sin(a) * d); parts.push(q.toNonIndexed()); }
    const pos = []; for (const q of parts) pos.push(...q.attributes.position.array); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = .8 + hash(Math.round(x * 14), Math.round(z * 14 + y * 9)) * .45; p.setXYZ(i, x * n, Math.max(-.04, y * .8 * n), z * n); } g.computeVertexNormals(); return g; })();
  const grassM = sway(new THREE.MeshStandardMaterial({ map: grassT, alphaTest: .42, side: THREE.DoubleSide, roughness: .95 }));
  const flowerM = sway(new THREE.MeshStandardMaterial({ map: flowerT, alphaTest: .4, side: THREE.DoubleSide, roughness: .9 }));
  const sageM = new THREE.MeshStandardMaterial({ color: '#86957a', roughness: 1, flatShading: true });
  const put = (kind, b, x, y, z, sc, rot, col) => { const k = Math.floor(b / CB); let c = chunks.get(k); if (!c) chunks.set(k, c = { k, b: (k + .5) * CB, grass: [], flower: [], sage: [] }); c[kind].push([x, y, z, sc, rot, col]); };
  for (let b = 1400; b < B1; b += .16) { const d0 = dens(b); if (!d0) continue;
    const sd = R() < .5 ? -1 : 1, lat = sd * (4.6 + Math.pow(R(), 2.1) * 95), p = F.at(b, lat); if (R() > d0 * (1 - ss(70, 100, Math.abs(lat)) * .5)) continue; if (!clear(p.x, p.z, 1)) continue;
    const y = yAt(p.x, p.z), pat = fbm(p.x * .02 + 3, p.z * .02, 3);
    const lamar = b > 3460 && b < 4540, valley = b > 1420 && b < 2380;
    if ((lamar || valley || b > 4540) && R() < (lamar ? .32 : .18) * ss(.4, .6, pat)) { put('sage', b, p.x, y, p.z, .7 + R() * .8, R() * 6.3, [.85 + R() * .2, .9 + R() * .18, .85 + R() * .2]); continue; }
    if (b > 2300 && b < 4600 && R() < .9 * ss(.5, .64, fbm(p.x * .03 + 9, p.z * .03 + 4, 2))) { put('flower', b, p.x, y, p.z, .8 + R() * .5, R() * 6.3, null); continue; }
    const g0 = .95 + R() * .2; put('grass', b, p.x, y, p.z, .75 + R() * .7, R() * 6.3, [g0 * (.72 + pat * .18), g0 * .93, g0 * (.62 + R() * .12)]); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), cl = new THREE.Color(); let total = 0;
  for (const c of chunks.values()) { c.meshes = []; c.c = F.at(c.b, 0);
    for (const [kind, geo, mat] of [['grass', grassG, grassM], ['flower', flowerG, flowerM], ['sage', sageG, sageM]]) { const L = c[kind]; if (!L.length) continue; const im = new THREE.InstancedMesh(geo, mat, L.length);
      L.forEach(([x, y, z, s0, r, col], i) => { q.setFromAxisAngle(up, r); sc.set(s0, s0 * (kind === 'grass' ? .8 + (i % 5) * .1 : 1), s0); ps.set(x, y, z); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); if (col) { cl.setRGB(col[0], col[1], col[2]); im.setColorAt(i, cl); } });
      im.castShadow = kind === 'sage'; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.noCull = true; im.visible = false; scene.add(im); c.meshes.push(im); total += L.length; }
    delete c.grass; delete c.flower; delete c.sage; }
  return { windU, chunks: [...chunks.values()], total }; }

// ---------- animals that live here: grazing, walking, the wolves out on the far hill ----------
const LOOKS = { bear: ['brownbear', null, 2.3, null], bison: ['bison', 'cattle', 2.9, '#4a3526'], elk: ['elk', 'muledeer', 2.4, '#d0b48c'], wolf: ['wolf', 'coyote', 1.55, '#c4c4c4'], pronghorn: ['pronghorn', 'pronghorn', 1.4, null] };
function handBear(calf) { // a stand-in brown bear: heavy body, shoulder hump, round head, short legs
  const m = M({ color: calf ? '#7a5532' : '#5e3f26', roughness: .95 }), g = new THREE.Group(), k = calf ? .45 : 1; const cap = (r, l, x, y, z, rx = 0) => { const q = new THREE.Mesh(new THREE.CapsuleGeometry(r * k, l * k, 4, 10), m); q.position.set(x * k, y * k, z * k); q.rotation.x = rx; q.castShadow = true; g.add(q); };
  cap(.55, 1.1, 0, 1.05, 0, Math.PI / 2); cap(.42, .2, 0, 1.42, -.45); cap(.34, .15, 0, 1.2, -1.05, Math.PI / 2.4); const sn = new THREE.Mesh(new THREE.SphereGeometry(.16 * k, 10, 8), M({ color: '#3a2818', roughness: .9 })); sn.position.set(0, 1.12 * k, -1.42 * k); g.add(sn);
  for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.1 * k, 8, 6), m); e.position.set(sx * .22 * k, 1.5 * k, -.95 * k); g.add(e); for (const sz of [-.5, .55]) cap(.17, .45, sx * .3, .42, sz); }
  return g; }
function beast(kind, size, calf) { if (kind === 'bear') { const nm = calf ? 'bearcub' : 'brownbear'; const g0 = MD.has(nm) ? MD.mesh(nm, calf ? 1 : 2.3) : null; const g = new THREE.Group(); g.add(g0 || handBear(calf)); g.userData.animal = true; return g; }
  const L = LOOKS[kind]; const name = MD.has(L[0]) ? L[0] : L[1]; const sz = (size || L[2]) * (calf ? .5 : 1); const m = MD.mesh(name, sz); if (!m) return null;
  if (name !== L[0] && L[3] || calf) { m.material = m.material.clone(); if (name !== L[0] && L[3]) m.material.color.set(L[3]); if (calf && kind === 'bison') m.material.color.multiply(C('#e0884a')).multiplyScalar(1.6); }
  const g = new THREE.Group(); g.add(m); g.userData.animal = true; return g; }
function herd(scene, api, list, kind, cx, cz, n, rad, R, opts = {}) { for (let k = 0; k < n; k++) { const calf = opts.cubs ? k > 0 : opts.calves && k % 4 === 3; const g = beast(kind, opts.size, calf); if (!g) continue;
    const x = cx + (R() - .5) * rad * 2, z = cz + (R() - .5) * rad * 2; g.position.set(x, api.ground(x, z), z); g.rotation.y = R() * 6.28; scene.add(g);
    list.push({ g, kind, calf, x, z, ph: R() * 6, mode: opts.walk ? 'walk' : 'graze', dir: opts.dir ?? R() * 6.28, sp: opts.walk ? (kind === 'wolf' ? 2.6 : .7) : 0, home: { x: cx, z: cz, r: rad * 1.6 }, t: R() * 8 }); } }

// ---------- the home place ----------
function logFence(par, solids, api, pts, opts = {}) { // stacked natural log rails between paired posts, the rail ends sticking out
  const bark = barkTex(); bark.wrapS = bark.wrapT = THREE.RepeatWrapping; bark.repeat.set(1, 3); const logM = M({ map: bark, roughness: .95, color: '#d6c6ae' }), endM = M({ color: '#c3a073', roughness: .9 });
  const railG = new THREE.CylinderGeometry(.12, .14, 1, 8, 1); railG.rotateZ(Math.PI / 2); const postG = new THREE.CylinderGeometry(.13, .15, 1, 8, 1);
  const rails = [], posts = []; const R = lcg(opts.seed || 5); const H = opts.rails || 5;
  for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(len / 4)), ang = Math.atan2(-(b.z - a.z), b.x - a.x);
    if (a.gap) continue;
    for (let j = 0; j < n; j++) { const u0 = j / n, u1 = (j + 1) / n, x0 = a.x + (b.x - a.x) * u0, z0 = a.z + (b.z - a.z) * u0, x1 = a.x + (b.x - a.x) * u1, z1 = a.z + (b.z - a.z) * u1, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, ym = api.ground(xm, zm);
      for (let r = 0; r < H; r++) rails.push({ x: xm, z: zm, y: ym + .32 + r * .27 + (R() - .5) * .03, ang: ang + (R() - .5) * .02, l: len / n + .7 + R() * .4, s: .9 + R() * .25 });
      for (const sd of [-.17, .17]) { const nx = Math.sin(ang) * sd, nz = Math.cos(ang) * sd; posts.push({ x: x0 + nx, z: z0 + nz, y: api.ground(x0, z0), h: .32 + H * .27 + .35 + R() * .2 }); } }
    const sb = new THREE.Mesh(new THREE.BoxGeometry(len, 1.7, .5), new THREE.MeshBasicMaterial()); sb.visible = false; sb.position.set((a.x + b.x) / 2, api.ground((a.x + b.x) / 2, (a.z + b.z) / 2) + .85, (a.z + b.z) / 2); sb.rotation.y = ang; sb.userData.solid = 'box'; solids.add(sb); }
  const last = pts[pts.length - 1]; if (!opts.open) for (const sd of [-.17, .17]) posts.push({ x: last.x + sd, z: last.z, y: api.ground(last.x, last.z), h: .32 + H * .27 + .45 });
  const ri = new THREE.InstancedMesh(railG, logM, rails.length), pi = new THREE.InstancedMesh(postG, logM, posts.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  rails.forEach((r, k) => { q.setFromEuler(new THREE.Euler(0, r.ang, 0)); p.set(r.x, r.y, r.z); s.set(r.l, r.s, r.s); m.compose(p, q, s); ri.setMatrixAt(k, m); });
  posts.forEach((o, k) => { q.identity(); p.set(o.x, o.y + o.h / 2 - .2, o.z); s.set(1, o.h + .2, 1); m.compose(p, q, s); pi.setMatrixAt(k, m); });
  for (const im of [ri, pi]) { im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); par.add(im); } }
function boardBatten(w, h, base = '#f3f1ea', batten = 'rgba(0,0,0,.09)') { const t = tex(256, 256, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 32) { g.fillStyle = batten; g.fillRect(x, 0, 5, H); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 5, 0, 2, H); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 3, h / 3); return t; }
function gable(w, d, rise, mat) { const sh = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]); const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return new THREE.Mesh(g, mat); }
function roof(w, d, rise, over, mat) { const g = new THREE.Group(); const half = Math.hypot(w / 2 + over, rise + over * rise / (w / 2)); const a = Math.atan2(rise, w / 2);
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(half, .14, d + over * 2), mat); p.position.set(sd * (w / 4 + over / 2) * .98, rise / 2 - .05, 0); p.rotation.z = -sd * a; p.castShadow = true; g.add(p); } return g; }
function windowM(lit) { return M({ color: '#1d2329', emissive: '#ffc27a', emissiveIntensity: lit, roughness: .2, metalness: .3 }); }
function houseFallback(mats) { // two-story white farmhouse, dark metal roof, front gable and dormers, deep wraparound porch
  const g = new THREE.Group(); const wall = M({ map: boardBatten(14, 7), roughness: .85 }), roofM = M({ color: '#2e3338', roughness: .45, metalness: .55 }), trim = M({ color: '#ffffff', roughness: .7 }), dark = M({ color: '#16181b', roughness: .6 }), stone = M({ color: '#8a8073', roughness: 1 }), win = windowM(.6); mats.push(win);
  const W = 14, D = 10, H1 = 3.4, H2 = 3.2;
  add(g, new THREE.Mesh(new THREE.BoxGeometry(W, H1 + H2, D), wall), 0, (H1 + H2) / 2 + .6, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(W + 4.4, .6, D + 4.4), stone), 0, .3, 0);
  const r = roof(W, D, 3.6, .5, roofM); r.position.y = H1 + H2 + .6; g.add(r); const gw = gable(W, D, 3.6, wall); gw.position.y = H1 + H2 + .6; add(g, gw);
  const fg = gable(5, 2, 2.6, wall); fg.position.set(0, H1 + H2 + .6, D / 2 + .4); add(g, fg); const fr = roof(5, 2.4, 2.6, .3, roofM); fr.position.set(0, H1 + H2 + .6, D / 2 + .4); fr.rotation.y = Math.PI / 2; fr.scale.set(1, 1, 1); g.add(fr);
  // porch: roof on white columns, railing, steps
  const pr = new THREE.Mesh(new THREE.BoxGeometry(W + 4.4, .2, D + 4.4), roofM); add(g, pr, 0, H1 + .75, 0);
  for (let k = 0; k <= 7; k++) for (const [x, z] of [[-W / 2 - 2 + k * (W + 4) / 7, D / 2 + 2], [-W / 2 - 2 + k * (W + 4) / 7, -D / 2 - 2]]) add(g, new THREE.Mesh(new THREE.BoxGeometry(.24, H1 + .1, .24), trim), x, .6 + H1 / 2, z);
  for (let k = 1; k <= 4; k++) for (const sx of [-1, 1]) add(g, new THREE.Mesh(new THREE.BoxGeometry(.24, H1 + .1, .24), trim), sx * (W / 2 + 2), .6 + H1 / 2, -D / 2 - 2 + k * (D + 4) / 5);
  for (const sx of [-1, 1]) { add(g, new THREE.Mesh(new THREE.BoxGeometry(W / 2 - .3, .08, .08), trim), sx * (W / 4 + 1.3), 1.55, D / 2 + 2); add(g, new THREE.Mesh(new THREE.BoxGeometry(.08, .08, D + 4), trim), sx * (W / 2 + 2), 1.55, 0); }
  for (let k = 0; k < 3; k++) add(g, new THREE.Mesh(new THREE.BoxGeometry(3, .2, .5), stone), 0, .1 + k * .2, D / 2 + 2.6 + (2 - k) * .5);
  // windows with black shutters, the front door
  for (const [x, y] of [[-4.6, 2.4], [-2.2, 2.4], [2.2, 2.4], [4.6, 2.4], [-4.6, 5.6], [-1.6, 5.6], [1.6, 5.6], [4.6, 5.6]]) { add(g, new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.6), win), x, y, D / 2 + .02, false); for (const sd of [-1, 1]) add(g, new THREE.Mesh(new THREE.BoxGeometry(.45, 1.65, .06), dark), x + sd * .8, y, D / 2 + .04, false); }
  add(g, new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.3), dark), 0, 1.85, D / 2 + .03, false);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(1.3, 9.5, 1.3), stone); add(g, ch, W / 2 - 2.5, 5.4, -1);
  return g; }
function barnFallback(mats, garage) { const g = new THREE.Group(); const wall = M({ map: boardBatten(16, 8), roughness: .85 }), roofM = M({ color: '#2e3338', roughness: .45, metalness: .55 }), dark = M({ color: '#1b1d20', roughness: .6 }), glass = windowM(.35); mats.push(glass);
  if (!garage) { add(g, new THREE.Mesh(new THREE.BoxGeometry(16, 4.4, 12), wall), 0, 2.2, 0); const r = roof(16, 12, 2.2, .4, roofM); r.position.y = 4.4; r.rotation.y = Math.PI / 2; g.add(r);
    add(g, new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 12), wall), 0, 6, 0); const r2 = roof(6, 12, 2, .3, roofM); r2.position.y = 7.6; r2.rotation.y = Math.PI / 2; g.add(r2); const gw = gable(6, 12, 2, wall); gw.position.y = 7.6; gw.rotation.y = Math.PI / 2; add(g, gw);
    for (const sx of [-1, 1]) { const d = new THREE.Mesh(new THREE.BoxGeometry(.08, 3.4, 3.6), dark); add(g, d, sx * 8.02, 1.7, 0, false); } }
  else { add(g, new THREE.Mesh(new THREE.BoxGeometry(8, 7.5, 12), wall), 0, 3.75, 0); const r = roof(8, 12, 3.4, .4, roofM); r.position.y = 7.5; r.rotation.y = Math.PI / 2; g.add(r); const gw = gable(8, 12, 3.4, wall); gw.position.y = 7.5; gw.rotation.y = Math.PI / 2; add(g, gw);
    for (const sx of [-1, 1]) { add(g, new THREE.Mesh(new THREE.BoxGeometry(7, 5, 12), wall), sx * 7.4, 2.5, 0); }
    for (const x of [-7.4, 0, 7.4]) add(g, new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3), glass), x, 1.6, 6.02, false); add(g, new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), glass), 0, 5.2, 6.02, false); }
  return g; }
function reedMesh() { const t = tex(128, 128, (g, W, H) => { const R = lcg(88); g.clearRect(0, 0, W, H); for (let k = 0; k < 50; k++) { const x = W * (.05 + R() * .9), h = H * (.4 + R() * .55), lean = (R() - .5) * 20; g.strokeStyle = R() < .5 ? '#6d8a3c' : R() < .5 ? '#8aa24c' : '#9fa766'; g.lineWidth = 1.5 + R() * 1.5;
    g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + lean * .3, H - h * .6, x + lean, H - h); g.stroke(); } });
  const mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .95 }); const geo = new THREE.BufferGeometry(); const pos = [], uv = [], idx = [];
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a) * .6, s = Math.sin(a) * .6, b = k * 4; pos.push(-c, 0, -s, c, 0, s, c, 1.2, s, -c, 1.2, -s); uv.push(0, 0, 1, 0, 1, 1, 0, 1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return { geo, mat }; }
function paintHorse(m) { // white patches on a brown horse, for the paint
  const g = m.geometry.clone(); const pa = g.attributes.position, pt = new Float32Array(pa.count); g.computeBoundingBox(); const bb = g.boundingBox;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); const legs = 1 - ss(bb.min.y + (bb.max.y - bb.min.y) * .3, bb.min.y + (bb.max.y - bb.min.y) * .42, y); const n = fbm(x * 2.2 + 3, z * 1.6 + y * 1.4, 2); pt[i] = Math.max(ss(.5, .56, n), legs * .0); }
  g.setAttribute('aPatch', new THREE.BufferAttribute(pt, 1)); m.geometry = g; const mat = m.material.clone();
  mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPatch; varying float vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = aPatch;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vP;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.91,.87), smoothstep(.3,.7,vP));'); };
  mat.customProgramCacheKey = () => 'painthorse'; m.material = mat; }

function buildHome(scene, api, F, out) { const H = F.home, P = H.P, ry = -H.a; const solids = new THREE.Group(); solids.userData.solidParts = true; scene.add(solids); const mats = out.winMats;
  const place = (o, f, r, face = 0, solid = 'box') => { const p = P(f, r); o.position.set(p.x, api.ground(p.x, p.z), p.z); o.rotation.y = ry + face; if (solid) { o.userData.solid = solid; solids.add(o); } else scene.add(o); return o; };
  // the ranch gate over the finish line: two big log posts and a log across the top
  { const g = new THREE.Group(), bark = barkTex(); bark.wrapS = bark.wrapT = THREE.RepeatWrapping; const lm = M({ map: bark, color: '#cbb8a0', roughness: .95 }), em = M({ color: '#c49c6c', roughness: .9 });
    for (const sx of [-1, 1]) add(g, new THREE.Mesh(new THREE.CylinderGeometry(.36, .42, 6.4, 12), [lm, em, em]), sx * 6.4, 3.2, 0); const top = new THREE.Mesh(new THREE.CylinderGeometry(.3, .34, 15.6, 12), [lm, em, em]); top.rotation.z = Math.PI / 2; add(g, top, 0, 6.1, 0);
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(.16, .18, 3.2, 8), lm); for (const sx of [-1, 1]) { const b = brace.clone(); b.rotation.z = sx * .8; add(g, b, sx * 5.4, 5.2, 0); }
    // no checkered line at the ranch (Michael, Dec 22): the gate itself is the finish
    // the family brand board hanging under the top log: hidden until the family picks their brand
    { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 400; const bt = new THREE.CanvasTexture(cv); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8; const side = M({ color: '#6e4a2c', roughness: .9 }), face = M({ map: bt, roughness: .85, emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: .35 });
      const bd = new THREE.Group(); const board = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.37, .14), [side, side, side, side, face, face]); board.castShadow = true; bd.add(board); const chain = M({ color: '#2b2b2b', metalness: .7, roughness: .45 });
      for (const sx of [-1.35, 1.35]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .78, 6), chain); c.position.set(sx, .68 + .39, 0); bd.add(c); } bd.position.y = 4.72; bd.visible = false; g.add(bd);
      out.brand = { show(img) { const x = cv.getContext('2d'), W = cv.width, H = cv.height, r = lcg(61); x.fillStyle = '#a77a4c'; x.fillRect(0, 0, W, H);
          for (let k = 0; k < 70; k++) { x.strokeStyle = `rgba(${r() < .5 ? '70,40,18' : '210,170,120'},${.08 + r() * .14})`; x.lineWidth = 1 + r() * 3; x.beginPath(); const yy = r() * H; x.moveTo(0, yy); x.bezierCurveTo(W * .3, yy + (r() - .5) * 14, W * .7, yy + (r() - .5) * 14, W, yy + (r() - .5) * 10); x.stroke(); }
          x.strokeStyle = 'rgba(40,22,10,.55)'; x.lineWidth = 10; x.strokeRect(5, 5, W - 10, H - 10); if (img) { const h = H * .94, w = h * img.width / img.height; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); }
          else { const k = H * .94 / 200; x.save(); x.translate((W - 200 * k) / 2, (H - 200 * k) / 2); x.scale(k, k); x.lineCap = x.lineJoin = 'round';
            for (const [col, lw, blur] of [['rgba(90,46,16,.55)', 24, 8], ['#24120a', 12, 0]]) { x.strokeStyle = col; x.lineWidth = lw; x.filter = blur ? `blur(${blur * k}px)` : 'none'; for (const d of BRAND) x.stroke(new Path2D(d)); } x.restore(); x.filter = 'none'; }
          bt.needsUpdate = true; bd.visible = true; } }; out.brand.show(); } const p = { x: api.fin.x, z: api.fin.z }; g.position.set(p.x, api.ground(p.x, p.z), p.z); g.rotation.y = -api.fin.head; scene.add(g);
  // the ranch drive (Batch 21, Michael's words, Dec 25): quaking aspens line both sides of the road right up to the gate, in matched pairs
  // like a planted driveway, gold all year. Michael's approved aspen model (ledger B07); set back past the road edge so nothing touches
  // the road, and stopped short of the gate so the arch, the brand and the first look at the ranch stay clear. Each trunk is solid.
  { const PF = MD.get('aspen2/single-fall'); const N = 19, STEP = 9, LAT = api.ROAD_W / 2 + 3.4, START = 16; const list = [];
    for (let k = 0; k < N; k++) for (const sd of [-1, 1]) { const i = api.atS(api.L - START - k * STEP), a = api.PH[i], x = api.PX[i] + Math.cos(a) * LAT * sd, z = api.PZ[i] + Math.sin(a) * LAT * sd;
      const h = 10.4 + Math.sin(k * 2.7 + sd) * .4; list.push({ x, z, y: api.ground(x, z), h, rot: k * 1.3 + (sd > 0 ? 2 : 0) });
      const so = new THREE.Object3D(); so.position.set(x, api.ground(x, z), z); so.userData.solidBox = [.32, .32]; so.userData.solid = 'box'; solids.add(so); }
    if (PF) { const mat = PF.mat.clone(); mat.side = THREE.DoubleSide; mat.alphaTest = .4; const tmp = new THREE.Object3D();
      // a clear yellow gold, so the drive still reads gold, not orange or rust, in the ranch's warm sunset light (the fall model's leaves hold a lot of red)
      mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 cc = diffuseColor.rgb; float mx = max(cc.r, max(cc.g, cc.b)), mn = min(cc.r, min(cc.g, cc.b)); float leaf = smoothstep(.2, .4, (mx - mn) / max(mx, 1e-4)) * step(cc.b, cc.r);
          float l = dot(cc, vec3(.3, .6, .1)); diffuseColor.rgb = mix(cc, vec3(1., .86, .26) * clamp(l * 2.6, .55, 1.15), leaf); }`); };
      mat.customProgramCacheKey = () => 'ranchGold';
      const lod = new THREE.LOD(); const cx = list.reduce((a, t) => a + t.x, 0) / list.length, cz = list.reduce((a, t) => a + t.z, 0) / list.length, cy = list.reduce((a, t) => a + t.y, 0) / list.length; lod.position.set(cx, cy, cz);
      for (const [geo, far, sh] of [[PF.geo, 0, true], [PF.lo, 90, false]]) { if (!geo) continue; const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = sh; im.receiveShadow = true;
        list.forEach((t, n) => { tmp.position.set(t.x - cx, t.y - .1 - cy, t.z - cz); tmp.rotation.set(0, t.rot, 0); tmp.scale.set(t.h * .9, t.h, t.h * .9); tmp.updateMatrix(); im.setMatrixAt(n, tmp.matrix); });
        im.computeBoundingSphere(); lod.addLevel(im, far); }
      lod.userData.model = 'aspen'; scene.add(lod); out.drive = { lod, n: list.length, len: N * STEP }; } }
    // log fence running off both sides of the gate
    for (const sd of [-1, 1]) { const pts = []; for (let k = 0; k <= 6; k++) { const q = { x: p.x + H.rx * sd * (7.2 + k * 8), z: p.z + H.rz * sd * (7.2 + k * 8) }; pts.push(q); } logFence(scene, solids, api, pts, { seed: 9 + sd, rails: 3 }); } }
  // the house, straight ahead
  const house = MD.has('scenery/ranch-house') ? MD.scene('scenery/ranch-house') : houseFallback(mats); place(house, 34, 0, 0);
  out.house = house; out.home = { P, ry };
  // the barn, off to the right past the corral, and the barndominium garage on the left
  const barn = MD.has('scenery/ranch-barn') ? MD.scene('scenery/ranch-barn') : barnFallback(mats, false); place(barn, 48, 84, -Math.PI / 2);
  const gar = MD.has('scenery/ranch-garage') ? MD.scene('scenery/ranch-garage') : barnFallback(mats, true); place(gar, 26, -44, Math.PI / 2); out.gar = gar;
  { const sz = o => { const b = new THREE.Box3().setFromObject(o), v = b.getSize(new THREE.Vector3()); return Math.max(v.x, v.z) * .6 + v.y * .4; }; const want = Math.max(sz(barn), sz(gar)) * 1.08, have = sz(house); if (have < want) house.scale.multiplyScalar(want / have); }
  // the truck backed up to the barndominium's middle garage door, tailgate to the door; the trailer unhitched beside the building
  // (Michael, Dec 22, Batch 8)
  { gar.updateMatrixWorld(true); const gb = new THREE.Box3().setFromObject(gar); let f0 = 1e9, f1 = -1e9, r1 = -1e9;
    for (const x of [gb.min.x, gb.max.x]) for (const z of [gb.min.z, gb.max.z]) { const dx = x - H.x, dz = z - H.z, f = dx * H.fx + dz * H.fz, r = dx * H.rx + dz * H.rz; f0 = Math.min(f0, f); f1 = Math.max(f1, f); r1 = Math.max(r1, r); }
    out.garFront = { f: (f0 + f1) / 2, r: r1, f0, f1 };
    const tr = MD.scene('vehicles/trailer'), tk = MD.mesh('vehicles/truck'); if (tr && tk) { const s = 6.4 / 1.905; const T = new THREE.Group(); T.add(tr); T.scale.setScalar(s); const p = P(f1 + 6, r1 - 5), gy = api.ground(p.x, p.z); T.position.set(p.x, gy + .4457 * s, p.z); T.rotation.y = ry; T.userData.solid = 'all'; solids.add(T);
      const q = P((f0 + f1) / 2, r1 + 1.4 + 3.37); tk.position.set(q.x, api.ground(q.x, q.z), q.z); tk.rotation.y = ry - Math.PI / 2; tk.userData.solid = 'all'; solids.add(tk); out.truck = tk; }
    // Irene's Expedition, backed in beside the truck at the next door (Michael, Dec 22, Batch 9)
    const ex = MD.has('vehicles/expedition') ? MD.mesh('vehicles/expedition') : null; if (ex) { const q = P((f0 + f1) / 2 - (f1 - f0) * .2, r1 + 1.4 + 2.5); ex.position.set(q.x, api.ground(q.x, q.z), q.z); ex.rotation.y = ry - Math.PI / 2; ex.userData.solid = 'all'; solids.add(ex); out.exp = ex; }
    // the old Ford with its camper shell, backed in on the truck's other side (Michael, Dec 25: "park it at the barndominium")
    const of = MD.has('vehicles/old-ford') ? MD.mesh('vehicles/old-ford') : null; if (of) { const q = P((f0 + f1) / 2 + (f1 - f0) * .2, r1 + 1.4 + 2.7); of.position.set(q.x, api.ground(q.x, q.z), q.z); of.rotation.y = ry - Math.PI / 2; of.userData.solid = 'all'; solids.add(of); out.ford = of; } }
  // the corral: big, stacked log rails, a braced gate on the drive side; four horses inside
  const cf = 34, cr = 42, hw = 22, hd = 16; const c = (f, r) => P(cf + f, cr + r);
  logFence(scene, solids, api, [c(-hd, -hw + 6), c(-hd, -hw), c(hd, -hw), c(hd, hw), c(-hd, hw), c(-hd, -hw + 10)], { seed: 31 });
  { const bark = barkTex(); const lm = M({ map: bark, color: '#d0c0a6', roughness: .95 }); const gate = new THREE.Group(); const a = c(-hd, -hw + 6), b = c(-hd, -hw + 10), ang = Math.atan2(-(b.z - a.z), b.x - a.x);
    for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.08, .09, 4, 8), lm); r.rotation.z = Math.PI / 2; add(gate, r, 2, .5 + k * .36, 0); } const br = new THREE.Mesh(new THREE.CylinderGeometry(.08, .09, 4.4, 8), lm); br.rotation.z = Math.PI / 2 - .3; add(gate, br, 2, 1.05, 0);
    const hm = M({ color: '#2b2b2b', metalness: .6, roughness: .5 }); for (const y of [.6, 1.4]) add(gate, new THREE.Mesh(new THREE.BoxGeometry(.5, .06, .05), hm), .2, y, .1, false);
    gate.position.set(a.x, api.ground(a.x, a.z), a.z); gate.rotation.y = ang + .6; scene.add(gate); }
  out.corral = { c, hw, hd };
  out.horses = []; { const R = lcg(404); const kinds = [['blackhorse', null], ['horse', 'paint'], ['horse', null], ['horse', '#8a6450']];
    kinds.forEach(([n, look], k) => { const m = MD.mesh(n, 2.25); if (!m) return; if (look === 'paint') paintHorse(m); else if (look) { m.material = m.material.clone(); m.material.color.set(look); }
      const g = new THREE.Group(); g.add(m); const p = c((R() - .5) * hd * 1.2, (R() - .5) * hw * 1.2); g.position.set(p.x, api.ground(p.x, p.z), p.z); g.rotation.y = R() * 6.28; scene.add(g);
      out.horses.push({ g, x: p.x, z: p.z, tx: p.x, tz: p.z, t: R() * 5, ph: R() * 6, k, box: { c: c(0, 0), hw: hw - 3, hd: hd - 3 } }); }); }
  // a few white hens scratching about the gravel yard in front of the house, and a horse standing out in the pasture behind the corral
  // (Michael, Dec 24, Batch 14: his own Meshy models, still for now; this horse isn't one of the four that move)
  { const R = lcg(707); out.hens = []; for (const [f, r] of [[17, -12], [14, -16], [19.5, -18], [15, -8]]) { const m = MD.mesh('scenery/hen', .38 + R() * .08); if (!m) break; const p = P(f + (R() - .5), r + (R() - .5)); m.position.set(p.x, api.ground(p.x, p.z), p.z); m.rotation.y = R() * 6.28; m.castShadow = true; scene.add(m); out.hens.push(m); }
    const hz = MD.mesh('scenery/horse-standing', 2.3); if (hz) { const p = P(84, 46); hz.position.set(p.x, api.ground(p.x, p.z), p.z); hz.rotation.y = ry + Math.PI * .8; hz.castShadow = true; hz.userData.solid = 'all'; scene.add(hz); out.pastureHorse = hz; } }
  // the Highland corral behind the garage: a wood corral with five cows, each with her calf
  { const hf = 66, hr = -40, w2 = 15, d2 = 11; const h = (f, r) => P(hf + f, hr + r); out.hl = { h, w2, d2 };
    logFence(scene, solids, api, [h(-d2, w2 - 5), h(-d2, w2), h(d2, w2), h(d2, -w2), h(-d2, -w2), h(-d2, w2 - 9)], { seed: 57, rails: 4 });
    out.cows = []; const R = lcg(1212); for (let k = 0; k < 5; k++) { for (const calf of [false, true]) { const nm = calf ? 'highland-calf' : 'highland-cow', has = MD.has(nm); const m = has ? MD.mesh(nm, calf ? 1.15 : 2.1) : MD.mesh('cattle', calf ? 1.1 : 2.1); if (!m) continue;
        if (!has) { m.material = m.material.clone(); m.material.color.set(calf ? '#e3a066' : '#c9733a'); }
        const g = new THREE.Group(); g.add(m); const p = calf && out.cows.length ? (() => { const mom = out.cows[out.cows.length - 1].g.position; return { x: mom.x + (R() - .5) * 2.4, z: mom.z + (R() - .5) * 2.4 }; })() : h((R() - .5) * d2 * 1.4, (R() - .5) * w2 * 1.4);
        g.position.set(p.x, api.ground(p.x, p.z), p.z); g.rotation.y = R() * 6.28; scene.add(g); out.cows.push({ g, calf, ph: R() * 6, t: R() * 6 }); } } }
  // hay stacked by the barn
  { const hm = M({ map: tex(128, 64, (g, W, H) => { const R = lcg(7); g.fillStyle = '#c9b06a'; g.fillRect(0, 0, W, H); for (let k = 0; k < 300; k++) { g.strokeStyle = `rgba(${R() < .5 ? '120,98,40' : '236,214,150'},.6)`; g.beginPath(); const x = R() * W, y = R() * H; g.moveTo(x, y); g.lineTo(x + (R() - .5) * 14, y + (R() - .5) * 4); g.stroke(); } }), roughness: 1 });
    for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, .55, .6), hm); const p = P(40 + (k % 3) * .7, 72 + Math.floor(k / 3) * 1.25); b.position.set(p.x, api.ground(p.x, p.z) + .28 + (k % 3 === 1 ? 0 : 0), p.z); b.rotation.y = ry; b.castShadow = true; scene.add(b); } }
  // the trout pond: calm water, reeds at the edge, an old timber dock on posts and a small floating dock
  { const p = F.pond; const sh = new THREE.Shape(); for (let k = 0; k <= 48; k++) { const a = k / 48 * 6.283, w = 1 + .08 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5); const u = Math.cos(a) * p.A * w, v = Math.sin(a) * p.B * w; k ? sh.lineTo(u, v) : sh.moveTo(u, v); }
    const wg = new THREE.ShapeGeometry(sh, 48); wg.rotateX(-Math.PI / 2); const wu = api.waterU;
    const wm = new THREE.MeshStandardMaterial({ color: '#1f4a46', roughness: .06, metalness: .15, transparent: true, opacity: .96 }); wm.onBeforeCompile = s => { Object.assign(s.uniforms, { skyCol: wu.skyCol, wTime: wu.wTime });
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 skyCol; uniform float wTime;').replace('#include <opaque_fragment>', `{ vec3 vd = normalize(vViewPosition); float fr = pow(1. - clamp(dot(normal, vd), 0., 1.), 2.2); outgoingLight = mix(outgoingLight, skyCol * .8, .05 + fr * .25); }
      #include <opaque_fragment>`); };
    const water = new THREE.Mesh(wg, wm); water.position.set(p.x, p.y - .38, p.z); water.rotation.y = -Math.atan2(p.fz, p.fx); water.receiveShadow = true; water.renderOrder = 2; scene.add(water); out.pondY = p.y - .38;
    const rd = reedMesh(); const R = lcg(612), n = 90, inst = new THREE.InstancedMesh(rd.geo, rd.mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pp = new THREE.Vector3(); let k = 0;
    for (let t = 0; t < n * 3 && k < n; t++) { const a = (Math.floor(R() * 11) + R() * .35) / 11 * 6.283; if (Math.sin(a) < -.35) continue; const e = .92 + R() * .16, x = p.x + (p.fx * Math.cos(a) * p.A + p.rx * Math.sin(a) * p.B) * e, z = p.z + (p.fz * Math.cos(a) * p.A + p.rz * Math.sin(a) * p.B) * e;
      const sc = .45 + R() * .45; pp.set(x, Math.max(api.ground(x, z), out.pondY - .05), z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6); s.set(sc, sc * (.8 + R() * .6), sc); m.compose(pp, q, s); inst.setMatrixAt(k++, m); }
    inst.count = k; inst.castShadow = true; scene.add(inst);
    const wood = woodTex('#8a8780', '50,46,40', 256, 256, 12); wood.wrapS = wood.wrapT = THREE.RepeatWrapping; const pm = M({ map: wood, roughness: .95, color: '#d8d4cc' }), post = M({ map: barkTex(), color: '#9a9088', roughness: 1 });
    // timber dock, from the near bank straight out over the water
    { const g = new THREE.Group(); const L2 = 11, W2 = 2; for (let k2 = 0; k2 < L2 / .32; k2++) { const b = new THREE.Mesh(new THREE.BoxGeometry(W2, .07, .28), pm); b.position.set((Math.random() - .5) * .06, 0, -k2 * .32); b.rotation.y = (Math.random() - .5) * .02; b.castShadow = b.receiveShadow = true; g.add(b); }
      for (const sx of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.14, .2, L2), pm); st.position.set(sx * (W2 / 2 - .1), -.14, -L2 / 2 + .16); g.add(st); for (let j = 0; j < 4; j++) { const ps = new THREE.Mesh(new THREE.CylinderGeometry(.13, .14, 2.2, 8), post); ps.position.set(sx * (W2 / 2 + .05), -.4 + (j === 3 ? .5 : 0), -j * L2 / 3); ps.castShadow = true; g.add(ps); } }
      const a = -Math.atan2(p.fz, p.fx), e0 = { x: p.x - p.rx * p.B * 1.02, z: p.z - p.rz * p.B * 1.02 }; g.position.set(e0.x, out.pondY + .55, e0.z); g.rotation.y = Math.atan2(p.rx, p.rz); scene.add(g); out.dock = g; }
    // small floating dock, a little way down the shore
    { const g = new THREE.Group(); for (let k2 = 0; k2 < 9; k2++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, .07, .3), pm); b.position.set(0, 0, k2 * .33 - 1.3); b.castShadow = b.receiveShadow = true; g.add(b); }
      const fl = new THREE.Mesh(new THREE.BoxGeometry(2.4, .3, 2.8), M({ color: '#3a3a38', roughness: .9 })); fl.position.y = -.2; g.add(fl); const e0 = { x: p.x + p.fx * p.A * .55 - p.rx * p.B * .62, z: p.z + p.fz * p.A * .55 - p.rz * p.B * .62 };
      g.position.set(e0.x, out.pondY + .16, e0.z); g.rotation.y = ry + .4; scene.add(g); out.raft = g; }
    // rings and a jumping trout
    const ringT = tex(128, 128, g => { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 44, 0, 7); g.stroke(); });
    out.rings = []; for (let k2 = 0; k2 < 6; k2++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, opacity: 0, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.renderOrder = 3; r.visible = false; scene.add(r); out.rings.push({ m: r, t: 9 }); }
    const fish = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 6), M({ color: '#8f9a7c', roughness: .35, metalness: .3 })); fish.scale.set(1, .9, 3.2); fish.visible = false; scene.add(fish); out.fish = { m: fish, t: 9 }; }
  // the porch: four rocking chairs facing the yard; the steps in front
  { house.updateMatrixWorld(true); const hp = P(34, 0), bb = new THREE.Box3().setFromObject(house); let front = 0;
    for (const x of [bb.min.x, bb.max.x]) for (const z of [bb.min.z, bb.max.z]) front = Math.max(front, -((x - hp.x) * H.fx + (z - hp.z) * H.fz));
    front = Math.min(front, 12); const row = 34 - front + 1.3, gy = api.ground(hp.x, hp.z); let fy = gy + .6;
    { const rc = new THREE.Raycaster(), q = P(row, 0); rc.set(new THREE.Vector3(q.x, gy + .05, q.z), new THREE.Vector3(0, 1, 0)); rc.far = 2; const hit = rc.intersectObject(house, true)[0]; if (hit) fy = hit.point.y + .12; }
    const wood = M({ color: '#5a3d26', roughness: .7 }); out.chairs = [];
    for (const r of [-1.1, -.37, .37, 1.1]) { const c = new THREE.Group(), q = P(row, r);   // side by side (Michael, Dec 22) c.position.set(q.x, fy, q.z); c.rotation.y = ry + Math.PI;
      add(c, new THREE.Mesh(new THREE.BoxGeometry(.62, .06, .58), wood), 0, .45, 0); add(c, new THREE.Mesh(new THREE.BoxGeometry(.62, .7, .06), wood), 0, .82, .28);
      for (const sx of [-.31, .31]) { add(c, new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .6), wood), sx, .66, 0); const rk = new THREE.Mesh(new THREE.TorusGeometry(.6, .025, 4, 16, 1.2), wood); rk.rotation.y = Math.PI / 2; rk.position.set(sx, .62, 0); rk.rotation.z = -.6 - Math.PI / 2; c.add(rk); for (const sz of [-.25, .25]) add(c, new THREE.Mesh(new THREE.BoxGeometry(.04, .42, .04), wood), sx, .22, sz); }
      scene.add(c); out.chairs.push({ x: q.x, z: q.z, y: fy, face: ry }); }
    const st = P(34 - front - .8, 0); out.porch = { row, front, y: fy, steps: { x: st.x, z: st.z }, top: P(row - .6, 0), house: hp }; }
  // porch and garage lights (Michael, Dec 22, Batch 9): they come on one by one as you pull in at dusk
  { const glowT = softTex(), lamps = []; const lamp = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffc98a', emissiveIntensity: 0 })); g.add(bulb);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(.2, .16, 12, 1, true), M({ color: '#1c1c1c', roughness: .6, side: THREE.DoubleSide })); shade.position.y = .08; g.add(shade);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#ffc27a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sp.scale.setScalar(1.6); g.add(sp); scene.add(g); lamps.push({ g, bulb, sp, on: 0 }); };
    // each lamp is mounted on the wall (Michael, Batch 11: they hung in the air in front of the porch): a ray finds the wall, and a back plate and arm hold the lamp
    const rc = new THREE.Raycaster(), metal = M({ color: '#1c1c1c', roughness: .55, metalness: .4 });
    const mount = (obj, from, dx, dz, y, minD) => { obj.updateMatrixWorld(true); rc.set(new THREE.Vector3(from.x, y, from.z), new THREE.Vector3(dx, 0, dz)); rc.far = 40;
      const hit = rc.intersectObject(obj, true).find(h => h.distance > minD && (!h.face || Math.abs(h.face.normal.clone().transformDirection(h.object.matrixWorld).y) < .5)); if (!hit) return false;
      const wx = hit.point.x, wz = hit.point.z, lx = wx - dx * .2, lz = wz - dz * .2; lamp(lx, y, lz);
      const L = lamps.at(-1).g; L.rotation.y = Math.atan2(dx, dz);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(.14, .26, .03), metal); plate.position.set(0, -.02, .185); L.add(plate);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .18), metal); arm.position.set(0, .14, .1); L.add(arm); return true; };
    const PO = out.porch; for (const r of [-5.5, -1.9, 1.9, 5.5]) { const q = P(PO.row - 4, r); if (!mount(house, q, H.fx, H.fz, PO.y + 2.0, 4.6)) { const q2 = P(PO.row + .55, r); lamp(q2.x, PO.y + 2.3, q2.z); } }
    const GF = out.garFront; if (GF) for (const u of [.17, .5, .83]) { const q = P(GF.f0 + (GF.f1 - GF.f0) * u, GF.r + 5); if (!mount(gar, q, -H.rx, -H.rz, api.ground(q.x, q.z) + 3.7, 0)) { const q2 = P(GF.f0 + (GF.f1 - GF.f0) * u, GF.r + .3); lamp(q2.x, api.ground(q2.x, q2.z) + 3.95, q2.z); } }
    const pl = new THREE.PointLight('#ffc27a', 0, 22, 1.6), gl = new THREE.PointLight('#ffc27a', 0, 26, 1.6); { const q = P(PO.row - 1.5, 0); pl.position.set(q.x, PO.y + 2.2, q.z); } if (GF) { const q = P((GF.f0 + GF.f1) / 2, GF.r + 3); gl.position.set(q.x, api.ground(q.x, q.z) + 3.6, q.z); } scene.add(pl, gl);
    out.lamps = { list: lamps, pl, gl, set(k, v) { const L = lamps[k]; if (!L) return; L.on = v; L.bulb.material.emissiveIntensity = 2.4 * v; L.sp.material.opacity = .85 * v; } }; }
  out.homeSolids = solids; }

// ---------- the falls far ahead, always in front of you (Michael, Dec 22, his four photos) ----------
// A narrow V canyon of yellow, cream, orange and rust rock streaked top to bottom, dark forest on the rims and dotted down the
// gentler slopes, the falls plunging white (a green tinge at the lip) into a cloud of mist, a turquoise river winding out toward you.
// Behind it, while you cross the meadows, a snowcapped range. Shading is painted in, so it reads the same in every light.
const _sun = new THREE.Vector3(.35, .75, .55).normalize(), _haze = C('#aab7c6');
function shade(geo, cols, hz, sun = _sun, haze = _haze) { geo.computeVertexNormals(); const n = geo.attributes.normal, p = geo.attributes.position, out = []; for (let i = 0; i < n.count; i++) { let l = n.getX(i) * sun.x + n.getY(i) * sun.y + n.getZ(i) * sun.z; l = l > 0 ? l : l <= 0 ? 0 : .5; const k = .42 + .78 * l;   // a folded triangle has no normal: never let it paint black
      const c = new THREE.Color(cols[i * 3] * k, cols[i * 3 + 1] * k, cols[i * 3 + 2] * k).lerp(haze, hz(p.getX(i), p.getY(i), p.getZ(i))); out.push(c.r, c.g, c.b); } geo.setAttribute('color', new THREE.Float32BufferAttribute(out, 3)); }
function buildBackdrop() { const g = new THREE.Group();
  const NX = 220, NZ = 120, X0 = -2300, X1 = 2300, Z0 = -1350, Z1 = -3700, ZF = -2450; const geo = new THREE.PlaneGeometry(X1 - X0, Z0 - Z1, NX, NZ); geo.rotateX(-Math.PI / 2); geo.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const p = geo.attributes.position, cols = [], fwA = [], col = new THREE.Color(), tq = new THREE.Color();
  const strata = ['#e8c868', '#f2e4b4', '#e3b456', '#d99a4c', '#c9b79c', '#eed58a', '#c47a44', '#f5ecd2', '#dcc078', '#b98a5e'].map(C), forC = C('#1f3522'), forC2 = C('#30492b'), talus = C('#b49a72');
  const cx = z => 70 * Math.sin((z - Z0) * .0032) * ss(ZF, ZF + 500, z);       // the river's line, winding, straight at the falls
  const top = (x, z) => 168 + (fbm(x * .004, z * .004, 3) - .5) * 36 + ss(1300, 2300, Math.abs(x)) * 60;
  const floorY = z => -30 + 82 * ss(Z0, ZF, z);                                // the canyon floor climbs toward the falls
  const lipY = top(0, ZF) - 22, baseY = floorY(ZF) + 4;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), dx = x - cx(z);
    const u = ss(Z0, ZF, z), wTop = 600 - 440 * u, wBot = 16 + 10 * (1 - u);
    const fin = (fbm(z * .012 + 3, dx > 0 ? 1 : 7, 3) - .5) * 120 * (1 - ss(ZF - 30, ZF + 120, z) * .7);   // fins and spurs along the walls
    const ax = Math.abs(dx) + fin * ss(wBot, wBot + 60, Math.abs(dx)), k = ss(wBot, wTop, ax);
    const t = top(x, z), f = floorY(z); let y;
    if (z < ZF) { const hw = 60 * (1 - ss(ZF - 70, ZF, z)) + 20; const kk = ss(hw * .4, hw + 90, Math.abs(dx)); y = Math.max(lipY + (t - lipY) * ss(ZF - 60, ZF - 400, z), t - (t - (lipY + 2)) * (1 - kk) * (1 - ss(ZF - 25, ZF - 60, z))); }
    else y = f + (t - f) * Math.pow(k, 1.25);
    // the head wall: the canyon ends in a cliff of rock with a notch for the falls
    if (z < ZF + 4 && z > ZF - 30 && Math.abs(dx) < 240) { const nw = Math.abs(dx) < 21 ? lipY : t + 26 * (1 - ss(40, 130, Math.abs(dx))) * (.7 + .3 * fbm(x * .05, 3, 2)); y = Math.max(y, f + (nw - f) * ss(ZF + 4, ZF - 10, z)); }
    // toward its outer ends the canyon country slopes away and darkens into forest, so no hard edge shows against the snowy peaks (Batch 12)
    // its near end and back edge too, so the walls never end in a cut-off face you can see from the road
    const ef = Math.max(ss(600, 1750, Math.abs(dx)), ss(Z0 - 650, Z0 - 40, z), ss(Z1 + 450, Z1 + 30, z)); y -= ef * (y + 60);
    p.setY(i, y);
    const wall = ss(.04, .12, k) * (1 - ss(.8, .9, k)) * (z > ZF - 30 ? 1 : 0) + (z < ZF + 4 && z > ZF - 30 && Math.abs(dx) < 240 && y < t - 12 ? 1 : 0);
    col.setRGB(1, 1, 1).multiplyScalar(.82 + .3 * fbm(x * .02, z * .02 + y * .01, 2)); tq.setRGB(.95, .85, .7); col.lerp(tq, (1 - ss(.02, .09, k)) * .5);
    const treeDots = ss(.62, .72, fbm(x * .045, z * .045 + y * .03, 3)) * (1 - ss(.55, .8, Math.abs(fin) / 60 + k * .4));
    const fw2 = Math.max(1 - wall, treeDots * .85) * (y > t - 6 || wall < .5 ? 1 : treeDots); tq.copy(forC).lerp(forC2, fbm(x * .03, z * .03, 2)); col.lerp(tq, fw2); fwA.push(1 - fw2);
    col.lerp(forC, ef * .9); fwA[fwA.length - 1] *= 1 - ef; cols.push(col.r, col.g, col.b); }
  { const uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) * .8 + p.getZ(i) * .6) / 300, p.getY(i) / 220); }
  shade(geo, cols, (x, y, z) => .05 + .14 * ss(-1400, -3600, z));
  const rockT = tex(512, 1024, (c, W, H) => { const R = lcg(71); let y = 0; while (y < H) { const h = 4 + R() * 26, k = Math.floor(R() * strata.length); c.fillStyle = '#' + strata[k].getHexString(); c.fillRect(0, y, W, h + 2); y += h; }
    for (let k = 0; k < 1600; k++) { const x = R() * W, w = 1 + R() * 6, y0 = R() * H, l = 60 + R() * 600, d = R() < .5; c.fillStyle = d ? `rgba(130,85,30,${.1 + R() * .25})` : `rgba(255,246,214,${.12 + R() * .3})`; c.fillRect(x, y0, w, l); }
    for (let k = 0; k < 380; k++) { c.fillStyle = `rgba(${R() < .4 ? '196,120,40' : R() < .5 ? '230,190,80' : '150,135,110'},${.1 + R() * .2})`; c.beginPath(); c.ellipse(R() * W, R() * H, 4 + R() * 26, 30 + R() * 140, 0, 0, 7); c.fill(); }
    for (let k = 0; k < 260; k++) { c.fillStyle = `rgba(34,58,34,${.6 + R() * .3})`; const x = R() * W, y0 = R() * H; c.beginPath(); c.moveTo(x, y0 - 7); c.lineTo(x + 3, y0 + 4); c.lineTo(x - 3, y0 + 4); c.fill(); } });
  rockT.wrapS = rockT.wrapT = THREE.RepeatWrapping; rockT.anisotropy = 4;
  geo.setAttribute('rk', new THREE.Float32BufferAttribute(fwA, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: rockT }, color: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute vec3 color; attribute float rk; varying vec3 vC; varying float vR; varying vec2 vU; void main(){ vC = color; vR = rk; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 color; varying vec3 vC; varying float vR; varying vec2 vU; void main(){ vec3 t = texture2D(map, vU).rgb; gl_FragColor = vec4(vC * mix(vec3(1.), t * vec3(1.08, 1.03, .84), vR) * color, 1.);
      #include <colorspace_fragment>
    }` }); const land = new THREE.Mesh(geo, mat); g.add(land);
  // the river: turquoise with white water, winding from the foot of the falls toward you
  { const pos = [], uvs = [], idx = []; let n = 0; for (let z = ZF + 6; z <= Z0 + 40; z += 12) { const c = cx(z), y = floorY(z) + 1.2, w = 9 + 6 * ss(ZF, ZF + 400, z); pos.push(c - w, y, z, c + w, y, z); uvs.push(0, n * .06, 1, n * .06); if (n) { const a = (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
    const rt = tex(64, 256, (c, W, H) => { const R = lcg(19); c.fillStyle = '#3c9b8d'; c.fillRect(0, 0, W, H); for (let k = 0; k < 160; k++) { c.fillStyle = `rgba(${R() < .6 ? '235,248,246' : '30,90,92'},${.2 + R() * .5})`; c.fillRect(R() * W, R() * H, 2 + R() * 14, 1 + R() * 3); } }); rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); rg.setIndex(idx); g.add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: rt, fog: false, color: '#d8ece8' }))); }
  // the falls: white water with grey-blue streaks, a green tinge across the lip, two layers sliding at different speeds
  const fallTex = (seed, alpha) => tex(128, 512, (c, W, H) => { const R = lcg(seed); c.clearRect(0, 0, W, H); for (let x = 0; x < W; x++) { const e = Math.pow(Math.sin((x + .5) / W * Math.PI), .45); c.fillStyle = `rgba(242,248,250,${alpha * Math.min(1, e * 1.8)})`; c.fillRect(x, 0, 1, H); }
    for (let k = 0; k < 420; k++) { const x = 4 + R() * (W - 8); c.fillStyle = R() < .45 ? `rgba(150,172,184,${.2 + R() * .35})` : `rgba(255,255,255,${.35 + R() * .6})`; c.fillRect(x, R() * H, 1 + R() * 3, 30 + R() * 120); } });
  const ft = fallTex(3, .95), ft2 = fallTex(9, .55); for (const t of [ft, ft2]) t.wrapT = THREE.RepeatWrapping;
  const FH = lipY - baseY, fw = 36;
  const fm = new THREE.MeshBasicMaterial({ map: ft, fog: false, transparent: true, depthWrite: false }); const falls = new THREE.Mesh(new THREE.PlaneGeometry(fw, FH), fm); falls.position.set(0, baseY + FH / 2, ZF + 8); falls.renderOrder = 1; g.add(falls);
  const fm2 = new THREE.MeshBasicMaterial({ map: ft2, fog: false, transparent: true, depthWrite: false }); const falls2 = new THREE.Mesh(new THREE.PlaneGeometry(fw * 1.12, FH), fm2); falls2.position.set(0, baseY + FH / 2, ZF + 10); falls2.renderOrder = 2; g.add(falls2);
  const lip = new THREE.Mesh(new THREE.PlaneGeometry(fw * 1.02, FH * .1), new THREE.MeshBasicMaterial({ color: '#a8d9b8', fog: false, transparent: true, opacity: .55, depthWrite: false })); lip.position.set(0, lipY - FH * .05, ZF + 11); lip.renderOrder = 3; g.add(lip);
  // the mist: a white cloud boiling up from the plunge pool and drifting down the canyon
  const mist = []; for (let k = 0; k < 6; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), fog: false, transparent: true, depthWrite: false, opacity: .6 })); sp.userData.base = { x: (k - 2.5) * 8, y: baseY + 4 + k * 6, z: ZF + 20 + k * 10, s: 40 + k * 12, ph: k * 1.7 }; sp.renderOrder = 4; g.add(sp); mist.push(sp); }
  // the snowy range behind, only while you cross the meadows
  const range = new THREE.Group(); { const NR = 160, NRz = 40, rg = new THREE.PlaneGeometry(7600, 1300, NR, NRz); rg.rotateX(-Math.PI / 2); rg.translate(0, 0, -4300); const rp = rg.attributes.position, rc = [];
    const forR = C('#2a4430'), rock = C('#7b7670'), rock2 = C('#5c5852'), snow = C('#f4f6f8');
    for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), z = rp.getZ(i); const rd = 1 - Math.abs(fbm(x * .0011 + 2, z * .0011 + 5, 5) * 2 - 1), big = fbm(x * .0004 + 7, 1, 2);
      const notch = .25 + .75 * ss(380, 900, Math.abs(x)), edge = ss(-3650, -3900, z) * (1 - ss(-4800, -4950, z)); const y = edge * notch * (100 + 640 * Math.pow(rd, 1.6) * (.45 + .8 * big));
      rp.setY(i, y); const n = fbm(x * .0042, z * .0042, 3), gully = fbm(x * .0062, z * .0035 + 3, 3),   /* Batch 22: slower noise than the grid's 30-50 m spacing, so the snow line no longer breaks into speckles and stripes */ tl = 260 + n * 120, sl = 560 + (n - .5) * 120 - gully * 110;
      col.copy(forR).lerp(C('#3b5a3a'), n * .6); tq.copy(rock).lerp(rock2, gully); col.lerp(tq, ss(tl - 50, tl + 70, y)); col.lerp(snow, ss(sl - 30, sl + 50, y) * (.7 + .3 * gully)); rc.push(col.r, col.g, col.b); }
    shade(rg, rc, () => .2); range.add(new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))); }
  range.renderOrder = -2; range.visible = false; g.add(range);
  g.traverse(o => { o.frustumCulled = false; if (o.renderOrder === 0) o.renderOrder = -1; });
  return { g, mat, ft, ft2, land, fm, fm2, mist, range }; }

let _rm = null;
function riverMat(api, col = '#2c5f6a') { if (!_rm) { const nw = api.newWaterMat(); api.waters.push(nw.wt, nw.rn); _rm = nw.rn; }
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: .1, metalness: .1, normalMap: _rm, normalScale: new THREE.Vector2(.35, .35), transparent: true, opacity: .93, depthWrite: false }); const wu = api.waterU;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { skyCol: wu.skyCol }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 skyCol;').replace('#include <opaque_fragment>', `{ vec3 vd = normalize(vViewPosition); float fr = pow(1. - clamp(dot(normal, vd), 0., 1.), 3.); outgoingLight = mix(outgoingLight, skyCol * .8, .08 + fr * .32); }
    #include <opaque_fragment>`); }; return m; }
// ---------- everything above, put together ----------
function build(scene, api, F, P) {
  const out = { winMats: [], t: 0 }; const R = lcg(7331);
  out.portal = buildDustWall(scene, api);
  // what an animal can't walk through out here (Michael, Batch 12: elk walked through the rail fence): fence lines and tree trunks,
  // in a grid so a check is cheap. The world's own solids (buildings, corrals, rocks) are checked by the game as well.
  out.blockedAt = (x, z, r = .6) => { const G = F.bgrid || (F.bgrid = (() => { const m = new Map(), C = 12, put = (cx, cz, it) => { const k = cx + ',' + cz; let a = m.get(k); if (!a) m.set(k, a = []); a.push(it); };
      for (const sg of F.fenceSegs || []) { const x0 = Math.min(sg[0], sg[2]), x1 = Math.max(sg[0], sg[2]), z0 = Math.min(sg[1], sg[3]), z1 = Math.max(sg[1], sg[3]); for (let cx = Math.floor(x0 / C) - 1; cx <= Math.floor(x1 / C) + 1; cx++) for (let cz = Math.floor(z0 / C) - 1; cz <= Math.floor(z1 / C) + 1; cz++) put(cx, cz, { s: sg }); }
      for (const t of F.treeSpots || []) put(Math.floor(t.x / C), Math.floor(t.z / C), { x: t.x, z: t.z, r: .45 }); return { m, C }; })());
    const a = G.m.get(Math.floor(x / G.C) + ',' + Math.floor(z / G.C)); if (!a) return false;
    for (const it of a) { if (it.s) { const [ax, az, bx, bz] = it.s, ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1, u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2)); if (Math.hypot(ax + ex * u - x, az + ez * u - z) < r + .35) return true; }
      else if (Math.hypot(it.x - x, it.z - z) < it.r + r) return true; } return false; };
  out.steam = steamSystem(scene);
  // the park sign, right where you come out
  { const s = buildParkSign(api), p = F.at(F.signB, 11.5); s.position.set(p.x, api.ground(p.x, p.z) - .1, p.z); s.rotation.y = -p.head - .42; s.userData.solid = 'box'; scene.add(s); out.sign = s; }
  // the big geyser: a low white sinter mound with a vent, a boardwalk curving around the road side
  { const c = F.cone; out.geyser = { x: c.x, z: c.z, y: api.ground(c.x, c.z), on: 0, t: 0, done: false }; out.geyser.jet = buildJet(scene, c.x, out.geyser.y, c.z);
    const bw = woodTex('#8a7660', '60,44,30', 256, 64, 2); bw.wrapS = bw.wrapT = THREE.RepeatWrapping; const bm = M({ map: bw, roughness: .95 }); const g = new THREE.Group(); scene.add(g);
    const toRoad = Math.atan2(F.at(760, 0).x - c.x, F.at(760, 0).z - c.z);
    for (let k = 0; k <= 26; k++) { const a = toRoad - 1.2 + k / 26 * 2.4, r = 24, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; const pl = new THREE.Mesh(new THREE.BoxGeometry(2.4, .12, 2.1), bm); pl.position.set(x, api.ground(x, z) + .45, z); pl.rotation.y = a; pl.castShadow = true; pl.receiveShadow = true; g.add(pl);
      if (k % 3 === 0) for (const sd of [-1.25, 1.25]) { const x2 = c.x + Math.sin(a) * (r + sd), z2 = c.z + Math.cos(a) * (r + sd); const ps = new THREE.Mesh(new THREE.BoxGeometry(.1, 1, .1), bm); ps.position.set(x2, api.ground(x2, z2) + .9, z2); g.add(ps); } }
    { const rail = []; for (let k = 0; k <= 26; k += 3) { const a = toRoad - 1.2 + k / 26 * 2.4; for (const sd of [-1.25, 1.25]) { const x2 = c.x + Math.sin(a) * (24 + sd), z2 = c.z + Math.cos(a) * (24 + sd); (rail[sd > 0 ? 1 : 0] ||= []).push(new THREE.Vector3(x2, api.ground(x2, z2) + 1.36, z2)); } }
      for (const line of rail) for (let k = 0; k + 1 < line.length; k++) { const p0 = line[k], p1 = line[k + 1], L = p0.distanceTo(p1); const r2 = new THREE.Mesh(new THREE.BoxGeometry(.09, .07, L), bm); r2.position.copy(p0).add(p1).multiplyScalar(.5); r2.lookAt(p1); g.add(r2); } }
    // benches on the boardwalk, facing the geyser: seat, legs and a backrest on the outer side
    for (let k = 0; k < 3; k++) { const a = toRoad - .5 + k * .5, x = c.x + Math.sin(a) * 24.55, z = c.z + Math.cos(a) * 24.55, b = new THREE.Group(); b.position.set(x, api.ground(c.x + Math.sin(a) * 24, c.z + Math.cos(a) * 24) + .51, z); b.rotation.y = a;
      add(b, new THREE.Mesh(new THREE.BoxGeometry(1.7, .07, .42), bm), 0, .45, 0); add(b, new THREE.Mesh(new THREE.BoxGeometry(1.7, .26, .06), bm), 0, .78, .2); for (const sx of [-.75, .75]) { add(b, new THREE.Mesh(new THREE.BoxGeometry(.07, .45, .38), bm), sx, .225, 0); add(b, new THREE.Mesh(new THREE.BoxGeometry(.07, .5, .06), bm), sx, .65, .2); } g.add(b); } }
  { const L1 = dec('T0xEIEZBSVRIRlVM'), L2 = dec('R0VZU0VS');
    const face = tex(1024, 400, (c, W, H) => { const R = lcg(12); c.fillStyle = '#4a3324'; c.fillRect(0, 0, W, H); for (let k = 0; k < 140; k++) { c.fillStyle = `rgba(${R() < .5 ? '30,20,14' : '110,80,56'},${.08 + R() * .12})`; c.fillRect(0, R() * H, W, 1 + R() * 3); }
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, H / 2 - 3, W, 6); c.fillStyle = '#ece6d6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 128px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
      c.fillText(L1, W / 2, H * .27, W * .9); c.fillText(L2, W / 2, H * .74, W * .9); });
    const wood = M({ color: '#4a3324', roughness: .9 }), sg = new THREE.Group(), q = F.at(735, -6.8); sg.position.set(q.x, api.ground(q.x, q.z), q.z); sg.rotation.y = -q.head + .4;   // faces drivers coming up the road, turned a little toward them
    add(sg, new THREE.Mesh(new THREE.BoxGeometry(2.3, .9, .1), [wood, wood, wood, wood, M({ map: face, roughness: .85 }), wood]), 0, 1.75, 0); for (const x of [-.7, .7]) add(sg, new THREE.Mesh(new THREE.BoxGeometry(.16, 2.2, .16), wood), x, 1.1, -.12);
    scene.add(sg); out.faithSign = sg; }
  // the big rainbow hot spring: deep blue in the middle, rings of green, yellow and orange, orange fingers running out
  { const p = F.prism; const t = tex(1024, 1024, (c, W, H) => { const cx = W / 2, cy = H / 2, R2 = W / 2; c.clearRect(0, 0, W, H); const rings = [[0, '#0f5f9e'], [.35, '#1c7fb8'], [.55, '#3aa6b8'], [.66, '#8fbf6a'], [.74, '#e0c94a'], [.84, '#e89a32'], [.93, '#c8622a'], [1, 'rgba(170,90,44,0)']];
      const gr = c.createRadialGradient(cx, cy, 0, cx, cy, R2); for (const [o, k] of rings) gr.addColorStop(o, k); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, R2, 0, 7); c.fill();
      const Rr = lcg(5); for (let k = 0; k < 260; k++) { const a = Rr() * 6.283, r0 = R2 * (.8 + Rr() * .1), r1 = R2 * (.95 + Rr() * .05); c.strokeStyle = `rgba(${Rr() < .5 ? '200,96,40' : '214,150,60'},${.25 + Rr() * .3})`; c.lineWidth = 2 + Rr() * 5; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a + (Rr() - .5) * .05) * r1, cy + Math.sin(a + (Rr() - .5) * .05) * r1); c.stroke(); }
      const sh = c.createRadialGradient(cx - R2 * .2, cy - R2 * .2, 0, cx, cy, R2 * .5); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sh; c.fillRect(0, 0, W, H); });
    const m = new THREE.Mesh(drape(api, p.r * 2.5, p.x, p.z, .05, 64), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .18, metalness: .05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.renderOrder = 2; m.receiveShadow = true; m.userData.noCull = true; scene.add(m);
    // Batch 22: the basin's other pools get the same hand-drawn look as the springs by the road: wandering edges, a crusty white rim and
    // colored mats that fade into the ground, in place of perfect circles with hard rings
    // Dec 26 (phone memory): the basin's pools share one ground sheet (their pictures side by side on one canvas) and one water layer, so the phone
    // holds two pieces in place of thirty-eight; each pool is drawn exactly as before
    { const ps = F.pools, cols = Math.ceil(Math.sqrt(ps.length || 1)), rows = Math.ceil(ps.length / cols), T = 512, G = 8, cv = document.createElement('canvas');
      cv.width = cols * (T + G); cv.height = rows * (T + G); const bt = { ctx: cv.getContext('2d'), T, G, cols, W: cv.width, H: cv.height, i: 0, dec: [], wat: [] };
      for (const q of F.pools) roadSpring(scene, api, q.rs ? q : { ...q, kind: q.hue < .5 ? 'blue' : 'green', seed: 4100 + Math.floor(q.hue * 9973) }, bt);
      if (bt.dec.length) { const at = new THREE.CanvasTexture(cv); at.colorSpace = THREE.SRGBColorSpace; at.anisotropy = 8;
        const dec = new THREE.Mesh(mergeGeometries(bt.dec), new THREE.MeshStandardMaterial({ map: at, transparent: true, roughness: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4, vertexColors: true }));
        dec.renderOrder = 2; dec.receiveShadow = true; dec.userData.noCull = true; scene.add(dec);
        const w = new THREE.Mesh(mergeGeometries(bt.wat), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .28, roughness: .04, metalness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
        w.renderOrder = 3; w.userData.noCull = true; scene.add(w); bt.dec.forEach(g => g.dispose()); bt.wat.forEach(g => g.dispose()); } } }
  // rivers: moving water down the channels
  out.rivers = []; for (const [Ln, w] of [[F.river, 9], [F.vly, 8]]) { const pos = [], uv = [], idx = []; let n = 0; for (let k = 0; k < Ln.X.length; k++) { const k0 = Math.max(0, k - 1), k1 = Math.min(Ln.X.length - 1, k + 1), hd = Math.atan2(Ln.X[k1] - Ln.X[k0], -(Ln.Z[k1] - Ln.Z[k0])); const y = Ln.Y[k] - 1.15;
      // each edge of the water stops where its own bank rises out of it, so the shore wanders with the bank (Michael, Batch 16: no straight lines)
      for (const sd of [-1, 1]) { let d = 2.5; const cx = Math.cos(hd) * sd, cz = Math.sin(hd) * sd; while (d < 20 && api.meshY(Ln.X[k] + cx * d, Ln.Z[k] + cz * d) < y + .05) d += .5;
        pos.push(Ln.X[k] + cx * d, y, Ln.Z[k] + cz * d); uv.push(sd < 0 ? 0 : 1, k * 4 / 14); } if (n) { const a = (n - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n++; }
    { const P = pos.slice(); for (let k = 1; k < n - 1; k++) for (let j = 0; j < 2; j++) for (const c of [0, 2]) { const i = (k * 2 + j) * 3 + c; pos[i] = (P[i - 6] + P[i] * 2 + P[i + 6]) / 4; } }   // a soft curve along each shore
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const wm = new THREE.Mesh(geo, riverMat(api)); wm.renderOrder = 2; scene.add(wm); out.rivers.push(wm); }
  // rocks breaking the surface and old logs lying in the water and along the banks (Batch 15)
  { const R = lcg(1515), rg = api.boulderGeo(), N = 520, ri = new THREE.InstancedMesh(rg, M({ color: '#ffffff', roughness: .85 }), N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), cl = new THREE.Color(); let nr = 0;
    const logs = []; const logM = M({ map: barkTex(), color: '#8a7a68', roughness: .95 }), endM = M({ color: '#b9a183', roughness: .9 }), lg = new THREE.CylinderGeometry(1, 1, 1, 10, 1);
    for (const Ln of [F.river, F.vly]) for (let k = 2; k < Ln.X.length - 2; k++) { const hd = Math.atan2(Ln.X[k + 1] - Ln.X[k - 1], -(Ln.Z[k + 1] - Ln.Z[k - 1])), cx = Math.cos(hd), cz = Math.sin(hd), wy = Ln.Y[k] - 1.15;
      for (let t = 0; t < 2; t++) { if (R() > .55 || nr >= N) continue; const lat = (R() - .5) * 2 * (R() < .5 ? 4 : 8.5), x = Ln.X[k] + cx * lat + (R() - .5) * 3, z = Ln.Z[k] + cz * lat + (R() - .5) * 3, gy = api.ground(x, z);
        const r = .25 + Math.pow(R(), 2) * 1.1, y = Math.max(gy, wy - r * .35) - r * .15; ps.set(x, y, z); sc.set(r * (1 + R() * .4), r * (.55 + R() * .3), r); q.setFromEuler(new THREE.Euler(R() * .4, R() * 6, R() * .4)); m4.compose(ps, q, sc); ri.setMatrixAt(nr, m4);
        cl.set(['#7d7468', '#6a645b', '#8e8476', '#5e5850'][nr % 4]); ri.setColorAt(nr++, cl); }
      if (R() < .07) { const L = 4 + R() * 6, rad = .18 + R() * .18, lat = (R() - .5) * 2 * 8, x = Ln.X[k] + cx * lat, z = Ln.Z[k] + cz * lat, a = hd + (R() - .5) * 2.2, gy = api.ground(x, z);
        const g = new THREE.Group(); const lm = new THREE.Mesh(lg, [logM, endM, endM]); lm.scale.set(rad, L, rad); lm.rotation.z = Math.PI / 2; lm.castShadow = true; g.add(lm);
        if (R() < .5) { const rb = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * 2.6, 1), M({ color: '#5a4a3a', roughness: 1, flatShading: true })); rb.position.x = L / 2; rb.scale.set(.5, 1, 1); g.add(rb); }   // the root end
        g.position.set(x, Math.max(gy, wy - rad * .5) + rad * .2, z); g.rotation.set(0, -a + Math.PI / 2, (R() - .5) * .12); scene.add(g); logs.push(g); } }
    ri.count = nr; ri.castShadow = true; ri.receiveShadow = true; ri.computeBoundingSphere(); scene.add(ri); out.riverRocks = nr; out.riverLogs = logs.length; }
  // The terraces: tiers stepping down the hillside toward the road, each a white ledge with a streaked cream-and-orange curtain below its lip
  { const t = F.terr; const curtain = tex(256, 128, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#f3ede0'); gr.addColorStop(.6, '#e8d6b6'); gr.addColorStop(1, '#c98f56'); c.fillStyle = gr; c.fillRect(0, 0, W, H); const Rr = lcg(31);
      for (let k = 0; k < 140; k++) { const x = Rr() * W; c.strokeStyle = `rgba(${Rr() < .6 ? '196,140,84' : '255,255,250'},${.2 + Rr() * .4})`; c.lineWidth = 1 + Rr() * 3; c.beginPath(); c.moveTo(x, Rr() * 20); c.lineTo(x + (Rr() - .5) * 4, H * (.5 + Rr() * .5)); c.stroke(); } });
    curtain.wrapS = THREE.RepeatWrapping; const topM = M({ color: '#f4efe4', roughness: .35 }), sideM = M({ map: curtain, roughness: .6 }), poolM = M({ color: '#a9c9c6', roughness: .08, metalness: .05 });
    const g = new THREE.Group(); scene.add(g); const rp = F.at(4760, 0), toRoad = Math.atan2(rp.x - t.x, rp.z - t.z); out.terraces = [];
    for (const lane of [-.42, -.05, .34]) { let prevY = null; for (let k = 6; k >= 0; k--) { const r = 30 + k * 11, a = toRoad + lane + (R() - .5) * .1, x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r; const gy = api.ground(x, z), w = 10 + R() * 6, h = 2.2 + R() * 1.2;
        const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); for (let j = 0; j <= 14; j++) { const u = j / 14, ang = Math.PI * u; sh.lineTo(-Math.cos(ang) * w / 2 * (1 + .06 * Math.sin(j * 2.3)), Math.sin(ang) * w * .32 * (1 + .1 * Math.sin(j * 1.7))); } sh.lineTo(w / 2, -w * .22); sh.lineTo(-w / 2, -w * .22); sh.closePath();
        const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); const pa = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, (pa.getX(i) + pa.getZ(i)) / 8, pa.getY(i) / h);
        const st = new THREE.Mesh(geo, [topM, sideM]); st.position.set(x, gy - h + 1.1, z); st.rotation.y = a + Math.PI; st.castShadow = true; st.receiveShadow = true; g.add(st);
        const pool = new THREE.Mesh(new THREE.ShapeGeometry(sh, 14), poolM); pool.scale.setScalar(.86); pool.rotation.x = -Math.PI / 2; const pp = new THREE.Group(); pp.position.set(x, gy + 1.13, z); pp.rotation.y = a + Math.PI; pp.add(pool); g.add(pp);
        out.terraces.push({ x, y: gy + 1.2, z }); } }
    const snag = M({ color: '#a39d92', roughness: 1 }); for (let k = 0; k < 7; k++) { const a = toRoad + (R() - .5) * 1.1, r = 40 + R() * 50, x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r; const tr = new THREE.Mesh(new THREE.CylinderGeometry(.06, .16, 4 + R() * 4, 6), snag); tr.position.set(x, api.ground(x, z) + 3, z); tr.rotation.z = (R() - .5) * .3; tr.castShadow = true; g.add(tr); } }
  out.trees = forest(scene, api, F, P);
  out.life = meadowLife(scene, api, F, P);   // grass that sways, wildflowers, sage (Batch 13)
  // a little sagebrush in the open valleys
  { const geo = api.sageGeo(), sm = api.sageMat(); const n = 1800, inst = new THREE.InstancedMesh(geo, sm, n); inst.customDepthMaterial = sm.userData.depth; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(); let k = 0;
    for (let t = 0; t < n * 3 && k < n; t++) { const b = 3420 + R() * 1150, sd = R() < .5 ? -1 : 1, lat = sd * (9 + Math.pow(R(), 1.5) * 200); const pp = F.at(b, lat); if (F.vly.near(pp.x, pp.z, 12)) continue; const sc = .6 + R() * .7; s.set(sc, sc * .8, sc); p.set(pp.x, api.ground(pp.x, pp.z) - .05, pp.z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6); m.compose(p, q, s); inst.setMatrixAt(k, m); c.set('#b9c2a0').multiplyScalar(.85 + R() * .2); inst.setColorAt(k++, c); }
    inst.count = k; inst.castShadow = true; scene.add(inst); }
  // the meadows: buck-and-rail fence on the right, a post-and-wire fence on the left, both with a gap here and there
  { const pr = lcg(6161), wood = M({ color: '#a59e91', roughness: .95 }), post = M({ color: '#5d4c3b', roughness: 1 }); const legs = [], rails = [], posts = [], wires = [];
    const runs = (b0, b1, step, gapP) => { const out = []; let cur = []; for (let b = b0; b <= b1; b += step) { if (pr() < gapP && cur.length > 6) { out.push(cur); cur = []; b += step * (3 + pr() * 5); continue; } cur.push(b); } if (cur.length > 1) out.push(cur); return out; };
    for (const run of runs(2470, 3400, 3.6, .012)) { let prev = null; for (const b of run) { const lat = 11.5 + Math.sin(b * .011) * 1.2, p = F.at(b, lat), y = api.ground(p.x, p.z), hd = p.head; const fx = Math.sin(hd), fz = -Math.cos(hd);
        legs.push({ x: p.x, y, z: p.z, hd, t: .62 }, { x: p.x, y, z: p.z, hd, t: -.62 }); const cur = { x: p.x, y, z: p.z, hd };
        if (prev) { for (const h of [.42, .78, 1.12]) rails.push({ a: prev, b: cur, h }); (F.fenceSegs ||= []).push([prev.x, prev.z, cur.x, cur.z]); } prev = cur; } }
    for (const run of runs(2480, 3390, 5, .008)) { let prev = null; for (const b of run) { const lat = -(13.5 + Math.sin(b * .009 + 2) * 1.5), p = F.at(b, lat), y = api.ground(p.x, p.z); posts.push({ x: p.x, y, z: p.z, r: pr() }); const cur = { x: p.x, y, z: p.z };
        if (prev) { for (const h of [.55, .85, 1.12]) wires.push(prev.x, prev.y + h, prev.z, cur.x, cur.y + h, cur.z); (F.fenceSegs ||= []).push([prev.x, prev.z, cur.x, cur.z]); } prev = cur; } }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), ps = new THREE.Vector3();
    const legG = new THREE.CylinderGeometry(.065, .075, 2.1, 6); const LI = new THREE.InstancedMesh(legG, wood, legs.length);
    legs.forEach((l, k) => { e.set(0, -l.hd, 0, 'YXZ'); q.setFromEuler(e); const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), l.t); q.multiply(tilt); ps.set(l.x, l.y + .78, l.z); m4.compose(ps, q, sc); LI.setMatrixAt(k, m4); });
    const railG = new THREE.CylinderGeometry(.06, .07, 1, 6); railG.rotateX(Math.PI / 2); const RI = new THREE.InstancedMesh(railG, wood, rails.length); const up = new THREE.Vector3(0, 1, 0);
    rails.forEach((r, k) => { const ax = r.a.x + Math.cos(r.a.hd) * .28, az = r.a.z + Math.sin(r.a.hd) * .28, bx = r.b.x + Math.cos(r.b.hd) * .28, bz = r.b.z + Math.sin(r.b.hd) * .28; const A = new THREE.Vector3(ax, r.a.y + r.h, az), B2 = new THREE.Vector3(bx, r.b.y + r.h, bz);
      ps.copy(A).add(B2).multiplyScalar(.5); m4.lookAt(B2, A, up); q.setFromRotationMatrix(m4); sc.set(1, 1, A.distanceTo(B2) + .5); m4.compose(ps, q, sc); RI.setMatrixAt(k, m4); }); sc.set(1, 1, 1);
    const postG = new THREE.CylinderGeometry(.055, .06, 1.3, 5); postG.translate(0, .65, 0); const PI2 = new THREE.InstancedMesh(postG, post, posts.length);
    posts.forEach((o, k) => { q.setFromAxisAngle(up, o.r * 6); ps.set(o.x, o.y - .05, o.z); m4.compose(ps, q, sc); PI2.setMatrixAt(k, m4); });
    for (const im of [LI, RI, PI2]) { im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#4a4845', transparent: true, opacity: .7 }))); }
  // the big peaks behind the meadows (his photos): dark forest on the lower slopes, bare grey rock, snow on the tops and down the gullies.
  // Their own mesh with the haze painted in, so they stay crisp and white on a clear day.
  { const forC = C('#27412a'), forC2 = C('#3b5a33'), rockC = C('#7a746a'), rockC2 = C('#5f5a53'), snowC = C('#f3f5f7'), hazeC = C('#a6b6c8'), col = new THREE.Color(), tq = new THREE.Color();
    for (const sd of [-1, 1]) { const NU = 110, NV = 46, B0 = 2050, B1 = 3900, D0 = 1500, D1 = 3600, pos = [], cols = [], idx = [];
      for (let v = 0; v <= NV; v++) for (let u = 0; u <= NU; u++) { const b = B0 + (B1 - B0) * u / NU, dd = D0 + (D1 - D0) * Math.pow(v / NV, 1.3), p = F.at(b, sd * dd); const x = p.x, z = p.z;
        const rd = 1 - Math.abs(fbm(x * .0015 + (sd > 0 ? 3 : 8), z * .0015, 5) * 2 - 1), big = fbm(x * .0005 + 1, z * .0005 + (sd > 0 ? 2 : 6), 2);
        const env = ss(D0, D0 + 600, dd) * (1 - ss(D1 - 700, D1, dd)) * ss(B0, B0 + 350, b) * (1 - ss(B1 - 350, B1, b));
        const y = -260 + 240 * ss(0, .25, env) + env * (130 + 720 * Math.pow(rd, 1.7) * (.35 + .9 * big)) + (fbm(x * .01, z * .01, 2) - .5) * 30 * env;
        pos.push(x, y, z);
        const n = fbm(x * .0055, z * .0055, 3), gully = fbm(x * .0075 + 5, z * .0035, 3), tl = 330 + n * 120, sl = 540 + (n - .5) * 150 - gully * 130;
        col.copy(forC).lerp(forC2, fbm(x * .008, z * .008, 2) * .7); tq.copy(rockC).lerp(rockC2, n); col.lerp(tq, ss(tl - 60, tl + 80, y)); col.lerp(snowC, ss(sl - 40, sl + 60, y) * (.75 + .25 * gully));
        cols.push(col.r, col.g, col.b);
        if (u < NU && v < NV) { const a0 = v * (NU + 1) + u, a1 = a0 + 1, c0 = a0 + NU + 1, c1 = c0 + 1; if (sd > 0) idx.push(a0, c0, a1, a1, c0, c1); else idx.push(a0, a1, c0, a1, c1, c0); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      shade(geo, cols, (x, y, z) => .14); const mt = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }); const range = new THREE.Mesh(geo, mt); range.userData.noCull = true; range.frustumCulled = false; scene.add(range); (out.ranges ||= []).push(range); } }
  // big summer cumulus over the meadows: soft white tops, grey-blue bellies
  { const ct = tex(512, 320, (g, W, H) => { const R = lcg(808); g.clearRect(0, 0, W, H); const puff = (x, y, r, top) => { const gr = g.createRadialGradient(x, y - r * .25, r * .1, x, y, r); gr.addColorStop(0, top ? 'rgba(255,255,255,.95)' : 'rgba(214,222,232,.9)'); gr.addColorStop(.78, top ? 'rgba(246,248,251,.9)' : 'rgba(186,197,212,.8)'); gr.addColorStop(1, 'rgba(200,210,224,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      for (let k = 0; k < 26; k++) puff(80 + R() * 350, 215 + R() * 40, 40 + R() * 40, false); for (let k = 0; k < 40; k++) { const x = 70 + R() * 370, y = 120 + R() * 110 + Math.abs(x - 256) * .25; puff(x, y, 36 + R() * 58 * (1 - Math.abs(x - 256) / 300), true); } });
    const pr = lcg(5150); for (let k = 0; k < 26; k++) { const ahead = k >= 14, b = ahead ? 2900 + pr() * 2200 : 2150 + pr() * 1500, sd = pr() < .5 ? -1 : 1, p = F.at(b, sd * (ahead ? 200 + pr() * 1400 : 1300 + pr() * 1500)); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, fog: false, depthWrite: false, transparent: true, opacity: .95 }));
      const w = 380 + pr() * 420; sp.scale.set(w, w * .62, 1); sp.position.set(p.x, 560 + pr() * 380, p.z); sp.userData.noCull = true; scene.add(sp); (out.clouds ||= []).push(sp); } }
  // wildlife: friendly, out in the meadows and never on the road
  out.beasts = []; { const B = out.beasts, rr = lcg(99);
    const hp = (b, lat) => F.at(b, lat);
    let p = hp(1700, -95); herd(scene, api, B, 'bison', p.x, p.z, 6, 22, rr);
    p = hp(1950, 40); herd(scene, api, B, 'elk', p.x, p.z, 4, 14, rr);
    p = hp(2200, -30); herd(scene, api, B, 'bison', p.x, p.z, 2, 4, rr);
    p = hp(3560, 60); herd(scene, api, B, 'bison', p.x, p.z, 12, 30, rr, { calves: true });
    p = hp(3820, -110); herd(scene, api, B, 'bison', p.x, p.z, 14, 40, rr, { calves: true });
    p = hp(3700, 20); herd(scene, api, B, 'bison', p.x, p.z, 3, 5, rr, { calves: true });
    p = hp(4080, 140); herd(scene, api, B, 'bison', p.x, p.z, 10, 34, rr, { calves: true });
    p = hp(3960, 28); herd(scene, api, B, 'pronghorn', p.x, p.z, 5, 10, rr, { calves: true });
    p = hp(4300, -60); herd(scene, api, B, 'elk', p.x, p.z, 6, 16, rr, { calves: true });
    { const w = hp(3900, 230); herd(scene, api, B, 'wolf', w.x, w.z, 4, 6, rr, { walk: true, dir: w.head }); }
    // the wide valley: herds spread across the whole valley, bears with cubs, a pair of wolves closer in
    for (const [b, lat, n, r] of [[3600, -200, 16, 40], [3950, 92, 10, 28], [4200, -165, 14, 36], [4430, 125, 12, 30], [4520, -95, 8, 22]]) { p = hp(b, lat); herd(scene, api, B, 'bison', p.x, p.z, n, r, rr, { calves: true }); }
    for (const [b, lat, n, r] of [[3650, 150, 8, 20], [4010, -62, 8, 18], [4460, -140, 10, 24], [3520, -120, 6, 14]]) { p = hp(b, lat); herd(scene, api, B, 'elk', p.x, p.z, n, r, rr, { calves: true }); }
    p = hp(3780, 78); herd(scene, api, B, 'bear', p.x, p.z, 3, 4, rr, { cubs: true }); p = hp(4250, -88); herd(scene, api, B, 'bear', p.x, p.z, 2, 3, rr, { cubs: true });
    { const w = hp(4150, 100); herd(scene, api, B, 'wolf', w.x, w.z, 2, 3, rr, { walk: true, dir: w.head + Math.PI }); }
    p = hp(4840, -40); herd(scene, api, B, 'elk', p.x, p.z, 7, 14, rr, { calves: true });
    p = hp(4700, 30); herd(scene, api, B, 'elk', p.x, p.z, 2, 3, rr);
    for (const [b, lat, k, n, r] of [[5150, 70, 'elk', 6, 16], [5420, -90, 'bison', 7, 20], [5700, 55, 'pronghorn', 5, 10], [5880, -60, 'elk', 4, 10]]) { p = hp(b, lat); herd(scene, api, B, k, p.x, p.z, n, r, rr, { calves: true }); }
    // a lot more wildlife (Michael, Dec 22, Batch 8), most of all in Lamar: big bison herds out across the valley and a few close to the
    // road, elk and pronghorn bands, a third bear family, a wolf pack on the near hill. Bison in the white basin, elk and pronghorn on the meadows.
    const more = [[3500, 38, 'bison', 6, 12], [3580, -46, 'bison', 9, 18], [3690, 85, 'bison', 18, 34], [3880, -105, 'bison', 22, 46], [3990, 95, 'bison', 16, 34], [4120, -42, 'bison', 7, 14],
      [4280, 115, 'bison', 20, 44], [4380, -100, 'bison', 18, 40], [4500, 60, 'bison', 8, 16], [3760, -180, 'elk', 9, 22], [4060, 130, 'elk', 10, 24], [4340, 95, 'elk', 7, 16],
      [3620, 105, 'pronghorn', 7, 14], [4180, -125, 'pronghorn', 8, 16], [4470, -30, 'pronghorn', 4, 8],
      [520, 60, 'bison', 4, 10], [900, -110, 'bison', 5, 12], [1240, 120, 'elk', 5, 12], [1620, 70, 'elk', 6, 14], [2050, -120, 'bison', 6, 16],
      [2560, -150, 'elk', 8, 20], [2780, 160, 'pronghorn', 6, 12], [3060, -95, 'elk', 6, 14], [3300, 200, 'bison', 8, 20]];
    for (const [b, lat, k, n, r] of more) { p = hp(b, lat); herd(scene, api, B, k, p.x, p.z, n, r, rr, { calves: true }); }
    p = hp(4600, 120); herd(scene, api, B, 'bear', p.x, p.z, 3, 4, rr, { cubs: true });
    { const w = hp(3640, 120); herd(scene, api, B, 'wolf', w.x, w.z, 3, 5, rr, { walk: true, dir: w.head }); } }
  // the state-line sign, just before home
  { const s = buildLineSign(), p = F.at(P.L - F.b0 - 300, 10.5); s.position.set(p.x, api.ground(p.x, p.z) - .05, p.z); s.rotation.y = -p.head - .35; s.userData.solid = 'box'; scene.add(s); out.mt = s; }
  buildHome(scene, api, F, out);
  out.bd = buildBackdrop(); scene.add(out.bd.g);
  // pull over beside the big geyser and honk: she wakes up (any time she is resting), and the first time earns her badge
  out.honk = (x, z, v) => { const G = out.geyser; if (G.on || Math.abs(v) > 3.5 || Math.hypot(x - G.x, z - G.z) > 75) return false; G.on = 1; G.t = 0; G.acc = 0; out.faithful = true; return true; };
  // vents: little steam sources around the basin, the spring and the terraces
  out.vents = []; for (const p of F.pools) out.vents.push({ x: p.x, y: api.ground(p.x, p.z) + .2, z: p.z, r: p.r * .6, rate: p.ex ? 2.6 : p.rs ? .9 : 1.4, sz: p.ex ? 3.4 : p.rs ? 2.4 : 3, a: p.rs ? .34 : undefined });
  for (let k = 0; k < 14; k++) { const b = 420 + R() * 940, lat = (R() < .5 ? -1 : 1) * (18 + R() * 120); const p = F.at(b, lat); out.vents.push({ x: p.x, y: api.ground(p.x, p.z) + .1, z: p.z, r: .6, rate: .7, sz: 2.2 }); }
  out.vents.push({ x: F.prism.x, y: F.prism.y, z: F.prism.z, r: F.prism.r * .7, rate: 7, sz: 9, a: .32 }); for (const t of out.terraces) if (R() < .5) out.vents.push({ x: t.x, y: t.y, z: t.z, r: 2, rate: .5, sz: 3 });
  out.vents.push({ x: F.cone.x, y: out.geyser.y + .15, z: F.cone.z, r: .4, rate: 1.2, sz: 2.5 });
  extras(scene, api, F, P, out);
  out.F = F; out.update = (t, dt, R0, cam, pxH) => update(out, t, dt, R0, cam, pxH, api); out.jump = { dx: XB, dz: -2 };
  return out; }

const _v = new THREE.Vector3();
function update(o, t, dt, R, cam, pxH, api) { o.t += dt; const F = o.F;
  { const P = o.wall || {}; o.portal.update(t, P.a || 0, P.x || 0, P.z ?? PORTAL_Z - 300, P.y || 0); }
  if (o.life && cam) { o.life.windU.value = t; const cp = cam.position; for (const c of o.life.chunks) { const v = Math.hypot(c.c.x - cp.x, c.c.z - cp.z) < 300; for (const m of c.meshes) m.visible = v; } }
  // steam
  const S = o.steam; S.U.scale.value = pxH / (2 * Math.tan(cam.fov * Math.PI / 360)); if (cam.parent === null && R) { }
  const near = (x, z, r) => R && Math.hypot(R.x - x, R.z - z) < r;
  for (const v of o.vents) { if (!near(v.x, v.z, 700)) continue; v.acc = (v.acc || 0) + dt * v.rate; while (v.acc > 1) { v.acc -= 1; const a = Math.random() * 6.28, r = Math.random() * v.r; S.emit(v.x + Math.cos(a) * r, v.y, v.z + Math.sin(a) * r, 0, 1.2 + Math.random(), 0, v.sz, 4 + Math.random() * 3, v.sz * .5, v.a ?? .42); } }
  // the big geyser plays for half a minute once you pull over beside her and honk (Michael, Dec 22)
  const G = o.geyser;
  if (G.on) { G.t += dt; const k = G.t < 4 ? G.t / 4 : G.t < 26 ? 1 : Math.max(0, 1 - (G.t - 26) / 6); if (G.t > 32) G.on = 0; G.jet?.update(G.t, k, dt);
    G.acc = (G.acc || 0) + dt * 70 * k; while (G.acc > 1) { G.acc -= 1; const v = 22 + Math.random() * 14 * k; S.emit(G.x + (Math.random() - .5) * .8, G.y + .3, G.z + (Math.random() - .5) * .8, (Math.random() - .5) * 1.6, v, (Math.random() - .5) * 1.6, 2.2 + Math.random() * 2, 3.2 + Math.random() * 2, 2.4, .62); } }
  else if (G.jet?.g.visible) G.jet.update(0, 0, dt);
  S.update(dt);
  // the falls far ahead stay straight ahead
  // in Gerlach, before the swirl, nothing of the far country shows: no falls, no snowy peaks, no summer clouds (Batch 12)
  { const pre = !!R && !R.cred && R.x < XB * .5; for (const m of [o.bd.g, ...(o.ranges || []), ...(o.clouds || [])]) m.visible = !pre; }
  if (cam) { const bd = o.bd; const by = R ? api.ground(R.x, R.z) : cam.position.y - 4; bd.g.position.set(cam.position.x, by - 40, cam.position.z);
    // a still backdrop (Michael, Batch 11): it no longer swings with the General's heading; it holds one compass direction, the way the road runs overall
    if (bd.bear == null) { const a = F.at(400, 0), b = F.at(3800, 0); bd.bear = Math.atan2(-(b.x - a.x), -(b.z - a.z)); } bd.g.rotation.y = bd.bear; bd.ft.offset.y = (bd.ft.offset.y + dt * .5) % 1; bd.ft2.offset.y = (bd.ft2.offset.y + dt * .8) % 1;
    for (const m of bd.mist) { const q = m.userData.base, w = Math.sin(o.t * .5 + q.ph); m.position.set(q.x + w * 6, q.y + w * 4, q.z); m.scale.setScalar(q.s * (1 + .08 * w)); m.material.opacity = .72 + .12 * w; }
    const rb = R ? (R.s != null ? R.s - F.b0 : (F.mq(R.x, R.z)?.b ?? 9e9)) : 9e9, mw = F.meadW(rb); bd.range.visible = true; bd.range.scale.y = 1; }   // the tall snowy peaks stay up the whole run (Batch 11)
  // animals idle: graze (a slow turn now and then), walk, the wolves trot their ridge
  for (const a of o.beasts) { if (!R || !near(a.x, a.z, 900)) continue; a.t += dt; const g = a.g;
    if (a.mode === 'walk') { let nx = g.position.x + Math.sin(a.dir) * a.sp * dt, nz = g.position.z - Math.cos(a.dir) * a.sp * dt;
      if (o.solidAt?.(nx, nz, a.br ?? .7)) { for (const tw of [.6, -.6, 1.2, -1.2, 2, -2, Math.PI]) { const d2 = a.dir + tw, qx = g.position.x + Math.sin(d2) * a.sp * dt, qz = g.position.z - Math.cos(d2) * a.sp * dt; if (!o.solidAt(qx, qz, a.br ?? .7)) { a.dir = d2; nx = qx; nz = qz; break; } } }   // around a fence or a tree, never through it
      if (!o.solidAt?.(nx, nz, a.br ?? .7)) { g.position.x = nx; g.position.z = nz; } const dh = Math.hypot(g.position.x - a.home.x, g.position.z - a.home.z); if (dh > a.home.r * 6) a.dir += Math.PI;
      g.rotation.y = -a.dir + Math.PI; g.position.y = api.ground(g.position.x, g.position.z) + Math.abs(Math.sin(a.t * 6 + a.ph)) * .06; }
    else if (a.t > 6 + (a.ph % 1) * 6) { a.t = 0; a.turn = (Math.random() - .5) * 1.2; } if (a.turn) { const st = Math.sign(a.turn) * Math.min(Math.abs(a.turn), dt * .4); g.rotation.y += st; a.turn -= st; if (Math.abs(a.turn) < .01) a.turn = 0; } }
  // spotting a bear cub and a wolf on the same run
  if (R && !o.spotted) for (const a of o.beasts) { if (a.kind === 'bear' && a.calf && near(a.g.position.x, a.g.position.z, 80)) o.sawCub = true; if (a.kind === 'wolf' && near(a.g.position.x, a.g.position.z, 140)) o.sawWolf = true; if (o.sawCub && o.sawWolf) { o.spotted = true; break; } }
  // the horses wander their corral
  for (const h of o.horses || []) { h.t -= dt; if (h.t <= 0) { h.t = 4 + Math.random() * 8; const b = h.box, H = F.home; const f = (Math.random() - .5) * 2 * b.hd, r = (Math.random() - .5) * 2 * b.hw; h.tx = b.c.x + H.fx * f + H.rx * r; h.tz = b.c.z + H.fz * f + H.rz * r; }
    const g = h.g, dx = h.tx - g.position.x, dz = h.tz - g.position.z, d = Math.hypot(dx, dz); if (d > .3) { const want = Math.atan2(dx, dz); let dd = want - g.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); g.rotation.y += dd * Math.min(1, dt * 1.5); if (Math.abs(dd) < .4) { const sp = 1.1 * dt; g.position.x += Math.sin(g.rotation.y) * sp; g.position.z += Math.cos(g.rotation.y) * sp; }
      g.position.y = api.ground(g.position.x, g.position.z) + Math.abs(Math.sin(o.t * 4 + h.ph)) * .04; } }
  // trout rising in the pond when you are close
  if (R && o.rings && near(F.pond.x, F.pond.z, 150)) { o.nextRise = (o.nextRise ?? 1) - dt; if (o.nextRise <= 0) { o.nextRise = 2.2 + Math.random() * 3.5; const a = Math.random() * 6.28, e = Math.sqrt(Math.random()) * .7, p = F.pond; const x = p.x + (p.fx * Math.cos(a) * p.A + p.rx * Math.sin(a) * p.B) * e, z = p.z + (p.fz * Math.cos(a) * p.A + p.rz * Math.sin(a) * p.B) * e;
      const r = o.rings.find(q => q.t > 1.8); if (r) { r.t = 0; r.m.position.set(x, o.pondY + .03, z); r.m.visible = true; } if (Math.random() < .55 && o.fish.t > 1) { o.fish.t = 0; o.fish.x = x; o.fish.z = z; o.fish.a = Math.random() * 6.28; o.fish.m.visible = true; }
      if (Math.random() < .5) { const r2 = o.rings.find(q => q.t > 1.8); if (r2) { r2.t = -.25; r2.m.position.set(x + .3, o.pondY + .03, z - .2); r2.m.visible = true; } } } }
  for (const r of o.rings || []) if (r.t <= 1.8) { r.t += dt; const u = Math.max(0, r.t) / 1.8; r.m.scale.setScalar(.3 + u * 3.2); r.m.material.opacity = r.t < 0 ? 0 : (1 - u) * .7; if (r.t > 1.8) r.m.visible = false; }
  if (o.fish && o.fish.t <= .6) { const f = o.fish; f.t += dt; const u = f.t / .6; f.m.position.set(f.x + Math.sin(f.a) * (u - .5) * 1.1, o.pondY + Math.sin(u * Math.PI) * .7, f.z + Math.cos(f.a) * (u - .5) * 1.1); f.m.rotation.set(0, f.a, 0); f.m.rotateX((u - .5) * 2.4); if (f.t > .6) f.m.visible = false; }
  if (o.raft) o.raft.position.y = o.pondY + .16 + Math.sin(o.t * 1.3) * .025;
  extrasUpdate(o, dt, R, api);
}

// the whiteout drawn over the view: thickest across the sky and the edges, thinner low in the middle where the General is,
// with billows of dust drifting across (tan), which turn to rising hot spring steam (white)
export function makeWhiteout() { const U = { t: { value: 0 }, k: { value: 0 }, thin: { value: 0 }, col: { value: new THREE.Color() }, steam: { value: 0 }, asp: { value: 1 }, car: { value: new THREE.Vector2(.5, .4) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float t, k, thin, steam, asp; uniform vec3 col; uniform vec2 car;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fb(vec2 p){ float s = 0., q = .5; for (int i = 0; i < 4; i++){ s += q * n(p); p *= 2.02; q *= .5; } return s; }
      void main(){ vec2 p = vUv; vec2 q = vec2((p.x - .5) * asp, p.y);
        vec2 drift = mix(vec2(t * .09, t * .015), vec2(t * .02, -t * .07), steam);   // dust blows across, steam rises
        float b = fb(q * 2.6 + drift) * .65 + fb(q * 6.5 + drift * 1.7 + 3.1) * .35;
        // while it rolls in: thickest across the sky and the edges first
        float sky = smoothstep(.42, .9, p.y), edge = smoothstep(.25, .62, abs(p.x - .5) * 1.25 + abs(p.y - .3) * .55);
        float a0 = clamp(.30 + .62 * sky + .28 * edge + (b - .5) * .55, 0., 1.) * k;
        // fully in: one even sheet over the whole view; only a faint shape of the General and its lamps right where it sits
        float full = smoothstep(.55, .9, k), win = 1. - .16 * smoothstep(.2, .0, length(vec2((p.x - car.x) * asp * .9, (p.y - car.y) * 1.4)));
        float a = mix(a0, win, full);
        // thinning: the steam clears from near (the bottom of the view) to far (the sky), in soft billows
        float front = thin * 1.5 - .25 + (b - .5) * .22;
        a *= smoothstep(front - .05, front + .28, p.y);
        vec3 c = col * (.9 + .2 * b);
        gl_FragColor = vec4(c, clamp(a, 0., 1.)); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q);
  return { scene: sc, cam: new THREE.Camera(), U }; }
// ---------- over the Y once the last trail is done: the same glowing dust wall standing far off on the northern horizon, no words ----------
export function glow(scene, k = 1) { const W = buildDustWall(scene, null, [[0, 170, 4, .85], [-60, 220, 5, .6]]); W.g.renderOrder = 4;
  const h = new THREE.Mesh(new THREE.PlaneGeometry(900, 160), new THREE.MeshBasicMaterial({ map: softTex(), color: '#ffb46a', transparent: true, opacity: .35 * Math.max(.6, k), depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); h.position.set(0, 60, -700); h.renderOrder = 3; scene.add(h);
  W.g.children.forEach(m => { if (m.material?.uniforms?.base) { m.material.uniforms.base.value.set('#cdb08a'); m.material.uniforms.shade.value.set('#9a7f62'); m.material.uniforms.lit.value.set('#ffe2a6'); } });
  // vis 0..1: it belongs over the Y; it fades out once the General is well past it and stays out of finish replays (Michael, Dec 25)
  return { update(t, cam, vis = 1) { const v = Math.max(0, Math.min(1, vis)); W.g.visible = h.visible = v > .01; if (!W.g.visible) return; h.material.opacity = .35 * Math.max(.6, k) * v;
    W.update(t * .6, Math.min(1.3, .6 + .7 * k) * v, 0, -640, -2); } }; }

// ---------- extras: the bison jam, the valley's sounds, the welcomes at home, the rod on the dock, the yard fire, the trophy room ----------
function extras(scene, api, F, P, out) { const R = lcg(4242), H = F.home;
  // the bison jam: a herd waiting off the road in the valley crosses as you come, and you wait while they amble past
  { const jb = 3720, a = F.at(jb, 0), n0 = F.at(jb, 1), nx = n0.x - a.x, nz = n0.z - a.z, f2 = F.at(jb + 2, 0), fl = Math.hypot(f2.x - a.x, f2.z - a.z) || 1, fx = (f2.x - a.x) / fl, fz = (f2.z - a.z) / fl;
    const list = []; for (let k = 0; k < 12; k++) { const calf = k % 4 === 3, g = beast('bison', null, calf); if (!g) continue; const u = (R() - .5) * 24, lat = -6.5 - k * 1.05 - R() * 3;
      const x = a.x + fx * u + nx * lat, z = a.z + fz * u + nz * lat; g.position.set(x, api.ground(x, z), z); g.rotation.y = -Math.atan2(nx, -nz) + (R() - .5) * .3; scene.add(g);   // facing the way they cross (they walked backward before)
      list.push({ g, u, lat, sp: 1.2 + R() * .4, stop: 26 + R() * 18, ph: R() * 6 }); }
    out.jam = { b: jb, a, nx, nz, fx, fz, list, on: false }; }
  // the valley's sounds: an elk bugles across the valley, a wolf howls far off
  out.cues = [[3540, 'bugle', .8], [3870, 'howl', .7], [4040, 'bugle', .55], [4170, 'howl', 1], [4380, 'bugle', .7]].map(([b, kind, v]) => ({ b, kind, v, done: false })); out.sfx = [];
  // rods and a tackle box left on the dock
  if (out.dock) { const g = new THREE.Group(), rodM = M({ color: '#2a2a2e', roughness: .35, metalness: .4 }), cork = M({ color: '#b48a5a', roughness: .9 }), reel = M({ color: '#9aa0a6', roughness: .3, metalness: .8 });
    // four rods, one for each of the family (Michael, Dec 22, Batch 9), leaning side by side along the rail
    for (let k = 0; k < 4; k++) { const dz = -k * .62, b0 = new THREE.Vector3(.5, .04, -1.5 + dz), top = new THREE.Vector3(1.0, .74, -.08 + dz), dir = top.clone().sub(b0).normalize(), L = 2.6;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(.006, .014, L, 6), rodM); rod.position.copy(b0).addScaledVector(dir, L / 2); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(rod);
      const hd = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .34, 8), cork); hd.position.copy(b0).addScaledVector(dir, .2); hd.quaternion.copy(rod.quaternion); g.add(hd);
      const rl = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .04, 12), reel); rl.position.copy(b0).addScaledVector(dir, .42).add(new THREE.Vector3(0, -.05, 0)); rl.rotation.z = Math.PI / 2; g.add(rl); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(.42, .22, .26), M({ color: '#2f5a3a', roughness: .6 })); box.position.set(-.45, .15, -1.1); box.rotation.y = .3; box.castShadow = true; g.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(.14, .03, .05), reel); lid.position.set(-.45, .27, -1.1); lid.rotation.y = .3; g.add(lid); out.dock.add(g); }
  // the yard fire: a stone ring and split logs, lit after the credits when the stars come out
  { const p = H.P(13, 13), y = api.ground(p.x, p.z), g = new THREE.Group(); g.position.set(p.x, y, p.z); scene.add(g); const stone = M({ color: '#7b7470', roughness: 1 });
    for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, r = new THREE.Mesh(new THREE.DodecahedronGeometry(.24, 0), stone); r.scale.set(1, .7, 1); add(g, r, Math.cos(a) * .95, .12, Math.sin(a) * .95); }
    const lg = M({ map: barkTex(), color: '#8a7a68', roughness: 1 }); for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.08, .09, 1.1, 7), lg); l.rotation.set(1.1, k * 1.57, 0); add(g, l, 0, .3, 0); }
    // the fire scene (Michael, Dec 22, Batch 9): the camera looks across the fire at the family on four stumps, Barrett at their feet
    const cu = { x: -.8 * H.fx + .6 * H.rx, z: -.8 * H.fz + .6 * H.rz }, seats = [];
    for (const a of [-1.05, -.36, .36, 1.05]) { const c = Math.cos(Math.PI + a), s2 = Math.sin(Math.PI + a), dx = cu.x * c - cu.z * s2, dz = cu.x * s2 + cu.z * c, x = p.x + dx * 2.35, z = p.z + dz * 2.35;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(.24, .27, .44, 9), lg); st.position.set(x, api.ground(x, z) + .2, z); st.castShadow = st.receiveShadow = true; scene.add(st); seats.push({ x, y: api.ground(x, z) + .44, z, face: Math.atan2(p.x - x, p.z - z) }); }
    const polar = (a, r) => { const c = Math.cos(Math.PI + a), s2 = Math.sin(Math.PI + a); return { x: p.x + (cu.x * c - cu.z * s2) * r, z: p.z + (cu.x * s2 + cu.z * c) * r }; };   // a spot around the fire, same angles as the stumps
    const cam = { x: p.x + cu.x * 6.6, z: p.z + cu.z * 6.6 }; out.fireScene = { c: { x: p.x, y, z: p.z }, seats, cam: { x: cam.x, y: api.ground(cam.x, cam.z) + 1.9, z: cam.z }, away: { x: -cu.x, z: -cu.z }, lie: polar(1.45, 2.0), polar, ring: 1.25 };   // Barrett lies beside Landon, at the end of his stump on the outside (Batch 15)   // at the feet of the end seat, outside the stone ring (Batch 11: he walked through the fire)
    const flameT = tex(64, 128, (c, W, Hh) => { const gr = c.createRadialGradient(32, 100, 2, 32, 80, 60); gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(.3, 'rgba(255,170,60,.9)'); gr.addColorStop(.7, 'rgba(220,70,20,.35)'); gr.addColorStop(1, 'rgba(120,20,0,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(32, 4); c.quadraticCurveTo(60, 70, 50, 110); c.quadraticCurveTo(32, 128, 14, 110); c.quadraticCurveTo(4, 70, 32, 4); c.fill(); });
    const fl = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.1), new THREE.MeshBasicMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); m.position.y = 1.15; m.rotation.y = k * 1.05; m.visible = false; g.add(m); fl.push(m); }
    const glowM = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: softTex(), color: '#ff8a3a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); glowM.rotation.x = -Math.PI / 2; glowM.position.y = .06; g.add(glowM);
    const light = new THREE.PointLight('#ff9a4a', 0, 34, 1.6); light.position.y = 1.4; g.add(light); out.fire = { g, fl, glow: glowM, light, on: 0 }; }
  // the trophy room inside the garage: one wall of the family's badges, postcards, records and the gold frame
  if (out.gar) { out.gar.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(out.gar), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
    const span = Math.max(4, Math.min(sz.x, sz.z) * .78), Wd = Math.min(9.6, span), Dp = Math.min(7, span * .85), Ht = Math.min(4.2, Math.max(3, sz.y * .55));
    const g = new THREE.Group(); g.position.set(c.x, bb.min.y + .15, c.z); g.rotation.y = -H.a + Math.PI / 2; g.visible = false; scene.add(g);
    const plank = tex(512, 512, (x, W, Hh) => { const r = lcg(21); for (let k = 0; k < 16; k++) { x.fillStyle = `hsl(28,${22 + r() * 10}%,${16 + r() * 8}%)`; x.fillRect(0, k * 32, W, 32); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, k * 32, W, 2); for (let j = 0; j < 20; j++) { x.strokeStyle = 'rgba(0,0,0,.12)'; x.beginPath(); const yy = k * 32 + r() * 30; x.moveTo(0, yy); x.bezierCurveTo(W * .3, yy + 3, W * .6, yy - 3, W, yy + r() * 3); x.stroke(); } } });
    plank.wrapS = plank.wrapT = THREE.RepeatWrapping; plank.repeat.set(2, 1); const wallM = new THREE.MeshBasicMaterial({ map: plank, color: '#c8b09a', side: THREE.BackSide, fog: false });
    const roomB = new THREE.Mesh(new THREE.BoxGeometry(Wd, Ht, Dp), [wallM, wallM, new THREE.MeshBasicMaterial({ color: '#2c2a28', side: THREE.BackSide, fog: false }), new THREE.MeshBasicMaterial({ color: '#56514b', side: THREE.BackSide, fog: false }), wallM, wallM]); roomB.position.y = Ht / 2; g.add(roomB);
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const wt = new THREE.CanvasTexture(cv); wt.colorSpace = THREE.SRGBColorSpace; wt.anisotropy = 8;
    const ww = Wd - .5, wh = Math.min(Ht - .5, ww / 2); const wall = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: wt, fog: false })); wall.position.set(0, .3 + wh / 2 + Math.max(0, (Ht - .6 - wh) / 2), -Dp / 2 + .03); g.add(wall);
    out.room = { g, wall, cv, wt, Wd, Dp, Ht, ww, wh, drawn: false }; drawWall(out.room, null); } }

function extrasUpdate(o, dt, R, api) { const F = o.F; o.cap = Infinity; if (!R) return; const b = R.s - F.b0;
  // the jam
  const J = o.jam; if (J) { if (!J.on && b > J.b - 190 && b < J.b + 40) J.on = true;
    if (J.on) { const fx = Math.sin(R.yaw), fz = -Math.cos(R.yaw);
      for (const q of J.list) { const g = q.g; q.t = (q.t || 0) + dt; if (q.lat < q.stop) { { const l2 = q.lat + q.sp * dt, x2 = J.a.x + J.fx * q.u + J.nx * l2, z2 = J.a.z + J.fz * q.u + J.nz * l2; if (!o.solidAt?.(x2, z2, .9) || q.lat < 8) q.lat = l2; else q.stop = q.lat; } const x = J.a.x + J.fx * q.u + J.nx * q.lat, z = J.a.z + J.fz * q.u + J.nz * q.lat; g.position.set(x, api.ground(x, z) + Math.abs(Math.sin(q.t * 3.2 + q.ph)) * .05, z); }
      }
      // until the last of them is across, the General waits at a line well short of the herd
      if (J.list.some(q => q.lat < 6)) { const dc = (J.a.x - R.x) * fx + (J.a.z - R.z) * fz; if (dc > -4 && dc < 90) o.cap = Math.max(0, (dc - 21) * .55); } } }
  // the sounds of the valley
  for (const c of o.cues) if (!c.done && b > c.b - 60) { c.done = true; o.sfx.push({ kind: c.kind, v: c.v }); }
  // what you hear out here (Batch 13): the wind in the grass, the river when you're near it, the springs hissing, a bison grunting
  // as you pass close, now and then an elk bugling from a herd nearby
  if (R && R.x > XB * .5) { const q = o.amb || (o.amb = { grass: 0, river: 0, steam: 0, gT: 3, bT: 8 }); const mq = F.mq(R.x, R.z), bb = b;
    q.grass = bb < 1400 ? .15 : bb < 2380 ? .55 : bb < 3460 ? .55 + .45 * F.meadW(bb) : .8;
    let rd = 999; for (const Lr of [F.river, F.vly]) { const n = Lr.near(R.x, R.z, 160); if (n) rd = Math.min(rd, n.d); } q.river = 1 - ss(12, 150, rd);
    let sd = 999; for (const v of o.vents) sd = Math.min(sd, Math.hypot(R.x - v.x, R.z - v.z) - (v.r || 0)); for (const p of [F.prism, ...F.pools]) sd = Math.min(sd, Math.hypot(R.x - p.x, R.z - p.z) - p.r); q.steam = 1 - ss(4, 70, sd);
    q.gT -= dt; q.bT -= dt;
    if (q.gT <= 0) { q.gT = 2.5; let best = 1e9; for (const a of o.beasts) if (a.kind === 'bison') { const d = Math.hypot(R.x - a.g.position.x, R.z - a.g.position.z); if (d < best) best = d; } if (best < 75 && Math.random() < .6) { o.sfx.push({ kind: 'grunt', v: 1 - best / 90 }); q.gT = 4 + Math.random() * 6; } }
    if (q.bT <= 0) { q.bT = 5; let best = 1e9; for (const a of o.beasts) if (a.kind === 'elk') { const d = Math.hypot(R.x - a.g.position.x, R.z - a.g.position.z); if (d < best) best = d; } if (best < 260 && Math.random() < .5) { o.sfx.push({ kind: 'bugle', v: .35 + .45 * (1 - best / 260) }); q.bT = 20 + Math.random() * 20; } } }
  else if (o.amb) { o.amb.grass = o.amb.river = o.amb.steam = 0; }
  // the welcomes: Payton's black horse runs the fence, a Highland calf comes to the rail
  const Hh = F.home; if (!o.welcomed && Math.hypot(R.x - Hh.x, R.z - Hh.z) < 190) { o.welcomed = true; const h = o.horses?.find(x => x.k === 0); if (h && o.corral) { const { c, hw, hd } = o.corral; h.run = { pts: [c(-hd + 3, -hw + 2.5), c(hd - 3, -hw + 2.5), c(-hd + 3, -hw + 2.5), c(hd - 3, -hw + 2.5)], i: 0 }; }
    const cf = o.cows?.find(x => x.calf); if (cf && o.hl) { const p = o.hl.h(-2, o.hl.w2 - 1.6); cf.go = { x: p.x, z: p.z }; } }
  for (const h of o.horses || []) if (h.run) { const q = h.run.pts[h.run.i], g = h.g, dx = q.x - g.position.x, dz = q.z - g.position.z, d = Math.hypot(dx, dz); if (d < 1.2) { h.run.i++; if (h.run.i >= h.run.pts.length) { h.run = null; h.t = 3; continue; } }
    const want = Math.atan2(dx, dz); let dd = want - g.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); g.rotation.y += dd * Math.min(1, dt * 4); const sp = (Math.abs(dd) < .8 ? 7.5 : 2.5) * dt; g.position.x += Math.sin(g.rotation.y) * sp; g.position.z += Math.cos(g.rotation.y) * sp;
    g.position.y = api.ground(g.position.x, g.position.z) + Math.abs(Math.sin(o.t * 9 + h.ph)) * .16; h.t = 99; h.tx = g.position.x; h.tz = g.position.z; }
  for (const cw of o.cows || []) if (cw.go) { const g = cw.g, dx = cw.go.x - g.position.x, dz = cw.go.z - g.position.z, d = Math.hypot(dx, dz);
    if (d > .4) { const want = Math.atan2(dx, dz); let dd = want - g.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); g.rotation.y += dd * Math.min(1, dt * 2); if (Math.abs(dd) < .5) { g.position.x += dx / d * .9 * dt; g.position.z += dz / d * .9 * dt; g.position.y = api.ground(g.position.x, g.position.z) + Math.abs(Math.sin(o.t * 5)) * .03; } }
    else { const want = Math.atan2(F.home.rx * -1, F.home.rz * -1); let dd = want - g.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); g.rotation.y += dd * Math.min(1, dt * 1.5); } }
  // the Highland cows graze and wander their corral; each calf keeps near her mother (Michael, Dec 22)
  if (o.hl) { let mom = null; for (const cw of o.cows || []) { if (!cw.calf) mom = cw; if (cw.go) continue; const g = cw.g; cw.t -= dt;
      if (cw.t <= 0) { cw.t = 5 + Math.random() * 9; if (cw.calf && mom) { const a = Math.random() * 6.28; cw.tx = mom.g.position.x + Math.cos(a) * 2.2; cw.tz = mom.g.position.z + Math.sin(a) * 2.2; }
        else { const p = o.hl.h((Math.random() - .5) * 1.6 * o.hl.d2, (Math.random() - .5) * 1.6 * o.hl.w2); cw.tx = p.x; cw.tz = p.z; } }
      if (cw.tx == null) continue; const dx = cw.tx - g.position.x, dz = cw.tz - g.position.z, d = Math.hypot(dx, dz);
      if (d > .5) { const want = Math.atan2(dx, dz); let dd = want - g.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); g.rotation.y += dd * Math.min(1, dt * 1.2); if (Math.abs(dd) < .5) { const sp = (cw.calf ? .75 : .55) * dt; g.position.x += Math.sin(g.rotation.y) * sp; g.position.z += Math.cos(g.rotation.y) * sp; g.position.y = api.ground(g.position.x, g.position.z) + Math.abs(Math.sin(o.t * 4 + cw.ph)) * .03; } } } }
  // the fire flickers when it is lit
  const fi = o.fire; if (fi) { const on = fi.on; fi.fl.forEach((m, k) => { m.visible = on > .02; m.scale.set(1 + Math.sin(o.t * 11 + k) * .08, (1 + Math.sin(o.t * 7.3 + k * 2) * .14) * on, 1); m.material.opacity = on; }); fi.glow.material.opacity = .55 * on * (.85 + Math.sin(o.t * 9) * .1); fi.light.intensity = 16 * on * (.85 + Math.sin(o.t * 13) * .08 + Math.sin(o.t * 5.1) * .07); } }

// the wall: drawn once the family's badges, postcards and records are in. Warm light is painted in so the room needs no lamps.
export function drawWall(room, d) { const x = room.cv.getContext('2d'), W = 2048, H = 1024;
  const wood = (x0, y0, w, h, base) => { const r = lcg(x0 + y0); x.fillStyle = base; x.fillRect(x0, y0, w, h); for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(0,0,0,${.06 + r() * .1})`; x.lineWidth = 1 + r() * 2; x.beginPath(); const yy = y0 + r() * h; x.moveTo(x0, yy); x.bezierCurveTo(x0 + w * .3, yy + (r() - .5) * 8, x0 + w * .7, yy + (r() - .5) * 8, x0 + w, yy + (r() - .5) * 6); x.stroke(); } };
  const frame = (x0, y0, w, h, col = '#2b1e14', in2 = '#efe6d4', bw = 10) => { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(x0 + 6, y0 + 8, w, h); x.fillStyle = col; x.fillRect(x0, y0, w, h); x.fillStyle = in2; x.fillRect(x0 + bw, y0 + bw, w - bw * 2, h - bw * 2); };
  // the wall itself: wide boards, painted white like the barndominium inside
  for (let k = 0; k < 14; k++) { x.fillStyle = k % 2 ? '#e9e2d6' : '#efe9de'; x.fillRect(0, k * 74, W, 74); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, k * 74 + 72, W, 2); }
  const done = () => { const v = x.createRadialGradient(W / 2, 120, 80, W / 2, 420, 1300); v.addColorStop(0, 'rgba(255,220,160,.20)'); v.addColorStop(.5, 'rgba(255,200,140,0)'); v.addColorStop(1, 'rgba(40,24,10,.45)'); x.fillStyle = v; x.fillRect(0, 0, W, H); room.wt.needsUpdate = true; };
  if (!d) { done(); return; }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  // left: every badge the family earned, framed, with whose it is and the date
  const bw2 = 116, bh2 = 142; d.badges.slice(0, 30).forEach((b, k) => { const cx = 40 + (k % 6) * 122, cy = 40 + Math.floor(k / 6) * 150; frame(cx, cy, bw2, bh2, '#3a2a1c', '#f6f0e4', 7); if (b.img) x.drawImage(b.img, cx + 22, cy + 12, 72, 80);
    x.fillStyle = '#2a2018'; x.font = '700 13px Georgia, serif'; x.fillText(b.name, cx + bw2 / 2, cy + 104, bw2 - 14); x.font = '600 11px system-ui, sans-serif'; x.fillStyle = '#6a5a48'; x.fillText(`${b.who} · ${b.at}`, cx + bw2 / 2, cy + 122, bw2 - 12); });
  // center top: the gold frame for the Bragging Rights champion
  { const gx = 800, gy = 40, gw = 448, gh = 420; const gg = x.createLinearGradient(gx, gy, gx + gw, gy + gh); gg.addColorStop(0, '#f7dc87'); gg.addColorStop(.35, '#b8862e'); gg.addColorStop(.65, '#f1cf6f'); gg.addColorStop(1, '#8c6420');
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(gx + 8, gy + 10, gw, gh); x.fillStyle = gg; x.fillRect(gx, gy, gw, gh); x.strokeStyle = 'rgba(90,60,10,.6)'; x.lineWidth = 3; for (const i of [16, 30]) x.strokeRect(gx + i, gy + i, gw - i * 2, gh - i * 2);
    x.fillStyle = '#1e2a3a'; x.fillRect(gx + 40, gy + 40, gw - 80, gh - 80); x.fillStyle = '#e8c766'; x.font = '800 30px Georgia, serif'; x.fillText('AURRERA!', gx + gw / 2, gy + 110);
    if (d.champ) { x.font = '600 22px system-ui, sans-serif'; x.fillStyle = '#d9cfb8'; x.fillText(d.champ.title, gx + gw / 2, gy + 190, gw - 100); x.font = '800 54px Georgia, serif'; x.fillStyle = '#f4dc8a'; x.fillText(d.champ.name, gx + gw / 2, gy + 270, gw - 100); x.font = '600 18px system-ui, sans-serif'; x.fillStyle = '#b9ad94'; x.fillText(d.champ.at || '', gx + gw / 2, gy + 330); } }
  // center bottom: the carved records board
  { const rx = 780, ry2 = 500, rw = 488, rh = 490; wood(rx, ry2, rw, rh, '#6b4a2e'); x.strokeStyle = '#3a2716'; x.lineWidth = 8; x.strokeRect(rx + 4, ry2 + 4, rw - 8, rh - 8);
    x.font = '800 30px Georgia, serif'; x.fillStyle = 'rgba(255,230,190,.35)'; x.fillText('FAMILY RECORDS', rx + rw / 2 + 1.5, ry2 + 43.5); x.fillStyle = '#1c1108'; x.fillText('FAMILY RECORDS', rx + rw / 2, ry2 + 42);
    x.font = '700 19px Georgia, serif'; d.records.slice(0, 12).forEach((r, k) => { const yy = ry2 + 86 + k * 33; x.textAlign = 'left'; x.fillStyle = '#26180c'; x.fillText(r.trail, rx + 26, yy, 230); x.textAlign = 'right'; x.fillText(r.t ? `${r.t}  ${r.who}` : '—', rx + rw - 26, yy, 200); }); x.textAlign = 'center'; }
  // right: a sunset postcard from each trail
  d.cards.slice(0, 15).forEach((c, k) => { const cx = 1300 + (k % 3) * 246, cy = 34 + Math.floor(k / 3) * 196; frame(cx, cy, 232, 184, '#2b1e14', '#f4ecdc', 8); if (c.img) x.drawImage(c.img, cx + 14, cy + 14, 204, 138);
    x.fillStyle = '#3a2a1c'; x.font = 'italic 700 14px Georgia, serif'; x.fillText(c.trail, cx + 116, cy + 167, 206); });
  done(); room.drawn = true; }

// a roadside hot spring: an irregular pool with a crusty white rim and colored mats, drawn as a ground decal with a glossy water layer
// a flat picture laid over the ground: a fine grid whose every point sits just above the ground as it is drawn, so it lies flush
// and never sinks under the terrain or floats over it (Batch 11)
function drape(api, size, x0, z0, off, seg = 40) { const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + x0, z = p.getZ(i) + z0; p.setXYZ(i, x, api.topY(x, z) + off, z); } g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
function roadSpring(scene, api, q, bt = null) { const R = lcg(q.seed), S = 512, OUT = q.r * 2.3, k = S / 2 / OUT, cx = S / 2, cy = S / 2;
  const wob = []; for (let j = 0; j < 5; j++) wob.push([1 + Math.floor(R() * 5), R() * 6.28, .04 + R() * .09]);
  const rad = (a, base) => base * (1 + wob.reduce((t, [f, ph, amp]) => t + Math.sin(a * f + ph) * amp, 0));
  const blob = (c, base, jit = 0) => { c.beginPath(); for (let j = 0; j <= 96; j++) { const a = j / 96 * 6.283, rr = rad(a, base) * (1 + (jit ? (R() - .5) * jit : 0)); const x = cx + Math.cos(a) * rr * k, y = cy + Math.sin(a) * rr * k; j ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
  const blue = q.kind === 'blue';
  const t = tex(S, S, c => { c.clearRect(0, 0, S, S);
    // colored mats around it, fading into the white ground
    for (let j = 0; j < 90; j++) { const a = R() * 6.28, d = q.r * (1.1 + R() * 1.1), x = cx + Math.cos(a) * d * k, y = cy + Math.sin(a) * d * k, rr = (4 + R() * 16) * k * .25;
      const g = c.createRadialGradient(x, y, 0, x, y, rr); const col = blue ? (R() < .6 ? '214,186,120' : '196,140,80') : (R() < .5 ? '210,130,50' : '200,170,70'); g.addColorStop(0, `rgba(${col},${.22 + R() * .25})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    // the crusty white rim, with grains
    blob(c, q.r * 1.32, .05); c.fillStyle = '#ece8df'; c.fill(); blob(c, q.r * 1.24); c.fillStyle = '#f6f3ec'; c.fill();
    for (let j = 0; j < 900; j++) { const a = R() * 6.28, d = q.r * (.98 + R() * .36), x = cx + Math.cos(a) * d * k, y = cy + Math.sin(a) * d * k; c.fillStyle = R() < .5 ? 'rgba(180,170,155,.35)' : 'rgba(255,255,255,.6)'; c.fillRect(x, y, 1 + R() * 2.5, 1 + R() * 2.5); }
    // the water: deep color in the middle, a pale shelf at the edge
    blob(c, q.r); c.save(); c.clip(); const g = c.createRadialGradient(cx + (R() - .5) * 20, cy + (R() - .5) * 20, 0, cx, cy, q.r * k * 1.08);
    if (blue) { g.addColorStop(0, '#08305e'); g.addColorStop(.35, '#0d4f8c'); g.addColorStop(.62, '#1a86b4'); g.addColorStop(.82, '#69c6cf'); g.addColorStop(1, '#c6ebe4'); }
    else { g.addColorStop(0, '#1e7f86'); g.addColorStop(.35, '#2e9a7c'); g.addColorStop(.6, '#4fae5a'); g.addColorStop(.8, '#b5b745'); g.addColorStop(.93, '#d89a3c'); g.addColorStop(1, '#b8743a'); }
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (let j = 0; j < 14; j++) { c.strokeStyle = `rgba(${blue ? '230,250,250' : '20,60,50'},${.08 + R() * .1})`; c.lineWidth = 2 + R() * 4; c.beginPath(); const a0 = R() * 6.28, d0 = q.r * (.3 + R() * .5) * k; c.arc(cx, cy, d0, a0, a0 + .5 + R()); c.stroke(); }
    c.restore(); blob(c, q.r); c.strokeStyle = 'rgba(120,110,95,.45)'; c.lineWidth = 3; c.stroke();
    // Batch 22: the colored mats fade out well before the edge of the decal, so no outline ever shows on the ground
    c.globalCompositeOperation = 'destination-in'; const fm = c.createRadialGradient(cx, cy, S * .3, cx, cy, S * .5); fm.addColorStop(0, 'rgba(0,0,0,1)'); fm.addColorStop(.55, 'rgba(0,0,0,.55)'); fm.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = fm; c.fillRect(0, 0, S, S); c.globalCompositeOperation = 'source-over'; });
  const y = api.topY(q.x, q.z);
  // shared sheet: this pool's picture goes into its own spot on the shared canvas, and its ground sheet points there
  let tile = null; if (bt) { const ix = bt.i % bt.cols, iy = Math.floor(bt.i / bt.cols); bt.i++; tile = { x: ix * (bt.T + bt.G) + bt.G / 2, y: iy * (bt.T + bt.G) + bt.G / 2 }; bt.ctx.drawImage(t.image, tile.x, tile.y, bt.T, bt.T); t.dispose(); }
  const dec = new THREE.Mesh(drape(api, OUT * 2, q.x, q.z, .05, 48), bt ? null : new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }));
  if (bt) { const uv = dec.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (tile.x + uv.getX(i) * bt.T) / bt.W, 1 - (tile.y + bt.T) / bt.H + uv.getY(i) * bt.T / bt.H); }
  // the road comes first (Michael, Batch 12): where the colored mats reach the two-track they feather away to nothing,
  // and the pool itself stays exactly where it is
  { const gg = dec.geometry, pp = gg.attributes.position, cl = new Float32Array(pp.count * 4); for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), n = api.nearest(x, z, 3), rd = n ? n.d : 99, dc = Math.hypot(x - q.x, z - q.z);
      const keep = ss(q.r * 1.3, q.r * 1.45, dc); cl.set([1, 1, 1, 1 - keep * (1 - ss(4.4, 7.6, rd))], i * 4); } gg.setAttribute('color', new THREE.BufferAttribute(cl, 4)); if (!bt) dec.material.vertexColors = true; }
  if (bt) bt.dec.push(dec.geometry); else { dec.renderOrder = 2; dec.receiveShadow = true; dec.userData.noCull = true; scene.add(dec); }
  // the glossy water layer catches the sky
  const shp = new THREE.Shape(); for (let j = 0; j <= 64; j++) { const aa = j / 64 * 6.283, rr = rad(aa, q.r) * .97; const x = Math.cos(aa) * rr, z = Math.sin(aa) * rr; j ? shp.lineTo(x, -z) : shp.moveTo(x, -z); }
  const wg = new THREE.ShapeGeometry(shp, 64); wg.rotateX(-Math.PI / 2); const wm = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .28, roughness: .04, metalness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  if (bt) { wm.dispose(); wg.translate(q.x, y + .08, q.z); bt.wat.push(wg); } else { const w = new THREE.Mesh(wg, wm); w.position.set(q.x, y + .08, q.z); w.renderOrder = 3; w.userData.noCull = true; scene.add(w); }
  // orange runoff draining away from the road
  if (q.run) { const L = 10 + R() * 16, Wd = 2.4 + R() * 2.4, rt = tex(128, 512, c => { const RR = lcg(q.seed + 7); c.clearRect(0, 0, 128, 512); for (let j = 0; j < 7; j++) { let x = 64 + (RR() - .5) * 30; c.lineCap = 'round';
        for (let yy = 0; yy < 512; yy += 16) { const nx = x + (RR() - .5) * 18; const fade = 1 - yy / 512; c.strokeStyle = `rgba(${RR() < .5 ? '222,150,60' : '230,196,90'},${(.35 + RR() * .3) * fade})`; c.lineWidth = (10 + RR() * 14) * (1 - yy / 700); c.beginPath(); c.moveTo(x, yy); c.lineTo(nx, yy + 16); c.stroke(); x = Math.max(12, Math.min(116, nx)); } } });
    const rp = new THREE.Mesh(new THREE.PlaneGeometry(Wd, L, 4, 16), new THREE.MeshStandardMaterial({ map: rt, transparent: true, roughness: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }));
    const hx = Math.cos(q.head) * q.side, hz = Math.sin(q.head) * q.side, tw = (R() - .5) * .9, dx = hx * Math.cos(tw) - hz * Math.sin(tw), dz = hx * Math.sin(tw) + hz * Math.cos(tw);
    const mx = q.x + dx * (q.r * 1.1 + L / 2), mz = q.z + dz * (q.r * 1.1 + L / 2); rp.rotation.x = -Math.PI / 2; rp.rotation.z = Math.atan2(dx, -dz) + Math.PI; rp.position.set(mx, 0, mz); rp.updateMatrix();
    { const gg = rp.geometry; gg.applyMatrix4(rp.matrix); rp.position.set(0, 0, 0); rp.rotation.set(0, 0, 0); const pp = gg.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, api.topY(pp.getX(i), pp.getZ(i)) + .045); gg.computeBoundingSphere(); }
    rp.renderOrder = 2; rp.userData.noCull = true; scene.add(rp); } }
