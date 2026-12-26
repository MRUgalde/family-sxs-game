// Meshy models (made for Aurrera!, Dec 21): the General, Barrett, the wildlife, trees, rocks, landmarks and roadside pieces.
// Each file is one mesh with one textured material. They load in the background; anything that hasn't loaded
// (or fails) keeps the game's own hand-built version, so a slow connection never stops a run.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// head = which way the animal's head points in the file (x, z); the game wants heads at -z.
// fit = which size to set: 'len' (longest flat side), 'h' (height). size in meters.
// can-sized things on the road need no bigger pictures than a hand's width of screen (Dec 26, phone memory)
const FAR_TEX = { normalMap: 512, roughnessMap: 512 }, SMALL_TEX = { map: 512, normalMap: 512, roughnessMap: 512 };   /* SMALL: animals seen from the road or across a pasture */
const AH_TEX = { map: 512, emissiveMap: 512, normalMap: 256, roughnessMap: 256 };
const CFG = {
  // Michael's approved, cleaned-up aspens (Dec 21, ledger B07): a single tree and a clump, each in summer green, fall gold and winter bare.
  // Only the sets the phone's season needs are fetched (see aspenSets below).
  ...Object.fromEntries(['single', 'clump'].flatMap(k => ['summer', 'fall', 'winter'].map(s => ['aspen2/' + k + '-' + s, { fit: 'h', size: 1, metal: 0, aspen2: true, lazy: true }]))),
  general: { yaw: -Math.PI / 2, raw: true },
  barrett: { head: [-.3, .95], fit: 'len', size: 1.1 },
  cattle: { head: [0, 1], fit: 'len', size: 2.3 }, horse: { head: [0, 1], fit: 'len', size: 2.2 }, blackhorse: { head: [0, 1], fit: 'len', size: 2.2 },
  burro: { head: [-.45, .9], fit: 'len', size: 1.8 }, muledeer: { head: [1, 0], fit: 'len', size: 1.9 }, pronghorn: { head: [0, 1], fit: 'len', size: 1.4 },
  coyote: { head: [.55, .85], fit: 'len', size: 1.2 }, jackrabbit: { head: [.8, .6], fit: 'h', size: .55 }, jackalope: { head: [0, 1], fit: 'h', size: .6 },
  rattlesnake: { head: [0, 1], fit: 'len', size: .5 },
  aspen: { fit: 'h', size: 1, metal: 0, tex: { normalMap: 512, roughnessMap: 512 } }, juniper: { fit: 'h', size: 1, metal: 0 }, mahogany: { fit: 'h', size: 1, metal: 0 },
  outcrop: { fit: 'len', size: 1, metal: 0 }, rimrock: { fit: 'len', size: 1, metal: 0 },
  watertower: { fit: 'h', size: 12, tex: { normalMap: 512, roughnessMap: 512 } }, jaliscos: { fit: 'len', size: 12, lazy: 'old' }, jaliscos3: { scene: true, tex: { normalMap: 512, roughnessMap: 512 } },   /* Michael's approved Jalisco's building (Dec 21), sized in the game */ empirestore: { fit: 'len', size: 25 }, countryhearth: { fit: 'len', size: 14 }, stockadecabin: { fit: 'len', size: 5 },
  'riders/michael': { head: [0, 1], fit: 'h', size: 1.32, metal: 0 }, 'riders/irene': { head: [0, 1], fit: 'h', size: 1.32, metal: 0 }, 'riders/payton': { head: [0, 1], fit: 'h', size: 1.32, metal: 0 }, 'riders/landon': { head: [0, 1], fit: 'h', size: 1.32, metal: 0 },
  'vehicles/truck': { head: [-1, 0], fit: 'len', size: 6.75, tex: { normalMap: 1024 } }, 'vehicles/expedition': { head: [0, 1], fit: 'len', size: 5.0, lazy: true }, 'vehicles/trailer': { scene: true, tex: { normalMap: 512, roughnessMap: 512 } },
  'props/arrowhead-white': { fit: 'len', size: .6, metal: 0, tex: AH_TEX }, 'props/arrowhead-red': { fit: 'len', size: .6, metal: 0, tex: AH_TEX }, 'props/arrowhead-dark': { fit: 'len', size: .6, metal: 0, tex: AH_TEX },
  'barrett-standing': { head: [0, 1], fit: 'len', size: 1.46 },
  'scenery/high-rock-hilton': { scene: true },
  'scenery/stockade-cabin': { scene: true }, 'scenery/stockade-shed': { scene: true },   // Stockade finish buildings (Meshy, Dec 22), real size   // the Little High Rock Hilton (Meshy, Dec 22), real size, door toward +z
  'willows/willow-young': { scene: true }, 'willows/willow-tall': { scene: true }, 'willows/willow-wide': { scene: true },   // Red Mountain finish (Meshy, Dec 22), real size in meters
  // ranch and valley pieces (Meshy, Dec 22): loaded only when the drive that uses them starts. Real-size buildings; animals front toward +z in the file
  'scenery/ranch-house': { scene: true, lazy: true }, 'scenery/ranch-barn': { scene: true, lazy: true }, 'scenery/ranch-garage': { scene: true, lazy: true },
  bison: { head: [0, 1], fit: 'len', size: 2.9, lazy: true, tex: SMALL_TEX }, elk: { head: [0, 1], fit: 'len', size: 2.4, lazy: true, tex: SMALL_TEX }, wolf: { head: [0, 1], fit: 'len', size: 1.55, lazy: true, tex: SMALL_TEX },
  'highland-cow': { head: [0, 1], fit: 'len', size: 2.1, lazy: true, tex: SMALL_TEX }, 'highland-calf': { head: [0, 1], fit: 'len', size: 1.15, lazy: true, tex: SMALL_TEX },
  brownbear: { head: [0, 1], fit: 'len', size: 2.1, lazy: true, tex: SMALL_TEX }, bearcub: { head: [0, 1], fit: 'len', size: 1, lazy: true, tex: SMALL_TEX },
  // still props for the ranch (Michael's own Meshy downloads, Dec 24, Batch 14), cut down to about 20k triangles for the phones
  'scenery/hen': { head: [0, 1], fit: 'h', size: .42, lazy: true, tex: SMALL_TEX }, 'scenery/horse-standing': { head: [0, 1], fit: 'len', size: 2.3, lazy: true, tex: SMALL_TEX },
  fence: { fit: 'len', size: 6 }, cattleguard: { fit: 'len', size: 5 }, sheepwagon: { fit: 'len', size: 4 }, stoneboys: { fit: 'h', size: 2 },
  // the five approved stone boys (Dec 21, ledger B10): two stand either side of every Nevada finish (Batch 22). Fetched per run.
  ...Object.fromEntries(['capped', 'lumpy', 'squat', 'tall', 'tapered'].map(k => ['stoneboys2/stoneboy-' + k, { fit: 'h', size: 1, metal: 0, lazy: 'fin', tex: { normalMap: 512, roughnessMap: 0 } }])),
};
const store = {};
const params = new URLSearchParams(location.search);
// the season the phone is in (or the test page's ?season=), how far through it (0 to 1), and which aspen sets that needs up front:
// spring and summer use the green tree; fall mixes green, gold and bare as it goes; winter is bare
const _now = new Date(), _mo = _now.getMonth(), _ps = params.get('season');
export const aspenSeasonNow = ['winter', 'spring', 'summer', 'fall'].includes(_ps) ? _ps : (_mo === 11 || _mo < 2 ? 'winter' : _mo < 5 ? 'spring' : _mo < 8 ? 'summer' : 'fall');
export const aspenProgress = params.has('sp') ? +params.get('sp') : _ps ? .5 : (() => { const st = { winter: [11, 0], spring: [2, 0], summer: [5, 0], fall: [8, 0] }[aspenSeasonNow][0]; let m = _mo - st; if (m < 0) m += 12; return Math.min(1, (m * 30.4 + _now.getDate()) / 91); })();
const ASPEN_SETS = aspenSeasonNow === 'fall' ? ['summer', 'fall', 'winter'] : aspenSeasonNow === 'winter' ? ['winter'] : ['summer'];
const OFF = params.get('models') === 'off';
const base = new URL('../models/', import.meta.url);

