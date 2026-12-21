// Three family Easter eggs (Michael's picks, Dec 20):
// "M + I" behind the Gerlach school at night, a wish on a star at the finish, and Barrett's rabbit.
import * as THREE from 'three';
import { M, canvasTex } from './world.js?v=20261221-0020';

// ---------- the Gerlach school, with an old cottonwood behind it carrying a carved heart ----------
export function buildSchool(scene, ground) {
  const g = new THREE.Group(); scene.add(g); const sx = -50, sz = 20; g.position.set(sx, ground(sx, sz), sz); g.rotation.y = Math.PI / 2;
  const wall = M({ color: '#c9b79a', roughness: .9 }), trim = M({ color: '#5a6a7a', roughness: .7 }), roofM = M({ color: '#6e6a66', roughness: .6, metalness: .3 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(18, 4.2, 9), wall); b.position.y = 2.1; b.castShadow = b.receiveShadow = true; g.add(b);
  const r = new THREE.Mesh(new THREE.BoxGeometry(18.8, .4, 9.8), roofM); r.position.y = 4.4; g.add(r);
  for (let k = -3; k <= 3; k++) { if (!k) continue; const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), M({ color: '#2a3038', roughness: .3 })); w.position.set(k * 2.4, 2.3, 4.52); g.add(w); const f = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, .05), trim); f.position.set(k * 2.4, 2.3, 4.5); g.add(f); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.4, .1), trim); door.position.set(0, 1.2, 4.52); g.add(door);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, .7), M({ map: canvasTex(512, 72, c => { c.fillStyle = '#efe8da'; c.fillRect(0, 0, 512, 72); c.font = '800 40px Georgia,serif'; c.fillStyle = '#2e3e52'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GERLACH SCHOOL', 256, 38); }) })); sign.position.set(0, 3.7, 4.53); g.add(sign);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, 8, 8), M({ color: '#d8d8d8', metalness: .6 })); pole.position.set(10.5, 4, 6); g.add(pole);
  // behind the school: an old cottonwood, the heart carved low on its trunk
  const tree = new THREE.Group(); tree.position.set(-2, 0, -9.5); g.add(tree);
  const bark = M({ color: '#6e6258', roughness: 1, flatShading: true }); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.55, .8, 5, 9), bark); trunk.position.y = 2.5; trunk.castShadow = true; tree.add(trunk);
  for (const [a, t] of [[.6, .5], [-.7, .4], [2.4, .55]]) { const lim = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, 4, 6), bark); lim.position.set(Math.cos(a) * 1.2, 5.6, Math.sin(a) * 1.2); lim.rotation.set(Math.sin(a) * t, 0, -Math.cos(a) * t); tree.add(lim); }
  const leaf = M({ color: '#7a8a4a', roughness: 1, flatShading: true }); for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8 + Math.random(), 1), leaf); c.position.set((Math.random() - .5) * 4, 7.2 + Math.random() * 1.5, (Math.random() - .5) * 4); tree.add(c); }
  const heartTex = canvasTex(128, 128, c => { c.clearRect(0, 0, 128, 128); c.strokeStyle = '#ffd9a0'; c.lineWidth = 5; c.beginPath(); c.moveTo(64, 108); c.bezierCurveTo(10, 70, 14, 20, 64, 38); c.bezierCurveTo(114, 20, 118, 70, 64, 108); c.stroke(); c.font = '700 30px Georgia,serif'; c.fillStyle = '#ffd9a0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M + I', 64, 60); c.font = '700 22px Georgia,serif'; c.fillText('\u201999', 64, 84); });
  const hm = new THREE.MeshStandardMaterial({ map: heartTex, transparent: true, color: '#3a2e26', emissive: '#ffb860', emissiveMap: heartTex, emissiveIntensity: 0, depthWrite: false });
  const heart = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), hm); heart.position.set(0, 1.6, -.76); heart.rotation.y = Math.PI; tree.add(heart);
  const glow = new THREE.PointLight(0xffb860, 0, 6, 2); glow.position.set(0, 1.6, -1.4); tree.add(glow);
  g.updateMatrixWorld(true); const wp = new THREE.Vector3(); heart.getWorldPosition(wp);
  return { x: wp.x, z: wp.z, lit: 0, light(on) { this.lit = on ? 1 : 0; }, update(dt) { const k = hm.emissiveIntensity + ((this.lit ? 1.4 : 0) - hm.emissiveIntensity) * Math.min(1, dt * 1.5); hm.emissiveIntensity = k; glow.intensity = k * 4; } };
}

