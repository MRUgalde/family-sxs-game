// Granite Mountain's quaking aspens (from Michael's photos): white trunks with black eye scars,
// bright green leaves that flutter in the wind, groves along the creeks, by the campfire, and leaning over the road.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, canvasTex, shrubs, SO, shadowOnly } from './world.js?v=20261227-0955';
import * as MD from './models.js?v=20261227-0955';

const barkTex = () => canvasTex(128, 512, g => {
  g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, 128, 512);
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,250' : '150,150,140'},.12)`; g.fillRect(Math.random() * 128, Math.random() * 512, 3 + Math.random() * 12, 1 + Math.random() * 2); }
  for (let k = 0; k < 26; k++) { const x = Math.random() * 128, y = Math.random() * 470, w = 6 + Math.random() * 16; g.fillStyle = '#26221e';      // the black "eyes" where branches fell
    g.beginPath(); g.ellipse(x, y, w, 2 + Math.random() * 4, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - w * .4, y); g.lineTo(x, y + 6 + Math.random() * 8); g.lineTo(x + w * .4, y); g.fill(); }
  const gr = g.createLinearGradient(0, 512, 0, 400); gr.addColorStop(0, 'rgba(40,34,28,.95)'); gr.addColorStop(1, 'rgba(40,34,28,0)'); g.fillStyle = gr; g.fillRect(0, 400, 128, 112);
});

