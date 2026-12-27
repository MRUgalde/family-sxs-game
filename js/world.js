// The trail world: terrain, the dirt road, Gerlach at the start, the finish line,
// sagebrush, rocks, pickups and wildlife. Everything is built from the trail's seed.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as MD from './models.js?v=20261227-0955';
import * as MO from './motion.js?v=20261227-0955';
import * as FAR from './far.js?v=20261227-0955';
/* hidden copies that are drawn only while shadows are made: marked here, found per scene and shown by game.js while it draws shadows */
export const SO = { gen: 0 };
export function shadowOnly(o) { o.visible = false; o.castShadow = true; o.receiveShadow = false; o.userData.shadowOnly = true; o.userData.noCull = true; SO.gen++; return o; }
import { buildStoneBoys, buildShepherd, buildCarvings, buildSheepBand, buildSheepCamp, stoneBoy } from './basque.js?v=20261227-0955';
import { buildAspens, buildGraniteCliffs, buildFlyGeyser, buildLake, buildRockCanyon, buildGraniteClearing } from './nature.js?v=20261227-0955';
import { setTownSnow, buildCedarville, buildWelcomeSign, buildWaterTower, buildMinersClub, buildBlackRock, buildJoes, buildThrasher, buildMarker, buildDoobieLane, buildForkSign, buildForkGate, buildHoleCamp, buildVyaRanch, buildAlturas, buildEmpire, buildStockade, buildRedCreek, buildRedSummit, buildRedFinish, buildCampFinish, buildJaquith, buildFoxMountain } from './towns.js?v=20261227-0955';

export const C = h => new THREE.Color(h);
export const M = o => new THREE.MeshStandardMaterial(o);
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// one look for everything on the road (Michael, Batch 14, "use the mix"): good things float a little, bob gently and catch a
// small glint of light now and then; hazards stay real and unlit, a shade darker, with a dark patch under them so they stand
// out against the dirt from far enough off to steer around.
let _glintT = null, _shadeT = null;
export function glint(g, y = .45, s = .5) { _glintT ||= canvasTex(64, 64, c => { c.clearRect(0, 0, 64, 64); const r = c.createRadialGradient(32, 32, 0, 32, 32, 12); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64);
    c.fillStyle = 'rgba(255,255,255,.9)'; for (const [w, h] of [[30, 2.2], [2.2, 30]]) { c.beginPath(); c.ellipse(32, 32, w, h, 0, 0, 7); c.fill(); } c.globalAlpha = .5; for (const [w, h] of [[16, 1.4], [1.4, 16]]) { c.save(); c.translate(32, 32); c.rotate(Math.PI / 4); c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, 7); c.fill(); c.restore(); } });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glintT, color: '#fff6e0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sp.position.y = y; sp.scale.setScalar(s); sp.userData.s = s; sp.userData.ph = Math.random() * 20; g.add(sp); g.userData.glint = sp; return sp; }
// a twinkle every few seconds, a soft shine between
export function twinkle(g, t) { const sp = g?.userData?.glint; if (!sp) return; const q = sp.userData, k = Math.pow(Math.max(0, Math.sin(t * 1.25 + q.ph)), 30); sp.material.opacity = .18 + .82 * k; sp.scale.setScalar(q.s * (.6 + .9 * k)); sp.material.rotation = t * .4; }
export function shadeUnder(scene, x, y, z, r) { _shadeT ||= canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.55, 'rgba(0,0,0,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.6, r * 2.6), new THREE.MeshBasicMaterial({ map: _shadeT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .065, z); m.renderOrder = 3; scene.add(m); return m; }

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, z, o = 4) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, z * f); n += a; a *= .5; f *= 2.03; } return s / n; };

export const ROAD_W = 7;
// Batch 22 finish: which two of the five approved stone boys stand at each Nevada finish, and their heights in meters
export const SB_H = { tall: 2.6, capped: 2.25, lumpy: 2.0, tapered: 2.2, squat: 1.7 };
const SB_PAIRS = { red: ['tall', 'capped'], empire: ['lumpy', 'tapered'], granite: ['capped', 'tall'], squaw: ['tapered', 'squat'], stockade: ['lumpy', 'tall'], fox: ['capped', 'lumpy'],
  hole: ['squat', 'tall'], boulder: ['tapered', 'capped'], highrock: ['tall', 'lumpy'], vya: ['capped', 'squat'], cedarville: ['tall', 'tapered'], alturas: ['lumpy', 'capped'] };
export const finStoneBoys = id => SB_PAIRS[id] || ['tall', 'capped'];
const _bg = {};
// ---------- creekside plants: crossed cards with painted willow, cottonwood and rush foliage (Michael, Dec 21: "improve the green trees by the water") ----------
const _fol = {};
function cardGeo(planes) { const pos = [], nor = [], uv = [], idx = []; let base = 0;
  for (const [w, h, y0, ry, rx = 0] of planes) { const q = new THREE.PlaneGeometry(w, h); q.translate(0, y0 + h / 2, 0); if (rx) q.rotateX(rx); q.rotateY(ry); const p = q.attributes.position, u = q.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(0, 1, 0); uv.push(u.getX(i), u.getY(i)); } const ix = [...q.index.array]; for (const i of ix) idx.push(base + i); for (let t = 0; t < ix.length; t += 3) idx.push(base + ix[t], base + ix[t + 2], base + ix[t + 1]); base += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
function lcg(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function foliageTex(kind) { const R = lcg(kind === 'willow' ? 11 : kind === 'leafy' ? 23 : 37);
  return canvasTex(256, 256, (g, W, H) => { g.clearRect(0, 0, W, H); g.lineCap = 'round';
    if (kind === 'willow') {   // coyote willow: thin upright reddish stems, long narrow silver-green leaves
      for (let k = 0; k < 26; k++) { let x = W * (.1 + R() * .8), y = H, a = -Math.PI / 2 + (R() - .5) * .6; g.strokeStyle = R() < .5 ? '#7a4a34' : '#8b6a4e'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y);
        for (let j = 0; j < 9; j++) { a += (R() - .5) * .18; x += Math.cos(a) * 24; y += Math.sin(a) * 24; g.lineTo(x, y); } g.stroke(); }
      for (let k = 0; k < 900; k++) { const x = W * (.05 + R() * .9), y = H * (.04 + Math.pow(R(), .8) * .9), l = 8 + R() * 10, a = -Math.PI / 2 + (R() - .5) * 1.4; const t = R();
        g.strokeStyle = t < .4 ? 'rgba(122,146,86,.95)' : t < .75 ? 'rgba(150,170,108,.95)' : t < .92 ? 'rgba(96,120,70,.95)' : 'rgba(190,200,160,.9)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
    else if (kind === 'leafy') {   // cottonwood crown: clumps of round leaves, darker inside, sunlit on top
      for (let k = 0; k < 1300; k++) { const a = R() * 6.283, r = Math.sqrt(R()) * 118, x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r * .9; const lit = (H / 2 - y) / 120; const t = R() + lit * .35;
        g.fillStyle = t < .35 ? 'rgba(70,98,46,.96)' : t < .7 ? 'rgba(98,128,58,.96)' : t < 1 ? 'rgba(128,156,72,.96)' : 'rgba(170,190,104,.96)'; g.beginPath(); g.ellipse(x, y, 4 + R() * 4, 3 + R() * 3, R() * 3, 0, 7); g.fill(); }
      g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 60; k++) { g.beginPath(); g.arc(R() * W, R() * H, 3 + R() * 9, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; }
    else {   // rushes and cattails at the water's edge
      for (let k = 0; k < 90; k++) { const x = W * (.05 + R() * .9), h = H * (.45 + R() * .5), lean = (R() - .5) * 30; const t = R(); g.strokeStyle = t < .5 ? '#6f8a3a' : t < .8 ? '#89a24a' : '#a5a868'; g.lineWidth = 2 + R() * 1.5;
        g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + lean * .3, H - h * .6, x + lean, H - h); g.stroke(); if (R() < .16) { g.fillStyle = '#5a3a24'; g.beginPath(); g.ellipse(x + lean * .9, H - h + 14, 4, 14, lean * .01, 0, 7); g.fill(); } } } }); }
// Batch 19: shrubs built like the real thing: a vase of thin stems with small leaf cards clustered along their upper parts,
// gaps between them, uneven tops. 'willow' is tall with narrow silver-green leaves; 'under' is low undergrowth with broader leaves.
const _shrub = {};
function shrubKit(kind) { if (_shrub[kind]) return _shrub[kind];
  let q = kind === 'willow' ? 4242 : 777; const R = () => (q = q * 16807 % 2147483647) / 2147483647; const W = kind === 'willow';
  const tex = canvasTex(256, 256, (c, w, h) => { c.clearRect(0, 0, w, h); const cols = W ? ['#8d9a6c', '#a3ae82', '#76855a', '#b9c19a', '#98a677'] : ['#6f8a45', '#86a052', '#5c7638', '#9ab562', '#7a9448'];
    for (let k = 0; k < (W ? 9 : 7); k++) { const x0 = w * (.15 + R() * .7), y0 = h * (.15 + R() * .7);   // little twigs, each carrying a spray of leaves
      for (let j = 0; j < (W ? 22 : 14); j++) { const a = R() * 6.283, d = R() * (W ? 46 : 38), x = x0 + Math.cos(a) * d * .6, y = y0 + Math.sin(a) * d, l = W ? 16 + R() * 12 : 10 + R() * 8, ww = W ? 3 + R() * 2 : 6 + R() * 4;
        c.save(); c.translate(x, y); c.rotate(R() * 6.283); c.fillStyle = cols[Math.floor(R() * cols.length)]; c.beginPath(); c.ellipse(0, 0, ww, l / 2, 0, 0, 6.283); c.fill();
        c.strokeStyle = 'rgba(40,50,30,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -l / 2); c.lineTo(0, l / 2); c.stroke(); c.restore(); } } });
  tex.anisotropy = 4;
  const leafMat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .45, roughness: .9, vertexColors: true }); leafMat.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .45 });
  const stemMat = new THREE.MeshStandardMaterial({ color: W ? '#6d5c4a' : '#56603c', roughness: 1 });
  const stems = [], cards = [], ccol = [];
  const N = W ? 9 : 7; for (let k = 0; k < N; k++) { const a = R() * 6.283, r0 = R() * .1, tilt = (W ? .12 : .3) + R() * (W ? .32 : .5), len = (W ? .72 : .6) + R() * .32;
    const bx = Math.cos(a) * r0, bz = Math.sin(a) * r0, tx = bx + Math.cos(a) * Math.sin(tilt) * len, tz = bz + Math.sin(a) * Math.sin(tilt) * len, ty = Math.cos(tilt) * len;
    const cy = new THREE.CylinderGeometry(W ? .008 : .01, W ? .02 : .018, len, 3); cy.translate(0, len / 2, 0); cy.rotateZ(-tilt); cy.rotateY(-a); cy.translate(bx, 0, bz); stems.push(cy);
    const nc = W ? 4 : 3; for (let j = 0; j < nc; j++) { const f = (W ? .35 : .25) + (j / (nc - 1)) * (1 - (W ? .35 : .25)) * (.85 + R() * .15), x = bx + (tx - bx) * f, y = ty * f, z = bz + (tz - bz) * f;
      const sz = (W ? .34 : .42) * (.8 + R() * .45) * (.75 + .35 * f); const pg = new THREE.PlaneGeometry(sz * (W ? .8 : 1), sz * (W ? 1.25 : .9)); pg.rotateX((R() - .5) * .9); pg.rotateY(R() * 6.283); pg.translate(x, y, z);
      ccol.push(.7 + .4 * f); cards.push(pg); } }
  const stemGeo = mergeGeometries(stems.map(g => { g.deleteAttribute('uv'); return g.toNonIndexed(); }), false);
  const pos = [], nor = [], uv = [], col = [], idx = []; let base = 0;
  cards.forEach((pg, ci) => { const pp = pg.attributes.position, u = pg.attributes.uv; for (let i = 0; i < 4; i++) { pos.push(pp.getX(i), pp.getY(i), pp.getZ(i)); nor.push(0, 1, 0); uv.push(u.getX(i), u.getY(i)); col.push(ccol[ci], ccol[ci], ccol[ci]); }
    for (const t of [0, 2, 1, 2, 3, 1]) idx.push(base + t); for (const t of [0, 1, 2, 2, 1, 3]) idx.push(base + t); base += 4; });
  const leafGeo = new THREE.BufferGeometry(); leafGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leafGeo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); leafGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); leafGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); leafGeo.setIndex(idx);
  return _shrub[kind] = { stemGeo, leafGeo, stemMat, leafMat }; }
// list: [x, y, z, height, color] for each shrub; returns a group with one instanced draw for the stems and one for the leaves
export function shrubs(kind, list, rnd = Math.random) { const g = new THREE.Group(); if (!list.length) return g;
  const cells = new Map(); for (const e of list) { const k = Math.floor(e[0] / 60) + ',' + Math.floor(e[2] / 60); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(e); }   // one piece per 60 m square, so pieces out of view or far away are skipped
  for (const part of cells.values()) g.add(shrubPiece(kind, part, rnd)); return g; }
function shrubPiece(kind, list, rnd) { const K = shrubKit(kind), g = new THREE.Group();
  const st = new THREE.InstancedMesh(K.stemGeo, K.stemMat, list.length), lf = new THREE.InstancedMesh(K.leafGeo, K.leafMat, list.length); lf.customDepthMaterial = K.leafMat.userData.depth;
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3(), col = new THREE.Color();
  list.forEach(([x, y, z, h, c], i) => { qq.setFromEuler(new THREE.Euler((rnd() - .5) * .1, rnd() * 6.283, (rnd() - .5) * .1)); const wq = (kind === 'willow' ? .85 : 1.3) * (.85 + rnd() * .35);
    m4.compose(pp.set(x, y - .05, z), qq, sc.set(h * wq, h, h * wq)); st.setMatrixAt(i, m4); lf.setMatrixAt(i, m4); lf.setColorAt(i, col.set(c || '#ffffff').multiplyScalar(.92 + rnd() * .16)); });
  for (const m of [st, lf]) { m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); m.userData.cull = 1; m.userData.cullD = 230; g.add(m); }
  st.castShadow = false; return g; }

export function foliage(kind) { if (_fol[kind]) return _fol[kind]; const tex = foliageTex(kind); tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, roughness: .95, color: '#ffffff' }); mat.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 });
  const geo = kind === 'willow' ? cardGeo([[2.3, 2.2, -1, 0], [2.3, 2.2, -1, Math.PI / 4], [2.3, 2.2, -1, Math.PI / 2], [2.3, 2.2, -1, Math.PI * .75]])
    : kind === 'leafy' ? cardGeo([[2.3, 2.1, -1.05, 0], [2.3, 2.1, -1.05, Math.PI / 3], [2.3, 2.1, -1.05, Math.PI * 2 / 3], [2.2, 2.2, -1.1, 0, Math.PI / 2]])
    : cardGeo([[1, .9, 0, 0], [1, .9, 0, Math.PI / 3], [1, .9, 0, Math.PI * 2 / 3]]);
  return (_fol[kind] = { geo, mat }); }
export function foliageMesh(kind) { const f = foliage(kind); const m = new THREE.Mesh(f.geo, f.mat); m.customDepthMaterial = f.mat.userData.depth; m.castShadow = true; return m; }

// ---------- sage cover painted into the ground (Batch 19): Michael's road photos show sagebrush to the horizon, so past the
// bushes that are actually built the ground itself carries a carpet of small grey-green clumps with dark gaps between them
let _sct = null;
function sageCoverTex() { if (_sct) return _sct; const R = lcg(4242);
  _sct = canvasTex(512, 512, (g, W, H) => { g.clearRect(0, 0, W, H);
    for (let k = 0; k < 1500; k++) { const x = R() * W, y = R() * H, r = 4 + Math.pow(R(), 1.6) * 13, t = R();
      for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, H], [0, -H]]) {   // drawn wrapped so the tile repeats without a seam
        g.fillStyle = 'rgba(38,32,22,.42)'; g.beginPath(); g.ellipse(x + ox + r * .35, y + oy + r * .45, r * 1.05, r * .8, 0, 0, 7); g.fill();
        g.fillStyle = t < .4 ? '#8f977a' : t < .7 ? '#a3a88a' : t < .88 ? '#7d8566' : '#b7b597'; g.beginPath(); g.ellipse(x + ox, y + oy, r, r * .78, R() * 3, 0, 7); g.fill();
        g.fillStyle = 'rgba(225,228,205,.35)'; g.beginPath(); g.ellipse(x + ox - r * .25, y + oy - r * .3, r * .45, r * .3, 0, 0, 7); g.fill(); } } });
  _sct.wrapS = _sct.wrapT = THREE.RepeatWrapping; _sct.anisotropy = 8; return _sct; }

// ---------- the dirt road: two packed tire tracks with washboard, a loose gravel crown, pebbles and soft edges ----------
let _rt = null;
function roadTexture() { if (_rt) return _rt;
  _rt = canvasTex(512, 2048, (g, W, H) => { const T1 = .35 * W, T2 = .65 * W, TW = .1 * W;
    g.fillStyle = '#9d8360'; g.fillRect(0, 0, W, H);
    // long, slow color variation and fine grain
    const d = g.getImageData(0, 0, W, H), D = d.data; for (let y = 0; y < H; y++) { const slow = Math.sin(y / H * 6.283) * 1.5;
      for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, n = (Math.random() - .5) * 26 + slow; D[i] = Math.max(0, Math.min(255, D[i] + n)); D[i + 1] = Math.max(0, Math.min(255, D[i + 1] + n * .92)); D[i + 2] = Math.max(0, Math.min(255, D[i + 2] + n * .8)); } } g.putImageData(d, 0, 0);
    // packed tire tracks: darker, smoother, with washboard ripples across them
    for (const c of [T1, T2]) { const gr = g.createLinearGradient(c - TW, 0, c + TW, 0); gr.addColorStop(0, 'rgba(80,60,40,0)'); gr.addColorStop(.25, 'rgba(84,63,42,.2)'); gr.addColorStop(.5, 'rgba(78,58,38,.28)'); gr.addColorStop(.75, 'rgba(84,63,42,.2)');   /* lighter packed ruts, like the photos (Batch 19) */ gr.addColorStop(1, 'rgba(80,60,40,0)'); g.fillStyle = gr; g.fillRect(c - TW, 0, TW * 2, H);
      // (washboard is no longer painted along the whole road; see the washboard zones on the road ribbon)
      for (let k = 0; k < 140; k++) { const x = c + (Math.random() - .5) * TW * 1.3, y = Math.random() * H; g.strokeStyle = 'rgba(60,44,30,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 2, y + 30 + Math.random() * 90); g.stroke(); } }
    // loose gravel: on the crown between the tracks and along the shoulders, with little shadows
    for (let k = 0; k < 9000; k++) { const zone = Math.random(); const x = zone < .45 ? W * (.43 + Math.random() * .14) : zone < .72 ? W * (.15 + Math.random() * .1) : zone < .99 ? W * (.75 + Math.random() * .1) : Math.random() * W; const y = Math.random() * H, r = .8 + Math.pow(Math.random(), 3) * 3.6, t = Math.random();
      g.fillStyle = 'rgba(40,28,18,.35)'; g.beginPath(); g.ellipse(x + r * .35, y + r * .4, r, r * .75, 0, 0, 7); g.fill();
      g.fillStyle = t < .45 ? '#b8a07e' : t < .75 ? '#8a7257' : t < .92 ? '#d6c4a6' : '#6e5e52'; g.beginPath(); g.ellipse(x, y, r, r * .75, Math.random() * 3, 0, 7); g.fill(); }
    // dry grass and weeds down the crown between the ruts, and darker gravel out at the edges (Michael's road photos, Batch 19)
    for (let k = 0; k < 1300; k++) { const x = W * (.45 + (Math.random() - .5) * .1 * (1 + Math.random())), y = Math.random() * H, h = 6 + Math.random() * 16, lean = (Math.random() - .5) * 8; const t = Math.random();
      g.strokeStyle = t < .35 ? 'rgba(160,144,96,.6)' : t < .6 ? 'rgba(128,126,76,.6)' : t < .82 ? 'rgba(178,162,116,.55)' : 'rgba(112,122,88,.6)'; g.lineWidth = 1 + Math.random(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + lean, y - h); g.stroke(); }
    for (let k = 0; k < 2500; k++) { const x = Math.random() < .5 ? W * (.08 + Math.random() * .1) : W * (.82 + Math.random() * .1), y = Math.random() * H, r = .8 + Math.random() * 2.2; g.fillStyle = Math.random() < .5 ? 'rgba(90,82,74,.55)' : 'rgba(120,112,100,.5)'; g.beginPath(); g.ellipse(x, y, r, r * .8, 0, 0, 7); g.fill(); }
    // soft, ragged edges that fade into the desert (alpha)
    g.globalCompositeOperation = 'destination-out';
    for (let y = 0; y < H; y += 4) { const j1 = Math.sin(y * .013) * 6 + Math.sin(y * .051 + 2) * 4 + (Math.random() - .5) * 6, j2 = Math.sin(y * .011 + 1) * 6 + Math.sin(y * .047) * 4 + (Math.random() - .5) * 6;
      for (const [x0, x1, flip] of [[0, .14 * W + j1, 0], [.86 * W + j2, W, 1]]) { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, `rgba(0,0,0,${flip ? 0 : 1})`); gr.addColorStop(1, `rgba(0,0,0,${flip ? 1 : 0})`); g.fillStyle = gr; g.fillRect(x0, y, x1 - x0, 4); } }
    g.globalCompositeOperation = 'source-over'; });
  _rt.anisotropy = 8; _rt.wrapS = _rt.wrapT = THREE.RepeatWrapping; return _rt; }

// ---------- ripple normal map for moving water ----------
let _rn = null;
function rippleNormal() { if (_rn) return _rn; const N = 128, h = new Float32Array(N * N);
  for (let k = 0; k < 26; k++) { const fx = 1 + Math.floor(Math.random() * 5), fy = 2 + Math.floor(Math.random() * 9), ph = Math.random() * 6.3, a = .6 / (fx + fy); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] += Math.sin((x / N * fx + y / N * fy) * 6.283 + ph) * a; }
  _rn = canvasTex(N, N, (g) => { const d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; const i = (y * N + x) * 4;
    d.data[i] = 128 - dx * 300; d.data[i + 1] = 128 - dy * 300; d.data[i + 2] = 255; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }, false);
  _rn.wrapS = _rn.wrapT = THREE.RepeatWrapping; return _rn; }

