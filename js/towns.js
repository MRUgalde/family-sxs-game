// Real places along the trails, built from Michael's photos:
// Cedarville's Main Street with The Country Hearth, and the Gerlach welcome sign at the start.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { M, canvasTex, ROAD_W, foliage, foliageMesh, shrubs, sageGeo, sageMat } from './world.js?v=20261227-0955';
import * as MD from './models.js?v=20261227-0955';

const box = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; };
const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);

// painted lap siding with a few nail-line shadows
function sidingTex(base, lines = 26) {
  return canvasTex(256, 256, g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < lines; i++) { const y = i * 256 / lines; g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y, 256, 1.6); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, y + 2, 256, 1); }
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},.035)`; g.fillRect(Math.random() * 256, Math.random() * 256, 6, 1); } });
}
function brickTex(base = '#8a3a2a') {
  return canvasTex(256, 256, g => { g.fillStyle = '#c9b8a2'; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 32; r++) for (let c = -1; c < 9; c++) { const x = c * 32 + (r % 2) * 16, y = r * 8; const v = (Math.random() - .5) * 26;
      const col = new THREE.Color(base); col.offsetHSL(0, 0, v / 400); g.fillStyle = '#' + col.getHexString(); g.fillRect(x + 1, y + 1, 30, 6); } });
}
function text(g, s, x, y, size, col, weight = '800', font = 'Georgia,serif', align = 'center', maxW = 0) { g.font = `${weight} ${size}px ${font}`; if (maxW) { const m = g.measureText(s).width; if (m > maxW) { size *= maxW / m; g.font = `${weight} ${size}px ${font}`; } } g.fillStyle = col; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); }

// ---------- The Country Hearth Restaurant & Bakery ----------
// Two-story false front in barn pink-red, cream hand-painted sign, silver tin porch roof, folk-art band of hearts
// and flowers, hanging menu boards, white picket rail, white picnic tables, and a red OPEN sign in the window.
function buildHearth() {
  const g = new THREE.Group(); const W = 11, H = 7.6, D = 13;
  const wallT = sidingTex('#b9475f'); wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping; wallT.repeat.set(2, 2);
  const wall = M({ map: wallT, roughness: .85 }); const trim = M({ color: '#f1ece2', roughness: .7 }); const tin = M({ color: '#c9ced2', metalness: .7, roughness: .35 });
  const body = box(W, H, D, wall); body.position.set(0, H / 2, -D / 2); g.add(body);
  const back = box(W - .6, 1.6, D - 1, M({ color: '#7b7f84', metalness: .5, roughness: .5 })); back.position.set(0, H - 1.4, -D / 2 - .3); back.rotation.x = .12; g.add(back);
  for (const y of [H - .15, H - .75]) { const c = box(W + .5, y === H - .15 ? .3 : .16, .5, trim); c.position.set(0, y, .1); g.add(c); }
  const cap = box(W + .7, .14, .7, M({ color: '#3b2a24', roughness: .8 })); cap.position.set(0, H + .05, .1); g.add(cap);
  // the sign board
  const signT = canvasTex(512, 256, g2 => { g2.fillStyle = '#ece2cc'; g2.fillRect(0, 0, 512, 256); g2.strokeStyle = '#6b5a4a'; g2.lineWidth = 8; g2.strokeRect(6, 6, 500, 244);
    g2.fillStyle = '#7fb1d6'; g2.beginPath(); g2.ellipse(78, 120, 30, 42, 0, 0, 7); g2.fill(); g2.fillStyle = '#f4f1ea'; g2.fillRect(60, 120, 36, 90); g2.fillStyle = '#e8e1d2'; g2.beginPath(); g2.ellipse(78, 72, 26, 16, 0, 0, 7); g2.fill();
    g2.fillStyle = '#8a6a55'; g2.fillRect(110, 150, 26, 60);
    text(g2, 'COUNTRY', 330, 62, 64, '#4b2f25', '900'); text(g2, 'HEARTH', 330, 128, 70, '#4b2f25', '900'); text(g2, 'RESTAURANT', 330, 188, 40, '#9b3d33', '800'); text(g2, '& BAKERY', 330, 226, 28, '#9b3d33', '700'); });
  const sign = plane(5, 2.5, M({ map: signT, roughness: .8 })); sign.position.set(0, H - 2.4, .02); g.add(sign);
  // ground floor front: windows, double door, OPEN sign
  const winM = M({ color: '#2b2f33', roughness: .15, metalness: .3, emissive: '#ffcf8a', emissiveIntensity: 0 });
  for (const x of [-4.2, -2.3, 2.3, 4.2]) { const fr = box(1.5, 1.9, .1, trim); fr.position.set(x, 1.95, .03); g.add(fr); const gl = plane(1.25, 1.65, winM); gl.position.set(x, 1.95, .09); g.add(gl); }
  const door = box(1.7, 2.5, .12, M({ color: '#6b4128', roughness: .6 })); door.position.set(0, 1.25, .04); g.add(door);
  const doorGl = plane(1.2, 1.1, winM); doorGl.position.set(0, 1.75, .11); g.add(doorGl);
  const openT = canvasTex(256, 96, g2 => { g2.fillStyle = '#000'; g2.fillRect(0, 0, 256, 96); g2.shadowColor = '#ff2a2a'; g2.shadowBlur = 14; g2.strokeStyle = '#ff5a4a'; g2.lineWidth = 6; g2.strokeRect(14, 12, 228, 72); text(g2, 'OPEN', 128, 50, 56, '#ff6a5a', '700', 'Arial'); }, true);
  const openM = new THREE.MeshBasicMaterial({ map: openT, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const open = plane(.95, .36, openM); open.position.set(2.3, 2.1, .14); g.add(open);
  const closedT = canvasTex(256, 128, g2 => { g2.fillStyle = '#efe6d2'; g2.fillRect(0, 0, 256, 128); g2.strokeStyle = '#7a2a22'; g2.lineWidth = 6; g2.strokeRect(8, 8, 240, 112); text(g2, 'SORRY,', 128, 40, 34, '#7a2a22', '800', 'Georgia,serif'); text(g2, "WE'RE CLOSED", 128, 86, 34, '#7a2a22', '900', 'Georgia,serif'); });
  const closed = plane(.8, .4, M({ map: closedT, roughness: .8 })); closed.position.set(0, 1.85, .14); closed.visible = false; g.add(closed);
  // porch: tin roof on white posts, folk-art band, hanging menu boards, picket rail, picnic tables
  const PD = 3.4, PH = 3.15;
  const roof = box(W + 1.2, .08, PD + .6, tin); roof.position.set(0, PH + .32, PD / 2); roof.rotation.x = .11; g.add(roof);
  for (let k = -12; k <= 12; k++) { const rib = box(.04, .05, PD + .6, tin); rib.position.set(k * (W + 1.2) / 25, PH + .37, PD / 2); rib.rotation.x = .11; g.add(rib); }
  const bandT = canvasTex(1024, 64, g2 => { g2.fillStyle = '#f2ead8'; g2.fillRect(0, 0, 1024, 64); const cols = ['#c8464a', '#e3b23c', '#6aa0c8', '#7aa35a', '#d07aa0'];
    for (let i = 0; i < 26; i++) { const x = 20 + i * 39; g2.fillStyle = cols[i % 5]; if (i % 2) { g2.beginPath(); g2.moveTo(x, 40); g2.bezierCurveTo(x - 16, 26, x - 8, 12, x, 22); g2.bezierCurveTo(x + 8, 12, x + 16, 26, x, 40); g2.fill(); }
      else { for (let p = 0; p < 5; p++) { g2.beginPath(); g2.arc(x + Math.cos(p * 1.26) * 7, 30 + Math.sin(p * 1.26) * 7, 5, 0, 7); g2.fill(); } g2.fillStyle = '#5b3a2a'; g2.beginPath(); g2.arc(x, 30, 3.5, 0, 7); g2.fill(); }
      g2.strokeStyle = '#4e7a3e'; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(x + 6, 46); g2.quadraticCurveTo(x + 20, 54, x + 33, 46); g2.stroke(); } });
  const band = plane(W + 1.1, .42, M({ map: bandT, roughness: .8 })); band.position.set(0, PH + .02, PD + .27); g.add(band);
  const beam = box(W + 1.2, .3, .2, M({ color: '#8c2f3f', roughness: .8 })); beam.position.set(0, PH - .3, PD + .2); g.add(beam);
  for (const x of [-5.6, -2.9, 2.9, 5.6]) { const p = box(.2, PH, .2, trim); p.position.set(x, PH / 2, PD + .2); g.add(p); }
  [['DOUGHNUTS', -4.3, 1.5], ['ICE CREAM', -2.6, 1.4], ['BREAKFAST · LUNCH · DINNER', 0, 2.6], ['HAMBURGERS', 2.8, 1.7], ['PIZZA', 4.5, 1.1]].forEach(([s, x, w]) => {
    const t = canvasTex(512, 80, g2 => { g2.fillStyle = '#f0e6cf'; g2.beginPath(); g2.roundRect(4, 4, 504, 72, 30); g2.fill(); g2.strokeStyle = '#5a3b2a'; g2.lineWidth = 6; g2.stroke(); text(g2, s, 256, 42, s.length > 12 ? 34 : 44, '#2b1d16', '900', 'Georgia,serif'); });
    const b = plane(w, .3, M({ map: t, roughness: .8, side: THREE.DoubleSide })); b.position.set(x, PH - .72, PD + .14); g.add(b); });
  const railM = M({ color: '#f4f2ec', roughness: .7 });
  for (const [x0, x1] of [[-W / 2 - .5, -1.3], [1.3, W / 2 + .5]]) { const len = x1 - x0; const top = box(len, .08, .08, railM); top.position.set((x0 + x1) / 2, 1.05, PD + .3); g.add(top); const bot = top.clone(); bot.position.y = .2; g.add(bot);
    for (let x = x0; x <= x1; x += .16) { const s = box(.05, 1, .05, railM); s.position.set(x, .62, PD + .3); g.add(s); } }
  const deck = box(W + 1.2, .25, PD + .4, M({ color: '#9a8a76', roughness: .95 })); deck.position.set(0, .12, PD / 2); deck.castShadow = false; g.add(deck);
  for (const x of [-3.6, 3.6]) g.add(picnic(x, PD * .55));
  // side wing with the painted window
  const wing = new THREE.Group(); wing.position.set(W / 2 + 3.6, 0, -1); g.add(wing);
  const wbody = box(7, 3.4, 9, M({ color: '#c9a77e', roughness: .9 })); wbody.position.set(0, 1.7, -4.5); wing.add(wbody);
  const wtop = box(7.4, .6, 9.4, M({ color: '#a8394f', roughness: .85 })); wtop.position.set(0, 3.5, -4.5); wing.add(wtop);
  const wroof = box(7.6, .12, 9.8, tin); wroof.position.set(0, 3.9, -4.5); wroof.rotation.z = .05; wing.add(wroof);
  const artT = canvasTex(256, 160, g2 => { g2.fillStyle = '#1d2026'; g2.fillRect(0, 0, 256, 160); const cols = ['#e8c23a', '#e07a3a', '#8fc0e0', '#7fbf5a', '#d0508a'];
    for (let i = 0; i < 9; i++) { g2.fillStyle = cols[i % 5]; for (let p = 0; p < 6; p++) { g2.beginPath(); g2.arc(30 + i * 25 + Math.cos(p) * 9, 40 + (i % 3) * 30 + Math.sin(p) * 9, 7, 0, 7); g2.fill(); } }
    g2.fillStyle = '#f2f2f2'; g2.beginPath(); g2.ellipse(110, 120, 34, 18, 0, 0, 7); g2.fill(); g2.fillRect(88, 120, 6, 30); g2.fillRect(126, 120, 6, 30); g2.beginPath(); g2.ellipse(150, 102, 12, 9, 0, 0, 7); g2.fill(); });
  const wfr = box(4.2, 1.9, .1, trim); wfr.position.set(-.6, 2.1, .03); wing.add(wfr); const art = plane(3.9, 1.6, M({ map: artT, roughness: .3, emissive: '#ffffff', emissiveMap: artT, emissiveIntensity: 0 })); art.position.set(-.6, 2.1, .1); wing.add(art);
  const wwin = box(1.4, 1.6, .1, trim); wwin.position.set(2.5, 2.1, .03); wing.add(wwin); const wg = plane(1.2, 1.4, winM); wg.position.set(2.5, 2.1, .09); wing.add(wg);
  // gravel lot out front, the hidden finish
  const lot = plane(W + 6, 9, M({ color: '#a49580', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); lot.rotation.x = -Math.PI / 2; lot.position.set(1.5, .06, PD + 4.6); lot.receiveShadow = true; g.add(lot);
  const light = new THREE.PointLight('#ff4a3a', 0, 10, 1.5); light.position.set(2.3, 2.2, 1.2); g.add(light);
  const porchLight = new THREE.PointLight('#ffc98a', 0, 14, 1.6); porchLight.position.set(0, PH - .2, PD - .5); g.add(porchLight);
  return { group: g, lotZ: PD + 4.6, setOpen(on) { openM.opacity = on ? 1 : .12; light.intensity = on ? 8 : 0; closed.visible = !on; }, setNight(n) { winM.emissiveIntensity = n ? .9 : 0; porchLight.intensity = n ? 10 : 0; art.material.emissiveIntensity = n ? .5 : 0; }, winM };
}
function picnic(x, z) { const g = new THREE.Group(); g.position.set(x, .25, z); const wm = M({ color: '#f5f3ee', roughness: .7 });
  const top = box(1.9, .07, .8, wm); top.position.y = .75; g.add(top); for (const s of [-.62, .62]) { const b = box(1.9, .06, .3, wm); b.position.set(0, .45, s); g.add(b); }
  for (const s of [-.75, .75]) { const l = box(.07, .8, 1.5, wm); l.position.set(s, .4, 0); l.rotation.x = 0; g.add(l); } return g; }

// ---------- other Main Street buildings ----------
function brickBlock({ w, h, d, brick, sign, signCol = '#f1ece2', signText = '#7a2a22', arches = false, balcony = false, awning = false, shutters = false }) {
  const g = new THREE.Group(); const bt = brickTex(brick); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(w / 3, h / 3);
  const body = box(w, h, d, M({ map: bt, roughness: .9 })); body.position.set(0, h / 2, -d / 2); g.add(body);
  const trim = M({ color: '#eee8dc', roughness: .7 }); const cor = box(w + .4, .45, .5, trim); cor.position.set(0, h - .2, .1); g.add(cor);
  const winM = M({ color: '#2b2f33', roughness: .15, metalness: .3, emissive: '#ffcf8a', emissiveIntensity: 0 });
  const n = Math.max(2, Math.round(w / 2.6)); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n;
    for (const y of (h > 6.5 ? [1.7, 5] : [1.9])) { const ww = 1.1, hh = y < 3 ? 2.1 : 1.6;
      if (arches) { const s = new THREE.Shape(); s.moveTo(-ww / 2, -hh / 2); s.lineTo(ww / 2, -hh / 2); s.lineTo(ww / 2, hh / 2 - ww / 2); s.absarc(0, hh / 2 - ww / 2, ww / 2, 0, Math.PI); s.lineTo(-ww / 2, -hh / 2);
        const fr = new THREE.Mesh(new THREE.ShapeGeometry(s), trim); fr.scale.setScalar(1.14); fr.position.set(x, y, .02); g.add(fr); const gl = new THREE.Mesh(new THREE.ShapeGeometry(s), winM); gl.position.set(x, y, .05); g.add(gl); }
      else { const fr = box(ww + .2, hh + .2, .08, trim); fr.position.set(x, y, .02); g.add(fr); const gl = plane(ww, hh, winM); gl.position.set(x, y, .08); g.add(gl);
        if (shutters && y > 3) for (const s of [-1, 1]) { const sh = box(.4, hh + .1, .06, M({ color: '#24292d', roughness: .8 })); sh.position.set(x + s * (ww / 2 + .35), y, .04); g.add(sh); } } } }
  if (sign) { const t = canvasTex(512, 96, g2 => { g2.fillStyle = signCol; g2.fillRect(0, 0, 512, 96); g2.strokeStyle = signText; g2.lineWidth = 6; g2.strokeRect(5, 5, 502, 86); text(g2, sign, 256, 50, sign.length > 16 ? 40 : 52, signText, '900', 'Georgia,serif'); });
    const s = plane(Math.min(w * .7, 7), 1.3, M({ map: t, roughness: .8 })); s.position.set(0, h > 6.5 ? h - 1.25 : 3.4, .1); g.add(s); }
  if (balcony || awning) { const deckY = balcony ? 3.4 : 3.0, depth = balcony ? 2.6 : 2.2;
    const deck = box(w, .22, depth, trim); deck.position.set(0, deckY, depth / 2); g.add(deck);
    for (let x = -w / 2 + .3; x <= w / 2; x += w / Math.round(w / 2.4)) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, deckY, 10), trim); p.position.set(x, deckY / 2, depth - .2); p.castShadow = true; g.add(p); }
    if (balcony) { const rail = box(w, .08, .08, trim); rail.position.set(0, deckY + 1, depth - .1); g.add(rail); for (let x = -w / 2; x <= w / 2; x += .22) { const b = box(.06, .9, .06, trim); b.position.set(x, deckY + .55, depth - .1); g.add(b); } }
    if (awning && sign) { const t = canvasTex(512, 64, g2 => { g2.fillStyle = '#f4f1ea'; g2.fillRect(0, 0, 512, 64); text(g2, sign, 256, 34, 40, '#b0302a', '900', 'Georgia,serif'); });
      const f = plane(w, .45, M({ map: t, roughness: .8 })); f.position.set(0, deckY + .1, depth + .02); g.add(f); } }
  return { group: g, winM };
}
function storefront(w, h, col, sign) { const g = new THREE.Group(); const wt = sidingTex(col); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(w / 6, h / 6);
  const b = box(w, h, 10, M({ map: wt, roughness: .9 })); b.position.set(0, h / 2, -5); g.add(b);
  const trim = M({ color: '#f2eee4', roughness: .7 }); const c = box(w + .3, .3, .4, trim); c.position.set(0, h - .1, .1); g.add(c);
  const winM = M({ color: '#2b2f33', roughness: .15, metalness: .3, emissive: '#ffcf8a', emissiveIntensity: 0 });
  for (const x of [-w / 4, w / 4]) { const fr = box(w / 3, 1.9, .08, trim); fr.position.set(x, 1.7, .02); g.add(fr); const gl = plane(w / 3 - .25, 1.65, winM); gl.position.set(x, 1.7, .08); g.add(gl); }
  const roof = box(w + .6, .1, 2.2, M({ color: '#5f7d6a', roughness: .6, metalness: .3 })); roof.position.set(0, 3, 1.1); roof.rotation.x = .18; g.add(roof);
  if (sign) { const t = canvasTex(512, 80, g2 => { g2.fillStyle = '#f2eee4'; g2.fillRect(0, 0, 512, 80); text(g2, sign, 256, 42, 40, '#2d4a3a', '800', 'Georgia,serif'); }); const s = plane(w * .7, .8, M({ map: t })); s.position.set(0, h - .9, .1); g.add(s); }
  return { group: g, winM };
}
// Lombardy poplars: tall narrow columns, and one big round shade tree
function poplar(h) { const g = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(.18, .28, h * .3, 8), M({ color: '#5b4a3c', roughness: 1 })); tr.position.y = h * .15; g.add(tr);
  const geo = new THREE.IcosahedronGeometry(1, 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + (Math.random() - .5) * .25), p.getY(i), p.getZ(i) * (1 + (Math.random() - .5) * .25)); geo.computeVertexNormals();
  const c = new THREE.Mesh(geo, M({ color: '#3f5a2c', roughness: 1, flatShading: true })); c.scale.set(h * .12, h * .46, h * .12); c.position.y = h * .55; c.castShadow = true; g.add(c); return g; }
function shadeTree(r) { const g = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 4, 8), M({ color: '#5b4a3c', roughness: 1 })); tr.position.y = 2; g.add(tr);
  const m = M({ color: '#4a6a2e', roughness: 1, flatShading: true }); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r * (.55 + Math.random() * .3), 1), m); c.position.set((Math.random() - .5) * r, 5 + Math.random() * r * .6, (Math.random() - .5) * r); c.castShadow = true; g.add(c); } return g; }

// Cedarville Main Street along the last stretch of the trail. place(sBack, side, setback) returns a spot facing the road.
export function buildCedarville(scene, ground, place) {
  const t = new THREE.Group(); t.userData.town = 1; scene.add(t); const winMats = [];
  const put = (obj, sBack, side, setback) => { const p = place(sBack, side, setback); obj.position.set(p.x, ground(p.x, p.z) - .15, p.z); obj.rotation.y = p.face; t.add(obj); return p; };
  const hearth = buildHearth(); put(hearth.group, 150, 1, 12.6); winMats.push(hearth.winM);
  const lotP = place(150, 1, 12.6 - hearth.lotZ);
  // the rest of Main Street, shoulder to shoulder like the real block
  const add = (o, sb, side, set = 4.5) => { put(o.group, sb, side, set); winMats.push(o.winM); };
  add(storefront(8, 5.4, '#e8d9b8', 'SURPRISE VALLEY REALTY'), 129, 1);
  add(brickBlock({ w: 16, h: 6, d: 14, brick: '#8b4a36', sign: 'SURPRISE VALLEY', arches: true }), 112, 1);
  add(storefront(9, 5, '#d8d2c4', 'GENERAL MERCHANDISE'), 178, 1);
  add(storefront(8, 4.6, '#cfd6d2', 'POST OFFICE'), 92, 1);
  add(brickBlock({ w: 12, h: 6.4, d: 13, brick: '#8a3326', sign: 'CEDARVILLE GROCERY', awning: true }), 172, -1);
  add(brickBlock({ w: 19, h: 7.8, d: 14, brick: '#93412f', sign: 'CRESSLER & BONNER', signCol: '#7a2a22', signText: '#f1e3c0', balcony: true, shutters: true }), 152, -1);
  add(storefront(9, 5.2, '#e2cfa8', 'HARDWARE'), 132, -1);
  add(brickBlock({ w: 13, h: 5.6, d: 12, brick: '#7e4532', sign: 'SURPRISE VALLEY BANK' }), 117, -1);
  add(storefront(8, 4.8, '#d9c3c3', 'CAFE'), 98, -1);
  for (const [s, side, sb, h] of [[164, 1, 16, 17], [168, 1, 21, 19], [160, 1, 24, 16], [104, -1, 17, 18], [108, -1, 22, 15], [84, 1, 18, 17], [192, -1, 14, 16], [196, 1, 12, 18], [80, -1, 10, 16]]) put(poplar(h), s, side, sb);
  put(shadeTree(5), 140, 1, 16); put(shadeTree(4.2), 188, -1, 10);
  return { hearth, lot: { x: lotP.x, z: lotP.z }, winMats };
}

// ---------- Gerlach welcome sign at the start ----------
export function buildWelcomeSign() {
  const g = new THREE.Group(); const post = M({ color: '#a7895f', roughness: .95 });
  for (const x of [-1.6, 1.6]) { const p = box(.32, 6.6, .32, post); p.position.set(x, 3.3, -.2); g.add(p); }
  const topT = canvasTex(1024, 640, g2 => { const gr = g2.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#1d5fb6'); gr.addColorStop(.42, '#57a9ec'); gr.addColorStop(.62, '#f0c64a'); gr.addColorStop(1, '#e6a92c'); g2.fillStyle = gr; g2.beginPath(); g2.roundRect(8, 8, 1008, 624, 40); g2.fill();
    g2.lineWidth = 10; g2.strokeStyle = '#f5f3ee'; g2.stroke(); g2.fillStyle = '#fff'; for (const [x, y, r] of [[120, 90, 7], [200, 150, 5], [800, 80, 6], [900, 150, 7], [700, 120, 4], [300, 70, 5], [860, 230, 5]]) { g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.fill(); }
    g2.save(); g2.translate(512, 120); g2.transform(1, 0, -.18, 1, 0, 0); text(g2, 'Welcome to...', 0, 0, 92, '#fff', 'italic 700', 'Georgia,serif'); g2.restore();
    g2.font = '900 190px Georgia,serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.lineWidth = 22; g2.strokeStyle = '#1b1b1f'; g2.strokeText('GERLACH', 520, 300); g2.fillStyle = '#f6f4ee'; g2.fillText('GERLACH', 512, 292);
    g2.save(); g2.translate(512, 440); g2.transform(1, 0, -.15, 1, 0, 0); text(g2, '\u201cFastest Town in the West\u201d', 0, 0, 62, '#1b1b1f', 'italic 600', 'Georgia,serif'); g2.restore();
    text(g2, 'POPULATION: WANTED', 290, 540, 40, '#1b1b1f', '800', 'Arial Narrow,Arial'); text(g2, '(sometimes)', 290, 582, 30, '#1b1b1f', '500', 'Arial Narrow,Arial'); text(g2, "ELEVATION: 3942'", 760, 548, 40, '#1b1b1f', '800', 'Arial Narrow,Arial'); });
  const top = plane(5.2, 3.25, M({ map: topT, roughness: .6 })); top.position.set(0, 5.6, 0); g.add(top);
  const topB = box(5.2, 3.25, .1, M({ color: '#6d6a63', roughness: .8 })); topB.position.set(0, 5.6, -.06); g.add(topB);
  const lines = ['GERLACH, MORE THAN JUST A PRETTY NAME', 'CENTER OF THE KNOWN UNIVERSE', 'WHERE THE PAVEMENT ENDS & THE WEST BEGINS', 'POTLUCK CAPITAL OF THE WORLD'];
  const boardT = canvasTex(1024, 420, g2 => { g2.fillStyle = '#f6f6f2'; g2.fillRect(0, 0, 1024, 420); g2.strokeStyle = '#cfcfc8'; g2.lineWidth = 4; g2.strokeRect(4, 4, 1016, 412);
    for (let i = 1; i < 5; i++) { g2.fillStyle = '#e4e4de'; g2.fillRect(10, i * 84 - 2, 1004, 3); }
    lines.forEach((s, i) => text(g2, s, 512, 44 + i * 84, 52, '#141414', '700', 'Arial Narrow,Arial', 'center', 960)); });
  const board = plane(4.6, 1.9, M({ map: boardT, roughness: .7 })); board.position.set(0, 2.85, .02); g.add(board);
  const boardB = box(4.7, 2, .1, M({ color: '#d9d9d2', roughness: .8 })); boardB.position.set(0, 2.85, -.05); g.add(boardB);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- Gerlach water tower park (from Michael's photo) ----------
// Dark red stave tank with iron hoops, a shallow cone roof with a tall finial, a red timber trestle with X bracing,
// a ladder, a big dark juniper beside it, and the brown park sign out front.
export function buildWaterTower() {
  const g = new THREE.Group(); g.userData.solidBox = [3.3, 3.3];   // the legs: you can't drive under the tank
  const staveT = canvasTex(512, 128, g2 => { g2.fillStyle = '#8a2a20'; g2.fillRect(0, 0, 512, 128); for (let x = 0; x < 512; x += 8) { g2.fillStyle = `rgba(0,0,0,${.12 + Math.random() * .12})`; g2.fillRect(x, 0, 1.5, 128); g2.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; g2.fillRect(x + 2, 0, 5, 128); } });
  staveT.wrapS = THREE.RepeatWrapping; staveT.repeat.set(3, 1);
  const red = M({ color: '#8a2a20', roughness: .85 }); const tankM = M({ map: staveT, roughness: .85 });
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.6, 4.4, 48, 1, true), tankM); tank.position.y = 7; tank.castShadow = true; g.add(tank);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(3.7, 3.7, .35, 48), red); bottom.position.y = 4.75; g.add(bottom);
  const hoop = M({ color: '#2e2a28', metalness: .6, roughness: .5 }); for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(3.53 + i * .009, .03, 6, 48), hoop); b.rotation.x = Math.PI / 2; b.position.y = 5.2 + i * .52; g.add(b); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.95, 1.25, 48), M({ color: '#6a2a22', roughness: .9 })); roof.position.y = 9.82; roof.castShadow = true; g.add(roof);
  const eave = new THREE.Mesh(new THREE.CylinderGeometry(3.95, 3.95, .14, 48), red); eave.position.y = 9.2; g.add(eave);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(.04, .07, 1.6, 8), hoop); spire.position.y = 11.2; g.add(spire);
  // trestle: four heavy legs, cap beams, X bracing on every side
  const beam = (len, x, y, z, rx = 0, ry = 0, rz = 0, t = .3) => { const b = box(t, len, t, red); b.position.set(x, y, z); b.rotation.set(rx, ry, rz); g.add(b); };
  const L = 2.3; for (const x of [-L, L]) for (const z of [-L, L]) beam(4.6, x, 2.3, z, 0, 0, 0, .42);
  for (const z of [-L, L]) { const c = box(2 * L + .9, .38, .42, red); c.position.set(0, 4.45, z); g.add(c); }
  for (const x of [-L, L]) { const c = box(.42, .38, 2 * L + .9, red); c.position.set(x, 4.45, 0); g.add(c); }
  for (const k of [-1.2, 0, 1.2]) { const j = box(2 * L + 1.6, .28, .28, red); j.position.set(0, 4.75, k); g.add(j); }
  const ang = Math.atan2(2 * L, 3.9), dl = Math.hypot(2 * L, 3.9);
  for (const z of [-L, L]) for (const s of [-1, 1]) beam(dl, 0, 2.3, z, 0, 0, s * ang, .2);
  for (const x of [-L, L]) for (const s of [-1, 1]) beam(dl, x, 2.3, 0, s * ang, 0, 0, .2);
  // ladder up the side facing the road
  const lad = new THREE.Group(); lad.position.set(-L - .1, 0, 0); g.add(lad); const lm = M({ color: '#3a3532', metalness: .5, roughness: .6 });
  for (const z of [-.25, .25]) { const r = box(.05, 9.4, .05, lm); r.position.set(-1.35, 4.7, z); lad.add(r); }
  for (let y = .4; y < 9.3; y += .35) { const r = box(.04, .04, .5, lm); r.position.set(-1.35, y, 0); lad.add(r); }
  // the Meshy water tower (Dec 21) stands in for the hand-built tank and trestle when it has loaded
  { const mt = MD.mesh('watertower'); if (mt) { const keep = new Set(); for (const o of [...g.children]) o.visible = false; mt.rotation.y = Math.PI / 2; g.add(mt); } }
  // the juniper beside it
  const jg = new THREE.IcosahedronGeometry(1, 3); { const p = jg.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + (Math.random() - .5) * .08; p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } jg.computeVertexNormals(); }
  const jun = new THREE.Mesh(jg, M({ color: '#2e4a24', roughness: 1 })); jun.scale.set(2.5, 4, 2.5); jun.position.set(5.6, 4, -2.5); jun.castShadow = true; g.add(jun);
  { const mj = MD.mesh('juniper', 7.5); if (mj) { jun.visible = false; mj.position.set(5.6, 0, -2.5); g.add(mj); } }
  const jt = box(.4, 1, .4, M({ color: '#4a3a2c' })); jt.position.set(5.6, .5, -2.5); g.add(jt);
  // park sign
  const signT = canvasTex(512, 256, g2 => { g2.fillStyle = '#5b4232'; g2.beginPath(); g2.roundRect(4, 4, 504, 248, 18); g2.fill(); g2.strokeStyle = '#e9dfcf'; g2.lineWidth = 5; g2.stroke();
    g2.fillStyle = '#e9dfcf'; g2.beginPath(); g2.moveTo(200, 70); g2.lineTo(240, 30); g2.lineTo(262, 52); g2.lineTo(286, 26); g2.lineTo(320, 70); g2.closePath(); g2.fill();
    text(g2, 'GERLACH', 256, 108, 52, '#e9dfcf', '700', 'Georgia,serif'); text(g2, 'WATER TOWER PARK', 256, 160, 44, '#e9dfcf', '700', 'Georgia,serif'); text(g2, 'WASHOE COUNTY REGIONAL PARKS & OPEN SPACE', 256, 214, 18, '#e9dfcf', '600', 'Arial'); });
  const sign = new THREE.Group(); sign.position.set(-7.5, 0, 9); sign.rotation.y = -.7; g.add(sign);
  const base = box(3.4, .5, .7, M({ color: '#a8775a', roughness: .9 })); base.position.y = .25; sign.add(base);
  const face = box(3, 1.5, .25, M({ color: '#5b4232' })); face.position.y = 1.25; sign.add(face); const fp = plane(2.95, 1.45, M({ map: signT, roughness: .8 })); fp.position.set(0, 1.25, .13); sign.add(fp);
  // Bragging Rights (Batch 21): the holder's name painted big on the tank, on the side facing the road, for as long as they hold it
  { const nm = globalThis.__sxsTowerName; if (nm) { let r = 3.62, y = 7.1, h = 2.2; const mt = g.children.find(o => o.visible && o.isObject3D && o !== jun && o.userData?.model);
      { const bb = new THREE.Box3(); g.updateMatrixWorld(true); for (const o of g.children) if (o.visible && o !== jun && o !== jt) bb.expandByObject(o); const H = bb.max.y - bb.min.y;
        if (H > 4) { const samp = new THREE.Box3(); let wmax = 0; for (const o of g.children) if (o.visible && o !== jun && o !== jt) { samp.setFromObject(o); if (samp.max.y > bb.min.y + H * .55) wmax = Math.max(wmax, Math.min(samp.max.x - samp.min.x, samp.max.z - samp.min.z)); }
          if (wmax > 2) { r = wmax / 2 * 1.05 + .1; y = bb.min.y + H * .62; h = Math.min(2.6, H * .16); } } }
      const tex = canvasTex(1024, 256, (c, w, hh) => { c.clearRect(0, 0, w, hh); c.font = '900 168px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 10; c.strokeStyle = 'rgba(60,20,12,.55)'; c.strokeText(String(nm).toUpperCase(), w / 2, hh / 2 + 6); c.fillStyle = '#f3ead8'; c.fillText(String(nm).toUpperCase(), w / 2, hh / 2 + 6);
        c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(0,0,0,${Math.random() * .35})`; c.fillRect(Math.random() * w, Math.random() * hh, 2 + Math.random() * 6, 1 + Math.random() * 3); } });
      const len = 1.9, band = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true, Math.PI * 1.5 - len / 2, len), M({ map: tex, transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
      band.position.y = y; band.name = 'towerName'; band.renderOrder = 2; g.add(band); } }
  return g;
}