// spots: [{ x, z, r, n, lean: { x, z, a } }]; offRoad(x, z) says if a trunk can stand there
// stand-ins drawn only into the shadow map (the game shows them just while the shadow map is drawn)
export { SO };
const FAR_A = globalThis.__farA || 220, FAR_DIM = globalThis.__farDim || .88;   /* Dec 27: past this a grove draws its tiny copy, about 320 triangles a tree */
export function buildAspens(scene, ground, spots, rnd, offRoad, nearRoad = null, opts = {}) {
  const trees = [];
  for (const [si, sp] of spots.entries()) for (let k = 0, tries = 0; k < sp.n && tries < sp.n * 6; tries++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * sp.r, x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d;
    if (!offRoad(x, z, !!sp.lean)) continue;
    const h = 6.5 + rnd() * 6, lean = sp.lean ? sp.lean.a * (.6 + rnd() * .6) : (rnd() - .5) * .12;
    const ldir = sp.lean ? Math.atan2(sp.lean.x - x, sp.lean.z - z) : rnd() * 6.283;
    trees.push({ x, z, y: ground(x, z), h, r: .1 + rnd() * .1, lean, ldir, si, leanSpot: !!sp.lean }); k++; }
  // Meshy aspens (Dec 21) stand in for most trees; the ones leaning over the creek road and the six with sheepherder carvings keep
  // the hand-built white trunks, so the carvings sit on real bark. Every random draw below stays the same either way.
  if (MD.has('aspen')) { const carve = new Set(); if (nearRoad) { const picks = trees.filter(t => { const d = nearRoad(t.x, t.z); return d > 4.5 && d < 11 && Math.abs(t.lean) < .3; }); const st = Math.max(1, Math.floor(picks.length / 6)); for (let k = 0; k < picks.length && carve.size < 6; k += st) carve.add(picks[k]); }
    // Batch 24: one more hand-built trunk near the road, straight and thick enough, for Michael's real "MU + IU" carving (ledger B05)
    if (nearRoad && opts.muiu) { const ok = t => !carve.has(t) && !t.leanSpot && Math.abs(t.lean) < .12 && (offRoad ? offRoad(t.x, t.z) : true) && (typeof opts.muiu !== 'function' || opts.muiu(t.x, t.z)) && nearRoad(t.x, t.z) > 4 && nearRoad(t.x, t.z) < 11;
      const mu = trees.filter(ok).sort((a, b) => b.r - a.r)[0]; if (mu) { carve.add(mu); mu.muiu = true; mu.r = Math.max(mu.r, .22); } }   /* Dec 27: an old, thick aspen, so the carving can face the trail at full size */
    for (const t of trees) t.model = !t.leanSpot && !carve.has(t); }
  const group = new THREE.Group(); group.userData.aspens = true; scene.add(group);
  const tmp = new THREE.Object3D(), q = new THREE.Quaternion(), axis = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), col = new THREE.Color();
  const tiltQ = t => { axis.set(Math.cos(t.ldir), 0, -Math.sin(t.ldir)); return q.setFromAxisAngle(axis, t.lean); };
  // trunks
  const tg = new THREE.CylinderGeometry(.8, 1, 1, 9, 1, true); tg.translate(0, .5, 0);
  const trunks = new THREE.InstancedMesh(tg, M({ map: barkTex(), roughness: .8 }), trees.length + 12); trunks.castShadow = true;
  trees.forEach((t, i) => { tmp.position.set(t.x, t.y - .2, t.z); tmp.quaternion.copy(tiltQ(t)); tmp.scale.set(t.r, t.h * .92, t.r); if (t.model) tmp.scale.setScalar(0); tmp.updateMatrix(); trunks.setMatrixAt(i, tmp.matrix); });
  // a few fallen trunks propped at a slant, like the grove photo
  let fi = trees.length; for (let k = 0; k < 12 && trees.length; k++) { const t = trees[Math.floor(rnd() * trees.length)]; if (t.leanUsed) continue; const a = rnd() * 6.283;
    const x = t.x + Math.cos(a) * 2.5, z = t.z + Math.sin(a) * 2.5; if (!offRoad(x, z, false)) continue; tmp.position.set(x, ground(x, z) - .1, z); axis.set(Math.cos(a), 0, -Math.sin(a));
    const tl = 1.05 + rnd() * .35, ln = 7 + rnd() * 4; tmp.quaternion.setFromAxisAngle(axis, tl); tmp.scale.set(.13, ln, .13);
    let clear = true; for (const f of [.35, .7, 1]) { const r = ln * Math.sin(tl) * f; if (!offRoad(x + Math.sin(a) * r, z + Math.cos(a) * r, false)) clear = false; }   // a fallen trunk never lies across the road (Batch 2)
    if (!clear) continue; tmp.updateMatrix(); trunks.setMatrixAt(fi++, tmp.matrix); }
  trunks.count = fi; group.add(trunks);
  // leaves: small round cards in a loose crown, each fluttering on its stem
  const LPT = 170, lg = new THREE.CircleGeometry(.24, 5); lg.translate(0, .22, 0);
  const lm = M({ color: '#ffffff', roughness: .55, side: THREE.DoubleSide });
  const uT = { value: 0 };
  lm.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      float lph = float(gl_InstanceID) * 2.399; float la = sin(uT * 9.0 + lph) * .75 + sin(uT * 3.1 + lph * .5) * .35;
      mat2 lr = mat2(cos(la), -sin(la), sin(la), cos(la)); objectNormal.xz = lr * objectNormal.xz;`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.xz = lr * transformed.xz;'); };
  const leaves = new THREE.InstancedMesh(lg, lm, trees.length * LPT); leaves.castShadow = true; let li = 0;
  const greens = ['#7fbf3a', '#93cc45', '#6aa832', '#a7d65a', '#86c23f'];
  for (const t of trees) { tiltQ(t); const cy = t.h * .72, ry = t.h * .27, rx = .8 + t.h * .12;
    for (let k = 0; k < LPT; k++) { const a = rnd() * 6.283, u = rnd() * 2 - 1, rr = .45 + .55 * Math.cbrt(rnd());
      v.set(Math.cos(a) * Math.sqrt(1 - u * u) * rx * rr, cy + u * ry * rr, Math.sin(a) * Math.sqrt(1 - u * u) * rx * rr).applyQuaternion(q);
      tmp.position.set(t.x + v.x, t.y + v.y, t.z + v.z); tmp.rotation.set((rnd() - .5) * 1.6, rnd() * 6.283, (rnd() - .5) * 1.6); tmp.scale.setScalar(.8 + rnd() * .5); tmp.updateMatrix();
      col.set(greens[Math.floor(rnd() * greens.length)]); col.offsetHSL(0, 0, (rnd() - .5) * .08); if (t.model) continue; leaves.setMatrixAt(li, tmp.matrix); leaves.setColorAt(li, col); li++; } }
  leaves.count = li; group.add(leaves);
  // the Meshy aspens, one instanced batch per grove so groves out of view are skipped; they sway, turn gold in fall and go bare in winter
  const seasonU = { value: 0 }; const mt = trees.filter(t => t.model);
  // Michael's approved aspens (Dec 21, ledger B07): a single tree and a clump per grove, in the real season from the phone's date.
  // Spring: the green tree with fresh, light leaves. Summer: full green. Fall: early fall still part green, then gold, then thinning to
  // bare as it ends, with gold leaves on the ground. Winter: bare white trunks. opts.gold keeps a set of trees gold all year (the ranch drive).
  const A2 = globalThis.__noA2 ? false : ['summer', 'fall', 'winter'].some(v => MD.has('aspen2/single-' + v) && MD.has('aspen2/clump-' + v));
  const a2 = { lods: [], mats: {}, built: null };
  const a2Mat = (P, key, spring, dim = 1) => a2.mats[key] || (a2.mats[key] = (() => { const m = P.mat.clone(); m.side = THREE.DoubleSide; m.alphaTest = .4; if (dim !== 1) m.color.multiplyScalar(dim);
    m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = float(gl_InstanceID) * 1.7; float hh = max(position.y - .3, 0.); transformed.x += sin(uT * 1.3 + ph) * hh * hh * .04; transformed.z += cos(uT * 1.1 + ph) * hh * hh * .03;`);
      if (spring) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 cc = diffuseColor.rgb; float leaf = step(cc.b * 1.25, cc.g) * step(cc.r * .7, cc.g); diffuseColor.rgb = mix(cc, mix(cc, vec3(.62, .86, .36), .45) * 1.12, leaf); }`); };
    m.customProgramCacheKey = () => 'aspen2' + (spring ? 's' : ''); return m; })());
  const hash = t => { const v = Math.sin(t.x * 12.9898 + t.z * 78.233) * 43758.5453; return v - Math.floor(v); };
  const buildA2 = (season, prog) => { for (const l of a2.lods) group.remove(l); a2.lods = []; a2.built = season;
    const want = t => { if (opts.gold) return 'fall'; if (season === 'winter') return 'winter'; if (season !== 'fall') return 'summer'; const h = hash(t);
      return h < .5 - prog * .8 ? 'summer' : h > 1 - Math.max(0, prog - .55) * .8 ? 'winter' : 'fall'; };
    const have = v => MD.has('aspen2/single-' + v) && MD.has('aspen2/clump-' + v);
    const groups = new Map(); mt.forEach((t, i) => { let v = want(t); if (!have(v)) { MD.need('aspen2/single-' + v).then(() => MD.need('aspen2/clump-' + v)).then(() => { if (a2.built === season) buildA2(season, prog); }); v = ['fall', 'summer', 'winter'].find(have); }
      const kind = i % 4 === 1 ? 'clump' : 'single', key = t.si + '|' + kind + '|' + v; if (!groups.has(key)) groups.set(key, { kind, v, list: [] }); groups.get(key).list.push(t); });
    for (const { kind, v, list } of groups.values()) { const P = MD.get('aspen2/' + kind + '-' + v); if (!P) continue; const spring = season === 'spring' && v === 'summer' && !opts.gold; const mat = a2Mat(P, kind + v + (spring ? 's' : ''), spring);
      const cx = list.reduce((a, t) => a + t.x, 0) / list.length, cz = list.reduce((a, t) => a + t.z, 0) / list.length, cy = list.reduce((a, t) => a + t.y, 0) / list.length;
      const lod = new THREE.LOD(); lod.position.set(cx, cy, cz); lod.userData.model = 'aspen';
      for (const [lvl, far, sh] of [['geo', 0, true], ['mid', 30, true], ['lo', 70, false], ['far', FAR_A, false]]) { const g2 = lvl === 'far' ? P.far : lvl === 'lo' ? P.lo : lvl === 'mid' ? (globalThis.__noMid ? null : P.mid) : P.geo; if (!g2) continue; const im = new THREE.InstancedMesh(g2, lvl === 'far' ? a2Mat(P, kind + v + (spring ? 's' : '') + 'f', spring, FAR_DIM) : mat, list.length); im.castShadow = sh; im.receiveShadow = true;
        list.forEach((t, i) => { tiltQ(t); tmp.position.set(t.x - cx, t.y - .15 - cy, t.z - cz); tmp.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(up, t.ldir * 3.1 + t.x)); const k = t.h * (kind === 'clump' ? 1.0 : 1.1) * (opts.scale || 1); tmp.scale.set(k * .85, k, k * .85); tmp.updateMatrix(); im.setMatrixAt(i, tmp.matrix); });
        im.computeBoundingSphere(); im.userData.cull = true;
        /* Dec 26, smoothness: up close the full tree is drawn, but its shadow comes from the lighter mid tree, drawn only into the shadow map,
           a third of the work for the shadow map. Groves past 30 m already show the mid tree. */
        if (lvl === 'geo' && P.mid && !globalThis.__fullAspenShadow) { im.castShadow = false; const sp = new THREE.InstancedMesh(P.mid, mat, list.length); for (let i = 0; i < list.length; i++) { im.getMatrixAt(i, tmp.matrix); sp.setMatrixAt(i, tmp.matrix); }
          sp.computeBoundingSphere(); im.add(shadowOnly(sp)); }
        lod.addLevel(im, far); }
      group.add(lod); a2.lods.push(lod); }
    if (litter) { litter.visible = !opts.gold && season === 'fall'; litter.count = Math.round(litterN * Math.min(1, .25 + prog)); } };
  // gold and orange leaves on the ground under the groves in fall (more as fall goes on)
  let litter = null, litterN = 0;
  if (A2 && mt.length && !opts.gold) { const lg = new THREE.PlaneGeometry(.16, .12); lg.rotateX(-Math.PI / 2); litter = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, side: THREE.DoubleSide }), mt.length * 40);
    const lc = new THREE.Color(), gold = ['#e8a21a', '#f2c21b', '#d8741a', '#c9a12a', '#e0862a'];
    let ls = 4421; const lr = () => (ls = ls * 16807 % 2147483647) / 2147483647;   // its own random numbers, so nothing else on the run moves
    for (const t of mt) for (let k = 0; k < 40; k++) { const a = lr() * 6.283, d = .4 + Math.sqrt(lr()) * 3.2, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (!offRoad(x, z, false)) continue;
      tmp.position.set(x, ground(x, z) + .03, z); tmp.rotation.set(0, lr() * 6.283, 0); tmp.scale.setScalar(.7 + lr() * .8); tmp.updateMatrix(); litter.setMatrixAt(litterN, tmp.matrix); lc.set(gold[litterN % 5]).offsetHSL(0, 0, (lr() - .5) * .1); litter.setColorAt(litterN, lc); litterN++; }
    litter.count = litterN; litter.visible = false; litter.receiveShadow = true; group.add(litter); }
  if (A2 && mt.length) buildA2(opts.gold ? 'fall' : MD.aspenSeasonNow, MD.aspenProgress);
  else if (mt.length) { const P = MD.get('aspen'); const mat = P.mat.clone(); mat.side = THREE.DoubleSide; mat.alphaTest = .4;
    mat.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.uniforms.uSeason = seasonU; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = float(gl_InstanceID) * 1.7; float hh = max(position.y - .25, 0.); transformed.x += sin(uT * 1.3 + ph) * hh * hh * .05; transformed.z += cos(uT * 1.1 + ph) * hh * hh * .035;`);
      sh.fragmentShader = 'uniform float uSeason;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec3 cc = diffuseColor.rgb; float leaf = step(cc.b * 1.25, cc.g) * step(cc.r * .7, cc.g) * smoothstep(.05, .2, (max(cc.r, max(cc.g, cc.b)) - min(cc.r, min(cc.g, cc.b))) / max(max(cc.r, max(cc.g, cc.b)), 1e-4));
          if (uSeason > 1.5 && leaf > .5) discard; float l = dot(cc, vec3(.3, .6, .1)); diffuseColor.rgb = mix(cc, vec3(1., .62, .08) * l * 1.9, leaf * step(.5, uSeason) * step(uSeason, 1.5)); }`); };
    mat.customProgramCacheKey = () => 'aspenSeason';
    const bySpot = new Map(); for (const t of mt) { if (!bySpot.has(t.si)) bySpot.set(t.si, []); bySpot.get(t.si).push(t); }
    for (const list of bySpot.values()) { const cx = list.reduce((a, t) => a + t.x, 0) / list.length, cz = list.reduce((a, t) => a + t.z, 0) / list.length, cy = list.reduce((a, t) => a + t.y, 0) / list.length;
      const lod = new THREE.LOD(); lod.position.set(cx, cy, cz); lod.userData.model = 'aspen';
      for (const [geo, far, sh] of [[P.geo, 0, true], [P.lo, 120, false]]) { if (!geo) continue; const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = sh; im.receiveShadow = true;
        list.forEach((t, i) => { tiltQ(t); tmp.position.set(t.x - cx, t.y - .15 - cy, t.z - cz); tmp.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(up, t.ldir * 3.1 + t.x)); const k = t.h * 1.08; tmp.scale.set(k * .8, k, k * .8); tmp.updateMatrix(); im.setMatrixAt(i, tmp.matrix); });
        im.computeBoundingSphere(); im.userData.cull = true; lod.addLevel(im, far); }
      group.add(lod); } }
  let flowerMesh = null;
  const setSeason = season => { if (flowerMesh) flowerMesh.visible = season === 'spring' || season === 'summer'; seasonU.value = season === 'winter' ? 2 : season === 'fall' ? 1 : 0; if (A2 && mt.length && !opts.gold && a2.built !== season) buildA2(season, season === MD.aspenSeasonNow ? MD.aspenProgress : .5);
    if (season === 'winter') leaves.visible = false; else if (season === 'fall') { const c = new THREE.Color(), gold = ['#f2c21b', '#e8a21a', '#f4d03a', '#d8741a', '#f2b632']; for (let i = 0; i < leaves.count; i++) { c.set(gold[i % 5]); leaves.setColorAt(i, c); } if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true; } };
  // green undergrowth and yellow wildflowers under the groves
  const bg = new THREE.IcosahedronGeometry(1, 1); const bush = new THREE.InstancedMesh(bg, M({ color: '#ffffff', roughness: 1, flatShading: true }), spots.length * 26); let bi = 0;
  const gg = new THREE.ConeGeometry(.35, .7, 5); gg.translate(0, .3, 0); const grass = new THREE.InstancedMesh(gg, M({ color: '#ffffff', roughness: 1, flatShading: true }), spots.length * 140); let gi = 0;
  /* Dec 27: each wildflower is a small yellow head on a thin green stem, standing on the ground (they were floating yellow balls);
     they bloom in spring and summer only */
  const fg = (() => { const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(c); for (let i = 0; i < n; i++) cc.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const stem = col(new THREE.CylinderGeometry(.006, .009, .34, 4, 1, true).translate(0, .17, 0), '#5f7a3a');
    const head = col(new THREE.CircleGeometry(.045, 7).rotateX(-Math.PI / 2 + .35).translate(0, .345, .01), '#f2c62a');
    const eye = col(new THREE.CircleGeometry(.016, 6).rotateX(-Math.PI / 2 + .35).translate(0, .349, .012), '#8a5a12');
    const leaf = col(new THREE.PlaneGeometry(.03, .1).translate(0, .05, 0).rotateZ(.5).translate(.012, .06, 0), '#6d8a42');
    return mergeGeometries([stem, head, eye, leaf].map(g => g.toNonIndexed())); })();
  const flowers = new THREE.InstancedMesh(fg, M({ color: '#ffffff', vertexColors: true, roughness: .8, side: THREE.DoubleSide }), spots.length * 60); let fl = 0; flowerMesh = flowers;
  flowers.visible = MD.aspenSeasonNow === 'spring' || MD.aspenSeasonNow === 'summer';
  const under = [];
  for (const sp of spots) { if (sp.lean) continue;
    for (let k = 0; k < 26; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (sp.r + 3), x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d; if (!offRoad(x, z, false)) continue;
      under.push([x, ground(x, z), z, .6 + rnd() * .7, rnd() < .5 ? '#d6e6c0' : '#eef4dc']); }   // Batch 19: leafy undergrowth on stems in place of the green mounds
    for (let k = 0; k < 140; k++) { if (k % 5) continue; const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (sp.r + 5), x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d; if (!offRoad(x, z, false)) continue;
      under.push([x, ground(x, z), z, .35 + rnd() * .3, rnd() < .6 ? '#f2f6e2' : '#ffffe8']); }
    for (let k = 0; k < 60; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (sp.r + 2), x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d; if (!offRoad(x, z, false)) continue;
      const hs = .75 + rnd() * .7; tmp.position.set(x, ground(x, z) - .01, z); tmp.rotation.set(0, a * 3.1, 0); tmp.scale.set(1, hs, 1); tmp.updateMatrix(); flowers.setMatrixAt(fl++, tmp.matrix); } }
  bush.count = bi; flowers.count = fl; grass.count = gi; grass.receiveShadow = true; group.add(flowers, shrubs('under', under, rnd));
  return { group, leaves, setSeason, trees: trees.length, list: trees, update(t) { uT.value = t; } };
}

// pale granite outcrops on the hillsides
export function buildGraniteCliffs(scene, ground, spots, rnd, clearOf = () => true) {
  const geo = new THREE.IcosahedronGeometry(1, 1); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const n = .8 + rnd() * .4; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } geo.computeVertexNormals(); }
  const mat = M({ color: '#cbc4b6', roughness: .95, flatShading: true }); let gm = null;
  for (const s of spots) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(geo, mat); const x = s.x + (rnd() - .5) * 18, z = s.z + (rnd() - .5) * 18;
    m.position.set(x, ground(x, z) + 1, z); m.scale.set(5 + rnd() * 6, 4 + rnd() * 7, 4 + rnd() * 5); m.rotation.set(rnd() * .3, rnd() * 6, rnd() * .3); m.castShadow = m.receiveShadow = true;
    // never on the road, a shortcut or the Y, and solid like any other rock (Michael, Dec 21: drove through one on a shortcut)
    if (!clearOf(x, z, Math.max(m.scale.x, m.scale.z) * 1.05)) continue; m.userData.solid = 'auto';
    const P = MD.get('outcrop'); if (P) { if (!gm) { gm = P.mat.clone(); gm.color.setRGB(1.85, 1.78, 1.64); } const o = MD.lod('outcrop', 1, 110); o.traverse(c => { if (c.isMesh) c.material = gm; });
      o.position.set(x, ground(x, z) - .8, z); o.scale.set(m.scale.x * 2 / P.size.x, m.scale.y * 1.7 / P.size.y, m.scale.z * 2 / P.size.z); o.rotation.y = m.rotation.y; o.userData.solid = 'auto'; scene.add(o); } else scene.add(m); }
}

// Fly Geyser (from Michael's photo): orange, red and green mineral cones throwing white arcs of water,
// standing in a blue pool ringed by mossy green-gold terraces.
// the tops of the Meshy geyser's mounds, in the group's frame: the highest points that stand at least 1.5 m apart (three of them)
function geyserTops(m) { const p = m.geometry.attributes.position, k = m.scale.x, cy = Math.cos(m.rotation.y), sy = Math.sin(m.rotation.y); let top = 0; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
  const cand = []; for (let i = 0; i < p.count; i += 2) { const y = p.getY(i); if (y > top * .55) cand.push([p.getX(i), y, p.getZ(i)]); } cand.sort((a, b) => b[1] - a[1]);
  const out = []; for (const c of cand) { if (out.every(o => Math.hypot(o[0] - c[0], o[2] - c[2]) * k > 1.5)) out.push(c); if (out.length === 3) break; }
  return out.map(([x, y, z]) => new THREE.Vector3((x * cy + z * sy) * k, y * k - .05, (-x * sy + z * cy) * k)); }
export function buildFlyGeyser(scene, ground, x, z) {
  const g = new THREE.Group(); const y = ground(x, z); g.position.set(x, y, z); scene.add(g);
  const coneT = canvasTex(64, 256, c => { const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5a1e12'); gr.addColorStop(.18, '#b8381c'); gr.addColorStop(.45, '#e0702a'); gr.addColorStop(.72, '#e9a33a'); gr.addColorStop(.86, '#9aa23a'); gr.addColorStop(1, '#5f7a2a');
    c.fillStyle = gr; c.fillRect(0, 0, 64, 256); for (let k = 0; k < 180; k++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,220,120' : '90,30,10'},.12)`; c.fillRect(Math.random() * 64, Math.random() * 256, 1.5, 10 + Math.random() * 40); } });
  const cm = M({ map: coneT, roughness: .45 });
  const tips = [];
  for (const [cx, cz, h, r] of [[0, 0, 3.4, 1.7], [1.8, .6, 4.1, 1.5], [-1.6, .9, 2.8, 1.3], [.6, -1.5, 3.7, 1.4], [2.9, -.7, 2.4, 1.2], [-2.6, -.8, 2.2, 1.1]]) {
    const prof = []; for (let k = 0; k <= 12; k++) { const u = k / 12; prof.push(new THREE.Vector2(Math.max(.05, r * (1.15 - Math.pow(u, 1.5)) * (1 + Math.sin(u * 9) * .05)), u * h)); }
    const geo = new THREE.LatheGeometry(prof, 20); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const k = 1 + Math.sin(a * 3 + cx) * .1 + Math.sin(a * 7 + cz) * .05; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } geo.computeVertexNormals();
    { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, p.getY(i) / h); }
    const m = new THREE.Mesh(geo, cm); m.position.set(cx, -.1, cz); m.castShadow = true; g.add(m); tips.push(new THREE.Vector3(cx, h - .1, cz)); }
  // pool and terraces
  const pool = new THREE.Mesh(new THREE.CircleGeometry(8.5, 40), M({ color: '#2f86b0', roughness: .08, metalness: .2, transparent: true, opacity: .9 })); pool.rotation.x = -Math.PI / 2; pool.position.y = .08; g.add(pool);
  const tm = M({ color: '#9db13a', roughness: .8, flatShading: true }); const tm2 = M({ color: '#6f8a2a', roughness: .8, flatShading: true });
  for (let k = 0; k < 46; k++) { const a = k / 46 * 6.283 + Math.sin(k * 3.1) * .15, d = 8 + (k % 3) * 1.3 + Math.sin(k * 2.3) * .6; const t = new THREE.Mesh(new THREE.CylinderGeometry(.75 + Math.sin(k) * .25, .9, .22, 10), k % 2 ? tm : tm2); t.position.set(Math.cos(a) * d, .14 - (k % 3) * .06, Math.sin(a) * d); t.scale.z = .6; t.rotation.y = a; g.add(t); }
  // Batch 24: Michael's approved Meshy Fly Geyser (Dec 21, ledger B06): the mounds and pool terraces from his photos, with white jets
  // spraying up from the three mound tops (found from the model itself). The hand-built cones stay only if the model didn't load.
  let jetTips = null; { const fm = MD.mesh('props/flygeyser', 11); if (fm) { for (const c of [...g.children]) c.visible = false; fm.rotation.y = .6; fm.receiveShadow = true; g.add(fm); jetTips = geyserTops(fm); } }
  // jets: particles on arcs from four tips
  const JN = jetTips ? jetTips.length : 4, PN = 220; const pos = new Float32Array(JN * PN * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const jets = jetTips ? jetTips.map((o, j) => { const L = Math.hypot(o.x, o.z) || 1; return { o, dir: [o.x / L * .45 + [.15, -.2, .1][j % 3], o.z / L * .45 + [-.1, .15, .2][j % 3]], v: 6 + j * .7 }; })
    : [0, 1, 3, 4].map((ti, j) => ({ o: tips[ti], dir: [ [-.5, .3], [.2, .6], [.6, -.4], [.7, .2] ][j], v: 5.5 + j * .6 }));
  const drop = canvasTex(32, 32, c => { const r = c.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 32, 32); });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#f4fbff', map: drop, size: .3, transparent: true, opacity: .8, depthWrite: false })); g.add(pts);
  const ph = Float32Array.from({ length: JN * PN }, () => Math.random());
  return { x, z, update(t) { for (let j = 0; j < JN; j++) { const J = jets[j]; for (let i = 0; i < PN; i++) { const u = (ph[j * PN + i] + t * .55) % 1, tt = u * 1.4, sp = .85 + (i % 7) * .03;
        pos[(j * PN + i) * 3] = J.o.x + J.dir[0] * tt * 2.2 * sp; pos[(j * PN + i) * 3 + 1] = J.o.y + J.v * tt * sp - 4.9 * tt * tt; pos[(j * PN + i) * 3 + 2] = J.o.z + J.dir[1] * tt * 2.2 * sp; } }
      geo.attributes.position.needsUpdate = true; } };
}