// ---------- desert ground detail texture ----------
let _gd = null;
function groundDetail() { if (_gd) return _gd;
  _gd = canvasTex(512, 512, (g, W, H) => { const d = g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { const v = 222 + (Math.random() - .5) * 40 + (Math.random() < .04 ? -36 : 0); d.data[i * 4] = v; d.data[i * 4 + 1] = v * .985; d.data[i * 4 + 2] = v * .96; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0);
    // soft patches of finer and coarser soil
    for (let i = 0; i < 40; i++) { const x = Math.random() * W, y = Math.random() * H, r = 20 + Math.random() * 60; const gr = g.createRadialGradient(x, y, 0, x, y, r); const dk = Math.random() < .5; gr.addColorStop(0, dk ? 'rgba(90,72,52,.18)' : 'rgba(255,246,230,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // hairline crust cracks
    g.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = Math.random() * W, y = Math.random() * H, a = Math.random() * 6.3; g.strokeStyle = `rgba(70,55,40,${.18 + Math.random() * .2})`; g.lineWidth = .8 + Math.random(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (Math.random() - .5) * 1.4; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); }
    // pebbles: lit top, shadow under
    for (let i = 0; i < 520; i++) { const x = Math.random() * W, y = Math.random() * H, r = .8 + Math.pow(Math.random(), 3) * 5.5, rot = Math.random() * 3; const tone = Math.random();
      g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(40,30,20,.35)'; g.beginPath(); g.ellipse(r * .35, r * .45, r, r * .7, 0, 0, 7); g.fill();
      g.fillStyle = tone < .4 ? 'rgb(120,104,92)' : tone < .75 ? 'rgb(176,160,140)' : tone < .92 ? 'rgb(222,212,196)' : 'rgb(140,96,72)'; g.beginPath(); g.ellipse(0, 0, r, r * .7, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(-r * .3, -r * .25, r * .45, r * .3, 0, 0, 7); g.fill(); g.restore(); }
    // a few dry twigs
    for (let i = 0; i < 30; i++) { const x = Math.random() * W, y = Math.random() * H, a = Math.random() * 6.3, l = 6 + Math.random() * 14; g.strokeStyle = 'rgba(92,74,56,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } });
  _gd.anisotropy = 8; return _gd; }

// ---------- big sagebrush: three crossed cards with a painted, twiggy silver-gray clump ----------
let _sg = null, _sm = null;
export function sageGeo() { if (_sg) return _sg; const parts = [];
  for (let k = 0; k < 3; k++) { const q = new THREE.PlaneGeometry(1.7, 1.15); q.translate(0, .575, 0); q.rotateY(k * Math.PI / 3); parts.push(q); }
  const pos = [], nor = [], uv = [], idx = []; let base = 0;
  for (const q of parts) { const p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(0, 1, 0); uv.push(u.getX(i), u.getY(i)); } const ix = [...q.index.array]; for (const i of ix) idx.push(base + i); for (let t = 0; t < ix.length; t += 3) idx.push(base + ix[t], base + ix[t + 2], base + ix[t + 1]); base += p.count; }   // both faces, both lit from above
  _sg = new THREE.BufferGeometry(); _sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); _sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); _sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); _sg.setIndex(idx); return _sg; }
export function sageMat() { if (_sm) return _sm;
  const tex = canvasTex(256, 192, (g, W, H) => { g.clearRect(0, 0, W, H); const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    // woody stems from a short trunk, branching up and out
    const stem = (x, y, a, len, w, depth) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.strokeStyle = `rgb(${92 + depth * 8},${80 + depth * 6},${64 + depth * 4})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      if (depth < 4) for (let k = 0; k < 2 + (depth < 2); k++) stem(x2, y2, a + (rnd() - .5) * 1.1, len * (.6 + rnd() * .2), w * .65, depth + 1);
      else for (let k = 0; k < 6; k++) { const lx = x2 + (rnd() - .5) * 16, ly = y2 + (rnd() - .5) * 12, r = 3 + rnd() * 5; const t = rnd(); g.fillStyle = t < .35 ? 'rgba(150,160,130,.95)' : t < .7 ? 'rgba(178,186,160,.95)' : t < .9 ? 'rgba(122,134,104,.95)' : 'rgba(205,206,180,.95)'; g.beginPath(); g.ellipse(lx, ly, r, r * .75, rnd() * 3, 0, 7); g.fill(); } };
    g.lineCap = 'round'; for (let k = 0; k < 5; k++) stem(W / 2 + (rnd() - .5) * 20, H, -Math.PI / 2 + (rnd() - .5) * 1.3, 34 + rnd() * 16, 6, 0);
    // the canopy's dark inside and lit top
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,240,.10)'); gr.addColorStop(.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,25,15,.25)'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; });
  tex.anisotropy = 4;
  _sm = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .45, roughness: 1, color: '#ffffff' });
  _sm.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .45 });
  return _sm; }

function boulderGeo() { if (_bg.g) return _bg.g; const g = new THREE.IcosahedronGeometry(1, 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = .82 + fbm(x * 1.7 + 3, z * 1.7 + y, 3) * .4; p.setXYZ(i, x * n, y * n * (y < 0 ? .45 : 1), z * n); }
  g.computeVertexNormals(); return _bg.g = g; }          // dirt road width in meters
const START_STRAIGHT = 140;       // straight run out of Gerlach

export function buildWorld(scene, trail, rnd, env = {}) {
  setTownSnow(env.snow);
  const off = trail.seed * 97.3; const __t = [performance.now()]; const prof = n => { const t = performance.now(); if (globalThis.__prof) console.log('world', n, (t - __t[0]).toFixed(0) + 'ms'); __t[0] = t; };   // shifts the noise so each trail looks different
  const L = trail.len; const D = trail.diff ?? .5;   // 0 = easiest trail, 1 = hardest

  // ---------- the trail line ----------
  const ctrl = [new THREE.Vector3(0, 0, 60), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -START_STRAIGHT * .5), new THREE.Vector3(0, 0, -START_STRAIGHT)];
  let x = 0, z = -START_STRAIGHT, head = 0, len = START_STRAIGHT;
  // the Y north of Gerlach: every trail but Empire takes its side of the fork
  const fs = trail.fork === 'L' ? -1 : trail.fork === 'R' ? 1 : 0;
  if (fs) { z -= 30; ctrl.push(new THREE.Vector3(0, 0, z)); len += 30; head = fs * .8; for (let k = 0; k < 2; k++) { x += Math.sin(head) * 45; z -= Math.cos(head) * 45; len += 45; ctrl.push(new THREE.Vector3(x, 0, z)); } }
  while (len < L + 200) {
    head += (rnd() - .5) * 1.1; head = Math.max(-1.25, Math.min(1.25, head)); // keep it heading mostly north
    const step = 70 + rnd() * 70; x += Math.sin(head) * step; z -= Math.cos(head) * step; len += step;
    ctrl.push(new THREE.Vector3(x, 0, z));
  }
  let curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  let total = curve.getLength();
  let N = Math.floor(total / 2);
  let pts = curve.getSpacedPoints(N);
  // a run whose road leaves Gerlach and comes out far away: two stretches, laid out well apart so neither can be seen from the other
  const far = !!trail.far; let JB = -1;
  if (far) { const A = []; for (let zz = 60; zz >= -190; zz -= 2) A.push(new THREE.Vector3(0, 0, zz));
    const c2 = [new THREE.Vector3(FAR.XB, 0, -192), new THREE.Vector3(FAR.XB, 0, -300), new THREE.Vector3(FAR.XB, 0, -420)]; let hx = FAR.XB, hz = -420, hh = 0, ln = 420;
    while (ln < L + 260) { hh += (rnd() - .5) * .7; hh = Math.max(-.5, Math.min(.5, hh)); const st = 90 + rnd() * 70; hx += Math.sin(hh) * st; hz -= Math.cos(hh) * st; ln += st; c2.push(new THREE.Vector3(hx, 0, hz)); }
    curve = new THREE.CatmullRomCurve3(c2, false, 'centripetal'); const tb = curve.getLength(), nb = Math.round(tb / 2); const B = curve.getSpacedPoints(nb);
    JB = A.length; pts = A.concat(B); N = pts.length - 1; total = N * 2; }
  const sStart = 0;
  // arc length of the point that sits at the start banner (z=0)
  let i0 = 0; for (let i = 0; i < pts.length; i++) if (pts[i].z <= 0) { i0 = i; break; }
  const PX = new Float32Array(pts.length), PZ = new Float32Array(pts.length), PY = new Float32Array(pts.length), PH = new Float32Array(pts.length), PS = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i++) { PX[i] = pts[i].x; PZ[i] = pts[i].z; PS[i] = (i - i0) * (total / N); }
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; PH[i] = Math.atan2(b.x - a.x, -(b.z - a.z)); }
  if (far) { PH[JB - 1] = PH[JB - 2]; PH[JB] = PH[JB + 1]; }
  const finishI = Math.min(pts.length - 2, i0 + Math.round(L / (total / N)));

  // ---------- height ----------
  const sideM = trail.side;
  // Batch 22: Granite Mountain climbs. Past the Y the whole country tilts gently up toward the finish (trail.climb is the grade),
  // so the road keeps gaining height and the land falls away behind you. It eases in over about 120 m, so Gerlach and the Y stay as they are.
  const CL = trail.climb ? (() => { const a = Math.min(pts.length - 1, i0 + Math.round(320 / (total / N))), b = finishI; const dx = PX[b] - PX[a], dz = PZ[b] - PZ[a], n = Math.hypot(dx, dz) || 1;
    return { x: PX[a], z: PZ[a], ux: dx / n, uz: dz / n, g: trail.climb }; })() : null;
  // review, Dec 25: in pitches (Michael, Dec 25: "A little steeper": the grade went from .055 to .07), steeper climbs of about 12% with easier, nearly flat benches between them, every 150 m or so
  const tilt = (x, z) => { if (!CL) return 0; const t = (x - CL.x) * CL.ux + (z - CL.z) * CL.uz; const base = t <= -60 ? 0 : t >= 60 ? t : (t + 60) * (t + 60) / 240;
    const w = t <= 0 ? 0 : t >= 160 ? 1 : (t / 160) * (t / 160) * (3 - 2 * t / 160); return CL.g * (base - w * .78 * 150 / 6.2832 * Math.sin(t * 6.2832 / 150)); };
  function raw(x, z) {
    let h = tilt(x, z) + (fbm(x * .012 + off, z * .012, 4) - .5) * 26 * trail.hills * (.7 + D * .6);
    h += (fbm(x * .05 + off, z * .05, 3) - .5) * 3;
    return h;
  }
  // grid of trail samples for fast nearest lookups
  const CELL = 24, grid = new Map();
  const key = (cx, cz) => cx * 73856093 ^ cz * 19349663;
  for (let i = 0; i < pts.length; i++) { const k = key(Math.floor(PX[i] / CELL), Math.floor(PZ[i] / CELL)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i); }
  function nearest(x, z, r = 2) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); let best = -1, bd = 1e12;
    for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { const a = grid.get(key(cx + dx, cz + dz)); if (!a) continue;
      for (const i of a) { const d = (PX[i] - x) ** 2 + (PZ[i] - z) ** 2; if (d < bd) { bd = d; best = i; } } }
    return best < 0 ? null : { i: best, d: Math.sqrt(bd) };
  }
  // smoothed road height along the line
  { const tmp = new Float32Array(pts.length); for (let i = 0; i < pts.length; i++) tmp[i] = raw(PX[i], PZ[i]);
    for (let i = 0; i < pts.length; i++) { let s = 0, n = 0; for (let k = -12; k <= 12; k++) { const j = i + k; if (j >= 0 && j < pts.length) { s += tmp[j]; n++; } } PY[i] = s / n; }
    for (let i = 0; i < pts.length; i++) PY[i] *= ss(0, 160, Math.max(0, PS[i] + 60)); }  // Gerlach is flat
  const sp = total / N; const atS = sAt => Math.max(0, Math.min(pts.length - 1, i0 + Math.round(sAt / sp)));
  const FX = far ? FAR.init({ PX, PZ, PH, PS, PY, atS, L, sp, JB, raw, off }) : null;
  // ---------- creeks: shallow channels that cross the road ----------
  const creeks = (trail.creeks || []).map((f, k) => { const i = atS(f * L); const a = PH[i] + Math.PI / 2 + (rnd() - .5) * .5;
    return { i, cx: PX[i], cz: PZ[i], ux: Math.sin(a), uz: -Math.cos(a), nx: Math.cos(a), nz: Math.sin(a), ph: rnd() * 6, s: PS[i], len: 170 }; });
  function creekAt(x, z) { for (const c of creeks) { const dx = x - c.cx, dz = z - c.cz; const t = dx * c.ux + dz * c.uz; if (Math.abs(t) > c.len) continue;
      const q = dx * c.nx + dz * c.nz; const m = Math.sin(t * .025 + c.ph) * 7 * ss(10, 40, Math.abs(t)); const dd = Math.abs(q - m); if (dd < 11) return { c, t, dd, m, sd: q > m ? 1 : -1 }; } return null; }
  // Batch 16 (Michael: "make the edge of all creeks in the game more natural and not straight lines"; Granite's "just starts out of
  // nowhere"): each bank wanders in and out on its own, and toward its ends the creek narrows and shallows away to nothing
  const creekW = (c, t, sd) => .72 + .62 * fbm(t * .028 + c.ph * 3 + (sd > 0 ? 0 : 17), c.ph + sd * 4, 3);
  function creekDip(x, z) { const k = creekAt(x, z); if (!k) return 0; const w = creekW(k.c, k.t, k.sd), e = 1 - ss(k.c.len - 24, k.c.len - 4, Math.abs(k.t)); return 1.4 * (1 - ss(2.2 * w, 7.5 * w, k.dd)) * e; }
  // ---------- Granite finish (Michael, Dec 21, from his photos): the trail ends in a small green clearing inside an aspen grove,
  // a rock fire ring in the grass and a creek running past on the driver's right. The General stops in the clearing.
  // Its creek is kept apart from the road crossings, so nothing else on the trail moves.
  // Stockade (Michael, Dec 22, Batch 4) ends the same way: a grassy clearing the General stops in, with a small stream along the right side.
  const clr = (trail.id === 'granite' || trail.id === 'stockade') ? (() => { const i = atS(L + 11), a = PH[i]; const fx = Math.sin(a), fz = -Math.cos(a), rx = Math.cos(a), rz = Math.sin(a), stk = trail.id === 'stockade';
    return { i, sx: PX[i], sz: PZ[i], x: PX[i] + rx * 3, z: PZ[i] + rz * 3, fx, fz, rx, rz, r: 15, stopS: L + 11,
      ck: stk ? { cx: PX[i] + rx * 15, cz: PZ[i] + rz * 15, ux: fx, uz: fz, nx: rx, nz: rz, len: 70, ph: 2.1, amp: 1.6, hw: 1.6, dip: 1, in: 2.1, out: 5.8, wy: .52, wil: 9 }
        : { cx: PX[i] + rx * 14.5, cz: PZ[i] + rz * 14.5, ux: fx, uz: fz, nx: rx, nz: rz, len: 70, ph: 1.3, amp: 2.4 } }; })() : null;
  function finCreek(x, z) { if (!clr) return null; const c = clr.ck, dx = x - c.cx, dz = z - c.cz, t = dx * c.ux + dz * c.uz; if (Math.abs(t) > c.len) return null;
    const m = Math.sin(t * .05 + c.ph) * c.amp, q = dx * c.nx + dz * c.nz, dd = Math.abs(q - m); return dd < 9 ? { t, dd, m, sd: q > m ? 1 : -1 } : null; }
  if (clr) { const c = clr.ck; c.bw = (t, sd) => .72 + .62 * fbm(t * .07 + c.ph * 3 + (sd > 0 ? 0 : 17), c.ph + sd * 4, 3); c.end = t => 1 - ss(c.len - 24, c.len - 4, Math.abs(t)); c.endW = t => 1 - ss(c.len - 40, c.len - 14, Math.abs(t)); }   // wandering banks; the ends narrow and shallow away (Batch 16)
  const inClear = (x, z) => !!clr && Math.hypot(x - clr.x, z - clr.z) < clr.r + 1.5;
  // ---------- Red Mountain finish (Michael, Dec 21, from his photos): the run ends up a narrow creek bed in thick willows, a shallow
  // rocky creek with grassy edges, and a tall broken dark-brown rock wall on the driver's right; tan sage hillside and junipers beyond.
  // The road drops into the draw over its last stretch and the General stops in the creek bed just past the finish line.
  const rdr = trail.id === 'red' ? (() => { const i = atS(L + 11), a = PH[i]; return { s0: L - 105, s1: L + 46, i, stopS: L + 11, sx: PX[i], sz: PZ[i], fx: Math.sin(a), fz: -Math.cos(a), rx: Math.cos(a), rz: Math.sin(a) }; })() : null;
  function drawAt(x, z, n = nearest(x, z)) { if (!rdr || !n) return null; const a = PH[n.i]; let t = PS[n.i];
    // past the last road point the ground keeps easing down ahead instead of stopping in a wall (Batch 19)
    if (n.i >= PS.length - 2) t += Math.max(0, Math.abs((x - PX[n.i]) * Math.sin(a) - (z - PZ[n.i]) * Math.cos(a)));
    if (t < rdr.s0 || t > rdr.s1 + 140) return null;
    return { t, d: (x - PX[n.i]) * Math.cos(a) + (z - PZ[n.i]) * Math.sin(a), w: ss(rdr.s0, rdr.s0 + 32, t) * (1 - ss(L + 30, rdr.s1 + 140, t)), w2: ss(rdr.s0, rdr.s0 + 70, t) * (1 - ss(L - 5, rdr.s1 + 140, t)) }; }
  const inDraw = (x, z) => { const q = drawAt(x, z); return !!q && q.w > .05 && q.d > -13 && q.d < 30; };
  // ---------- Squaw and High Rock finishes (Michael, Dec 21, Batch 3): past the finish line the General rolls into a small flat dirt
  // clearing and stops. Squaw's sits on the reservoir bench, lined with big boulders, with a metal fire pit; High Rock's, just out of the
  // canyon, has a rock fire ring off to one side and the Little High Rock Hilton.
  const empPad = trail.id === 'empire' ? (() => { const i = atS(L - 28), j = Math.min(PX.length - 1, i + 1); let tx = PX[j] - PX[i], tz = PZ[j] - PZ[i]; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n;
    const rx = -tz, rz = tx, off = -(ROAD_W / 2 + 11), px = PX[i] + rx * off, pz = PZ[i] + rz * off, dx = -rx * -1, dz = -rz * -1;   // the store's spot, as place(28, -1, 11) puts it
    const lot = (X, Z) => { const ax = X - PX[i], az = Z - PZ[i], aa = ax * tx + az * tz, dd = -(ax * rx + az * rz);   // the store's side of the road, from the road to behind the store
      return (1 - ss(17, 23, Math.abs(aa))) * ss(ROAD_W / 2, ROAD_W / 2 + 1.5, dd) * (1 - ss(ROAD_W / 2 + 24, ROAD_W / 2 + 30, dd)); };
    return { i, px, pz, x: px - rx * 4, z: pz - rz * 4, r: 22, lot }; })() : null;
  const camp = (trail.id === 'squaw' || trail.id === 'highrock') ? (() => { const i = atS(L + 11), a = PH[i]; const rx = Math.cos(a), rz = Math.sin(a);
    return { kind: trail.id, i, stopS: L + 11, sx: PX[i], sz: PZ[i], fx: Math.sin(a), fz: -Math.cos(a), rx, rz, x: PX[i] + rx * 2, z: PZ[i] + rz * 2, r: 12 }; })()
    : far ? (() => { const i = atS(L + 14), a = PH[i], fx = Math.sin(a), fz = -Math.cos(a); return { kind: 'home', i, stopS: L + 14, sx: PX[i], sz: PZ[i], fx, fz, rx: Math.cos(a), rz: Math.sin(a), x: PX[i] + fx * 28, z: PZ[i] + fz * 28, r: 64 }; })() : null;
  const inCamp = (x, z) => !!camp && Math.hypot(x - camp.x, z - camp.z) < camp.r + 1;
  // ---------- hidden shortcut: a two-track that cuts a long bend ----------
  let short = null;
  if (trail.shortcut) { let best = null;
    for (let a = atS(330); a < atS(L - 320); a += 5) for (let b = a + 60; b < Math.min(atS(L - 80), a + 420); b += 3) {
      const arc = (b - a) * sp, ch = Math.hypot(PX[b] - PX[a], PZ[b] - PZ[a]), save = arc - ch; if (save < Math.min(30, L * .02) || save > L * .08) continue;
      let ok = true; for (const u of [.3, .5, .7]) { const x = PX[a] + (PX[b] - PX[a]) * u, z = PZ[a] + (PZ[b] - PZ[a]) * u; let dm = 1e9; for (let j = a; j <= b; j += 3) dm = Math.min(dm, Math.hypot(PX[j] - x, PZ[j] - z)); if (dm < 16) ok = false; }
      if (ok && (!best || save > best.save)) best = { a, b, save }; }
    if (best) { const { a, b } = best; const n = Math.ceil(Math.hypot(PX[b] - PX[a], PZ[b] - PZ[a]) / 2); const SX = [], SZ = [];
      for (let k = 0; k <= n; k++) { const u = k / n; SX.push(PX[a] + (PX[b] - PX[a]) * u + Math.sin(u * Math.PI) * Math.sin(u * 9) * 4); SZ.push(PZ[a] + (PZ[b] - PZ[a]) * u + Math.sin(u * Math.PI) * Math.cos(u * 7) * 4); }
      short = { a, b, SX, SZ, save: best.save, name: typeof trail.shortcut === 'string' ? trail.shortcut : null, minX: Math.min(...SX) - 20, maxX: Math.max(...SX) + 20, minZ: Math.min(...SZ) - 20, maxZ: Math.max(...SZ) + 20 }; } }
  function nearShort(x, z) { if (!short || x < short.minX || x > short.maxX || z < short.minZ || z > short.maxZ) return null; let bi = 0, bd = 1e12;
    for (let k = 0; k < short.SX.length; k++) { const d = (short.SX[k] - x) ** 2 + (short.SZ[k] - z) ** 2; if (d < bd) { bd = d; bi = k; } } return { k: bi, d: Math.sqrt(bd), u: bi / (short.SX.length - 1) }; }
  // the other arm of the Y: a dead-end stretch to a closed gate, so taking the wrong side costs time
  let spur = null;
  if (fs) { const SX = [], SZ = []; let sx = 0, sz = -START_STRAIGHT - 30, sh = 0; for (let k = 0; k <= 50; k++) { SX.push(sx); SZ.push(sz); sh += (-fs * .85 - sh) * .12; sx += Math.sin(sh) * 2; sz -= Math.cos(sh) * 2; }
    spur = { SX, SZ, side: -fs, y: PY[atS(START_STRAIGHT + 30)], minX: Math.min(...SX) - 20, maxX: Math.max(...SX) + 20, minZ: Math.min(...SZ) - 20, maxZ: Math.max(...SZ) + 20 }; }
  function nearSpur(x, z) { if (!spur || x < spur.minX || x > spur.maxX || z < spur.minZ || z > spur.maxZ) return null; let bi = 0, bd = 1e12;
    for (let k = 0; k < spur.SX.length; k++) { const d = (spur.SX[k] - x) ** 2 + (spur.SZ[k] - z) ** 2; if (d < bd) { bd = d; bi = k; } } return { k: bi, d: Math.sqrt(bd), u: bi / (spur.SX.length - 1) }; }
  const townFlat = (x, z) => 1 - ss(120, 200, Math.hypot(x, z - 10));
  // a reservoir beside the finish line (Squaw, Boulder): ground sinks inside its shoreline
  let lake = null;
  if (trail.lake) { const i = finishI, j = Math.min(PX.length - 1, i + 1); let fx = PX[j] - PX[i], fz = PZ[j] - PZ[i]; const nn = Math.hypot(fx, fz) || 1; fx /= nn; fz /= nn; const lx = -fz, lz = fx, sd = trail.side || 1;
    const lava = trail.lake === 'lava', A = lava ? 140 : 75, B = lava ? 44 : 40, off = B + 10; const cx = PX[i] + lx * sd * off + fx * (lava ? 30 : 5), cz = PZ[i] + lz * sd * off + fz * (lava ? 30 : 5);
    let rim = 0; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; rim += raw(cx + fx * A * Math.cos(a) + lx * B * Math.sin(a), cz + fz * A * Math.cos(a) + lz * B * Math.sin(a)); }
    lake = { kind: trail.lake, cx, cz, fx, fz, lx, lz, A, B, sd, y: Math.min(rim / 24, PY[i]) - 1.6 }; }
  const lakeE = (x, z) => { const dx = x - lake.cx, dz = z - lake.cz, u = (dx * lake.fx + dz * lake.fz) / lake.A, v = (dx * lake.lx + dz * lake.lz) / lake.B; return u * u + v * v; };
  // coarse distance-to-road field (16 m cells, chamfer pass) so far-off hills can rise smoothly
  const mkDF = (SX, SZ) => { const C = 16, pad = 700; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < SX.length; i++) { x0 = Math.min(x0, SX[i]); x1 = Math.max(x1, SX[i]); z0 = Math.min(z0, SZ[i]); z1 = Math.max(z1, SZ[i]); }
    x0 -= pad; z0 -= pad; x1 += pad; z1 += pad; const W = Math.ceil((x1 - x0) / C) + 1, H = Math.ceil((z1 - z0) / C) + 1; const d = new Float32Array(W * H).fill(1e6);
    for (let i = 0; i < SX.length; i++) { const gx = Math.round((SX[i] - x0) / C), gz = Math.round((SZ[i] - z0) / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = gx + a, Z = gz + b; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const dd = Math.hypot(x0 + X * C - SX[i], z0 + Z * C - SZ[i]); if (dd < d[Z * W + X]) d[Z * W + X] = dd; } }
    const D1 = C, D2 = C * Math.SQRT2;
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { let v = d[z * W + x]; if (x) v = Math.min(v, d[z * W + x - 1] + D1); if (z) { v = Math.min(v, d[(z - 1) * W + x] + D1); if (x) v = Math.min(v, d[(z - 1) * W + x - 1] + D2); if (x < W - 1) v = Math.min(v, d[(z - 1) * W + x + 1] + D2); } d[z * W + x] = v; }
    for (let z = H - 1; z >= 0; z--) for (let x = W - 1; x >= 0; x--) { let v = d[z * W + x]; if (x < W - 1) v = Math.min(v, d[z * W + x + 1] + D1); if (z < H - 1) { v = Math.min(v, d[(z + 1) * W + x] + D1); if (x < W - 1) v = Math.min(v, d[(z + 1) * W + x + 1] + D2); if (x) v = Math.min(v, d[(z + 1) * W + x - 1] + D2); } d[z * W + x] = v; }
    return { C, x0, z0, W, H, d }; };
  const DF = mkDF(PX, PZ);
  // the hidden shortcut and the wrong arm of the Y get their own distance, so the rolling hills settle down near them instead of
  // rising right over them (Michael, Dec 21: "Mountain in middle of shortcut." The ground mesh is too coarse to show a cut that narrow)
  const DS = (() => { const X = [], Z = []; for (const r of [short, spur]) if (r) for (let k = 0; k < r.SX.length; k++) { X.push(r.SX[k]); Z.push(r.SZ[k]); } return X.length ? mkDF(X, Z) : null; })();
  function roadDist(x, z, F = DF) { const { C, x0, z0, W, H, d } = F; const fx = (x - x0) / C, fz = (z - z0) / C; if (fx < 0 || fz < 0 || fx >= W - 1 || fz >= H - 1) return 999; const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
    const a = d[iz * W + ix], b = d[iz * W + ix + 1], c = d[(iz + 1) * W + ix], e = d[(iz + 1) * W + ix + 1]; return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v; }
  let _wb = null;
  function wbAll() { if (_wb) return _wb; const WB = _wb = new Float32Array(pts.length); if (far) return WB;
    const stp = Math.max(1, Math.round(30 / sp)), cand = [];
    for (let i = stp; i < pts.length - stp; i++) { if (PS[i] < START_STRAIGHT + 60) continue;
      let dh = PH[i + stp] - PH[i]; dh = Math.abs(Math.atan2(Math.sin(dh), Math.cos(dh))); const climb = (PY[i + stp] - PY[i - stp]) / 60;
      const sc = Math.max(0, dh - .3) * 2 + Math.max(0, climb - .045) * 12; if (sc > 0) cand.push([i, sc + fbm(PS[i] * .01, 3.3, 1) * .3]); }
    // strongest spots first, each about 25 m long, at least 120 m apart, until about 6% of the run is covered
    cand.sort((a, b) => b[1] - a[1]); const L = (PS[pts.length - 1] - PS[0]) || 1, cap = L * .06, zones = []; let tot = 0;
    for (const [i] of cand) { if (tot + 25 > cap) break; if (zones.some(z => Math.abs(PS[z] - PS[i]) < 120)) continue; zones.push(i); tot += 25; }
    for (const i0 of zones) { const a = PS[i0] - 22, b = PS[i0] + 3; for (let i = Math.max(0, i0 - 40); i < Math.min(pts.length, i0 + 40); i++) if (PS[i] >= a && PS[i] <= b) WB[i] = 1; }   // on the approach, where tires brake
    const sm = Float32Array.from(WB); for (let i = 2; i < pts.length - 2; i++) sm[i] = Math.max(WB[i], (WB[i - 1] + WB[i + 1]) * .4, (WB[i - 2] + WB[i + 2]) * .15); WB.set(sm);
    let n = 0; for (let i = 0; i < pts.length; i++) if (WB[i] > .5) n++; _wb.frac = n * sp / L; return WB; }
  function ground(x, z) {
    let h = raw(x, z) * (1 - townFlat(x, z));
    const n = nearest(x, z);
    // rolling high-desert swells away from the road (Michael, Dec 20: "rolling hills"); the road corridor keeps its shape
    h += (fbm(x * .0042 + off, z * .0042 - off, 3) - .5) * 46 * ss(70, 240, roadDist(x, z)) * (DS ? ss(20, 90, roadDist(x, z, DS)) : 1) * (1 - townFlat(x, z));
    if (n) { const w = ss(ROAD_W * .5 + 1, ROAD_W * .5 + 16, n.d); h = PY[n.i] * (1 - w) + h * w;
      if (n.d < ROAD_W * .5 + .5 && !far) { const wb = wbAll()[n.i] || 0; h += (fbm(x * .9, z * .9, 2) - .5) * .035 + wb * (Math.sin((PS[n.i] + (x - PX[n.i]) * Math.sin(PH[n.i]) - (z - PZ[n.i]) * Math.cos(PH[n.i])) * 10.1) * .5 + (fbm(x * .9, z * .9, 2) - .5)) * .11; } }   // mostly smooth; ripples only in the washboard spots (Batch 14)
    const sc = nearShort(x, z);
    if (sc && sc.d < 14) { const ya = PY[short.a], yb = PY[short.b]; const yS = ya + (yb - ya) * sc.u + Math.sin(sc.u * Math.PI) * (raw(x, z) - (ya + yb) / 2) * .6; const w = ss(2, 12, sc.d); h = yS * (1 - w) + h * w; }
    const sp = nearSpur(x, z); if (sp && sp.d < 16) { const w = ss(ROAD_W * .5 + 1, ROAD_W * .5 + 14, sp.d); h = spur.y * (1 - w) + h * w; }
    if (clr) { const dc = Math.hypot(x - clr.x, z - clr.z); if (dc < clr.r + 14) { const w = ss(clr.r - 3, clr.r + 14, dc); h = PY[clr.i] * (1 - w) + h * w; }   // the meadow lies nearly flat
      const f = finCreek(x, z), ck = clr.ck; if (f) { const w = ck.bw(f.t, f.sd), e = ck.end(f.t); h -= (ck.dip ?? 1.3) * (1 - ss((ck.in ?? 2) * w, (ck.out ?? 6.5) * w, f.dd)) * e; } }
    // Empire Store (Michael, Dec 25: "Empire store ground there in the front still looks off"): like his photo, the store and the lot in front of it
    // sit level with the road, so there is no bank between them. Across the road the ground takes the road's own height, so the lot slopes
    // gently with the road along its length and is level from the road to the store. The road itself is untouched.
    if (empPad) { const dc = Math.hypot(x - empPad.x, z - empPad.z); if (dc < empPad.r + 14) { const ry = (n ? PY[n.i] : PY[empPad.i]) + .06;
        const w = ss(empPad.r - 1, empPad.r + 14, dc), keep = ss(ROAD_W / 2 + .3, ROAD_W / 2 + 1.5, roadDist(x, z)); h = h + (ry - h) * (1 - w) * keep; } }
    if (camp) { const dc = Math.hypot(x - camp.x, z - camp.z); if (dc < camp.r + 12) { const w = ss(camp.r - 2, camp.r + 12, dc); h = PY[camp.i] * (1 - w) + h * w; } }   // the clearing lies flat
    if (rdr) { const q = drawAt(x, z, n); if (q && q.w > 0) h += q.w * (-1.3 * (1 - ss(6, 10, Math.abs(q.d))) + (15 * ss(8, 26, q.d) + 7 * ss(18, 30, q.d) * (.75 + .5 * fbm(x * .02, z * .02, 2)) * q.w2 / Math.max(q.w, .001)) * (1 - ss(32, 46, q.d)) + 8 * ss(10, 30, -q.d) * (1 - ss(32, 46, -q.d))); }   // banks crest and fall away before the far ground takes over, so neither ends in a wall   // the draw: a creek bed between a steep right bank and a sage hillside
    h -= creekDip(x, z);
    if (lake) { const e = lakeE(x, z); if (e < 1.35) { const bottom = lake.y - 3 * (1 - Math.min(1, e)) - .3; const w = ss(.82, 1.3, e); h = Math.min(h, bottom * (1 - w) + h * w); } }
    if (FX) h = FX.ground(x, z, h, n, ground);
    return h;
  }
  // Michael, Dec 21: "General is not following terrain properly." The drawn ground is a mesh with a vertex every 5.8 m,
  // laid flat between them, but the General and the hazards sat on the exact ground under them, which has bumps the mesh can't
  // show, so wheels floated or sank and rocks and arrowheads hid under the mesh until you were on top of them.
  // meshY is the height of the ground exactly as it is drawn: the same grid and the same two triangles per square as the terrain chunks.
  const GCS = 128 / 22;
  // Michael, Dec 21: "What is this stuff that appears in front of me on the road?" The drawn ground is flat between points
  // 5.8 m apart, so next to a bank it could rise a hand's width above the road and cover it in a straight-edged wedge, which
  // came and went as you drove closer. The ground's points near any road are now kept a little below the road surface.
  function vY(X, Z) { let Y = ground(X, Z); const k = .05, reach = 8.3;
    const n = nearest(X, Z, 2); if (n) { const e = n.d - (ROAD_W / 2 + 1.2); if (e < reach) Y = Math.min(Y, Math.min(PY[n.i], ground(PX[n.i], PZ[n.i])) - .12 + Math.max(0, e) * k); }   // the road's own height, creek dips included
    const sc = nearShort(X, Z); if (sc && sc.d < 1.8 + reach) { const ys = ground(short.SX[sc.k], short.SZ[sc.k]); Y = Math.min(Y, ys - .12 + Math.max(0, sc.d - 1.8) * k); }
    const sp = nearSpur(X, Z); if (sp && sp.d < ROAD_W / 2 + reach) Y = Math.min(Y, spur.y - .12 + Math.max(0, sp.d - ROAD_W / 2) * k);
    return Y; }
  function meshY(x, z) { const gx = Math.floor(x / GCS), gz = Math.floor(z / GCS), u = x / GCS - gx, v = z / GCS - gz, X0 = gx * GCS, Z0 = gz * GCS, X1 = X0 + GCS, Z1 = Z0 + GCS;
    const h01 = vY(X0, Z1), h10 = vY(X1, Z0);
    if (u + v <= 1) { const h00 = vY(X0, Z0); return h00 + u * (h10 - h00) + v * (h01 - h00); }
    const h11 = vY(X1, Z1); return h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11); }
  // what the eye sees: the road ribbon on the road (it follows the exact ground), the terrain mesh away from it
  // the fine grain in the road surface (a centimetre or two, every metre): drawn on the road, but the springs soak it up,
  // so the ride follows the road's shape and its washboard, not its grain (Michael, Dec 25: "the ride feels rougher even though I'm driving on a smooth road")
  function grain(x, z) { if (far) return 0; const n = nearest(x, z, 2); return n && n.d < ROAD_W * .5 + .5 ? (fbm(x * .9, z * .9, 2) - .5) * .035 : 0; }
  function surf(x, z) { const n = nearest(x, z, 2); const g = ground(x, z); if (n && n.d < ROAD_W * .5 + .6) return g;
    const sc = nearShort(x, z); if (sc && sc.d < 2.2) return g; const sp = nearSpur(x, z); if (sp && sp.d < ROAD_W * .5 + .4) return g;
    const m = meshY(x, z), w = n ? ss(ROAD_W * .5 + .6, ROAD_W * .5 + 3, n.d) : 1; return g * (1 - w) + m * w; }
  // hazards and pickups stand on whichever is higher, so the mesh can never cover them
  const topY = (x, z) => Math.max(ground(x, z), meshY(x, z));
  function info(x, z) { const n = nearest(x, z, 3); const sc0 = nearShort(x, z), sp = nearSpur(x, z); const onSpur = !!(sp && sp.d < ROAD_W / 2 + .4 && sp.u > .12); const sc = sc0; const onShort = !!(sc && sc.d < 2.6) || onSpur;
    const ck = creekAt(x, z); const inCreek = !!(ck && ck.dd < 3.8 && Math.abs(ck.t) < 150);
    if (!n) return { d: onShort ? 0 : 999, s: 0, i: 0, head: 0, onShort: onShort && !onSpur, onSpur, spurU: onSpur ? sp.u : 0, shortU: sc ? sc.u : 0, inCreek };
    return { d: onShort ? Math.min(n.d, 0) : n.d, s: PS[n.i], i: n.i, head: PH[n.i], onShort: onShort && !onSpur, onSpur, spurU: onSpur ? sp.u : 0, shortU: sc ? sc.u : 0, inCreek }; }

  const roadU = { snowAmt: { value: 0 } }, waterU = { skyCol: { value: new THREE.Color('#bcd0de') }, wTime: { value: 0 } };
  // ---------- textures ----------
  // desert ground detail (Michael, Dec 20: "real sagebrush, rock and dirt textures"): fine sand grain, pebbles with little shadows,
  // dried crust cracks and a few twigs. Kept mostly gray so the terrain's own colors show through; also used as a bump map.
  const grit = groundDetail(); grit.wrapS = grit.wrapT = THREE.RepeatWrapping;

  prof('before 0');
  // ---------- terrain chunks along the corridor ----------
  const CH = 128, SEG = 22, groundGroup = new THREE.Group(); scene.add(groundGroup);
  const sage = C('#9b8b6c'), dirt = C('#a8916f'), rock = C('#6f5f52'), rock2 = C('#8a6d58'), gravel = C('#a48b6a'), playa = C('#e4ddcd'), meadow = C('#62803c'), snowC = C('#f2f4f6');
  const tmat = M({ vertexColors: true, map: grit, bumpMap: grit, bumpScale: .18, roughness: 1, metalness: 0 }); grit.repeat.set(24, 24);
  const sct = sageCoverTex();
  tmat.onBeforeCompile = sh => { sh.uniforms.sageCov = { value: sct };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sg; varying float vSg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSg = sg;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D sageCov; varying float vSg;').replace('#include <map_fragment>', `#ifdef USE_MAP
      vec4 dA = texture2D( map, vMapUv ); vec4 dB = texture2D( map, vMapUv * .173 + .31 );   // two scales of the same detail hide the tiling
      diffuseColor *= mix( dA, dA * dB * 1.18, .5 ) * 1.04;
      if (vSg > .01) { vec4 sA = texture2D(sageCov, vMapUv * .42); vec4 sB = texture2D(sageCov, vMapUv * .13 + .5);   // the sage carpet (Batch 19), at two scales so it never reads as a pattern
        vec4 sc = mix(sA, sB, .35); diffuseColor.rgb = mix(diffuseColor.rgb, sc.rgb * 1.05, sc.a * vSg * .85); }
    #endif`)
    if (env.snow) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{ float snowy = smoothstep(.78, .92, dot(vColor.rgb, vec3(.333)));   // snow sparkles in the light
        vec2 q = floor(vMapUv * 210.); float h = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); vec3 vd = normalize(vViewPosition);
        float glint = step(.985, h) * (.5 + .5 * sin(h * 80. + dot(vd, vec3(31., 17., 23.)))); outgoingLight += vec3(glint * snowy * 1.6); }
      #include <opaque_fragment>`); };
  const made = new Set(); const col = new THREE.Color();
  const GX = [], GZ = []; for (let i = 0; i < pts.length; i += 10) { GX.push(PX[i]); GZ.push(PZ[i]); }
  for (const r of [short, spur]) if (r) for (let k = 0; k < r.SX.length; k += 10) { GX.push(r.SX[k]); GZ.push(r.SZ[k]); }   // ground under the shortcut and the Y too
  for (let i = 0; i < GX.length; i++) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    const cx = Math.floor(GX[i] / CH) + dx, cz = Math.floor(GZ[i] / CH) + dz, k = cx + ',' + cz; if (made.has(k)) continue; made.add(k);
    const geo = new THREE.PlaneGeometry(CH, CH, SEG, SEG); geo.rotateX(-Math.PI / 2); geo.translate(cx * CH + CH / 2, 0, cz * CH + CH / 2);
    const p = geo.attributes.position, cols = [], sgs = [];
    for (let v = 0; v < p.count; v++) { const X = p.getX(v), Z = p.getZ(v), Y = vY(X, Z); p.setY(v, Y);
      const nn = fbm(X * .02 + off, Z * .02, 3); col.copy(sage).lerp(dirt, nn); col.lerp(nn > .5 ? rock2 : rock, ss(6, 16, Y - (PY[nearest(X, Z, 3)?.i ?? 0] || 0)) * .6);
      const nr = nearest(X, Z, 1); if (nr) col.lerp(gravel, 1 - ss(ROAD_W * .5, ROAD_W * .5 + 4, nr.d));
      if (trail.id === 'hole' || trail.id === 'empire') col.lerp(playa, ss(.55, .8, fbm(X * .004, Z * .004, 2)) * .5);
      if (FX && X > FAR.XB * .5) FX.color(X, Z, Y, col, nr);
      if (trail.id === 'stockade') { const df = Math.hypot(X - PX[finishI], Z - PZ[finishI]); col.lerp(meadow, (1 - ss(90, 230, df)) * (.7 + fbm(X * .03, Z * .03, 2) * .3) * (nr ? ss(ROAD_W * .5, ROAD_W * .5 + 3, nr.d) : 1)); }
      const onLot = empPad ? empPad.lot(X, Z) : 0; if (onLot) col.lerp(gravel, onLot * .7);   // the store's lot
      if (env.snow) { const nr2 = nearest(X, Z, 1); const onRoad = nr2 ? 1 - ss(ROAD_W * .3, ROAD_W * .5 + 1, nr2.d) : 0; const cover = Math.min(1, ss(.28, .62, fbm(X * .022 + off, Z * .022, 3)) * .55 + .5 + fbm(X * .09, Z * .09, 2) * .25); col.lerp(snowC, cover * (1 - onRoad * .55)); }
      if (env.wet) col.multiplyScalar(.74);
      const vv = .85 + fbm(X * .2, Z * .2, 2) * .3; cols.push(col.r * vv, col.g * vv, col.b * vv);
      // how much sage carpet this ground carries: none on the road or in towns, thin on playa, rock and meadow, patchy everywhere else
      let sgv = (nr ? ss(ROAD_W * .5 + 1.5, ROAD_W * .5 + 9, nr.d) : 1) * (.55 + .45 * ss(.3, .6, fbm(X * .011 + 7, Z * .011 - 3, 3)));
      sgv *= 1 - townFlat(X, Z) * .9; if (trail.id === 'hole' || trail.id === 'empire') sgv *= 1 - ss(.55, .8, fbm(X * .004, Z * .004, 2)) * .85;
      if (trail.id === 'stockade') sgv *= ss(90, 230, Math.hypot(X - PX[finishI], Z - PZ[finishI]));
      if (empPad) sgv *= 1 - empPad.lot(X, Z);       if (env.snow) sgv *= .35; if (inClear(X, Z) || inCamp(X, Z)) sgv = 0; sgs.push(far || (FX && X > FAR.XB * .5) ? 0 : sgv); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.setAttribute('sg', new THREE.Float32BufferAttribute(sgs, 1)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, tmat); m.receiveShadow = true; groundGroup.add(m);
  }

  prof('before 1');
  // far mountains: a big low-res ring that stays well below the corridor. The corridor includes the hidden shortcut and the
  // wrong arm of the Y, so no range ever rises across them (Michael, Dec 21: a mountain stood in the middle of a shortcut)
  const CX = [], CZ = []; for (let i = 0; i < pts.length; i += 20) { CX.push(PX[i]); CZ.push(PZ[i]); }
  for (const r of [short, spur]) if (r) for (let k = 0; k < r.SX.length; k += 4) { CX.push(r.SX[k]); CZ.push(r.SZ[k]); }
  { const geo = new THREE.PlaneGeometry(16000, 16000, 140, 140); geo.rotateX(-Math.PI / 2);
    const cx = (PX[0] + PX[finishI]) / 2, cz = (PZ[0] + PZ[finishI]) / 2; geo.translate(cx, 0, cz);
    const p = geo.attributes.position, cols = [], lows = []; const RG = { highrock: ['#6a4a3e', '#8e6e58'], red: ['#6a4e44', '#8e7660'], cedarville: ['#4f5248', '#7a7c62'], alturas: ['#55524a', '#82806a'], empire: ['#655850', '#9a8a70'], hole: ['#625448', '#968470'], stockade: ['#565448', '#828064'] }[trail.id] || ['#5f5248', '#8e7d64'];   /* Batch 19: each run's ranges in the colours of its own country */ const snow = C('#d9d6d0'), far = C(RG[0]), farB = C(RG[1]), rockD = C('#4a4038'), sageF = C('#7c7d66');   // darker, rockier ranges like Michael's photos (Batch 19)
    for (let v = 0; v < p.count; v++) { const X = p.getX(v), Z = p.getZ(v);
      let dmin = 1e9; for (let i = 0; i < CX.length; i++) { const d = (CX[i] - X) ** 2 + (CZ[i] - Z) ** 2; if (d < dmin) dmin = d; } dmin = Math.sqrt(dmin);
      const ridge = 1 - Math.abs(fbm(X * .0012 + off, Z * .0012, 5) * 2 - 1);
      let Y = ss(450, 3200, dmin) * (60 + 520 * ridge * fbm(X * .0007, Z * .0007 + off, 3)) - 30 * (1 - ss(300, 450, dmin)) - 4;
      if (FX) Y = FX.farY(X, Z, Y);
      p.setY(v, Y); lows.push(1 - ss(10, 150, Y)); if (trail.far) col.copy(C('#9a8a70')).lerp(C('#7d6c5c'), ss(60, 300, Y)); else { col.copy(farB).lerp(sageF, (1 - ss(20, 160, Y)) * .85).lerp(far, ss(60, 300, Y)); col.lerp(rockD, ss(.55, .85, ridge) * ss(80, 260, Y) * .6); col.multiplyScalar(.9 + fbm(X * .004 + 3, Z * .004, 2) * .2); col.lerp(C('#9c8261'), (1 - ss(10, 150, Y)) * .8); } col.lerp(snow, ss(420, 560, Y) * .8); if (FX && X > FAR.XB * .5) FX.farColor(X, Z, Y, col); cols.push(col.r, col.g, col.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.setAttribute('lo', new THREE.Float32BufferAttribute(lows, 1)); geo.computeVertexNormals();
    // the ranges keep their shape and color far out: a light blue haze that builds slowly with distance instead of the
    // near fog, which turned every range into a pale white band (Batch 19, from Michael's road photos)
    const mm = M({ vertexColors: true, roughness: 1 }); if (!trail.far) mm.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float lo; varying float vLo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLo = lo;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLo;').replace('#include <fog_fragment>', `#ifdef USE_FOG
        float hz = smoothstep(fogNear, fogFar * 4.5, vFogDepth); vec3 haze = mix(fogColor, vec3(.52, .62, .80) * dot(fogColor, vec3(.3, .5, .2)) * 1.2, .6); gl_FragColor.rgb = mix(gl_FragColor.rgb, haze, hz * .78 * (1. - vLo * .6));   /* far ranges go blue-grey */
      #endif`); };
    scene.add(new THREE.Mesh(geo, mm)); }

  prof('before 2');
  // ---------- road ribbon ----------
  const roadTex = roadTexture();
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
  // washboard (Michael, Dec 21: "too frequent and last too long... only in the normal places"): short stretches where tires
  // brake and spin: the approach to a sharp corner and the steeper climbs, about 30 m at most, and not every one
  // Batch 14 (Michael, Dec 24): "the road in all the runs should be mostly smooth with an average of about 5% of the run has
  // washboards in strategic spots only. A run should never have more than 10%". The spots are kept to the worst corners and
  // climbs, cut back until they cover no more than about 6% of the run, never over 10%; none on the last run.
  const WB = wbAll();
  // the wide graded county road out of Gerlach, pale and smooth with gravel windrows, turns into the two-track a ways out (Michael's photos, Batch 19)
  const sG = Math.max(START_STRAIGHT + 260, L * .22), gradedA = sv => far ? 0 : 1 - ss(sG - 40, sG + 40, sv);
  { const pos = [], uv = [], idx = [], wbv = [], grv = []; const hw = ROAD_W / 2 + 1.2;   // a little wider than the road: its soft edges fade into the desert
    for (let i = 0; i < pts.length; i++) { const nx = Math.cos(PH[i]), nz = Math.sin(PH[i]);
      for (const s of [-1, 1]) { const X = PX[i] + nx * hw * s, Z = PZ[i] + nz * hw * s; pos.push(X, ground(X, Z) + .05, Z); uv.push(s < 0 ? 0 : 1, PS[i] / 9); wbv.push(WB[i]); grv.push(gradedA(PS[i])); }
      if (i && i !== JB && !(clr && PS[i] > clr.stopS + 7) && !(rdr && PS[i] > rdr.stopS + 7) && !(camp && PS[i] > camp.stopS + 6)) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }   // Granite's road ends in the clearing
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('wb', new THREE.Float32BufferAttribute(wbv, 1)); geo.setAttribute('gr', new THREE.Float32BufferAttribute(grv, 1)); geo.setIndex(idx); geo.computeVertexNormals();
    const roadMat = M({ map: roadTex, bumpMap: roadTex, bumpScale: .35, transparent: true, depthWrite: false, roughness: env.wet ? .52 : 1, color: env.wet ? '#c4bcb2' : '#ffffff', polygonOffset: true, polygonOffsetFactor: -2 }); roadMat.userData.u = roadU;
    // snow piles up between and beside the tire tracks as the run goes on; rain darkens the dirt and gives it a sheen
    roadMat.onBeforeCompile = sh => { Object.assign(sh.uniforms, roadU); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float wb; attribute float gr; varying float vWb; varying float vGr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWb = wb; vGr = gr;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float snowAmt; varying float vWb; varying float vGr;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (vGr > .01) { float u = vMapUv.x, n = fract(sin(dot(floor(vMapUv * vec2(90., 60.)), vec2(12.9898, 78.233))) * 43758.5453);   // the graded road: pale, smooth, faint tire lines, gravel windrows
          vec3 gcol = vec3(.45, .36, .25) * (.93 + .1 * n) * (1. - .05 * sin(u * 70.)); float wind = smoothstep(.12, .05, abs(u - .1)) + smoothstep(.12, .05, abs(u - .9)); gcol = mix(gcol, vec3(.27, .21, .15), wind * .6);   /* linear color: pale tan in sRGB */
          diffuseColor.rgb = mix(diffuseColor.rgb, gcol * (.85 + .3 * diffuseColor.r), vGr * .8); }
        if (vWb > .01) { float r = sin(vMapUv.y * 9. * 6.283 / .62); diffuseColor.rgb *= 1. + vWb * (r * .11 - .02); }   // washboard ripples, only where they form
        { float t = vMapUv.y * .9, fa = fract(sin(floor(t) * 12.9898) * 43758.5453), fb = fract(sin((floor(t) + 1.) * 12.9898) * 43758.5453); diffuseColor.rgb *= .95 + .1 * mix(fa, fb, smoothstep(0., 1., fract(t))); }   // slow color changes along the road, so the pattern never repeats
        { float u = vMapUv.x; float tracks = exp(-pow((u - .35) / .055, 2.)) + exp(-pow((u - .65) / .055, 2.)); vec2 sq = vMapUv * vec2(40., 12.), sf = floor(sq), st = fract(sq); st = st * st * (3. - 2. * st);   // smooth, so the snow never shows square cells (Dec 25, Empire)
          #define SH(o) fract(sin(dot(sf + o, vec2(12.9898, 78.233))) * 43758.5453)
          float n = mix(mix(SH(vec2(0.)), SH(vec2(1., 0.)), st.x), mix(SH(vec2(0., 1.)), SH(vec2(1.)), st.x), st.y);
          float m = clamp((1. - tracks * 1.15) * (.75 + .25 * n), 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .95, .97), snowAmt * m); }`); };
    const road = new THREE.Mesh(geo, roadMat); road.renderOrder = 1; road.receiveShadow = true; scene.add(road); }

  // shortcut two-track
  if (short) { const pos = [], uv = [], idx = []; const hw = 1.8; let acc = 0;
    for (let k = 0; k < short.SX.length; k++) { const k0 = Math.max(0, k - 1), k1 = Math.min(short.SX.length - 1, k + 1); const hd = Math.atan2(short.SX[k1] - short.SX[k0], -(short.SZ[k1] - short.SZ[k0]));
      if (k) acc += Math.hypot(short.SX[k] - short.SX[k - 1], short.SZ[k] - short.SZ[k - 1]);
      for (const sd of [-1, 1]) { const X = short.SX[k] + Math.cos(hd) * hw * sd, Z = short.SZ[k] + Math.sin(hd) * hw * sd; pos.push(X, ground(X, Z) + .06, Z); uv.push(sd < 0 ? .18 : .82, acc / 9); }
      if (k) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M({ map: roadTex, color: '#d8cbb4', roughness: 1, transparent: true, opacity: .8, polygonOffset: true, polygonOffsetFactor: -2 })); m.receiveShadow = true; scene.add(m);
    if (short.name === 'Doobie Lane') short.decor = buildDoobieLane(scene, ground, short); }

  // the Y: road for the other arm, a closed ranch gate at its end, and the signpost in the middle of the fork
  if (spur) { const pos = [], uv = [], idx = []; const hw = ROAD_W / 2; let acc = 0; const n = spur.SX.length;
    for (let k = 0; k < n; k++) { const k0 = Math.max(0, k - 1), k1 = Math.min(n - 1, k + 1); const hd = Math.atan2(spur.SX[k1] - spur.SX[k0], -(spur.SZ[k1] - spur.SZ[k0]));
      if (k) acc += 2; for (const sd of [-1, 1]) { const X = spur.SX[k] + Math.cos(hd) * hw * sd, Z = spur.SZ[k] + Math.sin(hd) * hw * sd; pos.push(X, ground(X, Z) + .05, Z); uv.push(sd < 0 ? 0 : 1, acc / 14); }
      if (k) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M({ map: roadTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })); m.receiveShadow = true; scene.add(m);
    spur.gate = buildForkGate(spur, ground); scene.add(spur.gate);
    const sp = buildForkSign(); const fx = 0, fz = -START_STRAIGHT - 58; sp.position.set(fx, ground(fx, fz), fz); scene.add(sp); }

  prof('before 3');
  // creek water, willows and cottonwoods
  const waters = []; let creekMat0 = null;
  // the moving creek water material (also used by the small stream at the Stockade finish)
  // Batch 22 fix: seen low along the creek, the water mirrored only the pale sky and read as a flat white strip, so the mirror is darker and weaker and the edges fade
  function newWaterMat() {
    const wt = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#4f7d86'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(220,240,245,${.08 + Math.random() * .18})`; g.lineWidth = 1 + Math.random() * 2; const x = Math.random() * w, y = Math.random() * h; for (const oy of [-h, 0, h]) for (const ox of [-w, 0, w]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + 6, y + oy + 8, x + ox, y + oy + 18); g.stroke(); } } });   /* Dec 27 review: each stroke wraps round the picture's edges, so the water shows no seam line every 12 m */
    wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
    // moving creek water (Michael, Dec 21: "improve the effects"): ripples that catch the sun, the sky mirrored at a low angle, foam along the banks
    /* Dec 27 review: the foam is broken up and softer, and the very edge fades into the bank, so a creek has no hard white rim */
    const rn = rippleNormal();
    const mat = new THREE.MeshStandardMaterial({ map: wt, color: '#5f8c93', normalMap: rn, normalScale: new THREE.Vector2(.55, .55), transparent: true, opacity: .86, roughness: .13, metalness: .05, side: THREE.DoubleSide, depthWrite: false });
    mat.userData.u = waterU; mat.onBeforeCompile = sh => { Object.assign(sh.uniforms, waterU);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 skyCol; uniform float wTime;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          { float e = min(vMapUv.x, 1. - vMapUv.x); float f = smoothstep(.12, .0, e) * (.3 + .7 * max(0., sin(vMapUv.y * 9. + wTime * 2.6 + vMapUv.x * 7.) * sin(vMapUv.y * 3.7 - wTime * 1.3))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .78, .76), f * .35); diffuseColor.a = mix(diffuseColor.a, max(diffuseColor.a, f * .6), .6) * smoothstep(.0, .05, e); }`)
        .replace('#include <opaque_fragment>', `{ vec3 vd = normalize(vViewPosition); float fr = pow(1. - clamp(dot(normal, vd), 0., 1.), 3.); outgoingLight = mix(outgoingLight, mix(skyCol, vec3(.2, .32, .36), .5), fr * .32); }
          #include <opaque_fragment>`); };
    return { wt, rn, mat }; }
  for (const c of creeks) { const pos = [], uv = [], idx = []; let n = 0;
    for (let t = -c.len + 10; t <= c.len - 10; t += 4) { const m = Math.sin(t * .025 + c.ph) * 7 * ss(10, 40, Math.abs(t)); const bx = c.cx + c.ux * t + c.nx * m, bz = c.cz + c.uz * t + c.nz * m;
      const e = 1 - ss(c.len - 50, c.len - 14, Math.abs(t)), cap = Math.sqrt(Math.max(0, Math.min(1, (c.len - 10 - Math.abs(t)) / 9))), hw = [-1, 1].map(sd => 4.3 * creekW(c, t, sd) * (.45 + .55 * e) * cap);
      // each edge follows its own bank; the water sits just above the ground as it is drawn at both edges, so the coarse ground never pokes through it
      const y = Math.max(ground(bx, bz) + .62, ...[-1, 1].map((sd, j) => meshY(bx + c.nx * hw[j] * sd, bz + c.nz * hw[j] * sd) + .04));
      [-1, 1].forEach((sd, j) => { pos.push(bx + c.nx * hw[j] * sd, y, bz + c.nz * hw[j] * sd); uv.push(sd < 0 ? 0 : 1, t / 12); });
      if (n) { const a = (n - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n++; }
    { const ys = []; for (let k = 0; k < n; k++) ys.push(pos[k * 6 + 1]);   // the water's level runs smoothly downstream instead of stepping
      const hi = ys.map((_, k) => Math.max(ys[Math.max(0, k - 2)], ys[Math.max(0, k - 1)], ys[k], ys[Math.min(n - 1, k + 1)], ys[Math.min(n - 1, k + 2)]));
      for (let k = 0; k < n; k++) { const v = (hi[Math.max(0, k - 1)] + hi[k] * 2 + hi[Math.min(n - 1, k + 1)]) / 4; pos[k * 6 + 1] = pos[k * 6 + 4] = Math.max(v, ys[k]); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const { wt, rn, mat } = newWaterMat();
    const wm = new THREE.Mesh(geo, mat); wm.renderOrder = 2; scene.add(wm); waters.push(wt); if (!creekMat0) creekMat0 = mat; if (!waters.includes(rn)) waters.push(rn);
    // Batch 19: a dark band of wet mud and stones along both banks, fading out into the dirt, so from a distance the creek reads
    // as water sitting in a bed instead of a thin pale line drawn across the ground
    { const bp = [], bc = [], bi = []; let bn = 0;
      for (let k = 0; k < n; k++) { const ax = pos[k * 6], az = pos[k * 6 + 2], bxx = pos[k * 6 + 3], bzz = pos[k * 6 + 5], mx = (ax + bxx) / 2, mz = (az + bzz) / 2;
        let dx = ax - mx, dz = az - mz; const hl = Math.hypot(dx, dz) || 1; dx /= hl; dz /= hl;
        for (const [sd, w0, w1] of [[1, hl - .3, hl + 4.5], [-1, hl - .3, hl + 4.5]]) { for (const [w, al] of [[w0, .9], [w1, 0]]) { const x = mx + dx * sd * w, z = mz + dz * sd * w; bp.push(x, meshY(x, z) + .05, z); bc.push(.21, .22, .12, al); } }
        if (k) { const a = (k - 1) * 4, b = k * 4; bi.push(a, a + 1, b, a + 1, b + 1, b, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); } }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 4)); bg.setIndex(bi); bg.computeVertexNormals();
      const bank = new THREE.Mesh(bg, M({ vertexColors: true, transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); bank.renderOrder = 1; bank.receiveShadow = true; bank.userData.noCull = 1; scene.add(bank); }
    // and willows and green brush scattered along both banks, kept back from the road, so the creek's line is broken up the way real creeks are
    { const wl = [], ul = []; let qq = Math.abs(Math.floor(c.cx * 13 + c.cz * 7)) % 2147483647 || 3; const R2 = () => (qq = qq * 16807 % 2147483647) / 2147483647;
      for (let k = 1; k < n - 1; k++) for (const j of [0, 1]) { if (R2() < .15) continue; const ex = pos[k * 6 + j * 3], ez = pos[k * 6 + j * 3 + 2], ox = pos[k * 6 + (1 - j) * 3], oz = pos[k * 6 + (1 - j) * 3 + 2];
        let dx = ex - ox, dz = ez - oz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl; const off = .4 + R2() * 2.4, x = ex + dx * off + (R2() - .5) * 3, z = ez + dz * off + (R2() - .5) * 3;
        const nn = nearest(x, z); if (nn && nn.d < ROAD_W * .5 + 4) continue; (R2() < .55 ? wl : ul).push([x, meshY(x, z), z, R2() < .55 ? 1.4 + R2() * 1.6 : .7 + R2() * .7, R2() < .5 ? '#9aa874' : '#aeba86']); }
      scene.add(shrubs('willow', wl, R2), shrubs('under', ul, R2));
      // Batch 24: Michael's approved Meshy creek grass and willow thickets (Dec 21, ledger B06, his stream photo IMG_5355) on the Granite and
      // Red Mountain creeks: bright green grass right to the water on both banks, and willow thickets among the painted ones, leaning over the water
      if ((trail.id === 'granite' || trail.id === 'red') && MD.has('props/creekgrass')) { const gl = [], vl = [];
        for (let k = 1; k < n - 1; k++) for (const j of [0, 1]) { const ex = pos[k * 6 + j * 3], ez = pos[k * 6 + j * 3 + 2], ox = pos[k * 6 + (1 - j) * 3], oz = pos[k * 6 + (1 - j) * 3 + 2];
          let dx = ex - ox, dz = ez - oz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
          for (let m = 0; m < 2; m++) { const off = .05 + R2() * .9, x = ex + dx * off + (R2() - .5) * 1.4, z = ez + dz * off + (R2() - .5) * 1.4, sc = 1 + R2() * .7, ry = R2() * 6.28; const nn = nearest(x, z); if (m || (nn && nn.d < ROAD_W * .5 + 1.2)) continue;
            gl.push([x, meshY(x, z) - .04, z, sc, ry, 0, 0]); }
          if (R2() < .2) { const off = .8 + R2() * 1.6, x = ex + dx * off, z = ez + dz * off; const nn = nearest(x, z); if (!(nn && nn.d < ROAD_W * .5 + 4)) vl.push([x, meshY(x, z) - .1, z, .9 + R2() * .6, R2() * 6.28, -dx * .2, -dz * .2]); } }
        const tint = env.snow ? '#b9c0a8' : (env.season === 'fall' ? '#d8cf8a' : null);
        lodChunks(scene, 'props/creekgrass', gl, 80, tint); lodChunks(scene, 'props/willow', vl, 170, tint); } }
    // where each end of the creek comes up out of the ground: a spring in a thicket of low willows and a few mossy rocks,
    // so the water rises out of brush instead of starting from nothing (Michael, Batch 16)
    { const rockM = M({ color: '#6f6a5c', roughness: 1, flatShading: true }), moss = M({ color: '#56633e', roughness: 1, flatShading: true });
      for (const end of [-1, 1]) { const t0 = end * (c.len - 13), m0 = Math.sin(t0 * .025 + c.ph) * 7, ex = c.cx + c.ux * t0 + c.nx * m0, ez = c.cz + c.uz * t0 + c.nz * m0;
        for (let k = 0; k < 16; k++) { const a = rnd() * Math.PI * 2, r = 2.5 + rnd() * 7, along = end * (Math.cos(a) * r * .6 + 3), x = ex + c.ux * along + c.nx * Math.sin(a) * r, z = ez + c.uz * along + c.nz * Math.sin(a) * r;
          const nn = nearest(x, z); if (nn && nn.d < 9) continue; const l = foliageMesh(rnd() < .7 ? 'willow' : 'leafy'), sc = 1.1 + rnd() * 1.4; l.position.set(x, ground(x, z) + sc * .55, z); l.scale.set(sc * 1.3, sc, sc * 1.3); l.rotation.y = rnd() * 6; scene.add(l); }
        for (let k = 0; k < 7; k++) { const a = rnd() * Math.PI * 2, r = 1 + rnd() * 3.5, x = ex + c.ux * end * (Math.cos(a) * r) + c.nx * Math.sin(a) * r * 1.4, z = ez + c.uz * end * (Math.cos(a) * r) + c.nz * Math.sin(a) * r * 1.4;
          const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(.25 + rnd() * .45, 0), rnd() < .4 ? moss : rockM); rk.scale.y = .6; rk.position.set(x, ground(x, z) + .08, z); rk.rotation.set(rnd() * 3, rnd() * 3, 0); rk.castShadow = true; scene.add(rk); } } }
    // trees along the banks, kept away from the road
    const trunkM = M({ color: '#5b4636', roughness: 1 }), leafA = M({ color: '#6f8a4a', roughness: .9 }), leafB = M({ color: '#8b9a52', roughness: .9 });
    for (let k = 0; k < 22; k++) { const t = (rnd() < .5 ? -1 : 1) * (14 + rnd() * 130); const sd = rnd() < .5 ? -1 : 1; const m = Math.sin(t * .025 + c.ph) * 7 * ss(10, 40, Math.abs(t)); const off = sd * (6 + rnd() * 7);
      const x = c.cx + c.ux * t + c.nx * (m + off), z = c.cz + c.uz * t + c.nz * (m + off); const nn = nearest(x, z); if (nn && nn.d < 9) continue;
      const tree = new THREE.Group(); tree.position.set(x, ground(x, z), z); scene.add(tree); const hgt = 3 + rnd() * 4;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.12, .22, hgt, 7), trunkM); tr.position.y = hgt / 2; tr.rotation.z = (rnd() - .5) * .2; tr.castShadow = true; tree.add(tr);
      for (let b = 0; b < 4; b++) { const r = 1.1 + rnd() * 1.3; const l = foliageMesh(rnd() < .5 ? 'leafy' : 'willow'); l.position.set((rnd() - .5) * 2, hgt + (rnd() - .3) * 1.4, (rnd() - .5) * 2); l.scale.set(r, r * .85, r); l.rotation.y = r * 7; tree.add(l); } } }

  // everything on the road keeps its distance from everything else (Michael, Batch 15: a rock with a can right behind it):
  // about 22 m apart, so each one can be seen and steered around on its own
  const taken = [], roomAt = (x, z, d = 22) => !taken.some(o => Math.hypot(o.x - x, o.z - z) < d);
  // arrowheads: obsidian points on the road that give you a flat
  const arrows = [];
  // Michael, Dec 21: the old painted point was WAY too big. Now three kinds of small knapped points lie on the road, about a
  // hand and a half long, each with a soft glow on the dirt around it so they're easy to see and steer around. When the
  // three Meshy arrowheads he approves arrive (props/arrowhead1-3), they take the place of these hand-made ones.
  // Hitting one still gives a flat the same way as before, from the same distance, so old times stay fair.
  { const SH = [[[0, .62], [.17, .12], [.3, -.22], [.11, -.08], [.1, -.4], [-.1, -.4], [-.11, -.08], [-.3, -.22], [-.17, .12]],   // classic corner-notched
      [[0, .66], [.14, .36], [.19, .02], [.15, -.28], [.05, -.42], [-.05, -.42], [-.15, -.28], [-.19, .02], [-.14, .36]],             // leaf-shaped
      [[0, .7], [.13, .2], [.16, -.18], [.07, -.24], [.12, -.42], [-.12, -.42], [-.07, -.24], [-.16, -.18], [-.13, .2]]];            // side-notched
    const SZ = .7;   // meters from tip to base (the old one was more than 3 m across)
    const geos = SH.map(P => { const sh = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x * SZ / 1.1, y * SZ / 1.1)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: true, bevelThickness: .012, bevelSize: .014, bevelSegments: 1 }); g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; });
    const am = M({ color: '#1a1b22', roughness: .18, metalness: .4, emissive: '#55617e', emissiveIntensity: .25, flatShading: true });
    const darkPoint = M({ color: '#141418', roughness: .3, metalness: .3, flatShading: true });
    const halo = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,246,214,1)'); r.addColorStop(.3, 'rgba(255,222,140,.85)'); r.addColorStop(.62, 'rgba(255,190,90,.3)'); r.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const hg = new THREE.PlaneGeometry(1.9, 1.9); hg.rotateX(-Math.PI / 2);
    const glint = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(30, 10, 4, 44); g.fillRect(10, 30, 44, 4); });
    const n = far ? 0 : Math.max(2, Math.round(L / (520 - 260 * D)));
    for (let k = 0; k < n; k++) { const i = atS(260 + rnd() * (L - 340)); const lat = (rnd() - .5) * (ROAD_W - 2.2); const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat;
      if (creekAt(x, z) || !roomAt(x, z)) continue; taken.push({ x, z });
      // the road ribbon is drawn flat from edge to edge, a little above the ground, and covers anything lower: sit the point on top of it
      const rw = ROAD_W / 2 + 1.2, cx0 = Math.cos(PH[i]), cz0 = Math.sin(PH[i]), yA = ground(PX[i] - cx0 * rw, PZ[i] - cz0 * rw), yB = ground(PX[i] + cx0 * rw, PZ[i] + cz0 * rw);
      const ribY = yA + (yB - yA) * (lat + rw) / (2 * rw) + .06;
      const y = Math.max(ribY, topY(x, z), topY(x + .5, z), topY(x - .5, z), topY(x, z + .5), topY(x, z - .5));
      const kind = k % 3, g = new THREE.Group(); g.position.set(x, y + .03, z); scene.add(g);
      const j = Math.min(PX.length - 1, i + 1), face = Math.atan2(PX[j] - PX[i], PZ[j] - PZ[i]) + (rnd() - .5) * 1.4;
      const AN = ['white', 'red', 'dark'][kind], mdl = MD.has('props/arrowhead-' + AN) ? MD.mesh('props/arrowhead-' + AN, .6) : null;   // Michael's three Meshy arrowheads, as tall as a fuel can
      // standing on its base, point straight up, about the size of a fuel can, flat face toward the oncoming General (Michael, Dec 21)
      const a = mdl || new THREE.Mesh(geos[kind], am); if (!mdl) a.scale.setScalar(4); a.rotation.set(-Math.PI / 2, 0, 0); a.castShadow = true;
      const up = new THREE.Group(); up.rotation.set(0, face - Math.PI, (rnd() - .5) * .12); up.position.y = mdl ? .29 : .02; up.add(a); g.add(up);
      let glowM = null; if (mdl) { const dm = mdl.material = mdl.material.clone(); dm.color.multiplyScalar(.62); dm.emissiveIntensity = 0; } else a.material = darkPoint;   // a hazard: dark and unlit, never glowing like a pickup
      const hm = new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, opacity: .4, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: true });
      const h = new THREE.Mesh(hg, hm); h.visible = false; g.add(h); shadeUnder(scene, x, y - .03, z, .45);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glint, color: '#fff1d6', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.set(0, .62, 0); sp.scale.setScalar(.55); sp.visible = false; g.add(sp);
      arrows.push({ x, z, g, sp, halo: hm, glowM, kind, meshy: !!mdl, hit: false, ph: rnd() * 6 }); }
    // a picture of each kind, for the flat-tire strip (the Meshy arrowheads come with their own pictures)
    if (MD.has('props/arrowhead-white')) arrows.pics = ['white', 'red', 'dark'].map(n => new URL('../models/props/arrowhead-' + n + '-icon.png', import.meta.url).href);
    else arrows.pics = SH.map(P => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); const sc = 70, cx = 48, cy = 50;
      const path = () => { g.beginPath(); P.forEach(([px, py], q) => g[q ? 'lineTo' : 'moveTo'](cx + px * sc, cy - py * sc)); g.closePath(); };
      g.lineJoin = 'round'; path(); g.lineWidth = 6; g.strokeStyle = 'rgba(255,226,170,.85)'; g.stroke();
      path(); const gr = g.createLinearGradient(30, 6, 66, 90); gr.addColorStop(0, '#454a5c'); gr.addColorStop(.5, '#14151b'); gr.addColorStop(1, '#2a2d3a'); g.fillStyle = gr; g.fill();
      g.save(); path(); g.clip(); g.strokeStyle = 'rgba(180,195,220,.4)'; g.lineWidth = 1.4; for (let q = -4; q <= 4; q++) { g.beginPath(); g.moveTo(cx, cy - 40 + Math.abs(q) * 2); g.lineTo(cx + q * 9, cy + 18 - Math.abs(q) * 3); g.stroke(); } g.restore();
      return c.toDataURL(); }); }

  // hidden secrets
  const secrets = []; let fire = null, trout = null, geyser = null;
  for (const id of trail.secrets || []) {
    if (id === 'fishin' && creeks[0]) { const c = creeks[0]; const t = 18; const m = Math.sin(t * .025 + c.ph) * 7 * ss(10, 40, t); const off = 5.2;
      const x = c.cx + c.ux * t + c.nx * (m + off), z = c.cz + c.uz * t + c.nz * (m + off); const fs = buildFishingSpot(scene, ground, x, z, c); trout = fs.trout;
      secrets.push({ id, x, z, r: 7, need: 'stop', label: "Gone Fishin'" }); }
    if (id === 'campfire') { const i = atS(L - 210); const sd = -trail.side; const x = PX[i] + Math.cos(PH[i]) * 24 * sd, z = PZ[i] + Math.sin(PH[i]) * 24 * sd;
      fire = buildCamp(scene, ground, x, z); secrets.push({ id, x, z, r: 9, need: 'stop', dark: true, label: 'Campfire Stories' }); }
    if (id === 'geyser') { const i = atS(L * .36); const sd = -trail.side; const x = PX[i] + Math.cos(PH[i]) * 34 * sd, z = PZ[i] + Math.sin(PH[i]) * 34 * sd;
      geyser = buildFlyGeyser(scene, ground, x, z); secrets.push({ id, x, z, r: 16, need: 'stop', label: 'Fly Geyser' }); }
    if (id === 'jaquith') { const i = atS(L - 200), a = PH[i], sd = 1; const rx = Math.cos(a) * sd, rz = Math.sin(a) * sd;   // George N. Jaquith's 1852 inscription, on the canyon wall at the driver's right
      const wall = buildJaquith(scene, ground, { x: PX[i] + rx * 9.5, z: PZ[i] + rz * 9.5, face: Math.atan2(-rx, -rz), rnd });
      secrets.push({ id, x: PX[i] + rx * 3, z: PZ[i] + rz * 3, r: 9, need: 'stop', label: 'George N. Jaquith', wall }); }
    if (id === 'mustang') { const i = atS(L * .42); const sd = trail.side; const x = PX[i] + Math.cos(PH[i]) * 30 * sd, z = PZ[i] + Math.sin(PH[i]) * 30 * sd;
      const herd = []; for (let h = 0; h < 5; h++) { const hx = x + (rnd() - .5) * 12, hz = z + (rnd() - .5) * 12; const a = makeAnimal(scene, 'wild horses', hx, hz, ground(hx, hz), rnd() * 6, 1, 1e9, rnd); a.role = 'mustang'; a.state = 'graze'; herd.push(a); }
      secrets.push({ id, x, z, r: 16, need: 'slow', herd, label: 'Mustang Run' }); }
  }  // Basque Nevada: the sheep wagon camp off the Stockade trail (bread in the dutch oven when the fire's lit)
  let sheepCamp = null;
  if (trail.id === 'stockade') { const i = atS(L * .5); const sd = -trail.side; const x = PX[i] + Math.cos(PH[i]) * 26 * sd, z = PZ[i] + Math.sin(PH[i]) * 26 * sd;
    sheepCamp = buildSheepCamp(scene, ground, x, z, -PH[i] + Math.PI / 2); secrets.push({ id: 'wagon', x: sheepCamp.x, z: sheepCamp.z, r: 10, need: 'stop', label: 'Sheep Camp' }, { id: 'bread', x: sheepCamp.x, z: sheepCamp.z, r: 10, need: 'stop', dark: true, label: 'Sheepherder Bread' }); }
  // Granite Mountain's quaking aspens: groves along each creek, a few leaning over the road, a stand by the campfire, granite outcrops
  let aspens = null;
  let clearing = null;
  if (trail.id === 'granite') {
    const spots = [], cliffs = [];
    const offRoad = (x, z, edge) => { const n = info(x, z); const k = creekAt(x, z); return n.d > ROAD_W / 2 + (edge ? .9 : 2.5) && !(k && k.dd < 3); };
    for (const c of creeks) { const i = c.i, lx = Math.cos(PH[i]), lz = Math.sin(PH[i]);
      for (const sd of [-1, 1]) { spots.push({ x: PX[i] + lx * sd * (ROAD_W / 2 + 7), z: PZ[i] + lz * sd * (ROAD_W / 2 + 7), r: 7, n: 10 });
        for (const ds of [-9, -3, 4, 10]) { const k = atS(PS[i] + ds); spots.push({ x: PX[k] + Math.cos(PH[k]) * sd * (ROAD_W / 2 + 1.4), z: PZ[k] + Math.sin(PH[k]) * sd * (ROAD_W / 2 + 1.4), r: .8, n: 1, lean: { x: PX[k], z: PZ[k], a: .22 } }); } } }
    /* the stand by the campfire sits back a little, so no trunk grows inside the fire ring or between the chairs (Dec 27); same tree count */
    for (const s of secrets) if (s.id === 'campfire' || s.id === 'fishin') spots.push(s.id === 'campfire' ? { x: s.x + 9, z: s.z - 7.5, r: 6.5, n: 11 } : { x: s.x + 6, z: s.z - 5, r: 8, n: 11 });
    for (let k = 0; k < 8; k++) { const i = atS(L * (.08 + k * .11 + rnd() * .05)); const sd = rnd() < .5 ? -1 : 1, off = 14 + rnd() * 26;
      spots.push({ x: PX[i] + Math.cos(PH[i]) * sd * off, z: PZ[i] + Math.sin(PH[i]) * sd * off, r: 7 + rnd() * 4, n: 9 + Math.floor(rnd() * 5) });
      if (k % 2) cliffs.push({ x: PX[i] + Math.cos(PH[i]) * sd * (off + 30), z: PZ[i] + Math.sin(PH[i]) * sd * (off + 30) }); }
    const nearRoad = (x, z) => nearest(x, z, 3)?.d ?? 99; nearRoad.dir = (x, z) => { const n = nearest(x, z, 3); return Math.atan2(PX[n.i] - x, -(PZ[n.i] - z)); };
    aspens = buildAspens(scene, ground, spots, rnd, offRoad, nearRoad, { muiu: (x, z) => (creekAt(x, z)?.dd ?? 99) > 7 });
    const clearOf = (x, z, r) => { const n = info(x, z), sc = nearShort(x, z), sp = nearSpur(x, z); return n.d > ROAD_W / 2 + r + 3 && !(sc && sc.d < r + 4) && !(sp && sp.d < ROAD_W / 2 + r + 3); };
    buildGraniteCliffs(scene, ground, cliffs, rnd, clearOf);
    aspens.carvings = buildCarvings(scene, aspens.list, nearRoad, rnd, undefined, env.initials || '');
    // Batch 24: Michael's approved old plank shed (Dec 21, ledger B06, his photos IMG_5359-5360): weathered boards, sagging patched roof,
    // open front toward the road, at the edge of an aspen grove partway up the mountain. Its own random stream, so nothing else moves.
    { const sm = MD.mesh('props/shed', 3.2); if (sm) { const sr = (() => { let q = 5359; return () => (q = q * 16807 % 2147483647) / 2147483647; })();
        const groves = spots.filter(p => p.n >= 9 && p.r >= 7 && nearRoad(p.x, p.z) > 13).sort((a, b) => Math.abs(info(a.x, a.z).s - L * .55) - Math.abs(info(b.x, b.z).s - L * .55));
        const treeGap = (x, z) => { let m = 99; for (const t of aspens.list) m = Math.min(m, Math.hypot(t.x - x, t.z - z)); return m; };
        let done = false; for (const p of groves) { const a = nearRoad.dir(p.x, p.z);
          for (const da of [0, .35, -.35, .7, -.7]) { for (const rr of [p.r * .7, p.r + 1.5, p.r * .4]) { const x = p.x + Math.sin(a + da) * rr, z = p.z - Math.cos(a + da) * rr;
            if (treeGap(x, z) < 2.6 || !offRoad(x, z) || nearRoad(x, z) < 9 || (creekAt(x, z)?.dd ?? 9) < 6) continue;
            sm.position.set(x, ground(x, z) - .05, z); sm.rotation.y = -nearRoad.dir(x, z) + SHED_FACE + (sr() - .5) * .3; sm.userData.solid = 'box'; scene.add(sm); done = true; break; } if (done) break; } if (done) break; } } }
    // Michael, Dec 21 (Batch 2): "Granite run should have quite a few aspen groves to drive through. The most on any run. Can be random spots."
    // Groves the road runs straight through, trees close on both sides, kept off the road, the creek and any shortcut. Own random stream,
    // so the rest of the trail stays as it was.
    { const gr = (() => { let q = 2718; return () => (q = q * 16807 % 2147483647) / 2147483647; })(); const gs = [], cs = creeks.map(c => c.s);
      for (let k = 0; k < 10; k++) { const sAt = L * (.12 + k * .083 + (gr() - .5) * .03); if (sAt > L - 110 || cs.some(c => Math.abs(c - sAt) < 45)) continue; const i = atS(sAt); gs.push({ x: PX[i], z: PZ[i], r: 15 + gr() * 5, n: 30 + Math.floor(gr() * 8) }); }
      const okG = (x, z) => clearOf(x, z, .3) && !((creekAt(x, z)?.dd ?? 9) < 3);
      const thru = buildAspens(scene, ground, gs, gr, okG), a0 = aspens;
      aspens = { ...a0, groves: gs.length, list: [...a0.list, ...thru.list], update: t => { a0.update(t); thru.update(t); }, setSeason: se => { a0.setSeason?.(se); thru.setSeason?.(se); } }; }
    if (clr) { const cr = (() => { let q = 1611; return () => (q = q * 16807 % 2147483647) / 2147483647; })();   // its own random stream
      const ring = []; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, dx = clr.fx * Math.cos(a) + clr.rx * Math.sin(a), dz = clr.fz * Math.cos(a) + clr.rz * Math.sin(a);
        if (Math.cos(a) < -.78) continue;   // leave the way in open
        ring.push({ x: clr.x + dx * (clr.r + 6), z: clr.z + dz * (clr.r + 6), r: 6, n: 10 }, { x: clr.x + dx * (clr.r + 15), z: clr.z + dz * (clr.r + 15), r: 7, n: 9 }, { x: clr.x + dx * (clr.r + 1.5), z: clr.z + dz * (clr.r + 1.5), r: 1.5, n: 1 }); }
      const okTree = (x, z) => { if (Math.hypot(x - clr.x, z - clr.z) < clr.r) return false; if ((finCreek(x, z)?.dd ?? 9) < 3.2) return false; const n = info(x, z); return !(n.s < L + 3 && n.d < ROAD_W / 2 + 3); };
      const grove = buildAspens(scene, ground, ring, cr, okTree), a1 = aspens;
      aspens = { ...a1, list: a1.list, update: t => { a1.update(t); grove.update(t); }, setSeason: a1.setSeason || grove.setSeason ? se => { a1.setSeason?.(se); grove.setSeason?.(se); clearing?.setSeason(se); } : undefined };
      clearing = buildGraniteClearing(scene, { ground, surf, clr, finCreek, rnd: cr, waterMat: creekMat0, snow: !!env.snow }); } }
  if (clr && trail.id === 'stockade') {   // the Stockade meadow: no fire ring, a small stream with its own water (the trail has no creek crossings)
    let wmat = creekMat0; if (!wmat) { const nw = newWaterMat(); wmat = nw.mat; waters.push(nw.wt, nw.rn); }
    clearing = buildGraniteClearing(scene, { ground, surf, clr, finCreek, rnd: (() => { let q = 2207; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), waterMat: wmat, snow: !!env.snow, fire: false }); }
  if (trail.id === 'fox') {   // Fox Mountain: quaking aspen groves around the camp spots at the finish (own random stream so the trail layout stays the same)
    const fr = (() => { let q = 777; return () => (q = q * 16807 % 2147483647) / 2147483647; })(); const offRoad = (x, z) => info(x, z).d > ROAD_W / 2 + 3;
    const pl = (sb, sd, off) => { const i = atS(L - sb); const lx = Math.cos(PH[i]), lz = Math.sin(PH[i]); return { x: PX[i] + lx * sd * off, z: PZ[i] + lz * sd * off }; };
    const spots = [[46, 1, 20], [24, 1, 22], [84, -1, 22], [64, -1, 26], [0, -1, 24], [130, 1, 26], [-30, 1, 30]].map(([sb, sd, off]) => ({ ...pl(sb, sd, off), r: 9, n: 12 }));
    aspens = buildAspens(scene, ground, spots, fr, offRoad); }
  // stone boys on every trail's skyline, and sheep bands on the open range
  // a cattle guard and its barbed-wire fence line across the range road (from Michael's photos, Dec 21): green steel rails over a
  // shallow dirt pit, concrete sills where the road meets the grate, heavy side beams, triangle wings tying into the fence.
  // Scenery only: the General drives over it like the road.
  let cgS = null;   /* where the cattle guard sits, so no rock lands in front of its narrow gap */
  if (L > 900 && !far) { const bendAt = sv => { let d = PH[atS(sv + 30)] - PH[atS(sv - 30)]; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d); };   /* Dec 22: only on a straight stretch, so the fence never pokes into a bend of the road */
    const cs = [.42, .36, .5, .3, .58, .46, .39, .54].map(f => L * f).find(sv => bendAt(sv) < .2 && !creeks.some(c => Math.abs(c.s - sv) < 45) && (!secrets.length || !secrets.some(q => Math.hypot(q.x - PX[atS(sv)], q.z - PZ[atS(sv)]) < 30)));
    if (cs !== undefined) { cgS = cs; const i = atS(cs), lx = Math.cos(PH[i]), lz = Math.sin(PH[i]); const g = buildCattleGuard(); g.position.set(PX[i], ground(PX[i], PZ[i]), PZ[i]); g.rotation.y = -PH[i]; scene.add(g);
      if (MD.has('fence')) for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) { const off = sd * (CG_W / 2 + 3.1 + k * 6), fx = PX[i] + lx * off, fz = PZ[i] + lz * off; const f = MD.mesh('fence', 6.1); f.position.set(fx, ground(fx, fz) - .05, fz); f.rotation.y = -PH[i]; f.userData.solid = 'box'; scene.add(f); } } }
  const stoneBoys = far ? [] : buildStoneBoys(scene, ground, { atS, L, PX, PZ, PH, PS }, rnd);
  const shepherd = far ? null : buildShepherd(scene, ground, { atS, L, PX, PZ, PH, PS }, stoneBoys);   // Artzaina (Batch 25)
  const sheep = ['granite', 'red', 'stockade', 'fox', 'vya', 'boulder'].includes(trail.id) ? buildSheepBand(scene, ground, { atS, L, PX, PZ, PH, PS }, trail.id === 'granite' ? .2 : .44, rnd) : null;

  // ---------- the boosts: gold lauburu medallions on the road (Michael, Batch 17) ----------
  // Grab one and the General runs about a quarter over its top speed for four seconds. The same spots every run, so the
  // family can learn them: each sits a little off the easy line on a straight stretch, with clear road after it, because one
  // big hit at that speed throws Barrett out. None on the last run.
  const boosts = [];
  { const N = { empire: 1, granite: 1, red: 1, squaw: 1, stockade: 2, fox: 2, hole: 2, boulder: 2, highrock: 3, vya: 3, cedarville: 3, alturas: 3 }[trail.id] || 0;
    const bend = sv => { let d = PH[atS(sv + 35)] - PH[atS(sv - 35)]; d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d); };
    const lr = (() => { let q = 7001 + (trail.seed || 1) * 31; return () => (q = q * 16807 % 2147483647) / 2147483647; })();   // its own fixed stream: the same spots every run
    for (let k = 0; k < N && !far; k++) { const a = L * (.16 + .74 * k / N), b = L * (.16 + .74 * (k + 1) / N) - 60; let best = null;
      for (let t = 0; t < 60; t++) { const sv = a + lr() * Math.max(10, b - a), i = atS(sv), side = lr() < .5 ? -1 : 1, lat = side * (1.7 + lr() * .4);
        const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat; if (creekAt(x, z) || (cgS !== null && Math.abs(sv - cgS) < 60) || !roomAt(x, z)) continue;
        let clear = true; for (let d = 10; d <= 90 && clear; d += 10) { const j = atS(sv + d); if (!roomAt(PX[j], PZ[j], 9) || creekAt(PX[j], PZ[j])) clear = false; }
        if (!clear) continue; const sc = bend(sv) + bend(sv + 60); if (!best || sc < best.sc) best = { sc, sv, x, z }; }
      if (!best) continue; const g = buildLauburu(1.25), y0 = topY(best.x, best.z) + 1.15; g.position.set(best.x, y0, best.z); glint(g, .2, .8); scene.add(g);
      boosts.push({ x: best.x, z: best.z, s: best.sv, g, y0, ph: k * 1.7, taken: false }); taken.push({ x: best.x, z: best.z });
      for (let d = 15; d <= 90; d += 15) { const j = atS(best.sv + d); taken.push({ x: PX[j], z: PZ[j] }); } } }   // keep the road after it clear of rocks and everything else

  // ---------- Gerlach: water tower, a few buildings, start banner ----------
  const town = buildGerlach(scene, ground, !trail.fork);   // Empire heads south: same Gerlach, driven out the other end

  // ---------- finish line ----------
  const fin = { x: PX[finishI], z: PZ[finishI], head: PH[finishI], s: PS[finishI] };
  // Batch 22: no banner and no checkered strip. Two of the five approved stone boys stand either side of the road and you drive
  // between them; a lantern on a shepherd's hook beside the right one (lit at dusk and night), and a small wooden sign on the left
  // with Ongi etorri and the place name. Holiday lights wind around the stone boys (holidays.js). The ranch keeps its gate.
  let finDecor = null;
  if (!far) { const SBN = finStoneBoys(trail.id), off0 = ROAD_W / 2 + .35;
    const fh = fin.head, ax = Math.cos(fh), az = Math.sin(fh);   // across the road, to the driver's right
    const sbs = [], rr = (() => { let q = 977 + trail.seed * 31; return () => (q = q * 16807 % 2147483647) / 2147483647; })();
    [-1, 1].forEach((sd, k) => { const nm = 'stoneboys2/stoneboy-' + SBN[k], H = SB_H[SBN[k]] * 2; let m = MD.mesh(nm, H), half = 1.1;   // big enough to read from well back (review, Dec 25)
      if (m) { const d = MD.dims(nm, H); half = Math.min(d.x, d.z) / 2 + .1; m.rotation.y = rr() * Math.PI * 2; } else { m = stoneBoy(rr); m.scale.setScalar(1.3); }
      const off = off0 + half, x = fin.x + ax * sd * off, z = fin.z + az * sd * off, gy = Math.min(ground(x, z), ground(x - ax * sd * half, z - az * sd * half));
      const holder = new THREE.Group(); holder.position.set(x, gy - .08, z); holder.add(m); holder.userData.solidBox = [Math.max(.45, half * .8), Math.max(.45, half * .8)]; holder.rotation.y = -fh; scene.add(holder);
      m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material && !o.material.userData?.lift) { o.material = o.material.clone(); o.material.userData.lift = 1; o.material.emissiveMap = o.material.map; o.material.emissive = new THREE.Color('#4a4642'); } } }); sbs.push({ x, z, y: gy, sd, half, h: H }); });
    // the lantern: a shepherd's hook of dark iron, the lantern hanging from it, outboard of the right stone boy
    // it stands just before the right stone boy on the approach side, so it shows from down the road (review, Dec 25)
    const fi0 = Math.max(0, finishI - 2), fi1 = Math.min(PX.length - 1, finishI + 2), fwl = Math.hypot(PX[fi1] - PX[fi0], PZ[fi1] - PZ[fi0]) || 1, fwx = (PX[fi1] - PX[fi0]) / fwl, fwz = (PZ[fi1] - PZ[fi0]) / fwl;
    const R = sbs[1], lo = off0 + R.half * .9 + .3, lx = fin.x + ax * lo - fwx * (R.half + 1.6), lz = fin.z + az * lo - fwz * (R.half + 1.6), ly = ground(lx, lz);
    const lan = new THREE.Group(); lan.position.set(lx, ly, lz); lan.scale.setScalar(1.6); lan.userData.solidBox = [.14, .14]; lan.rotation.y = -fh; scene.add(lan); const iron = M({ color: '#1d1c1b', roughness: .55, metalness: .6 });
    { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, 2.1, 8), iron); pole.position.y = 1.05; lan.add(pole);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(.22, .022, 6, 18, Math.PI), iron); hook.position.set(-.22, 2.1, 0); lan.add(hook); }
    const glassM = new THREE.MeshStandardMaterial({ color: '#f3dfb0', emissive: '#ffb347', emissiveIntensity: 0, transparent: true, opacity: .85, roughness: .2 });
    const cage = new THREE.Group(); cage.position.set(-.44, 1.72, 0); lan.add(cage);
    { const top = new THREE.Mesh(new THREE.ConeGeometry(.15, .14, 4), iron); top.position.y = .24; top.rotation.y = Math.PI / 4; cage.add(top);
      const base = new THREE.Mesh(new THREE.BoxGeometry(.2, .04, .2), iron); base.position.y = -.14; cage.add(base);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(.17, .26, .17), glassM); glass.position.y = .03; cage.add(glass);
      for (const [cx, cz] of [[.09, .09], [-.09, .09], [.09, -.09], [-.09, -.09]]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(.015, .3, .015), iron); bar.position.set(cx, .03, cz); cage.add(bar); }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.04, .01, 5, 10), iron); ring.position.y = .34; cage.add(ring); }
    const flame = new THREE.PointLight(0xffb05a, 0, 22, 1.4); flame.position.set(-.44, 1.75, 0); lan.add(flame);
    // a soft halo round the lantern at dusk and night, so it reads from far down the road
    const haloM = new THREE.SpriteMaterial({ map: canvasTex(64, 64, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), color: '#ffb35a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); const halo = new THREE.Sprite(haloM); halo.scale.setScalar(2.8); halo.position.set(-.44, 1.75, 0); lan.add(halo);
    // the sign: weathered planks on two stakes, outboard of the left stone boy, facing the road
    const Lsb = sbs[0], sx = fin.x - ax * (Lsb.half * 2 + off0 + 1.2), sz = fin.z - az * (Lsb.half * 2 + off0 + 1.2), sy = ground(sx, sz);
    const sign = new THREE.Group(); sign.position.set(sx, sy, sz); sign.scale.setScalar(1.35); sign.rotation.y = -fh; scene.add(sign); const wood = M({ color: '#6b5640', roughness: 1 });
    for (const px of [-.62, .62]) { const st = new THREE.Mesh(new THREE.BoxGeometry(.09, 1.55, .09), wood); st.position.set(px, .77, 0); sign.add(st); }
    const signT = canvasTex(512, 220, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#7a6249'); gr.addColorStop(.5, '#8a7055'); gr.addColorStop(1, '#6f5842'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(30,20,12,.55)'; c.fillRect(0, (k + 1) * h / 3 - 2, w, 3); }
      for (let k = 0; k < 90; k++) { c.strokeStyle = `rgba(40,28,18,${.05 + Math.random() * .12})`; c.lineWidth = 1 + Math.random() * 2; c.beginPath(); const y = Math.random() * h; c.moveTo(0, y); c.bezierCurveTo(w * .3, y + (Math.random() - .5) * 8, w * .7, y + (Math.random() - .5) * 8, w, y + (Math.random() - .5) * 6); c.stroke(); }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f1e6d2'; c.font = 'italic 700 40px Georgia,serif'; c.fillText('Ongi etorri', w / 2, 62);
      let fs = 62; do { c.font = `800 ${fs}px Georgia,serif`; } while (c.measureText(trail.name.toUpperCase()).width > w - 124 && --fs > 24); c.fillText(trail.name.toUpperCase(), w / 2, 150);
      for (const [nx, ny] of [[22, 22], [w - 22, 22], [22, h - 22], [w - 22, h - 22]]) { c.fillStyle = '#2a2420'; c.beginPath(); c.arc(nx, ny, 6, 0, 7); c.fill(); } });
    const faceM = M({ map: signT, roughness: .95 }), edgeM = M({ color: '#5f4b37', roughness: 1 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.45, .62, .06), [edgeM, edgeM, edgeM, edgeM, faceM, faceM]); board.position.y = 1.18; board.castShadow = true; sign.add(board);
    finDecor = { sbs, sign: { x: sx, y: sy, z: sz, rot: -fh }, lantern: lan, setDark(d) { glassM.emissiveIntensity = d ? 2.4 : 0; flame.intensity = d ? 12 : 0; haloM.opacity = d ? .7 : 0; }, flicker(t) { if (flame.intensity) { const f = 1 + Math.sin(t * 23) * .06 + Math.sin(t * 7.1) * .05; flame.intensity = 12 * f; haloM.opacity = .7 * f; glassM.emissiveIntensity = 2.4 * f; } } }; }
  /* Dec 27: Boulder's fence follows the road itself (on the reservoir side, off the road), so it can never cross it when a run is relaid */
  if (lake) { lake.road = { s0: PS[finishI], hw: ROAD_W / 2, inWater: (x, z) => lakeE(x, z) < 1.12, at: (t, d) => { let i = atS(t); if (PS[i] > t && i > 0) i--; const j = Math.min(PX.length - 1, i + 1), f = PS[j] > PS[i] ? Math.max(0, Math.min(1, (t - PS[i]) / (PS[j] - PS[i]))) : 0;
    let da = PH[j] - PH[i]; da -= Math.round(da / 6.2832) * 6.2832; const a = PH[i] + da * f, x0 = PX[i] + (PX[j] - PX[i]) * f, z0 = PZ[i] + (PZ[j] - PZ[i]) * f; return { x: x0 + Math.cos(a) * d, z: z0 + Math.sin(a) * d }; } }; }
  const lakeDecor = lake ? buildLake(scene, ground, lake, rnd) : null;
  // Cedarville's Main Street lines the last stretch of its trail, with The Country Hearth's hidden finish
  let cedar = null;
  const place = (sBack, side, setback) => { const i = atS(L - sBack), j = Math.min(PX.length - 1, i + 1); let tx = PX[j] - PX[i], tz = PZ[j] - PZ[i]; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n;
    const rx = -tz, rz = tx, off = side * (ROAD_W / 2 + setback); return { x: PX[i] + rx * off, z: PZ[i] + rz * off, face: Math.atan2(-rx * side, -rz * side) }; };
  // finish scenes from Michael's photos
  let finScene = null;
  if (trail.id === 'hole') finScene = buildHoleCamp(scene, ground, place);
  if (trail.id === 'vya') finScene = buildVyaRanch(scene, ground, place, (x, z, y, face) => { const a = makeAnimal(scene, 'wild horses', x, z, y, 0, 1, 1e9, rnd); a.g.rotation.y = face + Math.PI / 2;
    a.g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.color.getHSL({}).l > .25) o.material.color.set('#f1ebe0'); } });
    const bb = new THREE.Box3().setFromObject(a.g), top = bb.max.y - a.g.position.y; const bl = new THREE.Mesh(new THREE.BoxGeometry(.95, .14, 1.05), M({ color: '#2f5f9a', roughness: .9 })); bl.position.set(0, top - .32, 0); a.g.add(bl);
    for (const [px, pz] of [[.3, .3], [-.32, -.5]]) { const sp = new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), M({ color: '#6b3e22', roughness: .9 })); sp.scale.set(.6, .8, 1); sp.position.set(px, top - .7, pz); a.g.add(sp); } return a; });
  if (trail.id === 'alturas') finScene = buildAlturas(scene, ground, place);
  if (trail.id === 'empire') finScene = buildEmpire(scene, ground, place, meshY, env);
  if (trail.id === 'stockade') finScene = buildStockade(scene, ground, place, clr);
  if (trail.id === 'fox') finScene = buildFoxMountain(scene, ground, place, (() => { let q = 515; return () => (q = q * 16807 % 2147483647) / 2147483647; })());
  let crawdad = null; if (trail.id === 'red') { const rr = (() => { let q = 4242; return () => (q = q * 16807 % 2147483647) / 2147483647; })(); finScene = buildRedFinish(scene, { ground, topY, L, rnd: rr, waterMat: creekMat0, at: (t, d) => { /* Dec 27 review: eased between road points, so the creek's banks run in smooth curves and not in steps */ let i = atS(t); if (PS[i] > t && i > 0) i--; const j = Math.min(PX.length - 1, i + 1), f = PS[j] > PS[i] ? Math.max(0, Math.min(1, (t - PS[i]) / (PS[j] - PS[i]))) : 0;
    let da = PH[j] - PH[i]; da -= Math.round(da / 6.2832) * 6.2832; const a = PH[i] + da * f, x0 = PX[i] + (PX[j] - PX[i]) * f, z0 = PZ[i] + (PZ[j] - PZ[i]) * f; return { x: x0 + Math.cos(a) * d, z: z0 + Math.sin(a) * d, face: a }; } }); if (creeks[0]) crawdad = buildRedCreek(scene, ground, creeks[0], rr, place, L - creeks[0].s).crawdad; }
  if (trail.id === 'highrock') { const cy = buildRockCanyon(scene, ground, place, 330, 40,   /* the canyon fills the last stretch before the finish, however long the run */ (x, z) => { if (!short || x < short.minX || x > short.maxX || z < short.minZ || z > short.maxZ) return false; for (let k = 0; k < short.SX.length; k += 2) if (Math.hypot(x - short.SX[k], z - short.SZ[k]) < 16) return true; return false; }, (() => { let q = 991; return () => (q = q * 16807 % 2147483647) / 2147483647; })()); const jq = secrets.find(q => q.id === 'jaquith')?.wall; if (jq) for (const ch of [...cy.children]) if ((ch.geometry?.type === 'IcosahedronGeometry' || ch.userData.ledge) && Math.hypot(ch.position.x - jq.x, ch.position.z - jq.z) < 10) cy.remove(ch); }   /* keep the carving in view */
  const campScene = camp && !far ? buildCampFinish(scene, { ground, topY, camp, rnd: (() => { let q = 4711; return () => (q = q * 16807 % 2147483647) / 2147483647; })() }) : null;
  if (trail.id === 'cedarville') {
    cedar = buildCedarville(scene, ground, place); cedar.lotS = info(cedar.lot.x, cedar.lot.z).s; }

  const farScene = FX ? FX.build(scene, { ground, surf, topY, info, nearest, meshY, foliageMesh, sageGeo, sageMat, newWaterMat, boulderGeo, canvasTex, camp, fin, town, rnd, waterU, waters, env, PX, PZ, PH, PS, PY, atS, L, JB, ROAD_W }) : null;
  prof('before 4');
  // ---------- sagebrush & decorative rocks ----------
  const sageAll = [];
  // Batch 19: each run's middle has its own look from the real country: how much yellow rabbitbrush grows among the sage,
  // how green or grey the sage reads, and the colour of the ranges around it
  const MID = Object.assign({ rb: .05, rbc: '#d2b85a', st: [1, 1, 1] }, { empire: { rb: .12, st: [1.04, 1.02, .96] }, granite: { rb: .02, st: [.95, 1.03, .95] }, red: { rb: .06, st: [1.03, .98, .94] },
    squaw: { rb: .05 }, stockade: { rb: .02, st: [.92, 1.04, .92] }, fox: { rb: .04, st: [.97, .99, .97] }, hole: { rb: .14, st: [1.05, 1.02, .95] }, boulder: { rb: .1, st: [1.02, 1, .96] },
    highrock: { rb: .16, st: [1.03, .99, .93] }, vya: { rb: .06, st: [.98, 1.01, .96] }, cedarville: { rb: .03, st: [.93, 1.05, .93] }, alturas: { rb: .07, st: [.98, 1.01, .97] } }[trail.id] || {});
  MID.st = new THREE.Color(...MID.st);
  if (!far) { const geo = sageGeo(), sm = sageMat();
    // first pass draws from the trail's own random sequence exactly as before, so every rock, animal and pickup stays where it was;
    // a second pass with its own seed fills in more sage
    const count = Math.min(9000, Math.round(L * 2.6)), extra = Math.min(7000, Math.round(L * 2.2)); const inst = new THREE.InstancedMesh(geo, sm, count + extra); inst.customDepthMaterial = sm.userData.depth;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0); let k = 0;
    const place = (R2, n) => { let made = 0, tries = 0;
      while (made < n && tries++ < n * 4) { const i = Math.floor(R2() * pts.length); const side = R2() < .5 ? -1 : 1; const d = ROAD_W * .5 + 2.5 + Math.pow(R2(), 1.4) * 180;
        const x = PX[i] + Math.cos(PH[i]) * d * side + (R2() - .5) * 8, z = PZ[i] + Math.sin(PH[i]) * d * side + (R2() - .5) * 8;
        const nn = nearest(x, z); if (nn && nn.d < ROAD_W * .5 + 2) continue; if (townFlat(x, z) > .5 && R2() < .7) continue;
        const a = R2(), b = R2(), e = R2(), r = R2(), cp = R2(), br = R2();   // same six draws as the old bushes
        const sc = .7 + a * .9; s.set(sc * (1 + b * .35), sc * (.8 + ((a * 7.31 + b * 3.7) % 1) * .4), sc * (1 + e * .35)); p.set(x, ground(x, z) - .05, z); if (inClear(x, z) || (finCreek(x, z)?.dd ?? 9) < 4 || inDraw(x, z) || inCamp(x, z) || finScene?.keepOut?.(x, z)) s.set(0, 0, 0); q.setFromAxisAngle(up, r * 6); m.compose(p, q, s); inst.setMatrixAt(k, m);
        c.set(cp < .5 ? '#c9cdb8' : cp < .8 ? '#b8bd9c' : '#d8d2b4').multiplyScalar(.82 + br * .22); if (((br * 9.17 + cp * 3.3) % 1) < MID.rb) c.set(MID.rbc).multiplyScalar(.85 + br * .2); else c.multiply(MID.st); inst.setColorAt(k, c); k++; made++; } };
    place(rnd, count);
    { let sd = (trail.seed * 7919 + 13) % 2147483647 || 1; place(() => (sd = (sd * 16807) % 2147483647) / 2147483647, extra); }
    inst.count = k; inst.castShadow = true; inst.receiveShadow = true; inst.userData.sage = true; scene.add(inst); sageAll.push(inst);
    /* smoothness (Dec 26): this one group spans the whole run, so its shadow was drawn for every bush on every frame. Its shadow now
       comes from hidden copies cut into 64 m squares, drawn only while shadows are made, so only the squares near the General count */
    if (!globalThis.__fullSageShadow) { inst.castShadow = false; const cells = new Map(), mm = new THREE.Matrix4(), twin = new Array(k);
      for (let j = 0; j < k; j++) { inst.getMatrixAt(j, mm); if (mm.elements[5] === 0 && mm.elements[1] === 0 && mm.elements[9] === 0) continue; const key = Math.floor(mm.elements[12] / 64) + ',' + Math.floor(mm.elements[14] / 64); let a = cells.get(key); if (!a) cells.set(key, a = []); a.push(j); }
      for (const list of cells.values()) { const sp = new THREE.InstancedMesh(geo, sm, list.length); sp.customDepthMaterial = sm.userData.depth;
        list.forEach((j, n) => { inst.getMatrixAt(j, mm); sp.setMatrixAt(n, mm); twin[j] = [sp, n]; }); sp.computeBoundingSphere(); scene.add(shadowOnly(sp)); }
      inst.userData.shadowTwin = twin; } }

  // ---------- the near sage (Batch 19): Michael's road photos show sagebrush crowding right up to the ruts. A dense band of
  // smaller bushes runs along both sides of the road, built in short pieces so only the ones near the camera are drawn.
  // Its own random stream, so nothing else on the trail moves. The General flattens any bush it drives over (looks only).
  if (!far) { const geo = sageGeo(), sm = sageMat(), sr = lcg(trail.seed * 31337 + 7), SEGL = 70, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    for (let s0 = 0; s0 < L + 30; s0 += SEGL) { const n = Math.round(SEGL * 2 * 34 / 6.5), inst = new THREE.InstancedMesh(geo, sm, n); inst.customDepthMaterial = sm.userData.depth; let k = 0;
      for (let t = 0; t < n * 1.6 && k < n; t++) { const sv = s0 + sr() * SEGL, i = atS(Math.min(L + 25, sv)), side = sr() < .5 ? -1 : 1, d = ROAD_W * .5 + 1.6 + Math.pow(sr(), 1.35) * 34;
        const x = PX[i] + Math.cos(PH[i]) * d * side + (sr() - .5) * 3, z = PZ[i] + Math.sin(PH[i]) * d * side + (sr() - .5) * 3;
        const nn = nearest(x, z); if (!nn || nn.d < ROAD_W * .5 + 1.4 || townFlat(x, z) > .3 || creekAt(x, z) || inClear(x, z) || (finCreek(x, z)?.dd ?? 9) < 4 || inDraw(x, z) || inCamp(x, z)) continue;
        { const ns = nearSpur(x, z), nc = nearShort(x, z); if ((ns && ns.d < 5) || (nc && nc.d < 3.5)) continue; }   // keep the Y and any shortcut open
        const a = sr(), sc = (.42 + a * .6) * (1 - .25 * ss(30, 0, d)); s3.set(sc * (1 + sr() * .35), sc * (.75 + sr() * .4), sc * (1 + sr() * .35)); p3.set(x, ground(x, z) - .04, z); q.setFromAxisAngle(up, sr() * 6.28); if (finScene?.keepOut?.(x, z)) s3.set(0, 0, 0);   // off the store front, with the same draws so nothing else moves
        m.compose(p3, q, s3); inst.setMatrixAt(k, m); const cp = sr(); c.set(cp < .45 ? '#c3c8b0' : cp < .75 ? '#b2b896' : cp < .9 ? '#a7ad8a' : '#d4cfae').multiplyScalar(.8 + sr() * .25); if (sr() < MID.rb) c.set(MID.rbc).multiplyScalar(.85 + sr() * .2); else c.multiply(MID.st); inst.setColorAt(k, c); k++; }
      if (!k) continue; inst.count = k; inst.castShadow = true; inst.receiveShadow = true; inst.computeBoundingSphere(); inst.userData.cull = true; inst.userData.cullWide = true; inst.userData.cullD = 3000;   /* drawn at every distance: hiding far stretches showed as patches switching on Squaw (Dec 25); only their shadows are skipped (cullStep) */ scene.add(inst); sageAll.push(inst); } }
  // flatten: an index of every bush by where it stands, so the General can press down the ones under its wheels
  const sageIdx = new Map(), sk = (x, z) => Math.floor(x / 6) * 73856093 ^ Math.floor(z / 6) * 19349663;
  for (const inst of sageAll) { const m = new THREE.Matrix4(); for (let k = 0; k < inst.count; k++) { inst.getMatrixAt(k, m); const x = m.elements[12], z = m.elements[14]; const key = sk(x, z); let a = sageIdx.get(key); if (!a) sageIdx.set(key, a = []); a.push([inst, k, x, z]); } }
  const flatM = new THREE.Matrix4(), flatP = new THREE.Vector3(), flatQ = new THREE.Quaternion(), flatS = new THREE.Vector3(), flatE = new THREE.Euler();
  function flattenAt(x, z, r = 1.3) { let n = 0; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const a = sageIdx.get(sk(x + dx * 6, z + dz * 6)); if (!a) continue;
      for (const e of a) { if (e[4] || Math.hypot(e[2] - x, e[3] - z) > r) continue; e[4] = 1; const [inst, k] = e; inst.getMatrixAt(k, flatM); flatM.decompose(flatP, flatQ, flatS);
        flatE.setFromQuaternion(flatQ); flatE.x = (Math.random() - .5) * .9; flatE.z = (Math.random() - .5) * .9; flatQ.setFromEuler(flatE); flatS.y *= .28; flatS.x *= 1.25; flatS.z *= 1.25;
        flatM.compose(flatP, flatQ, flatS); inst.setMatrixAt(k, flatM); inst.instanceMatrix.needsUpdate = true; { const tw = inst.userData.shadowTwin?.[k]; if (tw) { tw[0].setMatrixAt(tw[1], flatM); tw[0].instanceMatrix.needsUpdate = true; } } n++; } }
    return n; }

  // ---------- obstacles: rocks on and beside the road ----------
  const obstacles = [];
  { const rg = boulderGeo(); const rm = M({ color: '#ffffff', roughness: .92 });
    const n = far ? Math.round(L / 650) : Math.round(L / (110 - 55 * D)); let tries = 0; const inst = new THREE.InstancedMesh(rg, rm, n); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    for (let k = 0; k < n; k++) { const sAt = (far ? 420 : 200) + rnd() * (L - (far ? 520 : 260)); const i = Math.min(pts.length - 1, i0 + Math.round(sAt / (total / N)));
      const lat = rnd() < .35 ? (rnd() - .5) * (ROAD_W - 2) : (rnd() < .5 ? -1 : 1) * (ROAD_W / 2 - .3 + rnd() * 3); const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat;
      if (creekAt(x, z) || (cgS !== null && Math.abs(sAt - cgS) < 22) || (!far && !roomAt(x, z))) { if (++tries > 400) { m.makeScale(0, 0, 0); inst.setMatrixAt(k, m); continue; } k--; continue; } const r = .35 + rnd() * .45; s.set(r, r * .75, r * 1.05); p.set(x, topY(x, z) + r * .2, z); q.setFromEuler(new THREE.Euler(rnd(), rnd() * 6, rnd())); m.compose(p, q, s); inst.setMatrixAt(k, m);
      c.set(rnd() < .5 ? '#6b4a38' : '#57504a').multiplyScalar(.8); inst.setColorAt(k, c); if (far) { m.makeScale(0, 0, 0); inst.setMatrixAt(k, m); continue; } obstacles.push({ x, z, r: r * .95, kind: 'rock' }); taken.push({ x, z }); shadeUnder(scene, x, topY(x, z), z, r * 1.2); }   // the last run: no rocks in the road at all (Michael, Dec 22); the draws stay so nothing else moves
    inst.castShadow = true; scene.add(inst); }
  // Stockade is a rocky road in real life (Michael, Dec 22, Batch 4): the most rocks in the road on average of any run, but never a wall
  // of them. Extra rocks sit on the road itself, spread out with room to steer past, plus loose cobbles in the dirt that do nothing.
  // Own random stream, so everything else on the trail stays where it was.
  if (trail.id === 'stockade') { const sr = (() => { let q = 8311; return () => (q = q * 16807 % 2147483647) / 2147483647; })();
    const rg = boulderGeo(), n = 12, inst = new THREE.InstancedMesh(rg, M({ color: '#ffffff', roughness: .92 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    const mine = []; let k = 0;
    for (let t = 0; t < 400 && k < n; t++) { const sAt = 230 + (k + sr()) * (L - 330) / n, i = atS(sAt); const lat = (sr() < .5 ? -1 : 1) * (.6 + sr() * (ROAD_W / 2 - 1.3)); const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat;
      if (creekAt(x, z) || (cgS !== null && Math.abs(sAt - cgS) < 22) || [...obstacles, ...mine].some(o => Math.hypot(o.x - x, o.z - z) < 14) || !roomAt(x, z, 14)) continue; const r = .3 + sr() * .3;
      s.set(r, r * .7, r * 1.05); p.set(x, topY(x, z) + r * .18, z); q.setFromEuler(new THREE.Euler(sr(), sr() * 6, sr())); m.compose(p, q, s); inst.setMatrixAt(k, m); c.set(sr() < .5 ? '#6b4a38' : '#57504a').multiplyScalar(.8); inst.setColorAt(k, c);
      mine.push({ x, z, r: r * .95, kind: 'rock' }); taken.push({ x, z }); shadeUnder(scene, x, topY(x, z), z, r * 1.2); k++; }
    inst.count = k; inst.castShadow = true; scene.add(inst); obstacles.push(...mine);
    // loose cobbles bedded in the road: just looks, nothing to hit
    const cg = new THREE.IcosahedronGeometry(1, 0), cn = 1300, ci = new THREE.InstancedMesh(cg, M({ color: '#ffffff', roughness: 1, flatShading: true }), cn); let j = 0;
    for (let t = 0; t < cn * 2 && j < cn; t++) { const sAt = 60 + sr() * (L - 80), i = atS(sAt), lat = (sr() - .5) * (ROAD_W + 1.5); const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat; if (creekAt(x, z)) continue;
      const r = .1 + sr() * .16; s.set(r * 1.3, r * .55, r); p.set(x, topY(x, z) + r * .12, z); q.setFromEuler(new THREE.Euler(0, sr() * 6, 0)); m.compose(p, q, s); ci.setMatrixAt(j, m); c.set(['#8a7a68', '#9c8e7c', '#6e6258', '#a89880'][j % 4]); ci.setColorAt(j++, c); }
    ci.count = j; ci.receiveShadow = true; scene.add(ci); }

  // ---------- pickups: red fuel and white water cans ----------
  const pickups = [];
  { let sAt = 380, red = true; while (!far && sAt < L - 80) { let i = Math.min(pts.length - 1, i0 + Math.round(sAt / (total / N))); const lat = (rnd() - .5) * (ROAD_W - 2.5);
      let x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat; for (let g = 0; g < 40 && !roomAt(x, z); g++) { sAt += 12; i = Math.min(pts.length - 1, i0 + Math.round(sAt / (total / N))); x = PX[i] + Math.cos(PH[i]) * lat; z = PZ[i] + Math.sin(PH[i]) * lat; }   // never right next to a rock or an arrowhead (Batch 15)
      if (sAt >= L - 60) break; if (!roomAt(x, z)) { sAt += 12; continue; } pickups.push(makeCan(scene, red ? 'fuel' : 'water', x, z, topY(x, z))); taken.push({ x, z });
      red = !red; sAt += 260 + rnd() * 200; } }
  // ---------- Batch 24: Michael's four approved road edge pieces (Dec 21, ledger B11 and J07, his road photos IMG_5380-5384) ----------
  // a low dirt berm end to end along both sides of the wide graded road out of Gerlach, gravel patches on the shoulders, a rock pile now
  // and then just off the road, and dry grass tufts down the middle of the two-track. Looks only (nothing to hit), drawn in short stretches
  // that only show near the General, and laid from their own random stream so nothing else on the trail moves. Nevada runs only.
  if (!far && MD.has('edges/berm')) { const er = (() => { let q = 5380 + (trail.seed || 1) * 31; return () => (q = q * 16807 % 2147483647) / 2147483647; })(); const items = [];
    const clear = (x, z, pad) => { if ((creekAt(x, z)?.dd ?? 99) < 5) return false; const sc = nearShort(x, z); if (sc && sc.d < pad + 3) return false; const sp = nearSpur(x, z); if (sp && sp.d < ROAD_W / 2 + pad) return false; return true; };
    const put = (n, sAt, lat, sc, ry, dist, y) => { const i = atS(sAt), nx = Math.cos(PH[i]), nz = Math.sin(PH[i]), x = PX[i] + nx * lat, z = PZ[i] + nz * lat; if (!clear(x, z, Math.abs(lat) < 1 ? 2 : 1.5)) return;
      items.push({ n, at: sAt, dist, x, z, y: (y || ground)(x, z), s: sc, ry: Math.PI / 2 - PH[i] + ry }); };
    const s0 = START_STRAIGHT + 40, s1 = L - 120;
    for (let sAt = s0; sAt < sG - 20 && sAt < s1; sAt += 3.7) for (const sd of [-1, 1]) put('edges/berm', sAt + er() * .3, sd * (ROAD_W / 2 + 2.1 + er() * .3), .9 + er() * .25, (er() - .5) * .08, 150);
    for (let sAt = s0; sAt < s1; sAt += 28 + er() * 40) put('edges/gravel', sAt, (er() < .5 ? -1 : 1) * (ROAD_W / 2 + .3 + er() * .9), .7 + er() * .6, (er() - .5) * .5, 110, (x, z) => ground(x, z) + .03);
    for (let sAt = s0 + 40; sAt < s1; sAt += 90 + er() * 110) put('edges/rockpile', sAt, (er() < .5 ? -1 : 1) * (ROAD_W / 2 + 3.2 + er() * 3), .7 + er() * .6, er() * 6.28, 170);
    for (let sAt = Math.max(s0, sG + 40); sAt < s1; sAt += 12 + er() * 16) put('edges/drygrass', sAt, (er() - .5) * .5, .6 + er() * .35, er() * 6.28, 70, topY);
    // each kind in stretches of about 80 m, each stretch one draw that shows only within its distance of the camera
    const chunks = new Map(); for (const it of items) { const k = it.n + '|' + Math.floor(it.at / 80); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(it); }
    for (const [k, list] of chunks) { const cx = list.reduce((a, b) => a + b.x, 0) / list.length, cz = list.reduce((a, b) => a + b.z, 0) / list.length, cy = list[0].y;
      const im = instModel(list[0].n, list.map(it => [it.x - cx, it.y - cy, it.z - cz, it.s, it.ry])); if (!im) continue; if (list[0].n !== 'edges/rockpile') im.castShadow = false;
      /* Dec 27 weight check: the berms use a copy with a fifth of the triangles (the same shape within a few cm, the same picture) and stop at 110 m,
         so this update draws no heavier than the last near Gerlach */
      let lvl = im, far = list[0].dist; if (list[0].n === 'edges/berm' && MD.has('edges/berm-lo')) { const lo = instModel('edges/berm-lo', list.map(it => [it.x - cx, it.y - cy, it.z - cz, it.s, it.ry])); if (lo) { lo.material = im.material; lo.castShadow = false; lo.receiveShadow = im.receiveShadow; lvl = lo; far = 110; } }
      const lod = new THREE.LOD(); lod.position.set(cx, cy, cz); lod.addLevel(lvl, 0); lod.addLevel(new THREE.Object3D(), far); lod.userData.edges = list[0].n; scene.add(lod); } }
  // Barrett's treats (Michael, Dec 22, Batch 5): small dog-bone treats lying on the road on every run, each a little refill of his bar
  // (his tennis ball stays the big one). Three on the easy runs, up to five on the long ones, and five on rocky Stockade. Own random
  // stream, so nothing else on the trail moves.
  const treats = []; { const tr = (() => { let q = trail.seed * 7919 + 17; return () => (q = q * 16807 % 2147483647) / 2147483647; })();
    const n = far ? 0 : trail.id === 'stockade' ? 5 : 3 + (D >= .5 ? 1 : 0) + (D >= .8 ? 1 : 0);
    const boneM = M({ color: '#efe3c8', roughness: .7, emissive: '#5a4a30', emissiveIntensity: .35 }), shaft = new THREE.CylinderGeometry(.075, .075, .44, 8), knob = new THREE.SphereGeometry(.1, 10, 8);
    // (Batch 17) when a stretch is crowded, a treat looks anywhere on the run instead of being lost
    for (let k = 0, t = 0, tk = 0; k < n && t < 1200; t++, tk++) { const sAt = tk > 80 ? L * (.08 + tr() * .84) : L * (.1 + (k + .2 + tr() * .6) * .82 / n), i = atS(sAt), lat = (tr() - .5) * (ROAD_W - 2.6); const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat;
      if (creekAt(x, z) || [...obstacles, ...pickups].some(o => Math.hypot(o.x - x, o.z - z) < 7) || !roomAt(x, z)) continue; taken.push({ x, z });
      const g = new THREE.Group(); const b = new THREE.Mesh(shaft, boneM); b.rotation.z = Math.PI / 2; b.castShadow = true; g.add(b);
      for (const sx of [-.22, .22]) for (const sz of [-.07, .07]) { const kb = new THREE.Mesh(knob, boneM); kb.position.set(sx, 0, sz); kb.castShadow = true; g.add(kb); }
      const y0 = topY(x, z) + .38; g.position.set(x, y0, z); g.scale.setScalar(1.35); g.name = 'treat'; glint(g, .3, .45); scene.add(g); treats.push({ x, z, g, y0, ph: tr() * 6, taken: false }); k++; tk = 0; } }
  treats.update = time => { for (const q of treats) if (!q.taken) { q.g.rotation.y = time * 1.2 + q.ph; q.g.position.y = q.y0 + Math.sin(time * 2.4 + q.ph) * .08; twinkle(q.g, time); } };
  // a red can on the hidden shortcut too, so taking it never strands you without fuel (Michael ran dry on one, Dec 21)
  if (short) { const k = Math.floor(short.SX.length * .55), x = short.SX[k], z = short.SZ[k]; pickups.push(makeCan(scene, 'fuel', x, z, topY(x, z))); }
  // Batch 19: a spare can halfway along any long stretch without one of its kind, so a driver who misses one can in three still finishes
  // without crawling, even on the longest runs in the midday heat. Own random stream, placed after everything else, so nothing else on the trail moves.
  if (!far) { let q = 7919 + (trail.seed || 1) * 31; const r3 = () => (q = q * 16807 % 2147483647) / 2147483647; const base = pickups.slice();
    for (const type of ['fuel', 'water']) { const ss = base.filter(p => p.type === type).map(p => info(p.x, p.z).s).filter(v => v > 0).sort((a, b) => a - b); const gs = [...ss, L - 60];
      for (let k = 0; k + 1 < gs.length; k++) { if (gs[k + 1] - gs[k] <= 800) continue; const mid = (gs[k] + gs[k + 1]) / 2, span = (gs[k + 1] - gs[k]) / 2 - 150;
        for (let g = 0; g < 40; g++) { const sAt = mid + (g % 2 ? -1 : 1) * Math.min(span, 6 * (g + 1)), lat = (r3() - .5) * (ROAD_W - 2.5); const i = Math.min(PX.length - 1, atS(sAt)), x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat;
          if (roomAt(x, z)) { pickups.push(makeCan(scene, type, x, z, topY(x, z))); break; } } } } }

  prof('before 5');
  // ---------- wildlife ----------
  const animals = [];
  if (!far) { const kinds = ['cattle', 'pronghorn', 'jackrabbit', 'mule deer', 'wild horses', 'burros', 'coyote', 'cattle', 'jackrabbit', 'pronghorn'];
    let sAt = 260 + rnd() * 120; while (sAt < L - 120) { const kind = kinds[Math.floor(rnd() * kinds.length)]; const i = Math.min(pts.length - 1, i0 + Math.round(sAt / (total / N)));
      const herd = kind === 'cattle' ? 3 : kind === 'wild horses' ? 3 : kind === 'pronghorn' ? 2 : kind === 'burros' ? 2 : 1; const side = rnd() < .5 ? -1 : 1;
      for (let h = 0; h < herd; h++) { const lat = side * (ROAD_W * .5 + 10 + h * 3 + rnd() * 4); const along = (rnd() - .5) * 8 + h * 2.5;
        const x = PX[i] + Math.cos(PH[i]) * lat - Math.sin(PH[i]) * along, z = PZ[i] + Math.sin(PH[i]) * lat + Math.cos(PH[i]) * along;
        animals.push(makeAnimal(scene, kind, x, z, ground(x, z), PH[i], -side, sAt, rnd)); }
      sAt += (300 - 110 * D) + rnd() * (300 - 120 * D); }
    // rattlesnakes coiled on the road
    let sn = 520 + rnd() * 300; while (sn < L - 100 && D > .1) { const i = Math.min(pts.length - 1, i0 + Math.round(sn / (total / N))); const lat = (rnd() - .5) * (ROAD_W - 2);
      const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat; if (roomAt(x, z)) { animals.push(makeSnake(scene, x, z, topY(x, z), sn)); taken.push({ x, z }); } sn += 600 + rnd() * 500; } }

  // geocache: an ammo can tucked beside a boulder, off the road
  let cache = null;
  { const i = atS(L * (.35 + rnd() * .4)); const sd = rnd() < .5 ? -1 : 1; const d = 16 + rnd() * 14; const x = PX[i] + Math.cos(PH[i]) * d * sd, z = PZ[i] + Math.sin(PH[i]) * d * sd;
    const g = new THREE.Group(); g.position.set(x, ground(x, z), z); g.rotation.y = rnd() * 6; scene.add(g);
    const rock = new THREE.Mesh(boulderGeo(), M({ color: '#6b5d52', roughness: .9 })); rock.scale.set(1.3, .9, 1.1); rock.position.set(.9, .35, 0); rock.castShadow = true; g.add(rock);
    const olive = M({ color: '#4f5a33', roughness: .55, metalness: .3 }); const can = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .32, 4, 8), olive); can.rotation.z = Math.PI / 2; can.scale.set(1, 1, 1.5); can.position.set(-.15, .2, 0); can.castShadow = true; g.add(can);
    const lid = new THREE.Mesh(new THREE.TorusGeometry(.09, .015, 6, 12, Math.PI), M({ color: '#2d331d', metalness: .5, roughness: .4 })); lid.position.set(-.15, .4, 0); g.add(lid);
    cache = { x, z, g }; if (far) { g.visible = false; cache.x = cache.z = 1e9; } }
  // where this trail's Loose Hex starts, on the road edge
  const hexSpot = (() => { const i = atS(L * .55); const sd = rnd() < .5 ? -1 : 1; const lat = (ROAD_W / 2 - 1.2) * sd; return { x: PX[i] + Math.cos(PH[i]) * lat, z: PZ[i] + Math.sin(PH[i]) * lat }; })();
  prof('before 6');
  for (const sc of secrets) if (sc.herd) animals.push(...sc.herd);
  /* Thread the Needle (Batch 25): now and then two animals stand in the road, one each side, with a fair gap between them to drive
     through. 1 on a short run, up to 3 on a long one. Placed without touching rnd(), clear of everything else on the road. */
  const pairs = [];
  if (!far) { const want = L < 1600 ? 1 : L < 3200 ? 2 : 3, kinds = ['pronghorn', 'mule deer', 'burros', 'cattle'];
    const ok = sv => { const i = atS(sv), x0 = PX[i], z0 = PZ[i]; return roomAt(x0, z0) && !obstacles.some(q => Math.hypot(q.x - x0, q.z - z0) < 45) && !creekAt(x0, z0) && !boosts.some(b => Math.abs(b.s - sv) < 80) && !animals.some(an => an.sAt > 0 && Math.abs(an.sAt - sv) < 70) && !pairs.some(p => Math.abs(p.s - sv) < L / (want + 1) * .7); };
    for (let k = 0; k < want; k++) { const aim = L * (.15 + .75 * ((k + .2 + .6 * JOE_ODDS(L, 40 + k)) / want)); let sv = -1;
      for (let d = 0; d < L * .4 && sv < 0; d += 6) for (const c of [aim + d, aim - d]) if (sv < 0 && c > 240 && c < L - 140 && ok(c)) sv = c;
      if (sv < 0) continue; const i = atS(sv), x0 = PX[i], z0 = PZ[i];
      const kind = kinds[Math.floor(JOE_ODDS(L, 60 + k) * kinds.length)], two = [];
      for (const sd of [-1, 1]) { const lat = sd * 2.7, x = x0 + Math.cos(PH[i]) * lat, z = z0 + Math.sin(PH[i]) * lat;
        const a = makeAnimal(scene, kind, x, z, ground(x, z), PH[i], -sd, sv, () => .5); a.state = 'pair'; a.role = 'pair'; a.sAt = sv; a.side = sd; two.push(a); animals.push(a);
          { const l2 = sd * ((a.r || .6) + 1.1 + 1.3), x2 = x0 + Math.cos(PH[i]) * l2, z2 = z0 + Math.sin(PH[i]) * l2; a.x = x2; a.z = z2; a.y = ground(x2, z2); a.g.position.set(x2, a.y, z2); }   /* each stands far enough out for its size that the lane between them is 2.6 m clear: cattle had left under a metre */ }
      pairs.push({ s: sv, x: x0, z: z0, a: two[0], b: two[1] }); taken.push({ x: x0, z: z0 }); } }
  /* Grandad Joe's Brand (Batch 25): out in cattle country one small herd grazes off the road, two cows and their calf, all carrying his
     brand on the left hip. Placed without touching rnd(), so the rest of the trail stays the same. */
  if (!far && JOE_TRAILS.includes(trail.id)) { const h1 = JOE_ODDS(L, 1), h2 = JOE_ODDS(L, 2), sd = h2 < .5 ? -1 : 1; const s0 = L * (.3 + .4 * h1);
    for (let k = 0; k < 14; k++) { const i = atS(s0 + k * 37 * (k % 2 ? -1 : 1)), d = ROAD_W * .5 + 20 + 8 * JOE_ODDS(L, 3 + k); const cx = PX[i] + Math.cos(PH[i]) * d * sd, cz = PZ[i] + Math.sin(PH[i]) * d * sd;
      const spots = [[0, 0], [3.2, 1.4], [1.4, 2.6]].map(([u, v]) => [cx + Math.cos(PH[i]) * u * sd - Math.sin(PH[i]) * v, cz + Math.sin(PH[i]) * u * sd + Math.cos(PH[i]) * v]);
      if (!spots.every(([x, z]) => roomAt(x, z))) continue;
      spots.forEach(([x, z], n) => { const a = makeAnimal(scene, 'cattle', x, z, ground(x, z), PH[i], -sd, -1e6, () => .5); if (!a.rig) return; a.state = 'graze'; a.role = 'joe'; a.g.rotation.y = PH[i] + (JOE_ODDS(L, 20 + n) - .5) * 2.4;
        joeMark(a, n === 2); animals.push(a); taken.push({ x, z }); }); break; } }
  // ---------- solid buildings (Michael, Dec 21: "I shouldn't be able to drive through buildings.") ----------
  // Every building, landmark, parked rig, wagon and fence gets a box on the ground that the General can't pass through.
  // Boxes come from the walls that reach the ground, so overhanging signs, roofs and trees don't block anything.
  // ---------- nothing stands on a shortcut's track (Michael, Dec 21: "another obstacle in a shortcut and I drove right through it") ----------
  // Trees, rocks and scenery that landed on a shortcut are taken out. Cans, arrowheads, animals and the sheep are left alone.
  const clearedOnShort = { list: [] }; clearedOnShort.n = (() => { if (!short) return 0; const keep = new Set(); const mark = o => { if (o) keep.add(o); };
    for (const p of pickups) mark(p.g); for (const a of arrows) mark(a.g); for (const a of animals) mark(a.g); if (sheep) { mark(sheep.g); mark(sheep.group); for (const sh of sheep.list || []) mark(sh.g); }
    const kept = o => { for (let q = o; q; q = q.parent) if (keep.has(q) || q.userData?.keep || q.userData?.animal) return true; return false; };
    const bb = new THREE.Box3(), gone = new Set(); scene.updateMatrixWorld(true);
    scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || kept(o)) return; bb.setFromObject(o); if (!isFinite(bb.min.x) || bb.max.y - bb.min.y < .5 || Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) > 20) return;   // props only: never ground, sky or road pieces
      const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, hr = Math.min(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2;
      const n = nearShort(cx, cz); if (!n || n.d > 2.4 + hr * .7) return; if (bb.min.y > ground(cx, cz) + 2.2) return;   // overhead things (a sign arm) can stay
      let u = o; while (u.parent && u.parent !== scene && !u.parent.userData?.town) { bb.setFromObject(u.parent); if (Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) > 14) break; u = u.parent; } gone.add(u); });
    clearedOnShort.list = []; for (const u of gone) { bb.setFromObject(u); clearedOnShort.list.push(`${u.userData?.model || u.name || u.type}:${u.children.length}:${(bb.max.x - bb.min.x).toFixed(1)}x${(bb.max.y - bb.min.y).toFixed(1)}x${(bb.max.z - bb.min.z).toFixed(1)}`); u.parent?.remove(u); } return gone.size; })();
  const solids = buildSolids(scene);
  mergeTown(town.g, new Set(town.winMats));   // after the solids, which read the separate walls
  const trunks = trail.id === 'granite' && aspens ? aspens.list.filter(t => !t.fallen).map(t => ({ x: t.x, z: t.z, r: .3 })) : [];   // aspen trunks are solid (Batch 2)
  // ---------- the ground under the tires (Batch 19, Michael: "different drive for different ground") ----------
  // packed ruts grip a little better, the loose gravel crown and edges a little less; soft sand patches and wet mud are
  // looser and a touch slower. Small changes only: steering, camera and top speed on the ruts stay as they were.
  const sandy = ['hole', 'empire', 'boulder', 'vya', 'fox', 'highrock'].includes(trail.id);
  function surfaceAt(x, z, inf) { if (far) return { k: 'dirt', grip: 1, drag: 1 };
    if (inf.onShort || inf.onSpur) return { k: 'two', grip: .97, drag: 1 };
    if (inf.d <= ROAD_W / 2 + .6) { const i = inf.i, lat = Math.abs((x - PX[i]) * Math.cos(PH[i]) + (z - PZ[i]) * Math.sin(PH[i])), rut = Math.abs(lat - ROAD_W * .15) < .7;
      if (env.wet && creekAt(x, z)?.dd < 9) return { k: 'mud', grip: .88, drag: .95 };
      if (gradedA(PS[i]) > .5) return { k: 'graded', grip: 1.04, drag: 1 };
      return rut ? { k: 'ruts', grip: 1.07, drag: 1 } : { k: 'gravel', grip: .97, drag: 1 }; }
    if (env.wet && (creekAt(x, z)?.dd ?? 99) < 12) return { k: 'mud', grip: .86, drag: .95 };
    if (sandy && fbm(x * .018 + 31, z * .018 - 7, 2) > .6) return { k: 'sand', grip: .9, drag: .97 };
    return { k: 'dirt', grip: .97, drag: 1 }; }
  return { topY, pairs, shepherd, finDecor, surfaceAt, flattenAt, grain, boosts, creeks: creeks.map(c => ({ cx: c.cx, cz: c.cz, ux: c.ux, uz: c.uz, nx: c.nx, nz: c.nz })), clrCreek: clr ? { cx: clr.ck.cx, cz: clr.ck.cz, ux: clr.ck.ux, uz: clr.ck.uz, nx: clr.ck.nx, nz: clr.ck.nz } : null, wbFrac: wbAll().frac || 0, farScene, campStop: camp ? { kind: camp.kind, stopS: camp.stopS, sx: camp.sx, sz: camp.sz, fx: camp.fx, fz: camp.fz, rx: camp.rx, rz: camp.rz, fire: campScene?.fire, shack: campScene?.shack } : null, trunks, redDraw: rdr ? { stopS: rdr.stopS, sx: rdr.sx, sz: rdr.sz, fx: rdr.fx, fz: rdr.fz, rx: rdr.rx, rz: rdr.rz, wall: finScene?.wall } : null, clearing: clr ? { stopS: clr.stopS, x: clr.x, z: clr.z, sx: clr.sx, sz: clr.sz, fx: clr.fx, fz: clr.fz, rx: clr.rx, rz: clr.rz, fire: clearing?.fire, creek: clr.ck } : null, clearedOnShort: clearedOnShort.n, clearedList: clearedOnShort.list, solids, crawdad, stoneBoys, sheep, sheepCamp, finScene, spur, lake, lakeDecor, geyser, aspens, cedar, cache, hexSpot, washAt: i => WB[Math.max(0, Math.min(WB.length - 1, i))] || 0, ground, meshY, surf, info, curve, PX, PZ, PH, PS, i0, finish: fin, length: L, obstacles, pickups, treats, animals, town, creeks, short, arrows, secrets, fire, trout, waters, roadU, waterU };
}