// ---------- a wish on a star: a shooting star crosses, and the family's names hang in the sky as constellations ----------
export function buildWish(scene, names) {
  const g = new THREE.Group(); g.visible = false; scene.add(g); const items = [];
  const shapes = [[[0, 0], [1, .5], [2, .2], [2.8, .9]], [[0, 0], [.8, .9], [1.7, .6], [2.2, 1.4]], [[0, .4], [.9, 0], [1.6, .8], [2.6, .5]], [[0, 0], [.6, .7], [1.5, .9], [2.3, .3]], [[0, .6], [.7, 0], [1.4, .5], [1.9, 1.2]]];
  const starM = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, fog: false, depthWrite: false });
  names.forEach((n, k) => { const grp = new THREE.Group(); const pts = shapes[k % 5].map(([x, y]) => new THREE.Vector3(x * 9, y * 9, 0));
    pts.forEach(p => { const s = new THREE.Mesh(new THREE.SphereGeometry(.55, 8, 6), starM); s.position.copy(p); grp.add(s); });
    const lm = new THREE.LineBasicMaterial({ color: '#a8c8ff', transparent: true, opacity: 0, fog: false, depthWrite: false }); grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lm));
    const t = canvasTex(256, 64, c => { c.clearRect(0, 0, 256, 64); c.font = '600 40px Georgia,serif'; c.fillStyle = '#e8f0ff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#7aa8ff'; c.shadowBlur = 12; c.fillText(n, 128, 32); });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, fog: false, depthWrite: false })); sp.scale.set(30, 7.5, 1); sp.position.set(12, -6, 0); grp.add(sp);
    g.add(grp); items.push({ grp, lm, sp }); });
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(.25, .02, 26, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, fog: false, depthWrite: false })); trail.rotation.z = Math.PI / 2; scene.add(trail);
  return { g, t: -1, start(cx, cy, cz, yaw) { this.t = 0; this.yaw = yaw; g.visible = true; const fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = Math.sin(yaw);
      items.forEach((it, k) => { const row = k < 3 ? 0 : 1, col = row ? k - 3.5 : k - 1, u = col * 34 - 12; it.grp.position.set(cx + fx * 190 + rx * u, cy + 72 - row * 30, cz + fz * 190 + rz * u); it.grp.rotation.y = -yaw; });
      this.sx = cx + fx * 200 - rx * 140; this.sz = cz + fz * 200 - rz * 140; this.sy = cy + 95; this.rx = rx; this.rz = rz; },
    update(dt) { if (this.t < 0) return; this.t += dt; const t = this.t;
      const u = Math.min(1, t / 1.6); trail.position.set(this.sx + this.rx * 280 * u, this.sy - 30 * u, this.sz + this.rz * 280 * u); trail.rotation.y = -this.yaw; trail.material.opacity = t < 1.6 ? Math.sin(u * Math.PI) : 0;
      const a = Math.max(0, Math.min(1, (t - 1.8) / 1.5)) * (t > 11 ? Math.max(0, 1 - (t - 11) / 2) : 1);
      starM.opacity = a; items.forEach(it => { it.lm.opacity = a * .5; it.sp.material.opacity = a; }); if (t > 13.2) { this.t = -2; g.visible = false; } } };
}

// ---------- Barrett's rabbit: a jackrabbit races beside the General; keep pace and Barrett gets a "Good boy" ----------
export function rabbitStep(R, w, dt, makeRabbit, cb) { const rb = R.rabbit;
  if (!rb.a) { if (!rb.done && R.state === 'go' && R.s > rb.at && R.v > 10) { const a = makeRabbit(); rb.a = a; rb.t = 0; rb.pace = 0; rb.off = 6; rb.spd = 13 + Math.random() * 5; cb.start(); } return; }
  rb.t += dt; const a = rb.a.g; const fx = Math.sin(R.yaw), fz = -Math.cos(R.yaw), rx = Math.cos(R.yaw), rz = Math.sin(R.yaw);
  // the rabbit runs at its own pace; the gap opens or closes with your speed
  const target = rb.leaving ? rb.spd * 1.8 : rb.spd + Math.sin(rb.t * .8) * 2; rb.off += (target - R.v) * dt; rb.off = Math.max(-14, Math.min(26, rb.off));
  const side = 5.2 + Math.sin(rb.t * 2) * .6 + (rb.leaving ? (rb.t - rb.leaveT) * 6 : 0); const x = R.x + fx * (2 + rb.off) + rx * side, z = R.z + fz * (2 + rb.off) + rz * side;
  a.position.set(x, w.ground(x, z) + Math.abs(Math.sin(rb.t * 11)) * .35, z); a.rotation.y = -R.yaw + Math.PI + (rb.leaving ? -.8 : 0); rb.a.legs.forEach((l, k) => l.rotation.x = Math.sin(rb.t * 18) * (k % 2 ? .9 : -.9));
  if (!rb.leaving) { if (Math.abs(rb.off) < 6) rb.pace += dt; else rb.pace = Math.max(0, rb.pace - dt * .5);
    if (rb.pace > 4) { rb.leaving = true; rb.leaveT = rb.t; cb.goodBoy(); } else if (rb.t > 14 || Math.abs(rb.off) > 24) { rb.leaving = true; rb.leaveT = rb.t; cb.gone(); } }
  else if (rb.t - rb.leaveT > 3) { a.visible = false; rb.done = true; rb.a = null; } }