// ---------- Gerlach Main Street, from Michael's photos ----------
function plankTex(base = '#7a5a3e', streak = true) {
  return canvasTex(256, 256, g => { g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) { const c = new THREE.Color(base); c.offsetHSL(0, (Math.random() - .5) * .05, (Math.random() - .5) * .1); g.fillStyle = '#' + c.getHexString(); g.fillRect(x, 0, 15, 256); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 15, 0, 1.5, 256);
      if (streak) for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,240,220' : '20,10,0'},.08)`; g.fillRect(x + Math.random() * 14, Math.random() * 256, 1, 20 + Math.random() * 60); } } });
}
function signBoard(w, h, px, draw) { const t = canvasTex(px, Math.round(px * h / w), draw); return plane(w, h, M({ map: t, roughness: .8 })); }
const winBox = (g, w, h, x, y, frame = '#5a3a26') => { const f = box(w + .16, h + .16, .08, M({ color: frame, roughness: .8 })); f.position.set(x, y, .02); g.add(f);
  const m = M({ color: '#24282c', roughness: .15, metalness: .3, emissive: '#ffcf8a', emissiveIntensity: 0 }); const gl = plane(w, h, m); gl.position.set(x, y, .07); g.add(gl); return m; };

// Miners Club: weathered plank front, old sign with a glass, "Speed Limit 1000" on the yellow door, star bench
export function buildMinersClub() {
  const g = new THREE.Group(); const W = 12, H = 4.6, D = 10; const pt = plankTex('#7d5a3c'); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(W / 4, H / 4);
  const b = box(W, H, D, M({ map: pt, roughness: .95 })); b.position.set(0, H / 2, -D / 2); g.add(b);
  const sign = signBoard(6.4, 1.3, 640, g2 => { g2.fillStyle = '#5f8a7c'; g2.fillRect(0, 0, 640, 130); g2.strokeStyle = '#d8d2bf'; g2.lineWidth = 6; g2.strokeRect(4, 4, 632, 122);
    text(g2, 'MINERS', 160, 68, 64, '#f2efe4', '900', 'Arial Black,Arial'); g2.fillStyle = '#e7a14a'; g2.beginPath(); g2.arc(320, 66, 48, 0, 7); g2.fill();
    g2.strokeStyle = '#f2efe4'; g2.lineWidth = 6; g2.beginPath(); g2.moveTo(290, 40); g2.lineTo(350, 40); g2.lineTo(320, 72); g2.closePath(); g2.stroke(); g2.beginPath(); g2.moveTo(320, 72); g2.lineTo(320, 100); g2.moveTo(304, 102); g2.lineTo(336, 102); g2.stroke();
    text(g2, 'Club', 500, 70, 76, '#f2efe4', 'italic 800', 'Georgia,serif'); });
  sign.position.set(0, H + .75, .05); g.add(sign); const sb = box(6.6, 1.5, .15, M({ color: '#3a2a20' })); sb.position.set(0, H + .75, -.06); g.add(sb);
  const door = box(1.1, 2.3, .1, M({ color: '#e6c06a', roughness: .7 })); door.position.set(1.2, 1.15, .05); g.add(door);
  const sl = signBoard(.6, .8, 120, g2 => { g2.fillStyle = '#f4f2ea'; g2.fillRect(0, 0, 120, 160); g2.strokeStyle = '#111'; g2.lineWidth = 5; g2.strokeRect(4, 4, 112, 152); text(g2, 'SPEED', 60, 30, 24, '#111', '800', 'Arial'); text(g2, 'LIMIT', 60, 60, 24, '#111', '800', 'Arial'); text(g2, '1000', 60, 115, 44, '#111', '900', 'Arial Black,Arial'); });
  sl.position.set(1.2, .95, .11); g.add(sl);
  const door2 = box(1.1, 2.3, .1, M({ color: '#e0b66a', roughness: .7 })); door2.position.set(-4.8, 1.15, .05); g.add(door2);
  const doorway = box(1.3, 2.4, .1, M({ color: '#7a2a20' })); doorway.position.set(2.6, 1.2, .04); g.add(doorway); const dark = plane(1.05, 2.2, M({ color: '#151210' })); dark.position.set(2.6, 1.15, .1); g.add(dark);
  const wins = [winBox(g, 1.5, 1, -1.6, 1.6), winBox(g, 1.5, 1, 4.4, 1.6)];
  const coffee = signBoard(1.4, .7, 280, g2 => { g2.fillStyle = '#2f6c7a'; g2.beginPath(); g2.ellipse(140, 70, 136, 66, 0, 0, 7); g2.fill(); g2.strokeStyle = '#e9e2cc'; g2.lineWidth = 5; g2.stroke(); text(g2, 'Coffee', 140, 50, 38, '#f2efe4', 'italic 800', 'Georgia,serif'); text(g2, 'BREWED FOR FRIENDS', 140, 96, 18, '#f2efe4', '700', 'Arial'); });
  coffee.position.set(2.2, 3.2, .08); g.add(coffee);
  const chalk = signBoard(.9, 1, 180, g2 => { g2.fillStyle = '#1e2a33'; g2.fillRect(0, 0, 180, 200); text(g2, 'FRAPPE', 90, 50, 28, '#e8eef2', '700', 'Arial'); text(g2, 'CHAI', 90, 100, 28, '#e8eef2', '700', 'Arial'); text(g2, 'WATER', 90, 150, 28, '#e8eef2', '700', 'Arial'); });
  chalk.position.set(-3.2, 2.6, .08); g.add(chalk);
  const smoo = signBoard(1.4, .6, 280, g2 => { g2.fillStyle = '#1e2a33'; g2.fillRect(0, 0, 280, 120); text(g2, 'SMOOTHIES', 140, 40, 32, '#e8eef2', '700', 'Arial'); text(g2, 'ESPRESSO', 140, 86, 32, '#e8eef2', '700', 'Arial'); });
  smoo.position.set(4.4, 2.75, .08); g.add(smoo);
  // the star bench
  const bm = M({ color: '#3a3d42', metalness: .6, roughness: .5 }); const bench = new THREE.Group(); bench.position.set(4.6, 0, .8); g.add(bench);
  const seat = box(1.8, .06, .45, bm); seat.position.y = .45; bench.add(seat); const backr = box(1.8, .55, .04, bm); backr.position.set(0, .75, -.2); bench.add(backr); for (const x of [-.85, .85]) { const l = box(.05, .45, .45, bm); l.position.set(x, .22, 0); bench.add(l); }
  return { group: g, wins };
}

// Black Rock saloon: wood front with an upper deck and a fiery sign, rail porch below
export function buildBlackRock() {
  const g = new THREE.Group(); const W = 13, H = 4, D = 11; const pt = plankTex('#6e4b33', false); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(W / 4, 1);
  const b = box(W, H, D, M({ map: pt, roughness: .95 })); b.position.set(0, H / 2, -D / 2); g.add(b);
  const wood = M({ color: '#7a5638', roughness: .9 });
  const deck = box(W + .4, .25, 3, wood); deck.position.set(0, H, 1.3); g.add(deck);
  for (const x of [-W / 2, -W / 4, 0, W / 4, W / 2]) { const p = box(.24, H, .24, wood); p.position.set(x, H / 2, 2.6); g.add(p); }
  const rail = box(W + .4, .1, .1, wood); rail.position.set(0, H + 1, 2.7); g.add(rail); for (let x = -W / 2; x <= W / 2; x += .5) { const s = box(.08, 1, .08, wood); s.position.set(x, H + .5, 2.7); g.add(s); }
  for (const [x0, x1] of [[-W / 2, -1], [1, W / 2]]) { const r = box(x1 - x0, .1, .1, wood); r.position.set((x0 + x1) / 2, 1, 2.6); g.add(r); for (let x = x0; x <= x1; x += .3) { const s = box(.07, .9, .07, wood); s.position.set(x, .5, 2.6); g.add(s); } }
  const sign = signBoard(3, 1.1, 300, g2 => { g2.fillStyle = '#111'; g2.fillRect(0, 0, 300, 110); const gr = g2.createLinearGradient(0, 20, 0, 95); gr.addColorStop(0, '#ffd23a'); gr.addColorStop(1, '#e8361c'); text(g2, 'BLACK', 150, 34, 40, gr, '900', 'Arial Black,Arial'); text(g2, 'ROCK', 150, 80, 40, gr, '900', 'Arial Black,Arial'); });
  sign.position.set(0, H + .7, 2.78); g.add(sign);
  const wins = [winBox(g, 1.6, 1.1, -3.6, 1.7), winBox(g, 1.6, 1.1, 3.6, 1.7)]; const door = box(1, 2.1, .1, M({ color: '#4a2f1f' })); door.position.set(0, 1.05, .05); g.add(door);
  return { group: g, wins };
}
// Joe's Gerlach Club: tall brown board building, red door, green sign
export function buildJoes() {
  const g = new THREE.Group(); const W = 12, H = 6.2, D = 12; const pt = plankTex('#7a4630', false); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(W / 4, H / 4);
  const b = box(W, H, D, M({ map: pt, roughness: .95 })); b.position.set(0, H / 2, -D / 2); g.add(b);
  const sign = signBoard(3.8, 1, 380, g2 => { g2.fillStyle = '#f0ece0'; g2.fillRect(0, 0, 380, 100); text(g2, "Joe's", 190, 34, 40, '#2f7a5a', 'italic 900', 'Georgia,serif'); text(g2, 'GERLACH CLUB', 190, 76, 34, '#2f7a5a', '900', 'Georgia,serif'); });
  sign.position.set(.5, H - 1.4, .06); g.add(sign);
  const atm = signBoard(.9, .5, 180, g2 => { g2.fillStyle = '#f2c230'; g2.fillRect(0, 0, 180, 100); text(g2, 'ATM', 90, 52, 54, '#b0201a', '900', 'Arial Black,Arial'); }); atm.position.set(-3.4, 3.7, .06); g.add(atm);
  const door = box(1.1, 2.2, .1, M({ color: '#b0283a', roughness: .6 })); door.position.set(0, 1.1, .05); g.add(door);
  const wins = [winBox(g, 1, .9, 2.3, 2.6, '#e8e4da'), winBox(g, 1, .9, 3.8, 2.6, '#e8e4da'), winBox(g, 1, .9, -2.5, 2.6, '#e8e4da')];
  return { group: g, wins };
}
// J.J. Thrasher Co.: the old white clapboard general store with its gable sign and a gas pump
export function buildThrasher() {
  const g = new THREE.Group(); const W = 12, H = 3.8, D = 10; const st = sidingTex('#e7e2d6', 30); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(W / 5, 1);
  const wm = M({ map: st, roughness: .9 }); const b = box(W, H, D, wm); b.position.set(0, H / 2, -D / 2); g.add(b);
  const sh = new THREE.Shape([new THREE.Vector2(-W / 2 - .3, 0), new THREE.Vector2(W / 2 + .3, 0), new THREE.Vector2(0, 2.6)]);
  const gable = new THREE.Mesh(new THREE.ShapeGeometry(sh), wm); gable.position.set(0, H, .01); g.add(gable);
  const roofM = M({ color: '#4c4a48', roughness: .8 }); for (const s of [-1, 1]) { const r = box(Math.hypot(W / 2 + .5, 2.6) + .2, .12, D + .8, roofM); r.position.set(s * (W / 4 + .1), H + 1.3, -D / 2); r.rotation.z = -s * Math.atan2(2.6, W / 2 + .3); g.add(r); }
  const sign = signBoard(9, .9, 900, g2 => { g2.fillStyle = '#1d1d1f'; g2.beginPath(); g2.roundRect(2, 2, 896, 86, 30); g2.fill(); g2.strokeStyle = '#f0ece2'; g2.lineWidth = 5; g2.stroke(); text(g2, 'J. J. THRASHER CO.', 450, 46, 62, '#f0ece2', '900', 'Georgia,serif'); });
  sign.position.set(0, H + .7, .08); g.add(sign);
  const gm = signBoard(3, .7, 300, g2 => { g2.fillStyle = '#f4f2ea'; g2.fillRect(0, 0, 300, 70); g2.strokeStyle = '#222'; g2.lineWidth = 3; g2.strokeRect(2, 2, 296, 66); text(g2, 'GENERAL', 150, 22, 24, '#222', '800', 'Georgia,serif'); text(g2, 'MERCHANDISE', 150, 50, 24, '#222', '800', 'Georgia,serif'); });
  gm.position.set(0, H + 2.9, -.3); g.add(gm);
  const wins = [winBox(g, 2, 1.4, -2.5, 1.9, '#cfcac0'), winBox(g, 1.2, 1, 4.2, 2, '#cfcac0'), winBox(g, .8, 1.4, -5, 1.9, '#cfcac0')];
  const door = box(1.4, 2.3, .1, M({ color: '#d8d4ca' })); door.position.set(1.2, 1.15, .05); g.add(door);
  const porch = box(W - 2, .3, 1.6, M({ color: '#8c8478' })); porch.position.set(0, .15, .8); g.add(porch);
  // old gas pump with a glass globe
  const pump = new THREE.Group(); pump.position.set(-4, 0, 2.6); g.add(pump); const pm = M({ color: '#c23a2a', roughness: .5 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.28, .32, 2.1, 12), pm); body.position.y = 1.05; pump.add(body); const glob = new THREE.Mesh(new THREE.SphereGeometry(.26, 14, 10), M({ color: '#f4f2ea', emissive: '#fff2c8', emissiveIntensity: .2 })); glob.position.y = 2.35; pump.add(glob);
  return { group: g, wins };
}
// Nevada State Historical Marker No. 152: blue steel frame in the shape of the state, mesh, plaque and seal
export function buildMarker() {
  const g = new THREE.Group(); const blue = M({ color: '#2f63d6', roughness: .55, metalness: .15 });
  // Batch 22: the frame follows the true outline of Nevada (state border lines, longitude and latitude, east-west squeezed by cos 38.5°):
  // straight north and east borders, the Colorado River below Lake Mead down to the southern tip, the long diagonal up to Lake Tahoe,
  // then straight north to the corner. About 2.1 m wide, the tip just off the ground, like the real marker in Michael's photo.
  const LL = [[-120.0, 42.0], [-114.04, 42.0], [-114.04, 36.19], [-114.12, 36.05], [-114.37, 36.14], [-114.6, 36.13], [-114.74, 36.01], [-114.7, 35.8], [-114.71, 35.6], [-114.65, 35.45], [-114.57, 35.17], [-114.63, 35.0], [-120.0, 39.0]];
  const cx = Math.cos(38.5 * Math.PI / 180), W = 2.1, K = W / ((120.0 - 114.04) * cx), Y0 = .12, H = 7 * K;
  const P = LL.map(([lo, la]) => new THREE.Vector2((lo + 120) * cx * K - W * .55, Y0 + (la - 35) * K));
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; const len = a.distanceTo(b); const bar = box(len + .06, .07, .07, blue); bar.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0); bar.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); g.add(bar); }
  const meshT = canvasTex(128, 128, g2 => { g2.clearRect(0, 0, 128, 128); g2.strokeStyle = 'rgba(60,100,200,.9)'; g2.lineWidth = 2.5; for (let k = -128; k < 256; k += 14) { g2.beginPath(); g2.moveTo(k, 0); g2.lineTo(k + 128, 128); g2.stroke(); g2.beginPath(); g2.moveTo(k + 128, 0); g2.lineTo(k, 128); g2.stroke(); } });
  meshT.wrapS = meshT.wrapT = THREE.RepeatWrapping; meshT.repeat.set(4, 4);
  const shape = new THREE.Shape(P); const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), M({ map: meshT, transparent: true, alphaTest: .3, side: THREE.DoubleSide }));
  { const uv = mesh.geometry.attributes.uv, pos = mesh.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2, pos.getY(i) / 2); } g.add(mesh);
  for (const fx of [.45, .65]) { const x = fx * W - W * .55, top = Y0 + H - .25; const p = box(.14, top, .14, blue); p.position.set(x, top / 2, -.05); g.add(p); }
  const plaque = signBoard(W * .85, W * .85 * .73, 400, g2 => { g2.fillStyle = '#d9dcdf'; g2.fillRect(0, 0, 400, 292); g2.strokeStyle = '#666'; g2.lineWidth = 6; g2.strokeRect(4, 4, 392, 284); text(g2, 'GERLACH', 200, 36, 36, '#222', '900', 'Georgia,serif');
    ['Between the Black Rock and Smoke Creek', 'deserts, this country was home to', 'people long before the railroad.', 'Emigrant wagons passed close by.', 'The town grew up with the Western', 'Pacific Railroad, 1905 to 1909.'].forEach((l, i) => text(g2, l, 200, 82 + i * 30, 21, '#333', '600', 'Arial', 'center', 370));
    text(g2, 'STATE HISTORICAL MARKER NO. 152', 200, 268, 16, '#444', '700', 'Arial'); });
  plaque.position.set(W * .495 - W * .55, Y0 + H - .08 - W * .85 * .73 / 2, .06); g.add(plaque);
  const sealT = canvasTex(128, 128, g2 => { g2.fillStyle = '#c9ccd0'; g2.beginPath(); g2.arc(64, 64, 62, 0, 7); g2.fill(); g2.strokeStyle = '#7a7e84'; g2.lineWidth = 4; g2.beginPath(); g2.arc(64, 64, 56, 0, 7); g2.stroke(); g2.beginPath(); g2.arc(64, 64, 40, 0, 7); g2.stroke();
    g2.fillStyle = '#8a8e94'; g2.beginPath(); g2.moveTo(36, 78); g2.lineTo(54, 52); g2.lineTo(64, 64); g2.lineTo(76, 46); g2.lineTo(94, 78); g2.closePath(); g2.fill(); text(g2, 'NEVADA', 64, 100, 13, '#55595e', '800', 'Arial'); });
  const seal = new THREE.Mesh(new THREE.CircleGeometry(W * .16, 28), M({ map: sealT, transparent: true, metalness: .3, roughness: .45 })); seal.position.set(W * .68 - W * .55, Y0 + H * .37, .06); g.add(seal);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}

