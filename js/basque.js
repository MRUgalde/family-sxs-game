// Basque Nevada: stone boys on the skylines, sheepherder carvings in the aspens, sheep bands with their dog,
// and a sheep wagon camp with bread in the dutch oven. Sheep always move off unharmed.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, canvasTex } from './world.js?v=20261227-0955';
import * as MD from './models.js?v=20261227-0955';
import * as MO from './motion.js?v=20261227-0955';

// ---------- stone boys (harri mutilak): tall stacked-rock cairns on the high ground ----------
export function stoneBoy(rnd) {
  const g = new THREE.Group(); const geo = new THREE.DodecahedronGeometry(1, 0); const mats = ['#7d756c', '#8a8178', '#6c645c'].map(c => M({ color: c, roughness: 1, flatShading: true }));
  let y = 0; const H = 2.6 + rnd() * 1.2; while (y < H) { const r = .75 - (y / H) * .4 + (rnd() - .5) * .12; const s = new THREE.Mesh(geo, mats[Math.floor(rnd() * 3)]); s.scale.set(r, .22 + rnd() * .08, r * (.8 + rnd() * .3)); s.position.set((rnd() - .5) * .12, y + .2, (rnd() - .5) * .12); s.rotation.y = rnd() * 6; s.castShadow = true; g.add(s); y += .34; }
  const cap = new THREE.Mesh(geo, mats[0]); cap.scale.set(.3, .28, .3); cap.position.y = y + .2; g.add(cap);
  const mb = MD.mesh('stoneboys', H + .2); if (mb) { for (const c of [...g.children]) g.remove(c); mb.rotation.y = H * 5; g.add(mb); } return g;
}
export function buildStoneBoys(scene, ground, T, rnd) {
  const list = [];
  for (const f of [.24, .52, .8]) { const i = T.atS(T.L * f); let best = null;
    for (let k = 0; k < 14; k++) { const sd = rnd() < .5 ? -1 : 1, off = 45 + rnd() * 45; const x = T.PX[i] + Math.cos(T.PH[i]) * sd * off, z = T.PZ[i] + Math.sin(T.PH[i]) * sd * off; const h = ground(x, z); if (!best || h > best.h) best = { x, z, h }; }
    const g = stoneBoy(rnd); g.position.set(best.x, best.h - .1, best.z); g.scale.setScalar(1.25); scene.add(g); list.push({ x: best.x, z: best.z, s: T.PS[i], g, found: false }); }
  return list;
}