// ---------- Gerlach ----------
function buildGerlach(scene, ground, south = false) {
  const g = new THREE.Group(); g.userData.town = 1; scene.add(g);
  // no checkered start banner: the Welcome to Gerlach sign says where you are (Michael, Dec 21: it was redundant and blocked the sign)
  // the water tower park, where every run starts
  const tower = buildWaterTower(); tower.position.set(15, ground(15, -14), -14); tower.rotation.y = .3; g.add(tower);
  // a few low buildings along the road
  const winMats = [];
  [[-24, 34, 14, 10, 4, '#b8a88d', '#6f7378'], [31, -44, 16, 12, 5.5, '#8d9496', '#9aa0a3'], [-30, -52, 9, 9, 3.2, '#a5694a', '#5c5f63'], [24, 64, 10, 8, 3.5, '#d9d0bf', '#7a5a43'], [34, 8, 9, 12, 3.4, '#b9b2a6', '#6b6f74']].forEach(([x, z, w, d, h, wc, rc]) => {
    const b = new THREE.Group(); b.position.set(x, ground(x, z), z); g.add(b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M({ color: wc, roughness: .9 })); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; b.add(m);
    const shape = new THREE.Shape([new THREE.Vector2(-w / 2 - .4, 0), new THREE.Vector2(w / 2 + .4, 0), new THREE.Vector2(0, h * .38)]);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: d + .8, bevelEnabled: false }), M({ color: rc, roughness: .6, metalness: .4 })); roof.position.set(0, h, -d / 2 - .4); roof.castShadow = true; b.add(roof);
    const face = x < 0 ? 1 : -1; const wm = M({ color: '#2a2b2c', emissive: '#ffb766', emissiveIntensity: 0, roughness: .3 }); winMats.push(wm);
    for (const k of [-1, 1]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1), wm); win.position.set(face * (w / 2 + .02), h * .5, k * d / 4); win.rotation.y = face * Math.PI / 2; b.add(win); } });
  // Main Street from Michael's photos: Miners Club and J. J. Thrasher Co. on the left, Black Rock and Joe's behind the start, the state marker
  const mainWins = [];
  for (const [fn, x, z, ry] of [[buildMinersClub, -13, -4, Math.PI / 2], [buildThrasher, -13, 16, Math.PI / 2], [buildBlackRock, 13.5, 14, -Math.PI / 2], [buildJoes, 14.5, 31, -Math.PI / 2]]) {
    const o = fn(); o.group.position.set(x, ground(x, z) - .1, z); o.group.rotation.y = ry; g.add(o.group); mainWins.push(...o.wins); }
  { const mk = buildMarker(); mk.position.set(-6.2, ground(-6.2, -11), -11); mk.rotation.y = Math.PI / 2 - .5; g.add(mk); }
  // the Welcome to Gerlach sign, facing drivers at the start line
  { const ws = buildWelcomeSign(); ws.position.set(5.4, ground(5.4, -16) - .1, -16); ws.rotation.y = -.3; g.add(ws); }
  // the family's F-350 and enclosed trailer parked on the road behind the start (Meshy, Dec 21; no logos or plates).
  // Not part of Main Street, so it stays behind the start when Empire runs turn the town around.
  let rig = null; { const tr = MD.scene('vehicles/trailer'), tk = MD.mesh('vehicles/truck');
    if (tr && tk) { const RZ = 14.2, s = 6.4 / 1.905, gy = ground(0, RZ); const T = new THREE.Group(); T.position.set(0, gy + .4457 * s, RZ); T.rotation.y = Math.PI / 2; T.scale.setScalar(s); T.add(tr); T.userData.solid = 'all'; scene.add(T);
      let door = null; tr.traverse(o => { if (o.name === 'RampDoor' && !o.isMesh) door = o; }); if (!door) tr.traverse(o => { if (o.name === 'RampDoor') door = o; });
      const TZ = RZ + 3.2 + 3.37; tk.position.set(0, ground(0, TZ), TZ); tk.rotation.y = Math.PI; tk.userData.solid = 'all'; scene.add(tk);
      rig = { trailer: T, door, truck: tk, hingeZ: RZ - .9525 * s, floorY: gy + (.4457 - .2953) * s, rampLen: .665 * s, open: 0,
        setOpen(a) { this.open = a; if (this.door) this.door.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -1.7966 * a); } };
      rig.rampEndZ = rig.hingeZ - Math.sqrt(Math.max(0, rig.rampLen ** 2 - (rig.floorY - gy) ** 2)); rig.groundY = gy; } }
  // Jalisco's on Main Street: dark until you honk out front
  const jal = buildJaliscos(ground); g.add(jal.group);
  winMats.push(...mainWins);
  // Empire runs leave town southbound: turn the whole town half way around the start so Main Street is driven the
  // other way (the start banner stays ahead). The town sits on flat ground, so everything keeps its height.
  if (south) { for (const c of g.children) { if (Math.abs(c.position.x) < 6 && Math.abs(c.position.z) < 3) continue;
      const y0 = ground(c.position.x, c.position.z); c.position.x *= -1; c.position.z *= -1; c.position.y += ground(c.position.x, c.position.z) - y0; c.rotation.y += Math.PI; }
    jal.x = -jal.x; jal.z = -jal.z; }
  jal.group.userData.keep = 1;
  return { g, winMats, jal, south, rig };
}

