// Main game: screens, the run loop, driving, Barrett, pickups, wildlife, ghosts and records.
import * as THREE from 'three';
import { TITLE, TRAILS, SLOTS, WEATHER } from './config.js';
import { buildGeneral } from './general.js';
import { buildWorld, ROAD_W, canvasTex, C } from './world.js';
import * as S from './store.js';
import * as A from './audio.js';

const $ = id => document.getElementById(id);
document.title = TITLE; document.querySelectorAll('.title').forEach(e => e.textContent = TITLE);
const params = new URLSearchParams(location.search);
const TEST = params.has('test');            // used by automated screenshots

// ---------- renderer ----------
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(55, 1, .1, 16000);
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 66 : 50; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// ---------- the parts that live across runs ----------
const G = buildGeneral();
G.roofMat.opacity = .28; G.roofMat.depthWrite = false;      // see-through roof so the family and Barrett show
const barrettHome = { parent: G.barrett.parent, pos: G.barrett.position.clone(), rot: G.barrett.rotation.clone() };
const ghost = G.car.clone(true);
{ const gm = new THREE.MeshBasicMaterial({ color: '#9fd6ff', transparent: true, opacity: .28, depthWrite: false });
  ghost.traverse(o => { if (o.isMesh) { o.material = gm; o.castShadow = false; } if (o.isLight) o.visible = false; }); }

// sky dome (same look as the concept render)
const skyU = { zen: { value: C('#2f6fc0') }, hor: { value: C('#bcd0de') }, gnd: { value: C('#8a7a62') }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: C('#fff3d6') }, glow: { value: 1 } };
const skyMat = new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  vertexShader: `varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform vec3 zen,hor,gnd,sunDir,sunCol;uniform float glow;varying vec3 vD;
 void main(){vec3 d=normalize(vD);float h=d.y;vec3 c=h>0.?mix(hor,zen,pow(h,.55)):mix(hor,gnd,min(1.,-h*6.));
 float s=max(dot(d,normalize(sunDir)),0.);c+=sunCol*(pow(s,1400.)*30.*glow+pow(s,12.)*.35*glow+pow(s,3.)*.08*glow);
 gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.);}` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 16), skyMat);
const stars = (() => { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 1500; i++) { const th = Math.random() * 6.283, ph = Math.acos(1 - Math.random() * .95); p.push(Math.sin(ph) * Math.cos(th) * 11000, Math.cos(ph) * 11000, Math.sin(ph) * Math.sin(th) * 11000); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false })); })();
const dustTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,220,1)'); r.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

// ---------- state ----------
let scene = null, W = null, run = null, raf = 0, last = 0;
const app = { players: {}, driver: +localStorage.getItem('sxs-driver') || 1, trail: localStorage.getItem('sxs-trail') || TRAILS[0].id, progress: {}, bests: {}, lastWx: '' };

// ---------- screens ----------
function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('show', s.id === id); }
function toast(a, b) { const t = $('toast'); $('toT1').textContent = a; $('toT2').textContent = b || ''; t.hidden = false; t.style.animation = 'none'; t.offsetHeight; t.style.animation = ''; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 3000); }
function alertMsg(s) { const a = $('alert'); if (a.textContent !== s) a.textContent = s; clearTimeout(alertMsg.h); alertMsg.h = setTimeout(() => a.textContent = '', 1400); }
const fmt = t => { if (t == null) return '–'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };
const nameOf = slot => app.players['s' + slot]?.name || SLOTS[slot - 1].hint;

async function boot() {
  $('bootMsg').textContent = 'Starting up…';
  const mode = await S.init();
  if (mode === 'online' && !(await S.isMember())) { show('code'); return; }
  await afterJoin();
}
async function afterJoin() {
  app.players = await S.getPlayers().catch(() => ({}));
  const missing = SLOTS.some(s => !app.players['s' + s.slot]?.name);
  if (missing) { buildFamilyForm(); show('family'); return; }
  await home();
}

// family code
$('codeJoin').onclick = async () => { const v = $('codeIn').value; $('codeErr').textContent = '';
  if (S.normCode(v).length < 4) { $('codeErr').textContent = 'Use at least 4 letters or numbers.'; return; }
  $('codeJoin').disabled = true; const ok = await S.join(v); $('codeJoin').disabled = false;
  if (ok) afterJoin(); else $('codeErr').textContent = "That code doesn't match. Check with whoever made it."; };
$('codeNew').onclick = async () => { const v = $('codeIn').value; $('codeErr').textContent = '';
  if (S.normCode(v).length < 4) { $('codeErr').textContent = 'Type the code you want first, at least 4 letters or numbers, then tap this again.'; return; }
  $('codeNew').disabled = true; const r = await S.createCode(v); $('codeNew').disabled = false;
  if (r === 'ok') { toast('Family code set', 'Share it with the family'); afterJoin(); }
  else if (r === 'taken') $('codeErr').textContent = 'Your family already has a code. Type it and tap Join the family.';
  else $('codeErr').textContent = 'Something went wrong. Check the connection and try again.'; };