// ---------- Doobie Lane, Granite Mountain's hidden shortcut (from Michael's photos) ----------
// Painted rock signs, the Gerlach Weather Station (a rock hanging from a dead branch), a stacked-stone cairn,
// a brush-roofed rock shrine and a stick sculpture along the two-track.
function slab(w, h, lines, size = 34) { const t = canvasTex(256, Math.round(256 * h / w), g2 => { const H = Math.round(256 * h / w); g2.fillStyle = '#3e3a37'; g2.beginPath(); g2.moveTo(10, H); g2.lineTo(4, 30); g2.quadraticCurveTo(20, 4, 128, 6); g2.quadraticCurveTo(240, 4, 252, 40); g2.lineTo(246, H); g2.closePath(); g2.fill();
    for (let k = 0; k < 300; k++) { g2.fillStyle = `rgba(255,255,255,${Math.random() * .05})`; g2.fillRect(Math.random() * 256, Math.random() * H, 3, 3); }
    lines.forEach((l, i) => text(g2, l, 128, (H / (lines.length + 1)) * (i + 1) + 4, size, '#f4f1ea', '700', 'Comic Sans MS,Marker Felt,Georgia,serif', 'center', 236)); });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .22), [M({ color: '#3e3a37' }), M({ color: '#3e3a37' }), M({ color: '#3e3a37' }), M({ color: '#3e3a37' }), M({ map: t, transparent: true, alphaTest: .5, roughness: .9 }), M({ color: '#3e3a37' })]);
  m.position.y = h / 2 - .08; m.rotation.x = -.12; m.castShadow = true; return m; }
function rock(r, col = '#8a8079') { const g = new THREE.IcosahedronGeometry(r, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * .6); g.computeVertexNormals(); const m = new THREE.Mesh(g, M({ color: col, roughness: 1, flatShading: true })); m.castShadow = true; return m; }
function deadBranch(h) { const g = new THREE.Group(); const m = M({ color: '#a59a8a', roughness: 1 });
  const t = new THREE.Mesh(new THREE.CylinderGeometry(.08, .16, h, 7), m); t.position.y = h / 2; t.rotation.z = .08; g.add(t);
  for (const [y, a, l] of [[h * .55, 1, .9], [h * .8, -.9, 1.1], [h * .95, .6, .8]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.04, .07, l, 6), m); b.position.set(Math.sin(a) * l * .4, y + .3, 0); b.rotation.z = -a; g.add(b); } return g; }
export function buildDoobieLane(scene, ground, short) {
  const g = new THREE.Group(); scene.add(g); const n = short.SX.length - 1;
  const at = (u, side, off) => { const k = Math.max(1, Math.min(n - 1, Math.round(u * n))); const hd = Math.atan2(short.SX[k + 1] - short.SX[k - 1], -(short.SZ[k + 1] - short.SZ[k - 1]));
    const x = short.SX[k] + Math.cos(hd) * side * off, z = short.SZ[k] + Math.sin(hd) * side * off; return { x, z, y: ground(x, z), face: -hd + (side > 0 ? -Math.PI / 2 : Math.PI / 2) }; };
  const put = (o, p, extra = 0) => { o.position.set(p.x, p.y, p.z); o.rotation.y = p.face + extra; g.add(o); return o; };
  // the name rock at the turn-off
  put(slab(1.5, .7, ['Doobie Lane'], 44), at(.05, 1, 3.2), .5);
  // the weather station: a rock on a string from a dead branch, with its instructions
  const ws = new THREE.Group(); put(ws, at(.27, -1, 4.5));
  const br = deadBranch(3.4); ws.add(br);
  const hang = new THREE.Group(); hang.position.set(.55, 3.55, 0); ws.add(hang); const str = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .9, 4), M({ color: '#ddd' })); str.position.y = -.45; hang.add(str); const hr = rock(.18, '#7d736b'); hr.position.y = -.95; hang.add(hr);
  const sl = slab(1.4, .95, ['IF ROCK ABOVE IS', 'MOVING  WINDS BLOWING', "WET  IT'S RAINING", 'WHITE  SNOWING'], 24); sl.position.set(0, 0, .5); ws.add(sl);
  put(slab(1, .8, ['GERLACH', 'WEATHER', 'STATION'], 36), at(.22, -1, 3), -.3);
  // stacked-stone cairn with plates and a hat
  const cairn = new THREE.Group(); put(cairn, at(.5, 1, 5));
  for (let i = 0; i < 16; i++) { const s = rock(.55 - i * .018, i % 3 ? '#7a6150' : '#8a7262'); s.position.set((Math.random() - .5) * .1, .18 + i * .15, (Math.random() - .5) * .1); s.rotation.y = Math.random() * 6; cairn.add(s); }
  for (const [y, r] of [[1.2, .32], [1.75, .2]]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .03, 20), M({ color: '#d9d2c4', roughness: .6 })); pl.rotation.x = Math.PI / 2; pl.position.set(0, y, .5); cairn.add(pl); }
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(.22, .3, .14, 14), M({ color: '#e8dcc0', roughness: 1 })); hat.position.y = 2.65; cairn.add(hat); const brim = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .03, 18), hat.material); brim.position.y = 2.58; cairn.add(brim);
  // brush-roofed rock shrine with a garland
  const sh = new THREE.Group(); put(sh, at(.7, -1, 6.5));
  const postM = M({ color: '#8f8270', roughness: 1 }); for (const [x, z] of [[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, 2.4, 6), postM); p.position.set(x, 1.2, z); sh.add(p); }
  const thatch = new THREE.Mesh(new THREE.ConeGeometry(2.4, .9, 10), M({ color: '#b5a688', roughness: 1, flatShading: true })); thatch.position.y = 2.75; thatch.scale.z = .8; sh.add(thatch);
  for (let i = 0; i < 14; i++) { const s = rock(.35, '#6f6158'); s.position.set(.6 + (i % 5) * .32, .2 + Math.floor(i / 5) * .3, .9 + (Math.random() - .5) * .3); sh.add(s); }
  const gar = new THREE.Mesh(new THREE.TorusGeometry(.9, .045, 6, 18, Math.PI), M({ color: '#e8607a', roughness: .8 })); gar.position.set(-.2, 1.6, 1.05); sh.add(gar);
  // stick sculpture: pale poles leaned together
  const st = new THREE.Group(); put(st, at(.86, 1, 6)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; const s = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, 3.4, 5), M({ color: '#cdbfa6', roughness: 1 })); s.position.set(Math.cos(a) * .55, 1.55, Math.sin(a) * .55); s.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); st.add(s); }
  // small white rocks lining the lane here and there
  for (let k = 0; k < 40; k++) { const p = at(.08 + Math.random() * .86, Math.random() < .5 ? -1 : 1, 2.3 + Math.random() * .6); const r = rock(.12 + Math.random() * .1, '#e4ded2'); r.position.set(p.x, p.y + .03, p.z); g.add(r); }
  return { update(t, wind) { hang.rotation.z = Math.sin(t * 1.7) * (.05 + wind * .5); hang.rotation.x = Math.sin(t * 1.1 + 1) * wind * .2; } };
}

// ---------- the Y north of Gerlach ----------
// A weathered signpost in the middle of the fork, arms pointing to each side's trails.
export function buildForkSign() {
  const g = new THREE.Group(); const wood = M({ color: '#6b5640', roughness: 1 });
  const post = box(.24, 4.2, .24, wood); post.position.y = 2.1; g.add(post);
  const sides = [[-1, ['CEDARVILLE', 'ALTURAS', 'HOLE IN THE GROUND', 'SQUAW RESERVOIR', 'STOCKADE', 'FOX MOUNTAIN']], [1, ['VYA', 'FLY GEYSER', 'RED MOUNTAIN', 'GRANITE MOUNTAIN', 'BOULDER RESERVOIR']]];
  for (const [sd, names] of sides) {
    const H = .4 + names.length * .26; const t = canvasTex(512, Math.round(512 * H / 2.6), c => { const W = 512, HH = c.canvas.height;
      c.fillStyle = '#a88660'; c.beginPath(); if (sd < 0) { c.moveTo(0, HH / 2); c.lineTo(50, 0); c.lineTo(W, 0); c.lineTo(W, HH); c.lineTo(50, HH); } else { c.moveTo(W, HH / 2); c.lineTo(W - 50, 0); c.lineTo(0, 0); c.lineTo(0, HH); c.lineTo(W - 50, HH); } c.closePath(); c.fill();
      for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,240,210' : '40,25,10'},.08)`; c.fillRect(0, Math.random() * HH, W, 1.5); }
      names.forEach((n, i) => text(c, n, W / 2 + sd * -14, (HH / (names.length + 1)) * (i + 1), 40, '#fffaf0', '900', 'Georgia,serif', 'center', 410)); c.strokeStyle = 'rgba(40,25,10,.6)'; c.lineWidth = 6; c.stroke(); });
    const arm = plane(2.6, H, M({ map: t, transparent: true, alphaTest: .5, roughness: .9, side: THREE.DoubleSide })); arm.position.set(sd * 1.35, 2.6 - (sd > 0 ? .1 : 0), .14); arm.rotation.y = sd * -.15; g.add(arm);
    const back = box(2.6, H, .06, wood); back.position.set(sd * 1.35, 2.6 - (sd > 0 ? .1 : 0), .08); back.rotation.y = sd * -.15; back.scale.x = .9; g.add(back); }
  const top = signBoard(1.6, .45, 320, c => { c.fillStyle = '#5a4634'; c.fillRect(0, 0, 320, 90); text(c, 'THE Y', 160, 48, 52, '#f4ead4', '900', 'Georgia,serif'); }); top.position.set(0, 4, .13); g.add(top);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
// A closed ranch gate where the wrong arm of the Y ends, with a sign naming that side's trails
export function buildForkGate(spur, ground) {
  const g = new THREE.Group(); const n = spur.SX.length - 1; const x = spur.SX[n - 2], z = spur.SZ[n - 2]; const hd = Math.atan2(spur.SX[n] - spur.SX[n - 4], -(spur.SZ[n] - spur.SZ[n - 4]));
  g.position.set(x, ground(x, z), z); g.rotation.y = -hd; const wood = M({ color: '#7a6448', roughness: 1 }), steel = M({ color: '#8b9095', metalness: .6, roughness: .4 });
  for (const sx of [-4.4, 4.4]) { const p = box(.3, 2, .3, wood); p.position.set(sx, 1, 0); g.add(p); }
  for (const y of [.45, .8, 1.15, 1.5]) { const r = box(8.4, .07, .07, steel); r.position.set(0, y, 0); g.add(r); }
  for (const s of [-1, 1]) { const d = box(.07, 1.4, .07, steel); d.position.set(s * 2, .95, 0); d.rotation.z = s * .6; g.add(d); }
  const names = spur.side < 0 ? 'CEDARVILLE · ALTURAS · SQUAW · STOCKADE · FOX · HOLE IN THE GROUND' : 'VYA · RED MTN · GRANITE MTN · BOULDER RES.';
  const sg = signBoard(4.4, 1.25, 640, c => { c.fillStyle = '#f1e9d6'; c.fillRect(0, 0, 640, 180); c.strokeStyle = '#7a2a20'; c.lineWidth = 8; c.strokeRect(4, 4, 632, 172);
    text(c, 'WRONG FORK', 320, 52, 60, '#7a2a20', '900', 'Georgia,serif'); text(c, names, 320, 120, 28, '#2b2018', '700', 'Arial', 'center', 600); text(c, 'TURN BACK', 320, 158, 26, '#7a2a20', '800', 'Arial'); });
  sg.position.set(0, 1.55, .14); g.add(sg);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}

// ---------- finish scenes from Michael's photos ----------
// place(sBack, side, setback) gives a spot beside the trail, sBack meters before the finish, facing the road.
const rnd0 = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
// big shaggy junipers with twisted, peeling trunks
// A Meshy tree in place of the hand-built one (the hand-built one is still made first, so every random draw stays the same)
function withModel(g, name, h) { g.userData.soft = 1; const m = MD.lod(name, h, 70); if (!m) return g; for (const c of [...g.children]) g.remove(c); m.rotation.y = (g.children.length + h * 7.3) % 6.283; g.add(m); return g; }
function juniper(h, rnd = rnd0) { return withModel(juniperOld(h, rnd), 'juniper', h * 1.05); }
function juniperOld(h, rnd = rnd0) { const g = new THREE.Group(); const bark = M({ color: '#7a6a5a', roughness: 1, flatShading: true });
  const n = 2 + Math.floor(rnd() * 2); for (let k = 0; k < n; k++) { const a = rnd() * 6.283, tilt = .15 + rnd() * .25; const t = new THREE.Mesh(new THREE.CylinderGeometry(.18 * h / 6, .34 * h / 6, h * .55, 7), bark);
    t.position.set(Math.cos(a) * .3, h * .25, Math.sin(a) * .3); t.rotation.set(Math.sin(a) * tilt, rnd(), Math.cos(a) * tilt); t.castShadow = true; g.add(t); }
  const fol = M({ color: '#3d5a34', roughness: 1, flatShading: true }); const geo = new THREE.IcosahedronGeometry(1, 1);
  for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(geo, fol); c.position.set((rnd() - .5) * h * .45, h * (.5 + rnd() * .38), (rnd() - .5) * h * .45); c.scale.setScalar(h * (.14 + rnd() * .1)); c.castShadow = true; g.add(c); }
  return g; }
function fireRing(lava = true) { const g = new THREE.Group(); const st = M({ color: lava ? '#3a3330' : '#6e655c', roughness: 1, flatShading: true });
  for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(.22 + (k % 3) * .05, 0), st); r.position.set(Math.cos(a) * .85, .12, Math.sin(a) * .85); r.scale.y = .7; r.castShadow = true; g.add(r); }
  const logM = M({ color: '#4a3526', roughness: 1 }); for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, .9, 6), logM); l.rotation.set(Math.PI / 2 - .55, k * 1.6, 0); l.position.y = .2; g.add(l); }
  const fm = new THREE.MeshBasicMaterial({ color: '#ff9a3a', transparent: true, opacity: .9 }); const flame = new THREE.Mesh(new THREE.ConeGeometry(.3, 1, 8), fm); flame.position.y = .55; g.add(flame);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(.15, .6, 8), new THREE.MeshBasicMaterial({ color: '#fff0a8' })); inner.position.y = .42; g.add(inner);
  const light = new THREE.PointLight(0xff8a3a, 0, 20, 1.6); light.position.y = 1; g.add(light);
  return { group: g, set(on, t) { flame.visible = inner.visible = on; light.intensity = on ? 8 + Math.sin(t * 13) * 2 : 0; if (on) { flame.scale.set(1 + Math.sin(t * 17) * .08, 1 + Math.sin(t * 11) * .18, 1); } } }; }

// Hole in the Ground: a creekside camp under old junipers, a lava-rock fire ring, a fallen trunk across the creek
export function buildHoleCamp(scene, ground, place) {
  const t = new THREE.Group(); t.userData.town = 1; scene.add(t); const at = (sb, sd, off) => { const p = place(sb, sd, off); return [p.x, ground(p.x, p.z), p.z, p.face]; };
  for (const [sb, sd, off, h] of [[30, 1, 6, 9], [42, 1, 11, 11], [20, 1, 15, 8], [55, -1, 7, 10], [36, -1, 13, 12], [12, -1, 9, 9], [65, 1, 8, 10], [8, 1, 9, 8]]) { const [x, y, z] = at(sb, sd, off); const j = juniper(h); j.position.set(x, y - .2, z); j.rotation.y = sb; t.add(j); }
  const [fx, fy, fz] = at(26, 1, 4.5); const fire = fireRing(true); fire.group.position.set(fx, fy, fz); t.add(fire.group);
  // the fallen trunk across the creek channel, and green grass along it
  const [lx, ly, lz, lf] = at(6, -1, 8); const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.35, .45, 9, 9), M({ color: '#8a7a6a', roughness: 1, flatShading: true })); trunk.position.set(lx, ly + .5, lz); trunk.rotation.set(0, lf + .6, Math.PI / 2 - .08); trunk.castShadow = true; t.add(trunk);
  /* Batch 25: the creek grass was bright green cones; it's now the same rush clumps as the other creeks, with the same draws so nothing else moves */
  const rush = foliage('rush'); const grass = new THREE.InstancedMesh(rush.geo, rush.mat, 600); grass.customDepthMaterial = rush.mat.userData.depth; grass.castShadow = true; const o = new THREE.Object3D(), c = new THREE.Color(); let gi = 0;
  for (let k = 0; k < 600; k++) { const sb = rnd0() * 80, sd = rnd0() < .5 ? -1 : 1; const p = place(sb, sd, 4.2 + rnd0() * 14); o.position.set(p.x, ground(p.x, p.z) - .05, p.z); o.scale.set(.55 + rnd0() * .5, .55 + rnd0() * .7, .55 + rnd0() * .5); o.rotation.y = rnd0() * 6; o.updateMatrix(); grass.setMatrixAt(gi, o.matrix); c.set(rnd0() < .6 ? '#dfe6cc' : '#eeeedc'); grass.setColorAt(gi++, c); }
  grass.count = gi; t.add(grass);
  return { update(time, lit) { fire.set(lit, time); } };
}

// Vya: an old homestead. Weathered gray plank barns with rusty roofs, wood corrals, a split-rail fence,
// a paint horse in a blanket, and a log ranch house with a green metal roof.
function barn(w, h, d) { const g = new THREE.Group(); const pt = plankTex('#8a8379'); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(w / 4, h / 4);
  const b = box(w, h, d, M({ map: pt, roughness: 1 })); b.position.y = h / 2; g.add(b);
  const rust = canvasTex(128, 128, c => { c.fillStyle = '#8a4a2a'; c.fillRect(0, 0, 128, 128); for (let x = 0; x < 128; x += 8) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, 0, 2, 128); } for (let k = 0; k < 200; k++) { c.fillStyle = `rgba(${Math.random() < .5 ? '200,120,60' : '60,40,30'},.3)`; c.fillRect(Math.random() * 128, Math.random() * 128, 4, 4); } });
  const rm = M({ map: rust, roughness: .8, metalness: .3 }); const pitch = .45, half = w / 2 + .4, rl = half / Math.cos(pitch);
  for (const s of [-1, 1]) { const r = box(rl, .08, d + .8, rm); r.position.set(s * half / 2, h + Math.tan(pitch) * half / 2, 0); r.rotation.z = -s * pitch; r.castShadow = true; g.add(r); }
  const gs = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, Math.tan(pitch) * w / 2)]); const gm = new THREE.Mesh(new THREE.ShapeGeometry(gs), M({ map: pt, roughness: 1, side: THREE.DoubleSide }));
  gm.position.set(0, h, d / 2 + .01); g.add(gm); const gm2 = gm.clone(); gm2.position.z = -d / 2 - .01; g.add(gm2);
  const door = box(2, 2.4, .08, M({ color: '#4a4440' })); door.position.set(0, 1.2, d / 2 + .02); g.add(door); return g; }
function railFence(len, posts = true) { const g = new THREE.Group(); const m = M({ color: '#8c7558', roughness: 1 }); const n = Math.max(1, Math.round(len / 3));
  for (let k = 0; k <= n; k++) { const p = box(.2, 1.5, .2, m); p.position.set(-len / 2 + k * len / n, .75, 0); g.add(p); }
  for (const y of [.55, 1.05, 1.4]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, len, 6), m); r.rotation.z = Math.PI / 2; r.position.y = y; r.castShadow = true; g.add(r); } return g; }
function logHouse() { const g = new THREE.Group(); const lt = canvasTex(128, 128, c => { for (let y = 0; y < 128; y += 16) { const gr = c.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, '#b07a44'); gr.addColorStop(.5, '#c58e52'); gr.addColorStop(1, '#7a4f2a'); c.fillStyle = gr; c.fillRect(0, y, 128, 16); } });
  lt.wrapS = lt.wrapT = THREE.RepeatWrapping; lt.repeat.set(3, 1.4); const lm = M({ map: lt, roughness: .9 }); const b = box(14, 4, 9, lm); b.position.y = 2; g.add(b);
  const gr = M({ color: '#2f6b3f', roughness: .5, metalness: .4 }); for (const s of [-1, 1]) { const r = box(5.6, .1, 15.4, gr); r.position.set(s * 2.4, 5.1, 0); r.rotation.z = -s * .5; r.rotation.y = Math.PI / 2; r.castShadow = true; g.add(r); }
  const gs = new THREE.Shape([new THREE.Vector2(-4.5, 0), new THREE.Vector2(4.5, 0), new THREE.Vector2(0, 2.4)]); for (const s of [-1, 1]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gs), lm); gm.position.set(s * 7.01, 4, 0); gm.rotation.y = s * Math.PI / 2; g.add(gm); }
  const porch = box(14, .2, 2.6, M({ color: '#7a5634' })); porch.position.set(0, .3, 5.8); g.add(porch); const pr = box(14.4, .1, 3, gr); pr.position.set(0, 3.3, 5.9); pr.rotation.x = .15; g.add(pr);
  for (const x of [-6.5, -2, 2, 6.5]) { const p = box(.25, 3, .25, lm); p.position.set(x, 1.8, 7); g.add(p); }
  const front = new THREE.Group(); front.position.z = 4.5; g.add(front); const wins = [winBox(front, 1.4, 1.2, -4, 2.2), winBox(front, 1.4, 1.2, 4, 2.2), winBox(front, 1, 2, 0, 1.3, '#5a3a20')];
  return { group: g, wins }; }