// ---------- carvings left in the aspen bark by Basque sheepherders ----------
const CARVE = [['J.B.', '1938'], ['EUSKADI', '♥'], ['M.U.', '1952'], ['ONGI', 'ETORRI'], ['BILBAO', '1927'], ['P.E.', '1946'], ['GERNIKA', ''], ['AITA', '♥']];
export function buildCarvings(scene, trees, nearRoad, rnd, dry = () => true, initials = '') {
  const out = []; const picks = trees.filter(t => { const d = nearRoad(t.x, t.z); return d > 4.5 && d < 11 && Math.abs(t.lean) < .3; });
  const step = Math.max(1, Math.floor(picks.length / 6));
  for (let k = 0; k < picks.length && out.length < 6; k += step) { const t = picks[k]; const [a, b] = CARVE[out.length % CARVE.length];
    const tex = canvasTex(128, 192, c => { c.clearRect(0, 0, 128, 192); c.strokeStyle = '#2a2420'; c.fillStyle = '#2a2420'; c.lineWidth = 6; c.lineCap = 'round';
      c.font = '900 30px Georgia,serif'; c.textAlign = 'center'; c.fillText(a, 64, 60); if (b === '♥') { c.beginPath(); c.moveTo(64, 150); c.bezierCurveTo(30, 120, 40, 90, 64, 108); c.bezierCurveTo(88, 90, 98, 120, 64, 150); c.stroke(); } else c.fillText(b, 64, 110);
      if (out.length % 3 === 1) { c.beginPath(); c.ellipse(64, 158, 22, 13, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(50, 168); c.lineTo(50, 184); c.moveTo(78, 168); c.lineTo(78, 184); c.stroke(); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .63), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .3, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    const toRoad = nearRoad.dir(t.x, t.z); m.position.set(t.x + Math.sin(toRoad) * (t.r + .03), t.y + 1.6, t.z - Math.cos(toRoad) * (t.r + .03)); m.rotation.y = -toRoad + Math.PI; scene.add(m);
    out.push({ x: t.x, z: t.z, seen: false }); }
  // Batch 24: Michael's real "MU + IU" carving (Dec 21, ledger B05), cut from his photo, on ONE aspen on the Granite run: about 1.5 m up,
  // facing the trail, about 35 cm wide, curved around the trunk. The tree keeps a hand-built trunk (picked in buildAspens) so the carving
  // sits right on its bark. It isn't one of the six Aspen Letters finds.
  { const t = trees.find(t => t.muiu); if (t) { const a = nearRoad.dir(t.x, t.z), dx = Math.sin(a), dz = -Math.cos(a), y = t.y + 1.5, R = t.r * (1 - .2 * 1.7 / (t.h * .92)) + .006;
      /* Dec 27: no wider than about 83 degrees of the trunk, so every letter faces the trail and reads from where you stop */
      const th = Math.min(1.45, .32 / R), W = th * R, H = W * 309 / 256, geo = new THREE.CylinderGeometry(R, R, H, 20, 1, true, -th / 2, th); globalThis.__muiuR = R;
      const mat = new THREE.MeshStandardMaterial({ map: new THREE.TextureLoader().load(new URL('../models/props/carving-mu-iu.png', import.meta.url).href, tx => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; mat.emissiveMap = tx; mat.needsUpdate = true; }), emissive: '#ffffff', emissiveIntensity: .32, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      // the trunk leans a little (as buildAspens tilts it), so the carving follows the trunk's own line, 1.7 m up from its foot
      const tq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(t.ldir), 0, -Math.sin(t.ldir)), t.lean), up = new THREE.Vector3(0, 1.7, 0).applyQuaternion(tq);
      const m = new THREE.Mesh(geo, mat); m.renderOrder = 3; m.position.set(t.x + up.x, t.y - .2 + up.y, t.z + up.z); m.quaternion.copy(tq).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(dx, dz))); m.name = 'muiu'; scene.add(m); out.muiu = { x: t.x + dx * R, z: t.z + dz * R, y }; } }
  // Aspen Carvings reward (Dec 27): the driver's own initials cut into an aspen near the MU + IU tree, facing the trail, scarred like the real one
  if (initials) { const used = new Set(out.map(o => o.x + ',' + o.z)), m0 = trees.find(t => t.muiu); const cands = trees.filter(t => !t.muiu && !used.has(t.x + ',' + t.z) && Math.abs(t.lean) < .25 && t.r > .18 && (() => { const d = nearRoad(t.x, t.z); return d > 3.5 && d < 9; })());
    if (m0) cands.sort((a, b) => Math.hypot(a.x - m0.x, a.z - m0.z) - Math.hypot(b.x - m0.x, b.z - m0.z)); const t = cands[0];
    if (t) { /* Dec 27 review: cut like the real MU + IU on the next tree: straight-sided block letters cut through the bark to pale raw wood,
       a dark scarred rim, and a darker ring of healed bark around them */
      const tex = canvasTex(256, 160, (c, W, H) => { c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 146px "Arial Narrow", "Barlow Condensed", Impact, sans-serif'; c.lineJoin = 'miter'; const X = W / 2, Y = H / 2 + 6;
        const wood = canvasTex(64, 64, (d, w, h) => { d.fillStyle = '#d6b496'; d.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { d.fillStyle = k % 2 ? 'rgba(150,100,70,.35)' : 'rgba(240,215,190,.45)'; d.fillRect(Math.random() * w, 0, 1 + Math.random() * 2, h); } for (let k = 0; k < 30; k++) { d.fillStyle = 'rgba(110,70,45,.4)'; d.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 3 + Math.random() * 8); } }).image;
        c.lineWidth = 26; c.strokeStyle = 'rgba(70,72,58,.32)'; c.strokeText(initials, X, Y);
        c.lineWidth = 13; c.strokeStyle = '#3b2616'; c.strokeText(initials, X, Y);
        c.fillStyle = c.createPattern(wood, 'repeat'); c.fillText(initials, X, Y);
        c.globalCompositeOperation = 'source-atop'; c.lineWidth = 7; c.strokeStyle = 'rgba(70,40,22,.7)'; c.strokeText(initials, X - 3, Y - 3);
        for (let k = 0; k < 90; k++) { c.fillStyle = k % 3 ? 'rgba(235,205,175,.5)' : 'rgba(60,36,20,.55)'; c.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 4, 2 + Math.random() * 6); } });
      const a = nearRoad.dir(t.x, t.z), R = t.r * (1 - .2 * 1.5 / (t.h * .92)) + .007, th = Math.min(1.9, .44 / R), W = th * R, H = W * .62;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 16, 1, true, -th / 2, th), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .3, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .25 }));
      const tq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(t.ldir || 0), 0, -Math.sin(t.ldir || 0)), t.lean || 0), up = new THREE.Vector3(0, 1.5, 0).applyQuaternion(tq);
      m.position.set(t.x + up.x, t.y - .2 + up.y, t.z + up.z); m.quaternion.copy(tq).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(Math.sin(a), -Math.cos(a)))); m.name = 'initials'; scene.add(m); out.initials = { x: t.x, z: t.z }; } }
  return out;
}

