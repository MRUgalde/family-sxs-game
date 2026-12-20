// Granite Mountain's quaking aspens (from Michael's photos): white trunks with black eye scars,
// bright green leaves that flutter in the wind, groves along the creeks, by the campfire, and leaning over the road.
import * as THREE from 'three';
import { M, canvasTex } from './world.js?v=20261220-2017';

const barkTex = () => canvasTex(128, 512, g => {
  g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, 128, 512);
  for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,250' : '150,150,140'},.12)`; g.fillRect(Math.random() * 128, Math.random() * 512, 3 + Math.random() * 12, 1 + Math.random() * 2); }
  for (let k = 0; k < 26; k++) { const x = Math.random() * 128, y = Math.random() * 470, w = 6 + Math.random() * 16; g.fillStyle = '#26221e';      // the black "eyes" where branches fell
    g.beginPath(); g.ellipse(x, y, w, 2 + Math.random() * 4, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - w * .4, y); g.lineTo(x, y + 6 + Math.random() * 8); g.lineTo(x + w * .4, y); g.fill(); }
  const gr = g.createLinearGradient(0, 512, 0, 400); gr.addColorStop(0, 'rgba(40,34,28,.95)'); gr.addColorStop(1, 'rgba(40,34,28,0)'); g.fillStyle = gr; g.fillRect(0, 400, 128, 112);
});

// spots: [{ x, z, r, n, lean: { x, z, a } }]; offRoad(x, z) says if a trunk can stand there
export function buildAspens(scene, ground, spots, rnd, offRoad) {
  const trees = [];
  for (const sp of spots) for (let k = 0, tries = 0; k < sp.n && tries < sp.n * 6; tries++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * sp.r, x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d;
    if (!offRoad(x, z, !!sp.lean)) continue;
    const h = 6.5 + rnd() * 6, lean = sp.lean ? sp.lean.a * (.6 + rnd() * .6) : (rnd() - .5) * .12;
    const ldir = sp.lean ? Math.atan2(sp.lean.x - x, sp.lean.z - z) : rnd() * 6.283;
    trees.push({ x, z, y: ground(x, z), h, r: .1 + rnd() * .1, lean, ldir }); k++; }
  const group = new THREE.Group(); scene.add(group);
  const tmp = new THREE.Object3D(), q = new THREE.Quaternion(), axis = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), col = new THREE.Color();
  const tiltQ = t => { axis.set(Math.cos(t.ldir), 0, -Math.sin(t.ldir)); return q.setFromAxisAngle(axis, t.lean); };
  // trunks
  const tg = new THREE.CylinderGeometry(.8, 1, 1, 9, 1, true); tg.translate(0, .5, 0);
  const trunks = new THREE.InstancedMesh(tg, M({ map: barkTex(), roughness: .8 }), trees.length + 12); trunks.castShadow = true;
  trees.forEach((t, i) => { tmp.position.set(t.x, t.y - .2, t.z); tmp.quaternion.copy(tiltQ(t)); tmp.scale.set(t.r, t.h * .92, t.r); tmp.updateMatrix(); trunks.setMatrixAt(i, tmp.matrix); });
  // a few fallen trunks propped at a slant, like the grove photo
  let fi = trees.length; for (let k = 0; k < 12 && trees.length; k++) { const t = trees[Math.floor(rnd() * trees.length)]; if (t.leanUsed) continue; const a = rnd() * 6.283;
    const x = t.x + Math.cos(a) * 2.5, z = t.z + Math.sin(a) * 2.5; if (!offRoad(x, z, false)) continue; tmp.position.set(x, ground(x, z) - .1, z); axis.set(Math.cos(a), 0, -Math.sin(a));
    tmp.quaternion.setFromAxisAngle(axis, 1.05 + rnd() * .35); tmp.scale.set(.13, 7 + rnd() * 4, .13); tmp.updateMatrix(); trunks.setMatrixAt(fi++, tmp.matrix); }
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
      leaves.setMatrixAt(li, tmp.matrix); col.set(greens[Math.floor(rnd() * greens.length)]); col.offsetHSL(0, 0, (rnd() - .5) * .08); leaves.setColorAt(li, col); li++; } }
  leaves.count = li; group.add(leaves);
  // green undergrowth and yellow wildflowers under the groves
  const bg = new THREE.IcosahedronGeometry(1, 1); const bush = new THREE.InstancedMesh(bg, M({ color: '#ffffff', roughness: 1, flatShading: true }), spots.length * 26); let bi = 0;
  const gg = new THREE.ConeGeometry(.35, .7, 5); gg.translate(0, .3, 0); const grass = new THREE.InstancedMesh(gg, M({ color: '#ffffff', roughness: 1, flatShading: true }), spots.length * 140); let gi = 0;
  const fg = new THREE.SphereGeometry(.09, 6, 4); const flowers = new THREE.InstancedMesh(fg, M({ color: '#f2cf2a', emissive: '#4a3a00', roughness: .7 }), spots.length * 60); let fl = 0;
  for (const sp of spots) { if (sp.lean) continue;
    for (let k = 0; k < 26; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (sp.r + 3), x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d; if (!offRoad(x, z, false)) continue;
      const s = .5 + rnd() * .9; tmp.position.set(x, ground(x, z) + s * .2, z); tmp.rotation.set(0, rnd() * 6, 0); tmp.scale.set(s, s * .6, s); tmp.updateMatrix(); bush.setMatrixAt(bi, tmp.matrix);
      col.set(rnd() < .5 ? '#5f8f3a' : '#7da64a'); bush.setColorAt(bi++, col); }
    for (let k = 0; k < 140; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (sp.r + 5), x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d; if (!offRoad(x, z, false)) continue;
      tmp.position.set(x, ground(x, z) - .05, z); tmp.rotation.set((rnd() - .5) * .3, rnd() * 6, (rnd() - .5) * .3); tmp.scale.set(1.2 + rnd(), .35 + rnd() * .4, 1.2 + rnd()); tmp.updateMatrix(); grass.setMatrixAt(gi, tmp.matrix);
      col.set(rnd() < .6 ? '#8aa848' : '#a7b35a'); col.offsetHSL(0, 0, (rnd() - .5) * .08); grass.setColorAt(gi++, col); }
    for (let k = 0; k < 60; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (sp.r + 2), x = sp.x + Math.cos(a) * d, z = sp.z + Math.sin(a) * d; if (!offRoad(x, z, false)) continue;
      tmp.position.set(x, ground(x, z) + .3 + rnd() * .3, z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1); tmp.updateMatrix(); flowers.setMatrixAt(fl++, tmp.matrix); } }
  bush.count = bi; flowers.count = fl; grass.count = gi; grass.receiveShadow = true; group.add(bush, flowers, grass);
  return { group, trees: trees.length, update(t) { uT.value = t; } };
}