export function buildVyaRanch(scene, ground, place, makeHorse) {
  const t = new THREE.Group(); t.userData.town = 1; scene.add(t); const winMats = [];
  const put = (o, sb, sd, off, rot = 0) => { const p = place(sb, sd, off); o.position.set(p.x, ground(p.x, p.z) - .1, p.z); o.rotation.y = p.face + rot; t.add(o); return p; };
  put(barn(10, 4.4, 8), 70, 1, 14); put(barn(7, 3.6, 7), 52, 1, 24, .3);
  const house = logHouse(); put(house.group, 30, -1, 26); winMats.push(...house.wins);
  // corral beside the barns, split-rail along the road
  for (const [sb, off, rot, len] of [[60, 8, 0, 18], [60, 26, 0, 18], [69, 17, Math.PI / 2, 18], [51, 17, Math.PI / 2, 18]]) put(railFence(len), sb, 1, off, rot);
  put(railFence(30), 20, -1, 6); put(railFence(30), 48, -1, 6);
  // the paint horse in a blue blanket, at the fence
  if (makeHorse) { const p = place(40, -1, 9); const h = makeHorse(p.x, p.z, ground(p.x, p.z), p.face); }
  // big sage-and-juniper hill behind the house
  // Batch 19: a tan sage-and-juniper slope with gullies and a soft foot (Michael's Vya photos) in place of a smooth yellow dome
  const vg = new THREE.SphereGeometry(1, 44, 16, 0, Math.PI * 2, 0, Math.PI / 2); { const vc = []; for (let i = 0; i < vg.attributes.position.count; i++) vc.push(1, 1, 1); vg.setAttribute('color', new THREE.Float32BufferAttribute(vc, 3)); } shapeHill(vg, 11, '#cdbd96');
  const hill = new THREE.Mesh(vg, M({ color: '#968866', vertexColors: true, map: sageSlopeTex(70, 8), roughness: 1 })); hill.receiveShadow = true; snowHill(hill); put(hill, -10, -1, 180); hill.scale.set(170, 55, 120); hill.position.y -= 6; hill.parent.add(hillClumps(hill, 300, rnd0, ['#7a7a5c', '#8a866a', '#646a4c'], 1.2, 2.6));
  for (let k = 0; k < 40; k++) { const j = juniper(5 + rnd0() * 3); put(j, -60 + rnd0() * 140, -1, 90 + rnd0() * 120); }
  return { winMats };
}

// Alturas: the Brass Rail Basque restaurant and the Hotel Niles near the finish
function brassRail() { const g = new THREE.Group(); const bt = brickTex('#b9a07e'); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(5, 1.5);
  const b = box(16, 3.6, 14, M({ map: bt, roughness: .9 })); b.position.set(0, 1.8, -7); g.add(b);
  const shT = canvasTex(256, 128, c => { c.fillStyle = '#4a3c30'; c.fillRect(0, 0, 256, 128); for (let y = 0; y < 128; y += 10) for (let x = (y / 10) % 2 * 8; x < 256; x += 16) { c.fillStyle = `rgb(${70 + Math.random() * 30},${56 + Math.random() * 20},${44 + Math.random() * 15})`; c.fillRect(x, y, 15, 9); } });
  shT.wrapS = shT.wrapT = THREE.RepeatWrapping; shT.repeat.set(4, 1); const sm = M({ map: shT, roughness: 1 });
  const mans = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 9.6, 2.2, 4, 1, false, Math.PI / 4), sm); mans.scale.set(1.15, 1, .98); mans.position.set(0, 4.7, -7); mans.castShadow = true; g.add(mans);
  const chim = box(1, 3, 1, M({ map: brickTex('#8a4a36') })); chim.position.set(5, 5.5, -9); g.add(chim);
  const sign = signBoard(8, 1.2, 800, c => { c.fillStyle = '#f2d23a'; c.fillRect(0, 0, 800, 120); c.strokeStyle = '#2a2a2a'; c.lineWidth = 6; c.strokeRect(3, 3, 794, 114); text(c, 'BASQUE RESTAURANT', 400, 64, 82, '#c42a1e', '900', 'Georgia,serif'); });
  sign.position.set(0, 4.6, 2.12); sign.rotation.x = -.35; g.add(sign);
  const top = signBoard(1.6, 1, 200, c => { c.fillStyle = '#f2ece0'; c.fillRect(0, 0, 200, 125); text(c, 'Brass', 100, 40, 40, '#7a2a20', 'italic 800', 'Georgia,serif'); text(c, 'Rail', 100, 88, 40, '#7a2a20', 'italic 800', 'Georgia,serif'); });
  top.position.set(-2, 6.6, -3); g.add(top);
  const port = box(9, .25, 7, M({ color: '#5a4636' })); port.position.set(-12, 3.2, -2); g.add(port); for (const [x, z] of [[-16, 1], [-8, 1], [-16, -5], [-8, -5]]) { const p = box(.22, 3.2, .22, M({ color: '#6a5444' })); p.position.set(x, 1.6, z); g.add(p); }
  const wins = [winBox(g, 2, 1.2, -4, 1.9, '#3a2c22'), winBox(g, 2, 1.2, 4, 1.9, '#3a2c22')];
  return { group: g, wins }; }
function hotelNiles() { const g = new THREE.Group(); const W = 22, H = 11, D = 16; const wm = M({ color: '#efe6cf', roughness: .8 });
  const b = box(W, H, D, wm); b.position.set(0, H / 2, -D / 2); g.add(b); const base = box(W + .1, 1, D + .1, M({ map: brickTex('#8a4a36') })); base.position.set(0, .5, -D / 2); g.add(base);
  const cor = box(W + .6, .5, .6, wm); cor.position.set(0, H, .1); g.add(cor);
  const wins = []; for (const y of [5, 8.2]) for (let k = 0; k < 7; k++) wins.push(winBox(g, 1.1, 1.8, -W / 2 + 1.8 + k * (W - 3.6) / 6, y, '#d8cfb8'));
  for (let k = 0; k < 5; k++) wins.push(winBox(g, 2.2, 2.2, -W / 2 + 2.5 + k * (W - 5) / 4, 1.9, '#d8cfb8'));
  // two-level white porch with railings and flags
  const pm = M({ color: '#f6f2ea', roughness: .7 }); const deck = box(W, .22, 3.2, pm); deck.position.set(0, 3.4, 1.6); g.add(deck); const roof = box(W, .2, 3.2, pm); roof.position.set(0, 6.6, 1.6); g.add(roof);
  for (let k = 0; k <= 8; k++) { const x = -W / 2 + k * W / 8; const p = new THREE.Mesh(new THREE.CylinderGeometry(.12, .14, 6.6, 8), pm); p.position.set(x, 3.3, 3); g.add(p);
    if (k % 2) { const f = signBoard(.7, .45, 140, c => { for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#fff' : '#b8312f'; c.fillRect(0, i * 13, 140, 13); } c.fillStyle = '#3c3b6e'; c.fillRect(0, 0, 56, 52); }); f.position.set(x + .4, 2.7, 3.1); g.add(f); } }
  for (const y of [3.5, 6.7]) { const r = box(W, .08, .08, pm); r.position.set(0, y + .9, 3); g.add(r); for (let x = -W / 2; x <= W / 2; x += .3) { const s = box(.05, .85, .05, pm); s.position.set(x, y + .45, 3); g.add(s); } }
  const sign = signBoard(6, 2.2, 600, c => { c.clearRect(0, 0, 600, 220); text(c, 'HOTEL', 300, 60, 90, '#d8251c', '900', 'Arial Black,Arial'); text(c, 'NILES', 300, 160, 110, '#d8251c', '900', 'Arial Black,Arial'); });
  sign.material.transparent = true; sign.material.alphaTest = .3; sign.material.emissive = new THREE.Color('#d8251c'); sign.material.emissiveIntensity = .3; sign.position.set(0, H + 1.4, -2); g.add(sign);
  /* Batch 25: the back and sides were bare boxes, and the road shows them on the way in: two floors of windows on every side,
     a back door and a ground-floor window row */
  const face = (px, pz, ry, len, n) => { const sg = new THREE.Group(); sg.position.set(px, 0, pz); sg.rotation.y = ry; g.add(sg);
    for (const y of [5, 8.2]) for (let k = 0; k < n; k++) wins.push(winBox(sg, 1.1, 1.8, -len / 2 + 1.8 + k * (len - 3.6) / (n - 1), y, '#d8cfb8')); return sg; };
  const back = face(0, -D - .01, Math.PI, W, 7); face(W / 2 + .01, -D / 2, Math.PI / 2, D, 5); face(-W / 2 - .01, -D / 2, -Math.PI / 2, D, 5);
  for (let k = 0; k < 4; k++) wins.push(winBox(back, 1.6, 1.6, -W / 2 + 3 + k * 3.6, 1.9, '#d8cfb8'));
  { const dr = box(1.4, 2.4, .1, M({ color: '#6a4a34', roughness: .8 })); dr.position.set(6.5, 1.2, .06); back.add(dr); const st = box(2.2, .3, 1.2, M({ map: brickTex('#8a4a36') })); st.position.set(6.5, .15, .6); back.add(st); }
  return { group: g, wins }; }
export function buildAlturas(scene, ground, place) {
  const t = new THREE.Group(); t.userData.town = 1; scene.add(t); const winMats = [];
  const put = (o, sb, sd, off) => { const p = place(sb, sd, off); o.group.position.set(p.x, ground(p.x, p.z) - .1, p.z); o.group.rotation.y = p.face; t.add(o.group); winMats.push(...(o.wins || [o.winM])); };
  put(hotelNiles(), 70, -1, 5); put(brassRail(), 45, 1, 12);
  put(brickBlock({ w: 14, h: 6, d: 12, brick: '#8a4a36', sign: 'MODOC MERCANTILE' }), 95, -1, 5); put(storefront(9, 5, '#d8d2c4', 'ALTURAS HARDWARE'), 100, 1, 6); put(storefront(8, 4.6, '#e2cfa8', 'CAFE'), 115, 1, 6);
  return { winMats };
}

// Empire: the Empire Store, the "Welcome To Nowhere" station and the old gypsum plant looming behind (Michael's photos, Dec 20)
function stuccoTex(base) { const t = canvasTex(256, 256, c => { c.fillStyle = base; c.fillRect(0, 0, 256, 256); for (let k = 0; k < 2600; k++) { const v = Math.random() * 26 - 13; c.fillStyle = `rgba(${v > 0 ? '255,250,240' : '60,50,40'},${Math.abs(v) / 120})`; c.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function buffBrickTex() { const t = canvasTex(256, 256, c => { c.fillStyle = '#5e5448'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 * -24; x < 256; x += 48) { const v = Math.random() * 18 - 9; c.fillStyle = `rgb(${214 + v},${196 + v},${158 + v})`; c.fillRect(x + 1.5, y + 1.5, 45, 13); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function glassBlockTex() { return canvasTex(128, 64, c => { c.fillStyle = '#8b8e86'; c.fillRect(0, 0, 128, 64); for (let y = 0; y < 64; y += 16) for (let x = 0; x < 128; x += 16) { const g = c.createRadialGradient(x + 8, y + 8, 1, x + 8, y + 8, 9); g.addColorStop(0, '#5c6662'); g.addColorStop(1, '#a3a69c'); c.fillStyle = g; c.fillRect(x + 1, y + 1, 14, 14); } }); }
function corrTex(base, dirt = true) { const t = canvasTex(256, 256, c => { c.fillStyle = base; c.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 8) { c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x, 0, 3, 256); c.fillStyle = 'rgba(255,255,240,.12)'; c.fillRect(x + 4, 0, 2, 256); }
  if (dirt) for (let k = 0; k < 30; k++) { const x = Math.random() * 256, g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(120,100,70,0)'); g.addColorStop(1, 'rgba(120,100,70,.25)'); c.fillStyle = g; c.fillRect(x, 0, 4 + Math.random() * 14, 256); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function gable(w, h, d, mat) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
function shed(w, h, d, wallMat, roofMat, pitch = .35) { const g = new THREE.Group(); const b = box(w, h, d, wallMat); b.position.y = h / 2; g.add(b);
  const r = gable(w + .4, w * pitch, d + .4, wallMat); r.position.y = h; g.add(r);
  for (const sd of [-1, 1]) { const len = Math.hypot(w / 2, w * pitch) + .3; const p = box(len, .18, d + .6, roofMat); p.position.set(sd * w / 4, h + w * pitch / 2 + .08, 0); p.rotation.z = -sd * Math.atan2(w * pitch, w / 2); g.add(p); } return g; }

function empireStore(walk = 0) { const g = new THREE.Group(); const W = 30, D = 12; const walkMats = [];
  const st = stuccoTex('#e6d2aa'); st.repeat.set(6, 2); const sm = M({ map: st, roughness: .95, emissive: '#6a5638', emissiveIntensity: .55 }); const trim = M({ color: '#6e655b', roughness: .8 });
  const body = box(W, 4.9, D, sm); body.position.set(0, 2.45, -D / 2); g.add(body);
  const bt = buffBrickTex(); bt.repeat.set(9, 1.4); const brick = box(W - .2, 3.5, .3, M({ map: bt, roughness: .95, emissive: '#6a5638', emissiveIntensity: .45 })); brick.position.set(0, 1.75, .1); g.add(brick);
  // stepped false front, trimmed in dark gray like the photo
  for (const [x0, x1, top] of [[-15, -12.5, 6.1], [-12.5, -8.2, 6.7], [-8.2, -3.6, 7.5], [-3.6, 3.6, 8.3], [3.6, 8.2, 7.5], [8.2, 12.5, 6.7], [12.5, 15, 6.1]]) {
    const w = x1 - x0, h = top - 4.9; const p = box(w, h, .5, sm); p.position.set((x0 + x1) / 2, 4.9 + h / 2, -.1); g.add(p);
    const cap = box(w + .06, .2, .62, trim); cap.position.set((x0 + x1) / 2, top + .1, -.1); g.add(cap);
    for (const xe of [x0, x1]) if (Math.abs(xe) > 3) { const e = box(.2, h + .2, .62, trim); e.position.set(xe, 4.9 + h / 2, -.1); g.add(e); } }
  const band = box(W + .1, .16, .62, trim); band.position.set(0, 4.9, -.1); g.add(band);
  for (const x of [-15, 15]) { const post = box(.6, 1.2, .6, sm); post.position.set(x, 6.7, -.1); g.add(post); }
  // windows up top: small panes on the left, glass block on the right, two little ones at the ends
  const wins = [winBox(g, 2.6, 1.4, -7.5, 6.1, '#6e655b'), winBox(g, .9, .9, -13.2, 5.9, '#6e655b'), winBox(g, .9, .9, 13.2, 5.9, '#6e655b')]; wins.forEach(m => m.color?.set('#3e4648'));
  const gbm = M({ map: glassBlockTex(), roughness: .4, emissive: '#ffcf8a', emissiveIntensity: 0 }); wins.push(gbm);
  { const f = box(2.9, 1.6, .1, trim); f.position.set(7.5, 6.1, .2); g.add(f); const p = plane(2.6, 1.35, gbm); p.position.set(7.5, 6.1, .27); g.add(p); }
  for (const x of [-12, -6.3, 6.3, 12]) { const p = plane(3.2, 1.2, gbm); p.position.set(x, 2.5, .27); g.add(p); }
  // recessed entry with glass double doors and the old screen grilles beside them
  const rec = box(7.2, 3.3, .2, M({ color: '#5e5a56', roughness: .9 })); rec.position.set(0, 1.65, .28); g.add(rec);
  const dm = M({ color: '#2a3134', roughness: .15, metalness: .3, emissive: '#ffd59a', emissiveIntensity: 0 }); wins.push(dm);
  for (const x of [-.62, .62]) { const fr = box(1.2, 2.6, .08, M({ color: '#d9d4c8' })); fr.position.set(x, 1.3 + walk, .4); g.add(fr); const gl = plane(1, 2.35, dm); gl.position.set(x, 1.35 + walk, .45); g.add(gl); }
  const openT = canvasTex(64, 24, c => { c.fillStyle = '#111'; c.fillRect(0, 0, 64, 24); text(c, 'OPEN', 32, 13, 18, '#ff3a2a', '900', 'Arial'); }); const open = plane(.5, .19, M({ map: openT, emissive: '#ff3a2a', emissiveIntensity: .6, emissiveMap: openT })); open.position.set(-.62, 2.2 + walk, .47); g.add(open);
  // porch roof on dark posts
  const porch = box(W + .6, .22, 3.2, M({ color: '#968d80', roughness: .9 })); porch.position.set(0, 3.6, 1.6); porch.rotation.x = .04; g.add(porch);
  for (const x of [-14.6, -9.4, -2.8, 2.8, 9.4, 14.6]) { const p = box(.2, 3.6, .2, M({ color: '#4a2e26', roughness: .8 })); p.position.set(x, 1.8, 3.05); g.add(p); }
  // the sign: EMPIRE STORE on cream with the red banner (family version: gas, deli, water, ice)
  const sign = signBoard(5.6, 2.3, 700, c => { c.fillStyle = '#efe7d6'; c.fillRect(0, 0, 700, 288); c.strokeStyle = '#7a7068'; c.lineWidth = 14; c.strokeRect(7, 7, 686, 274);
    for (const [s, y] of [['EMPIRE', 80], ['STORE', 160]]) { c.font = '900 76px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#2b2422'; c.strokeText(s, 350, y); c.fillStyle = '#e8342a'; c.fillText(s, 350, y); }
    c.fillStyle = '#d42a24'; c.fillRect(22, 214, 656, 52); text(c, 'GAS  DELI  WATER  ICE', 350, 241, 40, '#fff', '800', 'Arial', 'center', 620); });
  sign.position.set(0, 6.55, .2); g.add(sign); sign.material.emissive = new THREE.Color('#ffffff'); sign.material.emissiveMap = sign.material.map; sign.material.emissiveIntensity = 0;
  // the sidewalk (Michael, Batch 21): plain weathered concrete the full length of the front, from the brick wall out past the porch posts,
  // level with the doors. 4 in thick with a joint every 5 ft; its sides run down into the dirt so it never floats where the ground dips.
  if (walk) { const ct = canvasTex(1024, 128, (c, w, h) => { const R = (() => { let k = 77; return () => (k = k * 16807 % 2147483647) / 2147483647; })(); c.fillStyle = '#cdc6b9'; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 2600; k++) { c.fillStyle = `rgba(${R() < .5 ? '120,112,100' : '214,208,196'},${.08 + R() * .16})`; c.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
      for (let k = 0; k < 18; k++) { const x = R() * w, y = R() * h, r = 10 + R() * 40; const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(110,92,70,.18)'); gr.addColorStop(1, 'rgba(110,92,70,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2); }
      const n = Math.round(30.6 / 1.524); c.strokeStyle = 'rgba(70,64,56,.55)'; c.lineWidth = 2.2; for (let k = 1; k < n; k++) { const x = k / n * w; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      c.strokeStyle = 'rgba(80,74,64,.35)'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, h - 3);
      c.strokeStyle = 'rgba(60,55,48,.35)'; c.lineWidth = 1; for (let k = 0; k < 6; k++) { let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (R() - .5) * 30; y += (R() - .5) * 14; c.lineTo(x, y); } c.stroke(); } });
    const cm = M({ map: ct, roughness: .95, emissive: '#6a6052', emissiveIntensity: .6 }), side = M({ map: ct, roughness: .95, emissive: '#6a6052', emissiveIntensity: .6 }); walkMats.push(cm, side); /* the edge is the same concrete as the top */ const deep = walk + 1.6;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(30.6, deep, 3.05), [side, side, cm, side, side, side]); slab.position.set(0, walk - deep / 2, .25 + 3.05 / 2); slab.receiveShadow = true; slab.userData.soft = 1; slab.name = 'empireWalk'; g.add(slab); }
  // whiskey barrels by the door, picnic tables at each end
  const bm = M({ color: '#7a4a2a', roughness: .8 }), hoop = M({ color: '#2c2a28', roughness: .6, metalness: .4 });
  for (const x of [-2.6, 2.6]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .9, 14), bm); b.position.set(x, .45 + walk, 1); b.castShadow = true; g.add(b); for (const y of [.15, .75]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.37, .025, 4, 16), hoop); h.rotation.x = Math.PI / 2; h.position.set(x, y + walk, 1); g.add(h); } }
  const tm = M({ color: '#6e6259', roughness: .9 });
  for (const x of [-11.5, 11.5]) { const top = box(2.6, .1, .9, tm); top.position.set(x, .8 + walk, 1.8); g.add(top); for (const z of [1.05, 2.55]) { const bn = box(2.6, .08, .3, tm); bn.position.set(x, .45 + walk, z); g.add(bn); } for (const dx of [-1, 1]) { const l = box(.1, .8, 1.6, tm); l.position.set(x + dx, .4 + walk, 1.8); g.add(l); } }
  return { group: g, wins, signM: sign.material, facade: [sm, brick.material, ...walkMats] }; }

function nowhereStation() { const g = new THREE.Group(); const green = M({ color: '#1f6a3c', roughness: .7 });
  const bt = canvasTex(256, 256, c => { c.fillStyle = '#bfbcb4'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 * -32; x < 256; x += 64) { c.fillStyle = `rgb(${240 + Math.random() * 10},${240 + Math.random() * 10},${236 + Math.random() * 10})`; c.fillRect(x + 2, y + 2, 60, 28); } }); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(3, 1.4);
  const wm = M({ map: bt, roughness: .9 }); const b = box(11, 4.4, 9, wm); b.position.set(0, 2.2, -4.5); g.add(b);
  const roof = box(11.6, .3, 9.6, M({ color: '#5d564e', roughness: 1 })); roof.position.set(0, 4.5, -4.5); g.add(roof);
  const base = box(11.1, .45, 9.1, green); base.position.set(0, .22, -4.5); g.add(base); const cap = box(11.2, .25, .3, green); cap.position.set(0, 4.3, .05); g.add(cap);
  const rd = canvasTex(128, 128, c => { c.fillStyle = '#e9e8e2'; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(0,0,0,.14)'; for (let y = 4; y < 128; y += 9) c.fillRect(0, y, 128, 2); });
  for (const x of [.5, 3.9]) { const fr = box(3.1, 3.6, .14, green); fr.position.set(x, 1.8, .03); g.add(fr); const d = plane(2.7, 3.3, M({ map: rd, roughness: .7 })); d.position.set(x, 1.65, .12); g.add(d); }
  const door = box(.95, 2.2, .1, green); door.position.set(-2.1, 1.1, .05); g.add(door);
  const wins = [winBox(g, 1.3, 1.6, -4, 2.1, '#1f6a3c')];
  // the old pump on its island
  const isl = box(3.2, .3, 1.3, M({ color: '#aaa69d', roughness: 1 })); isl.position.set(1, .15, 5.5); g.add(isl);
  const pump = box(.7, 1.7, .5, M({ color: '#8e8c86', roughness: .6, metalness: .3 })); pump.position.set(1, 1.15, 5.5); g.add(pump);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .1, 18), M({ color: '#e8e6e0' })); dial.rotation.x = Math.PI / 2; dial.position.set(1, 2.25, 5.5); g.add(dial);
  return { group: g, wins }; }

function nowhereSign() { const g = new THREE.Group(); g.name = 'nowhereSign'; const wm = M({ color: '#f4f3ef', roughness: .5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.14, .17, 8.4, 10), wm); pole.position.y = 4.2; pole.castShadow = true; g.add(pole);
  const draw = c => { c.fillStyle = '#f7f6f1'; c.beginPath(); c.roundRect(4, 4, 632, 274, 26); c.fill(); c.lineWidth = 12; c.strokeStyle = '#4a4a48'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#1f6a3c'; c.beginPath(); c.roundRect(22, 22, 596, 238, 18); c.stroke();
    text(c, 'Welcome To', 320, 98, 86, '#1f6a3c', 'italic 800', 'Georgia,serif'); text(c, 'Nowhere', 320, 196, 92, '#1f6a3c', 'italic 800', 'Georgia,serif'); };
  const sign = signBoard(4.2, 1.85, 640, draw); sign.position.set(0, 8.8, .12); g.add(sign);
  const back = new THREE.Mesh(sign.geometry, sign.material); back.rotation.y = Math.PI; back.position.set(0, 8.8, -.12); g.add(back);
  const edge = box(4.3, 1.95, .2, M({ color: '#4a4a48', roughness: .6 })); edge.position.set(0, 8.8, 0); g.add(edge);
  sign.material.emissive = new THREE.Color('#ffffff'); sign.material.emissiveMap = sign.material.map; sign.material.emissiveIntensity = 0;
  // the small gas sign stands on its own two legs beside the tall pole, not across it (Michael, Dec 21)
  const GX = 2.6; for (const lx of [GX - .95, GX + .95]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, 3.95, 8), wm); leg.position.set(lx, 1.97, 0); leg.castShadow = true; g.add(leg); }
  const gas = signBoard(2.3, 1.15, 360, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 360, 180); c.fillStyle = '#1f6a3c'; c.fillRect(0, 0, 360, 84); text(c, 'UNLEADED', 180, 44, 52, '#fff', '900', 'Arial'); text(c, 'GASOLINE', 180, 124, 44, '#1f6a3c', '900', 'Arial'); c.strokeStyle = '#333'; c.lineWidth = 6; c.strokeRect(3, 3, 354, 174); });
  gas.position.set(GX, 3.4, .1); g.add(gas); const gb = new THREE.Mesh(gas.geometry, gas.material); gb.rotation.y = Math.PI; gb.position.set(GX, 3.4, -.1); g.add(gb);
  return { group: g, signM: sign.material }; }

function gypsumPlant() { const g = new THREE.Group(); const ct = corrTex('#cdbb8e'); ct.repeat.set(4, 3); const tan = M({ map: ct, roughness: .9 });
  const ct2 = corrTex('#c7c0b0'); ct2.repeat.set(4, 2); const gray = M({ map: ct2, roughness: .9 }); const roofM = M({ color: '#d9d3c4', roughness: .8 }); const blueRoof = M({ color: '#5f7392', roughness: .7, metalness: .2 });
  const steel = M({ color: '#6b6a66', roughness: .6, metalness: .5 }), yellow = M({ color: '#e0b52c', roughness: .6 });
  const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  add(shed(10, 24, 9, tan, roofM, .45), -8, 0, -6);        // tall head house
  add(shed(14, 17, 12, tan, roofM, .4), 4, 0, -4);         // main mill
  add(shed(16, 12, 14, gray, roofM, .25), 18, 0, -6);      // concrete-gray mill wing
  add(shed(8, 9, 8, tan, roofM, .35), 1, 0, 8);            // small front shed
  add(shed(26, 6, 14, tan, blueRoof, .18), -12, 0, 20);    // long low warehouse, blue roof
  add(shed(12, 8, 10, M({ color: '#cfd6df', roughness: .7 }), blueRoof, .2), 30, 0, 8);
  const tower = box(6, 30, 6, tan); add(tower, 24, 15, -16); add(gable(6.4, 2, 6.4, roofM), 24, 30, -16);
  for (const [x, z, h] of [[-6, -8, 31], [6, -4, 23], [8, -2, 22], [20, -8, 18]]) add(new THREE.Mesh(new THREE.CylinderGeometry(.35, .4, h, 10), M({ color: '#4a3e36', roughness: .7 })), x, h / 2, z);
  for (const [x, z] of [[12, 5], [15, 5]]) { add(new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 9, 18), M({ color: '#dedbd2', roughness: .6, metalness: .2 })), x, 7.5, z); add(new THREE.Mesh(new THREE.ConeGeometry(2, 2, 18), M({ color: '#dedbd2' })), x, 2, z).rotation.x = Math.PI; }
  // long inclined covered conveyor up to the head house, on steel trestles
  const len = 60, rise = 21, ang = Math.atan2(rise, len); const conv = box(Math.hypot(len, rise), 2.6, 3.2, tan); conv.rotation.z = ang; add(conv, -12.5 - len / 2, rise / 2 + 2, -6);
  for (let k = 1; k < 5; k++) { const x = -12.5 - len + k * len / 5, h = rise * k / 5 + 1; for (const dz of [-1.3, 1.3]) add(box(.25, h, .25, steel), x, h / 2, -6 + dz); add(box(.2, .2, 3, steel), x, h * .6, -6); }
  // yellow stairs and catwalks
  add(box(2, .2, 4, yellow), 2, 2, 13).rotation.x = -.6; add(box(3, .15, 1.6, yellow), 9, 12, 2.5); add(box(3, .9, .08, yellow), 9, 12.5, 3.3);
  // white gypsum stockpiles
  const pileM = M({ color: '#ebe8e1', roughness: 1, flatShading: true });
  for (const [x, z, r, h] of [[-30, 10, 13, 7], [-50, 12, 16, 8], [38, 16, 9, 5], [-22, 18, 8, 4], [48, -6, 15, 8]]) { const geo = new THREE.ConeGeometry(r, h, 11, 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < h / 2 - .1) { p.setX(i, p.getX(i) * (.85 + Math.random() * .3)); p.setZ(i, p.getZ(i) * (.85 + Math.random() * .3)); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, pileM); m.receiveShadow = true; add(m, x, h / 2 - .3, z); }
  // chain-link fence along the road side, with power poles
  const fl = canvasTex(64, 64, c => { c.strokeStyle = 'rgba(190,190,185,.85)'; c.lineWidth = 2; for (let k = -64; k < 128; k += 10) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 64, 64); c.stroke(); c.beginPath(); c.moveTo(k + 64, 0); c.lineTo(k, 64); c.stroke(); } }); fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(30, 1.2);
  const fm = M({ map: fl, transparent: true, alphaTest: .2, side: THREE.DoubleSide, roughness: .8 }); add(plane(120, 2.2, fm), 0, 1.1, 26);
  for (let x = -60; x <= 60; x += 4) add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.4, 6), steel), x, 1.2, 26);
  const poleM = M({ color: '#6a4a32', roughness: 1 }); const pts = [];
  for (let x = -60; x <= 60; x += 30) { add(new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, 11, 8), poleM), x, 5.5, 30); add(box(3, .18, .18, poleM), x, 10.2, 30); pts.push(x); }
  for (const dx of [-1.3, 0, 1.3]) for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1]; const w = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, b - a, 4), M({ color: '#222' })); w.rotation.z = Math.PI / 2; add(w, (a + b) / 2, 10.1, 30 + dx); }
  return g; }