// ---------- a sheep band crossing the road, with its dog ----------
let woolM, faceM;
// Batch 24: Michael's approved Meshy sheep (Dec 21, ledger A54 and B06), with moving legs and head (js/motion.js), when it loaded
function sheep() { const rg = MD.rig('moving/sheep', .92 + Math.random() * .16); if (rg) { const g = new THREE.Group(); g.add(rg.root); MO.animate(rg, 'quad'); return { g, legs: [] }; }
  woolM = woolM || M({ color: '#e9e2d2', roughness: 1, flatShading: true }); faceM = faceM || M({ color: '#2a2622', roughness: .9 }); const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.42, 1), woolM); b.scale.set(.85, .75, 1.2); b.position.y = .62; b.castShadow = true; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6), faceM); h.scale.set(.8, .9, 1.3); h.position.set(0, .78, -.55); g.add(h);
  const legs = []; for (const [x, z] of [[-.17, -.3], [.17, -.3], [-.17, .3], [.17, .3]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .4, 5), faceM); l.position.set(x, .2, z); g.add(l); legs.push(l); }
  return { g, legs }; }
function dog() { const g = new THREE.Group(); const blk = M({ color: '#151515', roughness: .8 }), wht = M({ color: '#f2f0ea', roughness: .8 });
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(.17, .5, 4, 8), blk); b.rotation.x = Math.PI / 2; b.position.y = .48; g.add(b);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6), wht); chest.position.set(0, .45, -.28); g.add(chest);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.13, 8, 6), blk); h.position.set(0, .66, -.42); g.add(h); const sn = new THREE.Mesh(new THREE.ConeGeometry(.06, .16, 6), wht); sn.rotation.x = -Math.PI / 2; sn.position.set(0, .63, -.56); g.add(sn);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(.03, .05, .35, 5), blk); tail.position.set(0, .5, .42); tail.rotation.x = .9; g.add(tail);
  const legs = []; for (const [x, z] of [[-.09, -.2], [.09, -.2], [-.09, .2], [.09, .2]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .32, 5), x < 0 ? wht : blk); l.position.set(x, .16, z); g.add(l); legs.push(l); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return { g, legs }; }