function buildFamilyForm() {
  $('famList').innerHTML = SLOTS.map(s => `<label class="famrow"><small>${s.hint} · ${s.look}</small><input data-slot="${s.slot}" value="${(app.players['s' + s.slot]?.name || '').replace(/"/g, '&quot;')}" placeholder="${s.hint}'s first name" maxlength="20" autocomplete="off"></label>`).join('');
}
$('famSave').onclick = async () => {
  const ins = [...document.querySelectorAll('#famList input')];
  if (ins.some(i => !i.value.trim())) { ins.find(i => !i.value.trim()).focus(); return; }
  $('famSave').disabled = true;
  for (const i of ins) { const slot = +i.dataset.slot; await S.setPlayer(slot, i.value.trim()); app.players['s' + slot] = { name: i.value.trim() }; }
  $('famSave').disabled = false; home();
};

async function home() {
  stopRun(); $('hud').hidden = true;
  $('netTag').textContent = S.mode === 'online' ? 'Family board online' : 'Offline: times stay on this phone';
  app.progress = await S.getProgress(app.driver).catch(() => ({}));
  app.bests = await S.getBests().catch(() => ({}));
  drawHome(); show('home');
  if (!scene) idleScene();
}
function unlockedCount(prog) { let n = 1; for (const t of TRAILS) { if (prog[t.id]) n++; else break; } return Math.min(n, TRAILS.length); }
function drawHome() {
  $('drivers').innerHTML = SLOTS.map(s => `<button class="tile" data-slot="${s.slot}" aria-pressed="${s.slot === app.driver}">${nameOf(s.slot)}<small>${s.look}</small></button>`).join('');
  document.querySelectorAll('#drivers .tile').forEach(b => b.onclick = async () => { app.driver = +b.dataset.slot; localStorage.setItem('sxs-driver', app.driver); app.progress = await S.getProgress(app.driver).catch(() => ({})); drawHome(); });
  const open = unlockedCount(app.progress);
  if (TRAILS.findIndex(t => t.id === app.trail) >= open) app.trail = TRAILS[open - 1].id;
  $('trails').innerHTML = TRAILS.map((t, i) => { const locked = i >= open; const mine = app.bests[`${t.id}_s${app.driver}`]?.t;
    return `<button class="trail ${locked ? 'locked' : ''}" data-id="${t.id}" aria-pressed="${t.id === app.trail}" ${locked ? 'disabled' : ''}><span><b>${t.name}</b><small>${locked ? 'Finish the trail above to open it' : (mine ? 'Your best ' + fmt(mine) : 'Not run yet')}</small></span>${locked ? '<span class="lock">Locked</span>' : ''}</button>`; }).join('');
  document.querySelectorAll('#trails .trail:not(.locked)').forEach(b => b.onclick = () => { app.trail = b.dataset.id; localStorage.setItem('sxs-trail', app.trail); drawHome(); });
  const t = TRAILS.find(t => t.id === app.trail);
  const rows = SLOTS.map(s => ({ s: s.slot, t: app.bests[`${t.id}_s${s.slot}`]?.t })).sort((a, b) => (a.t ?? 1e9) - (b.t ?? 1e9));
  $('board').innerHTML = `<div><b>${t.name}</b><span class="muted">best times</span></div>` + rows.map((r, i) => `<div><span>${i === 0 && r.t ? '★ ' : ''}${nameOf(r.s)}</span><b>${fmt(r.t)}</b></div>`).join('');
}
$('goBtn').onclick = () => { A.unlock(); startRun(TRAILS.find(t => t.id === app.trail)); };