// Jalisco's on Gerlach Main Street: today's one-story false-front shape, dressed in its old neon front.
// Dark until you honk out front; then every tube lights (with a little flicker, no burnt-out letters).
function buildJaliscos(ground) {
  // placed north of the start banner, so nothing stands in front of it
  const x = -14, z = -26, D = 13, W = 10, H = 3.6; const g = new THREE.Group(); g.position.set(x, ground(x, z), z); g.rotation.y = -.45;
  const red = M({ color: '#9c2a22', roughness: .85 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(D, H, W), red); body.position.set(-D / 2, H / 2, 0); body.castShadow = body.receiveShadow = true; g.add(body);
  const roofShape = new THREE.Shape([new THREE.Vector2(-W / 2 - .3, 0), new THREE.Vector2(W / 2 + .3, 0), new THREE.Vector2(0, 1.6)]);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: D - .6, bevelEnabled: false }), M({ color: '#5e5650', roughness: .9 }));
  roof.rotation.y = Math.PI / 2; roof.position.set(-D + .1, H, 0); roof.castShadow = true; g.add(roof);
  // the false front: one flat plane with the whole old storefront painted and the neon on top
  const FW = 14, FH = 8.2, S = 128;   // texture pixels per meter
  const draw = (lit) => canvasTex(FW * S / 2, FH * S / 2, (c, w, h) => { const k = w / FW;  // px per meter
    const X = m => (m + FW / 2) * k, Y = m => h - m * k;
    if (lit) { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); }   // opaque black, so faint glow edges don't turn into full-color fills
    const tube = (pts, col, wid = .09, close = false) => { c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); pts.forEach(([px, py], i) => i ? c.lineTo(X(px), Y(py)) : c.moveTo(X(px), Y(py))); if (close) c.closePath();
      if (lit) { c.shadowColor = col; c.shadowBlur = 16; c.strokeStyle = col; c.lineWidth = wid * k * 2.8; c.globalAlpha = .75; c.stroke(); c.globalAlpha = 1; c.shadowBlur = 10; c.strokeStyle = '#fff6e0'; c.lineWidth = wid * k * 1.0; c.stroke(); c.shadowBlur = 0; }
      else { c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = wid * k * .6; c.stroke(); } };
    const text = (str, px, py, size, col, font = '700', fam = 'Arial,sans-serif') => { c.font = `${font} ${size * k}px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (lit) { c.shadowColor = col; c.shadowBlur = 24; c.fillStyle = col; c.fillText(str, X(px), Y(py)); c.shadowBlur = 6; c.fillStyle = '#fff8e8'; c.globalAlpha = .7; c.fillText(str, X(px), Y(py)); c.globalAlpha = 1; c.shadowBlur = 0; }
      else { c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 2; c.strokeText(str, X(px), Y(py)); } };
    const star = (px, py, r, col) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p.push([px + Math.cos(a) * rr, py - Math.sin(a) * rr]); } tube(p, col, .06, true); };
    if (!lit) { // the painted wall itself (only on the color map)
      c.fillStyle = '#a52c22'; c.fillRect(X(-W / 2), Y(5.4), W * k, 5.4 * k);
      const gr = c.createLinearGradient(0, Y(5.4), 0, Y(0)); gr.addColorStop(0, 'rgba(0,0,0,.05)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = gr; c.fillRect(X(-W / 2), Y(5.4), W * k, 5.4 * k);
      for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; c.fillRect(X(-W / 2 + Math.random() * W), Y(Math.random() * 5.4), 2 + Math.random() * 30, 2 + Math.random() * 30); }
      // pennant sign boards and the GAMING box (painted red boards)
      c.fillStyle = '#8e231d'; for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(X(sd * 6.6), Y(6.6)); c.lineTo(X(sd * 1.6), Y(6.6)); c.lineTo(X(sd * 6.2), Y(4.2)); c.closePath(); c.fill(); }
      c.fillRect(X(-2.1), Y(7.9), 4.2 * k, 1.1 * k);
      c.fillStyle = '#2a1a16'; c.fillRect(X(-.55), Y(2.25), 1.1 * k, 2.25 * k);                         // door
      c.fillStyle = '#1a1210'; c.fillRect(X(-4.3), Y(2.4), 3.1 * k, 1.5 * k); c.fillRect(X(1.2), Y(2.4), 3.1 * k, 1.5 * k);   // windows
    } else { // warm light in the windows and door glass
      c.fillStyle = 'rgba(255,170,120,.5)'; c.fillRect(X(-4.3), Y(2.4), 3.1 * k, 1.5 * k); c.fillRect(X(1.2), Y(2.4), 3.1 * k, 1.5 * k);
      // the right window has no bulb, only the warm light (Michael, Dec 21)
      // (Michael, Dec 25: the night front stays exactly as it was live before Batch 22: the window light is the live one again)
      c.fillStyle = 'rgba(255,240,220,.9)'; for (const [cx, cy] of [[-3.4, 1.7]]) { c.beginPath(); c.arc(X(cx), Y(cy), .28 * k, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(255,170,120,.5)'; c.fillRect(X(-.4), Y(2.1), .8 * k, 1.9 * k); }
    // neon: the big gable outline, double tube, red with a yellow inner line
    tube([[-W / 2 + .1, 2.65], [0, 5.25], [W / 2 - .1, 2.65], [-W / 2 + .1, 2.65]], '#ff2a1a', .1, true);
    tube([[-W / 2 + .7, 2.9], [0, 4.85], [W / 2 - .7, 2.9], [-W / 2 + .7, 2.9]], '#ffd23a', .07, true);
    text('JALISCO', 0, 3.95, .62, '#ffd23a', '700', '"Arial Narrow",Arial,sans-serif');
    text('Club', -.4, 3.25, .62, '#9cff7a', 'italic 700', 'Georgia,serif');
    tube([[.55, 3.6], [1.15, 3.6], [.85, 3.25], [.55, 3.6]], '#ffffff', .05, true); tube([[.85, 3.25], [.85, 2.98], [.65, 2.98], [1.05, 2.98]], '#ffffff', .05);   // goblet
    // CAFE and BAR pennants with stars, and the GAMING box
    for (const sd of [-1, 1]) { tube([[sd * 6.6, 6.6], [sd * 1.6, 6.6], [sd * 6.2, 4.2], [sd * 6.6, 6.6]], '#c8ff9a', .06, true); }
    text('CAFE', -5.2, 6.05, .5, '#ff5a3a', '700'); star(-3.9, 6.0, .32, '#e8ffd0');
    text('BAR', 5.0, 5.85, .5, '#ff5a3a', '700'); star(3.75, 6.05, .32, '#e8ffd0');
    tube([[-2.1, 6.8], [2.1, 6.8], [2.1, 7.9], [-2.1, 7.9]], '#ffd23a', .07, true); text('GAMING', 0, 7.35, .55, '#ffb14a', '700');
    star(.15, 5.75, .25, '#ffffff');
  });
  const mapT = draw(false), glowT = draw(true);
  const faceM = new THREE.MeshStandardMaterial({ map: mapT, emissive: '#ffffff', emissiveMap: glowT, emissiveIntensity: .04, transparent: true, alphaTest: .02, roughness: .8, side: THREE.DoubleSide });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH), faceM); face.position.set(.03, FH / 2, 0); face.rotation.y = Math.PI / 2; g.add(face);
  // a glow layer in front of the tubes so the neon reads bright, even from the bird's-eye camera
  const haloM = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(FW * 1.04, FH * 1.04), haloM); halo.position.set(.12, FH / 2, 0); halo.rotation.y = Math.PI / 2; g.add(halo);
  // the old false-front parapet behind the sign boards
  const par = new THREE.Mesh(new THREE.BoxGeometry(.3, 1.8, W), red); par.position.set(-.16, H + .9, 0); par.castShadow = true; g.add(par);
  // the Meshy building (Dec 21) behind the painted false front and its neon
  { const mj = MD.mesh('jaliscos', D + .4); if (mj) { body.visible = roof.visible = par.visible = false; const sz = MD.dims('jaliscos', D + .4); mj.rotation.y = Math.PI / 2; mj.scale.x *= Math.min(1.25, (W + .6) / sz.x); mj.position.set(-sz.z / 2 - .25, -.05, 0); mj.userData.oldJal = true; g.add(mj); } }
  const liveVis = new Map(g.children.map(o => [o, o.visible]));   // the live night front, exactly as it stood before Batch 22 (Michael, Dec 25)
  // Batch 22: by day it's the approved building as it stands today, plain, with no red wall and no signs. The old neon front
  // only stands in front of it at night. A daytime honk turns the lights on inside and lights a small OPEN sign in the left window.
  const day = new THREE.Group(); g.add(day); let night = false, bld = null;
  { const sc = MD.scene('jaliscos3'); if (sc) { const bb = new THREE.Box3().setFromObject(sc), sz = bb.getSize(new THREE.Vector3()), k = 14 / Math.max(sz.x, sz.z);
      bld = new THREE.Group(); sc.scale.setScalar(k);
      // the approved light tan front and pale yellow sides (clean-corner.png): no metal sheen, softer grain, and lifted in shade so
      // the colors read the same in game light as in the approved picture
      sc.traverse(o => { if (!o.isMesh) return; const m = o.material = o.material.clone(), side = /side/i.test(m.name || '');
        m.metalness = 0; m.metalnessMap = null; m.roughness = 1; if (m.normalScale) m.normalScale.setScalar(.35); m.emissiveMap = m.map; m.emissive = new THREE.Color(side ? '#6e6440' : '#7e6446'); m.emissiveIntensity = 1;
        if (side) m.color = new THREE.Color('#fff6d0'); m.needsUpdate = true; }); sc.position.set(-(bb.min.x + bb.max.x) / 2 * k, -bb.min.y * k, -(bb.min.z + bb.max.z) / 2 * k); bld.add(sc);
      bld.rotation.y = Math.PI / 2; bld.position.set(-sz.z * k / 2 - .12, -.05, 0); g.add(bld); g.children.forEach(o => { if (o.userData?.oldJal) o.visible = false; }); body.visible = roof.visible = par.visible = false; g.children.forEach(o => { if (o.isMesh && o.geometry?.type !== 'PlaneGeometry' && o !== body && o !== roof && o !== par && o.parent === g && o !== bld) o.visible = false; });
      const fw = sz.x * k; g.userData.frontW = fw; bld.userData.frontHalfW = sz.z * k / 2;   /* half the width of its front, across the street face */
      const warm = new THREE.MeshBasicMaterial({ color: '#ffb46a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      for (const cx of [-fw * .251, fw * .252]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(fw * .29, fw * .14), warm); p.rotation.y = Math.PI / 2; p.position.set(-1.0, fw * .2, cx); day.add(p); }
      day.userData = { warm }; } }
  const dayVis = new Map(g.children.map(o => [o, o.visible]));
  // Michael, Dec 25: at night Jalisco's is exactly the live lit-up look (the old front with its own building behind the sign, so no sky
  // shows through it); only by day is it the approved tan building
  // Michael, Dec 25: "I didn't want that look changed, just the look of the building itself." At night the approved tan building stays,
  // wearing the live lit front: the same painted front and neon, sized to the tan building's front and standing flush on it, with only the
  // old false front pressed into a thin panel behind the sign boards (where live showed red, not sky). The old building itself never draws.
  // Michael, Dec 25: "Does the lit Jalisco match identically to the reference pic I supplied? It needs to match. Use the building I approved
  // and redraw the whole neon lit up front if you need to." The whole lit front is redrawn from his night photo (source-jaliscos-night.jpg):
  // every tube, board and letter is placed where it stands in the photo (measured on a 1100 x 760 crop of it, with the photo's slight tilt
  // taken out), sized to the approved tan building's front, and stands flush on it. No old building behind it, so no sky can show through.
  // The right window has a warm glow and no ball of light (Michael, Dec 21).
  let photo = null, pfM = null, phM = null; const frontMats = [];
  if (bld) { const Wf = g.userData.frontW * .934, PX = Wf / 980, CW = 1100, CH = 760;   // 980 photo px = the building's brick front (its full width less the small eaves at each side)
    const front = (mode) => canvasTex(CW, CH, (c) => { const lit = mode === true, dayF = mode === 'day';   /* by day only the signs: the tan building's own windows and door show */
      if (lit) { c.fillStyle = '#000'; c.fillRect(0, 0, CW, CH); const wg = c.createLinearGradient(0, 446, 0, 720); wg.addColorStop(0, 'rgba(150,40,20,.18)'); wg.addColorStop(1, 'rgba(110,24,10,.12)'); c.fillStyle = wg; c.fillRect(25, 446, 980, 274); }   // the neon's soft red wash down the wall
      c.lineJoin = 'round'; c.lineCap = 'round';
      // the photo's tubes: thin, warm yellow, a pale core and a soft red-orange halo; k sets how bright (JALISCO brightest, the side triangles a little dimmer)
      const glow = (draw, w, k = 1, halo = '#ff6a2a', core = '#ffd982', pale = '#fff0cc') => {
        if (dayF) { const green = halo === '#2cff5e'; c.save(); c.translate(2, 3); draw(); c.strokeStyle = 'rgba(40,24,16,.28)'; c.lineWidth = w * 1.25; c.stroke(); c.restore();   /* by day: the pale glass tube, a little see-through, its small shadow on the board */
          draw(); c.strokeStyle = green ? 'rgba(218,226,210,.8)' : 'rgba(228,214,194,.8)'; c.lineWidth = w * 1.05; c.stroke(); c.strokeStyle = 'rgba(255,252,244,.7)'; c.lineWidth = w * .32; c.stroke(); return; }
        if (!lit) { draw(); c.strokeStyle = 'rgba(150,120,104,.95)'; c.lineWidth = w * 1.3; c.stroke(); c.strokeStyle = 'rgba(236,226,204,.55)'; c.lineWidth = w * .5; c.stroke(); return; }   /* the glass tube itself, so its whole glow shows when lit */
        draw(); c.globalAlpha = Math.min(1, .5 * k); c.shadowColor = halo; c.shadowBlur = 14; c.strokeStyle = halo; c.lineWidth = w * 2.2; c.stroke();
        c.globalAlpha = k; c.shadowBlur = 5; c.shadowColor = core; c.strokeStyle = core; c.lineWidth = w; c.stroke();
        c.shadowBlur = 0; c.strokeStyle = pale; c.lineWidth = w * .5; c.stroke(); c.globalAlpha = 1; };
      const poly = (pts, close = true) => () => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close) c.closePath(); };
      // bent-tube letters: each letter a single stroke path in a 0..1 box (y down), drawn on the photo's spots
      const G = { J: [['M', .78, 0], ['L', .78, .7], ['C', .78, 1.02, .1, 1.05, .06, .72]], A: [['M', 0, 1], ['L', .5, 0], ['L', 1, 1], ['M', .2, .62], ['L', .8, .62]], L: [['M', .12, 0], ['L', .12, 1], ['L', .9, 1]], I: [['M', .5, 0], ['L', .5, 1]],
        S: [['M', .9, .16], ['C', .78, -.06, .08, -.04, .12, .26], ['C', .16, .5, .88, .44, .9, .72], ['C', .92, 1.06, .18, 1.06, .08, .82]], C: [['E', .55, .5, .47, .5, .8, 5.48, 0]], O: [['E', .5, .5, .46, .5, 0, 6.29, 0]],
        F: [['M', .88, 0], ['L', .12, 0], ['L', .12, 1], ['M', .12, .48], ['L', .72, .48]], E: [['M', .88, 0], ['L', .12, 0], ['L', .12, 1], ['L', .88, 1], ['M', .12, .48], ['L', .72, .48]],
        B: [['M', .12, 1], ['L', .12, 0], ['L', .52, 0], ['C', .86, 0, .86, .47, .52, .47], ['L', .12, .47], ['M', .52, .47], ['C', .94, .47, .94, 1, .52, 1], ['L', .12, 1]],
        R: [['M', .12, 1], ['L', .12, 0], ['L', .55, 0], ['C', .9, 0, .9, .5, .55, .5], ['L', .12, .5], ['M', .5, .5], ['L', .92, 1]] };
      const word = (s, x0, y0, h, lw, gap, k) => { let x = x0; for (const ch of s) { const w = ch === 'I' ? h * .25 : h * .66, P = G[ch];
          glow(() => { c.beginPath(); for (const q of P) { const X = v => x + v * w, Y = v => y0 + v * h;
            if (q[0] === 'M') c.moveTo(X(q[1]), Y(q[2])); else if (q[0] === 'L') c.lineTo(X(q[1]), Y(q[2])); else if (q[0] === 'C') c.bezierCurveTo(X(q[1]), Y(q[2]), X(q[3]), Y(q[4]), X(q[5]), Y(q[6]));
            else { c.moveTo(X(q[1]) + Math.cos(q[5]) * q[3] * w, Y(q[2]) + Math.sin(q[5]) * q[4] * h); c.ellipse(X(q[1]), Y(q[2]), q[3] * w, q[4] * h, 0, q[5], q[6], !!q[7]); } } }, lw, k);
          x += w + gap; } };
      const star = (x, y, r, k) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } glow(poly(p), 4.2, k, '#ffb070', '#fffaf0', '#ffffff'); };
      // the windows: dim, dark red curtains in soft folds, a mullion, a warm glow low behind them. The left keeps its circle of light (approved); the right has none (Michael, Dec 21)
      if (!dayF) for (const [x0, x1, disc] of [[60, 402, 1], [622, 972, 0]]) { const y0 = 436, y1 = 604, w = x1 - x0, hgt = y1 - y0;
        c.save(); c.beginPath(); c.rect(x0, y0, w, hgt); c.clip();
        c.fillStyle = lit ? 'rgba(80,12,8,.9)' : '#24100c'; c.fillRect(x0, y0, w, hgt);
        if (lit) { const lo = c.createLinearGradient(0, y1, 0, y0); lo.addColorStop(0, 'rgba(255,150,80,.42)'); lo.addColorStop(.4, 'rgba(220,80,44,.14)'); lo.addColorStop(1, 'rgba(160,30,20,0)'); c.fillStyle = lo; c.fillRect(x0, y0, w, hgt); }
        { let fx = x0; const fw = [.09, .06, .11, .07, .05, .1, .08, .06, .12, .07, .09, .1]; for (let f = 0; fx < x1; f++) { const fw2 = fw[f % fw.length] * w, g2 = c.createLinearGradient(fx, 0, fx + fw2, 0);   // soft, uneven curtain folds
            g2.addColorStop(0, 'rgba(20,2,0,.25)'); g2.addColorStop(.5, lit ? 'rgba(255,140,110,.12)' : 'rgba(90,30,22,.45)'); g2.addColorStop(1, 'rgba(20,2,0,.25)'); c.fillStyle = g2; c.fillRect(fx, y0, fw2, hgt); fx += fw2; } }
        if (disc && lit) { const dx = x0 + w * .29, dy = y0 + hgt * .47, r = w * .09; const rg = c.createRadialGradient(dx, dy, 0, dx, dy, r * 2.2); rg.addColorStop(0, 'rgba(255,248,232,.95)'); rg.addColorStop(.42, 'rgba(255,236,210,.8)'); rg.addColorStop(.5, 'rgba(255,200,160,.35)'); rg.addColorStop(1, 'rgba(255,160,120,0)'); c.fillStyle = rg; c.fillRect(dx - r * 2.2, dy - r * 2.2, r * 4.4, r * 4.4); }
        c.fillStyle = lit ? 'rgba(40,6,4,.85)' : '#3a1410'; c.fillRect(x0 + w * .5 - 3, y0, 6, hgt); c.restore(); }
      if (dayF) { } else if (!lit) { c.fillStyle = '#1c0e0a'; c.fillRect(451, 447, 116, 252); c.strokeStyle = '#8a5a48'; c.lineWidth = 4; c.strokeRect(455, 451, 108, 244); c.beginPath(); c.moveTo(455, 600); c.lineTo(563, 600); c.stroke(); }   // the dark door behind its screen door
      else { c.strokeStyle = 'rgba(255,150,110,.3)'; c.lineWidth = 3; c.strokeRect(455, 451, 108, 244); }
      // the sign boards: red paint, see-through enough that the building's boards show in the gable and the triangles, as in the photo
      const board = (pts, a) => { poly(pts)(); c.fillStyle = lit ? `rgba(130,26,12,${a * .28})` : dayF ? `rgba(166,84,64,${Math.min(.92, a + .25)})` : `rgba(150,30,20,${a})`; c.fill();
        if (dayF) { c.save(); poly(pts)(); c.clip(); for (let k = 0; k < 90; k++) { const x = (k * 97.3) % CW, y = (k * 53.7) % CH; c.fillStyle = k % 3 ? 'rgba(232,196,170,.10)' : 'rgba(90,40,30,.08)'; c.fillRect(x, y, 40 + (k * 13) % 60, 3 + k % 4); } c.restore(); } };   /* sun-faded paint, streaked by weather */
      const gable = [[42, 446], [42, 430], [518, 176], [993, 430], [993, 446]], cafeT = [[55, 158], [405, 164], [62, 339]], barT = [[652, 169], [990, 170], [986, 345]], gam = [[372, 47], [680, 47], [680, 143], [372, 143]];
      board(gable, .55); board(cafeT, .6); board(barT, .6); { poly(gam)(); c.fillStyle = lit ? 'rgba(210,110,40,.4)' : dayF ? 'rgba(206,140,92,.95)' : 'rgba(196,98,44,.95)'; c.fill(); } board([[815, 191], [962, 191], [962, 243], [815, 243]], .8);
      if (dayF) for (const [x, y] of [[60, 432], [200, 357], [360, 273], [518, 192], [676, 273], [836, 357], [976, 432], [70, 170], [395, 166], [665, 171], [978, 172], [386, 60], [666, 60], [386, 130], [666, 130]]) { c.fillStyle = 'rgba(52,44,40,.85)'; c.fillRect(x - 2.5, y - 2.5, 5, 7); }   /* the odd bracket */
      glow(poly(gable), 5.2, .95); glow(poly([[60, 437], [60, 426], [518, 192], [976, 426], [976, 437]]), 4.2, .9);
      glow(poly(cafeT), 4, .8, '#ff8a4a', '#ffe196'); glow(poly(barT), 4, .8, '#ff8a4a', '#ffe196');
      glow(poly(gam), 4, .9); glow(poly([[386, 60], [666, 60], [666, 130], [386, 130]]), 2.4, .8);
      word('JALISCO', 397, 288, 46, 6.4, 8, 1.25);   // the brightest sign, tight above Club
      word('CAFE', 88, 182, 38, 3.4, 9, .8); star(275, 200, 30, 1);
      word('BAR', 822, 199, 38, 3.4, 9, .8); star(782, 204, 28, 1);
      // GAMING: outlined block letters in the photo, kept as a thin-stroked word
      { c.font = '700 46px "Arial Narrow","Helvetica Neue",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; if ('letterSpacing' in c) c.letterSpacing = '5px';
        if (lit) { c.shadowColor = '#ff8a3a'; c.shadowBlur = 12; c.strokeStyle = '#ffe2a0'; c.lineWidth = 2.6; c.strokeText('GAMING', 527, 97); c.shadowBlur = 0; c.fillStyle = 'rgba(255,214,150,.25)'; c.fillText('GAMING', 527, 97); }
        else if (dayF) { c.strokeStyle = 'rgba(40,24,16,.3)'; c.lineWidth = 2.6; c.strokeText('GAMING', 529, 100); c.strokeStyle = 'rgba(240,230,210,.85)'; c.lineWidth = 2.4; c.strokeText('GAMING', 527, 97); }
        else { c.strokeStyle = 'rgba(232,224,200,.45)'; c.lineWidth = 1.6; c.strokeText('GAMING', 527, 97); } if ('letterSpacing' in c) c.letterSpacing = '0px'; }
      star(598, 168, 24, 1.3);
      // Club: one flowing green-white script tube that runs on into the glass
      { const GR = ['#2cff5e', '#8dffa6', '#e6ffea'];   /* green-white, as in his photo: a white core turns yellow under the red wash */   // Club: a thick brush script, the C open on the right, then the l's own tall loop, u and b joined, the b's bowl clear, the tail into the glass
        glow(() => { c.beginPath(); c.moveTo(423, 366); c.bezierCurveTo(414, 344, 372, 348, 370, 384); c.bezierCurveTo(368, 412, 392, 425, 412, 413); }, 11, 1.1, ...GR);
        glow(() => { c.beginPath(); c.moveTo(422, 414); c.bezierCurveTo(436, 398, 447, 372, 449, 352); c.bezierCurveTo(451, 336, 435, 336, 435, 354); c.bezierCurveTo(435, 380, 436, 405, 446, 414);
          c.bezierCurveTo(454, 421, 462, 408, 464, 392); c.bezierCurveTo(463, 408, 466, 421, 476, 416); c.bezierCurveTo(482, 412, 485, 402, 486, 392); c.bezierCurveTo(485, 406, 487, 419, 495, 416);
          c.bezierCurveTo(502, 411, 505, 388, 509, 352); c.bezierCurveTo(511, 338, 499, 338, 499, 354); c.bezierCurveTo(498, 382, 499, 406, 506, 414);
          c.bezierCurveTo(514, 421, 532, 416, 532, 401); c.bezierCurveTo(532, 389, 517, 386, 507, 396); }, 8.5, 1.1, ...GR);
        glow(() => { c.beginPath(); c.moveTo(532, 403); c.bezierCurveTo(538, 401, 546, 398, 553, 394); }, 6, 1, ...GR); }
      { const gx = 590; if (lit) { c.shadowColor = '#ffffff'; c.shadowBlur = 18; } c.fillStyle = lit ? 'rgba(255,252,244,.95)' : dayF ? 'rgba(236,230,214,.72)' : 'rgba(232,224,200,.5)';   // the white glass beside "Club"
        c.beginPath(); c.ellipse(gx, 352, 40, 28, 0, 0, Math.PI); c.closePath(); c.fill(); c.fillRect(gx - 3.5, 378, 7, 42); c.beginPath(); c.ellipse(gx, 423, 22, 5.5, 0, 0, 7); c.fill(); c.shadowBlur = 0; }
    });
    const mapT = front(false), glowT = front(true), dayT = front('day');
    pfM = new THREE.MeshStandardMaterial({ map: mapT, emissive: '#ffffff', emissiveMap: glowT, emissiveIntensity: 0, transparent: true, alphaTest: .02, roughness: .8, side: THREE.DoubleSide });
    phM = new THREE.MeshBasicMaterial({ map: glowT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    photo = new THREE.Group(); g.add(photo); const off = (550 - 515) * PX, cy = (720 - 380) * PX;
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(CW * PX, CH * PX), pfM); pf.rotation.y = Math.PI / 2; pf.position.set(-.84, cy, -off); /* flush on the wall, which stands about a meter behind the front step */ photo.add(pf);
    const ph = new THREE.Mesh(new THREE.PlaneGeometry(CW * PX, CH * PX), phM); ph.rotation.y = Math.PI / 2; ph.position.set(-.82, cy, -off); photo.add(ph);
    // the small red blade sign on the right front corner, standing out toward the street (in the photo it is seen from the side)
    { const bt = canvasTex(160, 230, (c, w, h) => { c.fillStyle = '#5a120c'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff4a2a'; c.shadowColor = '#ff4a2a'; c.shadowBlur = 16; c.lineWidth = 9; c.strokeRect(14, 14, w - 28, h - 28); c.lineWidth = 4; c.strokeRect(34, 34, w - 68, h - 68); });
      const bm = new THREE.MeshStandardMaterial({ color: '#7a1a12', emissive: '#ffffff', emissiveMap: bt, emissiveIntensity: .04, roughness: .7 }); frontMats.push(bm);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(75 * PX, 110 * PX, .1), bm); bl.position.set(75 * PX / 2 - .86, (720 - 238) * PX, -(1003 - 515) * PX); photo.add(bl); photo.userData.blade = bm; }
    // at night the neon washes the tan front red, as in the photo
    bld.traverse(o => { if (o.isMesh && !frontMats.includes(o.material)) { o.material.userData.jalSide = /side/i.test(o.material.name || ''); frontMats.push(o.material); } });
    for (const m of frontMats) { m.userData.jalE = [m.emissive.clone(), m.emissiveIntensity]; m.userData.jalC = m.color.clone(); m.userData.jalR = m.roughnessMap; }
    photo.userData.nightT = mapT; photo.userData.dayT = dayT; photo.visible = false; }
  // at night the building drops its daytime glow, so it sits dark until the honk; then the neon washes the front red and the sides a little, as in the photo
  const redWash = v => { for (const m of frontMats) { if (m === photo?.userData.blade) { m.emissiveIntensity = .04 + 1.1 * v; continue; } const [e, i] = m.userData.jalE, sd = m.userData.jalSide;
      if (night) { m.emissive.set(sd ? '#3a0806' : '#7a0e0a'); m.emissiveIntensity = (sd ? .06 : .1) + (sd ? .22 : .5) * v; m.color.copy(m.userData.jalC).lerp(new THREE.Color(sd ? '#3a1410' : '#a8402a'), sd ? .6 + .2 * v : .45 + .3 * v); if (m.roughnessMap) { m.roughnessMap = null; m.needsUpdate = true; } /* no glassy shine on the windows at night: it read as a lamp */ }
      else { m.emissive.copy(e); m.emissiveIntensity = i; m.color.copy(m.userData.jalC); if (m.userData.jalR && m.roughnessMap !== m.userData.jalR) { m.roughnessMap = m.userData.jalR; m.needsUpdate = true; } } } };
  const showNight = n => { night = n; if (bld) { for (const [o, v] of dayVis) if (!o.userData?.oldJal) o.visible = v; g.children.forEach(o => { if (o.userData?.oldJal) o.visible = false; }); bld.visible = true; photo.visible = true; pfM.map = n ? photo.userData.nightT : photo.userData.dayT; day.visible = !n; face.visible = halo.visible = false; redWash(lit); lightUp(lit); return; }
    face.visible = halo.visible = true; day.visible = false; };
  let lit = 0;
  const lightUp = (v, f = 1) => { if (!pfM) return; pfM.emissiveIntensity = 1.05 * v * f;   /* nothing glows before the honk, day or night */ phM.opacity = (night ? .55 : .14) * v * f; };   /* by day the tubes light but give off far less glow */
  showNight(false);
  const light = new THREE.PointLight(0xff4a2a, 0, 34, 1.4); light.position.set(4, 4.5, 0); g.add(light);
  const light2 = new THREE.PointLight(0xffc070, 0, 12, 1.6); light2.position.set(1.5, 1.6, 0); g.add(light2);
  // the neon glow layer: as live it sits a little in front and a little bigger, which doubles some letters; clean puts it right on the face
  const letters = clean => { halo.scale.setScalar(clean ? 1 / 1.04 : 1); halo.position.x = clean ? .045 : .12; };
  return { group: g, x, z, setNight: showNight, letters, set(v) { lit = v; faceM.emissiveIntensity = .04 + 1.2 * v; haloM.opacity = .9 * v; if (pfM) { lightUp(v); redWash(v); } light.intensity = (night ? 30 : 0) * v; light2.intensity = (night ? 6 : 0) * v;
      if (day.userData.warm) day.userData.warm.opacity = .3 * v; },
    flicker(t) { if (!lit) return; const f = 1 + Math.sin(t * 37) * .03 + (Math.sin(t * 5.3) > .97 ? -.18 : 0); if (!night) { lightUp(lit, f); return; } faceM.emissiveIntensity = (.04 + 1.2 * lit) * f; haloM.opacity = .9 * lit * f; lightUp(lit, f); light.intensity = 30 * lit * f; }, get lit() { return lit; } };
}

// ---------- cattle guard (Michael's photos): local x runs across the road, z along it ----------
const CG_W = ROAD_W + 1.2, CG_L = 2.6;
let _cgM = null;
function buildCattleGuard() { const g = new THREE.Group(); g.userData.model = 'cattleguard'; g.userData.solidParts = 1;   // the wings at the road edges are solid; rails and sills stay drivable
  if (!_cgM) { const pitT = canvasTex(128, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a7c6a'); gr.addColorStop(.08, '#4a3f34'); gr.addColorStop(.2, '#2a221b'); gr.addColorStop(.5, '#1f1914'); gr.addColorStop(.8, '#2a221b'); gr.addColorStop(.92, '#4a3f34'); gr.addColorStop(1, '#8a7c6a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
        for (let k = 0; k < 700; k++) { c.fillStyle = `rgba(${170 + Math.random() * 60},${150 + Math.random() * 50},${120 + Math.random() * 40},${.06 + Math.random() * .12})`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } });
    _cgM = { steel: M({ color: '#2f7d68', roughness: .55, metalness: .45 }), steelDark: M({ color: '#245e50', roughness: .6, metalness: .4 }), conc: M({ color: '#b9b3a8', roughness: .95 }),
      pit: M({ map: pitT, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }) }; }
  const { steel, steelDark, conc, pit } = _cgM; const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  // the pit: dark dirt seen between the rails, lighter where its walls meet the sills
  const pp = new THREE.Mesh(new THREE.PlaneGeometry(CG_W, CG_L), pit); pp.rotation.x = -Math.PI / 2; pp.position.y = .062; pp.receiveShadow = true; g.add(pp);
  // rails across the road with wide gaps, on three stringers
  const n = 13; for (let k = 0; k < n; k++) bx(CG_W, .07, .085, steel, 0, .2, -CG_L / 2 + .14 + k * (CG_L - .28) / (n - 1));
  for (const x of [-CG_W / 3, 0, CG_W / 3]) bx(.1, .1, CG_L - .1, steelDark, x, .12, 0);
  // heavy side beams at each end of the grate
  for (const sd of [-1, 1]) bx(.18, .3, CG_L + .1, steel, sd * (CG_W / 2 + .09), .14, 0);
  // concrete sills where the road meets the grate
  for (const sd of [-1, 1]) bx(CG_W + .7, .2, .32, conc, 0, .09, sd * (CG_L / 2 + .16));
  // triangle fence wings: a tall post at the far end, a long diagonal down to the near end, three braces
  for (const sd of [-1, 1]) { const x = sd * (CG_W / 2 + .2), H = 1.5, z0 = CG_L / 2 + .2, z1 = -CG_L / 2 - .2;
    bx(.09, H, .09, steel, x, H / 2, z1); const len = Math.hypot(H, z0 - z1), d = bx(.08, len, .08, steel, x, H / 2, (z0 + z1) / 2); d.rotation.x = -Math.atan2(z0 - z1, H) * (1);
    for (const f of [.25, .5, .75]) { const y = H * f, zd = z1 + (z0 - z1) * (1 - f); bx(.06, .06, Math.abs(zd - z1), steel, x, y, (z1 + zd) / 2); } }
  return g; }

// copies of one model in short stretches (Batch 24), each stretch one draw that shows only within `dist` of the camera
function lodChunks(scene, n, list, dist, tint, size = 30) { if (!list.length) return; const bins = new Map();
  for (const it of list) { const k = Math.floor(it[0] / size) + ',' + Math.floor(it[2] / size); if (!bins.has(k)) bins.set(k, []); bins.get(k).push(it); }
  for (const part of bins.values()) { const cx = part.reduce((a, b) => a + b[0], 0) / part.length, cy = part[0][1], cz = part.reduce((a, b) => a + b[2], 0) / part.length;
    const im = instModel(n, part.map(([x, y, z, ...r]) => [x - cx, y - cy, z - cz, ...r]), tint); if (!im) continue; if (dist < 100) im.castShadow = false;
    const lod = new THREE.LOD(); lod.position.set(cx, cy, cz); lod.addLevel(im, 0); lod.addLevel(new THREE.Object3D(), dist); lod.userData.edges = n; scene.add(lod); } }
// many copies of one model in one draw (Batch 24): [x, y, z, scale, turn, lean x, lean z] each, optional tint for the season
function instModel(n, list, tint) { const p = MD.get(n); if (!p || !list.length) return null; const mat = tint ? p.mat.clone() : p.mat; if (tint) mat.color.set(tint);
  const im = new THREE.InstancedMesh(p.geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  list.forEach(([x, y, z, s, ry, lx = 0, lz = 0], i) => { e.set(lz, ry, -lx, 'XZY'); q.setFromEuler(e); m4.compose(v.set(x, y, z), q, sc.setScalar(s)); im.setMatrixAt(i, m4); });
  im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); return im; }

// ---------- pickups ----------
// the cans' own texture with a faint glow of their color, like every good thing on the road (Batch 14), one material per kind
const CANM = {}; function canMat(type) { const n = type === 'fuel' ? 'props/can' : 'props/can-white'; if (!MD.has(n)) return null;
  if (!CANM[type]) { const m = MD.get(n).mat.clone(); m.emissive = new THREE.Color(type === 'fuel' ? '#c8201b' : '#d9dcd6'); m.emissiveMap = m.map; m.emissiveIntensity = type === 'fuel' ? .35 : .22; m.metalness = .3; m.roughness = .5; CANM[type] = m; } return CANM[type]; }
function makeCan(scene, type, x, z, y) {
  const col = type === 'fuel' ? '#c8201b' : '#efeee8';
  const g = new THREE.Group(); g.position.set(x, y + .6, z); scene.add(g);
  const cm = M({ color: col, roughness: .5, emissive: col, emissiveIntensity: .18 });
  // Batch 24: Michael's approved Meshy cans (Dec 21, ledger B06): solid closed red fuel and white water cans, a little over real size so they read from the seat
  const cm2 = canMat(type); if (cm2) { const m = MD.mesh(type === 'fuel' ? 'props/can' : 'props/can-white', .56); m.material = cm2; m.position.y = -.28; m.rotation.y = Math.random() * 6.28; g.add(m); }
  else { const b = new THREE.Mesh(new THREE.BoxGeometry(.6, .5, .18), cm); b.castShadow = true; g.add(b);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .06, 14), M({ color: '#1b1b1b' })); cap.position.set(.17, .28, 0); g.add(cap); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.7, .95, 40), new THREE.MeshBasicMaterial({ color: type === 'fuel' ? '#ff6a3a' : '#bfe6ff', transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + .08, z); ring.visible = false;   // no ring on the ground any more: a glint instead (Batch 14)
  g.position.y = y + .5; glint(g, .42, .6);
  return { type, x, z, g, ring, y0: y + .5, taken: false };
}

// ---------- wildlife: simple, original low-poly animals ----------
const LOOK = {
  'cattle':      { L: 2.2, H: 1.4, W: .8,  body: '#3b2a20', belly: '#3b2a20', face: '#f1ece2', legs: '#2c1f17', speed: 3.2, horns: true },
  'pronghorn':   { L: 1.3, H: 1.0, W: .45, body: '#c98c4f', belly: '#f2ebe0', face: '#f2ebe0', legs: '#c98c4f', speed: 11, horns: true },
  'jackrabbit':  { L: .5,  H: .35, W: .2,  body: '#9b8a74', belly: '#d8cdbd', face: '#9b8a74', legs: '#9b8a74', speed: 9, ears: true },
  'mule deer':   { L: 1.5, H: 1.1, W: .45, body: '#8d7a66', belly: '#d9cfc0', face: '#8d7a66', legs: '#8d7a66', speed: 8, ears: true },
  'wild horses': { L: 2.0, H: 1.5, W: .6,  body: '#7a4a2a', belly: '#7a4a2a', face: '#7a4a2a', legs: '#3b2516', speed: 9, mane: true },
  'burros':      { L: 1.4, H: 1.1, W: .5,  body: '#8a8279', belly: '#d8d2c8', face: '#d8d2c8', legs: '#6e675f', speed: 4, ears: true },
  'coyote':      { L: 1.0, H: .55, W: .3,  body: '#a5896a', belly: '#e0d4c2', face: '#a5896a', legs: '#a5896a', speed: 8, ears: true, tail: true }
};
const MODEL_OF = { 'cattle': 'cattle', 'pronghorn': 'pronghorn', 'jackrabbit': 'jackrabbit', 'mule deer': 'muledeer', 'wild horses': 'horse', 'burros': 'burro', 'coyote': 'coyote' };
// The Meshy animal stands in a body group that bobs and rocks with the stride the game already drives through the leg pivots,
// so every herd, crossing and chase moves the same as before.
export function modelBody(g, name, legs, opts = {}) { const m = MD.mesh(name); if (!m) return null; const body = new THREE.Group(); g.add(body); body.add(m);
  const lift = opts.lift ?? .1, rock = opts.rock ?? .06, prev = { x: 0 }; m.onBeforeRender = () => { const a = legs[0]?.rotation.x || 0; body.position.y = Math.abs(Math.sin(a * 2)) * lift * m.scale.y; body.rotation.x = a * rock; prev.x = a; };
  return m; }
const SHED_FACE = Math.PI;   // turn that puts the shed's open front toward the road
// put another moving model on an animal (Payton's all-black horse, Batch 24); false if it has no moving model
export function swapRig(a, name) { if (!a?.rig) return false; const rg = MD.rig('moving/' + name); if (!rg) return false; MO.stop(a.rig); a.g.remove(a.rig.root); a.g.add(rg.root); MO.animate(rg, 'quad', { big: true }); a.rig = rg; return true; }
// ---------- Grandad Joe's Brand: the Lazy J Standing Quartercircle on the LEFT HIP, burned into the hide ----------
// The mask (red = scar, green = dark hair edge, blue = blotches) is laid on from the cow's left side in the body's own space, so it bends
// over the hip and moves with her. Only where x > 0, so it is never mirrored on the right side. Same placement as the approved pictures.
const JOE_TRAILS = ['red', 'squaw', 'stockade', 'fox', 'boulder', 'vya', 'cedarville', 'alturas'];
const JOE_ODDS = (L, s) => { const v = Math.sin(L * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
let joeTex = null;
function joeBrand(mesh) { if (!mesh?.isMesh) return; joeTex ||= new THREE.TextureLoader().load(new URL('../img/brand/joe-mask.png', import.meta.url).href);
  const m = mesh.material.clone(); mesh.material = m; const MW3 = { value: new THREE.Matrix3() };
  mesh.onBeforeRender = () => MW3.value.setFromMatrix4(mesh.matrixWorld);
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { bMask: { value: joeTex }, bC: { value: new THREE.Vector2(-.64, .33) }, bS: { value: .24 }, bSide: { value: 1 }, MW3 });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp; varying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp = position; vOn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform mat3 MW3; varying vec3 vOp; varying vec3 vOn; uniform sampler2D bMask; uniform vec2 bC; uniform float bS, bSide;
      vec2 bUv() { return vec2((bC.x - vOp.z) * bSide, vOp.y - bC.y) / bS + .5; }
      float bIn() { vec2 u = bUv(); return step(0., vOp.x * bSide) * smoothstep(.12, .4, vOn.x * bSide) * step(0., u.x) * step(u.x, 1.) * step(0., u.y) * step(u.y, 1.); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec4 k = texture2D(bMask, bUv()); float i = bIn(); vec3 hide = diffuseColor.rgb;
        vec3 scar = mix(hide * 1.15, vec3(.285, .135, .092), .80) * (.62 + .72 * k.b); diffuseColor.rgb = mix(hide, scar, k.r * i * .92); diffuseColor.rgb = mix(diffuseColor.rgb, hide * .52, k.g * i * .62); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .56, texture2D(bMask, bUv()).r * bIn());')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float e = 1. / 512.; vec2 u = bUv(); float h0 = texture2D(bMask, u).r; float hx = texture2D(bMask, u + vec2(e * 2., 0.)).r - h0, hy = texture2D(bMask, u + vec2(0., e * 2.)).r - h0; vec3 zz = normalize((viewMatrix * vec4(MW3 * vec3(0., 0., -bSide), 0.)).xyz), yy = normalize((viewMatrix * vec4(MW3 * vec3(0., 1., 0.), 0.)).xyz); normal = normalize(normal + (zz * hx + yy * hy) * bIn() * .42); }`); };
  m.customProgramCacheKey = () => 'joebrand'; }