// Reservoirs at the finish (from Michael's photos).
// lava: Squaw Reservoir, long blue-green water in a red-brown lava basin, cliffs with a green waterline, tule beds, willows, a pelican, a fishing ledge.
// pond: Boulder Reservoir, a calm pond in open sage with low reeds, one rust willow, a gray buck-and-rail fence and long flat mesas behind.
export function buildLake(scene, ground, L, rnd) {
  const g = new THREE.Group(); scene.add(g); const lava = L.kind === 'lava';
  const at = (c, s, k = 1) => ({ x: L.cx + L.fx * L.A * c * k + L.lx * L.B * s * k, z: L.cz + L.fz * L.A * c * k + L.lz * L.B * s * k });
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshStandardMaterial({ color: lava ? '#2f5e5c' : '#3b6a84', roughness: .1, metalness: .3, transparent: true, opacity: .94, emissive: '#000000' }));
  water.rotation.x = -Math.PI / 2; water.scale.set(L.B * 1.08, L.A * 1.08, 1); water.rotation.z = Math.atan2(L.lx, L.lz) - Math.PI / 2; water.position.set(L.cx, L.y, L.cz); water.receiveShadow = true; g.add(water);
  // Squaw: a real mirror under a tinted surface, so still days reflect the hills and clouds like Michael's photos
  let mirror = null; if (lava) { mirror = new Reflector(new THREE.CircleGeometry(1, 72), { textureWidth: 512, textureHeight: 512, color: 0x7a8f8c, clipBias: .003 });
    mirror.rotation.copy(water.rotation); mirror.scale.copy(water.scale); mirror.position.set(L.cx, L.y - .03, L.cz); g.add(mirror);
    const draw = mirror.onBeforeRender; let fr = 0; mirror.onBeforeRender = function (r, sc, cam, ...rest) { if (cam.position.distanceTo(mirror.position) > Math.max(L.A, L.B) * 1.1 + 500) return; if ((fr++ & 1) === 0) draw.call(this, r, sc, cam, ...rest); };
    water.material.opacity = .55;
    const hm = M({ color: '#8a7862', roughness: 1, flatShading: true }); const hgeo = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    { const p = hgeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * (1 + (rnd() - .5) * .25)); } hgeo.computeVertexNormals(); }
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + rnd() * .4; if (Math.sin(a) * L.sd < -.35) continue; const kk = 2.1 + rnd() * 1.2; const p = at(Math.cos(a), Math.sin(a), kk);
      const h = new THREE.Mesh(hgeo, hm); const r = 70 + rnd() * 60; h.scale.set(r, 22 + rnd() * 26, r * (.6 + rnd() * .4)); h.position.set(p.x, L.y - 3, p.z); h.rotation.y = rnd() * 6; h.receiveShadow = true; g.add(h); } }
  // tule and cattail beds along the shore
  const rg = new THREE.ConeGeometry(.13, 1, 4); rg.translate(0, .5, 0); const NR = lava ? 2600 : 1400;
  const reeds = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .9 }), NR); const o = new THREE.Object3D(), col = new THREE.Color(); let ri = 0;
  for (let k = 0; k < NR; k++) { const a = rnd() * 6.283; if (!lava && rnd() < .5) continue; const kk = .9 + rnd() * .12; const p = at(Math.cos(a), Math.sin(a), kk); const y = Math.max(ground(p.x, p.z), L.y - .3);
    if (lava && Math.sin(a) * L.sd > .55) continue;                                    // the cliff side has no reeds
    o.position.set(p.x, y, p.z); o.rotation.set((rnd() - .5) * .3, 0, (rnd() - .5) * .3); o.scale.set(1, (lava ? 1.4 : .9) + rnd() * 1, 1); o.updateMatrix(); reeds.setMatrixAt(ri, o.matrix);
    col.set(rnd() < .7 ? '#7f9442' : '#a49a52'); col.offsetHSL(0, 0, (rnd() - .5) * .06); reeds.setColorAt(ri++, col); }
  reeds.count = ri; g.add(reeds);
  const bushM = M({ color: '#6f8f3c', roughness: 1, flatShading: true }); const bg = new THREE.IcosahedronGeometry(1, 1);
  const lw = [], willow = (p, s, m = bushM) => { for (let k = 0; k < 2; k++) { const x = p.x + (rnd() - .5) * s, z = p.z + (rnd() - .5) * s; lw.push([x, ground(x, z), z, s * (1.4 + rnd() * .5), m === bushM ? '#c8d0b0' : '#f2b488']); } };   // Batch 19: stemmed willows with leaf sprays
  if (lava) {
    // red-brown lava cliffs on the far shore, a green algae line where they meet the water
    const cg = new THREE.BoxGeometry(1, 1, 1, 4, 3, 2); { const p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (1 + (rnd() - .5) * .18), y + (y > .4 ? (rnd() - .5) * .08 : 0), p.getZ(i) * (1 + (rnd() - .5) * .35)); } cg.computeVertexNormals(); }
    const cm = M({ color: '#6a3f33', roughness: 1, flatShading: true }), am = M({ color: '#5d7a3a', roughness: .9 });
    const rockM = ['#6e4334', '#7d5040', '#87604a', '#5f3d31', '#946e56'].map(c => M({ color: c, roughness: 1, flatShading: true }));
    const rockG = [0, 1, 2].map(() => { const r0 = new THREE.IcosahedronGeometry(1, 1), pp = r0.attributes.position; const seen = new Map();
      for (let i = 0; i < pp.count; i++) { const key = pp.getX(i).toFixed(3) + ',' + pp.getY(i).toFixed(3) + ',' + pp.getZ(i).toFixed(3); if (!seen.has(key)) seen.set(key, .72 + rnd() * .5); const k = seen.get(key);
        pp.setXYZ(i, pp.getX(i) * k, Math.max(-.6, pp.getY(i) * k * (pp.getY(i) > .3 ? .8 + rnd() * .1 : 1)), pp.getZ(i) * k); } r0.computeVertexNormals(); return r0; });
    // a lava rim wall along the far shore: blocky columns stepping up from the waterline
    for (let k = 0; k < 64; k++) { const a = (k / 64) * 6.283; if (Math.sin(a) * L.sd < .05) continue; const p = at(Math.cos(a), Math.sin(a), 1.03 + rnd() * .05), q = at(Math.cos(a + .1), Math.sin(a + .1), 1.03);
      // Batch 19: broken, faceted rock in mixed red-browns stepping back up the bank (Michael's Squaw photos), not a row of boxes
      const h = 4 + rnd() * 6, seg = Math.hypot(q.x - p.x, q.z - p.z) + 3, ry = Math.atan2(q.x - p.x, q.z - p.z) - Math.PI / 2;
      const m = new THREE.Group(); m.position.set(p.x, L.y - .4, p.z); m.rotation.y = ry; m.scale.set(seg, h, 5 + rnd() * 4); g.add(m);
      for (let j = 0; j < 3; j++) { const r = new THREE.Mesh(rockG[Math.floor(rnd() * rockG.length)], rockM[Math.floor(rnd() * rockM.length)]);
        r.position.set((rnd() - .5) * .5, j === 0 ? .35 : .55 + rnd() * .35, j === 0 ? 0 : .2 + rnd() * .35); const k2 = j === 0 ? 1 : .55 + rnd() * .35;
        r.scale.set(.42 * k2 * (1 + rnd() * .3), .5 * k2 * (.7 + rnd() * .5), .55 * k2); r.rotation.set((rnd() - .5) * .3, rnd() * 6, (rnd() - .5) * .3); r.castShadow = r.receiveShadow = true; m.add(r); }
      const al = new THREE.Mesh(cg, am); al.position.set(p.x, L.y + .2, p.z); al.scale.set(m.scale.x, .35, m.scale.z + .4); al.rotation.y = m.rotation.y; g.add(al); }
    for (let k = 0; k < 9; k++) { const a = rnd() * 6.283; if (Math.sin(a) * L.sd > .3) continue; willow(at(Math.cos(a), Math.sin(a), 1.04), 1.4 + rnd()); }
    // the fishing ledge on the near shore, with a pole propped on a rock
    const lp = at(.35, -.98 * L.sd, 1); const ledge = new THREE.Mesh(cg, cm); ledge.position.set(lp.x, L.y + .5, lp.z); ledge.scale.set(4, 1.4, 3); g.add(ledge);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.015, .03, 2.6, 5), M({ color: '#2b2b2b' })); pole.position.set(lp.x, L.y + 1.8, lp.z); pole.rotation.set(.9, Math.atan2(L.lx * L.sd, L.lz * L.sd), 0); g.add(pole);
  } else {
    // one rust-colored willow, sage right to the water, a buck-and-rail fence along the near shore, flat mesas behind
    willow(at(.55, .95 * L.sd, 1.04), 2.4, M({ color: '#9a5a2e', roughness: 1, flatShading: true }));
    for (let k = 0; k < 5; k++) { const a = rnd() * 6.283; willow(at(Math.cos(a), Math.sin(a), 1.05), 1.1 + rnd() * .6); }
    const fm = M({ color: '#8c857a', roughness: 1 }); const tp = M({ color: '#3f4a3a', metalness: .5, roughness: .6 });
    /* Dec 27 (Michael: it ran into the road): the fence now follows the road on the reservoir side, 4 m off its edge and clear of the finish stone boy,
       in 7 m panels, skipping any panel that would stand in the water */
    const RD = L.road, segs = []; if (RD) for (let t = RD.s0 - 56; t < RD.s0 + 48; t += 7) { const d = L.sd * (RD.hw + (Math.abs(t + 3.5 - RD.s0) < 9 ? 5.5 : 4)); const p0 = RD.at(t, d), p1 = RD.at(t + 7, d); if (!RD.inWater(p0.x, p0.z) && !RD.inWater(p1.x, p1.z)) segs.push([p0, p1]); }
    else for (let k = 0; k < 16; k++) segs.push([at(-.75 + k * .1, -1.14 * L.sd, 1), at(-.65 + k * .1, -1.14 * L.sd, 1)]);
    for (let k = 0; k < segs.length; k++) { const [p0, p1] = segs[k]; const y0 = ground(p0.x, p0.z), y1 = ground(p1.x, p1.z);
      for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, 1.9, 6), fm); leg.position.set(p0.x, y0 + .8, p0.z); leg.rotation.set(0, Math.atan2(p1.x - p0.x, p1.z - p0.z), s * .5); g.add(leg); }
      const len = Math.hypot(p1.x - p0.x, p1.z - p0.z); for (const hh of [.75, 1.15]) { const rail = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, len, 6), fm); rail.position.set((p0.x + p1.x) / 2, (y0 + y1) / 2 + hh, (p0.z + p1.z) / 2); rail.rotation.set(Math.PI / 2, 0, 0); rail.lookAt(p1.x, (y0 + y1) / 2 + hh, p1.z); rail.rotateX(Math.PI / 2); g.add(rail); }
      if (k % 2) { const t = new THREE.Mesh(new THREE.BoxGeometry(.06, 1.3, .06), tp); t.position.set((p0.x + p1.x) / 2, y0 + .6, (p0.z + p1.z) / 2); g.add(t); } }
    // Batch 19: the mesas were straight-sided grey blocks; now each has a talus slope cut by gullies, a dark rimrock cliff band
    // and a ragged cap, like the flat-topped ranges in Michael's Boulder Reservoir photos
    const mm = M({ vertexColors: true, roughness: 1, flatShading: true });
    const mesaGeo = (rt, rb, h) => { const g2 = new THREE.CylinderGeometry(1, 1, 1, 44, 9), pa = g2.attributes.position, cl = [], cT = new THREE.Color('#8f7f68'), cC = new THREE.Color('#62564a'), cP = new THREE.Color('#867660'), cc = new THREE.Color();
      for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), f = pa.getY(i) + .5, th = Math.atan2(z, x), rr = Math.hypot(x, z);
        const gul = Math.pow(Math.abs(Math.sin(th * 13 + Math.sin(th * 5) * 1.4)), 4);
        let r = f < .55 ? 1 - .5 * Math.pow(f / .55, .7) * .56 : f < .86 ? .72 - (f - .55) * .2 : .66; r *= 1 - (f < .55 ? .07 : .03) * gul; r *= 1 + Math.sin(th * 3 + 1) * .04;
        const y = (f > .97 ? 1 + (Math.sin(th * 7) * .02 + Math.sin(th * 17) * .015) * (rr > .5 ? 1 : 0) : f) - .5;
        pa.setXYZ(i, Math.cos(th) * r * rr * (rt + (rb - rt) * (1 - Math.min(f, .86) / .86)), y * h, Math.sin(th) * r * rr * (rt + (rb - rt) * (1 - Math.min(f, .86) / .86)));
        cc.copy(f < .55 ? cT : f < .9 ? cC : cP).multiplyScalar(.92 + .16 * ((Math.sin(th * 23) + 1) / 2)); if (f < .55) cc.lerp(cC, gul * .3); cl.push(cc.r, cc.g, cc.b); }
      g2.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g2.computeVertexNormals(); return g2; };
    for (const [c, w, h] of [[-2, 520, 55], [3, 420, 45]]) { const p = at(c, 16 * L.sd, 1); const m = new THREE.Mesh(mesaGeo(w * .4, w * .5, h), mm); m.position.set(p.x, L.y + h / 2 - 6, p.z); m.scale.z = .3; m.rotation.y = Math.atan2(L.fx, L.fz); g.add(m); }
  }
  g.add(shrubs('willow', lw, rnd));
  // a white pelican drifting on Squaw
  let pel = null; if (lava) { pel = new THREE.Group(); const wm = M({ color: '#f4f2ec', roughness: .7 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(.45, 12, 8), wm); body.scale.set(1, .6, 1.6); pel.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, .7, 6), wm); neck.position.set(0, .4, .5); neck.rotation.x = -.3; pel.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), wm); head.position.set(0, .75, .6); pel.add(head);
    const bill = new THREE.Mesh(new THREE.ConeGeometry(.06, .55, 5), M({ color: '#f0a03a' })); bill.rotation.x = Math.PI / 2; bill.position.set(0, .72, .92); pel.add(bill); g.add(pel); }
  return { water, setCalm(calm) { if (mirror) water.material.opacity = calm ? .22 : .6; }, setSky(col, k) { water.material.emissive.set(col).multiplyScalar(k); }, update(t) { if (pel) { const a = t * .03, p = at(Math.cos(a) * .5, Math.sin(a) * .4, 1); pel.position.set(p.x, L.y + .1, p.z); pel.rotation.y = Math.atan2(-Math.sin(a) * .5 * L.A, Math.cos(a) * .4 * L.B) + Math.sin(t) * .05; pel.position.y += Math.sin(t * 1.3) * .03; } } };
}