// ---------- birthday surprises: only on that player's birthday, only when they drive ----------
export function buildBirthday(scene, w, name) {
  const g = new THREE.Group(); scene.add(g); const N = w.PS.length;
  const at = (s, off) => { let i = 0; while (i < N - 1 && w.PS[i] < s) i++; const j = Math.min(N - 1, i + 1); let tx = w.PX[j] - w.PX[i], tz = w.PZ[j] - w.PZ[i]; const n = Math.hypot(tx, tz) || 1; tx /= n; tz /= n; return { x: w.PX[i] - tz * off, z: w.PZ[i] + tx * off, rx: -tz, rz: tx }; };
  const txt = `ZORIONAK, ${name.toUpperCase()}!`;
  const banTex = canvasTex(1024, 160, c => { const gr = c.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#d6336c'); gr.addColorStop(.5, '#f2b632'); gr.addColorStop(1, '#1f9aa6'); c.fillStyle = gr; c.fillRect(0, 0, 1024, 160); c.fillStyle = 'rgba(255,255,255,.18)'; for (let x = 0; x < 1024; x += 40) c.fillRect(x, 0, 18, 160);
    c.font = '900 92px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = '#2a1a22'; c.strokeText(txt, 512, 84, 980); c.fillStyle = '#fff'; c.fillText(txt, 512, 84, 980); });
  const ban = (x, y, z, rotY, wdt) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(wdt, wdt * 160 / 1024), new THREE.MeshStandardMaterial({ map: banTex, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: banTex, emissiveIntensity: .3 })); m.position.set(x, y, z); m.rotation.y = rotY; g.add(m); return m; };
  ban(15, w.ground(15, -14) + 9.5, -11.6, .3, 9);   // across the Gerlach water tower
  const f = at(w.finish.s, 0); ban(f.x, w.ground(f.x, f.z) + 6.6, f.z, Math.atan2(f.rx, f.rz) - Math.PI / 2, 8);
  // balloons at the start
  const cols = ['#d6336c', '#f2b632', '#1f9aa6', '#ffffff', '#8a5ad6']; const balloons = [];
  for (let k = 0; k < 24; k++) { const sd = k % 2 ? 1 : -1, p = at(6 + k * 1.4, sd * (4.6 + Math.random() * 1.5)); const b = new THREE.Mesh(new THREE.SphereGeometry(.4, 12, 10), new THREE.MeshStandardMaterial({ color: cols[k % 5], roughness: .25 })); b.scale.y = 1.2; const h = 2.6 + Math.random() * 2.2; b.position.set(p.x, w.ground(p.x, p.z) + h, p.z); g.add(b); balloons.push({ b, h, ph: Math.random() * 6 });
    const s = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, h, 3), new THREE.MeshBasicMaterial({ color: '#ddd' })); s.position.set(p.x, w.ground(p.x, p.z) + h / 2, p.z); g.add(s); }
  // confetti over the start
  const CN = 500, cg = new THREE.BufferGeometry(), cp = new Float32Array(CN * 3), cc = new Float32Array(CN * 3), col = new THREE.Color();
  for (let i = 0; i < CN; i++) { cp.set([(Math.random() - .5) * 26, Math.random() * 14, -Math.random() * 30 + 6], i * 3); col.set(cols[i % 5]); cc.set([col.r, col.g, col.b], i * 3); }
  cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const conf = new THREE.Points(cg, new THREE.PointsMaterial({ size: .13, vertexColors: true })); conf.position.set(0, w.ground(0, 0), 0); conf.frustumCulled = false; g.add(conf);
  // the birthday cake, halfway down the trail
  const cake = new THREE.Group(); const icing = new THREE.MeshStandardMaterial({ color: '#fff4f8', roughness: .5 }), pink = new THREE.MeshStandardMaterial({ color: '#f48aa8', roughness: .5 });
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .35, 20), pink); t1.position.y = .18; cake.add(t1); const t2 = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 20), icing); t2.position.y = .5; cake.add(t2);
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; const cnd = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .2, 6), new THREE.MeshStandardMaterial({ color: cols[k] })); cnd.position.set(Math.cos(a) * .25, .75, Math.sin(a) * .25); cake.add(cnd); const fl = new THREE.Mesh(new THREE.SphereGeometry(.035, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffcf5a' })); fl.position.set(Math.cos(a) * .25, .88, Math.sin(a) * .25); cake.add(fl); }
  const cpnt = at(w.finish.s * .5, 0); cake.position.set(cpnt.x, w.ground(cpnt.x, cpnt.z) + .4, cpnt.z); cake.scale.setScalar(1.4); g.add(cake);
  return { cake: { x: cpnt.x, z: cpnt.z, taken: false, o: cake },
    update(t, dt) { balloons.forEach(q => q.b.position.y += Math.sin(t * 1.4 + q.ph) * .003); const pa = cg.attributes.position; for (let i = 0; i < CN; i++) { let y = pa.getY(i) - dt * (1.2 + (i % 5) * .2); if (y < 0) y += 14; pa.setXYZ(i, pa.getX(i) + Math.sin(t * 2 + i) * .01, y, pa.getZ(i)); } pa.needsUpdate = true; cake.rotation.y += dt; } };
}