// Batch 19: a hill shaped like real ground: gullies running down its sides, a lumpy crown, and a long low foot that
// eases into the flat instead of meeting it in a line. base: the ground colour the foot fades into.
function shapeHill(geo, seed, base) { const p = geo.attributes.position, ph = seed * 1.7, cl = geo.attributes.color, bc = new THREE.Color(base), cc = new THREE.Color();
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const th = Math.atan2(z, x);
    const gul = Math.pow(Math.abs(Math.sin(th * 9 + ph + Math.sin(th * 4 + ph) * 1.6)), 5) * ss3(.05, .5, 1 - y);   // gullies, deepest low on the slope
    const bump = Math.sin(x * 17 + ph) * Math.sin(z * 13 - ph) * .025 + Math.sin(x * 41 + z * 29) * .008;
    y = y * (1 - .16 * gul) + bump * y; const k = 1 - .05 * gul; x *= k; z *= k;
    const foot = ss3(0, .22, .22 - y) ; const fl = 1 + foot * .45; x *= fl; z *= fl; y -= foot * .04;   // the long foot
    p.setXYZ(i, x, y, z); if (cl) { cc.setRGB(cl.getX(i), cl.getY(i), cl.getZ(i)).multiplyScalar(1 - .18 * gul).lerp(bc, ss3(.12, 0, y)); cl.setXYZ(i, cc.r, cc.g, cc.b); } }
  geo.computeVertexNormals(); return geo; }
const ss3 = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/* Batch 25: in snow the big finish hills stayed green-brown while the ground around them was white; they now take the same snow, with sage and juniper still showing through */
let SNOW = false; export function setTownSnow(v) { SNOW = !!v; }
function snowHill(mesh) { if (!SNOW) return; mesh.material.color.set('#eef1f4'); const cl = mesh.geometry.attributes.color, p = mesh.geometry.attributes.position, c = new THREE.Color(), w = new THREE.Color('#f4f6f8');
  if (cl) { for (let i = 0; i < cl.count; i++) { c.setRGB(cl.getX(i), cl.getY(i), cl.getZ(i)); const dark = 1 - (c.r + c.g + c.b) / 3; c.lerp(w, .82 - dark * .25 + p.getY(i) * .1); cl.setXYZ(i, c.r, c.g, c.b); } cl.needsUpdate = true; } }
// separate dark sage and juniper clumps standing on a hill's surface
function hillClumps(mesh, n, rnd, cols, h0, h1) { mesh.updateMatrixWorld(true); const p = mesh.geometry.attributes.position, list = [], v = new THREE.Vector3();
  for (let k = 0; k < n; k++) { const i = Math.floor(rnd() * p.count); if (p.getY(i) < .05) continue; v.set(p.getX(i), p.getY(i), p.getZ(i)); mesh.localToWorld(v); list.push([v.x + (rnd() - .5) * 3, v.y - .3, v.z + (rnd() - .5) * 3, h0 + rnd() * (h1 - h0), cols[Math.floor(rnd() * cols.length)]]); }
  return shrubs('under', list, rnd); }
// Batch 19: a sage-covered slope seen from the road: dusty ground with dark juniper and sage clumps, drawn so the tiles meet without seams
let _sst = null;
function sageSlopeTex(rx, ry) { if (!_sst) { _sst = (() => {
  const t0 = canvasTex(256, 256, (c, W, H) => { let q = 5309; const R = () => (q = q * 16807 % 2147483647) / 2147483647; c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
    for (let k = 0; k < 900; k++) { const x = R() * W, y = R() * H, r = 2.5 + R() * 6; c.fillStyle = R() < .35 ? 'rgba(60,68,46,.32)' : R() < .7 ? 'rgba(118,124,98,.3)' : 'rgba(150,138,112,.28)'; for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, H], [0, -H]]) { c.beginPath(); c.ellipse(x + ox, y + oy, r * 1.2, r, 0, 0, 6.283); c.fill(); } } });   // drawn wrapped, so the tiles meet without seams
  t0.wrapS = t0.wrapT = THREE.RepeatWrapping; return t0;
  })(); } const t = _sst.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t; }
export function buildEmpire(scene, ground, place, meshY = ground, env = {}) {
  const t = new THREE.Group(); t.userData.town = 1; scene.add(t); const winMats = [], signMats = [], facade = [];
  const put = (o, sb, sd, off, rot = 0) => { const p = place(sb, sd, off); const grp = o.group || o; grp.position.set(p.x, ground(p.x, p.z) - .1, p.z); grp.rotation.y = p.face + rot; t.add(grp); if (o.wins) winMats.push(...o.wins); if (o.signM) signMats.push(o.signM); if (o.facade) facade.push(...o.facade); return p; };
  // gravel lot in front of the store
  // (Michael, Batch 15: the old lot was a flat grey slab floating over the dirt.) Now packed gravel laid right on the ground,
  // following its shape, its edges fading off into the dirt, worn darker where cars pull in.
  // (Dec 25: "Empire store ground there in the front still looks off.") Now the lot runs from the road's edge to the sidewalk, level with the road like his photo,
  // and in snow it is snowed over, with slushy tracks where cars pull in.
  { const p = place(28, -1, .2), q = place(28, -1, 10.2), cx = (p.x + q.x) / 2, cz = (p.z + q.z) / 2;
    const gt = canvasTex(512, 160, (c, W, H) => { const R = (() => { let k = 991; return () => (k = k * 16807 % 2147483647) / 2147483647; })(); c.clearRect(0, 0, W, H);
      const base = c.createLinearGradient(0, 0, 0, H); base.addColorStop(0, 'rgba(146,132,112,0)'); base.addColorStop(.18, 'rgba(146,132,112,.9)'); base.addColorStop(.82, 'rgba(140,126,106,.9)'); base.addColorStop(1, 'rgba(140,126,106,0)'); c.fillStyle = base; c.fillRect(0, 0, W, H);
      for (let k = 0; k < 4200; k++) { const x = R() * W, y = H * (.1 + R() * .8), r = .6 + R() * 1.6; c.fillStyle = `rgba(${R() < .5 ? '95,86,74' : '186,174,154'},${.25 + R() * .4})`; c.fillRect(x, y, r, r); }
      for (let k = 0; k < 7; k++) { const x = 40 + k * 70 + R() * 20; const g2 = c.createLinearGradient(x - 18, 0, x + 18, 0); g2.addColorStop(0, 'rgba(70,60,50,0)'); g2.addColorStop(.5, 'rgba(70,60,50,.22)'); g2.addColorStop(1, 'rgba(70,60,50,0)'); c.fillStyle = g2; c.fillRect(x - 18, H * .2, 36, H * .7); }
      if (env.snow) { c.globalCompositeOperation = 'source-atop'; const sn = c.createLinearGradient(0, 0, 0, H); sn.addColorStop(0, 'rgba(236,240,244,.55)'); sn.addColorStop(.25, 'rgba(236,240,244,.93)'); sn.addColorStop(1, 'rgba(236,240,244,.93)'); c.fillStyle = sn; c.fillRect(0, 0, W, H);
        for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${R() < .5 ? '210,216,222' : '250,252,255'},${.3 + R() * .4})`; c.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 2); }
        c.lineCap = 'round'; c.filter = 'blur(4px)';   // a few soft, slushy pull-in tracks, each a little curved and of its own length
        for (const [x, len, bend] of [[96, .72, 18], [214, .6, -12], [300, .78, 9], [418, .55, -20]]) { const x0 = x + (R() - .5) * 20;
          for (const dx of [-10, 10]) { c.strokeStyle = 'rgba(150,144,134,.2)'; c.lineWidth = 9 + R() * 4; c.beginPath(); c.moveTo(x0 + dx + bend, -4); c.quadraticCurveTo(x0 + dx + bend * .4, H * len * .5, x0 + dx, H * len); c.stroke();
            c.strokeStyle = 'rgba(170,164,154,.14)'; c.lineWidth = 22; c.stroke(); } }
        c.filter = 'none';
        c.globalCompositeOperation = 'source-over'; }
      c.globalCompositeOperation = 'destination-in'; const ex = c.createLinearGradient(0, 0, W, 0); ex.addColorStop(0, 'rgba(0,0,0,0)'); ex.addColorStop(.06, 'rgba(0,0,0,1)'); ex.addColorStop(.94, 'rgba(0,0,0,1)'); ex.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = ex; c.fillRect(0, 0, W, H); });
    const geo = new THREE.PlaneGeometry(36, 11, 36, 11); geo.rotateX(-Math.PI / 2); geo.rotateY(p.face); const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + cx, z = pa.getZ(i) + cz; pa.setXYZ(i, x, Math.max(ground(x, z), meshY(x, z)) + .07, z); }   // on the ground as drawn too, so its edge at the sidewalk runs straight geo.computeVertexNormals();
    const lot = new THREE.Mesh(geo, M({ map: gt, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); lot.renderOrder = 2; lot.receiveShadow = true; lot.userData.soft = 1; lot.userData.noCull = true; lot.name = 'empireLot'; t.add(lot); }
  // the sidewalk's top: level with the doors, or with the highest ground along the front if that's higher, so it never sinks into the dirt
  const walk = (() => { const p = place(28, -1, 11), gy = ground(p.x, p.z) - .1, c = Math.cos(p.face), sn = Math.sin(p.face); let top = .1;
    for (let x = -15.3; x <= 15.31; x += 1.53) for (const z of [.25, 1.8, 3.3]) { const wx = p.x + x * c + z * sn, wz = p.z - x * sn + z * c; top = Math.max(top, Math.max(ground(wx, wz), meshY(wx, wz)) - gy + .12); } return Math.min(top, .45); })();   // a clear curb above the lot all along, so its edge reads as one straight line
  put(empireStore(walk), 28, -1, 11);
  // the store now stands level with the road, so the packed-dirt slopes that hid the sidewalk's edge are gone (they showed as a bare bank in snow)
  put(nowhereStation(), 62, 1, 10); put(nowhereSign(), 50, 1, 2.2, Math.PI / 2);
  { const pl = gypsumPlant(); pl.scale.setScalar(1.25); put({ group: pl }, -120, 1, 48); }
  const base = facade.map(m => m.emissiveIntensity);
  // no sagebrush on the store's footprint, the sidewalk or the ground in front of the doors (Batch 21)
  const sp = place(28, -1, 11), sc = Math.cos(sp.face), ssn = Math.sin(sp.face);
  const keepOut = (x, z) => { const dx = x - sp.x, dz = z - sp.z, lx = dx * sc - dz * ssn, lz = dx * ssn + dz * sc; return Math.abs(lx) < 18 && lz > -13 && lz < 11.6; };   // the whole lot, out to the road
  return { winMats, keepOut, update(tm, lit) { for (const m of signMats) m.emissiveIntensity = lit ? .55 : 0; facade.forEach((m, i) => m.emissiveIntensity = lit ? base[i] * .15 : base[i]); } };
}

// Stockade: an old homestead in a green meadow under a juniper hill. Weathered board-and-batten cabin with a sagging shake roof,
// a tin shed, a small leaning cabin, a tall rock cairn, and old wooden corrals (Michael's photos and words, Dec 20)
function oldCabin(w, h, d, lean = 0) { const g = new THREE.Group(); const pt = plankTex('#6e4e34'); pt.wrapS = pt.wrapT = THREE.RepeatWrapping; pt.repeat.set(w / 3, h / 3);
  const wall = M({ map: pt, roughness: 1 }); const body = box(w, h, d, wall); body.position.y = h / 2; g.add(body);
  const batt = M({ color: '#5a3e2a', roughness: 1 }); for (let x = -w / 2 + .4; x < w / 2; x += .55) { const b = box(.07, h, .05, batt); b.position.set(x, h / 2, d / 2 + .03); g.add(b); }
  const pitch = .42, half = w / 2 + .35, rise = Math.tan(pitch) * w / 2;
  const gs = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]); for (const z of [d / 2 + .01, -d / 2 - .01]) { const gm = new THREE.Mesh(new THREE.ShapeGeometry(gs), wall); gm.position.set(0, h, z); if (z < 0) gm.rotation.y = Math.PI; g.add(gm); }
  // sagging shake roof: each side in three pieces that dip in the middle, with a few shakes missing
  const st = canvasTex(128, 128, c => { c.fillStyle = '#4a3a2e'; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 10) for (let x = (y / 10) % 2 * 6; x < 128; x += 12) { const v = Math.random() * 30; c.fillStyle = Math.random() < .05 ? '#1a1410' : `rgb(${80 + v},${66 + v * .8},${54 + v * .6})`; c.fillRect(x, y, 11, 9); } }); st.wrapS = st.wrapT = THREE.RepeatWrapping; st.repeat.set(2, 2);
  const rm = M({ map: st, roughness: 1 }); const rl = half / Math.cos(pitch);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const seg = (d + .6) / 3; const r = box(rl, .1, seg + .02, rm); const sag = k === 1 ? .18 : 0;
    r.position.set(s * half / 2, h + rise / 2 - sag, -d / 2 - .3 + seg * (k + .5)); r.rotation.z = -s * (pitch + (k === 1 ? .03 : 0)); r.castShadow = true; g.add(r); }
  const dark = M({ color: '#120e0b', roughness: 1 }); const frame = M({ color: '#7d6550', roughness: 1 });
  const hole = (ww, hh, x, y) => { const p = plane(ww, hh, dark); p.position.set(x, y, d / 2 + .02); g.add(p); for (const [fw, fh, fx, fy] of [[ww + .2, .12, 0, hh / 2], [ww + .2, .12, 0, -hh / 2], [.12, hh, -ww / 2, 0], [.12, hh, ww / 2, 0]]) { const f = box(fw, fh, .06, frame); f.position.set(x + fx, y + fy, d / 2 + .05); g.add(f); } };
  return { g, hole, wall, d, h, w, lean }; }
function bigCabin() { const c = oldCabin(9, 3.4, 6.5); const { g, hole } = c; hole(1.1, 1, -3, 2); hole(1.5, 1.1, -.6, 2); hole(1.05, 2.3, 2.4, 1.15); hole(.8, .7, 1.4, 4.1);
  // boards fallen off by the door
  for (let k = 0; k < 14; k++) { const b = box(2 + rnd0() * 2, .05, .22, M({ color: k % 3 ? '#8a6e52' : '#6a5440', roughness: 1 })); b.position.set(2.6 + rnd0() * 4, .08 + rnd0() * .25, 3.8 + rnd0() * 2); b.rotation.set(rnd0() * .2, rnd0() * 3, rnd0() * .25); g.add(b); }
  return g; }
function smallCabin() { const c = oldCabin(4.2, 2.4, 3.4); c.hole(.8, .6, -.6, 1.6); c.g.rotation.z = .06; return c.g; }
function tinShed() { const g = new THREE.Group(); const ct = corrTex('#9b9d9b', false); ct.repeat.set(2, 1); const m = M({ map: ct, roughness: .6, metalness: .45 });
  const b = box(5, 3.6, 6, m); b.position.y = 1.8; g.add(b); const r = box(5.6, .1, 6.6, M({ color: '#8a8c8a', roughness: .5, metalness: .5 })); r.position.y = 3.75; r.rotation.x = .05; g.add(r);
  const door = plane(1.3, 2.4, M({ color: '#141210' })); door.position.set(-1.4, 1.2, 3.02); g.add(door); return g; }
// the board cabin and the metal shed at the Stockade finish: Michael's Meshy models when they are in models/scenery/, else the hand-built ones
function stockadeCabin() { const m = MD.scene('scenery/stockade-cabin'); if (m) { const g = new THREE.Group(); g.name = 'stockadeCabin'; g.add(m); return g; } return bigCabin(); }
function stockadeShed() { const m = MD.scene('scenery/stockade-shed'); if (m) { const g = new THREE.Group(); g.name = 'stockadeShed'; g.add(m); return g; } return tinShed(); }
function cairn() { const g = new THREE.Group(); const cols = ['#a88c74', '#b89e86', '#9a7e68', '#c0a890', '#8e7662'];
  for (let y = 0, k = 0; y < 2.7; y += .26) { const r = .85 - y * .1, n = Math.round(r * 9); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + y * 2; const s = rock(.22 + rnd0() * .08, cols[k++ % 5]); s.position.set(Math.cos(a) * r, y + .15, Math.sin(a) * r); s.rotation.y = rnd0() * 6; g.add(s); } }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.62, .78, 2.7, 10), M({ color: '#8e7662', roughness: 1 })); core.position.y = 1.35; g.add(core); return g; }
function oldCorral(w, d) { const g = new THREE.Group(); const m = M({ color: '#b0a796', roughness: 1, emissive: '#2a2620', emissiveIntensity: .5 }), m2 = M({ color: '#9a9184', roughness: 1, emissive: '#2a2620', emissiveIntensity: .5 });
  const side = (x0, z0, x1, z1, gap) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 3)); const ang = Math.atan2(z1 - z0, x1 - x0);
    for (let k = 0; k <= n; k++) { const u = k / n; const p = new THREE.Mesh(new THREE.CylinderGeometry(.11, .14, 1.9, 6), rnd0() < .5 ? m : m2); p.position.set(x0 + (x1 - x0) * u, .9, z0 + (z1 - z0) * u); p.rotation.set((rnd0() - .5) * .14, rnd0() * 3, (rnd0() - .5) * .14); p.castShadow = true; g.add(p); }
    for (let k = 0; k < n; k++) { if (gap === k) continue; const u0 = k / n, u1 = (k + 1) / n; const ax = x0 + (x1 - x0) * u0, az = z0 + (z1 - z0) * u0, bx = x0 + (x1 - x0) * u1, bz = z0 + (z1 - z0) * u1;
      for (const y of [.5, 1.05, 1.55]) { if (rnd0() < .12) continue; const broken = rnd0() < .1; const r = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, len / n + .3, 5), rnd0() < .5 ? m : m2);
        r.position.set((ax + bx) / 2, broken ? y * .5 : y, (az + bz) / 2); r.rotation.order = 'YXZ'; r.rotation.y = -ang; r.rotation.z = Math.PI / 2 + (broken ? .3 : (rnd0() - .5) * .06); r.castShadow = true; g.add(r); } } };
  side(-w / 2, -d / 2, w / 2, -d / 2); side(w / 2, -d / 2, w / 2, d / 2); side(w / 2, d / 2, -w / 2, d / 2, 1); side(-w / 2, d / 2, -w / 2, -d / 2);
  // a sagging plank gate left open, and the snubbing post in the middle
  const gate = new THREE.Group(); for (const y of [.5, .95, 1.4]) { const b = box(3, .1, .2, m); b.position.set(1.5, y, 0); gate.add(b); } const br = box(3.3, .1, .18, m); br.position.set(1.5, .95, 0); br.rotation.z = .3; gate.add(br);
  gate.position.set(-w / 2 + 3.2, 0, d / 2); gate.rotation.y = .9; g.add(gate);
  const snub = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, 2.2, 7), m2); snub.position.y = 1.1; g.add(snub); return g; }

// the round wooden corral from Michael's reference (Dec 22, Batch 4): weathered gray pole rails on upright posts, one short plank
// section and a plank gate with a diagonal brace facing the clearing. Michael, Dec 22: "more wood, old, dilapidated ... even falling
// apart a bit": cracked sun-bleached wood, leaning posts, sagging and broken rails, a few gone or lying in the grass, the gate hanging
// crooked. Its own random stream, so it comes out the same every run. Gate toward +z.
function oldWoodTex(base, rnd) { const t = canvasTex(128, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let k = 0; k < 140; k++) { const x = rnd() * w, len = 40 + rnd() * 200, y = rnd() * h; c.fillStyle = rnd() < .5 ? `rgba(225,215,195,${.07 + rnd() * .1})` : `rgba(40,30,20,${.1 + rnd() * .14})`; c.fillRect(x, y, 1 + rnd() * 2.5, len); }
    for (let k = 0; k < 16; k++) { const x = rnd() * w, y = rnd() * h, len = 30 + rnd() * 140; c.strokeStyle = 'rgba(25,18,12,.75)'; c.lineWidth = 1 + rnd() * 1.6; c.beginPath(); c.moveTo(x, y); for (let q = 1; q <= 6; q++) c.lineTo(x + (rnd() - .5) * 4, y + len * q / 6); c.stroke(); }
    for (let k = 0; k < 5; k++) { const x = rnd() * w, y = rnd() * h, r = 3 + rnd() * 5; c.fillStyle = 'rgba(45,32,22,.7)'; c.beginPath(); c.ellipse(x, y, r * .7, r, 0, 0, 7); c.fill(); }
    for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(70,80,60,${.05 + rnd() * .08})`; c.fillRect(rnd() * w, h * (.85 + rnd() * .15), 3 + rnd() * 8, 2 + rnd() * 6); }
    /* lichen: pale green and mustard crusts */ for (let k = 0; k < 26; k++) { const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 7; c.fillStyle = rnd() < .6 ? `rgba(168,178,120,${.35 + rnd() * .3})` : `rgba(196,170,92,${.3 + rnd() * .3})`;
      for (let q = 0; q < 5; q++) { c.beginPath(); c.arc(x + (rnd() - .5) * r * 1.6, y + (rnd() - .5) * r * 1.6, r * (.3 + rnd() * .5), 0, 7); c.fill(); } } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function roundCorral(R = 8) { const g = new THREE.Group(); g.name = 'roundCorral'; const rnd = (() => { let q = 6211; return () => (q = q * 16807 % 2147483647) / 2147483647; })();
  const wood = ['#a8a296', '#938d82', '#b5afa3'].map(b => M({ map: oldWoodTex(b, rnd), roughness: 1, emissive: '#5a554c', emissiveIntensity: .45 })), W = () => wood[Math.floor(rnd() * 3)];   /* silver-gray, 100+ years in the sun */
  const rotM = M({ color: '#6e6050', roughness: 1 }), rustM = M({ color: '#7a3c1c', roughness: .85, metalness: .3 }), wireG = new THREE.TorusGeometry(.13, .013, 4, 10);
  const hewn = (r0, r1, len) => { const geo = new THREE.CylinderGeometry(r1, r0, len, 6, 4), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + rnd() * .3; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } geo.computeVertexNormals(); return geo; };
  const up = new THREE.Vector3(0, 1, 0), pole = (ax, ay, az, bx, by, bz, r0, r1) => { const d = new THREE.Vector3(bx - ax, by - ay, bz - az), len = d.length();
    const m = new THREE.Mesh(hewn(r0, r1, len), W()); m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); m.quaternion.setFromUnitVectors(up, d.normalize()); m.rotateY(rnd() * 6); m.castShadow = true; g.add(m); return m; };
  const n = Math.round(2 * Math.PI * R / 2.5), gw = 2 * Math.PI / n, gateA = Math.PI / 2;
  // posts: leaning every which way, uneven heights, two rotted off near the ground
  const posts = []; for (let k = 0; k < n; k++) { const a = gateA + gw / 2 + k * gw, x = Math.cos(a) * R, z = Math.sin(a) * R; const rotted = k === 4 || k === n - 6; const h = rotted ? .5 + rnd() * .3 : 1.65 + rnd() * .5;
    const lx = (rnd() - .5) * .34, lz = (rnd() - .5) * .34; const top = [x + lx * h / 2, h, z + lz * h / 2]; pole(x, -.25, z, top[0], top[1], top[2], .13 + rnd() * .04, .1 + rnd() * .03).userData.onGround = 1; posts.push({ x, z, top, h, lx, lz, rotted });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(.15, .17, .22, 6), rotM); base.position.set(x, .04, z); base.userData.onGround = 1; g.add(base); }   /* rotted dark at the ground */
  const at = (p, y) => [p.x + p.lx * y / 2, y, p.z + p.lz * y / 2];   /* a point up a leaning post */
  const plankK = Math.floor(n * .55);
  for (let k = 0; k < n - 1; k++) { const A = posts[k], B = posts[k + 1];
    if (k === plankK || k === plankK + 1) {   /* the plank section: gray boards with gaps, one missing, one hanging loose */
      const dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz), ang = Math.atan2(dz, dx); let y = .2;
      for (let q = 0; q < 6; q++, y += .26) { if (q === 3 && k === plankK) continue; const hang = q === 1 && k === plankK + 1; const b = box(len - .15 - rnd() * .2, .2, .045, W()); b.position.set((A.x + B.x) / 2, y + .1, (A.z + B.z) / 2); b.rotation.y = -ang;
        b.rotation.z = hang ? .5 : (rnd() - .5) * .05; if (hang) b.position.y -= .25; b.castShadow = true; g.add(b); } continue; }
    const blocked = A.rotted || B.rotted;
    for (const y of [.42, .74, 1.06, 1.38]) { const roll = rnd(); if (roll < .14) continue;   /* gone */
      const ya = Math.min(A.h - .05, y + (rnd() - .5) * .12), yb = Math.min(B.h - .05, y + (rnd() - .5) * .12); const pa = at(A, ya), pb = at(B, yb);
      if (blocked && ((A.rotted && ya > A.h) || (B.rotted && yb > B.h) || true) && (A.rotted ? ya > A.h - .1 : yb > B.h - .1)) {   /* the post rotted out from under it: one end down in the grass */
        if (A.rotted) pole(A.x + (rnd() - .5) * .4, .08, A.z + (rnd() - .5) * .4, pb[0], pb[1], pb[2], .06, .05); else pole(pa[0], pa[1], pa[2], B.x + (rnd() - .5) * .4, .08, B.z + (rnd() - .5) * .4, .06, .05); continue; }
      if (roll < .24) {   /* broken in the middle, one half hanging down */
        const mx = (pa[0] + pb[0]) / 2, mz = (pa[2] + pb[2]) / 2; pole(pa[0], pa[1], pa[2], mx, (pa[1] + pb[1]) / 2 - .05, mz, .065, .055); pole(pb[0], pb[1], pb[2], mx + (rnd() - .5) * .3, Math.max(.06, pb[1] - .7), mz + (rnd() - .5) * .3, .065, .055); continue; }
      /* a whole rail, sagging a little in the middle */
      const sag = .04 + rnd() * .08, mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2 - sag, mz = (pa[2] + pb[2]) / 2;
      pole(pa[0], pa[1], pa[2], mx, my, mz, .07, .06); pole(mx, my, mz, pb[0], pb[1], pb[2], .06, .065);
      if (rnd() < .45) { const wr = new THREE.Mesh(wireG, rustM); wr.position.set(pa[0], pa[1], pa[2]); wr.rotation.set(Math.PI / 2 + (rnd() - .5) * .4, 0, rnd()); g.add(wr); } } }   /* rusty baling wire where rails were tied */
  // a few rails that fell off, lying in the grass along the fence
  for (let k = 0; k < 4; k++) { const a = rnd() * 6.28, r1 = R + (rnd() < .5 ? -.6 : .7), x = Math.cos(a) * r1, z = Math.sin(a) * r1, t = a + Math.PI / 2 + (rnd() - .5) * .5, l = 1.6 + rnd() * 1.4;
    pole(x - Math.cos(t) * l / 2, .07, z - Math.sin(t) * l / 2, x + Math.cos(t) * l / 2, .1, z + Math.sin(t) * l / 2, .065, .055).userData.onGround = 1; }
  // the gate: planks and a diagonal brace, sagging off its top hinge and swung partly open, one plank gone
  { const A = posts[n - 1], B = posts[0], len = Math.hypot(B.x - A.x, B.z - A.z) - .3, ang = Math.atan2(B.z - A.z, B.x - A.x); const gate = new THREE.Group(), gm = W();
    for (const y of [.4, .8, 1.55]) { const b = box(len, .14, .055, gm); b.position.set(len / 2, y, 0); gate.add(b); }
    for (const x of [.08, len - .08]) { const b = box(.12, 1.4, .065, gm); b.position.set(x, .97, 0); gate.add(b); }
    const br = box(Math.hypot(len - .2, 1.15), .12, .06, gm); br.position.set(len / 2, .97, 0); br.rotation.z = Math.atan2(1.15, len - .2); gate.add(br);
    gate.position.set(A.x + Math.cos(ang) * .15, -.08, A.z + Math.sin(ang) * .15); gate.rotation.order = 'YXZ'; gate.rotation.y = -ang + .55; gate.rotation.z = -.09; gate.rotation.x = .04; g.add(gate); }
  pole(0, -.3, 0, .2, 2.1, .12, .19, .15);   /* the snubbing post, leaning */
  g.userData.solid = 'box'; return g; }

