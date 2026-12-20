// The trail world: terrain, the dirt road, Gerlach at the start, the finish line,
// sagebrush, rocks, pickups and wildlife. Everything is built from the trail's seed.
import * as THREE from 'three';

export const C = h => new THREE.Color(h);
export const M = o => new THREE.MeshStandardMaterial(o);
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi; const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, z, o = 4) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, z * f); n += a; a *= .5; f *= 2.03; } return s / n; };

export const ROAD_W = 7;          // dirt road width in meters
const START_STRAIGHT = 140;       // straight run out of Gerlach

export function buildWorld(scene, trail, rnd) {
  const off = trail.seed * 97.3;   // shifts the noise so each trail looks different
  const L = trail.len;

  // ---------- the trail line ----------
  const ctrl = [new THREE.Vector3(0, 0, 60), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -START_STRAIGHT * .5), new THREE.Vector3(0, 0, -START_STRAIGHT)];
  let x = 0, z = -START_STRAIGHT, head = 0, len = START_STRAIGHT;
  while (len < L + 200) {
    head += (rnd() - .5) * 1.1; head = Math.max(-1.25, Math.min(1.25, head)); // keep it heading mostly north
    const step = 70 + rnd() * 70; x += Math.sin(head) * step; z -= Math.cos(head) * step; len += step;
    ctrl.push(new THREE.Vector3(x, 0, z));
  }
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  const total = curve.getLength();
  const sStart = curve.getLengths(400)[0]; // 0
  const N = Math.floor(total / 2);
  const pts = curve.getSpacedPoints(N);
  // arc length of the point that sits at the start banner (z=0)
  let i0 = 0; for (let i = 0; i < pts.length; i++) if (pts[i].z <= 0) { i0 = i; break; }
  const PX = new Float32Array(pts.length), PZ = new Float32Array(pts.length), PY = new Float32Array(pts.length), PH = new Float32Array(pts.length), PS = new Float32Array(pts.length);
  for (let i = 0; i < pts.length; i++) { PX[i] = pts[i].x; PZ[i] = pts[i].z; PS[i] = (i - i0) * (total / N); }
  for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; PH[i] = Math.atan2(b.x - a.x, -(b.z - a.z)); }
  const finishI = Math.min(pts.length - 2, i0 + Math.round(L / (total / N)));

  // ---------- height ----------
  const sideM = trail.side;
  function raw(x, z) {
    let h = (fbm(x * .012 + off, z * .012, 4) - .5) * 26 * trail.hills;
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
  const townFlat = (x, z) => 1 - ss(120, 200, Math.hypot(x, z - 10));
  function ground(x, z) {
    let h = raw(x, z) * (1 - townFlat(x, z));
    const n = nearest(x, z);
    if (n) { const w = ss(ROAD_W * .5 + 1, ROAD_W * .5 + 16, n.d); h = PY[n.i] * (1 - w) + h * w;
      if (n.d < ROAD_W * .5 + .5) h += (fbm(x * .9, z * .9, 2) - .5) * .12; }      // ruts and washboard
    return h;
  }
  function info(x, z) { const n = nearest(x, z, 3); if (!n) return { d: 999, s: 0, i: 0, head: 0 }; return { d: n.d, s: PS[n.i], i: n.i, head: PH[n.i] }; }

  // ---------- textures ----------
  const grit = canvasTex(256, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 170 + Math.random() * 85; d.data[i * 4] = v; d.data[i * 4 + 1] = v; d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(60,45,30,${Math.random() * .4})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 2.2, 0, 7); g.fill(); } });
  grit.wrapS = grit.wrapT = THREE.RepeatWrapping;

  // ---------- terrain chunks along the corridor ----------
  const CH = 128, SEG = 22, groundGroup = new THREE.Group(); scene.add(groundGroup);
  const sage = C('#9b8b6c'), dirt = C('#a8916f'), rock = C('#6f5f52'), rock2 = C('#8a6d58'), gravel = C('#a48b6a'), playa = C('#e4ddcd');
  const tmat = M({ vertexColors: true, map: grit, roughness: 1, metalness: 0 }); grit.repeat.set(24, 24);
  const made = new Set(); const col = new THREE.Color();
  for (let i = 0; i < pts.length; i += 10) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    const cx = Math.floor(PX[i] / CH) + dx, cz = Math.floor(PZ[i] / CH) + dz, k = cx + ',' + cz; if (made.has(k)) continue; made.add(k);
    const geo = new THREE.PlaneGeometry(CH, CH, SEG, SEG); geo.rotateX(-Math.PI / 2); geo.translate(cx * CH + CH / 2, 0, cz * CH + CH / 2);
    const p = geo.attributes.position, cols = [];
    for (let v = 0; v < p.count; v++) { const X = p.getX(v), Z = p.getZ(v), Y = ground(X, Z); p.setY(v, Y);
      const nn = fbm(X * .02 + off, Z * .02, 3); col.copy(sage).lerp(dirt, nn); col.lerp(nn > .5 ? rock2 : rock, ss(6, 16, Y - (PY[nearest(X, Z, 3)?.i ?? 0] || 0)) * .6);
      const nr = nearest(X, Z, 1); if (nr) col.lerp(gravel, 1 - ss(ROAD_W * .5, ROAD_W * .5 + 4, nr.d));
      if (trail.id === 'hole' || trail.id === 'empire') col.lerp(playa, ss(.55, .8, fbm(X * .004, Z * .004, 2)) * .5);
      const vv = .85 + fbm(X * .2, Z * .2, 2) * .3; cols.push(col.r * vv, col.g * vv, col.b * vv); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, tmat); m.receiveShadow = true; groundGroup.add(m);
  }

  // far mountains: a big low-res ring that stays well below the corridor
  { const geo = new THREE.PlaneGeometry(16000, 16000, 140, 140); geo.rotateX(-Math.PI / 2);
    const cx = (PX[0] + PX[finishI]) / 2, cz = (PZ[0] + PZ[finishI]) / 2; geo.translate(cx, 0, cz);
    const p = geo.attributes.position, cols = []; const snow = C('#d9d6d0'), far = C('#7d6c5c'), farB = C('#9a8a70');
    for (let v = 0; v < p.count; v++) { const X = p.getX(v), Z = p.getZ(v);
      let dmin = 1e9; for (let i = 0; i < pts.length; i += 20) { const d = (PX[i] - X) ** 2 + (PZ[i] - Z) ** 2; if (d < dmin) dmin = d; } dmin = Math.sqrt(dmin);
      const ridge = 1 - Math.abs(fbm(X * .0012 + off, Z * .0012, 5) * 2 - 1);
      let Y = ss(450, 3200, dmin) * (60 + 520 * ridge * fbm(X * .0007, Z * .0007 + off, 3)) - 30 * (1 - ss(300, 450, dmin)) - 4;
      p.setY(v, Y); col.copy(farB).lerp(far, ss(60, 300, Y)); col.lerp(snow, ss(420, 560, Y) * .8); cols.push(col.r, col.g, col.b); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, M({ vertexColors: true, roughness: 1 }))); }

  // ---------- road ribbon ----------
  const roadTex = canvasTex(256, 1024, (g, w, h) => { g.fillStyle = '#977c5b'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = Math.random(); g.fillStyle = v < .5 ? `rgba(70,52,34,${Math.random() * .35})` : `rgba(235,220,195,${Math.random() * .3})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    for (const c of [.3, .7]) { const gr = g.createLinearGradient(w * (c - .09), 0, w * (c + .09), 0); gr.addColorStop(0, 'rgba(90,68,45,0)'); gr.addColorStop(.5, 'rgba(80,60,40,.55)'); gr.addColorStop(1, 'rgba(90,68,45,0)'); g.fillStyle = gr; g.fillRect(w * (c - .09), 0, w * .18, h); }
    const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(164,139,106,1)'); e.addColorStop(.12, 'rgba(164,139,106,0)'); e.addColorStop(.88, 'rgba(164,139,106,0)'); e.addColorStop(1, 'rgba(164,139,106,1)'); g.fillStyle = e; g.fillRect(0, 0, w, h); });
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
  { const pos = [], uv = [], idx = []; const hw = ROAD_W / 2;
    for (let i = 0; i < pts.length; i++) { const nx = Math.cos(PH[i]), nz = Math.sin(PH[i]);
      for (const s of [-1, 1]) { const X = PX[i] + nx * hw * s, Z = PZ[i] + nz * hw * s; pos.push(X, ground(X, Z) + .05, Z); uv.push(s < 0 ? 0 : 1, PS[i] / 9); }
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const road = new THREE.Mesh(geo, M({ map: roadTex, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); road.receiveShadow = true; scene.add(road); }

  // ---------- Gerlach: water tower, a few buildings, start banner ----------
  const town = buildGerlach(scene, ground);

  // ---------- finish line ----------
  const fin = { x: PX[finishI], z: PZ[finishI], head: PH[finishI], s: PS[finishI] };
  { const flagTex = canvasTex(1024, 160, (g, w, h) => { for (let x = 0; x < 32; x++) for (let y = 0; y < 5; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#f2f2ee'; g.fillRect(x * 32, y * 32, 32, 32); }
      g.fillStyle = 'rgba(232,98,28,.96)'; g.fillRect(150, 22, 724, 116); g.fillStyle = '#fff'; g.font = '900 60px Arial Black,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(trail.name.toUpperCase(), 512, 82); });
    const gfin = new THREE.Group(); gfin.position.set(fin.x, ground(fin.x, fin.z), fin.z); gfin.rotation.y = -fin.head; scene.add(gfin);
    const pm = M({ color: '#5a4634', roughness: 1 }); for (const x of [-5.4, 5.4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, 5.6, 8), pm); p.position.set(x, 2.8, 0); p.castShadow = true; gfin.add(p); }
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), M({ map: flagTex, side: THREE.DoubleSide, roughness: .9, emissive: '#ffffff', emissiveMap: flagTex, emissiveIntensity: .15 })); ban.position.set(0, 4.7, 0); gfin.add(ban);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 1.2), new THREE.MeshBasicMaterial({ map: canvasTex(256, 32, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#eee'; g.fillRect(x * 16, y * 16, 16, 16); } }), polygonOffset: true, polygonOffsetFactor: -4 }));
    line.rotation.x = -Math.PI / 2; line.position.y = .12; gfin.add(line); }

  // ---------- sagebrush & decorative rocks ----------
  { const geo = new THREE.IcosahedronGeometry(1, 1); { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = .75 + hash(x * 3, z * 3 + y) * .5; p.setXYZ(i, x * n, y * n * .7, z * n); } geo.computeVertexNormals(); }
    const count = Math.min(9000, Math.round(L * 2.6)); const inst = new THREE.InstancedMesh(geo, M({ color: '#ffffff', roughness: 1, flatShading: true }), count);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(); let k = 0, tries = 0;
    while (k < count && tries++ < count * 4) { const i = Math.floor(rnd() * pts.length); const side = rnd() < .5 ? -1 : 1; const d = ROAD_W * .5 + 2.5 + Math.pow(rnd(), 1.4) * 180;
      const x = PX[i] + Math.cos(PH[i]) * d * side + (rnd() - .5) * 8, z = PZ[i] + Math.sin(PH[i]) * d * side + (rnd() - .5) * 8;
      const nn = nearest(x, z); if (nn && nn.d < ROAD_W * .5 + 2) continue; if (townFlat(x, z) > .5 && rnd() < .7) continue;
      const sc = .25 + rnd() * .5; s.set(sc * (1 + rnd() * .4), sc, sc * (1 + rnd() * .4)); p.set(x, ground(x, z) + sc * .35, z); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6); m.compose(p, q, s); inst.setMatrixAt(k, m);
      c.set(rnd() < .5 ? '#6f7a5e' : '#86846a').multiplyScalar(.7 + rnd() * .25); inst.setColorAt(k, c); k++; }
    inst.count = k; inst.castShadow = true; inst.receiveShadow = true; scene.add(inst); }

  // ---------- obstacles: rocks on and beside the road ----------
  const obstacles = [];
  { const rg = new THREE.DodecahedronGeometry(1, 0); const rm = M({ color: '#ffffff', roughness: .95, flatShading: true });
    const n = Math.round(L / 80); const inst = new THREE.InstancedMesh(rg, rm, n); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    for (let k = 0; k < n; k++) { const sAt = 200 + rnd() * (L - 260); const i = Math.min(pts.length - 1, i0 + Math.round(sAt / (total / N)));
      const lat = rnd() < .35 ? (rnd() - .5) * (ROAD_W - 2) : (rnd() < .5 ? -1 : 1) * (ROAD_W / 2 - .3 + rnd() * 3); const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat;
      const r = .35 + rnd() * .45; s.set(r, r * .7, r * 1.1); p.set(x, ground(x, z) + r * .2, z); q.setFromEuler(new THREE.Euler(rnd(), rnd() * 6, rnd())); m.compose(p, q, s); inst.setMatrixAt(k, m);
      c.set(rnd() < .5 ? '#6b4a38' : '#57504a'); inst.setColorAt(k, c); obstacles.push({ x, z, r: r * .95, kind: 'rock' }); }
    inst.castShadow = true; scene.add(inst); }

  // ---------- pickups: red fuel and white water cans ----------
  const pickups = [];
  { let sAt = 380, red = true; while (sAt < L - 80) { const i = Math.min(pts.length - 1, i0 + Math.round(sAt / (total / N))); const lat = (rnd() - .5) * (ROAD_W - 2.5);
      const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat; pickups.push(makeCan(scene, red ? 'fuel' : 'water', x, z, ground(x, z)));
      red = !red; sAt += 260 + rnd() * 200; } }

  // ---------- wildlife ----------
  const animals = [];
  { const kinds = ['cattle', 'pronghorn', 'jackrabbit', 'mule deer', 'wild horses', 'burros', 'coyote', 'cattle', 'jackrabbit', 'pronghorn'];
    let sAt = 260 + rnd() * 120; while (sAt < L - 120) { const kind = kinds[Math.floor(rnd() * kinds.length)]; const i = Math.min(pts.length - 1, i0 + Math.round(sAt / (total / N)));
      const herd = kind === 'cattle' ? 3 : kind === 'wild horses' ? 3 : kind === 'pronghorn' ? 2 : kind === 'burros' ? 2 : 1; const side = rnd() < .5 ? -1 : 1;
      for (let h = 0; h < herd; h++) { const lat = side * (ROAD_W * .5 + 10 + h * 3 + rnd() * 4); const along = (rnd() - .5) * 8 + h * 2.5;
        const x = PX[i] + Math.cos(PH[i]) * lat - Math.sin(PH[i]) * along, z = PZ[i] + Math.sin(PH[i]) * lat + Math.cos(PH[i]) * along;
        animals.push(makeAnimal(scene, kind, x, z, ground(x, z), PH[i], -side, sAt, rnd)); }
      sAt += 230 + rnd() * 260; }
    // rattlesnakes coiled on the road
    let sn = 520 + rnd() * 300; while (sn < L - 100) { const i = Math.min(pts.length - 1, i0 + Math.round(sn / (total / N))); const lat = (rnd() - .5) * (ROAD_W - 2);
      const x = PX[i] + Math.cos(PH[i]) * lat, z = PZ[i] + Math.sin(PH[i]) * lat; animals.push(makeSnake(scene, x, z, ground(x, z), sn)); sn += 600 + rnd() * 500; } }

  return { ground, info, curve, PX, PZ, PH, PS, i0, finish: fin, length: L, obstacles, pickups, animals, town };
}

// ---------- Gerlach ----------
function buildGerlach(scene, ground) {
  const g = new THREE.Group(); scene.add(g);
  const flagTex = canvasTex(1024, 128, (c, w, h) => { for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) { c.fillStyle = (x + y) % 2 ? '#111' : '#f2f2ee'; c.fillRect(x * 32, y * 32, 32, 32); } c.fillStyle = 'rgba(232,98,28,.95)'; c.fillRect(300, 18, 424, 92); c.fillStyle = '#fff'; c.font = '900 64px Arial Black,Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GERLACH', 512, 66); });
  const pm = M({ color: '#5a4634', roughness: 1 }); for (const x of [-5.2, 5.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.12, .14, 5.2, 8), pm); p.position.set(x, 2.6, -2); p.castShadow = true; g.add(p); }
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.2), M({ map: flagTex, side: THREE.DoubleSide, roughness: .9 })); ban.position.set(0, 4.4, -2); g.add(ban);
  // the 1909 redwood water tank: barn red, steel bands, green cone roof, on timber legs
  const tower = new THREE.Group(); tower.position.set(15, ground(15, -14), -14); g.add(tower);
  { const red = M({ color: '#8e2b1f', roughness: .85 });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.66, 3.66, 4, 40), red); tank.position.y = 6.6; tank.castShadow = true; tower.add(tank);
    const bandM = M({ color: '#3a3633', metalness: .6, roughness: .5 }); for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(3.69, .035, 6, 40), bandM); b.rotation.x = Math.PI / 2; b.position.y = 4.85 + i * .5; tower.add(b); }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.95, 1.7, 40), M({ color: '#4e6a3f', roughness: .9 })); roof.position.y = 9.45; roof.castShadow = true; tower.add(roof);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8), red); fin.position.y = 10.4; tower.add(fin);
    const pg = new THREE.BoxGeometry(.32, 4.6, .32); [[.9, 2.8], [-.9, 2.8], [.9, -2.8], [-.9, -2.8], [2.8, .9], [2.8, -.9], [-2.8, .9], [-2.8, -.9], [.9, .9], [-.9, .9], [.9, -.9], [-.9, -.9]].forEach(([x, z]) => { const p = new THREE.Mesh(pg, red); p.position.set(x, 2.3, z); p.castShadow = true; tower.add(p); }); }
  // a few low buildings along the road
  const winMats = [];
  [[-24, 34, 14, 10, 4, '#b8a88d', '#6f7378'], [-26, -12, 10, 16, 3.6, '#8f877b', '#7b5b45'], [26, 36, 12, 9, 4.4, '#cfc6b6', '#8b8f94'], [31, -44, 16, 12, 5.5, '#8d9496', '#9aa0a3'], [-30, -52, 9, 9, 3.2, '#a5694a', '#5c5f63'], [24, 64, 10, 8, 3.5, '#d9d0bf', '#7a5a43'], [34, 8, 9, 12, 3.4, '#b9b2a6', '#6b6f74']].forEach(([x, z, w, d, h, wc, rc]) => {
    const b = new THREE.Group(); b.position.set(x, ground(x, z), z); g.add(b);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M({ color: wc, roughness: .9 })); m.position.y = h / 2; m.castShadow = m.receiveShadow = true; b.add(m);
    const shape = new THREE.Shape([new THREE.Vector2(-w / 2 - .4, 0), new THREE.Vector2(w / 2 + .4, 0), new THREE.Vector2(0, h * .38)]);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: d + .8, bevelEnabled: false }), M({ color: rc, roughness: .6, metalness: .4 })); roof.position.set(0, h, -d / 2 - .4); roof.castShadow = true; b.add(roof);
    const face = x < 0 ? 1 : -1; const wm = M({ color: '#2a2b2c', emissive: '#ffb766', emissiveIntensity: 0, roughness: .3 }); winMats.push(wm);
    for (const k of [-1, 1]) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1), wm); win.position.set(face * (w / 2 + .02), h * .5, k * d / 4); win.rotation.y = face * Math.PI / 2; b.add(win); } });
  // Jalisco's on Main Street: dark until you honk out front
  const jal = buildJaliscos(ground); g.add(jal.group);
  return { winMats, jal };
}

function buildJaliscos(ground) {
  const x = -12.5, z = -8, w = 9, d = 12, h = 3.8; const g = new THREE.Group(); g.position.set(x, ground(x, z), z); g.rotation.y = -.6;
  const wall = M({ color: '#d9b98c', roughness: .95 }); const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
  const trim = M({ color: '#2f6b4f', roughness: .8 });
  const par = new THREE.Mesh(new THREE.BoxGeometry(.4, 1.3, d), wall); par.position.set(w / 2 - .2, h + .65, 0); g.add(par);
  const glow = [];
  const signTex = canvasTex(1024, 192, (c, W, H) => { c.fillStyle = '#1f1a16'; c.fillRect(0, 0, W, H); c.strokeStyle = '#e8621c'; c.lineWidth = 8; c.strokeRect(10, 10, W - 20, H - 20); c.fillStyle = '#ffd27a'; c.font = 'italic 900 118px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText("JALISCO'S", W / 2, H / 2 + 6); });
  const signM = M({ map: signTex, emissive: '#ffffff', emissiveMap: signTex, emissiveIntensity: .05, roughness: .6 }); glow.push([signM, .05, 3.2]);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2), signM); sign.position.set(w / 2 + .02, h + .62, 0); sign.rotation.y = Math.PI / 2; g.add(sign);
  const winM = M({ color: '#3b3226', emissive: '#ffb860', emissiveIntensity: .02, roughness: .15 }); glow.push([winM, .02, 2.6]);
  for (const zz of [-3.4, 3.4]) { const fr = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.7, 2.4), trim); fr.position.set(w / 2 + .02, 1.9, zz); g.add(fr); const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.45), winM); gl.position.set(w / 2 + .07, 1.9, zz); gl.rotation.y = Math.PI / 2; g.add(gl); }
  const openTex = canvasTex(256, 96, (c, W, H) => { c.fillStyle = '#120c0c'; c.fillRect(0, 0, W, H); c.strokeStyle = '#3fa9ff'; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = '#ff3b3b'; c.font = '900 58px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('OPEN', W / 2, H / 2); });
  const openM = M({ map: openTex, emissive: '#ffffff', emissiveMap: openTex, emissiveIntensity: 0, roughness: .5 }); glow.push([openM, 0, 3.5]);
  const op = new THREE.Mesh(new THREE.PlaneGeometry(.95, .36), openM); op.position.set(w / 2 + .08, 1.95, -2.0); op.rotation.y = Math.PI / 2; g.add(op);
  const aw = new THREE.Mesh(new THREE.BoxGeometry(1.4, .08, 9), trim); aw.position.set(w / 2 + .7, 2.95, 0); aw.rotation.z = -.12; g.add(aw);
  const light = new THREE.PointLight(0xffb060, 0, 16, 1.6); light.position.set(w / 2 + 2.2, 2.4, 0); g.add(light);
  let lit = 0;
  return { group: g, x, z, set(v) { lit = v; for (const [m, a, b] of glow) m.emissiveIntensity = a + (b - a) * v; light.intensity = 6 * v; }, get lit() { return lit; } };
}

// ---------- pickups ----------
function makeCan(scene, type, x, z, y) {
  const col = type === 'fuel' ? '#c8201b' : '#efeee8';
  const g = new THREE.Group(); g.position.set(x, y + .6, z); scene.add(g);
  const cm = M({ color: col, roughness: .5, emissive: col, emissiveIntensity: .18 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(.6, .5, .18), cm); b.castShadow = true; g.add(b);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .06, 14), M({ color: '#1b1b1b' })); cap.position.set(.17, .28, 0); g.add(cap);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.7, .95, 40), new THREE.MeshBasicMaterial({ color: type === 'fuel' ? '#ff6a3a' : '#bfe6ff', transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + .08, z); scene.add(ring);
  return { type, x, z, g, ring, taken: false };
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
function makeAnimal(scene, kind, x, z, y, roadHead, dir, sAt, rnd) {
  const s = LOOK[kind]; const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
  const bm = M({ color: s.body, roughness: .95 }), lm = M({ color: s.legs, roughness: .95 }), fm = M({ color: s.face, roughness: .95 }), wm = M({ color: s.belly, roughness: .95 });
  const legH = s.H * .5; const bodyM = new THREE.Mesh(new THREE.BoxGeometry(s.W, s.H * .45, s.L), bm); bodyM.position.y = legH + s.H * .2; bodyM.castShadow = true; g.add(bodyM);
  const belly = new THREE.Mesh(new THREE.BoxGeometry(s.W * .9, s.H * .12, s.L * .8), wm); belly.position.y = legH; g.add(belly);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(s.W * .5, s.H * .45, s.W * .5), bm); neck.position.set(0, legH + s.H * .45, -s.L * .48); neck.rotation.x = .5; g.add(neck);
  const head = new THREE.Mesh(new THREE.BoxGeometry(s.W * .55, s.W * .55, s.W * 1.1), fm); head.position.set(0, legH + s.H * .68, -s.L * .62); head.castShadow = true; g.add(head);
  if (s.horns) for (const k of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(.04 * s.H, .3 * s.H, 6), M({ color: '#2b2622' })); h.position.set(k * s.W * .22, legH + s.H * .85, -s.L * .58); h.rotation.z = -k * .5; g.add(h); }
  if (s.ears) for (const k of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(.05 + s.W * .06, s.H * (kind === 'jackrabbit' ? .9 : .3), 6), bm); e.position.set(k * s.W * .18, legH + s.H * (kind === 'jackrabbit' ? 1.05 : .9), -s.L * .55); e.rotation.z = -k * .25; g.add(e); }
  if (s.mane) { const m = new THREE.Mesh(new THREE.BoxGeometry(s.W * .2, s.H * .35, s.W * .9), lm); m.position.set(0, legH + s.H * .62, -s.L * .44); m.rotation.x = .5; g.add(m); }
  if (s.tail || kind !== 'jackrabbit') { const t = new THREE.Mesh(new THREE.BoxGeometry(.06 + s.W * .1, .06 + s.W * .1, s.L * .35), kind === 'wild horses' ? lm : bm); t.position.set(0, legH + s.H * .2, s.L * .6); t.rotation.x = -.6; g.add(t); }
  const legs = []; for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(s.W * .18, legH, s.W * .18), lm); const piv = new THREE.Group(); piv.position.set(lx * s.W * .32, legH, lz * s.L * .38); l.position.y = -legH / 2; piv.add(l); g.add(piv); legs.push(piv); }
  // face across the road, toward the side they will cross to
  const cross = roadHead + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
  g.rotation.y = -cross;
  return { kind, g, legs, x, z, y, sAt, dir, cross, speed: s.speed * (.8 + rnd() * .4), r: Math.max(.5, s.L * .45), state: 'wait', t: 0, gone: false, wait: rnd() * .6 };
}
function makeSnake(scene, x, z, y, sAt) {
  const g = new THREE.Group(); g.position.set(x, y + .05, z); scene.add(g);
  const m = M({ color: '#8c7a5a', roughness: .9 }); const dark = M({ color: '#4a3d2c', roughness: .9 });
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.32 - i * .09, .055, 8, 24), i % 2 ? dark : m); t.rotation.x = Math.PI / 2; t.position.y = .05 + i * .07; g.add(t); }
  const head = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), dark); head.position.set(.05, .32, 0); head.scale.set(1.4, .8, 1); g.add(head);
  return { kind: 'rattlesnake', g, x, z, y, sAt, r: .45, state: 'wait', t: 0, gone: false, legs: [] };
}
