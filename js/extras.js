// Badge rewards on the General, built by hand (Michael, Dec 27: "Build them first"). Each is switched on by its driver under Extras,
// once its badge earns it. Places are measured on the real General (nose is -z): hood top y 1.22 at z -1.5, door sides x 0.8,
// tailgate face z 1.96 between x -0.5 and 0.5, cage top rails y 1.88 at x +-0.6, roof y 1.93 from z -0.75 to 1.15.
// Nothing here goes in the bed (Barrett, and room for the family's cooler) or in front of the windshield.
import * as THREE from 'three';
/* Dec 27: one shape per size, shared by every part that uses it (stickers, goggles, straps), so the rewards add few graphics pieces */
const GEO = new Map(); const geo = (C, ...a) => { const k = C.name + JSON.stringify(a); if (!GEO.has(k)) GEO.set(k, new C(...a)); return GEO.get(k); };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const M = o => new THREE.MeshStandardMaterial(o);
/* Dec 27: gear that fits Barrett. A piece of his own head or body surface, the triangles a test picks, lifted off the fur along
   its normals, so goggles, bandanas and harness straps lie on him and move with him. pick(cx, cy, cz) gets each triangle's middle in
   the part's own frame; uvf(x, y, z) can give the cloth its own pattern coordinates. */