// Squaw approach: a steep dark rock canyon with green willows down its floor (Michael's photo, Dec 20)
export function buildRockCanyon(scene, ground, place, s0, s1, avoid, rnd) {
  const g = new THREE.Group(); scene.add(g);
  const cg = new THREE.BoxGeometry(1, 1, 1, 3, 5, 3); { const p = cg.attributes.position, cl = [], a = new THREE.Color('#6e5244'), b = new THREE.Color('#84644e'), c2 = new THREE.Color('#5c463c'), cc = new THREE.Color();   /* Batch 19: dark red-brown basalt, as in Michael's High Rock photos */
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (1 + (rnd() - .5) * .35), y + (rnd() - .5) * .08, p.getZ(i) * (1 + (rnd() - .5) * .45) - (y + .5) * .18);
      const r = rnd(); cc.copy(a).lerp(r < .5 ? b : c2, rnd() * .7); cl.push(cc.r, cc.g, cc.b); } cg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); cg.computeVertexNormals(); }
  const rockM = M({ vertexColors: true, roughness: 1, flatShading: true }), screeM = M({ color: '#7a6656', roughness: 1, flatShading: true }); const screeG = new THREE.ConeGeometry(1, 1, 9, 2); { const sp = screeG.attributes.position; for (let i = 0; i < sp.count; i++) { const k = .85 + rnd() * .3; sp.setXYZ(i, sp.getX(i) * k, sp.getY(i) + .5, sp.getZ(i) * k); } screeG.computeVertexNormals(); }
  const cwl = [];
  let q2 = 5151;
  const jq = [place(200, 1, 9.5), place(200, -1, 9.5)], byJaquith = (x, z) => jq.some(j => Math.hypot(x - j.x, z - j.z) < 15);   /* Batch 19: nothing at the foot of the wall may hide the 1852 carving (200 m before the finish) */
  for (let sb = s0; sb > s1; sb -= 8) for (const sd of [-1, 1]) {
    const off = 15 + rnd() * 7, p = place(sb, sd, off); if (avoid(p.x, p.z)) continue;
    const h = (16 + rnd() * 22 + Math.sin(sb * .02) * 6) * 1.55; const m = new THREE.Mesh(cg, rockM); m.scale.set(11 + rnd() * 6, h, 9 + rnd() * 6);   // taller walls (Michael, Dec 22)
    m.position.set(p.x, ground(p.x, p.z) + h / 2 - 2, p.z); m.rotation.y = p.face + (rnd() - .5) * .3; m.castShadow = m.receiveShadow = true; g.add(m);
    { const r2 = () => (q2 = q2 * 16807 % 2147483647) / 2147483647;   // more life in the walls: a taller broken row behind, spires and leaning slabs on top, ledges at the foot
      const b = place(sb + (r2() - .5) * 4, sd, off + 7 + r2() * 5), hb = h * (.9 + r2() * .7); const bk = new THREE.Mesh(cg, rockM); bk.scale.set(10 + r2() * 8, hb, 8 + r2() * 6); bk.position.set(b.x, ground(b.x, b.z) + hb / 2 - 2, b.z); bk.rotation.set((r2() - .5) * .1, p.face + (r2() - .5) * .5, (r2() - .5) * .12); bk.castShadow = true; g.add(bk);
      if (r2() < .55) { const hs = 8 + r2() * 14, sp = new THREE.Mesh(cg, rockM); sp.scale.set(3 + r2() * 4, hs, 3 + r2() * 4); sp.position.set(m.position.x + (r2() - .5) * 5, m.position.y + h / 2 + hs / 2 - 1.5, m.position.z + (r2() - .5) * 5); sp.rotation.set((r2() - .5) * .25, r2() * 6, (r2() - .5) * .25); sp.castShadow = true; g.add(sp); }
      if (r2() < .4) { const lg = new THREE.Mesh(cg, rockM); const hl = 5 + r2() * 6; lg.scale.set(5 + r2() * 4, hl, 3 + r2() * 3); const lp = place(sb + (r2() - .5) * 6, sd, off - 3.5 - r2() * 2); lg.position.set(lp.x, ground(lp.x, lp.z) + hl / 2 - 1.2, lp.z); lg.rotation.set((r2() - .5) * .3, p.face + (r2() - .5) * .8, (r2() - .5) * .35); lg.castShadow = lg.receiveShadow = true; lg.userData.ledge = 1; if (!byJaquith(lp.x, lp.z)) g.add(lg); } }
    if (rnd() < .7) { const q = place(sb, sd, off - 6); if (byJaquith(q.x, q.z)) continue; const sc = new THREE.Mesh(screeG, screeM); const rr = 6 + rnd() * 5; sc.scale.set(rr, 5 + rnd() * 5, rr * .8); sc.position.set(q.x, ground(q.x, q.z) - .5, q.z); sc.rotation.y = p.face + (rnd() - .5) * .5; g.add(sc); }   /* Batch 19: talus slopes at the foot of nearly every wall */
    for (let k = 0; k < 3; k++) { const wo = 5.5 + rnd() * 7, w = place(sb + (rnd() - .5) * 8, sd, wo); if (avoid(w.x, w.z) || byJaquith(w.x, w.z)) continue; const s = 1 + rnd() * 1.4;
      for (let j = 0; j < 2; j++) { const x = w.x + (rnd() - .5) * s * 1.5, z = w.z + (rnd() - .5) * s * 1.5; cwl.push([x, ground(x, z), z, s * (1.3 + rnd() * .6), ['#c0caa4', '#d0d6b8', '#b0b898'][Math.floor(rnd() * 3)]]); } } }
  g.add(shrubs('willow', cwl, rnd));   // Batch 19: stemmed willows down the canyon floor
  return g;
}