export function buildSheepBand(scene, ground, T, f, rnd) {
  const i = T.atS(T.L * f); const head = T.PH[i]; const cx = T.PX[i], cz = T.PZ[i]; const across = head + Math.PI / 2;   // direction the band walks
  const ux = Math.sin(across), uz = -Math.cos(across); const fx = Math.sin(head), fz = -Math.cos(head);
  const start = -9; const flock = [];
  for (let k = 0, n = MD.has('moving/sheep') ? 28 : 34; k < 34; k++) { const ox = start - rnd() * 14, oz = (rnd() - .5) * 12, ph = rnd() * 6; if (k >= n) continue; const s = sheep(); s.ph = ph; s.ox = ox; s.oz = oz; s.hop = 0; s.hx = 0; s.hz = 0; scene.add(s.g); flock.push(s); }
  const d = dog(); scene.add(d.g);
  const band = { s: T.PS[i], cx, cz, ux, uz, fx, fz, t: 0, prog: 0, speed: 0, state: 'wait', flock, dog: d, hurry: 0,
    pos(s) { const a = band.prog + s.ox, b = s.oz; return [cx + ux * a + fx * b + s.hx, cz + uz * a + fz * b + s.hz]; },
    center() { const a = band.prog - 16; return [cx + ux * a, cz + uz * a]; },
    update(dt, car, ground) { band.t += dt;
      if (band.state === 'wait' && car && Math.hypot(car.x - cx, car.z - cz) < 140) band.state = 'cross';
      const target = band.state === 'cross' ? (band.hurry > 0 ? 3.2 : 1.4) : 0; band.speed += (target - band.speed) * Math.min(1, dt * 2); band.hurry = Math.max(0, band.hurry - dt);
      band.prog += band.speed * dt; if (band.prog > 70) { band.state = 'gone'; }
      for (const s of flock) { const [x, z] = band.pos(s); const y = ground(x, z); s.g.position.set(x, y, z); s.g.rotation.y = -across;
        if (car && Math.hypot(car.x - x, car.z - z) < 2.4) {   // the sheep part around the General: step aside along the road so they don't walk back into it
          const sd = Math.sign((x - car.x) * fx + (z - car.z) * fz) || (s.oz < 0 ? -1 : 1); s.hx += fx * sd * 3.5; s.hz += fz * sd * 3.5; s.hop = .5; if (Math.abs(car.v) > 2) band.bumped = (band.bumped || 0) + 1; }
        s.hop = Math.max(0, s.hop - dt); s.g.position.y += s.hop > 0 ? Math.sin(s.hop * 12) * .25 : 0;
        const sw = Math.sin(band.t * 9 * Math.max(.2, band.speed) + s.ph) * .5 * Math.min(1, band.speed); s.legs.forEach((l, k) => l.rotation.x = k % 2 ? sw : -sw); s.g.visible = band.state !== 'gone' || band.prog < 90; }
      // the dog works back and forth behind the band
      const a = band.prog - 28 + Math.sin(band.t * .6) * 2, b = Math.sin(band.t * 1.3) * 8; const x = cx + ux * a + fx * b, z = cz + uz * a + fz * b;
      const px = d.g.position.x, pz = d.g.position.z; d.g.position.set(x, ground(x, z), z); if (Math.hypot(x - px, z - pz) > .001) d.g.rotation.y = Math.atan2(-(x - px), -(z - pz));
      const sw = Math.sin(band.t * 14) * .6; d.legs.forEach((l, k) => l.rotation.x = k % 2 ? sw : -sw); } };
  band.update(0, null, ground);   // in their places from the start: before, the sheep and the dog waited at the middle of Gerlach,
  return band;                    // right in front of the General, until the first frame moved them (Michael, Batch 16)
}