export function furShell(src, pick, off, mat, uvf = null) { const g = src.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index; const tri = I ? I.count / 3 : P.count / 3;
  const pos = [], nor = [], uv = []; const v = [0, 0, 0].map(() => new THREE.Vector3()), n = [0, 0, 0].map(() => new THREE.Vector3());
  for (let t = 0; t < tri; t++) { for (let k = 0; k < 3; k++) { const i = I ? I.getX(t * 3 + k) : t * 3 + k; v[k].fromBufferAttribute(P, i); n[k].fromBufferAttribute(N, i); }
    const cx = (v[0].x + v[1].x + v[2].x) / 3, cy = (v[0].y + v[1].y + v[2].y) / 3, cz = (v[0].z + v[1].z + v[2].z) / 3; if (!pick(cx, cy, cz)) continue;
    for (let k = 0; k < 3; k++) { const q = v[k].clone().addScaledVector(n[k], off); pos.push(q.x, q.y, q.z); nor.push(n[k].x, n[k].y, n[k].z); if (uvf) uv.push(...uvf(v[k].x, v[k].y, v[k].z)); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (uvf) sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(sg, mat); m.castShadow = false; m.receiveShadow = true; src.add(m); return m; }
const decalMat = (map, o = {}) => M({ map, transparent: true, alphaTest: .35, roughness: .5, metalness: .1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false, ...o });
const mesh = (geo, mat, par, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; par.add(m); return m; };
const tube = (a, b, r, mat, par) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(geo(THREE.CylinderGeometry, r, r, A.distanceTo(B), 8), mat);
  m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.castShadow = true; par.add(m); return m; };

// the trail stickers: one per trail, a little badge-shaped sticker with the trail's mark and short name; gold foil at gold
const STK = { empire: ['EMPIRE', '#7a4a2a', 'tower'], granite: ['GRANITE', '#55606a', 'peak'], red: ['RED MTN', '#a33a24', 'peak'], squaw: ['SQUAW', '#2f6f8a', 'wave'],
  stockade: ['STOCKADE', '#6b4a2a', 'cabin'], fox: ['FOX MTN', '#b8561c', 'fox'], hole: ['HOLE', '#5b4636', 'hole'], boulder: ['BOULDER', '#3d6a7a', 'wave'],
  vya: ['VYA', '#6a6a3a', 'sun'], cedarville: ['CEDARVILLE', '#3e5a34', 'tree'], alturas: ['ALTURAS', '#4a4a6a', 'peak'] };
export const STICKER_TRAILS = Object.keys(STK);
function stickerTex(id, gold) { const [nm, col, mark] = STK[id]; return canvasTex(128, 128, (g, W, H) => {
  const rim = gold ? '#f5d77a' : '#f3efe6', fill = gold ? '#b8862a' : col, ink = gold ? '#fff3c4' : '#f6f1e6';
  g.fillStyle = rim; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = fill; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill();
  if (gold) { const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, 'rgba(255,250,220,.55)'); gr.addColorStop(.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(90,50,0,.35)'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill(); }
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 5; g.lineJoin = 'round';
  if (mark === 'peak') { g.beginPath(); g.moveTo(22, 78); g.lineTo(50, 36); g.lineTo(64, 56); g.lineTo(76, 42); g.lineTo(106, 78); g.closePath(); g.fill(); }
  else if (mark === 'wave') { for (const y of [52, 68]) { g.beginPath(); g.moveTo(24, y); for (let x = 24; x <= 104; x += 4) g.lineTo(x, y + Math.sin(x / 8) * 5); g.stroke(); } }
  else if (mark === 'tower') { g.fillRect(46, 30, 36, 22); g.fillRect(52, 52, 4, 28); g.fillRect(72, 52, 4, 28); g.beginPath(); g.moveTo(42, 30); g.lineTo(64, 20); g.lineTo(86, 30); g.fill(); }
  else if (mark === 'cabin') { g.beginPath(); g.moveTo(32, 54); g.lineTo(64, 30); g.lineTo(96, 54); g.fill(); g.fillRect(40, 54, 48, 26); g.fillStyle = fill; g.fillRect(58, 62, 12, 18); }
  else if (mark === 'fox') { g.beginPath(); g.moveTo(40, 32); g.lineTo(52, 50); g.lineTo(76, 50); g.lineTo(88, 32); g.lineTo(84, 62); g.lineTo(64, 82); g.lineTo(44, 62); g.closePath(); g.fill(); }
  else if (mark === 'hole') { g.beginPath(); g.ellipse(64, 60, 34, 16, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(64, 62, 22, 8, 0, 0, 7); g.fill(); }
  else if (mark === 'sun') { g.beginPath(); g.arc(64, 60, 14, 0, 7); g.fill(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(64 + Math.cos(a) * 20, 60 + Math.sin(a) * 20); g.lineTo(64 + Math.cos(a) * 30, 60 + Math.sin(a) * 30); g.stroke(); } }
  else if (mark === 'tree') { g.beginPath(); g.moveTo(64, 26); g.lineTo(88, 72); g.lineTo(40, 72); g.closePath(); g.fill(); g.fillRect(60, 72, 8, 10); }
  g.font = `800 ${nm.length > 8 ? 13 : 16}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.fillStyle = ink; g.fillText(nm, 64, 100); }); }

// the canvas sheep wagon on the tailgate: an old-style herder's wagon in a cream oval
const wagonTex = () => canvasTex(512, 232, (g, W, H) => { g.fillStyle = '#efe6d2'; g.beginPath(); g.ellipse(256, 116, 250, 112, 0, 0, 7); g.fill();
  g.strokeStyle = '#3a2a1c'; g.lineWidth = 10; g.beginPath(); g.ellipse(256, 116, 236, 100, 0, 0, 7); g.stroke();
  g.fillStyle = '#3a2a1c'; g.beginPath(); g.moveTo(130, 140); g.lineTo(130, 96); g.bezierCurveTo(140, 40, 372, 40, 382, 96); g.lineTo(382, 140); g.closePath(); g.fill();
  g.fillStyle = '#efe6d2'; g.beginPath(); g.moveTo(146, 134); g.lineTo(146, 98); g.bezierCurveTo(156, 56, 356, 56, 366, 98); g.lineTo(366, 134); g.closePath(); g.fill();
  g.fillStyle = '#3a2a1c'; for (const x of [196, 256, 316]) g.fillRect(x - 3, 66, 6, 70); g.fillRect(120, 138, 272, 14); g.fillRect(388, 120, 26, 8); g.fillRect(232, 42, 10, 26);
  for (const x of [176, 340]) { g.beginPath(); g.arc(x, 168, 26, 0, 7); g.lineWidth = 9; g.stroke(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(x, 168); g.lineTo(x + Math.cos(a) * 24, 168 + Math.sin(a) * 24); g.lineWidth = 4; g.stroke(); } }
  g.beginPath(); g.moveTo(392, 146); g.lineTo(450, 176); g.lineWidth = 7; g.stroke(); });

// flames: classic licks running back from the front fender along the lower door, orange to yellow with a dark edge
const flameTex = flip => canvasTex(1024, 200, (g, W, H) => { if (flip) { g.translate(W, 0); g.scale(-1, 1); }
  /* hot-rod flames: a solid front, then rounded tongues that swell, pinch and curl to a point as they run back */
  const T = [[100, 560, 70, 34], [100, 760, 100, 40], [100, 640, 132, 32], [100, 470, 40, 24], [100, 520, 160, 22]];
  const tongue = (x0, len, y, w, grow) => { const L = len + grow * 2.2, hw = w + grow; g.beginPath(); g.moveTo(x0, y - hw);
    g.bezierCurveTo(x0 + L * .3, y - hw * 1.25, x0 + L * .55, y - hw * .2, x0 + L * .72, y - hw * .55); g.bezierCurveTo(x0 + L * .86, y - hw * .8, x0 + L * .95, y - hw * .9, x0 + L, y - hw * 1.3);
    g.bezierCurveTo(x0 + L * .9, y - hw * .2, x0 + L * .8, y + hw * .25, x0 + L * .62, y + hw * .2); g.bezierCurveTo(x0 + L * .45, y + hw * .15, x0 + L * .25, y + hw * 1.1, x0, y + hw); g.closePath(); g.fill(); };
  const layer = (col, grow) => { g.fillStyle = col; g.beginPath(); g.roundRect(14 - grow, 26 - grow, 120 + grow, 150 + grow * 2, [80 + grow, 0, 0, 80 + grow]); g.fill();   /* a rounded nose, not a square block */ T.forEach(([x, l, y, w]) => tongue(x, l, y, w, grow)); };
  layer('#1f0a03', 6); layer('#c8301a', 0); layer('#ec6a1c', -6); layer('#f9a826', -12); layer('#ffe07a', -18); });
// the dust devil: a tan swirl funnel with a few flecks
const devilTex = () => canvasTex(256, 256, (g, W, H) => { const gr = g.createLinearGradient(0, 20, 0, 240); gr.addColorStop(0, 'rgba(240,214,162,.95)'); gr.addColorStop(1, 'rgba(176,128,72,.95)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(40, 26); g.bezierCurveTo(60, 120, 112, 170, 118, 236); g.lineTo(138, 236); g.bezierCurveTo(146, 170, 198, 120, 216, 26); g.bezierCurveTo(170, 44, 86, 44, 40, 26); g.fill();
  g.strokeStyle = '#6e4a26'; g.lineWidth = 5; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { const y = 46 + k * 32, hw = 78 - k * 12; g.beginPath(); g.moveTo(128 - hw, y); g.quadraticCurveTo(128, y + 14 - k, 128 + hw * .8, y - 6); g.stroke(); }
  g.strokeStyle = '#3a2614'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 26); g.bezierCurveTo(60, 120, 112, 170, 118, 236); g.moveTo(216, 26); g.bezierCurveTo(198, 120, 146, 170, 138, 236); g.stroke();
  g.fillStyle = '#6e4a26'; for (let k = 0; k < 10; k++) { g.beginPath(); g.arc(30 + (k * 61) % 196, 22 + (k * 29) % 60, 3, 0, 7); g.fill(); } });

// the Doobie Lane street sign: a green blade with white letters, both faces
const doobieTex = () => canvasTex(512, 112, (g, W, H) => { g.fillStyle = '#1c6a3a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f4f4ef'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16);
  g.fillStyle = '#f4f4ef'; g.font = '700 64px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DOOBIE LN', W / 2, H / 2 + 3); });

// working-dog bandana: navy with white dots
const workTex = () => canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#1e3a68'; g.fillRect(0, 0, W, H); g.fillStyle = '#f2f2ee'; for (let y = 8; y < H; y += 18) for (let x = (y / 18 % 2) * 9 + 4; x < W; x += 18) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });

/* Dec 27 (review): Barrett's gear, fitted. Goggles, bandanas and harness straps are pieces of Barrett's own head and body
   surface, lifted a few millimetres off the fur, cut to shape per pixel. They lie on him and turn with his head. */
function dogParts(barrett) { const p = {}; barrett.traverse(o => { if (o.isMesh && (o.name === 'Head' || o.name === 'Body') && !p[o.name]) p[o.name] = o; }); return p.Head && p.Body ? p : null; }
/* a shell of the picked triangles, with one extra number per corner (aG) for the shader to shape it by */
function gearShell(src, pickTri, gOf, off, mat) { const g = src.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index, tri = I ? I.count / 3 : P.count / 3;
  const pos = [], nor = [], gg = [], v = new THREE.Vector3(), n = new THREE.Vector3(), ids = [0, 0, 0];
  for (let t = 0; t < tri; t++) { for (let k = 0; k < 3; k++) ids[k] = I ? I.getX(t * 3 + k) : t * 3 + k; if (!pickTri(ids)) continue;
    for (const i of ids) { v.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); pos.push(v.x + n.x * off, v.y + n.y * off, v.z + n.z * off); nor.push(n.x, n.y, n.z); gg.push(...gOf(i)); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); sg.setAttribute('aG', new THREE.Float32BufferAttribute(gg, 2));
  const m = new THREE.Mesh(sg, mat); m.castShadow = false; m.receiveShadow = true; m.renderOrder = 2; src.add(m); return m; }
/* a material whose shape and colours come from a bit of GLSL: SHAPE sets float gk (0 cut away, 1, 2, 3 = parts) from vec3 p (the
   part's own frame) and float gA (the corner number); COLS gives each part's colour, roughness and sheen */
function gearMat(key, SHAPE, COLS) { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 aG;\nvarying vec3 vGP; varying vec2 vGA;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGP = position; vGA = aG;');
    sh.fragmentShader = 'varying vec3 vGP; varying vec2 vGA;\n' + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec3 p = vGP; float gA = vGA.x; float gB = vGA.y; float gk = 0.0; ${SHAPE} if (gk < .5) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 gc; float gr; float gs; ${COLS} diffuseColor.rgb = pow(gc, vec3(2.2));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = gr;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { float fr = 1.0 - abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0))); totalEmissiveRadiance += gs * (vec3(.20, .30, .34) * (.04 + .5 * pow(fr, 3.0))); }'); };
  m.customProgramCacheKey = () => 'gear-' + key; return m; }
export function buildDogGear(barrett) { const pt = dogParts(barrett); if (!pt) return null; const H = pt.Head, B = pt.Body, out = {};
  const HP = H.geometry.attributes.position, HI = H.geometry.index, n = HP.count, V = i => new THREE.Vector3().fromBufferAttribute(HP, i);
  /* the ring where the head joins the neck: the open edge of the head's surface behind the skull */
  const key = i => [HP.getX(i), HP.getY(i), HP.getZ(i)].map(x => Math.round(x / .002)).join(','); const wid = new Map(), w = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = key(i); if (!wid.has(k)) wid.set(k, wid.size); w[i] = wid.get(k); }
  const ec = new Map(); const tri = HI.count / 3; for (let t = 0; t < tri; t++) { const a = w[HI.getX(t * 3)], b = w[HI.getX(t * 3 + 1)], c = w[HI.getX(t * 3 + 2)]; for (const [x, y] of [[a, b], [b, c], [c, a]]) { const k = x < y ? x + '_' + y : y + '_' + x; ec.set(k, (ec.get(k) || 0) + 1); } }
  const edgeW = new Set(); for (const [k, c] of ec) if (c === 1) for (const s of k.split('_')) edgeW.add(+s);
  const seam = []; for (let i = 0; i < n; i++) if (edgeW.has(w[i]) && HP.getZ(i) < -.02) seam.push(V(i));   /* the neck side only, not the mouth */
  const dSeam = new Float32Array(n); for (let i = 0; i < n; i++) { const v = V(i); let d = 9; for (const s of seam) d = Math.min(d, v.distanceTo(s)); dSeam[i] = d; }
  const sc = seam.reduce((a, s) => a.add(s), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, seam.length)); out.seamC = sc;
  /* bandanas: a band hugging the neck at the seam, and on the throat a point that hangs toward the chest */
  const BAND = `float yc = ${sc.y.toFixed(3)}; float collar = 1.0 - step(.052, gA); float th = step(p.y, yc - .01) * (1.0 - step(.05 + .12 * max(0.0, 1.0 - abs(p.x) / .1), gA)); gk = max(collar, th);`;
  const bandTri = ids => ids.some(i => dSeam[i] < .2);
  out.red = gearShell(H, bandTri, i => [dSeam[i], 0], .007, gearMat('band-red', BAND, `gc = vec3(.62, .07, .06) * (gA < .012 ? .7 : 1.0); gr = .85; gs = 0.0;`));
  out.navy = gearShell(H, bandTri, i => [dSeam[i], 0], .007, gearMat('band-navy', BAND, `gc = vec3(.07, .11, .24); { vec2 q = fract(vec2(p.x * 22.0 + p.y * 9.0, p.z * 22.0 - p.y * 7.0)) - .5; if (length(q) < .17) gc = vec3(.93); } if (gA < .012) gc *= .7; gr = .85; gs = 0.0;`));
  /* goggles: one low frame across both eyes and the top of the muzzle, smoked lenses with a little shine, a strap back behind the ears */
  const E = [.085, .205, .075];
  const GOG = `vec3 e = vec3(sign(p.x) * ${E[0]}, ${E[1]}, ${E[2]}); float dl = length((p - e) * vec3(1.0, 1.4, 1.0));
    float lens = 1.0 - step(.05, dl); float frame = (1.0 - step(.068, dl)) - lens; float bridge = (1.0 - step(.013, abs(p.y - .222))) * (1.0 - step(.085, abs(p.x))) * step(.03, p.z);
    float strap = (1.0 - step(.012, abs(p.y - (${E[1]} - .25 * (${E[2]} - p.z) * .25)))) * (1.0 - step(.02, p.z));
    gk = lens > .5 ? 1.0 : (frame + bridge > .5 ? 2.0 : (strap > .5 ? 3.0 : 0.0));`;
  out.gog = gearShell(H, ids => ids.some(i => { const y = HP.getY(i), z = HP.getZ(i); return y > .1 && y < .32 && z > -.3 && z < .16; }), i => [0, 0], .009,
    gearMat('gog', GOG, `if (gk < 1.5) { gc = vec3(.035, .06, .07); gr = .08; gs = 1.0; } else if (gk < 2.5) { gc = vec3(.07); gr = .4; gs = 0.0; } else { gc = vec3(.16, .15, .12); gr = .9; gs = 0.0; }`));
  /* harness: a girth strap round the chest behind the front legs, a strap along the back, and the handle on top */
  const BP = B.geometry.attributes.position, BI = B.geometry.index, AX = new THREE.Vector3(-.862, -.074, -.501), C0 = new THREE.Vector3(-.266, -.292, -.135);
  const tOf = i => new THREE.Vector3().fromBufferAttribute(BP, i).sub(C0).dot(AX); const used = new Set(); for (let k = 0; k < BI.count; k++) used.add(BI.getX(k));
  const top = new Map(); for (const i of used) { const b = Math.round(tOf(i) / .05); top.set(b, Math.max(top.get(b) ?? -9, BP.getY(i))); }
  out.T0 = -.22; const LAX = new THREE.Vector3().crossVectors(AX, new THREE.Vector3(0, 1, 0)).normalize(), lOf = i => new THREE.Vector3().fromBufferAttribute(BP, i).sub(C0).dot(LAX);
  const mid = new Map(); for (const i of used) { const b = Math.round(tOf(i) / .05), tp = top.get(b); if (BP.getY(i) > tp - .03) { const m = mid.get(b) || [0, 0]; m[0] += lOf(i); m[1]++; mid.set(b, m); } }
  const midOf = t => { const b = t / .05, b0 = Math.floor(b), f = b - b0, m0 = mid.get(b0), m1 = mid.get(b0 + 1), a = m0 ? m0[0] / m0[1] : 0, c = m1 ? m1[0] / m1[1] : a; return a + (c - a) * f; };
  const topOf = i => { const t = tOf(i), b = t / .05, b0 = Math.floor(b), f = b - b0, y0 = top.get(b0) ?? 0, y1 = top.get(b0 + 1) ?? y0; return BP.getY(i) < y0 + (y1 - y0) * f - .14 ? 9 : lOf(i) - midOf(t); };
  const HARN = `float girth = 1.0 - step(.032, abs(gA - (${out.T0}))); float back = (1.0 - step(.026, abs(gB))) * step(${out.T0}, gA) * (1.0 - step(${out.T0} + .34, gA)); gk = max(girth, back);`;
  out.harness = gearShell(B, ids => ids.some(i => { const t = tOf(i); return t > out.T0 - .08 && t < out.T0 + .42; }), i => [tOf(i), topOf(i)], .008,
    gearMat('harness', HARN, `gc = vec3(.95, .42, .11) * (abs(gA - (${out.T0})) > .025 && abs(gA - (${out.T0})) < .033 ? .75 : 1.0); gr = .6; gs = 0.0;`));
  /* where the handle sits: the top of his back, a little behind the girth strap */
  { let bi = -1, by = -9; for (const i of used) { const t = tOf(i); if (Math.abs(t - (out.T0 + .1)) < .03 && BP.getY(i) > by) { by = BP.getY(i); bi = i; } } out.handleAt = bi >= 0 ? new THREE.Vector3().fromBufferAttribute(BP, bi) : null; out.body = B; out.axis = AX; }
  for (const k of ['red', 'navy', 'gog', 'harness']) out[k].visible = false; return out; }

export function buildExtras(ctx) { const { car, body, barrett, RW } = ctx; const X = {}; const root = new THREE.Group(); body.add(root);
  const black = M({ color: '#141416', roughness: .5, metalness: .3 }), strap = M({ color: '#1b1b1d', roughness: .8 });
  // --- Full Tank: a second flat can stacked on the outside of the General's own right-hand can (x 0.6 to 0.74, y 1.28 to 1.68, z 1.32 to 1.78) ---
  const paxWhite = M({ color: '#e4e2da', roughness: .5, metalness: .05 }), paxGold = M({ color: '#d9ab45', roughness: .28, metalness: .85 });
  { const g = new THREE.Group(); const shape = new THREE.Shape(), w = .22, h = .19, r = .06;
    shape.moveTo(-w + r, -h); shape.lineTo(w - r, -h); shape.quadraticCurveTo(w, -h, w, -h + r); shape.lineTo(w, h - r); shape.quadraticCurveTo(w, h, w - r, h); shape.lineTo(-w + r, h); shape.quadraticCurveTo(-w, h, -w, h - r); shape.lineTo(-w, -h + r); shape.quadraticCurveTo(-w, -h, -w + r, -h);
    const parts = [mesh(geo(THREE.ExtrudeGeometry, shape, { depth: .09, bevelEnabled: true, bevelSize: .014, bevelThickness: .014, bevelSegments: 2, curveSegments: 6 }), paxWhite, g, 0, 0, -.045)];
    const rib = new THREE.Shape(); rib.absarc(0, 0, .12, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absarc(0, 0, .1, 0, Math.PI * 2, true); rib.holes.push(hole);
    parts.push(mesh(geo(THREE.ExtrudeGeometry, rib, { depth: .012, bevelEnabled: false, curveSegments: 20 }), paxWhite, g, 0, 0, .058));
    mesh(geo(THREE.CylinderGeometry, .032, .032, .035, 12), black, g, .15, .2, 0); mesh(geo(THREE.CylinderGeometry, .014, .014, .1, 8), black, g, 0, 0, .06, Math.PI / 2, 0, 0);
    g.position.set(.815, 1.48, 1.55); g.rotation.y = Math.PI / 2; g.userData.parts = parts; root.add(g); X.pax = g; }
  // --- rack gear: the fishing pole along the right top rail, the street sign on the right rail, camp chairs on the left rail, the loaf on the roof ---
  { const g = new THREE.Group(); const rod = M({ color: '#2a2622', roughness: .4 }), cork = M({ color: '#b48a5a', roughness: .9 }), reel = M({ color: '#9aa0a6', roughness: .3, metalness: .8 });
    tube([.68, 1.95, -.55], [.68, 1.95, 1.9], .007, rod, g); tube([.68, 1.95, 1.55], [.68, 1.95, 1.85], .016, cork, g); mesh(geo(THREE.CylinderGeometry, .03, .03, .03, 14), reel, g, .68, 1.92, 1.5, 0, 0, Math.PI / 2);
    for (const z of [.2, 1.0, 1.7]) mesh(geo(THREE.TorusGeometry, .03, .006, 4, 10), strap, g, .68, 1.93, z, 0, Math.PI / 2, 0); root.add(g); X.pole = g; }
  { const g = new THREE.Group(); const post = M({ color: '#8d9298', roughness: .4, metalness: .7 }); tube([.62, 1.88, 1.42], [.62, 2.16, 1.42], .012, post, g);
    const blade = mesh(geo(THREE.PlaneGeometry, .46, .1), M({ map: doobieTex(), roughness: .45, metalness: .2, side: THREE.DoubleSide }), g, .62, 2.12, 1.42, 0, Math.PI / 2, 0); blade.castShadow = true; root.add(g); X.doobie = g; }
  { const g = new THREE.Group(); const bag = M({ color: '#2f4a3a', roughness: .85 }), cap = M({ color: '#1f2e26', roughness: .85 });
    for (const [x, c] of [[-.66, bag], [-.54, M({ color: '#5a3a2a', roughness: .85 })]]) { mesh(geo(THREE.CylinderGeometry, .05, .05, .78, 12), c, g, x, 1.95, 1.4, Math.PI / 2, 0, 0);
      for (const z of [1.02, 1.78]) mesh(geo(THREE.CylinderGeometry, .052, .052, .02, 12), cap, g, x, 1.95, z, Math.PI / 2, 0, 0); }
    for (const z of [1.15, 1.65]) mesh(geo(THREE.TorusGeometry, .115, .008, 4, 14, Math.PI), strap, g, -.6, 1.93, z, 0, 0, 0); root.add(g); X.chairs = g; }
  { const g = new THREE.Group(); const crust = M({ color: '#b97a3a', roughness: .8 }), top = M({ color: '#d8a868', roughness: .85 });
    /* a browned, flour-dusted crust with the cross scored into the top, painted on, so nothing floats above the loaf */
    const loafTex = canvasTex(256, 128, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7a4a1e'); gr.addColorStop(.45, '#a8692e'); gr.addColorStop(.75, '#c48a48'); gr.addColorStop(1, '#d9ab6c'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 4; k++) { const x = k * w / 4; const g2 = c.createLinearGradient(x - 5, 0, x + 5, 0); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(.5, '#e6c58e'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(x - 5, 0, 10, h * .38); }
      c.fillStyle = '#e6c58e'; c.fillRect(w - 5, 0, 5, h * .38); for (let k = 0; k < 400; k++) { c.fillStyle = `rgba(245,235,215,${Math.random() * .25})`; c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } });
    const b = mesh(geo(THREE.SphereGeometry, .12, 24, 14), M({ map: loafTex, roughness: .85 }), g); b.scale.set(1, .55, 1);
    mesh(geo(THREE.TorusGeometry, .125, .007, 4, 18), strap, g, 0, 0, 0, Math.PI / 2, 0, 0); for (const sz of [-.07, .07]) mesh(geo(THREE.TorusGeometry, .035, .006, 4, 12), strap, g, 0, -.07, sz, 0, Math.PI / 2, 0);
    g.position.set(-.6, 1.97, .55); root.add(g); X.loaf = g; }   /* Dec 27 review: sits on the left roof rail, strapped round it */
  // --- the jackalope hood ornament: a bronze jackrabbit sitting up on its haunches, long ears back, a pair of antlers, on a round base ---
  { const g = new THREE.Group(); const br = M({ color: '#d8a860', roughness: .25, metalness: .9 });
    const haunch = mesh(geo(THREE.SphereGeometry, .05, 14, 10), br, g, 0, .05, .025); haunch.scale.set(.85, .9, 1.2);
    const chest = mesh(geo(THREE.SphereGeometry, .036, 14, 10), br, g, 0, .1, -.018); chest.scale.set(.8, 1.25, .9);
    const head = mesh(geo(THREE.SphereGeometry, .026, 14, 10), br, g, 0, .148, -.04); head.scale.set(.8, .85, 1.3);
    mesh(geo(THREE.SphereGeometry, .012, 8, 6), br, g, 0, .14, -.072);
    for (const sx of [-1, 1]) { const ear = mesh(geo(THREE.SphereGeometry, .011, 10, 8), br, g, sx * .014, .192, .002, .75, 0, sx * -.22); ear.scale.set(.75, 4.2, .4);
      tube([sx * .008, .168, -.045], [sx * .028, .232, -.06], .0038, br, g); tube([sx * .028, .232, -.06], [sx * .044, .262, -.052], .003, br, g); tube([sx * .02, .205, -.054], [sx * .05, .22, -.08], .003, br, g); tube([sx * .03, .24, -.058], [sx * .022, .27, -.078], .0026, br, g);
      mesh(geo(THREE.CapsuleGeometry, .009, .03, 4, 8), br, g, sx * .028, .07, -.04, -.3, 0, 0); mesh(geo(THREE.CapsuleGeometry, .012, .05, 4, 8), br, g, sx * .03, .02, -.01, Math.PI / 2, 0, 0); }
    mesh(geo(THREE.SphereGeometry, .014, 8, 6), br, g, 0, .04, .085); mesh(geo(THREE.CylinderGeometry, .04, .046, .016, 16), black, g, 0, .004, 0);
    g.position.set(0, 1.115, -1.72); g.rotation.x = -.21; g.scale.setScalar(1.35); root.add(g); X.jack = g; }
  // --- decals: flames on both front sides, the dust devil on the hood, the sheep wagon on the tailgate, the trail stickers along its bottom ---
  { const g = new THREE.Group(); const L = mesh(geo(THREE.PlaneGeometry, 1.45, .33), decalMat(flameTex(false)), g, -.83, .86, -.55, 0, -Math.PI / 2, 0); const R = mesh(geo(THREE.PlaneGeometry, 1.45, .33), decalMat(flameTex(true)), g, .83, .86, -.55, 0, Math.PI / 2, 0);
    L.castShadow = R.castShadow = false; root.add(g); X.flames = g; }
  { const m = mesh(geo(THREE.PlaneGeometry, .3, .3), decalMat(devilTex()), root, 0, 1.232, -1.47, -Math.PI / 2 - .26, 0, 0); m.castShadow = false; X.devil = m; }
  { const m = mesh(geo(THREE.PlaneGeometry, .44, .2), decalMat(wagonTex()), root, 0, 1.13, 1.995, 0, 0, 0); m.castShadow = false; X.wagon = m; }
  X.stk = {}; STICKER_TRAILS.forEach((id, k) => { const x = -.475 + k * .095; const m = mesh(geo(THREE.PlaneGeometry, .082, .082), decalMat(null), root, x, .985, 1.985); m.castShadow = false; m.visible = false; X.stk[id] = m; });
  const stkTex = {};
  // --- Barrett's orange harness and the working-dog bandana; the bread heel by his front paws ---
  const harnessMat = M({ color: '#f26a1b', roughness: .6 });
  { const g = new THREE.Group(); const band = mesh(geo(THREE.TorusGeometry, .105, .018, 6, 22), harnessMat, g); band.scale.set(1, 1.2, 1);
    mesh(geo(THREE.BoxGeometry, .045, .018, .26), harnessMat, g, 0, .125, .1); mesh(geo(THREE.TorusGeometry, .02, .005, 6, 12), M({ color: '#9aa0a6', metalness: .8, roughness: .3 }), g, 0, .14, .03, Math.PI / 2, 0, 0);
    g.position.set(-.1, 1.33, -.16); g.rotation.y = -.785; barrett.add(g); X.harness = g; }
  { const g = new THREE.Group(); const wm = M({ map: workTex(), roughness: .85, side: THREE.DoubleSide }); const t = mesh(geo(THREE.ConeGeometry, .1, .15, 3), wm, g, 0, -.08, .1, Math.PI, 0, 0); t.scale.z = .35;
    const k = mesh(geo(THREE.TorusGeometry, .1, .022, 6, 18), wm, g, 0, 0, 0, Math.PI / 2, 0, 0); g.position.set(-.25, 1.49, -.02); g.rotation.y = -.785; barrett.add(g); X.workband = g; }
  /* the heel of the loaf (Dec 27 review): the end piece, crust down on the bed floor by his front paws, crumb side up */
  { const g = new THREE.Group(); const crumbTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#e9dcbc'; c.fillRect(0, 0, w, h); for (let k = 0; k < 120; k++) { c.fillStyle = `rgba(150,120,80,${.15 + Math.random() * .3})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2, Math.random() * 3, 0, 7); c.fill(); }
      c.strokeStyle = '#a0662c'; c.lineWidth = 12; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 6, 0, 7); c.stroke(); });
    const c = mesh(geo(THREE.SphereGeometry, .07, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M({ color: '#a8692e', roughness: .85, side: THREE.DoubleSide }), g, 0, 0, 0, Math.PI, 0, 0); c.scale.set(1, .5, .8);
    mesh(geo(THREE.CircleGeometry, .07, 18), M({ map: crumbTex, roughness: .95 }), g, 0, .001, 0, -Math.PI / 2, 0, 0).scale.set(1, .8, 1);
    g.position.set(-.42, 1.285 + .035, 1.72); g.rotation.set(0, .6, .08); root.add(g); X.heel = g; }
  // --- dust goggles for the four riders: amber lenses on a strap, set over each rider's eyes and riding on the head ---
  const gogMat = M({ color: '#1a1b1d', roughness: .35, metalness: .3 }), amb = M({ color: '#c88a2a', roughness: .1, metalness: .5, emissive: '#2a1600', transparent: true, opacity: .85 });
  X.rg = []; const riderGog = () => { const g = new THREE.Group(); for (const sx of [-1, 1]) { mesh(geo(THREE.TorusGeometry, .024, .008, 6, 14), gogMat, g, sx * .03, 0, 0); mesh(geo(THREE.CircleGeometry, .022, 14), amb, g, sx * .03, 0, -.002, 0, Math.PI, 0); }
    mesh(geo(THREE.TorusGeometry, .082, .005, 4, 24), gogMat, g, 0, 0, .078, Math.PI / 2, 0, 0); return g; };
  X.fitRiders = () => { X.rg.forEach(g => g.parent?.remove(g)); X.rg = []; const riders = ctx.riders(); X.rgFor = riders; if (!riders) return; body.updateMatrixWorld(true);
    riders.traverse(o => { if (o.name !== 'Head' || !o.isMesh) return; const q = o.quaternion.clone(); if (o.userData.q0) { o.quaternion.copy(o.userData.q0); body.updateMatrixWorld(true); } o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), inv = new THREE.Matrix4().copy(body.matrixWorld).invert(); bb.applyMatrix4(inv);
      const c = new THREE.Vector3(); bb.getCenter(c);
      /* Dec 27 review: one-piece dust goggles fitted to each face, made from the rider's own head surface (like Barrett's): a band at eye
         height, wide in front with two amber lenses, narrowing to the strap round the back of the head */
      const toB = new THREE.Matrix4().copy(inv).multiply(o.matrixWorld), sc = new THREE.Vector3().setFromMatrixScale(toB).x, P = o.geometry.attributes.position, v = new THREE.Vector3();
      /* the eyes sit a little above the tip of the nose: the most forward point of the face, below any cap brim */
      /* the face's profile down the middle, 1 cm a step: a cap brim and the nose both stick out; the nose is the lowest of them */
      const zs = new Array(24).fill(9); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(toB); const k = Math.floor((bb.max.y - v.y) / .01); if (k >= 0 && k < 24 && Math.abs(v.x - c.x) < .02) zs[k] = Math.min(zs[k], v.z); }
      let nk = -1; for (let k = 6; k < 23; k++) if (zs[k] < 8 && zs[k] <= zs[k - 1] && zs[k] <= zs[k + 1] && (Math.min(zs[k - 3] ?? 9, zs[k - 2]) > zs[k] + .004) && (Math.min(zs[k + 2] ?? 9, zs[k + 3] ?? 9) > zs[k] + .004)) nk = k;
      const eyeY = nk >= 0 ? bb.max.y - (nk + .5) * .01 + .036 : bb.max.y - .12;
      const at = i => v.fromBufferAttribute(P, i).applyMatrix4(toB), gOf = i => { at(i); const a = Math.atan2(v.x - c.x, -(v.z - c.z)), r = Math.hypot(v.x - c.x, v.z - c.z); return [v.y - eyeY, a * r]; };
      const GR = `float y = gA, a = gB; float dl = length(vec2(abs(a) - .031, y + .001) * vec2(1.0, 1.2)); float lens = 1.0 - step(.019, dl); float fr = 1.0 - step(.0, length(max(abs(vec2(a, y + .001)) - vec2(.058, .015), 0.0)) - .01);
        float strap = 1.0 - step(.008, abs(y - .004)); gk = lens > .5 ? 1.0 : (fr > .5 ? 2.0 : (strap > .5 ? 3.0 : 0.0));`;
      const gg = gearShell(o, ids => ids.every(i => Math.abs(at(i).y - eyeY) < .045), gOf, .01 / sc,
        gearMat('rgog', GR, `if (gk < 1.5) { gc = vec3(.80, .50, .16); gr = .08; gs = .6; } else if (gk < 2.5) { gc = vec3(.09); gr = .45; gs = 0.0; } else { gc = vec3(.17, .16, .13); gr = .9; gs = 0.0; }`));
      o.quaternion.copy(q); X.rg.push(gg); }); body.updateMatrixWorld(true); };
  // --- the family's food cooler (Michael, Dec 27: "Yes, put it in"): every run, strapped down in the back right corner of the bed, beside Barrett.
  // The handles are laid down over the lid so the top sits below the cage rail; width along the bed, the flag patch facing the middle.
  X.setCooler = m => { if (!m || X.cooler) return; const geo = m.geometry.clone(), p = geo.attributes.position, top = .455, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y <= top) continue; const dy = v.y - top, a = (v.z >= 0 ? 1 : -1) * 1.9; /* fold each handle out and down over its own side of the lid */
      p.setXYZ(i, v.x, top + dy * Math.cos(a), v.z + dy * Math.sin(a)); }
    geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere(); const c = new THREE.Mesh(geo, m.material); c.castShadow = true; c.receiveShadow = true;
    const g = new THREE.Group(); g.add(c); c.scale.copy(m.scale).multiplyScalar(.95); const h = (geo.boundingBox.max.y) * c.scale.y;
    const web = M({ color: '#2b2d2a', roughness: .85 }), hook = M({ color: '#8d9298', roughness: .35, metalness: .8 });
    for (const zz of [-.15, .15]) { mesh(geo(THREE.BoxGeometry, .33, .006, .035), web, g, 0, h + .004, zz); for (const sx of [-1, 1]) { mesh(geo(THREE.BoxGeometry, .006, h, .035), web, g, sx * .165, h / 2, zz); mesh(geo(THREE.TorusGeometry, .016, .004, 4, 10), hook, g, sx * .17, .012, zz, Math.PI / 2, 0, 0); } }
    g.position.set(.45, 1.275, 1.655); g.rotation.y = Math.PI / 2; root.add(g); X.cooler = g; };
  // set by the game with the driver's switches (and the earned levels, for the stickers)
  X.set = (o = {}, meshy) => { const on = k => !!o[k] && !!meshy; root.visible = !!meshy;
    X.pax.visible = on('rotopax'); X.pax.userData.parts.forEach(p => p.material = on('goldpax') ? paxGold : paxWhite);
    X.pole.visible = on('pole'); X.doobie.visible = on('doobie'); X.chairs.visible = on('chairs'); X.loaf.visible = on('loaf'); X.jack.visible = on('jack');
    X.flames.visible = on('flames'); X.devil.visible = on('devil'); X.wagon.visible = on('wagon');
    const st = o.stickers || {}; for (const id of STICKER_TRAILS) { const lv = on('stk') ? st[id] || 0 : 0, m = X.stk[id]; m.visible = lv > 0; if (lv > 0) { const key = id + (lv >= 3 ? 'g' : ''); m.material.map = stkTex[key] ||= stickerTex(id, lv >= 3); m.material.needsUpdate = true; } }
    X.harness.visible = !!o.harness; X.workband.visible = !!o.workband; if (RW.band && o.workband) RW.band.visible = false; X.heel.visible = on('heel');
    /* fitted gear on the real Barrett (Dec 27 review): goggles, bandanas and harness straps made from his own surface */
    if (meshy && !X.dog && (o.goggles || o.bandana || o.workband || o.harness)) { X.dog = buildDogGear(barrett) || false; if (X.dog && X.dog.handleAt) { const B = X.dog.body; B.updateMatrixWorld(true); barrett.updateMatrixWorld(true);
        const wp = X.dog.handleAt.clone().applyMatrix4(B.matrixWorld), lp = barrett.worldToLocal(wp); X.handle0 = X.harness.position.clone(); X.harness.position.copy(lp); X.harness.position.y -= .1; X.harness.userData.fit = true; X.harness.children[0].visible = false; } }
    if (X.dog) { X.dog.gog.visible = !!o.goggles; X.dog.red.visible = !!o.bandana && !o.workband; X.dog.navy.visible = !!o.workband; X.dog.harness.visible = !!o.harness;
      if (RW.gog) RW.gog.visible = false; if (RW.band) RW.band.visible = false; X.workband.visible = false; }
    if (o.riderg && (X.rgFor !== ctx.riders() || !X.rg.length)) X.fitRiders(); X.rg.forEach(g => g.visible = !!o.riderg); };
  return X; }