// smaller pictures where they can't be seen up close (Dec 26, phone memory): a size per kind of map, 0 = leave that map out
function slim(mat, rule) { if (!rule || !mat) return; for (const k in rule) { const t = mat[k]; if (!t) continue; const m = rule[k];
    if (!m) { if (k === 'roughnessMap' && mat.metalnessMap === t) mat.metalnessMap = null; mat[k] = null; continue; }
    const im = t.image, big = Math.max(im?.width || 0, im?.height || 0); if (!big || big <= m) continue; const f = m / big, cv = document.createElement('canvas'); cv.width = Math.round(im.width * f); cv.height = Math.round(im.height * f); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    const nt = t.clone(); nt.image = cv; nt.needsUpdate = true; t.dispose(); for (const j of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (mat[j] === t) mat[j] = nt; }
  mat.needsUpdate = true; }
// the last run's own models (animals, the ranch's vehicles and horses) keep their color pictures, with smaller bump pictures (Dec 26, phone memory)
function prep(name, gltf, lo, mid = null) { const rule = CFG[name]?.tex || (CFG[name]?.lazy === true && !CFG[name].aspen2 ? FAR_TEX : null); if (rule) gltf.scene.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => slim(m, rule)); });
  let src = null; gltf.scene.traverse(o => { if (o.isMesh && !src) src = o; }); if (!src) return null;
  const c = CFG[name], geo = src.geometry.clone(); src.updateWorldMatrix(true, false); geo.applyMatrix4(src.matrixWorld); if (lo) lo.applyMatrix4(src.matrixWorld); if (mid) mid.applyMatrix4(src.matrixWorld);
  const mat = src.material; mat.side = THREE.DoubleSide; mat.shadowSide = THREE.FrontSide;
  if (c.metal !== undefined) mat.metalness = c.metal; else mat.metalness = Math.min(mat.metalness, .25);
  mat.roughness = Math.max(mat.roughness, .55);
  for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (mat[k]) mat[k].anisotropy = 4;
  if (c.raw) { geo.rotateY(c.yaw); return { geo, mat, raw: true }; }
  const both = f => { f(geo); if (lo) f(lo); if (mid) f(mid); };
  if (c.head) both(g => g.rotateY(Math.PI - Math.atan2(c.head[0], c.head[1])));
  geo.computeBoundingBox(); let b = geo.boundingBox; const s = b.getSize(new THREE.Vector3());
  const k = (c.fit === 'h' ? s.y : Math.max(s.x, s.z)) || 1;
  /* each shape sits on its own base: the lighter aspen shapes come centred on their middle, so moving them by the full shape's box
     left them half a tree too low past 30 m (found Dec 26) */
  both(g => { let bb = b; if (g !== geo) { g.computeBoundingBox(); bb = g.boundingBox; } g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.scale(c.size / k, c.size / k, c.size / k); g.computeBoundingBox(); g.computeBoundingSphere(); });
  return { geo, lo: lo || null, mid: mid || null, mat, size: geo.boundingBox.getSize(new THREE.Vector3()) };
}