// ---------- sheep wagon camp: canvas-top wagon, stovepipe, fire ring with a dutch oven of bread ----------
export function buildSheepCamp(scene, ground, x, z, face) {
  const g = new THREE.Group(); g.position.set(x, ground(x, z), z); g.rotation.y = face; g.userData.solidBox = [1.25, 2.4]; scene.add(g);
  const wood = M({ color: '#6b4e36', roughness: 1 }), canvas = M({ color: '#f2eee4', roughness: 1, side: THREE.DoubleSide });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.1, .5, 4.4), wood); bed.position.y = 1.05; bed.castShadow = true; g.add(bed);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 4.3, 18, 1, true, Math.PI / 2, Math.PI), canvas); top.rotation.x = Math.PI / 2; top.position.y = 1.3; top.castShadow = true; g.add(top);
  const end = new THREE.Mesh(new THREE.CircleGeometry(1.15, 18, 0, Math.PI), wood); end.position.set(0, 1.3, -2.15); end.rotation.y = Math.PI; g.add(end);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(.7, 1), M({ color: '#2f5a7a' })); door.position.set(0, 1.75, -2.16); door.rotation.y = Math.PI; g.add(door);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, 1.2, 8), M({ color: '#2a2a2a', metalness: .6 })); pipe.position.set(.5, 2.8, .8); g.add(pipe);
  const wg = new THREE.TorusGeometry(.5, .06, 6, 16); for (const [wx, wz] of [[-1.15, -1.4], [1.15, -1.4], [-1.15, 1.4], [1.15, 1.4]]) { const w = new THREE.Mesh(wg, wood); w.position.set(wx, .55, wz); w.rotation.y = Math.PI / 2; g.add(w); }
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, 2), wood); tongue.position.set(0, .6, -3.2); tongue.rotation.x = .25; g.add(tongue);
  // the Meshy sheep wagon (Dec 21) in place of the hand-built one; the fire ring and the bread stay
  { const mw = MD.mesh('sheepwagon', 4.6); if (mw) { for (const c of [...g.children]) c.visible = false; mw.rotation.y = -Math.PI / 2; g.add(mw); } }
  // fire ring with the dutch oven
  const ring = new THREE.Group(); ring.position.set(2.6, 0, -2.2); g.add(ring); const st = M({ color: '#6e655c', roughness: 1, flatShading: true });
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.2, 0), st); r.position.set(Math.cos(a) * .75, .1, Math.sin(a) * .75); ring.add(r); }
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.32, .28, .3, 14), M({ color: '#1c1c1e', metalness: .5, roughness: .5 })); pot.position.y = .3; ring.add(pot);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .05, 14), pot.material); lid.position.set(.5, .05, .55); lid.rotation.z = .2; ring.add(lid);
  const loaf = new THREE.Mesh(new THREE.SphereGeometry(.3, 14, 8, 0, 6.283, 0, Math.PI / 2), M({ color: '#c88a3e', roughness: .8 })); loaf.position.y = .44; loaf.scale.y = .7; ring.add(loaf);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.2, .45, 7), new THREE.MeshBasicMaterial({ color: '#ff9a3a', transparent: true, opacity: .85 })); flame.position.set(0, .2, .45); ring.add(flame);
  const light = new THREE.PointLight(0xff8a3a, 0, 16, 1.6); light.position.y = .9; ring.add(light);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const p = new THREE.Vector3(); ring.getWorldPosition(p);
  return { x: p.x, z: p.z, update(t, lit) { flame.visible = lit; light.intensity = lit ? 6 + Math.sin(t * 12) * 1.5 : 0; flame.scale.y = 1 + Math.sin(t * 15) * .2; } };
}