// ---------- weather & lighting ----------
let sun, hemi, dust, puffs, puffAge, puffI = 0;
function lightScene(sc, wx) {
  const w = WEATHER[wx];
  skyU.zen.value.set(w.zen); skyU.hor.value.set(w.hor); skyU.gnd.value.set(w.gnd); skyU.sunDir.value.set(...w.sun).normalize(); skyU.sunCol.value.set(w.sunCol); skyU.glow.value = w.glow;
  sc.add(sky); sky.material = skyMat; stars.visible = !!w.night; sc.add(stars);
  sc.fog = new THREE.Fog(w.fog, w.fogN, w.fogF);
  hemi = new THREE.HemisphereLight(w.night ? 0x334466 : 0xcfe2ff, w.night ? 0x111111 : 0x8a7458, w.hemi * (w.night ? 1.2 : 1)); sc.add(hemi);
  sun = new THREE.DirectionalLight(w.sunCol, w.sunI); sun.castShadow = !w.night; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 220 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sc.add(sun, sun.target);
  sun.userData.dir = new THREE.Vector3(...w.sun).normalize();
  const night = w.night;
  G.spots.forEach((s, i) => { s.intensity = night ? [60, 60, 150, 12][i] : 0; s.castShadow = false; });
  G.barMat.emissiveIntensity = night ? 3 : 0; G.ledMat.emissiveIntensity = night ? 3 : 0; G.headMat.emissiveIntensity = night ? 3 : .05; G.tailGlow.intensity = night ? 2 : 0;
  // dust in the air
  const N = 1800, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - .5) * 90; p[i * 3 + 1] = Math.random() * 16; p[i * 3 + 2] = (Math.random() - .5) * 90; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#c9a679', size: 1, map: dustTex, transparent: true, opacity: .5 * w.dust, depthWrite: false })); dust.visible = w.dust > 0; sc.add(dust);
  // dust puffs behind the wheels
  const PN = 200, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3).fill(-9999), 3)); puffAge = new Float32Array(PN).fill(99);
  puffs = new THREE.Points(pg, new THREE.PointsMaterial({ color: night ? '#5c5144' : '#b89a72', size: 1.7, map: dustTex, transparent: true, opacity: .5, depthWrite: false })); sc.add(puffs);
}

// a gentle scene behind the menus: the General parked in Gerlach
function idleScene() {
  const sc = new THREE.Scene(); const rnd = seeded(5);
  const w = buildWorld(sc, TRAILS[0], rnd); lightScene(sc, 'sunset');
  G.seat(app.driver); sc.add(G.car); placeCar(w, 0, -6, 0);
  scene = sc; W = w; run = null; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(idleLoop);
}
let idleT = 0;
function idleLoop(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; idleT += dt;
  const cp = G.car.position; const a = idleT * .12; camera.position.set(cp.x + Math.sin(a) * 11, cp.y + 6.5, cp.z + Math.cos(a) * 11); camera.lookAt(cp.x, cp.y + 1, cp.z);
  sun.position.copy(cp).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(cp);
  renderer.render(scene, camera); if (!run) raf = requestAnimationFrame(idleLoop); }

function seeded(s) { s = s % 2147483647 || 1; return () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646); }
function disposeScene(sc) { if (!sc) return; resetBarrett(); sc.remove(G.car); sc.remove(ghost); sc.remove(sky); sc.remove(stars);
  sc.traverse(o => { if (o.geometry && !G.car.getObjectById(o.id)) o.geometry.dispose(); if (o.material && o !== sky) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map && m.map !== dustTex) m.map.dispose(); m.dispose(); }); } }); }

function placeCar(w, x, z, yaw) { const c = G.car; const y = w.ground(x, z); c.position.set(x, y, z); c.rotation.set(0, -yaw, 0); }

// ---------- the run ----------
async function startRun(trail) {
  cancelAnimationFrame(raf); disposeScene(scene);
  const wxKeys = Object.keys(WEATHER).filter(k => k !== app.lastWx); const wx = params.get('wx') || wxKeys[Math.floor(Math.random() * wxKeys.length)]; app.lastWx = wx;
  const sc = new THREE.Scene(); const w = buildWorld(sc, trail, seeded(trail.seed * 7919));
  lightScene(sc, wx); scene = sc; W = w;
  G.seat(app.driver); resetBarrett(); sc.add(G.car); placeCar(w, 0, 2, 0);
  // wildlife and pickup state are fresh for each run
  // dust devils for windy weather
  const devils = [];
  if (WEATHER[wx].wind > .5 || wx === 'midday') { const n = wx === 'midday' ? 1 : 2; for (let k = 0; k < n; k++) devils.push(makeDevil(sc, w, 400 + Math.random() * (trail.len - 600))); }
  // ghost: the family record on this trail
  let ghostRun = null, record = null;
  try { record = await S.getRecord(trail.id); } catch {}
  if ($('ghostOpt').checked) { try { const g = await S.getGhost(trail.id); if (g?.d) ghostRun = { t: g.t, slot: g.slot, s: S.unpackGhost(g.d) }; } catch {} }
  if (ghostRun) sc.add(ghost);
  run = { trail, wx, w, t: 0, x: 0, z: 2, yaw: 0, v: 0, steer: 0, slip: 0, dmg: 0, bar: 100, fuel: 100, water: 100, state: 'count', countT: 3.6, rec: [], recT: 0, ghostRun, record, devils,
    hitCool: 0, barkCool: 0, shake: 0, bob: 0, bobV: 0, s: 0, dist: 0, lost: false, jal: false, camPos: null };
  $('hud').hidden = false; show(null); $('pBar').style.width = '0%'; $('pGhost').style.display = ghostRun ? 'block' : 'none';
  $('tGhost').textContent = ghostRun ? `Ghost: ${nameOf(ghostRun.slot)} ${fmt(ghostRun.t)}` : (record ? `Record ${fmt(record.t)}` : 'No record yet');
  const tc = $('titleCard'); $('tcName').textContent = trail.name; $('tcSky').textContent = WEATHER[wx].label; tc.hidden = false; tc.style.animation = 'none'; tc.offsetHeight; tc.style.animation = '';
  setTimeout(() => tc.hidden = true, 2800);
  last = performance.now(); raf = requestAnimationFrame(loop);
}
function stopRun() { cancelAnimationFrame(raf); A.mute(); if (run) run = null; }