function joeMark(a, calf) { if (!a?.rig) return; a.joe = true; joeBrand(a.rig.body);
  if (calf) { a.joeCalf = true; a.rig.root.scale.multiplyScalar(.56); a.r *= .6; a.speed *= .9; } }
export function makeAnimal(scene, kind, x, z, y, roadHead, dir, sAt, rnd) {
  const s = LOOK[kind]; const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  // Batch 24: the moving model (legs, head and tail move; js/motion.js), when it loaded
  { const rg = MD.rig('moving/' + MODEL_OF[kind]); if (rg) { const legs = [0, 1, 2, 3].map(() => { const p = new THREE.Object3D(); g.add(p); return p; }); g.add(rg.root);
    MO.animate(rg, kind === 'jackrabbit' ? 'hop' : 'quad', { big: kind === 'cattle' || kind === 'wild horses' || kind === 'burros' });
    const cross = roadHead + (dir > 0 ? Math.PI / 2 : -Math.PI / 2); g.rotation.y = -cross;
    return { kind, g, legs, rig: rg, x, z, y, sAt, dir, cross, speed: s.speed * (.8 + rnd() * .4), r: Math.max(.5, s.L * .45), state: 'wait', t: 0, gone: false, wait: rnd() * .6 }; } }
  if (MD.has(MODEL_OF[kind])) { const legs = [0, 1, 2, 3].map(() => { const p = new THREE.Object3D(); g.add(p); return p; }); const mdl = modelBody(g, MODEL_OF[kind], legs, { lift: kind === 'jackrabbit' ? .5 : .08 });
    const cross = roadHead + (dir > 0 ? Math.PI / 2 : -Math.PI / 2); g.rotation.y = -cross;
    return { kind, g, legs, mdl, x, z, y, sAt, dir, cross, speed: s.speed * (.8 + rnd() * .4), r: Math.max(.5, s.L * .45), state: 'wait', t: 0, gone: false, wait: rnd() * .6 }; }
  const bm = M({ color: s.body, roughness: .9 }), lm = M({ color: s.legs, roughness: .9 }), fm = M({ color: s.face, roughness: .9 }), wm = M({ color: s.belly, roughness: .9 });
  const legH = s.H * .5, R = s.W / 2;
  const cap = (r, l, mat, px, py, pz, rx = 0, rz = 0, par = g) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(.001, l), 4, 10), mat); m.position.set(px, py, pz); m.rotation.set(rx, 0, rz); m.castShadow = true; par.add(m); return m; };
  const ball = (r, mat, px, py, pz, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); m.castShadow = true; g.add(m); return m; };
  const by = legH + s.H * .16;
  cap(R, s.L - 2 * R, bm, 0, by, 0, Math.PI / 2);                                  // body
  ball(R * .92, wm, 0, by - R * .25, 0, .95, .6, (s.L / 2) / R * .85);              // lighter belly
  const neckY = by + s.H * .2, neckZ = -s.L * .42;
  cap(R * .42, s.H * .32, bm, 0, neckY, neckZ, -.75);                               // neck
  const hz = -s.L * .55 - R * .4, hy = by + s.H * .42 * (kind === 'jackrabbit' ? .4 : 1);
  ball(R * .55, fm, 0, hy, hz, .85, .85, 1.25);                                     // head
  ball(R * .32, fm, 0, hy - R * .18, hz - R * .6, .9, .8, 1.2);                     // muzzle
  if (s.horns) for (const k of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.035 * s.H, .28 * s.H, 8), M({ color: '#2b2622', roughness: .6 })); h.position.set(k * R * .35, hy + R * .45, hz + R * .1); h.rotation.set(-.3, 0, -k * .45); g.add(h); }
  if (s.ears) for (const k of [-1, 1]) { const tall = kind === 'jackrabbit' ? .9 : .3; const e = new THREE.Mesh(new THREE.SphereGeometry(.05 + R * .12, 8, 6), bm); e.scale.set(.55, tall * s.H * 4, .3); e.position.set(k * R * .28, hy + R * .5 + tall * s.H * .15, hz + R * .1); e.rotation.z = -k * .3; g.add(e); }
  if (s.mane) { const mn = new THREE.Mesh(new THREE.CapsuleGeometry(R * .14, s.H * .34, 4, 8), lm); mn.position.set(0, neckY + R * .3, neckZ + R * .15); mn.rotation.x = -.75; g.add(mn); }
  if (kind !== 'jackrabbit') { const t = cap(R * (kind === 'wild horses' ? .14 : .09), s.L * .28, kind === 'wild horses' ? lm : bm, 0, by - R * .1, s.L * .55, .5); if (kind === 'coyote') t.scale.set(1.8, 1, 1.8); }
  else ball(R * .35, wm, 0, by + R * .2, s.L * .45);
  const legs = []; for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const piv = new THREE.Group(); piv.position.set(lx * R * .55, legH + s.H * .05, lz * (s.L / 2 - R * .6)); g.add(piv);
    cap(Math.max(.03, R * .2), legH * .8, lm, 0, -legH * .5, 0, 0, 0, piv); legs.push(piv); }
  const cross = roadHead + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
  g.rotation.y = -cross;
  return { kind, g, legs, x, z, y, sAt, dir, cross, speed: s.speed * (.8 + rnd() * .4), r: Math.max(.5, s.L * .45), state: 'wait', t: 0, gone: false, wait: rnd() * .6 };
}
function makeSnake(scene, x, z, y, sAt) { shadeUnder(scene, x, y, z, .5);
  if (MD.has('rattlesnake')) { const g = new THREE.Group(); g.position.set(x, y + .02, z); g.rotation.y = Math.random() * 6.28; scene.add(g); const sm = MD.mesh('rattlesnake', .72); sm.material = sm.material.clone(); sm.material.color.multiplyScalar(.85); g.add(sm);
    return { kind: 'rattlesnake', g, x, z, y, sAt, r: .45, state: 'wait', t: 0, gone: false, legs: [] }; }
  const g = new THREE.Group(); g.position.set(x, y + .05, z); scene.add(g);
  const m = M({ color: '#8c7a5a', roughness: .9 }); const dark = M({ color: '#4a3d2c', roughness: .9 });
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.32 - i * .09, .055, 8, 24), i % 2 ? dark : m); t.rotation.x = Math.PI / 2; t.position.y = .05 + i * .07; g.add(t); }
  const head = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), dark); head.position.set(.05, .32, 0); head.scale.set(1.4, .8, 1); g.add(head);
  return { kind: 'rattlesnake', g, x, z, y, sAt, r: .45, state: 'wait', t: 0, gone: false, legs: [] };
}