const loader = new GLTFLoader();
// a lighter copy (about a fifth of the triangles) for trees and rocks seen from farther away
const LO = new Set(['juniper', 'mahogany', 'rimrock', 'outcrop', 'aspen', 'aspen2/single-summer', 'aspen2/single-fall', 'aspen2/clump-summer', 'aspen2/clump-fall']);
function loGeo(buf) { const dv = new DataView(buf), nv = dv.getUint32(0, true), ni = dv.getUint32(4, true); const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, 8, nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(buf, 8 + nv * 12, nv * 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, 8 + nv * 24, nv * 2), 2)); if (ni) g.setIndex(new THREE.BufferAttribute(nv > 65535 ? new Uint32Array(buf, 8 + nv * 32, ni) : new Uint16Array(buf, 8 + nv * 32, ni), 1)); return g; }
// a middle copy of the approved aspens (about a third of the triangles) for 30 to 70 m, so a grove you drive through costs far less (Dec 25)
const MID = new Set(['aspen2/single-summer', 'aspen2/single-fall', 'aspen2/clump-summer', 'aspen2/clump-fall']);
function loadOne(name) {
  const mid = MID.has(name) ? fetch(new URL('mid/' + name + '.bin', base).href).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && loGeo(b)).catch(() => null) : Promise.resolve(null);
  const lo = LO.has(name) ? fetch(new URL('lo/' + name + '.bin', base).href).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && loGeo(b)).catch(() => null) : Promise.resolve(null);
  return Promise.all([loader.loadAsync(new URL(name + '.glb', base).href), lo, mid]).then(([g, l, md]) => { { const rule = CFG[name].tex || (CFG[name].lazy === true && !CFG[name].aspen2 ? FAR_TEX : null); if (CFG[name].scene && rule) g.scene.traverse(o => { if (o.isMesh) [].concat(o.material).forEach(m => slim(m, rule)); }); } if (CFG[name].scene) { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.side = THREE.DoubleSide; o.material.metalness = Math.min(o.material.metalness, .3); } }); store[name] = { scene: g.scene }; return; } const p = prep(name, g, l, md); if (p) store[name] = p; }).catch(e => console.warn('model', name, e?.message || e));
}
// the General and Barrett first (every run), then the rest
export const ready = OFF ? Promise.resolve() : loadOne('general').then(() => loadOne('barrett')).then(() => Promise.all(['michael', 'irene', 'payton', 'landon'].map(n => loadOne('riders/' + n)))).then(() => Promise.all(Object.keys(CFG).filter(n => !store[n] && !CFG[n].lazy && (!CFG[n].aspen2 || ASPEN_SETS.some(k => n.endsWith('-' + k))) && n !== 'general' && n !== 'barrett' && !n.startsWith('riders/')).map(loadOne)));
let done = false; ready.then(() => { done = true; });
export const isReady = () => done;
// the models only one drive needs, fetched when it starts (never longer than ms)
// the aspens load only for the run and season that show them (Granite, the ranch drive), not at start-up: six of them held about 100 MB of pictures on every run (Dec 25)
export function loadLazy(ms = 20000) { const p = Promise.all(Object.keys(CFG).filter(n => CFG[n].lazy === true && !CFG[n].aspen2 && !store[n]).map(loadOne)); return Promise.race([p, new Promise(r => setTimeout(r, ms))]); }
// wait for the models, but never longer than ms
export function waitReady(ms = 8000) { return Promise.race([ready, new Promise(r => setTimeout(r, ms))]); }
export const has = n => !!store[n];
// fetch one model now if it isn't loaded yet (another season's aspens, when Test drive switches season)
const pending = {};
export function need(n) { if (OFF || !CFG[n]) return Promise.resolve(null); if (store[n]) return Promise.resolve(store[n]); return pending[n] || (pending[n] = loadOne(n).then(() => store[n] || null).catch(() => null)); }
export const get = n => store[n] || null;
// a whole file (several parts that move, like the trailer and its ramp door), in the file's own units
export const scene = n => store[n]?.scene ? store[n].scene.clone(true) : null;
// a mesh of the model, base on the ground at the origin, head toward -z, scaled to `size` meters (or the default)
export function mesh(n, size) { const p = store[n]; if (!p) return null; const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; m.receiveShadow = true;
  if (size) { const c = CFG[n]; const k = size / (c.fit === 'h' ? p.size.y : Math.max(p.size.x, p.size.z)); m.scale.setScalar(k); } m.userData.model = n; return m; }
// the same, as a level-of-detail object: full detail up close, the lighter copy past `far` meters (if there is one)
export function lod(n, size, far = 80) { const m = mesh(n, size); if (!m) return null; const p = store[n]; if (!p.lo) return m;
  const l = new THREE.LOD(); l.scale.copy(m.scale); m.scale.set(1, 1, 1); m.userData.model = null; const lm = new THREE.Mesh(p.lo, p.mat); lm.receiveShadow = true;
  l.addLevel(m, 0); l.addLevel(lm, far); l.userData.model = n; return l; }
// size of the model at a given fit size
export function dims(n, size) { const p = store[n]; if (!p) return null; const c = CFG[n]; const k = size ? size / (c.fit === 'h' ? p.size.y : Math.max(p.size.x, p.size.z)) : 1; return p.size.clone().multiplyScalar(k); }