// pale granite outcrops on the hillsides
export function buildGraniteCliffs(scene, ground, spots, rnd) {
  const geo = new THREE.IcosahedronGeometry(1, 1); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const n = .8 + rnd() * .4; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } geo.computeVertexNormals(); }
  const mat = M({ color: '#cbc4b6', roughness: .95, flatShading: true });
  for (const s of spots) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(geo, mat); const x = s.x + (rnd() - .5) * 18, z = s.z + (rnd() - .5) * 18;
    m.position.set(x, ground(x, z) + 1, z); m.scale.set(5 + rnd() * 6, 4 + rnd() * 7, 4 + rnd() * 5); m.rotation.set(rnd() * .3, rnd() * 6, rnd() * .3); m.castShadow = m.receiveShadow = true; scene.add(m); }
}

// Fly Geyser (from Michael's photo): orange, red and green mineral cones throwing white arcs of water,
// standing in a blue pool ringed by mossy green-gold terraces.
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
  // jets: particles on arcs from four tips
  const JN = 4, PN = 220; const pos = new Float32Array(JN * PN * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const jets = [0, 1, 3, 4].map((ti, j) => ({ o: tips[ti], dir: [ [-.5, .3], [.2, .6], [.6, -.4], [.7, .2] ][j], v: 5.5 + j * .6 }));
  const drop = canvasTex(32, 32, c => { const r = c.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 32, 32); });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#f4fbff', map: drop, size: .3, transparent: true, opacity: .8, depthWrite: false })); g.add(pts);
  const ph = Float32Array.from({ length: JN * PN }, () => Math.random());
  return { x, z, update(t) { for (let j = 0; j < JN; j++) { const J = jets[j]; for (let i = 0; i < PN; i++) { const u = (ph[j * PN + i] + t * .55) % 1, tt = u * 1.4, sp = .85 + (i % 7) * .03;
        pos[(j * PN + i) * 3] = J.o.x + J.dir[0] * tt * 2.2 * sp; pos[(j * PN + i) * 3 + 1] = J.o.y + J.v * tt * sp - 4.9 * tt * tt; pos[(j * PN + i) * 3 + 2] = J.o.z + J.dir[1] * tt * 2.2 * sp; } }
      geo.attributes.position.needsUpdate = true; } };
}