// ---------- Artzaina (Batch 25): a Basque shepherd up on the ridge past one stone boy, in a txapela and long coat, his makila in hand.
// Honk beside that stone boy and he lifts the makila and waves. Hand-built, no model file. ----------
export function buildShepherd(scene, ground, T, boys) { const sb = boys[1] || boys[0]; if (!sb) return null;
  const i = T.atS(sb.s), dx = sb.x - T.PX[i], dz = sb.z - T.PZ[i], d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  let best = null; for (let k = 0; k < 9; k++) { const a = (k - 4) * .12, r = 55 + (k % 3) * 18; const ca = Math.cos(a), sa = Math.sin(a);
    const x = sb.x + (ux * ca - uz * sa) * r, z = sb.z + (ux * sa + uz * ca) * r, h = ground(x, z); if (!best || h > best.h) best = { x, z, h }; }
  const coat = M({ color: '#6a4f36', roughness: .95 }), dark = M({ color: '#141210', roughness: .9 }), skin = M({ color: '#9b6b4e', roughness: .8 }), wood = M({ color: '#5a4030', roughness: .8 });
  const g = new THREE.Group(); g.position.set(best.x, best.h - .05, best.z); g.rotation.y = Math.atan2(-ux, -uz); g.scale.setScalar(1.35); scene.add(g);
  const part = (geo, mat, x, y, z, par = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  { const pts = [[.0, .42], [.24, .44], [.21, .62], [.18, .9], [.19, 1.0], [.2, 1.18], [.19, 1.36], [.12, 1.48], [.06, 1.52]].map(([r, y]) => new THREE.Vector2(r, y + .12));
    const c = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), coat); c.scale.z = .72; c.castShadow = true; g.add(c); }   // a knee-length sheepskin coat, narrow at the waist
  for (const sx of [-.09, .09]) part(new THREE.CylinderGeometry(.055, .06, .26, 8), dark, sx, .13, .02);   // boots below the coat
  for (const sx of [-.09, .09]) part(new THREE.CylinderGeometry(.068, .062, .5, 8), M({ color: '#3b3a3e', roughness: .95 }), sx, .5, .01);   /* trousers: the coat stops at the knee */
  { const sash = part(new THREE.TorusGeometry(.198, .026, 6, 20), M({ color: '#94241f', roughness: .85 }), 0, .98, 0); sash.rotation.x = Math.PI / 2; sash.scale.set(1, .72, 1); }   /* Batch 25: a red gerriko sash at the waist and a white shirt collar, so he reads as a Basque shepherd and not a dark shape */
  { const col = part(new THREE.CylinderGeometry(.075, .11, .07, 10), M({ color: '#ece6da', roughness: .9 }), 0, 1.5, .01); col.scale.z = .85; }
  for (const sx of [-.17, .17]) { const sh = part(new THREE.SphereGeometry(.085, 10, 8), coat, sx, 1.43, 0); sh.scale.set(1, .8, .9); }   // shoulders
  part(new THREE.CylinderGeometry(.05, .06, .1, 8), skin, 0, 1.53, 0);   // neck
  /* Batch 25 detail, all baked into the same few meshes below: the coat's front opening and a fold down each side, a fleece hem, pockets, and a face (nose, eyes, brows, moustache, ears) */
  { const seam = M({ color: '#3a291b', roughness: .95 }), fleece = M({ color: '#d9cdb4', roughness: 1 });
    part(new THREE.BoxGeometry(.022, .92, .02), seam, 0, 1.0, .148);
    for (const sx of [-1, 1]) { const f = part(new THREE.BoxGeometry(.016, .7, .016), seam, sx * .12, .86, .1); f.rotation.y = sx * .6; f.rotation.z = sx * .05;   // folds
      part(new THREE.BoxGeometry(.075, .07, .018), seam, sx * .1, .8, .138); }   // pockets
    { const fc = part(new THREE.TorusGeometry(.115, .03, 6, 18), fleece, 0, 1.5, .012); fc.rotation.x = Math.PI / 2 - .25; fc.scale.set(1.15, .9, 1); }   // fleece collar
    const hem = part(new THREE.TorusGeometry(.235, .028, 5, 20), fleece, 0, .565, 0); hem.rotation.x = Math.PI / 2; hem.scale.set(1, .72, 1);
    const face = M({ color: '#7d5038', roughness: .8 }), eye = M({ color: '#1a1410', roughness: .6 });
    const nose = part(new THREE.ConeGeometry(.02, .05, 6), face, 0, 1.64, .1); nose.rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) { part(new THREE.SphereGeometry(.011, 6, 4), eye, sx * .034, 1.675, .088); const br = part(new THREE.BoxGeometry(.036, .011, .014), eye, sx * .034, 1.696, .09); br.rotation.z = sx * -.15;
      const ear = part(new THREE.SphereGeometry(.024, 6, 5), skin, sx * .094, 1.655, 0); ear.scale.set(.5, 1, .8); }
    /* Dec 27 review: a fuller face: a drooping moustache, a jaw and chin, heavier brows and a stronger nose, so it reads as a face from the road */
    { const ms = part(new THREE.TorusGeometry(.034, .008, 5, 12, Math.PI), M({ color: '#2a2018', roughness: .9 }), 0, 1.6, .104); ms.scale.set(1, .6, .7);   /* an arch over the mouth, ends hanging down */ }
    { const jw = part(new THREE.SphereGeometry(.075, 12, 8), skin, 0, 1.59, .015); jw.scale.set(1.05, .6, .95); }
    { const nb = part(new THREE.BoxGeometry(.022, .045, .03), face, 0, 1.652, .093); nb.rotation.x = .25; } }
  { const hd = part(new THREE.SphereGeometry(.105, 14, 12), skin, 0, 1.65, .01); hd.scale.set(.9, 1.08, .95); }   // head
  const beret = part(new THREE.CylinderGeometry(.16, .12, .045, 16), dark, 0, 1.755, -.015); beret.rotation.x = -.14; beret.rotation.z = .1;   // txapela, wide and a little tipped
  part(new THREE.SphereGeometry(.016, 6, 4), dark, 0, 1.785, -.02);                    // its little stem
  /* Dec 27 review: shaped arms (upper arm, elbow, forearm bent a little forward, wool cuff) with real hands, and a proper makila: a slim
     medlar walking stick to his hip, brass-capped handle with a braided leather loop, brass ferrule at the foot, planted on the ground */
  const cuffM = M({ color: '#d9cdb4', roughness: 1 }), brass = M({ color: '#b08d48', roughness: .45, metalness: .55 }), strap = M({ color: '#3a2618', roughness: .8 });
  const arm = (sx) => { const a = new THREE.Group(); a.position.set(sx * .2, 1.43, 0); g.add(a);
    part(new THREE.CylinderGeometry(.068, .06, .3, 9), coat, 0, -.15, 0, a); part(new THREE.SphereGeometry(.06, 9, 7), coat, 0, -.3, 0, a);
    const fo = new THREE.Group(); fo.position.set(0, -.3, 0); fo.rotation.x = -.38; a.add(fo);
    part(new THREE.CylinderGeometry(.058, .05, .26, 9), coat, 0, -.13, 0, fo); { const cf = part(new THREE.TorusGeometry(.05, .016, 5, 12), cuffM, 0, -.255, 0, fo); cf.rotation.x = Math.PI / 2; }
    part(new THREE.CylinderGeometry(.03, .034, .05, 8), skin, 0, -.285, 0, fo);   /* wrist */
    const palm = part(new THREE.BoxGeometry(.062, .075, .032), skin, 0, -.34, .004, fo); palm.rotation.y = sx * .15;
    const fing = part(new THREE.BoxGeometry(.058, .05, .028), skin, 0, -.39, .016, fo); fing.rotation.x = -.35;   /* fingers, a little curled */
    const th = part(new THREE.CylinderGeometry(.011, .012, .045, 6), skin, -sx * .034, -.335, .02, fo); th.rotation.z = -sx * .5;
    return [a, fo]; };
  const [lArm, lFore] = arm(-1); lArm.rotation.z = -.1;
  const [rArm, rFore] = arm(1);
  { const mk = new THREE.Group(); mk.position.set(0, -.36, .028); mk.rotation.x = .38; rFore.add(mk);   /* stands upright when the arm hangs; the hand grips it below the handle */
    part(new THREE.CylinderGeometry(.013, .016, .98, 7), wood, 0, -.38, 0, mk);   /* the medlar shaft, from the hand down to the ground */
    part(new THREE.CylinderGeometry(.017, .016, .05, 8), brass, 0, -.89, 0, mk); part(new THREE.ConeGeometry(.016, .04, 8), brass, 0, -.935, 0, mk).rotation.x = Math.PI;   /* ferrule and point */
    part(new THREE.CylinderGeometry(.018, .015, .1, 8), brass, 0, .1, 0, mk); part(new THREE.SphereGeometry(.022, 8, 6), brass, 0, .155, 0, mk);   /* the brass handle and its cap */
    const lp = part(new THREE.TorusGeometry(.04, .005, 4, 12), strap, 0, .05, .022, mk); lp.rotation.y = Math.PI / 2; lp.scale.set(1, 1.3, 1);   /* braided leather loop */
    mk.name = 'makila'; }
  /* the parts of the body, and of each arm, become one mesh each with colours per vertex: a handful of models instead of seventeen, so the run stays in its memory budget */
  const bake = par => { const ms = par.children.filter(c => c.isMesh); if (ms.length < 2) return; const geos = ms.map(m => { m.updateMatrix(); let q = m.geometry.clone().applyMatrix4(m.matrix); q = q.index ? q.toNonIndexed() : q; if (q.attributes.uv) q.deleteAttribute('uv');
      const c = m.material.color, n = q.attributes.position.count, cl = new Float32Array(n * 3); for (let k = 0; k < n; k++) cl.set([c.r, c.g, c.b], k * 3); q.setAttribute('color', new THREE.BufferAttribute(cl, 3)); return q; });
    const one = new THREE.Mesh(mergeGeometries(geos, false), M({ vertexColors: true, roughness: .9 })); one.castShadow = true; ms.forEach(m => { par.remove(m); m.geometry.dispose(); }); geos.forEach(q => q.dispose()); par.add(one); };
  bake(g); bake(lArm); bake(rArm); bake(lFore); bake(rFore); bake(rFore.getObjectByName('makila'));
  rArm.rotation.z = .1; g.traverse(o => { o.userData.noCull = true; });   /* far up on the ridge: always drawn, so he's there when you look */
  let t = -1; return { x: sb.x, z: sb.z, g, wave() { if (t < 0) t = 0; }, get busy() { return t >= 0; }, update(dt) { if (t < 0) return; t += dt;
    const up = Math.min(1, t / .6) * (t > 3.6 ? Math.max(0, 1 - (t - 3.6) / .6) : 1); rArm.rotation.z = .1 + up * 2.75 + Math.sin(t * 7) * .35 * up; if (t > 4.3) { t = -1; rArm.rotation.z = .1; } } }; }