// ---------- input ----------
const input = { l: 0, r: 0, g: 0, b: 0 };
function bindPad(id, k) { const el = $(id); const on = e => { e.preventDefault(); input[k] = 1; el.classList.add('on'); A.unlock(); }; const off = e => { e.preventDefault(); input[k] = 0; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off); el.addEventListener('contextmenu', e => e.preventDefault()); }
bindPad('cL', 'l'); bindPad('cR', 'r'); bindPad('cG', 'g'); bindPad('cB', 'b');
$('cHorn').addEventListener('pointerdown', e => { e.preventDefault(); honk(); });
const keys = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'g', w: 'g', ArrowDown: 'b', s: 'b' };
addEventListener('keydown', e => { if (keys[e.key]) { input[keys[e.key]] = 1; e.preventDefault(); } if (e.key === 'h') honk(); if (e.key === 'Escape' && run) pause(true); });
addEventListener('keyup', e => { if (keys[e.key]) input[keys[e.key]] = 0; });
$('pauseBtn').onclick = () => pause(true);
$('pResume').onclick = () => pause(false);
$('pQuit').onclick = () => { pause(false); home(); };
function pause(v) { if (!run) return; run.paused = v; show(v ? 'pause' : null); if (v) A.mute(); last = performance.now(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && run && run.state === 'go') pause(true); });

function honk() { A.horn(); if (!run || !W) return;
  const cp = G.car.position; const jal = W.town.jal;
  if (!run.jal && Math.hypot(cp.x - jal.x, cp.z - jal.z) < 45) { run.jal = true; jal.set(1); toast("Jalisco's is open", 'You honked out front'); }
  for (const a of W.animals) if (a.kind !== 'rattlesnake' && !a.gone && Math.hypot(a.g.position.x - cp.x, a.g.position.z - cp.z) < 35) { a.state = 'flee'; a.fleeDir = Math.atan2(a.g.position.x - cp.x, -(a.g.position.z - cp.z)); }
}

// ---------- Barrett ----------
function resetBarrett() { const b = G.barrett; if (b.parent !== barrettHome.parent) barrettHome.parent.add(b); b.position.copy(barrettHome.pos); b.rotation.copy(barrettHome.rot); b.userData.fall = null; }
function barrettHopsOut() { const b = G.barrett; scene.attach(b); b.userData.fall = { vx: Math.sin(run.yaw) * run.v * .6 + Math.cos(run.yaw) * 3, vz: -Math.cos(run.yaw) * run.v * .6 + Math.sin(run.yaw) * 3, vy: 4.5, t: 0 }; }

// ---------- dust devils ----------
function makeDevil(sc, w, sAt) {
  const i = Math.min(w.PX.length - 1, w.i0 + Math.round(sAt / 2)); const side = Math.random() < .5 ? -1 : 1;
  const N = 700, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const h = Float32Array.from({ length: N }, () => Math.pow(Math.random(), 1.6) * 30), ang = Float32Array.from({ length: N }, () => Math.random() * 6.283), rr = Float32Array.from({ length: N }, () => Math.random());
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#b89770', size: 1.8, map: dustTex, transparent: true, opacity: .45, depthWrite: false })); sc.add(pts);
  return { pts, h, ang, rr, x: w.PX[i] + Math.cos(w.PH[i]) * 30 * side, z: w.PZ[i] + Math.sin(w.PH[i]) * 30 * side, dir: -side, roadI: i, t: 0 };
}

// ---------- main loop ----------
const fwd = new THREE.Vector3(), tmpV = new THREE.Vector3();
function loop(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (run && !run.paused) step(dt);
  if (run) render(dt);
  if (run) raf = requestAnimationFrame(loop);
}