// Granite Mountain's finish clearing (Michael's photos, Dec 21): a small soft-green meadow inside the aspen grove, a faint grassy
// two-track running into it, a ring of fist-to-head-size tan and gray rocks around a charred fire pit in the grass, and a small creek
// with willows past it on the driver's right. Nothing branded and no camp gear.
export function buildGraniteClearing(scene, o) {
  const { ground, surf, clr, finCreek, rnd, waterMat } = o; const g = new THREE.Group(); g.name = 'graniteClearing'; scene.add(g);
  const R = clr.r + 1.5, toW = (u, v) => [clr.x + clr.rx * u + clr.fx * v, clr.z + clr.rz * u + clr.fz * v];
  // the meadow: soft greens with sunlit and shaded patches, a faint two-track coming in from behind, edges that fade into the sage
  const grassT = canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#7f9a4c'; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 2600; k++) { const x = Math.random() * w, y = Math.random() * h, r = 2 + Math.random() * 9; c.fillStyle = ['rgba(150,176,86,.35)', 'rgba(96,126,58,.35)', 'rgba(176,186,104,.28)', 'rgba(120,140,66,.3)'][k % 4]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    for (let k = 0; k < 5000; k++) { const x = Math.random() * w, y = Math.random() * h; c.strokeStyle = Math.random() < .5 ? 'rgba(196,206,128,.35)' : 'rgba(70,96,44,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (Math.random() - .5) * 3, y - 3 - Math.random() * 5); c.stroke(); }
    // the two-track: two pale, flattened tire lines from the near edge to the middle (v = 0 at the bottom of the picture is the way in)
    for (const ux of [-.9, .9]) for (let y = h; y > h * .42; y -= 2) { const t = (h - y) / h, x = w / 2 + (ux / (2 * R)) * w + Math.sin(y * .03) * 2; c.fillStyle = `rgba(190,178,118,${.5 * (1 - t * 1.4)})`; c.fillRect(x - 7, y, 14, 2); }
    // fade the edges into the desert
    const gr = c.createRadialGradient(w / 2, h / 2, w * .3, w / 2, h / 2, w * .5); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-in'; c.fillStyle = gr; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; });
  { const pos = [], uv = [], idx = [], RN = 14, SN = 48;
    pos.push(0, surf(clr.x, clr.z) + .07, 0); uv.push(.5, .5);   // vertices around the meadow's own centre, so the far-scenery culling sees where it is
    for (let r = 1; r <= RN; r++) for (let sI = 0; sI < SN; sI++) { const a = sI / SN * 6.283, u = Math.sin(a) * R * r / RN, v = Math.cos(a) * R * r / RN, [x, z] = toW(u, v);
      pos.push(x - clr.x, surf(x, z) + .07, z - clr.z); uv.push(.5 + u / (2 * R), .5 + v / (2 * R)); }
    for (let sI = 0; sI < SN; sI++) idx.push(0, 1 + sI, 1 + (sI + 1) % SN);
    for (let r = 1; r < RN; r++) for (let sI = 0; sI < SN; sI++) { const a = 1 + (r - 1) * SN + sI, b = 1 + (r - 1) * SN + (sI + 1) % SN, c2 = a + SN, d = b + SN; idx.push(a, c2, b, b, c2, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    var grassM = M({ map: grassT, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    var meadow = new THREE.Mesh(geo, grassM); meadow.position.set(clr.x, 0, clr.z); meadow.renderOrder = 1; meadow.receiveShadow = true; g.add(meadow); }
  // tufts of meadow grass and a scatter of small flowers, kept off the two-track and out of the fire pit
  const fire = o.fire === false ? { x: 1e9, z: 1e9 } : { x: clr.sx + clr.rx * 5.5 + clr.fx * 1, z: clr.sz + clr.rz * 5.5 + clr.fz * 1 };   // Stockade's meadow has no fire ring
  { const blade = mergeGeometries([0, 1, 2, 3, 4].map(i => { const b = new THREE.ConeGeometry(.018, .26 + (i % 3) * .05, 3); b.translate(0, .12, 0); b.rotateZ(.32 + (i % 2) * .12); b.rotateY(i * 1.26); return b; })), bm = M({ color: '#ffffff', roughness: 1 });   // a tuft of thin blades leaning out, not one spike const bm = M({ color: '#ffffff', roughness: 1 });
    const n = 1300, inst = new THREE.InstancedMesh(blade, bm, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color(); let k = 0;
    for (let t = 0; t < n * 3 && k < n; t++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (R - 1), u = Math.sin(a) * d, v = Math.cos(a) * d, [x, z] = toW(u, v);
      if (v < 0 && Math.abs(Math.abs(u + 3) - .9) < .45) continue; if (Math.hypot(x - fire.x, z - fire.z) < 1.2) continue; const fc = finCreek(x, z); if (fc && fc.dd < 2.4) continue;
      const sc = .6 + rnd() * .9; p.set(x, surf(x, z) - .02, z); q.setFromEuler(new THREE.Euler((rnd() - .5) * .5, rnd() * 6, (rnd() - .5) * .5)); s.set(sc, sc * (d > R ? .7 : 1), sc); m4.compose(p, q, s); inst.setMatrixAt(k, m4);
      col.set(rnd() < .55 ? '#7d9c44' : rnd() < .6 ? '#9fb257' : '#b9b46a').multiplyScalar(.85 + rnd() * .25); inst.setColorAt(k++, col); }
    inst.count = k; inst.castShadow = false; inst.receiveShadow = true; g.add(inst); var tufts = inst;
    const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 5, 4), M({ color: '#ffffff', roughness: .8 }), 110); let f = 0;
    for (let t = 0; t < 600 && f < 110; t++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * R, [x, z] = toW(Math.sin(a) * d, Math.cos(a) * d); if (Math.hypot(x - fire.x, z - fire.z) < 1.3) continue;
      m4.compose(p.set(x, surf(x, z) + .22 + rnd() * .1, z), q.identity(), s.setScalar(1)); fl.setMatrixAt(f, m4); col.set(['#f2d24a', '#f0ece0', '#c9a8e0', '#f2e6a0'][f % 4]); fl.setColorAt(f++, col); }
    fl.count = f; g.add(fl); var flowers = fl; }
  // the fire ring: about 16 rocks around a charred pit, sitting in the grass
  if (o.fire !== false) { const geo = new THREE.IcosahedronGeometry(1, 1); { const pp = geo.attributes.position; for (let i = 0; i < pp.count; i++) { const n = .78 + rnd() * .44; pp.setXYZ(i, pp.getX(i) * n, pp.getY(i) * n * .8, pp.getZ(i) * n); } geo.computeVertexNormals(); }
    const ring = new THREE.Group(); ring.name = 'fireRing'; const y0 = surf(fire.x, fire.z); ring.position.set(fire.x, y0, fire.z); g.add(ring);
    const cols = ['#b9a68a', '#9c968c', '#c4b296', '#8a857c', '#a89478', '#7d7770'];
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283 + (rnd() - .5) * .2, rr = .78 + (rnd() - .5) * .1, sc = .14 + rnd() * .1;
      const m = new THREE.Mesh(geo, M({ color: cols[k % 6], roughness: .95, flatShading: true })); m.position.set(Math.cos(a) * rr, sc * .55, Math.sin(a) * rr); m.scale.set(sc * 1.2, sc, sc); m.rotation.set(rnd(), rnd() * 6, rnd()); m.castShadow = m.receiveShadow = true; ring.add(m); }
    for (let k = 0; k < 4; k++) { const a = rnd() * 6.283, rr = 1.05 + rnd() * .2, sc = .1 + rnd() * .06; const m = new THREE.Mesh(geo, M({ color: cols[(k + 2) % 6], roughness: .95, flatShading: true })); m.position.set(Math.cos(a) * rr, sc * .5, Math.sin(a) * rr); m.scale.setScalar(sc); ring.add(m); }
    const ash = canvasTex(128, 128, (c, w, h) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#2a2420'); gr.addColorStop(.6, '#1a1613'); gr.addColorStop(.85, 'rgba(70,62,54,.9)'); gr.addColorStop(1, 'rgba(70,62,54,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 260; k++) { c.fillStyle = Math.random() < .5 ? 'rgba(160,150,140,.35)' : 'rgba(10,8,6,.5)'; c.fillRect(20 + Math.random() * 88, 20 + Math.random() * 88, 2, 2); } });
    const pit = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), M({ map: ash, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); pit.rotation.x = -Math.PI / 2; pit.position.y = .09; pit.renderOrder = 2; ring.add(pit);
    const charM = M({ color: '#1f1a16', roughness: 1 }); for (let k = 0; k < 3; k++) { const lg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .55 + rnd() * .2, 6), charM); lg.rotation.set(Math.PI / 2, 0, k * 1.1 + rnd() * .4); lg.position.set((rnd() - .5) * .3, .08, (rnd() - .5) * .3); ring.add(lg); } }
  // the creek: clear water over a stony bed, willow clumps along both banks
  if (waterMat) { const c = clr.ck, pos = [], uv = [], idx = []; let n = 0;
    for (let t = -c.len + 10; t <= c.len - 10; t += 3) { const m = Math.sin(t * .05 + c.ph) * c.amp, bx = c.cx + c.ux * t + c.nx * m, bz = c.cz + c.uz * t + c.nz * m, e = c.endW ? c.endW(t) : 1, y = ground(bx, bz) + (c.wy ?? .56);
      for (const sd of [-1, 1]) { const hw = (c.hw ?? 2.3) * (c.bw ? .55 + .6 * c.bw(t, sd) : 1) * (.45 + .55 * e) * Math.sqrt(Math.max(0, Math.min(1, (c.len - 10 - Math.abs(t)) / 9))); pos.push(bx + c.nx * hw * sd - c.cx, y, bz + c.nz * hw * sd - c.cz); uv.push(sd < 0 ? 0 : 1, t / 12); }
      if (n) { const a = (n - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n++; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const wm = new THREE.Mesh(geo, waterMat); wm.position.set(c.cx, 0, c.cz); wm.renderOrder = 2; g.add(wm);   /* built around the creek's own middle, so the far-scenery culling sees where it is */
    // Batch 19: dark wet banks fading into the dirt on both sides, so the creek sits in a bed instead of reading as a pale line
    { const bp = [], bc = [], bi = []; const nn = pos.length / 6;
      for (let k = 0; k < nn; k++) { const ax = pos[k * 6] + c.cx, az = pos[k * 6 + 2] + c.cz, bx2 = pos[k * 6 + 3] + c.cx, bz2 = pos[k * 6 + 5] + c.cz, mx = (ax + bx2) / 2, mz = (az + bz2) / 2;
        let dx = ax - mx, dz = az - mz; const hl = Math.hypot(dx, dz) || 1; dx /= hl; dz /= hl;
        for (const sd of [1, -1]) for (const [w, al] of [[hl - .3, .9], [hl + 2.8, 0]]) { const x = mx + dx * sd * w, z = mz + dz * sd * w; bp.push(x - c.cx, ground(x, z) + .08, z - c.cz); bc.push(.27, .22, .15, al); }
        if (k) { const a = (k - 1) * 4, b = k * 4; bi.push(a, a + 1, b, a + 1, b + 1, b, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); } }
      const bgm = new THREE.BufferGeometry(); bgm.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bgm.setAttribute('color', new THREE.Float32BufferAttribute(bc, 4)); bgm.setIndex(bi); bgm.computeVertexNormals();
      const bank = new THREE.Mesh(bgm, M({ vertexColors: true, transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); bank.position.set(c.cx, 0, c.cz); bank.renderOrder = 1; bank.receiveShadow = true; g.add(bank); }
    const cw = [], wcl = ['#c8d0b0', '#d8dcc0', '#b8c2a0'];   // Batch 19: creek willows are stems with leaf sprays, one draw per piece, in place of a green ball each
    for (let k = 0; k < (c.wil ?? 34); k++) { const t = -c.len + 30 + rnd() * (2 * c.len - 60), sd = rnd() < .5 ? -1 : 1, m = Math.sin(t * .05 + c.ph) * c.amp, off = sd * ((c.hw ?? 2.3) + .7 + rnd() * 2.2);
      const x = c.cx + c.ux * t + c.nx * (m + off), z = c.cz + c.uz * t + c.nz * (m + off); const s = .7 + rnd() * .9;
      cw.push([x, ground(x, z), z, s * (1.6 + rnd() * .7), wcl[k % 3]]); }
    // each end of the creek rises out of a thicket of willows (Michael, Batch 16: creeks shouldn't start from nowhere)
    for (const end of [-1, 1]) { const t0 = end * (c.len - 12), m0 = Math.sin(t0 * .05 + c.ph) * c.amp;
      for (let k = 0; k < 14; k++) { const a = rnd() * Math.PI * 2, r = 1.5 + rnd() * 5, along = t0 + end * (Math.cos(a) * r * .7 + 2), x = c.cx + c.ux * along + c.nx * (m0 + Math.sin(a) * r), z = c.cz + c.uz * along + c.nz * (m0 + Math.sin(a) * r), s = .8 + rnd() * 1;
        cw.push([x, ground(x, z), z, s * (1.7 + rnd() * .8), wcl[k % 3]]); } }
    g.add(shrubs('willow', cw, rnd));
    const st = M({ color: '#8f887c', roughness: .95, flatShading: true }); const sg = new THREE.IcosahedronGeometry(1, 0);
    for (let k = 0; k < 40; k++) { const t = -c.len + 28 + rnd() * (2 * c.len - 56), m = Math.sin(t * .05 + c.ph) * c.amp, off = (rnd() - .5) * 5; const x = c.cx + c.ux * t + c.nx * (m + off), z = c.cz + c.uz * t + c.nz * (m + off), s = .12 + rnd() * .22;
      const r = new THREE.Mesh(sg, st); r.position.set(x, ground(x, z) + (c.wy ?? .56) - .11 + s * .2, z); r.scale.set(s * 1.3, s * .7, s); r.rotation.y = rnd() * 6; g.add(r); } }
  const SEASON = { summer: '#ffffff', spring: '#f2ffe8', fall: '#e8d48a', winter: '#f4f6f8' };
  return { group: g, fire, setSeason(se) { grassM.color.set(SEASON[se] || '#ffffff'); const snowy = se === 'winter'; meadow.visible = tufts.visible = flowers.visible = !snowy; } };   // in winter the meadow lies under the snow; willows stay as the other creeks have them
}