export function buildStockade(scene, ground, place, clr = null) {
  const t = new THREE.Group(); t.userData.town = 1; scene.add(t);
  const put = (o, sb, sd, off, rot = 0) => { const p = place(sb, sd, off); o.position.set(p.x, ground(p.x, p.z) - .05, p.z); o.rotation.y = p.face + rot; t.add(o); return p; };
  // Michael, Dec 22 (Batch 4): the run now ends in a grassy clearing with a small stream on the right. The weathered board cabin and the
  // gray metal shed from his photos stand side by side off the left edge, fronts toward the clearing, and the round wooden corral sits
  // across the stream on the right. Junipers ring the meadow.
  const at = (u, v) => [clr.x + clr.rx * u + clr.fx * v, clr.z + clr.rz * u + clr.fz * v];
  const putAt = (o, u, v, turn = 0) => { const [x, z] = at(u, v); o.position.set(x, ground(x, z) - .05, z); o.rotation.y = Math.atan2(clr.x - x, clr.z - z) + turn; t.add(o); return { x, z }; };
  const spots = [];
  if (clr) { const cab = putAt(stockadeCabin(), -23, 3, -.08), sh = putAt(stockadeShed(), -21.5, -9.5, .12), cR = roundCorral(8), cor = putAt(cR, 28, 5, .2);
    spots.push({ ...cab, r: 7.5 }, { ...sh, r: 5.5 }, { ...cor, r: 10.5 });
    // Michael, Dec 22: the corral must sit on the ground, not float. Each post, rail and fallen pole follows the slope under it.
    { cR.updateMatrixWorld(true); const v = new THREE.Vector3(); for (const c of cR.children) { v.copy(c.position); cR.localToWorld(v); c.position.y += ground(v.x, v.z) - cR.position.y - .05; } }
    put(smallCabin(), 8, 1, 20, -.3); put(cairn(), 2, 1, 11);
    // junipers close around the meadow, off the stream, the road and the buildings, some gone rusty-brown like the photos
    const rustM = M({ color: '#8a5a32', roughness: 1, flatShading: true });
    for (let k = 0, tries = 0; k < 26 && tries < 400; tries++) { const a = rnd0() * Math.PI * 2, d = clr.r + 7 + rnd0() * 22, u = Math.sin(a) * d, v = Math.cos(a) * d;
      if (u > 9 && u < 22) continue; if (v < -8 && Math.abs(u + 3) < 9) continue; const [x, z] = at(u, v); if (spots.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 2)) continue;
      const j = juniper(4 + rnd0() * 3.5); if (rnd0() < .25) j.traverse(o => { if (o.isMesh && o.geometry.type === 'IcosahedronGeometry') o.material = rustM; }); j.position.set(x, ground(x, z) - .05, z); j.rotation.y = rnd0() * 6; t.add(j); k++; } }
  else { put(bigCabin(), 30, -1, 14, .25); put(tinShed(), 44, -1, 23, -.1); put(smallCabin(), 8, 1, 20, -.3); put(cairn(), 2, 1, 11);
    put(oldCorral(16, 12), 66, 1, 12); put(oldCorral(10, 9), 80, 1, 28, .4); put(oldCorral(9, 9), 54, -1, 34, -.2); }
  // junipers around the meadow, some gone rusty-brown like the photos
  const rust = M({ color: '#8a5a32', roughness: 1, flatShading: true });
  for (let k = 0; k < 46; k++) { const j = juniper(4 + rnd0() * 3.5); if (rnd0() < .3) j.traverse(o => { if (o.isMesh && o.geometry.type === 'IcosahedronGeometry') o.material = rust; });
    const sd = rnd0() < .55 ? -1 : 1; put(j, -30 + rnd0() * 140, sd, 36 + rnd0() * 60); }
  // the rounded juniper hill with a rimrock crown behind the meadow
  // the rounded juniper hill behind the meadow, sage slopes dotted thick with junipers
  const hg = new THREE.SphereGeometry(1, 48, 18, 0, Math.PI * 2, 0, Math.PI / 2); { const p = hg.attributes.position, cl = [], c1 = new THREE.Color('#7a7658'), c2 = new THREE.Color('#5e6844'), c3 = new THREE.Color('#857860'), cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = Math.sin(x * 9 + z * 4) * .02 + Math.sin(z * 13 - x * 5) * .015; p.setY(i, y * (1 + n) * (1 - .12 * Math.max(0, y - .85) / .15));
      const v = (Math.sin(x * 40) * Math.sin(z * 37) + 1) / 2; cc.copy(c1).lerp(c2, v * .6).lerp(c3, Math.max(0, .4 - y) * .8); cl.push(cc.r, cc.g, cc.b); }
    hg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); shapeHill(hg, 3, '#7e8656'); }
  // Batch 19: the slope read as a smooth lime mound; now it is dusty sage with dark juniper and sage clumps all over it (Michael's juniper hill photo)
  const hillT = sageSlopeTex(90, 9);
  const hill = new THREE.Mesh(hg, M({ vertexColors: true, map: hillT, roughness: 1 })); hill.receiveShadow = true; snowHill(hill);
  put(hill, -250, -1, 70); hill.scale.set(210, 62, 130); hill.position.y -= 6; t.add(hillClumps(hill, 420, rnd0, ['#5c6646', '#6e7656', '#4a5238', '#7c7a60'], 1.4, 3.2));
  const up = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < 240; k++) { const a = rnd0() * Math.PI * 2, r = .25 + rnd0() * .7; const lx = Math.cos(a) * r, lz = Math.sin(a) * r; const ly = Math.sqrt(Math.max(0, 1 - lx * lx - lz * lz));
    const v = new THREE.Vector3(lx * 210, ly * 62 - .6, lz * 130).applyAxisAngle(up, hill.rotation.y).add(hill.position);
    const j = juniper(5.5 + rnd0() * 5); j.position.copy(v); j.rotation.y = rnd0() * 6; j.scale.y = .8 + rnd0() * .5; t.add(j); }
  // green meadow grass and sage around the homestead
  const gg = new THREE.ConeGeometry(.3, .6, 5); gg.translate(0, .25, 0); const grass = new THREE.InstancedMesh(gg, M({ color: '#ffffff', roughness: 1 }), 900); const o = new THREE.Object3D(), c = new THREE.Color(); let gi = 0;
  for (let k = 0; k < 900; k++) { const p = place(-20 + rnd0() * 110, rnd0() < .5 ? -1 : 1, 3.6 + rnd0() * 40); if (spots.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r)) continue; o.position.set(p.x, ground(p.x, p.z) - .05, p.z); o.scale.set(.6 + rnd0() * .6, .35 + rnd0() * .5, .6 + rnd0() * .6); o.rotation.y = rnd0() * 6; o.updateMatrix(); grass.setMatrixAt(gi, o.matrix); c.set(['#5e7a3a', '#6d8642', '#7c8a4c', '#8a8a5a'][Math.floor(rnd0() * 4)]); grass.setColorAt(gi++, c); }
  grass.count = gi; t.add(grass);
  return {};
}

// Red Mountain (Michael's photos, Dec 20): the creek crossing in a narrow willow draw under a red-brown rock cliff,
// a crawdad on a rock for anyone who slows down, and a summit of dark boulders and junipers looking over a wide valley
export function buildRedCreek(scene, ground, c, rnd = rnd0, place = null, csb = 0) {
  const g = new THREE.Group(); scene.add(g); const mid = t => Math.sin(t * .025 + c.ph) * 7 * Math.min(1, Math.max(0, (Math.abs(t) - 10) / 30));
  const pt = (t, q) => { const m = mid(t); const x = c.cx + c.ux * t + c.nx * (m + q), z = c.cz + c.uz * t + c.nz * (m + q); return [x, ground(x, z), z]; };
  // red-brown cliff on one bank, away from the road
  const cg = new THREE.BoxGeometry(1, 1, 1, 3, 4, 2); { const p = cg.attributes.position, cl = [], a = new THREE.Color('#7a4a38'), b = new THREE.Color('#9a6a4e'), d = new THREE.Color('#5e4034'), cc = new THREE.Color();
    for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) * (1 + (rnd() - .5) * .3), p.getY(i) + (rnd() - .5) * .1, p.getZ(i) * (1 + (rnd() - .5) * .5)); cc.copy(a).lerp(rnd() < .5 ? b : d, rnd() * .8); cl.push(cc.r, cc.g, cc.b); }
    cg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); cg.computeVertexNormals(); }
  const cm = M({ vertexColors: true, roughness: 1, flatShading: true });
  for (const dir of [-1, 1]) for (let t = 16; t < 90; t += 7) { const tt = dir * t; const [x, y, z] = pt(tt, 10 + rnd() * 3); const h = 9 + rnd() * 9 + (t < 40 ? 4 : 0);
    const m = new THREE.Mesh(cg, cm); m.scale.set(9, h, 6 + rnd() * 4); m.position.set(x, y + h / 2 - 1.5, z); m.rotation.y = Math.atan2(c.ux, c.uz) + Math.PI / 2 + (rnd() - .5) * .3; m.castShadow = m.receiveShadow = true; g.add(m); }
  // the road drops into the draw right under the red cliff, with willows pressing in on both sides
  if (place) { for (let sb = csb - 30; sb < csb + 40; sb += 5) { if (Math.abs(sb - csb) < 7) continue; const p = place(sb, 1, 8 + rnd() * 3); const h = 10 + rnd() * 9;
      const m = new THREE.Mesh(cg, cm); m.scale.set(7, h, 6); m.position.set(p.x, ground(p.x, p.z) + h / 2 - 1.5, p.z); m.rotation.y = p.face + (rnd() - .5) * .3; m.castShadow = m.receiveShadow = true; g.add(m); }
    const wm0 = M({ color: '#6e8a44', roughness: 1, flatShading: true }); const bg0 = new THREE.IcosahedronGeometry(1, 1);
    for (let k = 0; k < 40; k++) { const sb = csb - 25 + rnd() * 50, sd = rnd() < .6 ? -1 : 1; const p = place(sb, sd, 4.6 + rnd() * (sd > 0 ? 2.5 : 6)); const s2 = 1 + rnd() * 1.2;
      const b = foliageMesh('willow'); b.position.set(p.x, ground(p.x, p.z) + s2 * .75, p.z); b.scale.set(s2 * 1.2, s2 * 1.1, s2 * 1.2); b.rotation.y = k * 1.7; g.add(b); } }
  // willow thickets crowding both banks, with gray dead stems
  const wm = [M({ color: '#6e8a44', roughness: 1, flatShading: true }), M({ color: '#88a050', roughness: 1, flatShading: true }), M({ color: '#5a7038', roughness: 1, flatShading: true })]; const bg = new THREE.IcosahedronGeometry(1, 1);
  const stemM = M({ color: '#b8b0a4', roughness: 1 });
  for (let k = 0; k < 120; k++) { const t = (rnd() < .5 ? -1 : 1) * (7 + rnd() * 95), sd = rnd() < .5 ? -1 : 1; if (sd > 0 && Math.abs(t) > 16 && rnd() < .5) continue; const [x, y, z] = pt(t, sd * (3.8 + rnd() * 3)); const s = 1 + rnd() * 1.3;
    const fk = Math.floor(rnd() * 3); const b = foliageMesh(fk === 1 ? 'leafy' : 'willow'); b.position.set(x, y + s * .75, z); b.scale.set(s * 1.2, s * 1.1, s * 1.2); b.rotation.y = k * 2.3; g.add(b);
    if (rnd() < .5) for (let j = 0; j < 4; j++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.02, .04, s * 2, 4), stemM); st.position.set(x + (rnd() - .5) * s, y + s * .7, z + (rnd() - .5) * s); st.rotation.set((rnd() - .5) * 1.2, 0, (rnd() - .5) * 1.2); g.add(st); } }
  // rounded stones in the creek bed and along its edges
  const stoneCols = ['#7d7a76', '#5e5c5a', '#8a6a5a', '#9a948c', '#6a5048'];
  for (let k = 0; k < 140; k++) { const t = (rnd() - .5) * 120; if (Math.abs(t) < 4) continue; const [x, y, z] = pt(t, (rnd() - .5) * 8); const s = rock(.18 + rnd() * .35, stoneCols[Math.floor(rnd() * 5)]); s.position.set(x, y + .45, z); s.rotation.y = rnd() * 6; g.add(s); }
  // green grass along the water
  const rush = foliage('rush'); const gg = rush.geo; const grass = new THREE.InstancedMesh(gg, rush.mat, 400); grass.customDepthMaterial = rush.mat.userData.depth; const o = new THREE.Object3D(), col = new THREE.Color(); let gi = 0;
  for (let k = 0; k < 400; k++) { const t = (rnd() - .5) * 150; if (Math.abs(t) < 5) continue; const [x, y, z] = pt(t, (rnd() < .5 ? -1 : 1) * (2.6 + rnd() * 2.5)); o.position.set(x, y + .1, z); o.scale.set(.7 + rnd() * .6, .6 + rnd() * .8, .7 + rnd() * .6); o.rotation.y = rnd() * 6; o.updateMatrix(); grass.setMatrixAt(gi, o.matrix); col.set(rnd() < .6 ? '#e6ecd8' : '#f4f2e2'); grass.setColorAt(gi++, col); }
  grass.count = gi; g.add(grass);
  // the crawdad, on a flat rock just upstream of the crossing
  const cd = new THREE.Group(); const shell = M({ color: '#8a4a2a', roughness: .6 }), claw = M({ color: '#b5582e', roughness: .6 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .22, 4, 8), shell); body.rotation.x = Math.PI / 2; body.position.y = .08; cd.add(body);
  for (let k = 0; k < 4; k++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(.055 - k * .008, 8, 6), shell); seg.scale.set(1.2, .6, 1); seg.position.set(0, .07, .17 + k * .055); cd.add(seg); }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(.07, .06, 5), shell); tail.rotation.x = -Math.PI / 2; tail.position.set(0, .06, .4); tail.scale.x = 1.6; cd.add(tail);
  for (const sd of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.015, .02, .16, 5), shell); arm.rotation.set(Math.PI / 2, 0, sd * .6); arm.position.set(sd * .07, .08, -.2); cd.add(arm);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), claw); pin.scale.set(.7, .5, 1.6); pin.position.set(sd * .12, .09, -.32); cd.add(pin);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(.004, .006, .4, 3), shell); ant.rotation.set(Math.PI / 2 - .3, 0, sd * .4); ant.position.set(sd * .06, .14, -.38); cd.add(ant);
    for (let j = 0; j < 3; j++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .14, 3), shell); leg.rotation.z = sd * 1.1; leg.position.set(sd * .08, .05, -.02 + j * .07); cd.add(leg); } }
  const [rx, ry, rz] = pt(7, 1.2); const slab = rock(.5, '#8a8580'); slab.scale.y = .45; slab.position.set(rx, ry + .42, rz); g.add(slab);
  cd.position.set(rx, ry + .66, rz); cd.scale.setScalar(1.6); cd.rotation.y = rnd() * 6; g.add(cd);
  return { g, crawdad: { x: rx, z: rz, y: ry + .66, obj: cd, t: -1 } };
}
export function buildRedSummit(scene, ground, place, rnd = rnd0) {
  const g = new THREE.Group(); scene.add(g);
  const bcol = ['#3e3a36', '#4a4440', '#34302c', '#55504a'];
  for (let k = 0; k < 70; k++) { const sd = rnd() < .5 ? -1 : 1, p = place(-30 + rnd() * 160, sd, 4.5 + rnd() * 45); const b = rock(.6 + rnd() * 1.6, bcol[k % 4]); b.position.set(p.x, ground(p.x, p.z) + .2, p.z); b.rotation.y = rnd() * 6; b.scale.y = .7 + rnd() * .5; g.add(b); }
  for (let k = 0; k < 40; k++) { const sd = rnd() < .5 ? -1 : 1, p = place(-40 + rnd() * 200, sd, 12 + rnd() * 70); const j = juniper(3.5 + rnd() * 3, rnd); j.position.set(p.x, ground(p.x, p.z), p.z); j.rotation.y = rnd() * 6; g.add(j); }
  const gg = new THREE.ConeGeometry(.25, .6, 5); gg.translate(0, .25, 0); const grass = new THREE.InstancedMesh(gg, M({ color: '#ffffff', roughness: 1 }), 500); const o = new THREE.Object3D(), col = new THREE.Color(); let gi = 0;
  for (let k = 0; k < 500; k++) { const p = place(-20 + rnd() * 130, rnd() < .5 ? -1 : 1, 3.8 + rnd() * 30); o.position.set(p.x, ground(p.x, p.z) - .05, p.z); o.scale.set(.6 + rnd() * .6, .4 + rnd() * .7, .6 + rnd() * .6); o.rotation.y = rnd() * 6; o.updateMatrix(); grass.setMatrixAt(gi, o.matrix); col.set(['#7e8a52', '#9a9a62', '#6e7e4a', '#a8a070'][Math.floor(rnd() * 4)]); grass.setColorAt(gi++, col); }
  grass.count = gi; g.add(grass);
  return {};
}