function step(dt) {
  const R = run, w = W, wx = WEATHER[R.wx];
  if (R.state === 'count') { R.countT -= dt; const c = $('count'); const n = Math.ceil(R.countT - .6);
    if (R.countT > .6 && R.countT < 3.1) { c.hidden = false; c.textContent = n; } else if (R.countT <= .6 && R.countT > 0) { c.textContent = 'GO'; } else if (R.countT <= 0) { c.hidden = true; R.state = 'go'; } }
  const go = R.state === 'go';
  if (go) R.t += dt;
  // --- driving ---
  const inf = w.info(R.x, R.z); const offroad = inf.d > ROAD_W / 2 + .6;
  const overheat = R.water <= 0, empty = R.fuel <= 0;
  let maxV = 26 * (offroad ? .55 : 1) * (1 - R.dmg / 100 * .4) * (overheat ? .6 : 1) * (R.water < 25 && !overheat ? .85 : 1) * (R.fuel < 15 && !empty ? .85 : 1);
  if (empty) maxV = Math.min(maxV, 3.2);
  if (TEST && autoDrive && go) autopilot(R, inf);
  const thr = go ? input.g : 0, brk = go ? input.b : 0;
  const st = (input.r - input.l); R.steer += (st - R.steer) * Math.min(1, dt * 7);
  if (thr) R.v += 9 * dt * Math.max(0, 1 - R.v / maxV); else R.v -= (.7 + Math.abs(R.v) * .03) * dt * Math.sign(R.v);
  if (R.v > maxV) R.v -= 12 * dt;
  if (brk) { if (R.v > .5) R.v -= 22 * dt; else R.v = Math.max(-5, R.v - 6 * dt); }
  if (!thr && !brk && Math.abs(R.v) < .3) R.v = 0;
  const turn = R.steer * 1.9 * Math.min(1, Math.abs(R.v) / 5) / (1 + Math.abs(R.v) * .035) * Math.sign(R.v || 1);
  R.slip *= Math.pow(.25, dt);
  R.yaw += (turn + R.slip) * dt;
  R.yaw = Math.atan2(Math.sin(R.yaw), Math.cos(R.yaw));
  fwd.set(Math.sin(R.yaw), 0, -Math.cos(R.yaw));
  // wind gusts push the General sideways
  if (wx.wind > .5 && go) { const gust = wx.wind * (.5 + .5 * Math.sin(R.t * .8) * Math.sin(R.t * .23 + 1)); R.x += gust * 1.1 * dt; if (gust > .75) alertMsg('Gusts!'); }
  const moved = R.v * dt; R.x += fwd.x * moved; R.z += fwd.z * moved; if (go && moved > 0) R.dist += moved;
  // fuel and water
  if (go) { R.fuel = Math.max(0, R.fuel - Math.abs(moved) * (100 / 2300) * (.7 + thr * .5)); R.water = Math.max(0, R.water - (Math.abs(moved) * (100 / 3600) + dt * .15) * wx.heat); }
  if (go && empty) alertMsg('Out of fuel: find a red can'); else if (go && overheat) alertMsg('Overheating: find a white can');
  // Barrett: rough driving makes him slide toward the edge; smooth driving lets him settle
  if (go) { if (offroad && R.v > 9) R.bar -= (R.v - 9) * .55 * dt; else if (R.v < 20 && !offroad) R.bar = Math.min(100, R.bar + 1.4 * dt);
    if (Math.abs(R.steer) > .8 && R.v > 21) R.bar -= 1.2 * dt; }
  R.hitCool -= dt; R.barkCool -= dt;
  // --- rocks ---
  for (const o of w.obstacles) { const dx = R.x - o.x, dz = R.z - o.z, d = Math.hypot(dx, dz); if (d < o.r + 1.0) {
      const push = (o.r + 1.0 - d); R.x += dx / d * push; R.z += dz / d * push;
      if (R.hitCool <= 0 && Math.abs(R.v) > 3) hit(Math.abs(R.v), 'rock'); R.v *= .35; } }
  // --- wildlife ---
  for (const a of w.animals) animal(a, dt, R);
  // --- pickups ---
  for (const p of w.pickups) { if (p.taken) continue; p.g.rotation.y += dt * 1.6; p.g.position.y += Math.sin(R.t * 3 + p.x) * .002;
    if (Math.hypot(R.x - p.x, R.z - p.z) < 2) { p.taken = true; p.g.visible = false; p.ring.visible = false; A.click();
      if (p.type === 'fuel') { R.fuel = Math.min(100, R.fuel + 45); toast('Fuel', '+45%'); } else { R.water = Math.min(100, R.water + 45); toast('Water', 'Engine cooled +45%'); } } }
  // --- dust devils ---
  for (const d of R.devils) { d.t += dt; const i = d.roadI; d.x += Math.cos(w.PH[i]) * d.dir * 2.2 * dt + Math.sin(d.t * .7) * .5 * dt; d.z += Math.sin(w.PH[i]) * d.dir * 2.2 * dt;
    const dd = Math.hypot(R.x - d.x, R.z - d.z); if (dd < 9 && go) { const k = (9 - dd) / 9; R.x += (R.x - d.x) / dd * 5 * k * dt + Math.cos(R.t * 9) * 2 * k * dt; R.slip += (Math.random() - .5) * 2 * k * dt; R.bar -= 4 * k * dt; R.shake = Math.max(R.shake, .25 * k); alertMsg('Dust devil!'); } }
  // Barrett warnings and the hop-out
  if (go && R.bar < 35 && R.barkCool <= 0) { A.bark(); R.barkCool = 2.4; alertMsg('Barrett is sliding! Ease up'); }
  $('mBarrett').classList.toggle('warn', R.bar < 35); $('mFuel').classList.toggle('warn', R.fuel < 15); $('mWater').classList.toggle('warn', R.water < 15); $('mDamage').classList.toggle('warn', R.dmg > 80);
  if (go && R.bar <= 0) { R.bar = 0; R.state = 'lost'; R.lostT = 0; barrettHopsOut(); A.bark(); }
  if (R.state === 'lost') { R.lostT += dt; R.v *= Math.pow(.2, dt); if (R.lostT > 2.6 && !R.cardShown) { R.cardShown = true; endRun(false); } }
  // --- ground follow, pitch and roll ---
  const c = G.car; const y = w.ground(R.x, R.z);
  const fx = fwd.x * 1.5, fz = fwd.z * 1.5, rx = -fwd.z * .7, rz = fwd.x * .7;
  const yF = w.ground(R.x + fx, R.z + fz), yB = w.ground(R.x - fx, R.z - fz), yR = w.ground(R.x + rx, R.z + rz), yL = w.ground(R.x - rx, R.z - rz);
  const pitch = Math.atan2(yF - yB, 3), roll = Math.atan2(yR - yL, 1.4);
  const rough = offroad ? .08 : .025; R.bobV += (-R.bob * 60 - R.bobV * 8) * dt + (Math.random() - .5) * rough * Math.abs(R.v) * dt * 40; R.bob += R.bobV * dt;
  c.position.set(R.x, y + R.bob * .5, R.z);
  c.rotation.set(0, 0, 0); c.rotateY(-R.yaw); c.rotateX(pitch); c.rotateZ(-roll + R.steer * Math.min(1, R.v / 20) * .04);
  G.body.rotation.x = -Math.min(.04, Math.max(-.04, (thr - brk) * .03)); G.body.position.y = R.bob * .3;
  for (const wh of G.wheels) { wh.spin.rotation.x -= R.v * dt / .385; if (wh.front) wh.w.rotation.y = -R.steer * .45; }
  // dust puffs
  if (Math.abs(R.v) > 4) { const n = Math.min(3, Math.floor(Math.abs(R.v) / 7) + (offroad ? 2 : 0)); const pa = puffs.geometry.attributes.position;
    for (let k = 0; k < n; k++) { const s = (k % 2 ? 1 : -1) * .7; pa.setXYZ(puffI, R.x - fwd.x * 1.6 - fwd.z * s + (Math.random() - .5) * .4, y + .3, R.z - fwd.z * 1.6 + fwd.x * s + (Math.random() - .5) * .4); puffAge[puffI] = 0; puffI = (puffI + 1) % puffAge.length; } }
  { const pa = puffs.geometry.attributes.position; for (let k = 0; k < puffAge.length; k++) { if (puffAge[k] > 3) continue; puffAge[k] += dt; pa.setY(k, pa.getY(k) + dt * .6); if (puffAge[k] > 3) pa.setXYZ(k, 0, -9999, 0); } pa.needsUpdate = true; }
  // record for the ghost
  if (go) { R.recT += dt; while (R.recT >= .1) { R.recT -= .1; R.rec.push([R.x, R.z, R.yaw]); } }
  // progress and finish
  R.s = Math.max(R.s, inf.s); const L = w.finish.s;
  $('pBar').style.width = Math.min(100, Math.max(0, R.s / L * 100)) + '%';
  if (go && inf.s >= L && inf.d < ROAD_W * 2) { R.state = 'done'; endRun(true); }
  // ghost playback
  if (R.ghostRun && go) { const gs = R.ghostRun.s; const f = R.t * 10; const i = Math.min(gs.length - 1, Math.floor(f)), j = Math.min(gs.length - 1, i + 1), u = f - Math.floor(f);
    const gx = gs[i][0] + (gs[j][0] - gs[i][0]) * u, gz = gs[i][1] + (gs[j][1] - gs[i][1]) * u; let dy = gs[j][2] - gs[i][2]; if (dy > Math.PI) dy -= 6.283; if (dy < -Math.PI) dy += 6.283;
    ghost.position.set(gx, w.ground(gx, gz), gz); ghost.rotation.set(0, -(gs[i][2] + dy * u), 0);
    const gsI = w.info(gx, gz).s; $('pGhost').style.left = Math.min(100, Math.max(0, gsI / L * 100)) + '%';
    const gap = gsI - R.s; $('tGhost').textContent = `Ghost ${nameOf(R.ghostRun.slot)} ${gap > 0 ? '+' + gap.toFixed(0) + ' m ahead' : Math.abs(gap).toFixed(0) + ' m behind'}`; }
  // Barrett falling (family friendly: he hops out and sits by the trail, fine)
  const fb = G.barrett.userData.fall; if (fb) { fb.t += dt; const b = G.barrett; fb.vy -= 12 * dt; b.position.x += fb.vx * dt; b.position.z += fb.vz * dt; b.position.y += fb.vy * dt;
    const gy = w.ground(b.position.x, b.position.z) - .15; if (b.position.y < gy) { b.position.y = gy; fb.vy = 0; fb.vx *= .5; fb.vz *= .5; } b.rotation.y += dt * 2 * Math.max(0, 1 - fb.t); }
  // HUD
  if (go || R.state === 'count') { $('tTime').textContent = fmt(R.t); }
  $('tSpeed').textContent = Math.round(Math.abs(R.v) * 2.237);
  setM('mDamage', R.dmg); setM('mBarrett', R.bar); setM('mFuel', R.fuel); setM('mWater', R.water);
  A.update(Math.abs(R.v), thr, offroad, wx.wind, R.state !== 'lost' || R.lostT < 1);
  // the world dust follows the camera
  if (dust.visible) { dust.position.set(R.x, y, R.z); dust.rotation.y += dt * .3 * wx.wind; }
  for (const d of R.devils) { const p = d.pts.geometry.attributes.position; for (let k = 0; k < d.h.length; k++) { d.ang[k] += dt * (3 + 6 * (1 - d.h[k] / 30)); const r = .5 + d.h[k] * .18 + d.rr[k] * 1.2;
      p.setXYZ(k, d.x + Math.cos(d.ang[k]) * r, w.ground(d.x, d.z) + d.h[k], d.z + Math.sin(d.ang[k]) * r); } p.needsUpdate = true; }
}
function setM(id, v) { const i = $(id).firstElementChild.nextElementSibling; i.style.width = Math.max(0, Math.min(100, id === 'mDamage' ? v : v)) + '%'; }