// ---------- the fishing spot (Gone Fishin') ----------
function buildFishingSpot(scene, ground, x, z, c) {
  const g = new THREE.Group(); g.position.set(x, ground(x, z), z); g.rotation.y = -Math.atan2(c.nx, -c.nz); scene.add(g);
  const rock = new THREE.Mesh(boulderGeo(), M({ color: '#6b6058', roughness: .9 })); rock.scale.set(.9, .5, .7); rock.position.set(.8, .2, 0); rock.castShadow = true; g.add(rock);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(.012, .025, 2.6, 6), M({ color: '#2b2b2b', roughness: .4 })); rod.position.set(0, 1.0, -.9); rod.rotation.x = -.9; g.add(rod);
  const reel = new THREE.Mesh(new THREE.TorusGeometry(.06, .025, 6, 12), M({ color: '#b9b9b9', metalness: .8, roughness: .3 })); reel.position.set(0, .35, -.15); g.add(reel);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 2.05, -1.95), new THREE.Vector3(0, .5, -3.4)]), new THREE.LineBasicMaterial({ color: '#e8e8e8' })); g.add(line);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), M({ color: '#e8321c', emissive: '#e8321c', emissiveIntensity: .3 })); bob.position.set(0, .62, -3.4); g.add(bob);
  const tb = new THREE.Mesh(new THREE.CapsuleGeometry(.14, .3, 4, 8), M({ color: '#2f6b4f', roughness: .6 })); tb.rotation.z = Math.PI / 2; tb.position.set(-.7, .16, .3); g.add(tb);
  const chair = new THREE.Group(); chair.position.set(-.3, 0, .6); g.add(chair); buildChair(chair, '#2f5d8a');
  // a trout that jumps now and then
  const trout = new THREE.Group(); g.add(trout); trout.position.set(0, .5, -4.2);
  const tm = M({ color: '#8a9a6e', roughness: .5, metalness: .2 }); const body = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .3, 4, 10), tm); body.rotation.x = Math.PI / 2; trout.add(body);
  const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(.072, .22, 4, 10), M({ color: '#d77a7a', roughness: .5 })); stripe.rotation.x = Math.PI / 2; stripe.scale.set(1.02, .4, 1); trout.add(stripe);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.08, .14, 4), tm); tail.rotation.x = -Math.PI / 2; tail.position.z = .28; tail.scale.x = .3; trout.add(tail);
  trout.visible = false;
  return { trout: { g: trout, t: 0, base: trout.position.clone() } };
}
function buildChair(par, col) {
  const fab = M({ color: col, roughness: .8 }), leg = M({ color: '#2a2a2a', roughness: .5 });
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(.04, .42, 4, 8), fab); seat.rotation.z = Math.PI / 2; seat.scale.set(1, 1, 6); seat.position.y = .42; par.add(seat);
  const back = seat.clone(); back.position.set(0, .7, .24); back.rotation.x = -.25; par.add(back);
  for (const [x, z] of [[-.24, -.2], [.24, -.2], [-.24, .22], [.24, .22]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .5, 6), leg); l.position.set(x, .22, z); l.rotation.x = z < 0 ? .25 : -.25; par.add(l); }
}
// ---------- the camp (Campfire Stories) ----------
function buildCamp(scene, ground, x, z) {
  const g = new THREE.Group(); g.position.set(x, ground(x, z), z); scene.add(g);
  const logM = M({ color: '#4a3526', roughness: 1 });
  // Batch 24: Michael's approved Meshy campfire ring (Dec 21, ledger B06), with the game's own logs and flame in it
  const ring = MD.mesh('props/campfire', 1.6); if (ring) { ring.position.y = -.03; ring.receiveShadow = true; g.add(ring); }
  else { const st = M({ color: '#6e655c', roughness: .95 }); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; const r = new THREE.Mesh(boulderGeo(), st); r.scale.setScalar(.16 + (k % 3) * .03); r.position.set(Math.cos(a) * .7, .08, Math.sin(a) * .7); r.castShadow = true; g.add(r); } }
  /* the firewood lies in a low star, ends raised over the coals (Dec 27 review: one log stood up at the camera) */
  for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.06, .58, 4, 8), logM), a = k * 1.571 + .3; l.rotation.set(-1.2, a, 0, 'YXZ'); l.position.set(Math.sin(a) * .3, .07, Math.cos(a) * .3); g.add(l); }
  /* Dec 27 polish: real-looking flames (soft licks of light that glow and always face you) in place of the solid yellow egg; the game still
     sizes and flickers `flame` and shows both only around sunset and after dark */
  /* each texture is a cluster of ragged licks of fire with uneven tips, so the outline breaks up; every sprite sways and flickers on its own */
  /* Dec 27 review: every lick is built from soft glowing puffs along a wavy line that narrows to a thin wisp, so edges and tips are soft;
     licks of different heights in each sprite, with a soft fade at the base */
  const tongue = (hot, seed) => canvasTex(96, 160, (c, w, h) => { let sd = seed * 9301 + 49297; const r = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
      const licks = hot ? 3 : 5;
      for (let k = 0; k < licks; k++) { const bx = w * (.5 + (k - (licks - 1) / 2) * (hot ? .1 : .14)), top = h * (hot ? .2 + r() * .35 : .05 + r() * .55), wd = w * (hot ? .15 : .16) * (.75 + r() * .5), lean = (r() - .5) * w * .3, wig = r() * 6;
        for (let n = 0; n <= 26; n++) { const u = n / 26, y = h * .92 - (h * .92 - top) * u, x = bx + lean * u * u + Math.sin(u * 5 + wig) * w * .03 * u, rad = wd * (1 - u * .82) + 2;
          const gr = c.createRadialGradient(x, y, 0, x, y, rad); const a = (.22 + .1 * (1 - u)) * (u > .75 ? (1 - u) / .25 : 1); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } }
      c.globalCompositeOperation = 'source-in'; const gr = c.createLinearGradient(0, h, 0, 0);
      if (hot) { gr.addColorStop(0, 'rgba(255,250,220,1)'); gr.addColorStop(.45, 'rgba(255,214,120,1)'); gr.addColorStop(1, 'rgba(255,160,50,1)'); }
      else { gr.addColorStop(0, 'rgba(255,196,90,1)'); gr.addColorStop(.4, 'rgba(255,124,32,1)'); gr.addColorStop(.75, 'rgba(220,70,16,1)'); gr.addColorStop(1, 'rgba(170,40,10,1)'); }
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = 'destination-out'; const fb = c.createLinearGradient(0, h, 0, h * .86); fb.addColorStop(0, 'rgba(0,0,0,1)'); fb.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = fb; c.fillRect(0, h * .86, w, h * .14); });
  const lick = (hot, seed, x, z, sw, sh, op) => { const m = new THREE.SpriteMaterial({ map: tongue(hot, seed), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, fog: true });
    const sp = new THREE.Sprite(m); sp.center.set(.5, 0); sp.position.set(x, -.05, z); sp.scale.set(sw, sh, 1); const ph = seed * 1.7, fq = 7 + (seed % 5);
    sp.onBeforeRender = () => { const t = performance.now() / 1000; const f = .5 + .5 * Math.sin(t * fq + ph) * Math.sin(t * (fq * .61) + ph * 2.3);
      sp.scale.set(sw * (.9 + .2 * f), sh * (.78 + .44 * f), 1); sp.position.x = x + Math.sin(t * 3.1 + ph) * .025; m.rotation = Math.sin(t * 2.3 + ph) * .09; m.opacity = op * (.75 + .25 * f); };
    return sp; };
  const flame = new THREE.Group(); flame.position.y = .3; g.add(flame);
  for (const [x, z, sw, sh, op, sd] of [[0, 0, .5, .5, .9, 1], [.13, .07, .36, .36, .8, 2], [-.12, -.05, .34, .38, .8, 3], [.03, -.1, .3, .3, .7, 4], [-.05, .1, .28, .33, .7, 5]]) flame.add(lick(false, sd, x, z, sw, sh, op));
  flame.scale.set(1, 2.1, 1);
  const inner = new THREE.Group(); inner.position.y = .26; g.add(inner); inner.add(lick(true, 7, 0, 0, .34, .48, 1), lick(true, 8, .06, .04, .24, .34, .9));
  const light = new THREE.PointLight(0xff8a3a, 0, 16, 2); light.position.y = 1.1; g.add(light);
  for (const [cx, cz, ry, col] of [[1.8, .4, -1.8, '#8a2e3b'], [-1.6, .9, 1.4, '#2f7f86'], [.2, -1.9, 3.1, '#556070']]) { const ch = new THREE.Group(); ch.position.set(cx, 0, cz); ch.rotation.y = ry; g.add(ch); buildChair(ch, col); }
  const log2 = new THREE.Mesh(new THREE.CapsuleGeometry(.18, 1.6, 4, 10), logM); log2.rotation.z = Math.PI / 2; log2.position.set(.3, .18, 1.9); g.add(log2);
  return { flame, inner, light, lit: false };
}