// Red Mountain finish (Michael's photos, Dec 21): the trail ends up a narrow creek bed crowded with willows, a shallow rocky creek of
// gray and brown cobbles with grassy edges, and a tall broken dark-brown rock wall on the driver's right as they finish. Tan sage
// hillside and a few junipers beyond. No camp gear and no cattails. o.at(t, d) gives the spot t meters along the trail, d meters to its right.
export function buildRedFinish(scene, o) {
  const { ground, topY, L, rnd, at } = o; const g = new THREE.Group(); g.name = 'redFinish'; scene.add(g);
  const C0 = at(L - 30, 0), cx = C0.x, cz = C0.z, cy = ground(cx, cz);   // every merged mesh here is built around this spot, so far-scenery trimming sees where it is
  const loc = (geo, x, y, z) => { geo.translate(x - cx, y - cy, z - cz); return geo; };
  const place = mm => { mm.position.set(cx, cy, cz); g.add(mm); return mm; };
  const wd = t => -4.2 + Math.sin(t * .055 + 1) * 1.1 + Math.sin(t * .19 + 2) * .4;   // the creek runs just left of the tracks, between the road and the left bank; Batch 25: it wanders more, so it reads as a creek and not a path
  // the rock wall: broken columns of dark-brown rock standing in a long jagged face, with a taller row behind
  { const geos = [], pal = ['#84604a', '#95705a', '#76584a', '#a07e64', '#6a5244', '#a8866a'], c = new THREE.Color(), dk = new THREE.Color('#3a2a20'), li = new THREE.Color('#a89a88');
    const column = (x, z, y0, h, r, tilt, base) => { let y = y0; const segs = 2 + Math.floor(rnd() * 3); let ox = 0, oz = 0;
      for (let k = 0; k < segs; k++) { const sh = h / segs * (.8 + rnd() * .4); const sides = 4 + Math.floor(rnd() * 2);
        const cg = new THREE.CylinderGeometry(r * (.82 + rnd() * .1), r, sh, sides + 2, 4); const p = cg.attributes.position, cl = [];   /* Batch 25: more faces, so the wall reads as rock and not as big flat boards */
        for (let i = 0; i < p.count; i++) { const top = p.getY(i) > sh * .45; if (top && k === segs - 1) p.setY(i, p.getY(i) + (rnd() - .5) * r * .55);   // a broken, blocky top
          p.setX(i, p.getX(i) * (1 + (rnd() - .5) * .3)); p.setZ(i, p.getZ(i) * (1 + (rnd() - .5) * .3)); }
        cg.rotateZ(tilt * (rnd() - .5)); cg.rotateX(tilt * (rnd() - .5)); cg.rotateY(rnd() * 6);
        for (let i = 0; i < p.count; i++) { c.set(base).lerp(rnd() < .4 ? new THREE.Color(pal[(Math.floor(rnd() * 6))]) : rnd() < .6 ? dk : li, rnd() * .4); const lo = 1 - (p.getY(i) + sh / 2) / sh; c.multiplyScalar(1 - lo * .18); cl.push(c.r, c.g, c.b); }
        cg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); geos.push(loc(cg.toNonIndexed(), x + ox, y + sh / 2, z + oz)); y += sh * .96; ox += (rnd() - .5) * r * .3; oz += (rnd() - .5) * r * .3; } };
    for (let t = L - 92; t < L + 34; t += 2.2 + rnd() * 1.4) { const fade = Math.min(1, (t - (L - 92)) / 22, (L + 34 - t) / 14 + .25);
      for (const [d0, hh] of [[10.5, 11], [13.5, 17]]) { const d = d0 + Math.sin(t * .07) * 1.3 + rnd() * 1.6, p = at(t, d), gy = ground(p.x, p.z);
        const h = (hh + rnd() * 7 - (rnd() < .2 ? 5 : 0)) * (.45 + .55 * fade); column(p.x, p.z, gy - 3, h + 3, 1.4 + rnd() * 1.1, .12, pal[Math.floor(rnd() * 6)]); } }
    // fallen blocks at the foot of the wall
    for (let k = 0; k < 26; k++) { const t = L - 80 + rnd() * 108, p = at(t, 8.8 + rnd() * 2.5); const b = new THREE.DodecahedronGeometry(.5 + rnd() * .9, 0); b.scale(1.2, .8, 1);
      const cl = []; c.set(pal[k % 6]); for (let i = 0; i < b.attributes.position.count; i++) cl.push(c.r, c.g, c.b); b.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); b.rotateY(rnd() * 6); geos.push(loc(b.toNonIndexed(), p.x, ground(p.x, p.z) + .2, p.z)); }
    for (const q of geos) { if (q.attributes.uv) q.deleteAttribute('uv'); }
    const m = place(new THREE.Mesh(mergeGeometries(geos, false), M({ vertexColors: true, roughness: .95, flatShading: true }))); m.castShadow = m.receiveShadow = true; m.name = 'redWall'; geos.forEach(q => q.dispose()); }
  // willows: thick on both banks, pressing in on the creek, and a thicket closing the draw ahead of where the General stops
  const wills = [], stems = [];
  const blobs = [], shr = [], wcol = ['#b4bc98', '#c2c8a6', '#a6ae8a', '#cbd0b2', '#b8c09c', '#d2d6bc'];   // silver-green, to sit with the Meshy willows
  const YNG = MD.scene('willows/willow-young'); let ymesh = null; YNG?.traverse(q => { if (q.isMesh && !ymesh) ymesh = q; });
  const young = [];   // Michael's Meshy willows (Dec 22): the young clump fills most of the creek, a few tall and wide thickets stand out
  const willow = (t, d, s, thick = false) => { const p = at(t, d), gy = ground(p.x, p.z); wills.push([p.x, p.z, s]);
    if (ymesh && Math.abs(d) < 9.5 && young.length < 120) { for (let j = 0, n = 1 + Math.floor(rnd() * 2); j < n; j++) young.push([p.x + (rnd() - .5) * s, gy - .05, p.z + (rnd() - .5) * s, .9 + s * .35 + rnd() * .3]); if (!thick) return; } else if (ymesh && Math.abs(d) < 6 && !thick) return;   // the front rows are Meshy willows (120 at most, for the frame rate); rounder clumps fill out the back rows and the thicket
    for (let j = 0, n = thick ? 3 : 2; j < n; j++) { const a = rnd() * 6.283, rr = rnd() * s * .7; const x = p.x + Math.cos(a) * rr, z = p.z + Math.sin(a) * rr; shr.push([x, ground(x, z), z, s * (1.3 + rnd() * .9), wcol[Math.floor(rnd() * wcol.length)]]); }   // Batch 19: airy willows of stems and leaf sprays in place of the green balls
    if (!ymesh && rnd() < .35) { const b = foliageMesh(rnd() < .4 ? 'leafy' : 'willow'); b.position.set(p.x, gy + s * .75, p.z); b.scale.set(s * 1.1, s * 1.15, s * 1.1); b.rotation.y = rnd() * 6; g.add(b); }
    if (thick || rnd() < .55) for (let j = 0; j < 5; j++) stems.push([p.x + (rnd() - .5) * s * 1.4, ground(p.x, p.z), p.z + (rnd() - .5) * s * 1.4, s]); };
  for (let k = 0; k < 30; k++) willow(L + 19 + rnd() * 14, (rnd() - .5) * 15, 1.2 + rnd() * 1.2, true);   // the thicket at the head of the draw
  for (let k = 0; k < 150; k++) { const t = L - 88 + rnd() * 106, right = rnd() < .5; if (Math.abs(t - L) < 4.5) continue;
    const d = right ? 4.3 + rnd() * 5.5 : wd(t) - 1.7 - rnd() * 7; willow(t, d, 1 + rnd() * 1.3); }
  if (ymesh && young.length) { const ym = ymesh.material.clone(); ym.color.setRGB(1.2, 1.38, 1.05);   // the leaves read too gray in the desert light
    const inst = new THREE.InstancedMesh(ymesh.geometry, ym, young.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3();
    young.forEach(([x, y, z, k], i) => { q.setFromEuler(new THREE.Euler((rnd() - .5) * .12, rnd() * 6, (rnd() - .5) * .12)); const wq = 1.7 + rnd() * .6; m4.compose(pp.set(x, y, z), q, sc.set(k * wq, k, k * wq)); inst.setMatrixAt(i, m4); });   // spread wider than the file so each reads as a full clump
    inst.castShadow = false; inst.receiveShadow = true; inst.computeBoundingSphere(); inst.userData.cull = 1; inst.name = 'redYoungWillows'; g.add(inst); }
  g.add(shrubs('willow', shr, rnd));
  for (const [nm, spots] of [['willows/willow-tall', [[L - 40, 6.4], [L + 23, 2.5], [L + 25, -4]]], ['willows/willow-wide', [[L - 22, -7], [L - 8, 6.4], [L + 21.5, -1]]]]) for (const [t, d] of spots) {
    const m = MD.scene(nm); if (!m) continue; const p = at(t, d); m.position.set(p.x, ground(p.x, p.z) - .05, p.z); m.rotation.y = rnd() * 6; m.scale.setScalar(.95 + rnd() * .2); m.name = nm; g.add(m); }
  { const bg = new THREE.IcosahedronGeometry(1, 2); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) { const x0 = p.getX(i), y0 = p.getY(i), z0 = p.getZ(i), k = 1 + Math.abs(Math.sin(x0 * 12.9898 + y0 * 78.233 + z0 * 37.719) * 43758.5453 % 1) * .35;   /* jitter by position, so faces that share a corner stay joined */ p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 1.15, p.getZ(i) * k); } bg.computeVertexNormals(); }
    // Batch 19: the thickets were smooth balls; now each carries a painted mass of small willow leaves, light on top and dark inside
    const leafT = canvasTex(256, 256, (c, W, H) => { const R = (() => { let q = 811; return () => (q = q * 16807 % 2147483647) / 2147483647; })(); c.fillStyle = '#9aa27a'; c.fillRect(0, 0, W, H);
      for (let k = 0; k < 2600; k++) { const x = R() * W, y = R() * H, a = R() * 6.28, l = 5 + R() * 9, t = R(); c.strokeStyle = t < .2 ? '#5e6a45' : t < .5 ? '#838f62' : t < .82 ? '#aab48a' : '#cdd3b2'; c.lineWidth = 2 + R() * 2.2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } });
    leafT.wrapS = leafT.wrapT = THREE.RepeatWrapping; leafT.repeat.set(5, 4);
    const inst = new THREE.InstancedMesh(bg, M({ color: '#ffffff', map: leafT, bumpMap: leafT, bumpScale: 2.5, roughness: 1 }), blobs.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3(), col = new THREE.Color();
    blobs.forEach(([x, y, z, r, c], k) => { q.setFromEuler(new THREE.Euler(0, rnd() * 6, 0)); m4.compose(pp.set(x, y, z), q, sc.set(r * (1 + rnd() * .3), r * (1.25 + rnd() * .6), r * (1 + rnd() * .3))); inst.setMatrixAt(k, m4); inst.setColorAt(k, col.set(c).multiplyScalar(.95 + rnd() * .2)); });
    inst.castShadow = inst.receiveShadow = true; inst.name = 'redWillows'; g.add(inst); }
  { const geos = stems.map(([x, y, z, s]) => { const sg = new THREE.CylinderGeometry(.015, .035, s * 1.9, 4); sg.rotateZ((rnd() - .5) * 1.3); sg.rotateX((rnd() - .5) * 1.3); return loc(sg, x, y + s * .7, z); });
    if (geos.length) { const m = place(new THREE.Mesh(mergeGeometries(geos, false), M({ color: '#b3aba0', roughness: 1 }))); m.castShadow = true; geos.forEach(q => q.dispose()); } }
  // the creek: a narrow ribbon of clear water over the cobbles, just left of the tracks
  if (o.waterMat) { const pos = [], uv = [], idx = []; let n = 0;
    /* Dec 27 review: the banks stair-stepped where the ground poked up through the water between its points, with a quick wiggle on each
       edge. Now each edge curves gently, and the water's level is the highest ground across its width, eased along its length, so it lies
       flat over the cobbles and meets each bank in a smooth curve */
    for (let t = L - 86; t <= L + 20; t += .75) { const fade = Math.min(1, (t - (L - 86)) / 8, (L + 20 - t) / 6), hw = (.75 + .25 * Math.sin(t * .11 + 1.7)) * fade + .05;
      const ed = [-1, 1].map(sd => wd(t) + sd * (hw + fade * (.3 * Math.sin(t * .23 + sd * 2.3) + .1 * Math.sin(t * .47 + sd * 5.1))));
      let y = -1e9; for (let k = 0; k <= 4; k++) { const p = at(t, ed[0] + (ed[1] - ed[0]) * k / 4); y = Math.max(y, topY(p.x, p.z)); }
      for (const [j, sd] of [[0, -1], [1, 1]]) { const p = at(t, ed[j]); pos.push(p.x - cx, y + .06 - cy, p.z - cz); uv.push(sd < 0 ? 0 : 1, t / 12); }
      if (n) { const a = (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
    { const ys = []; for (let k = 0; k < n; k++) ys.push(pos[k * 6 + 1]); let cur = ys.slice();   /* eased along its length, so the surface slopes evenly instead of stepping */
      for (let pass = 0; pass < 4; pass++) { const nx = cur.map((_, k) => { let s = 0, w = 0; for (let d = -5; d <= 5; d++) { const q = cur[Math.min(n - 1, Math.max(0, k + d))], ww = 6 - Math.abs(d); s += q * ww; w += ww; } return s / w; }); cur = nx.map((v, k) => Math.max(v, ys[k] - .05)); }
      for (let k = 0; k < n; k++) pos[k * 6 + 1] = pos[k * 6 + 4] = cur[k]; }
    /* Batch 25: the water had no texture coordinates, so the whole ribbon drew as the pale foam of a bank edge and read as a path; now ripples in the middle and foam only at the edges, like the other creeks */
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const wm = place(new THREE.Mesh(geo, o.waterMat)); wm.renderOrder = 2; wm.name = 'redCreekWater'; }
  // grassy banks: a mottled green carpet on both sides of the tracks, fading out up the slopes
  { const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#9c8a62'; c.fillRect(0, 0, w, h);   /* Batch 25: dry high-desert grass with dirt showing, not a green lawn */
      for (let k = 0; k < 2600; k++) { const x = rnd() * w, y = rnd() * h, r = 1 + rnd() * 5; c.fillStyle = ['#b09a6a', '#7a7c4c', '#a89868', '#8a7458', '#bca878', '#94885a'][k % 6]; c.globalAlpha = .35 + rnd() * .5; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); }
      c.globalAlpha = 1; });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const mat = M({ map: tex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, vertexColors: true, side: THREE.DoubleSide });
    for (const [d0, d1] of [[2.5, 15], [-2.5, -13]]) { const pos = [], uv = [], cl = [], idx = []; let n = 0; const S = 6;
      for (let t = L - 90; t <= L + 30; t += 1.5) { const fade = Math.min(1, (t - (L - 90)) / 18);
        for (let j = 0; j <= S; j++) { const d = d0 + (d1 - d0) * j / S, p = at(t, d); pos.push(p.x - cx, topY(p.x, p.z) + .06 - cy, p.z - cz); uv.push(d / 4, t / 4);
          const a = fade * Math.min(1, j / 1.2) * (1 - Math.max(0, (j - S + 2) / 2)); cl.push(1, 1, 1, a); }
        if (n) for (let j = 0; j < S; j++) { const a = (n - 1) * (S + 1) + j, b = a + S + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } n++; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 4)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = place(new THREE.Mesh(geo, mat)); m.receiveShadow = true; m.renderOrder = 1; m.name = 'redBanks'; } }
  // cobbles: gray and brown stones all through the bed, thick along the water, small ones between the tire tracks
  { const sg = new THREE.IcosahedronGeometry(1, 0); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * .5); sg.computeVertexNormals(); }
    const N = 1300, inst = new THREE.InstancedMesh(sg, M({ color: '#ffffff', roughness: .9, flatShading: true }), N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3(), col = new THREE.Color(); let k = 0;
    const cols = ['#8d8a85', '#6f6c68', '#9c958c', '#7a6658', '#a8a198', '#5c5754', '#8a7a6a'];
    for (let j = 0; j < N * 2 && k < N; j++) { const t = L - 86 + rnd() * 104; let d, r;
      const u = rnd(); if (u < .5) { d = wd(t) + (rnd() - .5) * 3.4; r = .12 + rnd() * .3; if (rnd() < .45) continue; }   /* Batch 25: fewer stones in the bed, so it stops reading as a paved path */ else if (u < .8) { d = 1.5 + rnd() * 3.2; r = .1 + rnd() * .28; } else if (u < .9) { d = -1.5 + rnd() * 3; r = .05 + rnd() * .06; } else { d = wd(t) - 1.8 - rnd() * 2.5; r = .2 + rnd() * .45; }
      const p = at(t, d); pp.set(p.x, topY(p.x, p.z) - r * .3, p.z); q.setFromEuler(new THREE.Euler(0, rnd() * 6, (rnd() - .5) * .3)); sc.set(r * (1 + rnd() * .5), r, r * (1 + rnd() * .3)); m4.compose(pp, q, sc); inst.setMatrixAt(k, m4);
      col.set(cols[Math.floor(rnd() * cols.length)]).multiplyScalar(.85 + rnd() * .3); inst.setColorAt(k++, col); }
    inst.count = k; inst.castShadow = true; inst.receiveShadow = true; inst.name = 'redCobbles'; g.add(inst); }
  // green grass along the water and in the gaps between the willows: plain blade tufts, no seed heads (no cattails)
  { const blade = mergeGeometries([0, 1, 2, 3, 4, 5].map(i => { const b = new THREE.ConeGeometry(.02, .3 + (i % 3) * .08, 3); b.translate(0, .14, 0); b.rotateZ(.28 + (i % 2) * .14); b.rotateY(i * 1.05); return b; }));
    const N = 1400, grass = new THREE.InstancedMesh(blade, M({ color: '#ffffff', roughness: 1 }), N), ob = new THREE.Object3D(), col = new THREE.Color(); let k = 0;
    for (let j = 0; j < N; j++) { const t = L - 86 + rnd() * 104, u = rnd(); const d = u < .5 ? wd(t) + (rnd() < .5 ? -1 : 1) * (.8 + rnd() * .9) : u < .8 ? 2.1 + rnd() * 2.8 : wd(t) - 2 - rnd() * 4;
      const p = at(t, d); ob.position.set(p.x, topY(p.x, p.z) - .02, p.z); const sc = .8 + rnd() * 1.1; ob.scale.set(sc, sc * (.8 + rnd() * .5), sc); ob.rotation.y = rnd() * 6; ob.updateMatrix(); grass.setMatrixAt(k, ob.matrix);
      grass.setColorAt(k++, col.set(['#8a8a52', '#9a9258', '#a89a62', '#b4a26c'][Math.floor(rnd() * 4)]).multiplyScalar(.85 + rnd() * .3)); }
    grass.count = k; grass.receiveShadow = true; g.add(grass); }
  // a few junipers out on the sage hillside to the left, and along the rim above the wall
  for (let k = 0; k < 14; k++) { const left = k < 10, t = L - 90 + rnd() * 130, p = at(t, left ? -(18 + rnd() * 34) : 24 + rnd() * 20); const j = juniper(3 + rnd() * 2.5, rnd); j.position.set(p.x, ground(p.x, p.z), p.z); j.rotation.y = rnd() * 6; g.add(j); }
  return { group: g, wall: true, willows: wills };
}

// Batch 3 finishes (Michael's photos, Dec 21). camp = the stop spot past the finish line: (fx, fz) ahead, (rx, rz) to the driver's right.
// Squaw: a small flat dirt clearing on the reservoir bench, a row of big angular boulders along its edge toward the water, and a
// metal fire pit ring. High Rock: a small dirt clearing just out of the canyon, a rock fire ring off to one side and the Little
// High Rock Hilton, a corrugated tin shack with a plywood door, rocks at the door and a talus pile behind. No vehicles, no logos.
function bigBoulder(s, rnd, cols = ['#5e5650', '#6a6058', '#4e4842', '#746a5e']) { const g = new THREE.DodecahedronGeometry(1, 1); const p = g.attributes.position, cl = [], c = new THREE.Color(), li = new THREE.Color('#9a9a86');
  const seed = rnd() * 100; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 + y * 1.9) * .16;
    p.setXYZ(i, x * k * 1.25, Math.max(-.55, y * k * .78), z * k); }
  g.computeVertexNormals(); const base = new THREE.Color(cols[Math.floor(rnd() * cols.length)]);
  for (let i = 0; i < p.count; i++) { c.copy(base).lerp(li, Math.max(0, p.getY(i)) * .35 * (Math.sin(p.getX(i) * 9 + seed) * .5 + .5)); c.multiplyScalar(.9 + Math.sin(i * 1.7) * .08); cl.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); const m = new THREE.Mesh(g, M({ vertexColors: true, roughness: .95, flatShading: true })); m.scale.setScalar(s); m.rotation.y = rnd() * 6; m.castShadow = m.receiveShadow = true; return m; }
function corrugatedTex(rnd) { return canvasTex(256, 256, (c, w, h) => { for (let x = 0; x < w; x++) { const v = 128 + Math.sin(x / w * Math.PI * 2 * 18) * 38; c.fillStyle = `rgb(${v * .78 | 0},${v * .8 | 0},${v * .82 | 0})`; c.fillRect(x, 0, 1, h); }
  for (let k = 0; k < 70; k++) { const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 12; const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,58,24,.75)'); gr.addColorStop(1, 'rgba(120,58,24,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(20,16,14,.9)'; c.beginPath(); c.arc(rnd() * w, rnd() * h, 1.5 + rnd() * 2.5, 0, 6.3); c.fill(); }
  for (let y = 0; y < h; y += 64) { c.fillStyle = 'rgba(60,50,44,.5)'; c.fillRect(0, y, w, 2); } }); }
function hiltonSign(rnd, x, y, z) {   // the hand-painted board over the door, copied from Michael's photos: white letters on weathered brown
  const st = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#5a3e2a'; c.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { c.fillStyle = `rgba(30,20,12,${.1 + rnd() * .2})`; c.fillRect(0, rnd() * h, w, 1); }
    c.fillStyle = '#f2efe6'; c.textAlign = 'center'; c.textBaseline = 'middle'; const tx = 'The Little High Rock Hilton'; let fs = 46; do { c.font = `bold ${fs}px "Trebuchet MS", sans-serif`; fs -= 2; } while (c.measureText(tx).width > w - 36 && fs > 20); c.fillText(tx, w / 2, h / 2 + 2); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.25, .24), M({ map: st, roughness: .9 })); sg.material.emissive = new THREE.Color(0xffffff); sg.material.emissiveMap = st; sg.material.emissiveIntensity = .28; sg.position.set(x, y, z); sg.name = 'hiltonSign'; return sg; }