function hit(power, what) {
  const R = run; R.hitCool = .6; R.dmg = Math.min(100, R.dmg + 2 + power * .6); R.bar -= 4 + power * 1.0; R.shake = Math.min(1, .2 + power * .03); A.thump(power / 8);
  if (power > 8) alertMsg(what === 'rock' ? 'Rock!' : 'Look out!');
}
function animal(a, dt, R) {
  if (a.gone) return; const g = a.g;
  if (a.kind === 'rattlesnake') {
    if (a.state === 'wait' && Math.hypot(R.x - a.x, R.z - a.z) < 1.6) { a.state = 'flee'; const side = Math.random() < .5 ? -1 : 1; R.slip += side * (1.2 + R.v * .06); if (R.v > 14) R.v *= .8; R.dmg = Math.min(100, R.dmg + 2); R.bar -= 4 + R.v * .4; alertMsg('Rattlesnake!'); A.thump(.6); }
    if (a.state === 'flee') { a.t += dt; g.position.x += dt * 2; g.scale.setScalar(Math.max(.01, 1 - a.t)); if (a.t > 1) { a.gone = true; g.visible = false; } }
    return; }
  const ahead = a.sAt - R.s;
  if (a.state === 'wait' && ahead < 70 && ahead > -15) { a.wait -= dt; if (a.wait <= 0) a.state = 'cross'; }
  let sp = 0, dir = a.cross;
  if (a.state === 'cross') { sp = a.speed; a.t += dt; if (a.t * sp > 38) { a.gone = true; g.visible = false; } }
  if (a.state === 'flee') { sp = a.speed * 1.8; dir = a.fleeDir; a.t += dt; if (a.t > 4) { a.gone = true; g.visible = false; } }
  if (sp) { g.position.x += Math.sin(dir) * sp * dt; g.position.z += -Math.cos(dir) * sp * dt; g.position.y = W.ground(g.position.x, g.position.z); g.rotation.y = -dir;
    const sw = Math.sin(performance.now() / 1000 * sp * 2.2) * .7; a.legs.forEach((l, i) => l.rotation.x = (i % 2 ? sw : -sw)); }
  if (a.state !== 'flee' && Math.hypot(R.x - g.position.x, R.z - g.position.z) < a.r + 1.1 && Math.abs(R.v) > 1) {
    a.state = 'flee'; a.t = 0; a.fleeDir = Math.atan2(g.position.x - R.x, -(g.position.z - R.z));       // they always run off unharmed
    if (R.hitCool <= 0) { hit(Math.abs(R.v) * (a.r > .8 ? 1 : .4), 'animal'); R.v *= .55; alertMsg(a.kind === 'cattle' ? 'Watch the cattle!' : 'Look out!'); } }
}