// ---------- a Loose Hex token: bolted teal hex that glows and spins ----------
export function makeHexToken(scene, x, z, y) {
  const g = new THREE.Group(); g.position.set(x, y + .9, z); scene.add(g);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .1, 6), M({ color: '#1f8f8a', emissive: '#29c4b8', emissiveIntensity: .5, metalness: .6, roughness: .3 })); body.rotation.x = Math.PI / 2; g.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.42, .04, 6, 6), M({ color: '#e2b043', metalness: .8, roughness: .3 })); rim.rotation.z = Math.PI / 6; g.add(rim);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + Math.PI / 6; const b = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), M({ color: '#fff1b8', metalness: .8 })); b.position.set(Math.cos(a) * .34, Math.sin(a) * .34, .06); g.add(b); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(64, 64, c => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(80,255,230,.9)'); r.addColorStop(1, 'rgba(80,255,230,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.setScalar(2.4); g.add(glow);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.08, .3, 6, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#5fffe6', transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide })); glint(g, .7, .7); beam.position.y = 2.6; g.add(beam);
  return g;
}

// One box per item, in the item's own turn: from its walls that stand on the ground (at least 1 m tall and 1 m square of floor),
// or from everything for fences and the parked truck and trailer, or a set size for the water tower legs and the sheep wagon.
const _sv = new THREE.Vector3(), _sb = new THREE.Box3();
function solidOf(c, mode) { c.updateWorldMatrix(true, true); const e = c.matrixWorld.elements; let ax = e[0], az = e[2]; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al; const bx = -az, bz = ax;
  const ox = e[12], oy = e[13], oz = e[14];
  if (c.userData.solidBox) { const [hu, hv] = c.userData.solidBox; const sc = al; return { x: ox, z: oz, ax, az, bx, bz, hu: hu * sc, hv: hv * sc, top: oy + 12 }; }
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, top = -1e9, n = 0;
  c.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return; for (let q = o; q && q !== c.parent; q = q.parent) if (!q.visible) return; const g = o.geometry; if (!g) return; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (!isFinite(b.min.x)) return;
    let mu0 = 1e9, mu1 = -1e9, mv0 = 1e9, mv1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let k = 0; k < 8; k++) { _sv.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld);
      const dx = _sv.x - ox, dz = _sv.z - oz, u = dx * ax + dz * az, v = dx * bx + dz * bz; mu0 = Math.min(mu0, u); mu1 = Math.max(mu1, u); mv0 = Math.min(mv0, v); mv1 = Math.max(mv1, v); y0 = Math.min(y0, _sv.y); y1 = Math.max(y1, _sv.y); }
    if (mode !== 'all' && (y0 - oy > 1.2 || y1 - y0 < 1 || (mu1 - mu0) * (mv1 - mv0) < 1 || (mu1 - mu0) > 60 || (mv1 - mv0) > 60)) return;
    u0 = Math.min(u0, mu0); u1 = Math.max(u1, mu1); v0 = Math.min(v0, mv0); v1 = Math.max(v1, mv1); top = Math.max(top, y1); n++; });
  if (!n) return null; const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  return { x: ox + ax * cu + bx * cv, z: oz + az * cu + bz * cv, ax, az, bx, bz, hu: (u1 - u0) / 2, hv: (v1 - v0) / 2, top }; }