function hiltonShack(rnd) { const g = new THREE.Group(); g.name = 'hiltonShack';
  const W = 3.4, D = 2.8, Hf = 2.5, Hb = 2.05, tin = corrugatedTex(rnd); tin.wrapS = tin.wrapT = THREE.RepeatWrapping;
  const wm = M({ map: tin, roughness: .7, metalness: .1 }), frame = M({ color: '#6b5a48', roughness: 1 });
  const wall = (w, h0, h1, x, z, ry) => { const geo = new THREE.BufferGeometry(); const v = [-w / 2, 0, 0, w / 2, 0, 0, w / 2, h1, 0, -w / 2, h0, 0]; geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w / 1.6, 0, w / 1.6, h1 / 2.4, 0, h0 / 2.4], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, wm); m.material.side = THREE.DoubleSide; m.position.set(x, 0, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); };
  wall(W, Hf, Hf, 0, D / 2, 0); wall(W, Hb, Hb, 0, -D / 2, Math.PI); wall(D, Hb, Hf, W / 2, 0, -Math.PI / 2); wall(D, Hf, Hb, -W / 2, 0, Math.PI / 2);
  // shed roof sloping to the back, a little overhang
  { const r = new THREE.Mesh(new THREE.BoxGeometry(W + .5, .05, D + .5), wm); const ang = Math.atan2(Hf - Hb, D); r.rotation.x = ang; r.position.set(0, (Hf + Hb) / 2 + .05, 0); r.castShadow = true; g.add(r); }
  // plywood door with strap hinges, a step of flat rocks in front
  { const dt = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#9a7e58'; c.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { c.fillStyle = `rgba(${90 + rnd() * 40 | 0},${70 + rnd() * 30 | 0},${45 + rnd() * 20 | 0},.35)`; c.fillRect(0, rnd() * h, w, 1 + rnd() * 2); }
      c.fillStyle = '#2e2a26'; for (const y of [18, 104]) c.fillRect(0, y, 40, 6); c.fillRect(48, 60, 6, 8); });
    const d = new THREE.Mesh(new THREE.PlaneGeometry(.85, 1.9), M({ map: dt, roughness: .9 })); d.position.set(-.5, .97, D / 2 + .02); g.add(d);
    for (const [x, y] of [[-.95, .95], [-.05, .95]]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.08, 1.95, .06), frame); post.position.set(x, y, D / 2 + .02); g.add(post); } }
  g.add(hiltonSign(rnd, -.2, 2.16, D / 2 + .04));
  return g; }
export function buildCampFinish(scene, o) {
  const { ground, topY, camp: c, rnd } = o; const g = new THREE.Group(); g.name = 'campFinish'; g.userData.solidParts = true; scene.add(g);
  const at = (t, d) => ({ x: c.sx + c.fx * t + c.rx * d, z: c.sz + c.fz * t + c.rz * d });
  // the dirt clearing: packed bare dirt with a scatter of pebbles, faded at the edge
  { const tex = canvasTex(256, 256, (cx, w, h) => { cx.fillStyle = '#8a7560'; cx.fillRect(0, 0, w, h);
      for (let k = 0; k < 2200; k++) { const x = rnd() * w, y = rnd() * h, r = .6 + rnd() * 2.2; cx.fillStyle = ['#7a6550', '#9a8670', '#6e5c4a', '#a8957e', '#5e5044'][k % 5]; cx.globalAlpha = .4 + rnd() * .5; cx.beginPath(); cx.arc(x, y, r, 0, 6.3); cx.fill(); }
      cx.globalAlpha = 1; const gr = cx.createRadialGradient(w / 2, h / 2, w * .32, w / 2, h / 2, w * .5); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); cx.globalCompositeOperation = 'destination-in'; cx.fillStyle = gr; cx.fillRect(0, 0, w, h); });
    const R = c.r + 3, RN = 10, SN = 36, pos = [], uv = [], idx = [];
    for (let i = 0; i <= RN; i++) for (let j = 0; j < SN; j++) { const rr = R * i / RN, a = j / SN * 6.283, x = c.x + Math.cos(a) * rr, z = c.z + Math.sin(a) * rr; pos.push(x - c.x, topY(x, z) + .05, z - c.z); uv.push(.5 + Math.cos(a) * rr / R / 2, .5 + Math.sin(a) * rr / R / 2); }
    for (let i = 0; i < RN; i++) for (let j = 0; j < SN; j++) { const a = i * SN + j, b = i * SN + (j + 1) % SN; idx.push(a, a + SN, b, b, a + SN, b + SN); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, M({ map: tex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide })); m.position.set(c.x, 0, c.z); m.renderOrder = 1; m.receiveShadow = true; m.userData.soft = true; g.add(m); }
  let fire = null, shack = null;
  if (c.kind === 'squaw') {
    // a row of big angular boulders along the edge toward the water, a few more around the far side
    // big boulders lining the whole edge of the clearing (Michael, Dec 22: "more big boulders ... lining the perimeter"), the way in left open
    const ox = c.x - c.sx, oz = c.z - c.sz, R0 = c.r + .5;
    for (let k = 0; k < 19; k++) { const a = k / 19 * 6.283 + (rnd() - .5) * .05;   /* spaced so small gaps show between them (Michael, Dec 22) */ const fa = Math.cos(a), ra = Math.sin(a); if (fa < -.8) continue;   /* behind = where the road comes in */
      const rr = R0 + (rnd() - .5) * .8, x = c.x + (c.fx * fa + c.rx * ra) * rr, z = c.z + (c.fz * fa + c.rz * ra) * rr; const sz = 1.4 + rnd() * .3;
      const b = bigBoulder(sz, rnd); b.position.set(x, ground(x, z) + sz * .3, z); g.add(b); }
    // the metal fire pit: a rusty steel ring with a lip, ash and a few charred ends inside
    const f = at(2, -7.4); fire = { x: f.x, z: f.z }; const fp = new THREE.Group(); fp.name = 'firePit';   /* Michael, Dec 22: near the boulders by the reservoir */ fp.position.set(f.x, ground(f.x, f.z), f.z);
    const steel = M({ color: '#5a3a28', roughness: .7, metalness: .55, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .34, 28, 1, true), steel); ring.position.y = .17; ring.castShadow = true; fp.add(ring);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(.64, .035, 6, 28), steel); lip.rotation.x = Math.PI / 2; lip.position.y = .34; fp.add(lip);
    const ash = new THREE.Mesh(new THREE.CircleGeometry(.6, 20), M({ color: '#3a3430', roughness: 1 })); ash.rotation.x = -Math.PI / 2; ash.position.y = .1; fp.add(ash);
    for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .5, 6), M({ color: '#1e1a16', roughness: 1 })); l.rotation.set(Math.PI / 2, 0, k * 1.2); l.position.set((rnd() - .5) * .2, .15, (rnd() - .5) * .2); fp.add(l); }
    g.add(fp); }
  else {
    // the rock fire ring, about 15 ft out from the Hilton's door
    const p = at(13, 5.5), dl = Math.hypot(c.sx - p.x, c.sz - p.z) || 1, ux = (c.sx - p.x) / dl, uz = (c.sz - p.z) / dl;   /* the Hilton, and the way out its door */
    const HM = MD.scene('scenery/high-rock-hilton'), FZ = HM ? 2.56 : 1.4, DXo = HM ? .25 : .5;   /* front wall and door offset of the Meshy shack, or the stand-in */
    const doorX = p.x + ux * FZ - uz * DXo, doorZ = p.z + uz * FZ + ux * DXo;   /* the door is left of center on the front wall */
    const f = { x: doorX + ux * 4.6, z: doorZ + uz * 4.6 }; fire = { x: f.x, z: f.z }; const fr = fireRing(false);   /* Michael, Dec 22: about 15 ft out from the Hilton door */ fr.set(false, 0); fr.group.position.set(f.x, ground(f.x, f.z), f.z); fr.group.scale.setScalar(1.1); fr.group.userData.soft = true; g.add(fr.group);
    // the Little High Rock Hilton across the clearing on the right, door toward the clearing, talus behind it
    const face = Math.atan2(c.sx - p.x, c.sz - p.z);
    let sh = null; if (HM) { sh = new THREE.Group(); sh.name = 'hiltonShack'; sh.add(HM); sh.add(hiltonSign(rnd, -.25, 2.12, 2.6)); } else sh = hiltonShack(rnd);
    sh.position.set(p.x, ground(p.x, p.z) - .05, p.z); sh.rotation.y = face; g.add(sh); shack = { x: p.x, z: p.z };
    for (let k = 0; k < 5; k++) { const sd = k % 2 ? 1 : -1, lat = 2.1 + rnd() * .6, fw = FZ - 1 + rnd() * 1;   /* loose rocks along the front corners, clear of the door (Michael, Dec 22) */
      const qx = p.x + ux * fw + uz * lat * sd, qz = p.z + uz * fw - ux * lat * sd; const r = rock(.18 + rnd() * .15, '#6a625a'); r.position.set(qx, ground(qx, qz) + .12, qz); r.userData.soft = true; g.add(r); }
    for (let k = 0; k < 34; k++) { const q = at(16 + rnd() * 9, -2 + rnd() * 18); const b = bigBoulder(.7 + rnd() * 1.4, rnd, ['#5a4438', '#6a5244', '#4a3a32', '#7a5a48']); b.position.set(q.x, ground(q.x, q.z) + .3, q.z); g.add(b); } }
  return { group: g, fire, shack };
}
// George N. Jaquith's inscription (Michael's photos, Dec 21): "GEORGE. N. JAQUITH / JULY THE. 16th 1852. / from. WIS." pecked into a smooth
// oval panel of dark red-brown rock on the canyon wall, at the foot of a tall cliff beside a squared boulder. The panel is his own close-up
// photo, so the letters are exactly as carved.
export function buildJaquith(scene, ground, o) {
  const g = new THREE.Group(); g.name = 'jaquith'; g.userData.solidParts = true; scene.add(g); const { x, z, face, rnd } = o; const y = ground(x, z);
  // the cliff it's on: a tall face of red-brown rock with lighter cracked patches
  const rockT = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#d8d2ca'; c.fillRect(0, 0, w, h);   /* mottled, cracked rock to match the photo's surface */
    for (let k = 0; k < 1800; k++) { const v = 150 + rnd() * 105 | 0; c.fillStyle = `rgba(${v},${v * .95 | 0},${v * .9 | 0},.35)`; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 9, 1 + rnd() * 5); }
    c.strokeStyle = 'rgba(70,58,50,.55)'; for (let k = 0; k < 26; k++) { c.lineWidth = .6 + rnd() * 1.6; c.beginPath(); let x = rnd() * w, y = rnd() * h; c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (rnd() - .5) * 40; y += (rnd() - .3) * 34; c.lineTo(x, y); } c.stroke(); } });
  rockT.wrapS = rockT.wrapT = THREE.RepeatWrapping; rockT.repeat.set(3, 4);
  // Batch 19: the rock right around the carving keeps the photo's shade, and fades out into the canyon's dark red-brown basalt, with a
  // broken outline, so the cliff reads as part of the canyon wall and not a pale slab standing against it. The carving itself is untouched.
  const nearC = [new THREE.Color('#97867a'), new THREE.Color('#ad9786'), new THREE.Color('#86685a')], farC = [new THREE.Color('#6e5244'), new THREE.Color('#84644e'), new THREE.Color('#5c463c')];
  const far = (lx, hy) => { const nd = Math.hypot(lx / 2.7, (hy - 2.35) / 2.3); return nd < 1.15 ? 0 : nd > 2.7 ? 1 : (t => t * t * (3 - 2 * t))((nd - 1.15) / 1.55); };
  const rockGeo = (sx, sy, sz, ox, oy, segs) => { const geo = new THREE.BoxGeometry(1, 1, 1, ...segs); const p = geo.attributes.position, cl = [], gl = [], cc = new THREE.Color(), c2 = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const lx = ox + p.getX(i) * sx, hy = oy + (p.getY(i) + .5) * sy, t = far(lx, hy), front = p.getZ(i) > .45;
      const j = t * (front ? 1 : .6); p.setX(i, p.getX(i) * (1 + (rnd() - .5) * .22 * j) - (p.getY(i) + .5) * p.getX(i) * .25 * t); p.setY(i, p.getY(i) + (p.getY(i) > .45 ? (rnd() - .5) * .16 * t : 0));
      p.setZ(i, p.getZ(i) * (front ? 1 + (rnd() - .5) * .5 * j : 1 + (rnd() - .5) * .4));
      const k = rnd() < .5 ? 1 : 2, m = rnd() * .7; cc.copy(nearC[0]).lerp(nearC[k], m); c2.copy(farC[0]).lerp(farC[k], m); cc.lerp(c2, t); cl.push(cc.r, cc.g, cc.b); gl.push(1 - t); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); geo.setAttribute('glow', new THREE.Float32BufferAttribute(gl, 1)); geo.computeVertexNormals(); return geo; };
  const cliffM = M({ map: rockT, vertexColors: true, roughness: 1, flatShading: true, emissive: '#97867a', emissiveIntensity: .22 });   /* same fill light as the photo panel near it, so the two match in shade */
  cliffM.onBeforeCompile = sh => { sh.vertexShader = 'attribute float glow;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 sampledDiffuseColor = texture2D( map, vMapUv );\ndiffuseColor *= mix( vec4( .86 ), sampledDiffuseColor, .35 + .65 * vGlow );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vGlow;'); };   /* away from the carving: no fill light and no pale speckle, like the canyon walls */
  const cliff = new THREE.Mesh(rockGeo(12, 18, 5, 0, -1.5, [12, 16, 2]), cliffM); cliff.scale.set(12, 18, 5); cliff.position.set(x, y + 9 - 1.5, z); cliff.rotation.y = face; cliff.castShadow = cliff.receiveShadow = true; cliff.translateZ(-2.5); g.add(cliff);
  // broken blocks standing out of the face around the panel, so the wall reads as fractured rock and not a slab
  for (const [lx, ly, w, h, dz] of [[-4.2, 2.4, 2.6, 4.8, .6], [4.3, 2, 2.4, 4, .5], [-1.2, 5.6, 4.2, 2.4, .45], [2.6, 5.2, 3, 2.8, .7], [-5.4, 7.5, 3.2, 5, .9], [5.2, 7, 2.8, 6, .8], [0, 9.5, 5, 4, .6], [-2.6, .4, 1.6, 1.2, .35], [2.8, .3, 1.8, 1, .3]]) {
    const b = new THREE.Mesh(rockGeo(w, h, 1.2 + dz, lx, ly - h / 2, [4, 6, 2]), cliffM); b.scale.set(w, h, 1.2 + dz); b.position.set(x, y + ly, z); b.rotation.y = face + (rnd() - .5) * .25; b.translateX(lx); b.translateZ(dz - (1.2 + dz) / 2); b.rotation.z = (rnd() - .5) * .12; b.castShadow = b.receiveShadow = true; g.add(b); }
  // the panel: his photo on the cliff face, its edges fading into the rock
  const tex = new THREE.TextureLoader().load(new URL('../models/props/jaquith.jpg', import.meta.url).href); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const am = canvasTex(256, 198, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.filter = 'blur(13px)'; c.fillStyle = '#fff';   /* an uneven, wide feather: the photo's rock fades into the cliff with no straight edge */
    const gr = c.createRadialGradient(w * .5, h * .5, 0, w * .5, h * .5, w * .5); gr.addColorStop(0, '#fff'); gr.addColorStop(.42, '#fff'); gr.addColorStop(.62, 'rgba(255,255,255,.55)'); gr.addColorStop(.86, 'rgba(255,255,255,0)');
    c.save(); c.translate(w * .5, h * .5); c.scale(1, h / w * 1.05); c.translate(-w * .5, -h * .5); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.restore();
    c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283 + rnd() * .3; c.fillStyle = `rgba(0,0,0,${.25 + rnd() * .35})`; c.beginPath(); c.ellipse(w * (.5 + Math.cos(a) * .4), h * (.5 + Math.sin(a) * .38), w * (.05 + rnd() * .06), h * (.05 + rnd() * .06), rnd() * 3, 0, 6.3); c.fill(); } }, false);
  const pm = M({ map: tex, alphaMap: am, transparent: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .22 });   /* readable when the wall is in shade */
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.24), pm); panel.position.set(x, y + 2.35, z); panel.rotation.y = face; panel.translateZ(.04); panel.userData.soft = true; g.add(panel);
  // the squared boulder beside it
  // Batch 20: it was a plain dark cube; now a fallen block of the same basalt as the walls, broken on its corners and lit like them
  const sg = (() => { const g0 = new THREE.IcosahedronGeometry(1, 1); g0.deleteAttribute('uv'); g0.deleteAttribute('normal'); return mergeVertices(g0); })(); { const p = sg.attributes.position, cl = [], cc = new THREE.Color(); for (let i = 0; i < p.count; i++) { const k = .82 + rnd() * .3;
      p.setXYZ(i, p.getX(i) * k, Math.max(-.7, p.getY(i)) * k, p.getZ(i) * k);
      cc.copy(farC[0]).lerp(rnd() < .5 ? farC[1] : farC[2], rnd() * .7); cl.push(cc.r, cc.g, cc.b); }
    sg.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); sg.computeVertexNormals(); }
  const sb = new THREE.Mesh(sg, M({ vertexColors: true, roughness: 1, flatShading: true })); sb.scale.set(1.2, 1.15, 1.05);
  sb.position.set(x, y + .95, z); sb.rotation.set(.12, face + .5, -.08); sb.translateX(-5.4); sb.translateZ(1); sb.castShadow = true; g.add(sb);
  return { x, z };
}

// Fox Mountain (Michael's photo and words, Dec 20): a normal high desert range. Red-brown two-track through tall sage toward a rimrock ridge,
// camp spots nestled in quaking aspens and mountain mahogany groves at the finish
function mahogany(h, rnd = rnd0) { return withModel(mahoganyOld(h, rnd), 'mahogany', h * 1.1); }
function mahoganyOld(h, rnd = rnd0) { const g = new THREE.Group(); const bark = M({ color: '#5e5048', roughness: 1, flatShading: true }), leaf = M({ color: '#3f5236', roughness: 1, flatShading: true }), leaf2 = M({ color: '#4c5e3e', roughness: 1, flatShading: true });
  const n = 3 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) { const a = rnd() * 6.283, tilt = .3 + rnd() * .35; const t = new THREE.Mesh(new THREE.CylinderGeometry(.06 * h / 4, .14 * h / 4, h * .7, 6), bark);
    t.position.set(Math.cos(a) * .4, h * .3, Math.sin(a) * .4); t.rotation.set(Math.sin(a) * tilt, 0, Math.cos(a) * tilt); t.castShadow = true; g.add(t); }
  const geo = new THREE.IcosahedronGeometry(1, 1); for (let k = 0; k < 9; k++) { const c = new THREE.Mesh(geo, rnd() < .5 ? leaf : leaf2); const a = rnd() * 6.283, r = rnd() * h * .35;
    c.position.set(Math.cos(a) * r, h * (.55 + rnd() * .35), Math.sin(a) * r); c.scale.set(h * (.16 + rnd() * .08), h * (.1 + rnd() * .06), h * (.16 + rnd() * .08)); c.castShadow = true; g.add(c); }
  return g; }
function campSite(rnd, lit) { const g = new THREE.Group(); const fire = fireRing(false); g.add(fire.group);
  const logM = M({ color: '#7a6450', roughness: 1, flatShading: true });
  for (const a of [.3, 2.2, 4.1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.22, .25, 2.2, 7), logM); l.rotation.set(0, a + Math.PI / 2, Math.PI / 2); l.position.set(Math.cos(a) * 2.2, .22, Math.sin(a) * 2.2); l.castShadow = true; g.add(l); }
  const pad = new THREE.Mesh(new THREE.CircleGeometry(4.5, 16), M({ color: '#8a6a4e', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); pad.rotation.x = -Math.PI / 2; pad.position.y = .04; g.add(pad);
  return { group: g, fire, lit }; }
export function buildFoxMountain(scene, ground, place, rnd = rnd0) {
  const t = new THREE.Group(); t.userData.town = 1; scene.add(t);
  const put = (o, sb, sd, off, rot = 0) => { const p = place(sb, sd, off); o.position.set(p.x, ground(p.x, p.z) - .05, p.z); o.rotation.y = p.face + rot; t.add(o); return p; };
  // mahogany groves wrapping the camp spots
  for (const [sb, sd, off] of [[40, 1, 18], [70, -1, 20], [10, -1, 28], [110, 1, 30], [-20, 1, 26]]) for (let k = 0; k < 9; k++) { const m = mahogany(3.5 + rnd() * 2.5, rnd); put(m, sb + (rnd() - .5) * 26, sd, off + (rnd() - .5) * 16, rnd() * 6); }
  // camp spots: one fire going at sunset and after dark, the others cold
  const camps = [campSite(rnd, true), campSite(rnd, false), campSite(rnd, false)];
  put(camps[0].group, 34, 1, 11); put(camps[1].group, 76, -1, 12); put(camps[2].group, 6, -1, 15);
  // tall sage crowding the two-track near the finish
  // Batch 19: the same sage bushes as along every road, in place of green egg shapes
  const sgm = sageMat(); const sage = new THREE.InstancedMesh(sageGeo(), sgm, 700); sage.customDepthMaterial = sgm.userData.depth; const o = new THREE.Object3D(), c = new THREE.Color(); let gi = 0;
  for (let k = 0; k < 700; k++) { const p = place(-30 + rnd() * 260, rnd() < .5 ? -1 : 1, 3.4 + rnd() * 30); o.position.set(p.x, ground(p.x, p.z) - .05, p.z); const s = .6 + rnd() * .8; o.scale.set(s * 1.15, s * (.85 + rnd() * .3), s * 1.15); o.rotation.y = rnd() * 6; o.updateMatrix(); sage.setMatrixAt(gi, o.matrix); c.set(['#c9cdb8', '#b8bd9c', '#d8d2b4', '#c0c4a8'][Math.floor(rnd() * 4)]); sage.setColorAt(gi++, c); }
  sage.count = gi; sage.castShadow = sage.receiveShadow = true; t.add(sage);
  // a low ridge ahead capped with dark rimrock
  const hg = new THREE.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2); { const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, Math.min(y, .78) * (1 + Math.sin(p.getX(i) * 11) * .02)); } { const fc = []; for (let i = 0; i < p.count; i++) fc.push(1, 1, 1); hg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); } shapeHill(hg, 7, '#c9bc98'); hg.computeVertexNormals(); }
  const ridge = new THREE.Mesh(hg, M({ color: '#9a9474', vertexColors: true, map: sageSlopeTex(80, 8), roughness: 1 })); ridge.receiveShadow = true; snowHill(ridge); put(ridge, -260, 1, 40); ridge.scale.set(240, 45, 120); ridge.position.y -= 4; t.add(hillClumps(ridge, 380, rnd, ['#6a7052', '#7c7e62', '#565c42'], 1.2, 2.6));
  // Batch 19: weathered grey-brown basalt in place of near-black boxes
  const rimM = M({ color: '#5e544c', roughness: 1, flatShading: true }); const up = new THREE.Vector3(0, 1, 0);
  const rims = []; for (let k = 0; k < 130; k++) { const a = rnd() * 6.283; const r = .6 + rnd() * .05; const v = new THREE.Vector3(Math.cos(a) * r * 240, .78 * 45 - 1.5, Math.sin(a) * r * 120).applyAxisAngle(up, ridge.rotation.y).add(ridge.position);
    const rr = 2 + rnd() * 2.2; const b = rock(rr, '#3a3532'); b.material = rimM; b.position.copy(v); b.scale.y = 1.2 + rnd(); b.rotation.y = rnd() * 6;
    b.position.y -= rr * .55; b.scale.x = 1 + rnd() * .9; b.scale.y = .7 + rnd() * .6; b.updateMatrix(); const gq = b.geometry.clone().applyMatrix4(b.matrix); rims.push(gq.index ? gq.toNonIndexed() : gq); b.geometry.dispose(); }
  { const rm = new THREE.Mesh(mergeGeometries(rims.map(q => { if (q.attributes.uv) q.deleteAttribute('uv'); return q; }), false), rimM); rm.castShadow = rm.receiveShadow = true; rm.name = 'foxRim'; t.add(rm); }
  return { update(time, lit) { camps[0].fire.set(lit, time); camps[1].fire.set(false, time); camps[2].fire.set(false, time); } };
}