// ---------- camera ----------
function render(dt) {
  const R = run, c = G.car; fwd.set(Math.sin(R.yaw), 0, -Math.cos(R.yaw));
  const k = 1 + Math.min(1, Math.abs(R.v) / 26) * .3; const portrait = innerWidth < innerHeight;
  const back = (portrait ? 7 : 5.5) * k, up = (portrait ? 12.5 : 10) * k;
  tmpV.copy(c.position).addScaledVector(fwd, -back); tmpV.y += up;
  if (!R.camPos) R.camPos = tmpV.clone(); R.camPos.lerp(tmpV, 1 - Math.pow(.02, dt));
  camera.position.copy(R.camPos);
  if (R.shake > 0) { camera.position.x += (Math.random() - .5) * R.shake; camera.position.y += (Math.random() - .5) * R.shake * .5; R.shake = Math.max(0, R.shake - dt * 2); }
  const look = c.position.clone().addScaledVector(fwd, (portrait ? 9 : 7) * k); look.y += .6; camera.lookAt(look);
  sun.position.copy(c.position).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(c.position);
  renderer.render(scene, camera);
}

// ---------- end of a run ----------
async function endRun(finished) {
  const R = run; A.mute(); $('count').hidden = true;
  const t = R.trail; const slot = app.driver; const idx = TRAILS.findIndex(x => x.id === t.id);
  $('fAgain').onclick = () => { A.unlock(); startRun(t); };
  $('fHome').onclick = () => home();
  $('fUnlock').hidden = true;
  if (!finished) {
    $('fKind').textContent = 'RUN OVER'; $('fName').textContent = 'Barrett hopped out!'; $('fTime').textContent = fmt(R.t);
    $('fNote').textContent = "He's fine and sitting by the trail. Ease off over the rough stuff and he'll ride all the way.";
    setTimeout(() => show('card'), 200); return;
  }
  const time = R.t;
  $('fKind').textContent = 'TRAIL COMPLETE'; $('fName').textContent = t.name; $('fTime').textContent = fmt(time);
  let note = '';
  const myBest = app.bests[`${t.id}_s${slot}`]?.t;
  const rec = R.record;
  try {
    if (!myBest || time < myBest) { await S.setBest(t.id, slot, time); app.bests[`${t.id}_s${slot}`] = { t: time }; note = myBest ? `New personal best by ${(myBest - time).toFixed(2)} s.` : 'First finish on this trail.'; }
    else note = `Your best is ${fmt(myBest)}.`;
    if (!rec || time < rec.t) { await S.setRecord(t.id, slot, time); if (R.rec.length) await S.setGhost(t.id, slot, time, S.packGhost(R.rec)); note = `New family record! ${note}`; }
    else note += ` Family record: ${nameOf(rec.slot)} ${fmt(rec.t)}.`;
    if (!app.progress[t.id]) { await S.markDone(slot, t.id); app.progress[t.id] = true; const next = TRAILS[idx + 1];
      if (next) { $('fUnlock').hidden = false; $('fUnlock').textContent = `Unlocked: ${next.name}`; app.trail = next.id; localStorage.setItem('sxs-trail', next.id); } }
  } catch (e) { console.warn(e); note += ' (Saved on this phone; the family board will catch up.)'; }
  $('fNote').textContent = note.trim();
  setTimeout(() => show('card'), 600);
}

// ---------- test hooks (only with ?test) ----------
let autoDrive = false;
function autopilot(R, inf) { const w = W; const i = Math.min(w.PX.length - 1, inf.i + 8); const want = Math.atan2(w.PX[i] - R.x, -(w.PZ[i] - R.z));
  let d = want - R.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); input.l = d < -.03 ? 1 : 0; input.r = d > .03 ? 1 : 0; input.g = 1; input.b = 0; }
if (TEST) { window.__game = { set auto(v) { autoDrive = v; }, sim(sec) { for (let i = 0; i < sec * 20 && run && !run.paused; i++) step(.05); if (run) run.camPos = null; }, app, get run() { return run; }, startRun: id => startRun(TRAILS.find(t => t.id === id) || TRAILS[0]), input, home, endRun, S }; }

boot().catch(e => { console.error(e); $('bootMsg').textContent = 'Something went wrong loading the game. Pull down to reload.'; });