function buildSolids(scene) { const out = [];
  const add = (c, mode) => { if (!c || c.userData.soft) return; const s = solidOf(c, mode); if (s && s.hu > .05 && s.hv > .05) { s.r = Math.hypot(s.hu, s.hv); out.push(s); } };
  for (const root of scene.children) {
    if (root.userData.town || root.userData.solidParts) { for (const c of root.children) add(c, c.userData.solid || (c.userData.solidBox ? 'box' : 'auto')); }
    else if (root.userData.solid || root.userData.solidBox) add(root, root.userData.solid || 'box'); }
  return out; }

// Speed (Michael, Dec 21: check speed on the iPhone 16 Pro): Gerlach is built from about 340 small pieces, each its own draw
// (and again for its shadow), so the start line was the slowest spot of every run. Pieces that never move are joined into one
// mesh per material. Windows and signs keep their own materials, so lights still come on; Jalisco's and anything that
// moves, swaps or uses LOD stays as it is.
const matKey = m => { const u = t => t ? t.uuid : '-', c = x => x && x.getHexString ? x.getHexString() : '-';
  return [m.type, c(m.color), c(m.emissive), m.emissiveIntensity, u(m.map), u(m.emissiveMap), u(m.bumpMap), m.bumpScale, u(m.normalMap), u(m.alphaMap), m.roughness, m.metalness, m.transparent, m.opacity, m.side, m.flatShading, m.alphaTest, m.depthWrite, m.depthTest, m.vertexColors, m.toneMapped, m.polygonOffset, m.polygonOffsetFactor, m.fog, m.wireframe, String(m.onBeforeCompile).length].join('|'); };
function mergeTown(root, keepMats = new Set()) { if (!root) return; root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(); const bins = new Map(), drop = [];
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.morphTargetInfluences || !o.geometry?.attributes?.position) return;
    for (let q = o; q && q !== root; q = q.parent) if (q.userData.keep || q.isLOD || !q.visible) return;
    const gg = o.geometry, at = Object.keys(gg.attributes).sort().join(',') + (gg.index ? '|i' : '|n');
    if (keepMats.has(o.material)) return;   // windows that light up at night keep their own material
    const key = matKey(o.material) + '|' + at + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + '|' + o.renderOrder;
    if (!bins.has(key)) bins.set(key, []); bins.get(key).push(o); });
  for (const list of bins.values()) { if (list.length < 2) continue;
    const geos = list.map(o => { const g = o.geometry.clone(); for (const k of Object.keys(g.morphAttributes || {})) delete g.morphAttributes[k]; g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); return g; });
    const m = mergeGeometries(geos, false); geos.forEach(g => g.dispose()); if (!m) continue;
    const o0 = list[0], mm = new THREE.Mesh(m, o0.material); mm.castShadow = o0.castShadow; mm.receiveShadow = o0.receiveShadow; mm.renderOrder = o0.renderOrder; mm.userData.merged = list.length;
    root.add(mm); drop.push(...list); }
  for (const o of drop) o.parent?.remove(o); }


// ---------- the boost: a gold lauburu medallion (Michael, Batch 17) ----------
// The lauburu drawn the classic way, from compass arcs on a square: each of the four heads is a large half circle and two half
// circles of half its radius, so every edge is a true arc. The heads turn like the Basque lauburu (opposite the turn of the
// Nazi hooked cross), checked by eye against the traditional form. Gold, raised and beveled, over a red enamel field with a
// thin white ring and a green band inside the gold rim: the colors of the Basque flag.
export function lauburuShapes(r) { const out = [];
  for (let k = 0; k < 4; k++) { const sh = new THREE.Shape(), c = Math.cos(k * Math.PI / 2), sn = Math.sin(k * Math.PI / 2), P = [];
    // one head along +x from the center O to A = (2r, 0): the big upper half circle O->A, the small lower half circle A->M, the small upper half circle M->O
    const arc = (cx, cy, rr, a0, a1, n, i0, i1) => { for (let i = i0; i <= i1; i++) { const a = a0 + (a1 - a0) * i / n; P.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); } };
    arc(r, 0, r, Math.PI, 0, 48, 0, 48); arc(1.5 * r, 0, r / 2, 0, -Math.PI, 28, 1, 28); arc(.5 * r, 0, r / 2, 0, Math.PI, 28, 1, 27);   // each join point once, so the bevel runs smooth
    const Q = P.map(([x, y]) => [x * c - y * sn, x * sn + y * c]); sh.moveTo(...Q[0]); for (let i = 1; i < Q.length; i++) sh.lineTo(...Q[i]); out.push(sh); }
  return out; }
let _lauG = null;
export function buildLauburu(scale = 1) {
  if (!_lauG) {   // polished gold (Batch 18): it mirrors a small painted desert sky of its own, so it shines with real highlights in any light
    const env = canvasTex(512, 256, (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9fc3ea'); g.addColorStop(.42, '#f4f1e6'); g.addColorStop(.5, '#fff8e8'); g.addColorStop(.56, '#9a7a56'); g.addColorStop(1, '#2a2018'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const sun = c.createRadialGradient(W * .3, H * .22, 0, W * .3, H * .22, 46); sun.addColorStop(0, 'rgba(255,255,255,1)'); sun.addColorStop(.3, 'rgba(255,250,235,.9)'); sun.addColorStop(1, 'rgba(255,250,235,0)'); c.fillStyle = sun; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(W * .62, H * .3, W * .12, 6); c.fillRect(W * .05, H * .36, W * .08, 4); });   // a sun and two soft bright streaks give the edges something to catch
    env.mapping = THREE.EquirectangularReflectionMapping;
    const gold = new THREE.MeshStandardMaterial({ color: '#f6b93c', metalness: 1, roughness: .18, envMap: env, envMapIntensity: 1.2, emissive: '#5a3a08', emissiveIntensity: .18 }),
      goldDk = new THREE.MeshStandardMaterial({ color: '#d89a2e', metalness: 1, roughness: .28, envMap: env, envMapIntensity: 1, emissive: '#3e2806', emissiveIntensity: .15 }),
      red = new THREE.MeshStandardMaterial({ color: '#d52b1e', roughness: .25, metalness: 0, envMap: env, envMapIntensity: .35, emissive: '#7a140c', emissiveIntensity: .5 }),
      white = new THREE.MeshStandardMaterial({ color: '#f6f4ee', roughness: .25, envMap: env, envMapIntensity: .3, emissive: '#8a8a84', emissiveIntensity: .4 }),
      green = new THREE.MeshStandardMaterial({ color: '#009b48', roughness: .25, metalness: 0, envMap: env, envMapIntensity: .35, emissive: '#005a28', emissiveIntensity: .5 });
    const R = .5, face = [];
    const body = new THREE.CylinderGeometry(R, R, .07, 96); body.rotateX(Math.PI / 2);
    const rim = new THREE.TorusGeometry(R - .014, .034, 24, 140);
    const ring = (r0, r1, z) => { const g = new THREE.RingGeometry(r0, r1, 120); g.translate(0, 0, z); return g; };
    const field = new THREE.CircleGeometry(.392, 120); field.translate(0, 0, .0362);
    const bev = { depth: .02, bevelEnabled: true, bevelThickness: .016, bevelSize: .009, bevelSegments: 6, curveSegments: 1 };   // rounder, deeper bevels catch the light
    const heads = mergeGeometries(lauburuShapes(.17).map(sh => new THREE.ExtrudeGeometry(sh, bev))); heads.translate(0, 0, .036); heads.computeVertexNormals();
    _lauG = { gold, goldDk, red, white, green, body, rim, field, heads, gRing: ring(.425, .462, .0364), wRing: ring(.392, .407, .0364), gIn: ring(.407, .425, .0363), gOut: ring(.462, R, .0363) }; }
  const G = _lauG, g = new THREE.Group(); g.name = 'lauburu';
  const add = (geo, m, back) => { const o = new THREE.Mesh(geo, m); if (back) o.rotation.y = Math.PI; o.castShadow = !back; g.add(o); return o; };
  add(G.body, G.goldDk); add(G.rim, G.gold);
  for (const b of [false, true]) { add(G.field, G.red, b); add(G.wRing, G.white, b); add(G.gIn, G.gold, b); add(G.gRing, G.green, b); add(G.gOut, G.gold, b); add(G.heads, G.gold, b); }   // the same face on both sides, reading true from either
  g.scale.setScalar(scale); return g; }
