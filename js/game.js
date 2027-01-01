// Main game: screens, the run loop, driving, Barrett, pickups, wildlife, ghosts and records.
import * as THREE from 'three';
import { BDAYS, NEWS, TITLE, TRAILS, BASE_TRAILS, SLOTS, WEATHER, BADGES, CACHES, HEXES, VERSION } from './config.js?v=20261227-0955';
import { BSET, RING_FIELD, RING_NAME, SPOTS } from './badgeset.js?v=20261227-0955';
import { buildGeneral, upgradeGeneral, LOOKS as RLOOKS } from './general.js?v=20261227-0955';
import * as NAT from './nature.js?v=20261227-0955';
import * as M3 from './models.js?v=20261227-0955';
import * as MO from './motion.js?v=20261227-0955';
import * as FAR from './far.js?v=20261227-0955';
import { buildWorld, ROAD_W, canvasTex, C, makeHexToken, makeAnimal, twinkle, finStoneBoys, swapRig } from './world.js?v=20261227-0955';
import * as S from './store.js?v=20261227-0955';
import { seasonOf, SEASON_WX, holidaysOn, HOLIDAYS, SEASONS, buildHolidays, stepHolidays, decorateGeneral } from './holidays.js?v=20261227-0955';
import { buildSchool, buildWish, rabbitStep, buildBirthday, buildTennisBall, buildJackalope, buildNevadaFlags } from './eggs.js?v=20261227-0955';
import * as A from './audio.js?v=20261227-0955';
import { licenseFront, licenseBack } from './license.js?v=20261227-0955';
import { inApp, appInfo, haptic, setAppIcon } from './native.js?v=20261227-0955';
import * as BR from './brand.js?v=20261227-0955';

const $ = id => document.getElementById(id);
$('verTag').textContent = 'Version ' + VERSION;
// What's new by day: version numbers carry the UTC release time, so an evening release still lands on its own Pacific day; one heading per day
function newsDays() { const days = [], year = d => d.toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric' });
  for (const n of NEWS) { const m = /^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)$/.exec(n.v === 'current' ? VERSION : n.v); let day = n.v;
    if (m) { const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])); day = d.toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', month: 'long', day: 'numeric' }) + (year(d) === year(new Date()) ? '' : ', ' + year(d)); }
    if (days.at(-1)?.day === day) days.at(-1).items.push(...n.items); else days.push({ day, items: [...n.items] }); }
  return days; }
$('newsOn').onclick = () => { $('newsList').innerHTML = newsDays().map(n => `<div class="news"><h3 class="lbl">${esc(n.day)}</h3><ul>${n.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join(''); show('newsScreen'); $('newsScreen').scrollTop = 0; };
$('newsBack').onclick = () => show('home');
document.title = TITLE; document.querySelectorAll('.title').forEach(e => e.textContent = TITLE);
const params = new URLSearchParams(location.search);
const TEST = params.has('test');            // used by automated screenshots
/* smoothness (Dec 26, round 2): the soft shadow look-up took 16 samples of the shadow map for every pixel that can be in shade, and
   Michael's speed check showed that look-up, not drawing the shadow map, was the cost. SH4 takes 4 samples blended smoothly instead.
   Side by side at phone size the shadows look the same, so it's on; ?sh16 on a test brings the old look-up back to compare. */
const SH4 = !(TEST && params.has('sh16')) && localStorage.getItem('sxs-sh4') !== '0';
if (SH4) { const C = THREE.ShaderChunk, a = C.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = C.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  if (a > 0 && b > a) C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize; vec2 uv = shadowCoord.xy * shadowMapSize - 0.5; vec2 f = fract( uv ); uv = ( floor( uv ) + 0.5 ) * texelSize;
			shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( texelSize.x, 0.0 ), shadowCoord.z ), f.x ),
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, texelSize.y ), shadowCoord.z ), texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ), f.x ), f.y );
		` + C.shadowmap_pars_fragment.slice(b); }
// ---------- no page zoom (Michael, Dec 20: the page zoomed in mid-run and pushed the pedals off screen) ----------
// Safari ignores user-scalable=no. Steering with one thumb while holding gas with the other looks like a pinch to it, so block every zoom gesture,
// and if the page does end up zoomed, snap it back.
{ const stop = e => e.preventDefault(), opt = { passive: false };
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, stop, opt);
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, opt);
  let lastEnd = 0; document.addEventListener('touchend', e => { const now = e.timeStamp, tag = e.target?.tagName; if (now - lastEnd < 320 && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') e.preventDefault(); lastEnd = now; }, opt);
  document.addEventListener('dblclick', stop, opt);
  const vp = document.querySelector('meta[name=viewport]'), base = vp?.content || '';
  const unzoom = () => { const v = window.visualViewport; if (!vp || !v || v.scale <= 1.01) return; vp.content = base.replace('initial-scale=1', 'initial-scale=1.0001'); setTimeout(() => { vp.content = base; window.scrollTo(0, 0); }, 60); };
  // last resort: if the page is still zoomed, a full-screen button that reloads it (a run in progress pauses first)
  const stuck = () => { const v = window.visualViewport; if (!v || v.scale <= 1.01 || document.getElementById('unzoomFix')) return; if (run && run.state === 'go' && !run.paused) pause(true);
    const d = document.createElement('button'); d.id = 'unzoomFix'; d.textContent = 'The screen zoomed in. Tap anywhere to fix it.'; d.style.cssText = 'position:fixed;inset:0;z-index:99;background:rgba(12,10,8,.86);color:#fff;font:700 22px system-ui;border:0;padding:30px;touch-action:none';
    d.onclick = () => location.reload(); document.body.appendChild(d); };
  window.visualViewport?.addEventListener('resize', () => { setTimeout(unzoom, 120); setTimeout(stuck, 900); }); }

// ---------- renderer ----------
const stage = $('stage');
// edge smoothing can be switched off from Test drive to compare on the phone (it can only change when the game reloads); noaa: test pictures
const renderer = new THREE.WebGLRenderer({ antialias: !((TEST && params.has('noaa')) || localStorage.getItem('sxs-noaa') === '1'), powerPreference: 'high-performance' });
const BASE_PR = Math.min(devicePixelRatio, 1.5);   /* Michael's pick C (Dec 26): the 3D picture draws at 1.5x, 44% fewer dots than 2x for smoother driving; menus, the dash and the license cards are page text and pictures and stay full sharp */
/* the step-down starts from 1.5x and never goes below 1.3x, the softest look Michael was shown (the last notch also halves shadow detail) */
const prAt = lv => Math.max(Math.min(BASE_PR, 1.3), BASE_PR * QL[lv]);
renderer.setPixelRatio(BASE_PR);
// Steady frames on a warm phone (Dec 25: 24 frames a second on Squaw, 27 on Granite, phone hot): while driving, if frames run long for two
// seconds the picture steps down a notch (fewer pixels; at the last notch softer shadow detail); once it holds 60 for 8 seconds it tries one notch
// back up. A step waits 4 s before the next, and a notch that fails right after going up stays down for 30 s, so it never flickers.
const QL = [1, .87, .75, .65];
const QG = { lv: 0, acc: 0, n: 0, hold: 0, good: 0, bad: 0, block: 0, up: 0 };
// the dash's look without the costly page effects (Dec 26); FX.old puts the old effects and the old per-frame writes back, for the Speed check
const FX = { old: false, pw: 0 };
// Speed check (Michael's phone, Dec 26): one change at a time at Granite's slow spot, frames a second, main-thread time, draws and triangles
const SPD = { on: false, hold: false, auto: false, every: 1, fr: 0, acc: null };
function setQ(lv) { QG.lv = lv; renderer.setPixelRatio(prAt(lv)); if (run) run.qLow = Math.max(run.qLow || 0, lv);
  if (sun) { const m = lv >= QL.length - 1 ? 1024 : 2048; if (sun.shadow.mapSize.x !== m) { sun.shadow.mapSize.set(m, m); sun.shadow.map?.dispose(); sun.shadow.map = null; } } resize(); }
function qTick(ms) { if (ms > 250 || SPD.on) return;   // one hitch (a notification, coming back to the game) never counts
  QG.acc += ms; QG.n++; QG.hold -= ms; if (QG.n < 45) return; const avg = QG.acc / QG.n; QG.acc = 0; QG.n = 0; if (QG.hold > 0) return;
  if (avg > 19.5) { QG.good = 0; if (++QG.bad >= 2 && QG.lv < QL.length - 1) { if (performance.now() - QG.up < 6000) QG.block = performance.now() + 30000; setQ(QG.lv + 1); QG.hold = 4000; QG.bad = 0; } }
  else { QG.bad = 0; if (avg < 17.6 && ++QG.good >= 8 && QG.lv > 0 && performance.now() > QG.block) { setQ(QG.lv - 1); QG.hold = 4000; QG.good = 0; QG.up = performance.now(); } } }
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
/* shadow-only stand-ins (Dec 26): shown just while the shadow map is drawn, so the picture itself never draws them */
{ const sm = renderer.shadowMap, base = sm.render.bind(sm); sm.render = (...a) => { const sc = a[1], U = sc.userData;   /* shadow-only copies: shown just while shadows are drawn */
    if (U.soGen !== NAT.SO.gen) { U.soGen = NAT.SO.gen; const L = U.so = []; sc.traverse(o => { if (o.userData.shadowOnly) L.push(o); }); }
    const L = U.so; for (const o of L) o.visible = true; try { base(...a); } finally { for (const o of L) o.visible = false; } }; }
stage.appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(55, 1, .1, 16000);
let curLift = -1, dashPx = 0;
let baseFov = 66; const dustScaleU = { value: 400 };
// iPhone Home Screen app (WebKit bug 313800): the page can come up shorter than the screen, sitting at the top with an unpainted band
// below it. The home bar is then already outside the page, so the dash, tabs and Start sit flush on the page's own bottom instead of
// floating a safe-area height above it. Where the page fills the screen (Safari, or phones without the bug) nothing changes.
let GAP = 0;
// Home Screen app only: a tap correction measured by the button check, kept with the page size it was measured at.
// It is used only while the page is that same size, and never in Safari (Michael, Dec 25: the buttons feel off in the Home Screen app, menus too)
const isHomeApp = () => !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches);
let FIX = null;
function readFix() { FIX = null; try { const f = JSON.parse(localStorage.getItem('sxs-touchfix') || 'null'); if (f && isHomeApp() && Math.abs(innerWidth - f.w) <= 2 && Math.abs(innerHeight - f.h) <= 2) FIX = f; } catch {} }
// The Home Screen app can open with the page shorter than the screen by the height of the status bar (a WebKit bug), leaving an empty strip
// under the tabs. When the gap matches the status bar, ask for a page that tall (html taller by the top inset) and measure again: if the page
// grows to the screen, keep it; if it doesn't within half a second, or the gap comes back later, put it back and lay out flush in the short page.
// It tries again each time the app comes back. Safari in the browser never gets it. (Michael's button check, Dec 25: page 894 on a 956 screen.)
const STRIP = { state: 'off', at: 0 };
const safeTop = () => { if (TEST && window.__safeTop != null) return window.__safeTop; const p = document.getElementById('saProbe'); return p ? Math.round(parseFloat(getComputedStyle(p).paddingTop) || 0) : 0; };
function fillGap() { let g = 0; const sa = navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
  if (sa && screen.width && screen.height) { const sh = innerWidth < innerHeight ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height); g = Math.round(sh - innerHeight); if (g < 8 || g > 160) g = 0; }
  { const el = document.documentElement;
    if (sa && innerWidth < innerHeight) {
      if (STRIP.state === 'trying' || STRIP.state === 'on') { if (!g) STRIP.state = 'on'; else if (STRIP.state === 'on' || performance.now() - STRIP.at > 500) { STRIP.state = 'no'; el.classList.remove('fillstrip'); } }
      else if (g && STRIP.state === 'off' && Math.abs(g - safeTop()) <= 6) { STRIP.state = 'trying'; STRIP.at = performance.now(); el.classList.add('fillstrip'); setTimeout(resize, 150); setTimeout(resize, 700); }
    } else if (STRIP.state !== 'off') { STRIP.state = 'off'; el.classList.remove('fillstrip'); } }
  GAP = g; const st = document.documentElement.style; document.documentElement.classList.toggle('shortpage', g > 0); if (g) st.setProperty('--sab', '0px'); else st.removeProperty('--sab'); }
// The Home Screen app can also end up with the page taller than the document and everything drawn 62 points above its real place, so taps land
// on whatever sits higher up (Michael, Dec 25 3:36 PM: page 956, document 894, visual viewport top -62). Keep the document as tall as the page,
// put the page back whenever it shifts, and if a shift stays, the game's own taps follow the live amount (never a saved one). Safari is left alone.
let SHIFT = 0; const SHLOG = [];
function shLog(what) { const vv = window.visualViewport; const e = `${new Date().toTimeString().slice(0, 8)} ${what}: page ${innerHeight} doc ${document.documentElement.clientHeight} top ${vv ? Math.round(vv.offsetTop) : '-'} scroll ${Math.round(scrollY)} gap ${GAP}`;
  if (SHLOG[0] && SHLOG[0].slice(9) === e.slice(9)) return; SHLOG.unshift(e); SHLOG.length = Math.min(SHLOG.length, 5); }
function realign(why) { if (!isHomeApp()) { SHIFT = 0; return; } const el = document.documentElement, vv = window.visualViewport, off = () => (vv ? Math.round(vv.offsetTop) : 0) || 0;
  el.style.height = innerHeight + 'px';
  if (off() || Math.round(scrollY)) { shLog(why + ', shifted'); scrollTo(0, 0); el.scrollTop = 0; document.body.scrollTop = 0; void el.offsetHeight;
    requestAnimationFrame(() => { SHIFT = off(); shLog(SHIFT ? 'still shifted, taps follow it' : 'put back'); }); }
  else { SHIFT = 0; shLog(why); } }
for (const [t, o] of [['scroll', window], ['scroll', window.visualViewport], ['focusout', document], ['change', document]]) o?.addEventListener(t, e => { if (t === 'scroll' && e.target !== document && e.target !== window && e.target !== window.visualViewport) return; if (isHomeApp()) setTimeout(() => realign(t === 'scroll' ? 'page moved' : 'menu closed'), 60); }, { passive: true, capture: true });
function resize() { try { if (run) run.pausedDrawn = false; } catch {}   /* resize also runs during start-up, before run exists */ fillGap(); readFix(); realign('size'); const w = innerWidth, h = innerHeight; curLift = -1; dashPx = 0; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = baseFov = w < h ? 66 : 50; camera.updateProjectionMatrix(); dustScaleU.value = renderer.domElement.height / (2 * Math.tan(baseFov * Math.PI / 360)); }
// if the phone takes the graphics away (short of memory), say so plainly with a way back, instead of a frozen picture (Dec 25)
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); if (document.getElementById('gfxLost')) return;
  const d = document.createElement('div'); d.id = 'gfxLost'; d.className = 'gfxlost'; d.innerHTML = '<div><b>The picture stopped</b><p>The phone ran short of memory for the game. Your driver, times and badges are safe.</p><button class="btn primary big">Back to the menu</button></div>';
  d.querySelector('button').onclick = () => location.reload(); document.body.appendChild(d); });
renderer.domElement.addEventListener('webglcontextrestored', () => location.reload());
addEventListener('resize', resize); addEventListener('pageshow', () => setTimeout(resize, 50)); addEventListener('orientationchange', () => setTimeout(resize, 400));
// the short page on the Home Screen app comes and goes (after switching apps, rotating): measure again whenever the app comes back or the page changes size
document.addEventListener('visibilitychange', () => { if (!document.hidden) { realign('back to the app'); if (STRIP.state === 'no') STRIP.state = 'off'; setTimeout(resize, 120); setTimeout(resize, 700); } }); window.visualViewport?.addEventListener('resize', () => setTimeout(resize, 60)); resize();

// ---------- the parts that live across runs ----------
const G = buildGeneral();
G.roofMat.opacity = .28; G.roofMat.depthWrite = false;      // see-through roof so the family and Barrett show
const barrettHome = { parent: G.barrett.parent, pos: G.barrett.position.clone(), rot: G.barrett.rotation.clone() };
const ghost = G.car.clone(true);
const ghostMat = new THREE.MeshStandardMaterial({ color: '#cfeaff', emissive: '#4a9ad6', emissiveIntensity: .45, roughness: .4, transparent: true, opacity: .34, depthWrite: false });
// the ghost: a see-through General that only replays its run
ghost.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; } if (o.isLight) o.visible = false; });
// the Meshy General and Barrett: swapped in once their files have loaded (the hand-built ones stay if they don't)
const RIDER_FILE = { 1: 'riders/michael', 2: 'riders/irene', 3: 'riders/payton', 4: 'riders/landon' };
// (Batch 24: Barrett and the riders are the moving models when they loaded: js/motion.js turns their heads and leans them)
function useModels() { if (G.meshy || !M3.has('general')) return; const dr = M3.rig('moving/barrett'); if (!G.upgrade(M3.get('general'), dr ? dr.root : M3.mesh('barrett'), dr)) return; if (dr) MO.animate(dr, 'dog');
  if (Object.values(RIDER_FILE).every(n => M3.has(n))) G.setRiders((slot, h, seat) => { const r = M3.rig(RIDER_FILE[slot].replace('riders/', 'riders/moving/'), h); if (r) { MO.animate(r, 'rider', { seat, driver: seat === 'driver' }); return r.root; } return M3.mesh(RIDER_FILE[slot], h); });
  ghost.clear(); for (const ch of G.car.children) ghost.add(ch.clone(true)); ghost.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; } if (o.isLight) o.visible = false; if (o.isSprite) o.visible = false; }); }
M3.ready.then(useModels);
M3.ready.then(() => M3.need('props/cooler')).then(() => G.cooler(M3.mesh('props/cooler'))).catch(() => {});   /* the family's cooler in the bed (Dec 27) */

// sky dome (same look as the concept render)
const skyU = { zen: { value: C('#2f6fc0') }, hor: { value: C('#bcd0de') }, gnd: { value: C('#8a7a62') }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: C('#fff3d6') }, glow: { value: 1 },
  mid: { value: C('#ffffff') }, midAmt: { value: 0 }, cloud: { value: 0 }, cover: { value: 0 }, cloudCol: { value: C('#ffffff') }, cloudLit: { value: C('#ffffff') }, gold: { value: 0 } };
const skyMat = new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  vertexShader: `varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform vec3 zen,hor,gnd,sunDir,sunCol,mid,cloudCol,cloudLit;uniform float glow,midAmt,cloud,cover,gold;varying vec3 vD;
 float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float a=.5,v=0.;for(int k=0;k<5;k++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
 void main(){vec3 d=normalize(vD);float h=d.y;vec3 sd=normalize(sunDir);vec3 c=h>0.?mix(hor,zen,pow(h,midAmt>0.?.36:.55)):mix(hor,gnd,min(1.,-h*6.));
 float s=max(dot(d,sd),1e-6);
 if(h>0.){float hb=(h-.14)/.11;c=mix(c,mid,midAmt*exp(-hb*hb)*(.55+.45*s*s));}
 c+=sunCol*(pow(s,1400.)*30.*glow+pow(s,12.)*.35*glow+pow(s,3.)*.08*glow);
 if(gold>0.){vec3 hd=normalize(vec3(d.x,.0001,d.z)),hz=normalize(vec3(sd.x,.0001,sd.z));float az=max(dot(hd,hz),0.);
  float band=exp(-max(h,0.)*8.)*(.3+.7*pow(az,3.));c+=mix(vec3(1.,.5,.22),sunCol,.45)*band*.5*gold;
  c+=sunCol*pow(s,60.)*.9*gold;c=mix(c,c*vec3(1.04,.9,1.08),gold*.35*(1.-az)*smoothstep(0.,.3,h));}
 if(cloud>0.&&h>.005){vec2 uv=d.xz/(h+.06)*.9;float n=fbm(uv*vec2(.55,2.2)+vec2(3.,1.));
  float den=smoothstep(.44-cover,.64-cover,n)*cloud*smoothstep(.005,.06,h)*(1.-smoothstep(.35,.7,h));
  float lit=clamp(pow(s,2.5)*1.6+.25*(1.-smoothstep(0.,.25,h))+gold*pow(s,5.)*1.4,0.,1.);
  vec3 cc=mix(cloudCol,cloudLit,lit)+cloudLit*gold*pow(s,10.)*.7;c=mix(c,cc,min(1.,den*1.25));}
 gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.);}` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 16), skyMat);
// the sky and the stars travel with the camera. Far from the middle of the map (the Welcome Home meadows) part of the dome
// ended up past the camera's far limit and went black behind the clouds, leaving a pink wedge of sky in one corner (Batch 11).
sky.frustumCulled = false; sky.onBeforeRender = (r, s, cam) => { sky.position.copy(cam.position); sky.updateMatrixWorld(); };
const stars = (() => { const g = new THREE.BufferGeometry(), p = []; for (let i = 0; i < 1500; i++) { const th = Math.random() * 6.283, ph = Math.acos(1 - Math.random() * .95); p.push(Math.sin(ph) * Math.cos(th) * 11000, Math.cos(ph) * 11000, Math.sin(ph) * Math.sin(th) * 11000); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const st = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false })); st.frustumCulled = false; st.onBeforeRender = (r, s, cam) => { st.position.copy(cam.position); st.updateMatrixWorld(); }; return st; })();
const dustTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,220,1)'); r.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

// ---------- state ----------
let scene = null, W = null, run = null, raf = 0, last = 0;
// the last run opens once a driver has finished every other one; its badge shows only once someone has it
const allDone = prog => TRAILS.every(t => prog?.[t.id]);
// The last run shows only to a driver who has unlocked it for real. Test drive used to list it to anyone who turned it on;
// now it shows there only for that driver, or for Michael (driver 1), who tests it.
const farOpen = () => allDone(app.progress) || (S.sandbox && (app.driver === 1 || allDone(app.realProgress)));
const LIST = () => farOpen() ? [...TRAILS, FAR.T, ...(app.badges?.[FAR.BADGE.id] ? [FAR.RANCH] : [])] : TRAILS;
const BL = () => farOpen() ? [...BADGES, FAR.BADGE, FAR.SPOT, FAR.FAITH] : BADGES;
const WARP = 3.4;
const app = { cup: {}, challenges: [], caches: {}, hexes: {}, hexLocks: {}, ghostPick: localStorage.getItem('sxs-ghost') || 'record', beaten: [], badges: {}, allBadges: {}, players: {}, driver: +localStorage.getItem('sxs-driver') || 1, me: +localStorage.getItem('sxs-me') || 0, trail: localStorage.getItem('sxs-trail') || TRAILS[0].id, progress: {}, bests: {}, lastWx: '', nextWx: {} };

// ---------- screens ----------
function show(id) { if (id !== 'badgeScreen') { const bd = document.getElementById('badgeDetail'); if (bd && typeof cardShow === 'function') cardShow(bd, false); } { const wp = document.getElementById('wildPage'); if (wp && !wp.hidden && typeof cardShow === 'function') cardShow(wp, false); } if (id === 'home' || id === 'family' || id === 'code') { window.__booted = true; const bf = document.getElementById('bootFail'); if (bf) { bf.hidden = true; bf.style.display = 'none'; } }   // the start-up safety net in index.html stands down
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('show', s.id === id); document.body.classList.toggle('on-home', id === 'home'); }
function tab(name) { document.querySelectorAll('#tabbar .tab').forEach(b => { b.classList.toggle('on', b.dataset.tab === name); b.setAttribute('aria-selected', b.dataset.tab === name); });
  document.querySelectorAll('#home .tabpane').forEach(p => p.hidden = p.dataset.pane !== name); $('home').scrollTop = 0; if (name === 'family') drawPostcards(); }
document.querySelectorAll('#tabbar .tab').forEach(b => b.onclick = () => tab(b.dataset.tab));
function aurrera() { A.aurrera(); let el = $('aurrera'); if (!el) { el = document.createElement('div'); el.id = 'aurrera'; el.innerHTML = 'Aurrera!<small>Forward!</small>'; document.body.appendChild(el); }   // the boost's word flashes big and gold (Batch 17)
  el.classList.remove('on'); el.offsetHeight; el.classList.add('on'); }
function toast(a, b) { if (run?.tut) return; const t = $('toast'); $('earnMini').hidden = $('flatMini').hidden = true; $('toT1').textContent = a; $('toT2').textContent = b || ''; $('toHex').innerHTML = BR.bannerPic(a, b, ICON) || BR.mark(); $('toHex').classList.toggle('pic', !$('toHex').querySelector('.bmark')); t.hidden = false; t.style.animation = 'none'; t.offsetHeight; t.style.animation = ''; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 3000); }
async function award(id) { if (BX[id]) return earn(id); const slot = app.driver; if (app.badges[id] || run?.tut) return; app.badges[id] = Date.now(); haptic('success');
  const b = [...BADGES, FAR.BADGE, FAR.SPOT, FAR.FAITH].find(x => x.id === id); await saveBadges();
  app.allBadges['s' + slot] = app.badges; await brCheckClaim();
  if (b) { badgeToast(b); A.badge(); } }
// ---------- Batch 23: the locked badge set, with bronze, silver and gold ----------
// Each badge keeps its level beside the badges as lv_<id>, a count as n_<id>, or one mark per trail or kind (fe_granite and so on).
// Badges earned before Batch 23 carry over: an old single badge that became a level counts as bronze.
const NEEDLE = { id: 'needle', ring: 3, name: 'Thread the Needle', secret: true, d: 'M8.80 5.60L8.80 6.90L15.20 6.90L15.20 5.60ZM2.10 3.70L2 5.70L2.84 7.75L2.44 7.90L2.38 8.04L1.50 7.60L1.70 8.60L2.51 9.01L2.55 9.26L1.81 11.55L1.09 11.72L-1.45 11.43L-2.53 12.18L-2.58 12.29L-2.57 12.60L-3.20 13.10L-3 14L-2.53 13.71L-2.48 15.11L-2.40 15.25L-2.40 17L-2.05 20.70L-1.15 20.70L-1.45 16.70L-1.08 15.35L1.30 15.58L1.74 15.41L2 17.10L2.05 20.70L2.95 20.70L2.95 17.10L3.06 14.87L3.18 14.74L3.30 13.49L3.91 10.17L5.31 10.16L5.37 10.07L5.52 9.20L5.48 9.11L4.10 7.89L4.50 6.10L5.25 4.70L4.70 4.40L3.85 6L3.49 7.44L2.90 6L3.80 4.90L3.40 4.50L2.70 5.20L2.75 3.70ZM20.51 7.44L20.15 6L19.30 4.40L18.75 4.70L19.50 6.10L19.90 7.89L18.52 9.11L18.48 9.21L18.63 10.07L18.69 10.16L20.09 10.17L20.70 13.49L20.82 14.74L20.94 14.87L21.05 17.10L21.05 20.70L21.95 20.70L22 17.10L22.26 15.41L22.70 15.58L25.08 15.35L25.45 16.70L25.15 20.70L26.05 20.70L26.40 17L26.40 15.25L26.48 15.11L26.53 13.71L27 14L27.20 13.10L26.57 12.60L26.58 12.29L26.53 12.18L25.45 11.43L22.91 11.72L22.19 11.55L21.45 9.26L21.49 9.01L22.30 8.60L22.50 7.60L21.62 8.04L21.56 7.90L21.16 7.75L22 5.70L21.90 3.70L21.25 3.70L21.30 5.20L20.60 4.50L20.20 4.90L21.10 6ZM7.10 13.60L7.94 15.70L6.43 15.70L6.29 15.76L6.21 15.88L6.20 20.55L6.31 20.76L6.45 20.80L8.25 20.80L8.43 20.73L8.50 20.55L8.50 18.34L9.16 17.93L10.10 18.60L13.90 18.60L14.84 17.93L15.50 18.34L15.50 20.55L15.57 20.73L15.75 20.80L17.55 20.80L17.76 20.69L17.80 20.55L17.79 15.88L17.71 15.76L17.57 15.70L16.06 15.70L16.90 13.60L16.40 12.10L16.27 12.10L15.60 8L15.60 7.20L8.40 7.20L8.40 8L7.73 12.10L7.60 12.10ZM15.37 12.10L13.57 12.10L13.40 10.90L10.60 10.90L10.43 12.10L8.63 12.10L9.28 8.10L14.72 8.10ZM8.50 17.16L8.50 17.10L8.52 17.15ZM15.50 17.10L15.50 17.16L15.48 17.15ZM10.30 14.30L10.10 15.40L8.50 14.90L7.90 13.50ZM16.10 13.50L15.50 14.90L13.90 15.40L13.70 14.30ZM13.10 16.20L13.10 17L10.90 17L10.90 16.20Z' };
const SECRETS8 = [{"id": "artzaina", "ring": 6, "name": "Artzaina", "secret": true, "d": "M10.05 -3.30L9.74 -3.30L9.49 -3.13L9.38 -2.85L9.44 -2.55L16.58 5.98L16.47 6.30L16.45 6.55L16.47 6.80L16.58 7.11L15.57 9.84L13.17 10.64L13 10.60L8.67 10.62L8.48 10.75L8.24 11.05L7.86 11.12L7.59 11.31L4.79 14.21L4.61 14.49L4.55 14.83L4.63 15.16L4.71 15.30L6.81 17.23L6.72 19.41L6.76 19.62L6.97 19.78L7.90 19.80L7.90 22.60L6.98 22.61L2.62 23.79L0.27 25.41L0.22 25.48L0.24 25.55L0.33 25.60L23.53 25.59L23.58 25.48L23.51 25.40L18.99 23.60L14.52 22.60L13.60 22.60L13.60 19.80L14.63 19.78L14.84 19.62L14.88 19.41L14.61 12.73L14.53 12.50L14.35 12.25L16.60 11.50L16.76 11.43L17.02 11.22L17.19 10.93L18.10 8.45L17.59 7.84L17.84 7.85L18.11 7.80L19.39 9.33L19.35 9.66L19.45 10.02L19.63 10.27L19.94 10.48L20.18 10.54L20.42 10.54L20.66 10.48L20.88 10.35L21.05 10.18L21.18 9.96L21.24 9.72L21.24 9.48L21.15 9.18L20.97 8.93L20.61 8.70L20.19 8.66L18.91 7.13L19.03 6.80L19.04 6.38L18.95 6.05L18.73 5.69L18.47 5.47L18.09 5.29L17.75 5.25L17.38 5.30L10.30 -3.14ZM11.30 22.60L10.20 22.60L10.20 19.80L11.30 19.80ZM6.62 14.76L6.92 14.45L6.90 15.01ZM10.85 3.34L10.62 3.31L10.47 3.40L10.15 4.31L9.46 4.48L8.66 4.77L7.98 5.12L7.59 5.41L7.32 5.72L7.21 5.92L7.15 6.12L7.18 6.40L7.34 6.66L7.74 6.94L8.17 7.10L8.52 7.17L9.51 7.25L10.63 7.16L11.52 6.98L12.54 6.63L13.36 6.18L13.80 5.79L13.99 5.48L14.06 5.19L13.98 4.91L13.78 4.67L13.33 4.40L12.68 4.23L11.90 4.15L10.82 4.20L11 3.64L10.97 3.47ZM12.78 7.37L12.58 6.89L11.57 7.27L10.45 7.49L9.56 7.52L8.80 7.45L8.75 7.77L8.77 8.17L8.86 8.56L8.96 8.81L9.17 9.15L9.45 9.44L9.78 9.68L10.14 9.84L10.53 9.93L10.93 9.95L11.33 9.88L11.71 9.74L12.05 9.53L12.34 9.25L12.58 8.93L12.74 8.56L12.83 8.17L12.85 7.77Z"}, {"id": "hordago", "ring": 6, "name": "Hordago", "secret": true, "d": "M11.40 10.18L11.27 9.84L11.04 9.61L10.76 9.55L10.60 9.60L10.46 9.69L10.26 9.97L10.18 10.34L10.23 10.73L10.39 11.04L10.56 11.19L10.76 11.25L10.96 11.22L11.14 11.11L11.29 10.92L11.39 10.67L11.42 10.46ZM13.77 10.07L13.61 9.76L13.36 9.58L13.08 9.57L12.82 9.73L12.63 10.07L12.58 10.46L12.66 10.83L12.86 11.11L13.04 11.22L13.24 11.25L13.44 11.19L13.61 11.04L13.74 10.83L13.81 10.57L13.82 10.34ZM16.96 4.54L16.80 4.23L16.60 4.05L16.36 3.94L16.10 3.90L7.90 3.90L7.64 3.94L7.48 4.01L7.33 4.10L7.15 4.30L7.04 4.54L7 4.80L7 18.80L7.02 18.98L7.11 19.22L7.20 19.37L7.40 19.55L7.64 19.66L7.90 19.70L16.10 19.70L16.36 19.66L16.52 19.59L16.67 19.50L16.85 19.30L16.96 19.06L17 18.80L17 4.80ZM15.10 15.70L14.07 14.40L13.08 15.70L13 15.70L12 14.40L11.01 15.70L10.93 15.70L9.93 14.40L8.94 15.70L8.90 15.70L8.90 10.50L8.96 9.90L9.14 9.31L9.42 8.78L9.67 8.46L9.96 8.17L10.45 7.82L11 7.56L11.60 7.43L12.20 7.41L12.80 7.51L13.37 7.72L13.89 8.04L14.33 8.46L14.68 8.95L14.94 9.50L15.04 9.90L15.09 10.30ZM8.90 5.22L9.68 6L8.90 6.78L8.12 6ZM15.10 16.92L15.88 17.70L15.10 18.48L14.32 17.70ZM12.57 12.54L12.42 12.23L12.19 12.04L11.92 12.01L11.67 12.13L11.48 12.40L11.40 12.80L11.46 13.15L11.63 13.43L11.81 13.56L12 13.60L12.19 13.56L12.33 13.47L12.48 13.29L12.57 13.06L12.60 12.80ZM-0.67 7.56L-0.89 7.84L-0.97 8.09L-0.98 8.35L-0.91 8.61L4.79 21.40L4.93 21.62L5.13 21.79L5.37 21.90L5.63 21.93L5.89 21.88L9.35 20.35L7.78 20.34L7.28 20.22L6.94 20.02L6.68 19.76L6.48 19.42L6.37 19.07L6.35 4.80L6.41 4.36L-0.45 7.42ZM24.98 8.26L24.95 8L24.84 7.76L24.67 7.56L24.53 7.46L17.59 4.36L17.65 4.80L17.63 19.07L17.52 19.42L17.32 19.76L17.06 20.02L16.72 20.22L16.22 20.34L14.65 20.35L18.11 21.88L18.37 21.93L18.63 21.90L18.87 21.79L19.07 21.62L19.21 21.40L24.91 8.61Z"}, {"id": "zazpiak", "ring": 6, "name": "Zazpiak Bat", "secret": true, "d": "M10.79 -0.80L10.79 0.60L12 1.30L13.21 0.60L13.21 -0.80L12 -1.50ZM1.17 3.83L1.17 5.23L2.38 5.93L3.60 5.23L3.60 3.83L2.38 3.13ZM13.17 9.83L13.25 9.24L13.22 8.36L13.10 7.78L12.79 6.95L12.33 6.20L11.72 5.56L11.25 5.20L10.47 4.78L9.91 4.59L9.04 4.45L8.16 4.48L7.30 4.68L6.49 5.04L6 5.37L5.46 5.86L5.21 6.22L5.08 6.48L4.95 6.89L4.91 7.32L4.95 7.75L5.08 8.17L5.28 8.55L5.56 8.88L5.89 9.16L6.28 9.36L6.69 9.49L6.98 9.53L7.27 9.53L7.69 9.46L8.23 9.23L9.04 8.59L9.46 8.37L10.06 8.20L10.53 8.19L11.14 8.31L11.57 8.50L11.95 8.78L12.27 9.12L12.58 9.66L12.72 10.10L12.76 10.58L12.70 11.11L13.02 10.40ZM-1.20 15.64L0.01 16.34L1.22 15.64L1.22 14.24L0.01 13.54L-1.20 14.24ZM9.34 10.98L8.45 10.95L7.87 11.03L7.30 11.18L6.49 11.55L5.77 12.06L5.17 12.71L4.70 13.46L4.48 14L4.28 14.86L4.24 15.45L4.32 16.33L4.48 16.90L4.84 17.71L5.36 18.43L5.89 18.92L6.41 19.17L6.83 19.27L7.27 19.28L7.69 19.21L8.10 19.06L8.47 18.83L8.78 18.54L9.03 18.18L9.21 17.79L9.33 17.22L9.31 16.79L9.26 16.51L9.03 15.97L8.39 15.16L8.11 14.60L7.99 13.98L8 13.52L8.07 13.20L8.23 12.77L8.48 12.37L8.80 12.03L9.18 11.76L9.60 11.56L10.06 11.46L10.53 11.44L10.91 11.50L10.20 11.18ZM5.45 22.58L5.45 23.98L6.66 24.68L7.88 23.98L7.88 22.58L6.66 21.88ZM20.40 5.23L21.62 5.93L22.83 5.23L22.83 3.83L21.62 3.13L20.40 3.83ZM14.66 13.42L15.25 13.46L16.13 13.37L16.98 13.11L17.76 12.70L18.23 12.34L18.83 11.69L19.30 10.94L19.52 10.40L19.68 9.83L19.76 8.95L19.72 8.36L19.52 7.50L19.16 6.69L18.64 5.97L18.11 5.48L17.59 5.23L17.17 5.13L16.73 5.12L16.31 5.19L15.90 5.34L15.53 5.57L15.22 5.86L14.97 6.22L14.79 6.61L14.69 7.03L14.67 7.32L14.74 7.89L14.97 8.43L15.61 9.24L15.89 9.80L15.97 10.11L16.02 10.57L15.93 11.20L15.77 11.63L15.52 12.03L15.20 12.37L14.82 12.64L14.40 12.84L13.94 12.94L13.47 12.96L13.09 12.90L13.80 13.22ZM22.78 14.24L22.78 15.64L23.99 16.34L25.20 15.64L25.20 14.24L23.99 13.54ZM10.78 14.86L10.75 15.75L10.83 16.33L10.98 16.90L11.35 17.71L11.86 18.43L12.51 19.03L13.26 19.50L13.80 19.72L14.66 19.92L15.25 19.96L16.13 19.88L16.70 19.72L17.51 19.36L18.23 18.84L18.72 18.31L18.97 17.79L19.07 17.37L19.08 16.93L19.01 16.51L18.86 16.10L18.63 15.73L18.34 15.42L17.98 15.17L17.59 14.99L17.02 14.87L16.73 14.87L16.31 14.94L15.77 15.17L14.96 15.81L14.40 16.09L14.09 16.17L13.63 16.22L13 16.13L12.57 15.97L12.17 15.72L11.83 15.40L11.56 15.02L11.36 14.60L11.26 14.14L11.24 13.67L11.30 13.29L10.98 14ZM16.12 23.98L17.34 24.68L18.55 23.98L18.55 22.58L17.34 21.88L16.12 22.58Z"}, {"id": "since99", "ring": 5, "name": "Since ’99", "secret": true, "d": "M13.70 0.12L13.98 -0.11L14.15 -0.37L14.25 -0.66L14.27 -0.98L14.21 -1.28L14.07 -1.57L13.87 -1.80L13.61 -1.98L13.23 -2.09L12.76 -2.06L12.34 -1.85L12 -1.50L11.72 -1.80L11.53 -1.94L11.31 -2.04L11.01 -2.10L10.77 -2.09L10.47 -2.01L10.26 -1.90L10.02 -1.69L9.85 -1.43L9.73 -1.06L9.73 -0.74L9.85 -0.37L10.02 -0.11L10.30 0.13L11.52 1.47L11.21 1.47L11.21 4.11L10.04 4.27L9.40 4.42L8.15 4.84L7.55 5.11L6.41 5.77L5.37 6.57L4.89 7.02L4.02 8.01L3.29 9.10L2.98 9.68L2.71 10.28L2.29 11.53L2.03 12.82L1.94 14.13L1.96 14.79L2.14 16.09L2.29 16.73L2.48 17.36L2.98 18.58L3.64 19.72L4.02 20.25L4.89 21.24L5.37 21.69L6.41 22.49L6.97 22.84L7.55 23.15L8.77 23.65L9.40 23.84L10.69 24.10L11.34 24.17L12.66 24.17L13.96 23.99L14.60 23.84L15.85 23.42L16.45 23.15L17.59 22.49L18.12 22.11L18.63 21.69L19.56 20.76L20.36 19.72L20.71 19.16L21.02 18.58L21.52 17.36L21.86 16.09L21.97 15.44L22.04 14.79L22.04 13.47L21.86 12.17L21.71 11.53L21.52 10.90L21.02 9.68L20.36 8.54L19.69 7.65L21.86 5.48L20.42 4.04L18.23 6.24L17.59 5.77L17.03 5.42L15.85 4.84L14.60 4.42L13.96 4.27L12.79 4.11L12.79 1.47L12.48 1.47ZM20.59 15.84L20.29 16.95L19.85 18L19.58 18.51L18.95 19.46L18.58 19.90L17.77 20.71L16.87 21.41L16.38 21.71L15.87 21.98L14.82 22.42L13.71 22.72L13.14 22.81L12.57 22.87L11.43 22.87L10.29 22.72L9.73 22.59L9.18 22.42L8.13 21.98L7.62 21.71L6.67 21.08L6.23 20.71L5.42 19.90L4.72 19L4.42 18.51L3.91 17.48L3.71 16.95L3.54 16.40L3.32 15.27L3.24 14.13L3.26 13.56L3.41 12.42L3.54 11.86L3.71 11.31L4.15 10.26L4.42 9.75L5.05 8.80L5.81 7.94L6.23 7.55L7.13 6.85L7.62 6.55L8.65 6.04L9.18 5.84L10.29 5.54L10.86 5.45L12 5.37L12.57 5.39L13.71 5.54L14.27 5.67L14.82 5.84L15.87 6.28L16.38 6.55L17.33 7.18L18.19 7.94L18.58 8.36L19.28 9.26L19.58 9.75L20.09 10.78L20.29 11.31L20.59 12.42L20.68 12.99L20.76 14.13L20.74 14.70ZM10.89 12.28L10.80 11.98L10.61 11.83L10.46 11.82L10.32 11.87L10.16 12.10L10.12 12.87L10.15 13.49L10.26 13.74L10.41 13.84L10.57 13.85L10.70 13.80L10.80 13.70L10.86 13.55ZM15.64 12.28L15.55 11.98L15.36 11.83L15.21 11.82L15.08 11.87L14.92 12.10L14.87 12.87L14.90 13.49L15.01 13.74L15.17 13.84L15.32 13.85L15.45 13.80L15.55 13.70L15.62 13.55ZM19.80 12.04L19.65 11.53L19.25 10.56L19 10.09L18.41 9.21L17.71 8.42L17.33 8.06L16.92 7.72L16.04 7.13L15.57 6.88L14.60 6.48L14.09 6.33L13.05 6.12L12 6.05L11.47 6.07L10.95 6.12L9.91 6.33L9.40 6.48L8.43 6.88L7.51 7.41L7.08 7.72L6.29 8.42L5.93 8.80L5.59 9.21L5 10.09L4.54 11.04L4.35 11.53L4.20 12.04L3.99 13.08L3.92 14.13L3.94 14.66L3.99 15.18L4.20 16.22L4.54 17.22L4.75 17.70L5 18.17L5.59 19.05L5.93 19.46L6.67 20.20L7.51 20.85L7.96 21.13L8.43 21.38L9.40 21.78L9.91 21.93L10.95 22.14L11.47 22.19L12.53 22.19L13.58 22.05L14.09 21.93L14.60 21.78L15.57 21.38L16.49 20.85L16.92 20.54L17.33 20.20L18.07 19.46L18.41 19.05L19 18.17L19.46 17.22L19.65 16.73L19.80 16.22L20.01 15.18L20.06 14.66L20.06 13.60L20.01 13.08ZM6.27 16.32L6.56 16.13L6.93 16.07L7.30 16.13L7.59 16.32L7.79 16.62L7.85 17L7.78 17.36L7.59 17.66L7.29 17.86L6.93 17.92L6.56 17.86L6.27 17.66L6.07 17.36L6.01 17L6.07 16.62ZM8.69 17.03L8.49 16.56L8.44 16.29L8.43 15.62L8.46 15.53L8.55 15.49L10.12 15.50L10.19 15.59L10.20 15.96L10.26 16.20L10.44 16.37L10.63 16.37L10.80 16.25L10.89 16.03L10.90 14.87L10.85 14.83L10.58 15.01L10.30 15.11L9.77 15.13L9.33 15.01L9.14 14.91L8.97 14.79L8.67 14.45L8.47 14.03L8.36 13.53L8.34 13.26L8.36 11.88L8.49 11.38L8.61 11.17L8.94 10.80L9.14 10.65L9.62 10.44L9.89 10.37L10.50 10.32L11.07 10.36L11.57 10.51L11.98 10.76L12.31 11.10L12.52 11.54L12.59 11.80L12.67 12.59L12.68 16.01L12.62 16.56L12.54 16.80L12.28 17.23L11.89 17.58L11.41 17.81L10.84 17.93L10.22 17.93L9.68 17.81L9.22 17.58L9.01 17.42ZM13.44 17.03L13.24 16.56L13.19 16.29L13.18 15.62L13.21 15.53L13.30 15.49L14.87 15.50L14.94 15.59L14.95 15.96L15.02 16.20L15.19 16.37L15.38 16.37L15.55 16.25L15.64 16.03L15.65 14.87L15.61 14.83L15.33 15.01L15.05 15.11L14.52 15.13L14.09 15.01L13.89 14.91L13.72 14.79L13.42 14.45L13.22 14.03L13.15 13.79L13.09 13.26L13.11 11.88L13.25 11.38L13.36 11.17L13.69 10.80L13.89 10.65L14.37 10.44L14.65 10.37L15.25 10.32L15.83 10.36L16.32 10.51L16.74 10.76L17.06 11.10L17.28 11.54L17.34 11.80L17.42 12.59L17.43 16.01L17.42 16.29L17.29 16.80L17.03 17.23L16.64 17.58L16.16 17.81L15.59 17.93L14.98 17.93L14.43 17.81L13.97 17.58L13.76 17.42Z"}, {"id": "plim", "ring": 5, "name": "PLIM", "secret": true, "d": "M25.69 3.85L25.77 3.82L25.80 3.74L25.80 3.06L25.75 2.96L24.16 2.94L23.79 2.41L23.35 2.03L22.82 1.77L22.40 1.67L22.10 1.65L21.67 1.69L21.24 1.82L20.85 2.03L20.61 2.21L20.31 2.53L20.08 2.90L19.93 3.31L19.86 3.73L19.88 3.82L19.96 3.85ZM-1.06 9.27L0.38 8.98L0.93 7.07L1.02 7L1.35 7L1.35 8.70L0.92 8.70L0.77 9.16L0.65 9.31L0.53 9.39L-0.51 9.59L-0.97 10.21L-1.01 10.38L-1.07 12.20L4.87 12.20L4.81 10.38L4.77 10.21L4.69 10.06L4.31 9.59L3.41 9.43L3.18 9.33L3.01 9.12L2.88 8.70L2.45 8.70L2.45 7L2.78 7L2.87 7.09L3.42 8.98L4.86 9.27L4.95 9.25L5.01 9.18L4.45 6.80L4.33 4.52L4.34 4.04L4.26 3.52L4.09 3.04L3.84 2.61L3.51 2.24L2.99 1.87L2.54 1.69L2.07 1.61L1.73 1.61L1.26 1.69L0.81 1.87L0.40 2.14L0.05 2.49L-0.22 2.90L-0.42 3.36L-0.53 3.86L-0.65 6.80L-1.15 8.88L-1.15 9.25ZM12.39 9.27L13.83 8.98L14.38 7.07L14.47 7L14.80 7L14.80 8.70L14.37 8.70L14.22 9.16L14.13 9.28L13.98 9.39L12.94 9.59L12.48 10.21L12.44 10.38L12.38 12.20L18.32 12.20L18.26 10.38L18.22 10.21L18.14 10.06L17.76 9.59L16.86 9.43L16.63 9.33L16.46 9.12L16.33 8.70L15.90 8.70L15.90 7L16.23 7L16.32 7.09L16.87 8.98L18.31 9.27L18.40 9.25L18.46 9.18L17.90 6.80L17.78 4.52L17.79 4.04L17.71 3.52L17.54 3.04L17.29 2.61L16.96 2.24L16.44 1.87L15.99 1.69L15.52 1.61L15.18 1.61L14.71 1.69L14.26 1.87L13.85 2.14L13.50 2.49L13.23 2.90L13.03 3.36L12.92 3.86L12.80 6.80L12.30 8.88L12.30 9.25ZM6.50 4.46L6.73 4.30L6.70 4.70L6.74 5.12L6.85 5.52L7.03 5.89L7.36 6.32L7.57 6.49L7.90 6.68L7.90 8.70L7.20 8.70L6.92 8.78L5.86 10.06L5.78 10.21L5.74 10.38L5.68 12.20L11.62 12.20L11.56 10.38L11.52 10.21L11.44 10.06L10.38 8.78L10.10 8.70L9.40 8.70L9.40 6.68L9.73 6.49L10.03 6.22L10.27 5.89L10.40 5.65L10.53 5.26L10.58 4.98L10.60 4.56L10.54 4.18L10.75 4.31L10.87 4.24L11.04 3.05L11.02 2.96L10.24 1.81L8.05 1.71L6.47 2.61L6.36 4.33L6.39 4.42ZM20.15 4.70L20.17 4.98L20.25 5.39L20.48 5.89L20.81 6.32L21.02 6.49L21.35 6.68L21.35 8.70L20.65 8.70L20.37 8.78L19.31 10.06L19.23 10.21L19.19 10.38L19.13 12.20L25.07 12.20L25.01 10.38L24.97 10.21L24.89 10.06L23.83 8.78L23.55 8.70L22.85 8.70L22.85 6.68L23.18 6.49L23.48 6.22L23.72 5.89L23.85 5.65L23.95 5.39L24.03 4.98L24.05 4.56L24.01 4.25L20.19 4.25ZM4.06 15.83L3.91 15.26L3.63 14.76L3.26 14.38L2.79 14.13L2.44 14.03L2.06 14L-0.16 14L-0.26 14.05L-0.29 21.08L-0.24 21.18L1.30 21.20L1.40 21.15L1.43 18.44L2.33 18.41L2.68 18.35L3.01 18.23L3.43 17.94L3.76 17.55L3.98 17.05L4.08 16.46ZM2.34 16.63L2.21 16.89L2.01 17.04L1.85 17.09L1.43 17.08L1.43 15.47L1.93 15.48L2.08 15.56L2.21 15.68L2.30 15.84L2.36 16.05L2.37 16.42ZM6.67 21.12L6.78 21.20L10.52 21.20L10.59 21.18L10.64 21.11L10.64 19.86L10.58 19.76L8.42 19.74L8.37 19.70L8.37 14.12L8.34 14.05L8.28 14L6.78 14L6.71 14.02L6.66 14.09ZM14.51 21.14L14.62 21.20L16.08 21.20L16.16 21.18L16.20 21.11L16.20 14.12L16.18 14.05L16.11 14L14.62 14L14.54 14.02L14.50 14.09ZM22.96 14.06L22.12 15.59L21.20 14.02L19.67 14L19.55 14.08L19.54 21.08L19.62 21.19L21.13 21.20L21.24 21.12L21.27 16.61L22.11 17.98L22.89 16.64L22.94 16.63L22.97 21.15L23.07 21.20L24.53 21.20L24.65 21.12L24.65 14.09L24.61 14.02L24.53 14L23.10 14Z"}, {"id": "joe", "ring": 5, "name": "Grandad Joe’s Brand", "secret": true, "d": "M3.51 4.47L4.82 4.45L5.12 4.35L5.37 4.16L5.60 3.81L5.69 3.40L5.60 2.99L5.37 2.64L5.12 2.45L4.82 2.34L3.36 2.33L2.35 2.44L1.52 2.83L0.99 3.14L0.51 3.48L-0.02 3.95L-0.70 4.63L-1.04 5.03L-1.35 5.49L-1.59 5.95L-1.74 6.38L-1.87 7.27L-1.87 9.31L-1.80 10.02L-1.60 10.72L-1.24 11.39L-0.69 12.09L0.25 13.02L1.02 13.60L1.68 13.97L2.35 14.29L3.46 14.40L17.88 14.40L18.20 14.36L18.39 14.28L18.57 14.16L18.78 13.93L18.91 13.64L18.96 13.33L18.91 13.02L18.83 12.82L18.71 12.65L18.48 12.44L18.20 12.30L17.99 12.26L3.51 12.25L2.94 12.20L2.17 11.78L1.66 11.40L0.98 10.73L0.62 10.31L0.40 9.92L0.31 9.63L0.28 9.24L0.27 7.60L0.31 7.09L0.42 6.73L0.67 6.34L1.16 5.80L1.76 5.24L2.28 4.87L2.93 4.53ZM18.22 0.75L20.13 2.49L20.60 3L20.99 3.51L21.50 4.29L21.97 5.09L22.61 6.41L23.11 7.73L23.44 9.01L23.71 10.62L23.75 12.47L23.69 13.47L23.29 15.60L22.87 16.90L22.31 18.22L21.58 19.55L20.88 20.59L20.25 21.36L18.89 22.80L18.18 23.70L18.03 23.98L17.96 24.39L18.02 24.70L18.11 24.89L18.24 25.06L18.48 25.26L18.67 25.35L18.98 25.42L19.39 25.36L19.76 25.14L20.52 24.20L22.09 22.52L22.60 21.90L23.03 21.27L23.93 19.76L24.38 18.87L24.76 17.97L25.10 17.05L25.37 16.16L25.52 15.50L25.82 13.77L25.90 12.49L25.89 11.05L25.84 10.37L25.55 8.60L25.33 7.67L24.95 6.47L24.46 5.27L24.01 4.35L23.34 3.17L22.49 1.92L21.96 1.30L21.35 0.66L19.67 -0.81L19.28 -0.97L18.97 -0.99L18.57 -0.87L18.24 -0.61L18.04 -0.25L17.99 0.17L18.06 0.48Z", "burn": 1}, {"id": "howl", "ring": 5, "name": "Howl at the Moon", "secret": true, "d": "M23.43 8.57L23.23 7.56L22.90 6.58L22.69 6.11L22.44 5.65L21.87 4.79L21.19 4.01L20.41 3.33L19.99 3.03L19.09 2.51L18.62 2.30L17.64 1.97L16.63 1.77L15.60 1.70L14.57 1.77L14.06 1.85L13.56 1.97L12.58 2.30L11.65 2.76L11.21 3.03L10.39 3.66L9.66 4.39L9.33 4.79L8.76 5.65L8.27 6.67L10.52 5.61L12.23 5.12L15.72 2.01L15.96 1.85L16.30 1.78L16.65 1.83L17.33 2.07L17.49 2.17L17.66 2.34L17.81 2.65L17.84 3.03L17.39 4.24L18.17 3.91L18.48 3.91L18.73 3.99L18.99 4.17L19.13 4.36L19.39 4.84L19.46 5.21L19.38 5.54L19.18 5.83L16.39 8.57L16.17 9.75L17 12.33L17.05 12.61L16.48 17.45L17.14 17.35L18.14 17.08L19.09 16.69L19.55 16.44L19.99 16.17L20.81 15.54L21.19 15.19L21.87 14.41L22.44 13.55L22.69 13.09L22.90 12.62L23.23 11.64L23.35 11.14L23.48 10.12L23.50 9.60ZM3.03 20.50L1.52 19.33L0.82 19.45L0.69 19.56L0.71 19.70L1.63 21.30L4.57 22.19L12.88 22.19L12.98 22.12L13 22.03L12.97 21.32L12.09 20.84L12.02 20.70L12.30 18.82L12.88 18.37L13 18.34L13.10 18.39L13.13 18.47L13.58 22.05L13.64 22.16L13.75 22.20L16.61 22.20L16.74 22.15L16.78 22.01L16.68 21.11L15.48 20.44L15.41 20.32L15.90 15.80L16.30 12.60L15.41 9.78L15.72 8.19L18.65 5.29L18.71 5.17L18.45 4.69L18.31 4.65L16.35 5.54L16.24 5.54L16.16 5.48L16.15 5.33L17.08 2.96L17.10 2.87L17.03 2.77L16.40 2.54L16.31 2.53L16.22 2.57L12.59 5.80L10.78 6.31L7.09 8.08L7.07 8.17L7.09 8.26L7.43 8.80L9.82 9.17L9.91 9.25L9.93 9.37L9.10 11.41L6.99 14.23L5.42 17.96L5.28 20.33L5.15 20.41Z"}, {"id": "wrongway", "ring": 3, "name": "Wrong Way, Dad", "secret": true, "d": "M6.51 3.72L6.35 3.24L6.15 2.91L5.79 2.55L5.46 2.35L5.10 2.22L4.60 2.15L4.10 2.22L3.74 2.35L3.31 2.63L2.98 3.02L2.85 3.24L2.72 3.60L2.65 4.10L2.72 4.60L2.91 5.07L3.22 5.48L3.60 5.77L3.60 7.20L-0.95 7.20L-1.11 7.26L-1.19 7.38L-1.20 11.75L-1.13 11.93L-0.95 12L3.60 12L3.60 13.70L-0.95 13.70L-1.11 13.76L-1.20 13.90L-1.20 17.15L-1.17 17.27L-1.09 17.36L-0.95 17.40L3.60 17.40L3.60 20.20L1.60 20.20L1.60 21.80L7.60 21.80L7.60 20.20L5.60 20.20L5.60 17.40L18.40 17.40L18.40 20.20L16.40 20.20L16.40 21.80L22.40 21.80L22.40 20.20L20.40 20.20L20.40 17.40L24.95 17.40L25.09 17.36L25.17 17.27L25.20 17.15L25.20 13.90L25.11 13.76L24.95 13.70L20.40 13.70L20.40 12L24.95 12L25.13 11.93L25.20 11.75L25.20 7.45L25.14 7.29L24.95 7.20L20.40 7.20L20.40 5.77L20.87 5.39L21.15 4.96L21.25 4.73L21.33 4.35L21.33 3.85L21.20 3.35L21.09 3.12L20.87 2.81L20.69 2.63L20.38 2.41L20.03 2.25L19.78 2.19L19.40 2.15L19.02 2.19L18.65 2.30L18.32 2.48L18.02 2.72L17.78 3.02L17.60 3.35L17.52 3.60L17.47 3.85L17.45 4.23L17.49 4.48L17.60 4.85L17.71 5.07L17.93 5.39L18.40 5.77L18.40 7.20L5.60 7.20L5.60 5.77L6.07 5.39L6.29 5.08L6.40 4.85L6.53 4.35L6.55 4.10ZM18.40 12L18.40 13.70L5.60 13.70L5.60 12ZM-0.55 7.80L0.40 7.80L-0.55 9.04ZM2.85 7.80L5.15 7.80L2.39 11.40L0.09 11.40ZM7.60 7.80L9.90 7.80L7.14 11.40L4.84 11.40ZM12.35 7.80L14.65 7.80L11.89 11.40L9.59 11.40ZM17.10 7.80L19.40 7.80L16.64 11.40L14.34 11.40ZM21.85 7.80L24.15 7.80L21.39 11.40L19.09 11.40ZM24.55 11.40L23.84 11.40L24.55 10.47ZM0.08 16.80L1.98 14.30L4.28 14.30L2.38 16.80ZM4.83 16.80L6.73 14.30L9.03 14.30L7.13 16.80ZM9.58 16.80L11.48 14.30L13.78 14.30L11.88 16.80ZM14.33 16.80L16.23 14.30L18.53 14.30L16.63 16.80ZM19.08 16.80L20.98 14.30L23.28 14.30L21.38 16.80ZM24.55 15.85L24.55 16.80L23.83 16.80Z"}];
const BX = Object.fromEntries(BSET.filter(b => b.id !== 'crown').map(b => [b.id, b]));
// Batch 25: Thread the Needle and the eight secret badges (Michael, Dec 25). Each shows a question mark and its clue until it's earned.
const B25META = {
  needle: { tiered: true, tiers: 'Bronze 1 · Silver 5 · Gold 15', how: 'Drive between two animals on the road with the gas held the whole way, at 25 mph or more, without touching either one.', hint: 'Two on the road? Don\'t lift.', unlock: 'A thin gold pinstripe on the General.' },
  artzaina: { how: 'Honk beside a stone boy, and the shepherd on the ridge lifts his makila and waves.', hint: 'Honk where the stone boys stand, then look up.' },
  hordago: { how: 'Be behind the ghost at the last split and still beat it to the finish.', hint: 'Behind at the last split? Go all in.' },
  zazpiak: { how: 'Earn all seven Basque badges.', hint: 'Seven make one.' },
  since99: { how: 'Finish a run with the clock ending in .99.', hint: 'Some times are just right. Watch the last two numbers.' },
  plim: { how: 'Payton, Landon, Irene and Michael all finish the same run on the same day.', hint: 'All four, one trail, one day.' },
  joe: { how: 'Find the calf of the small herd that carries Grandad Joe\'s brand on the left hip.', hint: 'Look for a familiar mark on a calf.' },
  howl: { how: 'Stop at night and honk: Barrett howls, and the coyotes answer.', hint: 'Stop under a night sky and say hello.' },
  wrongway: { how: 'Hit the roadblock at the Y three times.', hint: 'Third time\'s the charm, Dad.' } };
for (const b of [NEEDLE, ...SECRETS8]) BX[b.id] = { tiered: false, tiers: '', unlock: '', ...b, ...B25META[b.id] };
const LVN = ['', 'Bronze', 'Silver', 'Gold'];
const CNT = { needle: [1, 5, 15], cans: [25, 100, 250], ghost: [1, 10, 25], snake: [5, 25, 50], devil: [1, 5, 15], aspen: [3, 10, Infinity] };
const MARKS = { fetch: ['fe_', [1, 6, 12]], storm: ['st_', [1, 3, 4]], dawn: ['dw_', [2, 3, 4]], flags: ['fl_', [1, 6, 12]], fire: ['fr_', [3, 6, 12]] };
const LEGACY = { fish: 'fishin', horses: 'mustang', aspen: 'carvings', picon: 'picon', sheepdog: 'sheepdog', bread: 'bread' };
const CRITTERS = ['cattle', 'mule deer', 'pronghorn', 'wild horses', 'burros', 'coyote', 'jackrabbit', 'rattlesnake'];
const markCount = (mine, p) => Object.keys(mine || {}).filter(k => k.startsWith(p)).length;
function lvOf(id, mine = app.badges) { const b = BX[id]; mine = mine || {}; if (!b) return mine[id] ? 3 : 0; if (!b.tiered) return mine[id] ? 3 : 0;
  let v = +mine['lv_' + id] || 0;
  if (CNT[id]) { const n = +mine['n_' + id] || 0; v = Math.max(v, CNT[id].filter(t => n >= t).length); }
  if (MARKS[id]) { const [p, th] = MARKS[id]; const n = markCount(mine, p); v = Math.max(v, th.filter(t => n >= t).length); }
  if (id === 'stoneboys') { const n = markCount(mine, 'sb_'); v = Math.max(v, n >= BASE_TRAILS.length ? 3 : n >= 3 ? 2 : (n >= 1 || (+mine.n_sbspot || 0) >= 5) ? 1 : 0); }
  if (id === 'flags' && mine.bb_flags) v = Math.max(v, 1);
  if (LEGACY[id] && mine[LEGACY[id]]) v = Math.max(v, 1);
  return v; }
// how far along a level badge is, for the card: [have, need for the next level] or null
function lvProg(id, mine = app.badges) { const b = BX[id]; mine = mine || {}; if (!b?.tiered) return null; const lv = lvOf(id, mine); if (lv >= 3) return null;
  if (CNT[id]) return [+mine['n_' + id] || 0, CNT[id][lv]];
  if (MARKS[id]) return [markCount(mine, MARKS[id][0]), MARKS[id][1][lv]];
  if (id === 'stoneboys') return lv === 0 ? [Math.min(5, +mine.n_sbspot || 0), 5] : [markCount(mine, 'sb_'), lv === 1 ? 3 : BASE_TRAILS.length];
  if (id === 'aspen') return lv === 0 ? [Math.min(3, +mine.n_aspen || 0), 3] : lv === 1 ? [Math.min(10, +mine.n_aspen || 0), 10] : null;
  return null; }
async function levelUp(id, before) { const now = lvOf(id); if (now <= before) return; const slot = app.driver;
  if (!app.badges[id]) { app.badges[id] = Date.now(); saveBadges(); }
  app.allBadges['s' + slot] = app.badges; haptic('success'); A.badge();
  const b = BX[id]; badgeToast({ ...b, lvl: now, name: b.tiered ? `${b.name} · ${LVN[now]}` : b.name }); rewardNote(id, now, before);
  if (b.ring === 6 && BASQUE7.every(k => lvOf(k) > 0)) await earn('zazpiak');   /* Zazpiak Bat: the seven make one */
  await brCheckClaim(); }
const BASQUE7 = ['stoneboys', 'aspen', 'sheep', 'sheepdog', 'bread', 'picon', 'wagon'];
// earn a badge, or a level of one
async function earn(id, lv = 3) { if (run?.tut || !BX[id]) return; const b = BX[id], mine = app.badges, before = lvOf(id);
  if (b.tiered) { if ((+mine['lv_' + id] || 0) >= lv) return; mine['lv_' + id] = lv; saveBadges(); }
  else { if (mine[id]) return; mine[id] = Date.now(); saveBadges(); }
  await levelUp(id, before); }
// add to a count (cans picked up, snakes passed, ghosts beaten, dust devils ridden out)
async function addCount(id, n = 1) { if (run?.tut) return; const k = 'n_' + id, before = lvOf(id); app.badges[k] = (+app.badges[k] || 0) + n; saveBadges(); await levelUp(id, before); }
// a mark for a trail or a kind (balls found, flags, storms, times of day, fires): each counts once
async function addMark(id, key) { if (run?.tut || app.badges[key]) return; const before = lvOf(id); app.badges[key] = Date.now(); saveBadges(); if (id) await levelUp(id, before); }
// a plain number kept with the badges that is not a badge itself (the clean-run streak)
function keepVal(k, v) { app.badges[k] = v; saveBadges(); }
// every badge write goes through one queue and saves the driver's whole set, so two at once can't overwrite each other
let badgeQ = Promise.resolve();
function saveBadges() { const slot = app.driver, snap = { ...app.badges }; app.allBadges['s' + slot] = app.badges; badgeQ = badgeQ.then(() => S.putBadges(slot, snap)).catch(e => console.warn(e)); return badgeQ; }
// the trail target time for a silver trail badge: the run at an average of 20 m/s (about 45 mph)
const targetTime = tr => Math.round(tr.len / 20);
// the secrets on the trails, and what each earns now
function secretFound(id, R) { const wx = R.wx;
  if (id === 'fishin') return earn('fish', wx === 'morning' ? 3 : 2);   // the only fishing spot so far, so a catch there is every spot; the big one bites at sunrise
  if (id === 'campfire') return addMark('fire', 'fr_' + R.trail.id);
  if (id === 'bread') return earn('bread', wx === 'sunset' ? 3 : 1);
  return award(id); }
// every kind of wildlife you drive within sight of, once each, for Critter Spotter
function seeCritter(kind) { if (!CRITTERS.includes(kind)) return; const key = 'cr_' + kind.replace(/ /g, '_'); if (app.badges[key]) return; app.badges[key] = Date.now(); saveBadges();
  if (CRITTERS.every(k => app.badges['cr_' + k.replace(/ /g, '_')])) earn('critter'); }
// what a finished run earns, checked once the times are saved
async function runBadges(R, finished, time, rec, myBest) { if (R.tut || R.replay || R.trail.far) return; const wx = R.wx, W0 = WEATHER[wx], id = R.trail.id, B = R.bk || {};
  if (!finished) { keepVal('n_clean3', 0); return; }
  await earn('first');
  if (!B.barked) await earn('goodboy'); if (R.dmg <= 0) await earn('clean'); if (!B.out) await earn('tank'); if (!B.hot) await earn('cool');
  if (W0.night && barOn) await earn('night'); if (R.fuel <= 0) await earn('fumes'); if (B.barkT >= 0 && R.t - B.barkT <= 10) await earn('hangon');
  { const n = R.dmg <= 0 ? (+app.badges.n_clean3 || 0) + 1 : 0; keepVal('n_clean3', n); if (n >= 3) await earn('streak'); }
  if (['rain', 'snow', 'wind', 'dust'].includes(wx)) await addMark('storm', 'st_' + wx);
  { const tod = { morning: 'sunrise', midday: 'midday', sunset: 'sunset', dusk: 'sunset', night: 'night' }[wx]; if (tod) await addMark('dawn', 'dw_' + tod); }
  if (W0.night || wx === 'dusk') await addMark('fire', 'fr_' + id);
  if (B.devils) await addCount('devil', B.devils);
  { const nw = B.weaves || 0; if (nw >= 10) await earn('picon', nw >= 40 && R.dmg <= 0 ? 3 : nw >= 25 ? 2 : 1); }
  if (B.sawBand && !B.sheepHit) await earn('sheep');
  if (B.dooby && (!myBest || time < myBest)) await earn('dooby');
  { const tb = R.hearth ? 'cedarville' : id; if (BX[tb]) { const beat = !!(rec && time < rec.t); await earn(tb, beat ? 3 : time <= targetTime(R.trail) ? 2 : 1); if (beat) await addCount('ghost'); } }
  try { const recs = await S.getRecords(); const n = TRAILS.filter(t => recs[t.id]?.slot === app.driver).length; if (n) await earn('champ', n >= 6 ? 3 : n >= 3 ? 2 : 1); } catch {}
  if (fmt(time).endsWith('.99')) await earn('since99');
  if (R.hordago && R.ghostRun && time < R.ghostRun.t) await earn('hordago');
  { const tb = R.hearth ? 'cedarville' : id, k = 'dn_' + tb; keepVal(k, dayKey()); await plimCheck(true); } }
// PLIM: the day each driver last finished each run is kept with their badges; when all four match on one run, it's earned
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
async function plimCheck(fresh) { if (app.badges.plim || run?.tut) return; if (fresh) { try { const all = await S.getAllBadges(); for (const sl of SLOTS) if (sl.slot !== app.driver && all['s' + sl.slot]) app.allBadges['s' + sl.slot] = all['s' + sl.slot]; } catch { } }
  const B = sl => sl.slot === app.driver ? app.badges : app.allBadges['s' + sl.slot] || {};
  if (TRAILS.some(t => { const d = B(SLOTS[0])['dn_' + t.id]; return d && SLOTS.every(sl => B(sl)['dn_' + t.id] === d); })) await earn('plim'); }
// first time a driver opens Batch 23: the levels they already earned on the trails show up without a toast
async function backfillBadges() { if (!app.badges || app.badges.b23) return; const m = app.badges, slot = app.driver;
  for (const t of TRAILS) { if (!BX[t.id] || !app.progress?.[t.id]) continue; const best = app.bests[`${t.id}_s${slot}`]?.t; m['lv_' + t.id] = Math.max(+m['lv_' + t.id] || 0, best && best <= targetTime(t) ? 2 : 1); }
  if (Object.keys(app.progress || {}).length && !m.first) m.first = Date.now();
  try { const recs = await S.getRecords(); const n = TRAILS.filter(t => recs[t.id]?.slot === slot).length; for (const t of TRAILS) if (recs[t.id]?.slot === slot && BX[t.id]) m['lv_' + t.id] = 3; if (n) { m.lv_champ = Math.max(+m.lv_champ || 0, n >= 6 ? 3 : n >= 3 ? 2 : 1); m.champ = m.champ || Date.now(); } } catch {}
  for (const id of Object.keys(BX)) if (lvOf(id, m) > 0 && !m[id]) m[id] = Date.now();
  m.b23 = Date.now(); await saveBadges(); }
// Michael, Dec 21: a badge mid-run must not cover the road. While driving it shows as a small strip at the top edge,
// and the full celebration plays on the finish card.
function badgeToast(b) { if (run?.bk?.collect) { run.bk.collect.push(b); return; } if (run && ['go', 'count', 'lost'].includes(run.state)) { (run.newBadges = run.newBadges || []).push(b); return badgeMini(b); } badgeFull(b); }
// Long badge names shrink to fit the strip instead of being cut off with "..." (Batch 21 fix)
function fitText(el, max, min) { const over = () => el.scrollWidth > el.clientWidth + .5; el.style.whiteSpace = ''; el.style.lineHeight = '';
  let f = max; el.style.fontSize = f + 'px'; while (f > min && over()) el.style.fontSize = (f -= .5) + 'px'; if (!over()) return;
  el.style.whiteSpace = 'normal'; el.style.lineHeight = '1.05'; f = max * .85; el.style.fontSize = f + 'px'; while (f > 8 && (over() || el.scrollHeight > f * 2.3)) el.style.fontSize = (f -= .5) + 'px'; }
function badgeMini(b) { const e = $('earnMini'); $('toast').hidden = $('flatMini').hidden = true; $('emHex').innerHTML = medal(b, b.lvl || true); $('emName').textContent = b.name;
  e.hidden = false; fitText($('emName'), 15, 9); e.style.animation = 'none'; e.offsetHeight; e.style.animation = ''; clearTimeout(badgeMini.h); badgeMini.h = setTimeout(() => e.hidden = true, 2800); }
// the flat-tire strip: same place and size as a badge strip, with a picture of the arrowhead you ran over (Michael, Dec 21)
function flatMini(pic) { const e = $('flatMini'); $('toast').hidden = $('earnMini').hidden = true; $('fmPic').src = pic || ''; $('fmPic').hidden = !pic; e.hidden = false; e.style.animation = 'none'; e.offsetHeight; e.style.animation = ''; clearTimeout(flatMini.h); flatMini.h = setTimeout(() => e.hidden = true, 3200); haptic('error'); }
function badgeFull(b) { const e = $('earn'); $('earnMedal').innerHTML = medal(b, b.lvl || true); $('earnName').textContent = b.name; $('earnName').style.fontSize = ''; $('earnSub').textContent = 'Added to your Trail Badges';
  e.hidden = false; e.style.animation = 'none'; e.offsetHeight; e.style.animation = ''; [...e.querySelectorAll('.medalwrap,.rays')].forEach(x => { x.style.animation = 'none'; x.offsetHeight; x.style.animation = ''; });
  if (run) run.slow = 1.4; clearTimeout(badgeToast.h); badgeToast.h = setTimeout(() => e.hidden = true, 3200); }
function oldBadgeToast(b) { const t = $('toast'); t.classList.add('badge'); $('toT1').textContent = b.name; $('toT2').textContent = 'Trail Badge earned'; t.querySelector('.hex').style.background = b.color; t.querySelector('.hex').innerHTML = svg(b.icon);
  t.hidden = false; t.style.animation = 'none'; t.offsetHeight; t.style.animation = ''; clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; t.classList.remove('badge'); t.querySelector('.hex').style.background = ''; t.querySelector('.hex').innerHTML = ''; }, 3600); }
/* Dec 27: alerts, warnings and splits all show in the middle of the top strip, one at a time, then the ghost's name and gap come back */
function midMsg(lbl, val, cls, ms) { const m = $('hMsg'), h = $('hMid'); if (!m) return; if ($('hMsgV').textContent !== val || $('hMsgL').textContent !== lbl || m.hidden) { $('hMsgL').textContent = lbl; $('hMsgV').textContent = val; m.className = 'hmsg ' + (cls || ''); m.hidden = false; h.classList.add('msg'); }
  clearTimeout(midMsg.h); midMsg.h = setTimeout(() => { m.hidden = true; h.classList.remove('msg'); }, ms); }
function alertMsg(s) { midMsg('', s, 'warn', 1400); }
const fmt = t => { if (t == null) return '–'; const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };
const nameOf = slot => app.players['s' + slot]?.nick || app.players['s' + slot]?.name || SLOTS[slot - 1].hint;   // a trail nickname, when there is one (Batch 17)
const realOf = slot => app.players['s' + slot]?.name || SLOTS[slot - 1].hint;   // the license always carries the real first name

async function boot() {
  $('bootMsg').textContent = 'Starting up…';
  const mode = await S.init();
  if (mode === 'online' && !(await S.isMember())) { show('code'); return; }
  await afterJoin();
}
async function afterJoin() {
  S.flushOutbox().then(n => { if (n) toast('Caught up', 'Runs saved with no signal reached the family board'); }).catch(() => {});
  app.players = await S.getPlayers().catch(() => ({}));
  const missing = SLOTS.some(s => !app.players['s' + s.slot]?.name);
  if (missing) { buildFamilyForm(); show('family'); return; }
  if (!(await phoneCheck())) return;
  await home();
}
// ---------- One driver per phone (Batch 22) ----------
// The first time a phone opens the game it asks who plays on it, and keeps that driver. Only Michael's or Irene's phone can free
// another phone (it then asks again the next time it opens); freeing never touches times, badges or licenses.
// Michael and Irene can still switch drivers inside Test drive, which never saves to the family board.
const FREE = TEST && !params.has('lock');   // automated tests keep switching drivers
const parentOf = slot => slot === 1 || slot === 2;
const canSwitch = () => FREE || (S.sandbox && parentOf(app.me));
async function phoneCheck() {
  if (FREE) { if (!app.me) app.me = app.driver; return true; }
  if (app.me) {
    const ph = await S.getPhones().catch(() => ({})); const mine = ph[S.phoneId()];
    if (mine?.reset) { app.me = 0; localStorage.removeItem('sxs-me'); await S.forgetPhone().catch(() => {}); }
    else { if (S.mode === 'online' && (!mine || mine.slot !== app.me)) S.claimPhone(app.me).catch(() => {}); app.driver = app.me; localStorage.setItem('sxs-driver', app.me); return true; }
  }
  await drawWho(); show('whoScreen'); return false;
}
async function drawWho() {
  const ph = await S.getPhones().catch(() => ({})), me = S.phoneId();
  const taken = new Set(Object.entries(ph).filter(([id, v]) => id !== me && v && !v.reset && v.slot).map(([, v]) => v.slot));
  $('whoParents').textContent = `${realOf(1)} or ${realOf(2)}`;
  $('whoTiles').innerHTML = SLOTS.map(s => `<button class="tile${taken.has(s.slot) ? ' taken' : ''}" data-slot="${s.slot}"${taken.has(s.slot) ? ' disabled aria-disabled="true"' : ''}><span class="face" style="background:${FACE[s.slot]}">${esc(realOf(s.slot)).charAt(0)}</span>${esc(realOf(s.slot))}${taken.has(s.slot) ? '<small>On another phone</small>' : ''}</button>`).join('');
  document.querySelectorAll('#whoTiles .tile:not([disabled])').forEach(b => b.onclick = async () => { const slot = +b.dataset.slot;
    if (!confirm(`Is this ${realOf(slot)}'s phone? Once it's set, only ${realOf(1)} or ${realOf(2)} can change it.`)) return;
    app.me = app.driver = slot; localStorage.setItem('sxs-me', slot); localStorage.setItem('sxs-driver', slot);
    await S.claimPhone(slot).catch(() => {}); G.seat?.(slot); await home(); });
}
async function drawPhones() {
  const box = $('phoneList'); if (!box) return; box.hidden = !parentOf(app.me) || FREE; if (box.hidden) return;
  const ph = await S.getPhones().catch(() => ({})), me = S.phoneId();
  const rows = Object.entries(ph).filter(([id, v]) => id !== me && v && !v.reset && v.slot).sort((a, b) => a[1].slot - b[1].slot);
  box.innerHTML = `<small class="kick">PHONES</small>` + (rows.length ? rows.map(([id, v]) => `<div class="phrow"><span class="face" style="background:${FACE[v.slot]}">${esc(realOf(v.slot)).charAt(0)}</span><b>${esc(realOf(v.slot))}'s phone</b><button class="btn sm secondary" data-free="${id}">Free</button></div>`).join('') + `<p class="muted small">Freeing a phone keeps every time, badge and license. It asks who's playing the next time it opens.</p>` : `<p class="muted small">${S.mode === 'online' ? 'No other phones yet.' : 'Other phones show here when there\'s signal.'}</p>`);
  box.querySelectorAll('[data-free]').forEach(b => b.onclick = async () => { const v = ph[b.dataset.free];
    if (!confirm(`Free ${realOf(v.slot)}'s phone? Their times, badges and license stay. It asks who's playing the next time it opens.`)) return;
    await S.freePhone(b.dataset.free).catch(() => {}); toast('Phone freed', `${realOf(v.slot)}'s phone asks who's playing next time it opens`); drawPhones(); });
}

// family code
$('codeJoin').onclick = async () => { const v = $('codeIn').value; $('codeErr').textContent = '';
  if (S.normCode(v).length < 4) { $('codeErr').textContent = 'Use at least 4 letters or numbers.'; return; }
  $('codeJoin').disabled = true; const ok = await S.join(v); $('codeJoin').disabled = false;
  if (ok === true) afterJoin(); else $('codeErr').textContent = ok === 'error' ? "Couldn't reach the family board. Check the signal and tap Join again." : "That code doesn't match. Check with whoever made it."; };
$('codeNew').onclick = async () => { const v = $('codeIn').value; $('codeErr').textContent = '';
  if (S.normCode(v).length < 4) { $('codeErr').textContent = 'Type the code you want first, at least 4 letters or numbers, then tap this again.'; return; }
  $('codeNew').disabled = true; const r = await S.createCode(v); $('codeNew').disabled = false;
  if (r === 'ok') { toast('Family code set', 'Share it with the family'); afterJoin(); }
  else if (r === 'taken') $('codeErr').textContent = 'Your family already has a code. Type it and tap Join the family.';
  else $('codeErr').textContent = 'Something went wrong. Check the connection and try again.'; };

function buildFamilyForm() {
  $('famCancel').hidden = SLOTS.some(s => !app.players['s' + s.slot]?.name);   // the very first time there is no home screen to go back to
  const q = v => (v || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  $('famList').innerHTML = SLOTS.map(s => `<div class="famrow"><small>${s.hint} · ${s.look}</small><div class="fampair"><input data-slot="${s.slot}" value="${q(app.players['s' + s.slot]?.name)}" placeholder="First name" maxlength="20" autocomplete="off" aria-label="${s.hint}'s first name"><input data-nick="${s.slot}" value="${q(app.players['s' + s.slot]?.nick)}" placeholder="Nickname" maxlength="16" autocomplete="off" aria-label="${s.hint}'s trail nickname"></div></div>`).join('');
}
$('famSave').onclick = async () => {
  const ins = [...document.querySelectorAll('#famList input[data-slot]')];
  if (ins.some(i => !i.value.trim())) { ins.find(i => !i.value.trim()).focus(); return; }
  $('famSave').disabled = $('famCancel').disabled = true;
  for (const i of ins) { const slot = +i.dataset.slot, nick = (document.querySelector(`#famList input[data-nick="${slot}"]`)?.value || '').trim(); await S.setPlayer(slot, i.value.trim(), nick); app.players['s' + slot] = nick ? { name: i.value.trim(), nick } : { name: i.value.trim() }; }
  $('famSave').disabled = $('famCancel').disabled = false; home();
};

async function home() {
  A.music('theme');
  stopRun(); $('hud').hidden = true;
  if (app.me && !canSwitch() && app.driver !== app.me) { app.driver = app.me; localStorage.setItem('sxs-driver', app.me); G.seat?.(app.me); }
  $('netTag').textContent = S.sandbox ? 'Test drive: not saved' : S.mode === 'online' ? 'Family board online' : 'Offline: times stay on this phone';
  document.body.classList.toggle('sandbox', S.sandbox); $('testBanner').hidden = !S.sandbox; $('tbOn').hidden = S.sandbox; footDots(); window.touchCheck?.(); $('tbWipe').hidden = !S.sandbox || S.mode !== 'online' || app.driver !== 1;   // only Michael can clear the family board
  app.progress = await S.getProgress(app.driver).catch(() => ({})); app.realProgress = S.sandbox ? await S.getRealProgress(app.driver).catch(() => ({})) : app.progress;
  app.bests = await S.getBests().catch(() => ({}));
  app.allBadges = await S.getAllBadges().catch(() => ({})); app.realAll = S.sandbox ? await S.getRealAllBadges().catch(() => ({})) : null; app.badges = app.allBadges['s' + app.driver] || {}; app.beaten = await S.getBeaten(app.driver).catch(() => []); await backfillBadges().catch(() => {});
  app.cup = await S.getCup().catch(() => ({})); app.chicken = await S.getChicken().catch(() => ({})); app.challenges = await S.getChallenges(app.driver).catch(() => []); await calloutsDue();
  app.br = await S.getBR().catch(() => ({})); setTowerName(app.br.holder ? nameOf(app.br.holder) : null); await brCheckClaim();
  app.licenses = await S.getLicenses().catch(() => ({})); app.stats = await S.getStats().catch(() => ({}));
  app.caches = await S.getCaches().catch(() => ({})); app.hexes = await S.getHexes().catch(() => ({})); app.hexLocks = await S.getHexLocks().catch(() => ({}));
  drawHome(); show('home');
  if (!scene) idleScene();
  // a new driver gets offered the one-minute training drive once (automated tests skip it unless ?tut)
  if (!app.licenses['s' + app.driver] && !localStorage.getItem('sxs-tut-asked-s' + app.driver) && (!TEST || params.has('tut'))) tutIntro();
}
// ---------- Driver training and the Trail License ----------
function tutIntro() { localStorage.setItem('sxs-tut-asked-s' + app.driver, '1'); $('tiName').textContent = `${nameOf(app.driver)}, earn your Trail License`; show('tutIntro'); }
$('tiGo').onclick = () => { A.unlock(); startRun(TRAILS[0], { tutorial: true, wx: 'morning' }); };
$('tiSkip').onclick = () => show('home');
$('tutOn').onclick = () => { A.unlock(); startRun(TRAILS[0], { tutorial: true, wx: 'morning' }); };
$('licNudge').onclick = () => tutIntro();
function licData() { return { stats: null, trails: TRAILS, bests: app.bests, badgeTotal: BADGES.length, badges: 0 }; }
function licFor(slot) { const d = licData(); d.stats = app.stats['s' + slot] || {}; d.badges = BADGES.filter(b => app.allBadges['s' + slot]?.[b.id]).length; return d; }
function openLicense(slot, fresh = false) { const lic = app.licenses['s' + slot]; if (!lic) return;
  $('lsFront').innerHTML = licenseFront(slot, realOf(slot), lic.issued, app.players['s' + slot]?.nick); $('lsBackFace').innerHTML = licenseBack(slot, realOf(slot), licFor(slot));
  $('lsKick').textContent = fresh ? 'DRIVER TRAINING COMPLETE' : 'TRAIL LICENSE'; $('lsTitle').textContent = fresh ? "You're licensed" : nameOf(slot);
  $('lsTour').hidden = !fresh; $('lsCard').classList.remove('flipped'); lsHint(); const inn = $('lsCard').firstElementChild; inn.classList.remove('issue'); if (fresh) { inn.offsetHeight; inn.classList.add('issue'); }
  show('licScreen'); $('licScreen').scrollTop = 0; }
const lsHint = () => { const h = $('lsHint'); if (h) h.textContent = $('lsCard').classList.contains('flipped') ? 'Tap the card to flip it back.' : 'Tap the card to flip it and see the driving record.'; };
$('lsCard').onclick = () => { A.unlock(); $('lsCard').classList.toggle('flipped'); lsHint(); A.flip(); };
$('lsBack').onclick = () => { home().then(() => tab($('lsTour').hidden ? 'family' : 'drive')); };
function drawLicenses() {
  $('licenses').innerHTML = SLOTS.map(s => { const lic = app.licenses?.['s' + s.slot];
    return lic ? `<button data-lic="${s.slot}">${licenseFront(s.slot, realOf(s.slot), lic.issued, app.players['s' + s.slot]?.nick)}<small>${esc(nameOf(s.slot))} · tap to see the record</small></button>`
      : `<div><div class="nolic"><b>${esc(nameOf(s.slot))}</b>Not licensed yet${s.slot === app.driver ? '<br><button class="linkbtn" data-tut="1">Take the one-minute drive</button>' : ''}</div></div>`; }).join('');
  document.querySelectorAll('#licenses [data-lic]').forEach(b => b.onclick = () => openLicense(+b.dataset.lic));
  document.querySelectorAll('#licenses [data-tut]').forEach(b => b.onclick = () => tutIntro());
  const nb = $('licNudge'); nb.hidden = !!app.licenses?.['s' + app.driver];
  nb.innerHTML = `<span><b>${esc(nameOf(app.driver))} needs a Trail License</b>A one-minute drive out of Gerlach</span><span class="go">Start ›</span>`; }
const TUT = [
  { id: 'gas', hi: 'cG', t: 'Hold GAS', s: 'Keep your right thumb on GAS to roll out of Gerlach.', done: (R, T) => R.v * 2.237 > 18 && (T.ok += T.dt) > .8 },
  { id: 'steer', hi: 'steerZone', t: 'Slide to steer', s: 'Slide your left thumb on the pad. Try left, then right.', done: (R, T) => { const a = input.ax ?? (input.r - input.l); if (a < -.35) T.L = 1; if (a > .35) T.R = 1; return T.L && T.R; } },
  { id: 'brake', hi: 'cB', t: 'Tap BRAKE', s: 'Brake to slow down before rough spots and animals.', done: (R, T) => input.b && (T.ok += T.dt) > .5 },
  { id: 'horn', hi: 'cHorn', t: 'Tap the horn', s: 'Honking moves cattle off the road.', done: (R, T) => T.honked },
  { id: 'barrett', hi: 'mBarrett', t: "Barrett's hex", s: 'The ring around his bone is his meter. Big bumps scare him. If it empties, or you hit something head-on fast, he hops out and the run ends.', wait: 7 },
  /* Dec 27 (Michael: "Yes, add them"): grab these, avoid these, and what low looks like, each with the game's real things on the road */
  { id: 'grab', hi: 'mFuel', hi2: 'mWater', t: 'Grab these', s: 'Red cans are fuel, white cans are water, bone treats settle Barrett and the gold lauburu is four seconds of speed. Good things bob and shine. Drive through them.', place: 'grab', max: 22,
    done: (R, T) => T.items?.length && T.items.every(o => o.taken) && (T.ok += T.dt) > .6 && T.at > 6 },
  { id: 'avoid', t: 'Steer around these', s: 'Bad things sit dark and still: rocks, arrowheads, coiled rattlesnakes and washboard. An arrowhead gives you a flat, and hard hits slow you and scare Barrett. Brake for animals.', place: 'avoid', max: 14,
    done: (R, T) => T.past && R.s > T.past && T.at > 5 },
  { id: 'low', hi: 'mFuel', hi2: 'mWater', hi3: 'mBarrett', t: 'When you run low', s: 'Each ring is green when full, orange under half, and red when low, and a low one grows and glows. Low fuel or water slows the General down, and an empty tank stops you until you find a can.', wait: 12.5, low: true },
  { id: 'ghost', hi: 'hMid', t: 'Race the ghost', s: "A see-through General replays someone's best run. Their name and the gap beside your time show how far ahead or behind you are, and a small blue arrow marks where they are.", wait: 7 },
  { id: 'y', t: 'The Y', s: 'Every run starts here in Gerlach. North of town the road splits at the Y. Steer left or right for your finish line.', wait: 6 } ];
let tutHi = [];
function tutShow(R) { const T = R.tut, st = TUT[T.i]; tutHi.forEach(e => e.classList.remove('tut-hi')); tutHi = [st.hi, st.hi2, st.hi3].filter(Boolean).map(id => $(id)); tutHi.forEach(e => e.classList.add('tut-hi'));
  $('coach').hidden = false; $('coSkip').hidden = false; $('coach').classList.remove('done'); $('coStep').textContent = `TRAINING · ${T.i + 1} OF ${TUT.length}`; $('coT').textContent = st.t; $('coS').textContent = st.s; $('coNext').hidden = !st.wait;
  $('coDots').innerHTML = TUT.map((_, i) => `<i class="${i <= T.i ? 'on' : ''}"></i>`).join(''); T.ok = 0; T.at = 0; T.L = T.R = 0; T.honked = false; T.items = null; T.past = 0; if (st.place) tutPlace(R, st.place); }
/* puts real pickups or hazards on the road just ahead of the General for a training step (moved there from further along the run;
   training never saves, so nothing is lost) */
function tutPlace(R, kind) { const w = W; if (!w?.PS) return; const T = R.tut;
  /* placed on the line the General is driving now (a player steers toward them anyway; this keeps them in reach of a slow, careful first drive) */
  let ci = 0; for (let k = 0; k < w.PS.length; k++) if (Math.hypot(w.PX[k] - R.x, w.PZ[k] - R.z) < Math.hypot(w.PX[ci] - R.x, w.PZ[ci] - R.z)) ci = k;   /* the road point beside the General */
  const myLat = Math.max(-2.2, Math.min(2.2, (R.x - w.PX[ci]) * Math.cos(w.PH[ci]) + (R.z - w.PZ[ci]) * Math.sin(w.PH[ci])));
  const at = (d, lat0) => { const s = w.PS[ci] + d, lat = lat0 * .5 + myLat; let i = 0; for (let k = 0; k < w.PS.length; k++) if (Math.abs(w.PS[k] - s) < Math.abs(w.PS[i] - s)) i = k; return { x: w.PX[i] + Math.cos(w.PH[i]) * lat, z: w.PZ[i] + Math.sin(w.PH[i]) * lat, s: w.PS[i] }; };
  const put = (o, d, lat) => { if (!o) return null; const p = at(d, lat), dy = w.ground(p.x, p.z) - w.ground(o.x, o.z), dx = p.x - o.x, dz = p.z - o.z;
    const objs = Object.values(o).filter(v => v?.isObject3D && v.parent), inside = v => objs.some(u => { if (u === v) return false; let p = v.parent; while (p) { if (p === u) return true; p = p.parent; } return false; });
    for (const v of objs) if (!inside(v)) { v.position.x += dx; v.position.y += dy; v.position.z += dz; }   /* a part inside another moved part goes along with it */
    if (o.y0 != null) o.y0 += dy; if (o.y != null) o.y += dy; o.x = p.x; o.z = p.z; o.taken = false; o.hit = false; o.tut = true; if (o.g) o.g.visible = true; return o; };
  if (kind === 'grab') { const far = list => list.filter(o => !o.taken).sort((a, b) => Math.hypot(b.x - R.x, b.z - R.z) - Math.hypot(a.x - R.x, a.z - R.z))[0];
    T.items = [put(far(w.pickups.filter(p => p.type === 'fuel')), 24, -1.1), put(far(w.pickups.filter(p => p.type === 'water')), 36, 1.1), put(far([...(w.treats || [])]), 48, -.7), put(far(w.boosts || []), 62, 0)].filter(Boolean); }
  if (kind === 'avoid') { const ar = w.arrows.filter(a => !a.hit).sort((a, b) => Math.hypot(b.x - R.x, b.z - R.z) - Math.hypot(a.x - R.x, a.z - R.z))[0]; put(ar, 30, -.9);
    const sn = w.animals.find(a => a.kind === 'rattlesnake' && !a.gone); put(sn, 46, 1.1); T.past = at(56, 0).s; } }
function tutNext(R) { if (!R?.tut || R.tut.end) return; A.click(); R.tut.i++; if (R.tut.i >= TUT.length) return tutDone(R); tutShow(R); }
$('coNext').onclick = () => tutNext(run);
$('coSkip').onclick = () => { if (!run?.tut) return; tutHi.forEach(e => e.classList.remove('tut-hi')); $('coach').hidden = true; home(); };
function tutStep(R, dt) { const T = R.tut; if (T.end) return; R.bar = Math.max(R.bar, 40); R.fuel = Math.max(R.fuel, 60); R.water = Math.max(R.water, 60);   // training can't be lost
  if (R.state !== 'go') return; const st = TUT[T.i]; T.dt = dt; T.at += dt;
  /* "When you run low": the real warnings one at a time (fuel, then water, then Barrett barking), then every meter back to full */
  if (st.low) { const ph = T.at < 3.4 ? 0 : T.at < 6.8 ? 1 : T.at < 10.2 ? 2 : 3;
    if (ph === 0) R.fuel = 14; else if (ph === 1) R.water = 14; else if (ph === 2) R.bar = 34; else { R.fuel = R.water = R.bar = 100; }
    if (ph !== T.ph) { T.ph = ph; $('coS').textContent = ['Low fuel: the red can\'s ring turns red and the General slows. Look for a red can.', 'Low water: the white drop\'s ring turns red and the engine runs hot. Look for a white can.',
      'Barrett slipping: he barks and his ring turns red. Ease off and drive smooth, and he settles back down.', 'All full again. Keep an eye on the rings every run.'][ph]; } }
  if (st.wait ? T.at > st.wait : st.done(R, T) || (st.max && T.at > st.max)) tutNext(R); }
async function tutDone(R) { const T = R.tut; T.end = true; tutHi.forEach(e => e.classList.remove('tut-hi')); tutHi = [];
  $('coach').classList.add('done'); $('coSkip').hidden = true; $('coStep').textContent = 'TRAINING COMPLETE'; $('coT').textContent = 'Nice driving'; $('coS').textContent = 'Your Trail License is ready.'; $('coNext').hidden = true; $('coDots').innerHTML = '';
  A.split(true); haptic('success'); const slot = app.driver; if (!app.licenses['s' + slot]) { const issued = Date.now(); app.licenses['s' + slot] = { issued }; await S.setLicense(slot, issued).catch(() => {}); }
  setTimeout(() => { if (run !== R) return; $('coach').hidden = true; stopRun(); $('hud').hidden = true; openLicense(slot, true); }, 1800); }
function unlockedCount(prog) { if (S.sandbox) return TRAILS.length; let n = 1; for (const t of TRAILS) { if (prog[t.id] || (t.after && !t.gate && prog[t.after]) || (t.gate && TRAILS.slice(TRAILS.indexOf(t) + 1).some(x => prog[x.id]))) n++; else break; }   /* a gate run (High Rock, Dec 22) holds back the ones after it, but never takes away a run someone already reached */   /* an added run opens with the run before it and never holds back the ones after */ return Math.min(n, TRAILS.length); }
const FACE = { 1: '#3b4148', 2: '#2f7f86', 3: '#8a2e3b', 4: '#556070' };
const ICON = {
  chisel: '<path d="M4 20l7-7M10 14l2-2 6-8 2 2-8 6-2 2" stroke="#fff" stroke-width="2" fill="none"/><path d="M3 21h7" stroke="#fff" stroke-width="2"/>',
  fish: '<path d="M3 12c3-4 9-5 13-2l4-3v10l-4-3c-4 3-10 2-13-2z" fill="#fff"/>',
  horse: '<path d="M6 20v-6l-2-1 3-6 4-2 2-3 1 3 3 2 2 5-2 1-2-2-1 2v7h-2v-5H8v5z" fill="#fff"/>',
  fire: '<path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-5 0-9z" fill="#fff"/>',
  road: '<path d="M9 2h2l-1 20H5zm4 0h2l4 20h-5z" fill="#fff"/>',
  map: '<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 3v16m6-14v16" stroke="#fff" stroke-width="2"/>',
  horn: '<path d="M3 10v4h4l7 5V5L7 10zm14-2a5 5 0 0 1 0 8" fill="none" stroke="#fff" stroke-width="2"/>',
  wave: '<path d="M2 9c3-3 5 3 8 0s5 3 8 0 4 0 4 0M2 15c3-3 5 3 8 0s5 3 8 0 4 0 4 0" fill="none" stroke="#fff" stroke-width="2.4"/>',
  box: '<rect x="3" y="8" width="18" height="11" rx="2" fill="none" stroke="#fff" stroke-width="2"/><path d="M8 8V5h8v3M3 12h18" fill="none" stroke="#fff" stroke-width="2"/>',
  geyser: '<path d="M6 21l2-5.5h8L18 21Z M10.6 15.5V10c-1.6-1.4-3.4-1.4-4.5-.5.4-2 2.4-3 4.5-2.1V3h2.8v4.4c2.1-.9 4.1.1 4.5 2.1-1.1-.9-2.9-.9-4.5.5v5.5Z" fill="#fff"/><circle cx="7.2" cy="5" r="1" fill="#fff"/><circle cx="16.8" cy="5" r="1" fill="#fff"/>',
  cairn: '<path d="M8 20h8l-1-3H9zM9.5 16.5h5l-.6-3h-3.8zM10.4 13h3.2l-.4-2.6h-2.4zM11 10h2l-.3-2h-1.4zM11.3 7.6h1.4V6h-1.4z" fill="#fff"/>',
  tree: '<path d="M11 22V10M13 22V12" stroke="#fff" stroke-width="2"/><circle cx="12" cy="7" r="5" fill="none" stroke="#fff" stroke-width="2"/><path d="M10.6 15h2.8M10.6 18h2.8" stroke="#fff" stroke-width="1.4"/>',
  dog: '<path d="M4 15c0-3 2-5 5-5h6l2-3 2 1v4l-2 1v6h-2v-3H9v3H7v-3c-2 0-3-.5-3-1z" fill="#fff"/>',
  wagon: '<path d="M3 15h18v2H3zM4 15c0-6 3-9 8-9s8 3 8 9" fill="none" stroke="#fff" stroke-width="2"/><circle cx="7" cy="19" r="2" fill="#fff"/><circle cx="17" cy="19" r="2" fill="#fff"/><path d="M15 6V2" stroke="#fff" stroke-width="2"/>',
  bread: '<path d="M3 16c0-5 4-8 9-8s9 3 9 8z" fill="#fff"/><path d="M8 12l2 3M12 11l1 3M16 12l-1 3" stroke="#000" stroke-opacity=".35" stroke-width="1.4"/><path d="M2 18h20" stroke="#fff" stroke-width="2"/>',
  glass: '<path d="M7 4h10l-2 8a3 3 0 0 1-6 0zM12 15v5M9 21h6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="16" cy="5" r="1.6" fill="#fff"/>',
  hearth: '<path d="M3.5 11.5L12 4l8.5 7.5h-2V20h-13v-8.5Z M15.3 5.5h2.2v3.35L15.3 6.9Z M10.3 20v-4.6h3.4V20Z M6.6 13h2.6v2.4H6.6Z M14.8 13h2.6v2.4h-2.6Z" fill="#fff" fill-rule="evenodd"/>',
  paw: '<ellipse cx="12" cy="16" rx="4.6" ry="3.8" fill="#fff"/><circle cx="6.2" cy="10.4" r="2" fill="#fff"/><circle cx="9.6" cy="7" r="2" fill="#fff"/><circle cx="14.4" cy="7" r="2" fill="#fff"/><circle cx="17.8" cy="10.4" r="2" fill="#fff"/>',
  arrow: '<path d="M12 2 18 16l-6-3-6 3z" fill="#fff"/><path d="M12 13v9" stroke="#fff" stroke-width="2"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ''}</svg>`;
// Metal medal: riveted rim, colored field, pressed-in art. Gold when earned, dark steel when not.
const hexPts = r => [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i - Math.PI / 2; return `${(50 + r * Math.cos(a)).toFixed(1)},${(56 + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
let medalN = 0;
// Batch 15 (Michael: "an improved refined high end look"): a struck metal medal. A polished bevelled rim with a light catching
// its top edge, a dark groove, an enamel field with fine engine-turned rings and a soft gloss, the art raised in metal with
// a shadow under it, and small domed rivets. Earned ones are gold with a slow sheen passing over them; the rest dark steel.
// Batch 23: a level of 1, 2 or 3 strikes the medal in bronze, silver or gold (true still means gold)
const RIMS = { 1: ['#ffe1c2', '#d08a52', '#8a4e22', '#e8a978', '#4a2610'], 2: ['#ffffff', '#d9dde2', '#8c9198', '#eef1f4', '#45494f'], 3: ['#fff6d2', '#f0c95e', '#b07a22', '#f7dc8a', '#6e4710'] };
function medal(b, has) { const id = 'm' + (medalN++); const lvl = has === true ? 3 : +has || 0; has = lvl > 0; const secret = b.secret && !has;
  const rim = has ? RIMS[lvl] : ['#8a857e', '#4b4742', '#2a2724', '#5e5953', '#161412'];
  const field = has ? (b.burn ? '#a8743f' : b.field || RING_FIELD[b.ring] || '#3a3a40') : '#1d1a17'; const art0 = has && b.burn ? '#2a1005' : has ? ['', '#fff0e2', '#ffffff', '#fff8e6'][lvl] : '#6a635c', art1 = has && b.burn ? '#4a2009' : has ? ['', '#d99a66', '#bfc5cc', '#e6c27a'][lvl] : '#4a443e';
  const rings = [10, 15, 20, 25, 30, 35].map(r => `<polygon points="${hexPts(r)}" fill="none" stroke="rgba(255,255,255,${has ? .07 : .03})" stroke-width=".7"/>`).join('');
  const icon = secret ? `<text x="50" y="69" text-anchor="middle" font-family="Barlow Condensed,Arial" font-weight="800" font-size="40" fill="#7d7166">?</text>`
    : `<g filter="url(#${id}s)"><g transform="translate(28 34) scale(1.85)">${(b.d ? `<path d="${b.d}" fill="#fff" fill-rule="evenodd"/>` : ICON[b.icon] || '').replaceAll('#fff', `url(#${id}a)`)}</g></g>`;
  const rivets = [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i - Math.PI / 2; return `<circle cx="${(50 + 45.5 * Math.cos(a)).toFixed(1)}" cy="${(56 + 45.5 * Math.sin(a)).toFixed(1)}" r="2.4" fill="url(#${id}v)"/>`; }).join('');
  return `<svg class="medal${has ? ' earned' : ''}" viewBox="0 0 100 112" aria-hidden="true"><defs>
    <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${rim[0]}"/><stop offset=".28" stop-color="${rim[1]}"/><stop offset=".55" stop-color="${rim[2]}"/><stop offset=".78" stop-color="${rim[3]}"/><stop offset="1" stop-color="${rim[4]}"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${rim[0]}" stop-opacity=".9"/><stop offset=".5" stop-color="${rim[2]}" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    <radialGradient id="${id}f" cx=".42" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity="${has ? .22 : .05}"/><stop offset=".35" stop-color="${field}" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
    <linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${art0}"/><stop offset="1" stop-color="${art1}"/></linearGradient>
    <radialGradient id="${id}v" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${has ? '#fffbe8' : '#b8b2aa'}"/><stop offset="1" stop-color="${has ? ['', '#6a3412', '#5c6168', '#8a5c16'][lvl] : '#2e2b28'}"/></radialGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${has ? .3 : .08}"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <filter id="${id}s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="${b.burn ? 1 : 1.6}" stdDeviation="${b.burn ? .5 : 1.1}" flood-color="${b.burn ? '#ffd9a0' : '#000'}" flood-opacity=".55"/></filter>
    <clipPath id="${id}c"><polygon points="${hexPts(50)}"/></clipPath></defs>
    <polygon points="${hexPts(50)}" fill="url(#${id}r)"/><polygon points="${hexPts(47.5)}" fill="none" stroke="url(#${id}b)" stroke-width="2.2"/>
    <polygon points="${hexPts(42.5)}" fill="${has ? '#3a2408' : '#0e0d0c'}"/><polygon points="${hexPts(40.5)}" fill="${field}"/>${rings}<polygon points="${hexPts(40.5)}" fill="url(#${id}f)"/>
    <polygon points="${hexPts(40.5)}" fill="none" stroke="${has ? 'rgba(255,240,200,.55)' : 'rgba(255,255,255,.08)'}" stroke-width=".9"/>${rivets}${icon}
    <g clip-path="url(#${id}c)"><ellipse cx="50" cy="30" rx="44" ry="26" fill="url(#${id}g)"/>${has ? `<rect class="sheen" x="-60" y="-10" width="26" height="140" fill="rgba(255,255,255,.28)" transform="rotate(20 50 56)"/>` : ''}</g></svg>`; }
function badgeProgress(b, mine) { if (b.id === 'stoneboys') { const n = Object.keys(mine).filter(k => k.startsWith('sb_')).length; return [Math.min(n, b.goal), b.goal]; } if (b.id === 'caches') { const n = Object.values(app.caches).filter(c => c['s' + app.driver]).length; return [Math.min(n, b.goal), b.goal]; } if (b.id === 'scout') { const n = Object.keys(mine).filter(k => k.startsWith('sc_')).length; return [Math.min(n, b.goal), b.goal]; } return [mine[b.id] ? 1 : 0, 1]; }
// Batch 23: the approved honeycomb. 47 badges in rows of 2-3-4-5-6-7-6-5-4-3-2, First Tracks in the middle, the trail basics
// round it, the 12 trails and The Country Hearth in the next ring, skills and secrets outside that, the family favorites and the
// Basque badges across the top and bottom. Bragging Rights sits above it once someone claims it. Under it, every badge by group
// with its level, and the other finds that aren't on the board.
const XTRA = ['jaquith', 'caches', 'scout', 'creek', 'arrow'];
const lvLabel = (b, lv) => lv ? (b.tiered ? LVN[lv] : 'Earned') : 'Not yet';
import * as WALL from './wall.js?v=20261227-0955';
// Batch 25: the honeycomb wall (Michael, Dec 25: "Yes, that's final"). 61 badges in the frozen order, walnut until earned, then the
// color badge. A badge earned since this driver last looked turns over once. Tap any tile for its card. Bragging Rights sits above.
// window.__wall = { lv: {id: level}, crown } is for pictures only.
const wallLv = id => BX[id] ? lvOf(id) : (app.badges[id] ? 3 : 0);
function drawBadges() { const o = window.__wall, d = app.driver; const xb = Object.fromEntries(BADGES.filter(b => XTRA.includes(b.id)).map(b => [b.id, b]));
  const L = WALL.ORDER.map(id => BX[id] || xb[id]).filter(Boolean).map(b => ({ ...b, lv: o ? (o.lv[b.id] || 0) : wallLv(b.id) }));
  const got = L.filter(b => b.lv).length, gold = L.filter(b => BX[b.id]?.tiered && b.lv >= 3).length;
  $('badgeSum').textContent = `${nameOf(d)} has ${got} of ${L.length}${gold ? `, ${gold} in gold` : ''}. Every badge is open to the whole family. Tap a tile to see how to earn it.`;
  const key = 'sxs-wallseen-' + d; let seen = null; try { seen = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { }
  const fresh = o || !seen ? new Set() : new Set(L.filter(b => b.lv && !seen.includes(b.id)).map(b => b.id));
  const xf = farOpen() ? [FAR.BADGE, FAR.SPOT, FAR.FAITH] : [];
  const extra = xf.length ? `<h3 class="lbl">Other finds</h3><div class="blist">${xf.map(b => { const has = !!app.badges[b.id]; const [p, g] = badgeProgress(b, app.badges);
    return `<button class="brow2" data-x="${b.id}">${medal(b, has)}<span><b>${esc(b.secret && !has ? 'Secret' : b.name)}</b><small>${has ? 'Earned' : g > 1 ? `${p} of ${g}` : 'Not yet'}</small></span></button>`; }).join('')}</div>` : '';
  $('badgeGrid').className = 'bboard'; $('badgeGrid').innerHTML = WALL.wallHTML(L, { medal, ICON, esc, label: b => lvLabel(BX[b.id] || b, b.lv) }) + extra;
  const crown = o ? (o.crown ? (o.crown === 'other' ? crownMedal(false, nameOf(3)) : crownMedal(true, nameOf(1))) : '') : brCell();   /* test pictures: o.crown true = your own, 'other' = Payton holds it */ if (crown) document.querySelector('.hwall').insertAdjacentHTML('afterbegin', `<div class="wallcrown">${crown}</div>`);
  /* a badge earned since the last look starts on the walnut side and turns over, one after another */
  [...fresh].forEach((id, k) => { const t = document.querySelector(`#badgeGrid .tl[data-id="${id}"]`); if (!t) return; t.classList.remove('won');
    setTimeout(() => t.classList.add('turn'), 450 + k * 380); });
  if (!o) localStorage.setItem(key, JSON.stringify(L.filter(b => b.lv).map(b => b.id)));
  document.querySelectorAll('#badgeGrid .tl[data-id]').forEach(c => c.onclick = () => BX[c.dataset.id] ? badgeCard(c.dataset.id) : badgeDetail(c.dataset.id));
  document.querySelectorAll('#badgeGrid [data-x]').forEach(c => c.onclick = () => badgeDetail(c.dataset.x));
  document.querySelectorAll('#badgeGrid [data-br]').forEach(c => c.onclick = () => brHistory()); return L.map(b => b.id); }
// the card for one badge: its level, how to earn it, the levels, its reward, and who in the family has it at which level
function badgeCard(id) { const b = BX[id]; if (!b) return; const v = lvOf(id), sec = b.secret && !v, pg = lvProg(id);
  const who = SLOTS.map(sl => { const w = lvOf(id, app.allBadges['s' + sl.slot] || (sl.slot === app.driver ? app.badges : {})); return `<span class="${w ? 'has lv' + w : ''}">${esc(nameOf(sl.slot))}${w && b.tiered ? ' · ' + LVN[w] : ''}</span>`; }).join('');
  const d = $('badgeDetail'); cardShow(d, true);
  d.innerHTML = `${medal(b, v)}<h3>${esc(sec ? 'Secret badge' : b.name)}</h3><small class="bring">${esc(RING_NAME[b.ring] === 'Center' ? 'Your first run' : RING_NAME[b.ring])} · ${esc(lvLabel(b, v))}</small>
    <p>${esc(sec ? 'Clue: ' + (b.hint || 'Keep your eyes open.') : b.how)}</p>${b.tiered && !sec ? `<p class="tiers">${esc(b.tiers)}</p>` : ''}
    ${pg && !sec ? `<div class="prog"><i style="width:${Math.min(100, pg[0] / pg[1] * 100)}%"></i></div><small class="pgt">${pg[0]} of ${pg[1]} for ${LVN[v + 1]}</small>` : ''}
    ${sec ? '' : `<p class="reward"><b>Reward:</b> ${esc(b.unlock)}</p>`}<div class="who">${who}</div><button class="btn secondary">Close</button>`;
  d.querySelector('button').onclick = () => cardShow(d, false); }
function badgeDetail(id) { const b = [...BADGES, FAR.BADGE, FAR.SPOT, FAR.FAITH].find(x => x.id === id); const mine = app.badges; const has = !!mine[id]; const [p, g] = badgeProgress(b, mine);
  const who = SLOTS.map(s => `<span class="${app.allBadges['s' + s.slot]?.[id] ? 'has' : ''}">${esc(nameOf(s.slot))}</span>`).join('');
  const d = $('badgeDetail'); cardShow(d, true);
  d.innerHTML = `${medal(b, has)}<h3>${b.secret && !has ? 'Secret badge' : esc(b.name)}</h3><p>${esc(b.hint)}</p>${g > 1 ? `<div class="prog"><i style="width:${p / g * 100}%"></i></div>` : ''}<div class="who">${who}</div><button class="btn secondary">Close</button>`;
  d.querySelector('button').onclick = () => cardShow(d, false); }
/* the badge card sits in the top layer where the phone has it (Dec 27), so the wall's turning tiles can never cover it */
// Critter Spotter's reward: a page with every animal this driver has seen, and the day each was first seen
const CRIT_NAME = { cattle: 'Cattle', 'mule deer': 'Mule deer', pronghorn: 'Pronghorn', 'wild horses': 'Wild horses', burros: 'Burros', coyote: 'Coyote', jackrabbit: 'Jackrabbit', rattlesnake: 'Rattlesnake' };
function wildShow(slot) { const m = badgesOf(slot), d = $('wildPage'), day = t => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  d.innerHTML = `<h3>${esc(nameOf(slot))}'s wildlife</h3><p class="sub">Every animal you've driven past on the trails.</p><ul class="wl">${CRITTERS.map(k => { const t = m['cr_' + k.replace(/ /g, '_')];
    return `<li class="${t ? 'seen' : ''}"><b>${CRIT_NAME[k]}</b><small>${t ? 'First seen ' + day(t) : 'Not seen yet'}</small></li>`; }).join('')}</ul><button class="btn secondary" id="wildClose">Close</button>`;
  cardShow(d, true); $('wildClose').onclick = () => cardShow(d, false); }
function cardShow(d, on) { d.hidden = !on; try { if (on && d.showPopover && !d.matches(':popover-open')) d.showPopover(); if (!on && d.hidePopover && d.matches(':popover-open')) d.hidePopover(); } catch (e) {} }
$('badgeBack').onclick = () => { cardShow($('badgeDetail'), false); show('home'); };
$('aboutOn').onclick = () => { drawAppIcon(); show('aboutScreen'); window.scrollTo(0, 0); };
function drawAppIcon() { const box = $('appIconBox'); box.hidden = !inApp; if (!inApp) return; const cur = appInfo?.icon || 'sundown';
  $('appIconPick').innerHTML = [['sundown', 'The Wheel', 'icon-180.png'], ['hex', 'Hex badge', 'icon-hex-180.png']].map(([k, l, src]) => `<button class="iconpick" data-icon="${k}" aria-pressed="${k === cur}"><img src="${src}" alt=""><span>${l}</span></button>`).join('');
  document.querySelectorAll('#appIconPick [data-icon]').forEach(b => b.onclick = () => { setAppIcon(b.dataset.icon); drawAppIcon(); });
  $('appVer').textContent = appInfo ? `App ${appInfo.version} (${appInfo.build})` : ''; }
$('aboutBack').onclick = () => show('home');
/* Dec 27 (Michael): Basque words and history, from the home screen and from About. The three secret badges' words show only once
   this driver has earned that badge, so the page never gives a secret away. */
const BQ_SECRET = [['artzaina', 'Artzaina', 'ahr-TSAI-nah', 'The shepherd', 'Artzain means shepherd. The name of a secret badge you have earned.'],
  ['hordago', 'Hordago', 'or-DAH-goh', 'There it is', 'The all-in bet in mus, a Basque card game first recorded in 1745. The name of a secret badge you have earned.'],
  ['zazpiak', 'Zazpiak Bat', 'SAHS-pee-ahk BAHT', 'The seven are one', 'A motto for the seven historic Basque provinces, four in Spain and three in France, first cited in 1836. The name of a secret badge you have earned.']];
function basquePage(back) { const mine = rwBadges(app.driver);
  $('bqSecret').innerHTML = BQ_SECRET.filter(([id]) => lvOf(id, mine) > 0).map(([, w, say, mean, body]) => `<div class="bq"><h4>${w}</h4><p class="say">${say}</p><p class="mean">${mean}</p><p>${body}</p></div>`).join('');
  $('basqueBack').onclick = () => { if (back === 'about') { show('aboutScreen'); } else show('home'); window.scrollTo(0, 0); }; show('basqueScreen'); window.scrollTo(0, 0); }
$('basqueOn').onclick = () => basquePage('home'); $('basqueFromAbout').onclick = () => basquePage('about');
$('badgeRow').onclick = () => { drawBadges(); drawCaches(); show('badgeScreen'); };

// bring the open finish line, Start button included, into view
function showOpenFL(at = 'nearest') { requestAnimationFrame(() => { const el = document.querySelector('#trails .trailopen'); if (el) el.scrollIntoView({ block: at, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }); }
function drawHome() {
  { const ch = $('drvChip'); $('drvFace').textContent = nameOf(app.driver).charAt(0); $('drvFace').style.background = FACE[app.driver]; $('drvName').textContent = nameOf(app.driver);
    const sw = canSwitch(), par = parentOf(app.me) && !FREE; $('drvSw').hidden = !sw && !par; $('drvSw').textContent = sw ? 'Switch' : 'Phones'; $('drivers').hidden = !sw; ch.disabled = !sw && !par;
    ch.onclick = () => { if (ch.disabled) return; const sh = $('drvSheet'), open = sh.hidden; sh.hidden = !open; ch.setAttribute('aria-expanded', open); if (open) drawPhones(); }; }
  $('drivers').innerHTML = SLOTS.map(s => `<button class="tile" data-slot="${s.slot}" aria-pressed="${s.slot === app.driver}"><span class="face" style="background:${FACE[s.slot]}">${esc(nameOf(s.slot)).charAt(0)}</span>${esc(nameOf(s.slot))}</button>`).join('');
  // Extras (Batch 23): basic paint colors for everyone, the paints, wheels, lights, horns and Barrett's gear that badges earn.
  // Everything earned is optional: each driver switches it on here (Michael, Dec 20: things you earn are optional in the menu).
  { const d = app.driver, hx = heldBy(d).length > 0, pr = $('paintRow'), cur = paintFor(d), P = paintsFor(d), RWS = rewardsFor(d), HN = hornsFor(d), on = rwOn(d), hc = hornFor(d); let h = '';
    const chip = (attr, val, label, pressed, cls = '') => `<button class="btn sm secondary ${cls}" data-${attr}="${val}" aria-pressed="${pressed}">${esc(label)}</button>`;
    h += `<div class="xrow wrap"><span>Paint</span>${P.map(([k, l, c]) => chip('p', k, l, cur === k, c ? 'pt ' + c : 'pt')).join('')}</div>`;
    if (RWS.length) h += `<div class="xrow wrap"><span>Earned</span>${RWS.map(r => chip('r', r.k, r.name, !!(r.k in on ? on[r.k] : r.k !== 'amber'))).join('')}</div>`;
    if (HN.length > 1) h += `<div class="xrow wrap"><span>Horn</span>${HN.map(([k, l]) => chip('horn', k, l, hc === k)).join('')}</div>`;
    if (hx) { const po = powOn(d); h += `<div class="xrow"><span>Loose Hex powers</span>${chip('h', 0, 'Off', !po)}${chip('h', 1, 'On', po)}</div>`; }
    if (lvOf('critter', badgesOf(d)) >= 3) h += `<div class="xrow"><span>Critter Spotter</span><button class="btn sm secondary" id="wildOpen">Wildlife page</button></div>`;
    pr.hidden = false; pr.innerHTML = h; $('extrasLbl').hidden = false;
    $('wildOpen')?.addEventListener('click', () => wildShow(d));
    pr.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { localStorage.setItem('sxs-paint-' + d, b.dataset.p); drawHome(); });
    pr.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const o = rwOn(d), k = b.dataset.r; o[k] = !(k in o ? o[k] : k !== 'amber'); localStorage.setItem('sxs-rw-' + d, JSON.stringify(o)); drawHome(); });
    pr.querySelectorAll('[data-horn]').forEach(b => b.onclick = () => { localStorage.setItem('sxs-horn-' + d, b.dataset.horn); A.unlock?.(); A.horn(b.dataset.horn); drawHome(); });
    pr.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { localStorage.setItem('sxs-hexpow-' + d, b.dataset.h); drawHome(); }); G.paint(cur); G.setRewards?.(rwLive(d)); }
  document.querySelectorAll('#drivers .tile').forEach(b => b.onclick = async () => { app.driver = +b.dataset.slot; localStorage.setItem('sxs-driver', app.driver); app.progress = await S.getProgress(app.driver).catch(() => ({})); app.realProgress = S.sandbox ? await S.getRealProgress(app.driver).catch(() => ({})) : app.progress; $('tbWipe').hidden = !S.sandbox || S.mode !== 'online' || app.driver !== 1; app.badges = app.allBadges['s' + app.driver] || {}; app.beaten = await S.getBeaten(app.driver).catch(() => []); app.challenges = await S.getChallenges(app.driver).catch(() => []); G.seat(app.driver); $('drvSheet').hidden = true; $('drvChip').setAttribute('aria-expanded', false); drawHome(); });
  const LS = LIST(), open = LS.length > TRAILS.length ? LS.length : unlockedCount(app.progress);
  { const k = LS.findIndex(t => t.id === app.trail); if (k < 0 || k >= open) app.trail = LS[open - 1].id; }
  const t = LS.find(t => t.id === app.trail);
  // hero card for the chosen finish line
  $('heroName').textContent = t.name; $('startPinName').textContent = t.name;
  const mine = app.bests[`${t.id}_s${app.driver}`]?.t; let rec = null; for (const sl of SLOTS) { const v = app.bests[`${t.id}_s${sl.slot}`]?.t; if (v && (!rec || v < rec.t)) rec = { t: v, s: sl.slot }; }
  $('heroStats').innerHTML = t.far ? `<div class="stat"><small>${t.roam ? 'PACE' : 'DISTANCE'}</small><b>${t.roam ? 'Easy' : (t.len / 1609).toFixed(1) + ' mi'}</b></div><div class="stat"><small>CLOCK</small><b>Off</b></div>` : `<div class="stat"><small>DISTANCE</small><b>${(t.len / 1609).toFixed(1)} mi</b></div><div class="stat"><small>YOUR BEST</small><b>${fmt(mine)}</b></div><div class="stat"><small>RECORD</small><b>${rec ? fmt(rec.t) : '–'}</b></div>`;
  // the finish picture and this run's forecast (Batch 10)
  { const fw = forecast(t), [tod, sky] = WX_CARD[fw] || [WEATHER[fw]?.label || '', '']; const pic = $('heroPic'), src = t.far ? '' : `img/finish/${t.id}${fw === 'snow' ? '-snow' : ''}.jpg`;   // snow days have their own picture of the finish, in snow
    pic.className = 'finpic wx-' + fw + (src ? '' : ' noimg'); const im = $('heroImg'); if (src && !im.src.endsWith(src)) im.src = src; im.alt = src ? `The finish at ${t.name}` : '';
    $('heroWx').innerHTML = `<span class="wxchip">${WX_ICON[fw === 'night' || fw === 'dusk' ? 'moon' : fw === 'sunset' || fw === 'morning' ? 'sunlow' : 'sun']}${tod}</span>${sky ? `<span class="wxchip">${WX_ICON[{ overcast: 'cloud', rain: 'rain', snow: 'snow', dust: 'dust', wind: 'wind' }[fw] || 'clear']}${sky}</span>` : ''}`; }
  const tags = []; if (t.fork === 'L' || t.fork === 'R') tags.push(t.fork === 'L' ? 'Left at the Y' : 'Right at the Y'); if (t.creeks) tags.push(t.creeks.length > 1 ? `${t.creeks.length} creek crossings` : 'Creek crossing'); if (t.shortcut) tags.push('Rumored shortcut'); if (t.secrets) tags.push(`${t.secrets.length} hidden ${t.secrets.length > 1 ? 'secrets' : 'secret'}`);
  $('heroSecrets').innerHTML = tags.map(x => `<span class="secret">${x}</span>`).join('');
  // finish lines: open ones, the next locked one, and a count of the rest
  const rows = LS.slice(0, Math.min(LS.length, open + 1)).map((tr, i) => { const locked = i >= open; const b = app.bests[`${tr.id}_s${app.driver}`]?.t;
    return `<button class="trail ${locked ? 'locked' : ''}" data-id="${tr.id}" aria-pressed="${tr.id === app.trail}" ${locked ? 'disabled' : ''}><span><span class="num">${String(i + 1).padStart(2, '0')}</span><span><b>${tr.name}</b><small>${locked ? 'Finish the trail above to open it' : tr.far ? (tr.roam ? 'Look around' : 'No clock, just a drive') : (b ? 'Your best ' + fmt(b) : 'Not run yet')}</small></span></span>${locked ? '<span class="lock">Locked</span>' : ''}</button>`; });
  const rest = LS.length - open - 1; if (rest > 0) rows.push(`<div class="more">${rest} more finish lines to unlock</div>`);
  // the chosen finish line opens in place: its details and the Start button sit right under its name
  const hero = $('hero'), fresh = app.openFL !== t.id; app.openFL = t.id;
  $('trails').innerHTML = rows.map(r => r.includes(`data-id="${t.id}"`) ? `<div class="trailopen">${r}</div>` : r).join('');
  const box = document.querySelector('#trails .trailopen'); if (box) { box.appendChild(hero); hero.classList.toggle('anim', fresh); }
  document.querySelectorAll('#trails .trail:not(.locked)').forEach(b => b.onclick = () => { if (b.dataset.id === app.trail) return; app.trail = b.dataset.id; localStorage.setItem('sxs-trail', app.trail); drawHome(); showOpenFL(); });
  // badges: earned first, then the ones still to hunt
  /* Batch 25: the count and the strip go by the honeycomb wall's 61 badges; they still counted the old list of 18 */
  const xb = Object.fromEntries(BADGES.filter(b => XTRA.includes(b.id)).map(b => [b.id, b])), BB = WALL.ORDER.map(id => BX[id] || xb[id]).filter(Boolean), has = b => wallLv(b.id) > 0;
  const got = BB.filter(has).length; $('badgeCount').textContent = `${got} of ${BB.length}`;
  const order = [...BB].sort((a, b) => (has(b) ? 1 : 0) - (has(a) ? 1 : 0));
  $('badgeRow').innerHTML = order.slice(0, 5).map(b => medal(b, has(b))).join('') + '<span class="all">See all ›</span>';
  // ghost picker (Batch 10): the family record, a button for each of the four of you, or no ghost. Anyone without a time here yet shows greyed out.
  const opts = [{ k: 'record', l: 'Record', sub: rec ? fmt(rec.t) : '' }, ...SLOTS.map(sl => { const b = app.bests[`${t.id}_s${sl.slot}`]; return { k: 's' + sl.slot, l: nameOf(sl.slot), sub: b ? fmt(b.t) : 'No time', off: !b }; }), { k: 'none', l: 'No ghost', sub: '' }];
  if (!opts.find(o => o.k === app.ghostPick && !o.off)) app.ghostPick = 'record';
  $('ghostPick').innerHTML = opts.map(o => `<button class="chipbtn${o.k[0] === 's' ? ' who' : ''}" data-k="${o.k}" aria-pressed="${o.k === app.ghostPick}"${o.off ? ' disabled' : ''}>${esc(o.l)}${o.sub ? `<small>${o.sub}</small>` : ''}</button>`).join('');
  document.querySelectorAll('#ghostPick .chipbtn:not([disabled])').forEach(b => b.onclick = () => { app.ghostPick = b.dataset.k; localStorage.setItem('sxs-ghost', app.ghostPick); drawHome(); });
  // someone beat your time
  const seen = +localStorage.getItem('sxs-seen-s' + app.driver) || 0; const nb = (app.beaten || []).filter(x => x.at > seen).at(-1); const bb = $('beaten');
  if (nb) { const tr = TRAILS.find(x => x.id === nb.trail); bb.hidden = false; bb.innerHTML = `<span><b>${esc(nameOf(nb.by))} beat your time</b>${tr ? tr.name : ''} by ${(nb.theirs - nb.t).toFixed(2)} s</span><span class="go">Race the ghost ›</span>`;
    bb.onclick = () => { localStorage.setItem('sxs-seen-s' + app.driver, Date.now()); app.trail = nb.trail; app.ghostPick = 's' + nb.by; drawHome(); showOpenFL('center'); }; } else bb.hidden = true;
  brHome();
  // Family Cup card
  const cup = cupInfo(); const lead = cupLeader(cup.key); const mineCup = (v => v && !cupOld(cup.key, v) ? v.t : undefined)(app.cup[`${cup.key}_s${app.driver}`]); const daysLeft = Math.max(0, Math.ceil((cup.ends - Date.now()) / 864e5));
  $('cup').hidden = false; $('cup').innerHTML = `${CUP_SVG}<span><small>FAMILY CUP · THIS WEEK</small><b>${esc(cup.trail.name)}</b><span class="sub twist">${esc(WEATHER[cup.wx].label)} · Twist: ${esc(cup.twist.name)}</span><span class="sub">${lead ? `Leader: ${esc(nameOf(lead.slot))} ${fmt(lead.t)}` : 'No times yet. Set the first one'}${mineCup ? ` · Yours ${fmt(mineCup)}` : ''} · ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left</span></span><span class="go">Run the Cup ›</span>`;
  $('cup').onclick = () => { A.unlock(); startRun(cup.trail, { cup: cup.key, wx: cup.wx }); };
  // a challenge waiting for this driver
  const ch = (app.challenges || []).at(-1); const cb = $('challenge');
  if (ch) { const tr = TRAILS.find(x => x.id === ch.trail); cb.hidden = false; const hl = ch.due ? Math.max(0, Math.ceil((ch.due - Date.now()) / 3600e3)) : null; cb.innerHTML = `<span><b>${esc(nameOf(ch.from))} called you out</b>${tr ? tr.name : ''}: beat ${fmt(ch.t)}${hl != null ? ` · ${hl} ${hl === 1 ? 'hour' : 'hours'} left` : ''}</span><span class="go">Take it ›</span>`;
    cb.onclick = () => { app.trail = ch.trail; app.ghostPick = 's' + ch.from; drawHome(); showOpenFL('center'); }; } else cb.hidden = true;
  // records (Batch 17): every open finish line with the family record and each of your bests; tap a time to race that ghost
  { const LS2 = LIST(), open2 = LS2.length > TRAILS.length ? LS2.length : unlockedCount(app.progress), rows = LS2.slice(0, open2).filter(tr => !tr.far);
    $('records').innerHTML = rows.map(tr => { const ts = SLOTS.map(sl => ({ s: sl.slot, t: app.bests[`${tr.id}_s${sl.slot}`]?.t })).filter(x => x.t); ts.sort((a, b) => a.t - b.t);
      return `<div class="rec"><div class="rhead"><b>${esc(tr.name)}</b>${ts[0] ? `<span class="crown">Record · ${esc(nameOf(ts[0].s))}</span>` : '<span class="crown none">No times yet</span>'}</div>${ts.length ? `<div class="rtimes">${ts.map((x, i) => `<button class="rt${i ? '' : ' top'}${x.s === app.driver ? ' me' : ''}" data-tr="${tr.id}" data-s="${x.s}" aria-label="Race ${esc(nameOf(x.s))}'s ghost on ${esc(tr.name)}"><small>${esc(nameOf(x.s))}</small><b>${fmt(x.t)}</b></button>`).join('')}</div>` : ''}</div>`; }).join('') || '<p class="muted small">Finish a run and your times show up here.</p>';
    document.querySelectorAll('#records .rt').forEach(b => b.onclick = () => { app.trail = b.dataset.tr; localStorage.setItem('sxs-trail', app.trail); app.ghostPick = 's' + b.dataset.s; localStorage.setItem('sxs-ghost', app.ghostPick); drawHome(); tab('drive'); showOpenFL('center'); }); }
  // rivalries: head-to-head trail wins against each family member
  $('rivals').innerHTML = SLOTS.filter(x => x.slot !== app.driver).map(x => { const [w2, l2] = headToHead(app.driver, x.slot); const cls = w2 > l2 ? 'lead' : w2 < l2 ? 'trail' : '';
    return `<div class="rival"><b>vs ${esc(nameOf(x.slot))}</b><span class="score ${cls}">${w2} – ${l2}</span><small>${w2 + l2 ? (w2 > l2 ? `You lead on ${w2} of ${w2 + l2} shared trails` : w2 < l2 ? `${esc(nameOf(x.slot))} leads on ${l2} of ${w2 + l2} shared trails` : 'Dead even') : 'No shared trails yet'}</small></div>`; }).join('');
  const wins = cupWins(); $('trophies').innerHTML = SLOTS.map(x => `<div class="trophy"><b>${wins[x.slot] || 0}</b><small>${esc(nameOf(x.slot))}</small></div>`).join('');
  { const se = cupSeason(new Date()), pts = seasonPoints(se.key), rows = SLOTS.map(x => ({ s: x.slot, p: pts[x.slot] || 0 })).sort((a, b) => b.p - a.p), any = rows.some(r => r.p);
    const prev = cupSeason(new Date(Date.now() - 95 * 864e5)), pp = seasonPoints(prev.key), champ = Object.entries(pp).sort((a, b) => b[1] - a[1])[0];
    const ck = SLOTS.filter(x => app.chicken?.['s' + x.slot]).map(x => nameOf(x.slot));
    $('season').innerHTML = `<div class="shead"><b>${se.name} season</b><small>4, 3, 2 and 1 points each week</small></div>${any ? rows.map((r, i) => `<div class="srow${r.s === app.driver ? ' me' : ''}"><span>${i + 1}. ${esc(nameOf(r.s))}</span><b>${r.p}</b></div>`).join('') : '<p class="snote">No Cup weeks finished yet this season.</p>'}${champ && prev.key !== se.key ? `<p class="snote">${prev.name} champion: ${esc(nameOf(+champ[0].slice(0)))}</p>` : ''}${ck.length ? `<p class="snote">Wearing the rubber chicken: ${ck.map(esc).join(', ')}</p>` : ''}`; }
  cupPodium();
  // family board for this trail
  const rowsB = SLOTS.map(s => ({ s: s.slot, t: app.bests[`${t.id}_s${s.slot}`]?.t })).sort((a, b) => (a.t ?? 1e9) - (b.t ?? 1e9));
  const myT = app.bests[`${t.id}_s${app.driver}`]?.t;
  $('board').innerHTML = rowsB.map((r, i) => `<div><span>${i === 0 && r.t ? '<span class="crown lead1" role="img" aria-label="Family record">' + BR.pic('star') + '</span> ' : ''}${esc(nameOf(r.s))}${rowIcons(r.s)}</span><span><b>${fmt(r.t)}${app.bests[`${t.id}_s${r.s}`]?.hex?.length ? '<span class="hexmark" role="img" aria-label="Set while holding a Loose Hex"></span>' : ''}</b>${r.t ? `<button class="mini" data-watch="${r.s}">Watch</button>` : ''}${r.s !== app.driver && myT ? `<button class="mini" data-ch="${r.s}">Challenge</button>` : ''}</span></div>`).join('');
  document.querySelectorAll('#board [data-ch]').forEach(b => b.onclick = () => sendChallenge(+b.dataset.ch, t));
  document.querySelectorAll('#board [data-watch]').forEach(b => b.onclick = async () => { const g = await S.getGhost(`${t.id}_s${b.dataset.watch}`).catch(() => null); if (!g?.d) { toast('No replay saved', 'Run it again to record one'); return; } startRun(t, { replay: { t: g.t, slot: g.slot, s: S.unpackGhost(g.d), wx: g.wx } }); });
  drawHexTray(); drawLicenses();
}
// ---------- Weekly Family Cup ----------
function cupInfo(at = new Date()) { const day = (at.getDay() + 6) % 7; const mon = new Date(at.getFullYear(), at.getMonth(), at.getDate() - day); const ends = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 7);
  const key = 'W' + mon.getFullYear() + String(mon.getMonth() + 1).padStart(2, '0') + String(mon.getDate()).padStart(2, '0'); const n = Math.floor((mon.getTime() + 3 * 864e5) / 6048e5);
  return { key, trail: BASE_TRAILS[n % 6], wx: ['sunset', 'night', 'morning', 'dust', 'midday', 'wind'][n % 6], ends, mon, twist: CUP_TWISTS[n % CUP_TWISTS.length] }; }
// Batch 25 (Michael, Dec 25: "All 4"): a twist on every week's Cup run. None of them changes how the General drives; they change the rules.
const CUP_TWISTS = [{ id: 'tank', name: 'Half a tank', note: 'Everyone starts the Cup run with half a tank.' },
  { id: 'clean', name: 'Clean sheet', note: 'Every hit adds 2 seconds to your Cup time.' },
  { id: 'cans', name: 'Can grab', note: 'Every can you pick up takes half a second off your Cup time.' },
  { id: 'noboost', name: 'No boosts', note: 'The gold boosts are off the road for the Cup run.' },
  { id: 'blind', name: 'No ghost', note: 'No ghost to chase: just you and the clock.' }];
// the Cup time: the run's time with this week's twist applied. Best times and records always keep the plain time.
const cupTime = R => R.t + (R.cupTw === 'clean' ? 2 * (R.cupHits || 0) : 0) - (R.cupTw === 'cans' ? .5 * (R.cupCans || 0) : 0);
// 2 season points: every finished week, 4 for first, 3, 2 and 1. Seasons follow the weather: winter Dec-Feb, spring, summer, fall.
const cupSeason = d => { const m = d.getMonth(), y = d.getFullYear(); const q = m === 11 ? 0 : Math.floor((m + 1) / 3); return { key: (m === 11 ? y + 1 : y) + '-' + q, name: ['Winter', 'Spring', 'Summer', 'Fall'][q] }; };
const weekDate = k => new Date(+k.slice(1, 5), +k.slice(5, 7) - 1, +k.slice(7, 9));
function cupRank(key) { return Object.entries(app.cup).filter(([k, v]) => k.startsWith(key + '_s') && !cupOld(key, v)).map(([k, v]) => ({ slot: +k.split('_s')[1], t: v.t })).sort((a, b) => a.t - b.t); }
function seasonPoints(season) { const cur = cupInfo().key, pts = {}; const keys = new Set(Object.keys(app.cup).map(k => k.split('_s')[0]).filter(k => k < cur && cupSeason(weekDate(k)).key === season));
  for (const k of keys) cupRank(k).slice(0, 4).forEach((r, i) => { pts[r.slot] = (pts[r.slot] || 0) + [4, 3, 2, 1][i]; }); return pts; }
function lastWeekKey() { const c = cupInfo(); return cupInfo(new Date(c.mon.getTime() - 3 * 864e5)).key; }
// 3 the Cup flag flies on last week's winner's General all week
const cupFlagSlot = () => cupRank(lastWeekKey())[0]?.slot || 0;
/* Dec 27: ten runs got shorter. If this week's Cup run is one of them, times set on its old length don't count this week (past weeks stand) */
const cupOld = (key, v) => key === cupInfo().key && cupInfo().trail.relaid27 && (v.lay || 0) < 27;
function cupLeader(key) { let best = null; for (const [k, v] of Object.entries(app.cup)) { if (!k.startsWith(key + '_s') || cupOld(key, v)) continue; const slot = +k.split('_s')[1]; if (!best || v.t < best.t) best = { slot, t: v.t }; } return best; }
function cupWins() { const cur = cupInfo().key; const keys = new Set(Object.keys(app.cup).map(k => k.split('_s')[0]).filter(k => k < cur)); const wins = {}; for (const k of keys) { const l = cupLeader(k); if (l) wins[l.slot] = (wins[l.slot] || 0) + 1; } return wins; }
const CUP_SVG = '<svg class="cupic" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="cupG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d2"/><stop offset=".3" stop-color="#f0c95e"/><stop offset=".58" stop-color="#b07a22"/><stop offset=".8" stop-color="#f7dc8a"/><stop offset="1" stop-color="#6e4710"/></linearGradient></defs><path d="M14 9H7v4a7 7 0 0 0 8 7M34 9h7v4a7 7 0 0 1-8 7" fill="none" stroke="url(#cupG)" stroke-width="3"/><path d="M13 5h22v11a11 11 0 0 1-22 0z" fill="url(#cupG)"/><path d="M16 7.5h3v9a8 8 0 0 0 1.5 4.7A8.5 8.5 0 0 1 16 14z" fill="#fff" opacity=".45"/><path d="M22 26h4v6h-4z" fill="#b07a22"/><path d="M17 32h14l2 4H15z" fill="url(#cupG)"/><rect x="12" y="36" width="24" height="6" rx="1.5" fill="#2a2018" stroke="url(#cupG)" stroke-width="1.2"/><path d="M24 8l5 2.9v5.7l-5 2.9-5-2.9v-5.7z" fill="#7a2e1a" stroke="#fff6d2" stroke-width="1"/></svg>';
// ---------- rivalries ----------
function headToHead(a, b) { let w = 0, l = 0; for (const t of TRAILS) { const x = app.bests[`${t.id}_s${a}`]?.t, y = app.bests[`${t.id}_s${b}`]?.t; if (x && y) { if (x < y) w++; else if (y < x) l++; } } return [w, l]; }
async function sendChallenge(to, trail) { const mine = app.bests[`${trail.id}_s${app.driver}`]?.t; if (!mine) return; const list = await S.getChallenges(to).catch(() => []);
  list.push({ from: app.driver, trail: trail.id, t: mine, at: Date.now(), due: Date.now() + CALLOUT_MS }); await S.setChallenges(to, list).catch(() => {}); toast('Call-out sent', `${nameOf(to)} has 48 hours to beat ${fmt(mine)} on ${trail.name}`); }
// 3 the podium: once, the first time each driver opens the game in a new Cup week, if anyone ran last week's Cup
function cupPodium(force) { const key = lastWeekKey(), seen = 'sxs-podium-' + app.driver; if (!force && localStorage.getItem(seen) === key) return; const r = cupRank(key); if (!r.length) return;
  localStorage.setItem(seen, key); const lw = cupInfo(new Date(weekDate(key).getTime() + 3 * 864e5)); const at = i => r[i] ? `<b>${esc(nameOf(r[i].slot))}</b><span>${fmt(r[i].t)}</span>` : '<b>&nbsp;</b><span>&nbsp;</span>';
  const el = document.createElement('div'); el.className = 'podium'; el.innerHTML = `<div class="pbox"><small>Family Cup · last week</small><h2>${esc(lw.trail.name)}</h2><p class="sub">${esc(WEATHER[lw.wx].label)} · ${esc(lw.twist.name)}</p>
    <div class="steps"><div class="st p2">${at(1)}<div class="blk">2</div></div><div class="st p1">${CUP_SVG}${at(0)}<div class="blk">1</div></div><div class="st p3">${at(2)}<div class="blk">3</div></div></div>
    ${r[3] ? `<p class="fourth">4th: ${esc(nameOf(r[3].slot))} ${fmt(r[3].t)}</p>` : ''}<p class="flagnote">The Cup flag flies on ${esc(nameOf(r[0].slot))}'s General all week.</p><button class="btn">Nice</button></div>`;
  document.body.appendChild(el); A.badge?.(); el.querySelector('button').onclick = () => el.remove(); }
// 4 call-outs (Batch 25): 48 hours to beat the time. Miss it and the rubber chicken rides on your light bar until you win a call-out back.
const CALLOUT_MS = 48 * 3600e3;
async function calloutsDue() { const slot = app.driver, now = Date.now(), list = app.challenges || []; const late = list.filter(c => c.due && c.due < now); if (!late.length || S.sandbox) return;
  app.challenges = list.filter(c => !late.includes(c)); await S.setChallenges(slot, app.challenges).catch(() => {});
  if (!app.chicken?.['s' + slot]) { const v = { since: now, by: late.at(-1).from }; (app.chicken ||= {})['s' + slot] = v; await S.setChicken(slot, v).catch(() => {});
    setTimeout(() => toast('The rubber chicken is yours', `${nameOf(v.by)}'s call-out ran out. Win a call-out to take it off.`), 900); } }
// ---------- Bragging Rights (Batch 21; Michael's approved spec, Dec 20: /mnt/project-files/sxs-game/badges/bragging-rights-challenge-spec.md) ----------
// The first family member to earn every other badge claims it. "Every other badge" is the 18 Nevada badges on the board; the badges of the
// last run never count and no total is ever shown, so nothing hints at it. Hidden on every board until claimed. Only a player with every other
// badge can challenge; the holder may decline 4 in a row and the 5th has no Decline (the count is never shown); the holder picks any unlocked
// trail; each racer gets 3 runs and the best single time wins; the winner takes or keeps the crown. The holder's name goes on the water tower
// and they get the gold paint while they hold it. Tapping the crown shows every holder for good.
const BR_RUNS = 3, BR_FREE_DECLINES = 4;
const allOther = slot => { const m = slot === app.driver ? app.badges : app.allBadges['s' + slot] || {}; return WALL.ORDER.every(id => BX[id] ? lvOf(id, m) > 0 : !!m[id]); };   // every badge on the board, at any level (Batch 23)
const brDay = ts => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const brHolder = () => app.br?.holder || null;
async function brSave() { await S.setBR(app.br).catch(() => {}); setTowerName(brHolder() ? nameOf(brHolder()) : null); }
async function brCheckClaim() {
  if (brHolder()) return; const s = SLOTS.find(sl => allOther(sl.slot)); if (!s) return;
  const now = Date.now(); app.br = { holder: s.slot, since: now, declines: 0, history: [{ slot: s.slot, how: 'first', start: now }], ch: null, last: null };
  await brSave(); localStorage.setItem('sxs-paint-' + s.slot, 'gold');
  if (s.slot === app.driver) setTimeout(() => toast('Bragging Rights', 'Every badge. The crown is yours, your name is on the water tower and the gold paint is on.'), 600);
}
// the crown medal: gold with the holder's name on the nameplate for the holder, dark iron "Claimed by" for everyone else
function crownMedal(gold, name) { const id = 'cr' + (medalN++);
  const rim = gold ? ['#fff6d2', '#f0c95e', '#b07a22', '#f7dc8a', '#6e4710'] : ['#8a857e', '#4b4742', '#2a2724', '#5e5953', '#161412'];
  const field = gold ? '#7a5512' : '#1d1a17', art0 = gold ? '#fff2c0' : '#7a736b', art1 = gold ? '#d9a63c' : '#4a443e';
  const rivets = [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i - Math.PI / 2; return `<circle cx="${(50 + 45.5 * Math.cos(a)).toFixed(1)}" cy="${(56 + 45.5 * Math.sin(a)).toFixed(1)}" r="2.6" fill="url(#${id}v)"/>`; }).join('');
  const nm = esc(String(name || '').toUpperCase());
  return `<svg class="medal crown${gold ? ' earned' : ''}" viewBox="0 0 100 112" aria-hidden="true"><defs>
    <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${rim[0]}"/><stop offset=".28" stop-color="${rim[1]}"/><stop offset=".55" stop-color="${rim[2]}"/><stop offset=".78" stop-color="${rim[3]}"/><stop offset="1" stop-color="${rim[4]}"/></linearGradient>
    <radialGradient id="${id}f" cx=".42" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity="${gold ? .25 : .05}"/><stop offset=".4" stop-color="${field}" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
    <linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${art0}"/><stop offset="1" stop-color="${art1}"/></linearGradient>
    <radialGradient id="${id}v" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${gold ? '#fffbe8' : '#b8b2aa'}"/><stop offset="1" stop-color="${gold ? '#8a5c16' : '#2e2b28'}"/></radialGradient>
    <filter id="${id}s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.1" flood-color="#000" flood-opacity=".55"/></filter>
    <clipPath id="${id}c"><polygon points="${hexPts(50)}"/></clipPath></defs>
    <polygon points="${hexPts(50)}" fill="url(#${id}r)"/><polygon points="${hexPts(42.5)}" fill="${gold ? '#3a2408' : '#0e0d0c'}"/><polygon points="${hexPts(40.5)}" fill="${field}"/>
    <polygon points="${hexPts(40.5)}" fill="url(#${id}f)"/><polygon points="${hexPts(35)}" fill="none" stroke="${gold ? 'rgba(255,236,180,.5)' : 'rgba(255,255,255,.1)'}" stroke-width=".9"/>${rivets}
    <g filter="url(#${id}s)"><g transform="translate(27.5 24) scale(1.88)"><path d="M3.5 17.5L2.5 8l5 4L12 4.5l4.5 7.5 5-4-1 9.5Z M4 14.8h16v.9H4Z M12 9.2l1.4 2-1.4 2-1.4-2Z" fill="url(#${id}a)" fill-rule="evenodd" stroke="rgba(0,0,0,.45)" stroke-width=".35"/></g></g>
    ${gold ? '' : `<text x="50" y="${nm ? 66.5 : 76}" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="6" letter-spacing=".9" fill="#a39b90">CLAIMED BY</text>`}
    <rect x="23" y="${gold ? 66 : 69}" width="54" height="12" rx="2.2" fill="${gold ? '#1e1408' : '#0c0b0a'}" stroke="${gold ? '#f0c95e' : '#6a645d'}" stroke-width="1.1"/>
    <text x="50" y="${gold ? 75.3 : 78.3}" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="${nm.length > 7 ? 8 : 9.4}" letter-spacing=".9" fill="${gold ? '#f7dc8a' : '#d8d2c8'}">${nm}</text>
    <g clip-path="url(#${id}c)">${gold ? `<rect class="sheen" x="-60" y="-10" width="26" height="140" fill="rgba(255,255,255,.28)" transform="rotate(20 50 56)"/>` : ''}</g></svg>`; }
function brCell() { const h = brHolder(); if (!h) return ''; const mine = h === app.driver;
  return `<button class="bcell brcell" data-br="1">${crownMedal(mine, nameOf(h))}<b>Bragging Rights</b><small>${mine ? 'Yours while you hold it' : 'Claimed by ' + esc(nameOf(h))}</small></button>`; }
// the card that opens from the crown: who holds it since when, every holder for good, and the challenge button for a player who can challenge
function brHistory() { const B = app.br, h = B.holder; const list = [...(B.history || [])].reverse();
  const how = e => e.how === 'first' ? 'claimed it first' : `took it from ${esc(nameOf(e.from))}${e.trail ? ' on ' + esc(TRAILS.find(t => t.id === e.trail)?.name || '') : ''}`;
  const rows = list.map(e => `<div class="brrow"><span><b>${esc(nameOf(e.slot))}</b> · ${how(e)}</span><span class="when">${brDay(e.start)} – ${e.end ? brDay(e.end) : 'now'}</span></div>`).join('');
  const d = app.driver, canCh = d !== h && allOther(d), pend = B.ch;
  let act = '';
  if (canCh && !pend) act = `<button class="btn" id="brAsk">Challenge ${esc(nameOf(h))}</button>`;
  else if (pend && pend.from === d && pend.state === 'asked') act = `<p class="muted small">Waiting for ${esc(nameOf(h))} to answer your challenge.</p>`;
  else if (pend && pend.state === 'on' && (d === h || d === pend.from)) act = `<p class="muted small">The race is on at ${esc(TRAILS.find(t => t.id === pend.trail)?.name || '')}.</p>`;
  else if (pend && pend.state === 'asked' && d !== h) act = `<p class="muted small">${esc(nameOf(pend.from))} has already called out ${esc(nameOf(h))}.</p>`;
  else if (d !== h) act = `<p class="muted small">Earn every other badge to challenge for it.</p>`;
  brModal(`<small class="kick">Bragging Rights</small><h2>Held by ${esc(nameOf(h))} since ${brDay(B.since)}</h2><div class="brlist">${rows}</div>${act}<div class="row"><button class="btn secondary" id="brClose">Close</button></div>`);
  $('brClose').onclick = () => brModal(null);
  if ($('brAsk')) $('brAsk').onclick = async () => { app.br.ch = { from: d, at: Date.now(), state: 'asked' }; await brSave(); haptic('success'); toast('Challenge sent', `${nameOf(h)} gets it next time they open the game`); brModal(null); drawBadges(); }; }
function brModal(html) { let m = $('brModal'); if (!m) { m = document.createElement('div'); m.id = 'brModal'; m.className = 'brmodal'; document.body.appendChild(m); }
  if (!html) { m.hidden = true; m.innerHTML = ''; return; } m.hidden = false; m.innerHTML = `<div class="brcard">${html}</div>`; }
// on the home screen: the holder's challenge card, the race banner for both racers, the challenger's "they said no" note, and the result card
function brHome() { const B = app.br || {}, h = B.holder, d = app.driver, bar = $('brBar'); if (!bar) return; bar.hidden = true;
  if (!h) return;
  if (B.last && !(B.last.seen || {})['s' + d] && (B.last.a === d || B.last.b === d)) return brResult();
  const C = B.ch;
  if (C && C.state === 'asked' && d === h) {
    const last = (B.declines || 0) >= BR_FREE_DECLINES;
    brModal(`<small class="kick">Bragging Rights challenge</small><h2>${esc(nameOf(C.from))} wants your crown${last ? '. The race is on.' : ''}</h2>
      <p>${last ? "This time there's no way out. Pick your trail." : `${esc(nameOf(C.from))} has every badge and is calling you out. Accept and you pick the trail.`}</p>
      <div class="row">${last ? '<button class="btn" id="brPick">Pick the trail</button>' : '<button class="btn" id="brPick">Accept</button><button class="btn secondary" id="brNo">Decline</button>'}</div>`);
    $('brPick').onclick = brPickTrail;
    if ($('brNo')) $('brNo').onclick = async () => { app.br.declines = (app.br.declines || 0) + 1; app.br.note = { to: C.from, from: h, at: Date.now() }; app.br.ch = null; await brSave(); brModal(null); drawHome(); };
    return; }
  if (B.note && B.note.to === d) { bar.hidden = false; bar.innerHTML = `<span><b>${esc(nameOf(B.note.from))} said not this time</b>Bragging Rights · you can call them out again</span><span class="go">OK ›</span>`;
    bar.onclick = async () => { app.br.note = null; await brSave(); drawHome(); }; return; }
  if (C && C.state === 'on' && (d === h || d === C.from)) { const tr = TRAILS.find(t => t.id === C.trail), mine = (C.runs || {})['s' + d] || [], left = BR_RUNS - mine.length, other = d === h ? C.from : h;
    const best = mine.filter(x => x).sort((a, b) => a - b)[0];
    bar.hidden = false; bar.classList.add('br');
    bar.innerHTML = left > 0 ? `<span><b>Bragging Rights race</b>${esc(tr?.name || '')} against ${esc(nameOf(other))} · ${left} of ${BR_RUNS} runs left${best ? ' · your best ' + fmt(best) : ''}</span><span class="go">Race ›</span>`
      : `<span><b>Bragging Rights race</b>${esc(tr?.name || '')} · your 3 runs are in${best ? ', best ' + fmt(best) : ''}. Waiting on ${esc(nameOf(other))}.</span>`;
    bar.onclick = left > 0 ? () => { A.unlock(); app.trail = C.trail; localStorage.setItem('sxs-trail', C.trail); startRun(tr, { br: true }); } : null; }
}
function brPickTrail() { const LS = TRAILS.slice(0, unlockedCount(app.progress));
  brModal(`<small class="kick">Bragging Rights</small><h2>Pick the trail</h2><p>${esc(nameOf(app.br.ch.from))} races you there. Each of you gets ${BR_RUNS} runs, best single time wins. Weather is random like every run.</p>
    <div class="brtrails">${LS.map(t => `<button class="chipbtn" data-t="${t.id}">${esc(t.name)}</button>`).join('')}</div>`);
  document.querySelectorAll('#brModal [data-t]').forEach(b => b.onclick = async () => { const C = app.br.ch; C.state = 'on'; C.trail = b.dataset.t; C.on = Date.now(); C.runs = { ['s' + app.br.holder]: [], ['s' + C.from]: [] }; C.wx = { ['s' + app.br.holder]: [], ['s' + C.from]: [] };
    app.br.declines = 0; await brSave(); brModal(null); drawHome(); }); }
// a finished (or lost) run on the race trail counts for a racer until their 3 are used; when both have 3, the crown is settled
async function brRun(R, finished) { const B = app.br, C = B?.ch, d = app.driver; if (!C || C.state !== 'on' || R.trail.id !== C.trail || R.replay || R.tut) return;
  const k = 's' + d; if (!C.runs[k] || C.runs[k].length >= BR_RUNS) return;
  C.runs[k].push(finished ? +R.t.toFixed(2) : 0); C.wx[k].push(R.wx); const h = B.holder, ch = C.from;
  const done = C.runs['s' + h].length >= BR_RUNS && C.runs['s' + ch].length >= BR_RUNS;
  if (done) { const best = s => { const v = C.runs['s' + s].map((t, i) => [t, C.wx['s' + s][i]]).filter(x => x[0] > 0).sort((a, b) => a[0] - b[0])[0]; return v || [0, null]; };
    const [th, wh] = best(h), [tc, wc] = best(ch), took = tc > 0 && (!th || tc < th), now = Date.now();
    if (took) { const cur = B.history.at(-1); if (cur) cur.end = now; B.history.push({ slot: ch, how: 'took', from: h, trail: C.trail, start: now }); B.holder = ch; B.since = now; localStorage.setItem('sxs-paint-' + ch, 'gold'); }
    B.last = { a: h, b: ch, winner: took ? ch : h, took, th, tc, trail: C.trail, wx: took ? wc : wh, at: now, seen: {} }; B.ch = null; B.declines = 0; }
  await brSave(); return done; }
function brResult() { const L = app.br.last, tr = TRAILS.find(t => t.id === L.trail), wx = WEATHER[L.wx]?.label || '';
  const row = (s, t) => `<div class="brrow"><span><b>${esc(nameOf(s))}</b>${s === L.winner ? ' ★' : ''}</span><span class="when">${t ? fmt(t) : 'no finish'}</span></div>`;
  brModal(`<div class="brsun"><small class="kick">${L.took ? 'New holder of Bragging Rights' : 'Still the holder of Bragging Rights'}</small><h2>${esc(nameOf(L.winner))}</h2></div>
    <div class="brlist">${row(L.b, L.tc)}${row(L.a, L.th)}</div><p class="muted small">${esc(tr?.name || '')}${wx ? ' · ' + esc(wx) : ''} · best of ${BR_RUNS} runs each</p><div class="row"><button class="btn" id="brOk">OK</button></div>`);
  $('brOk').onclick = async () => { app.br.last.seen = { ...(app.br.last.seen || {}), ['s' + app.driver]: 1 }; await brSave(); brModal(null); drawHome(); }; }
const setTowerName = n => { globalThis.__sxsTowerName = n || null; };
const heldBy = slot => HEXES.filter(h => app.hexes[h.id]?.holder === slot).map(h => h.id);
function drawHexTray() { $('hexTray').innerHTML = HEXES.map(h => { const r = app.hexes[h.id]; const holder = r?.holder; const tr = TRAILS.find(t => t.id === (r?.trail || h.trail));
  const where = holder ? `Held by ${esc(nameOf(holder))}` : `Loose on ${tr ? tr.name : 'a trail'}`; const lock = app.hexLocks[`${h.id}_s${app.driver}`] || 0;
  return `<div class="hexcard ${holder === app.driver ? 'mine' : ''} ${holder ? '' : 'loose'}" title="${esc(h.power)}"><span class="tok">${BR.hexPic(h.id)}</span><b>${h.name}</b><small>${where}${lock > 0 ? ` · ${lock} ${lock === 1 ? 'run' : 'runs'} until you can grab it` : ''}</small></div>`; }).join(''); }
function drawCaches() { const n = Object.values(app.caches).filter(c => c['s' + app.driver]).length; $('cacheCount').textContent = `${n} of ${TRAILS.length}`;
  $('cacheList').innerHTML = TRAILS.map(t => { const c = app.caches[t.id] || {}; const mine = !!c['s' + app.driver]; const who = SLOTS.filter(s => c['s' + s.slot]).map(s => esc(nameOf(s.slot))).join(', ');
    return `<div class="cache ${mine ? 'found' : ''}"><span><b>${t.name}</b><small>${mine ? 'Prize: ' + CACHES[t.id] : 'Not found yet'}</small></span><span class="sig">${who ? 'Logbook: ' + who : ''}</span></div>`; }).join(''); }
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
$('famBtn').onclick = () => { buildFamilyForm(); show('family'); $('family').scrollTop = 0; };
$('famCancel').onclick = () => { document.activeElement?.blur?.(); show('home'); };   // nothing is saved; the form is filled in again from the saved names next time
{ const ps = $('pvSeason'), ph = $('pvHoliday'); const today = SEASONS[seasonOf()], hn = holidaysOn().map(id => HOLIDAYS.find(h => h.id === id).name).join(', ') || 'none';
  ps.innerHTML = `<option value="">By date (${today})</option>` + Object.entries(SEASONS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  ph.innerHTML = `<option value="">By date (${hn})</option><option value="none">No holiday</option>` + HOLIDAYS.map(h => `<option value="${h.id}">${h.name}</option>`).join('') + '<option value="bday">Birthday surprise (preview for the driver)</option>';
  ps.value = localStorage.getItem('sxs-prev-season') || ''; ph.value = localStorage.getItem('sxs-prev-holiday') || '';
  ps.onchange = () => localStorage.setItem('sxs-prev-season', ps.value); ph.onchange = () => localStorage.setItem('sxs-prev-holiday', ph.value); }
{ const g = $('pvAA'); if (g) { g.value = localStorage.getItem('sxs-noaa') === '1' ? 'off' : 'on'; g.onchange = () => { if (g.value === 'off') localStorage.setItem('sxs-noaa', '1'); else localStorage.removeItem('sxs-noaa'); location.reload(); }; } }
// the Test drive box is one line until you tap it; anything not on its normal setting is named on that line
function drawTestBox() { const g = k => localStorage.getItem('sxs-' + k) || '', h = g('prev-holiday'), set = [];
  if (SEASONS[g('prev-season')]) set.push('Season: ' + SEASONS[g('prev-season')]);
  if (h === 'none') set.push('Holidays off'); else if (h === 'bday') set.push('Birthday surprise'); else { const x = HOLIDAYS.find(y => y.id === h); if (x) set.push('Holiday: ' + x.name); }
  if (g('grip') === 'new') set.push('New ground grip'); if (g('touchchk') === '1') set.push('Touch check on');
  const open = $('testBanner').classList.contains('open'); $('tbSet').textContent = set.join(' · '); $('tbSet').hidden = open || !set.length; $('tbGo').textContent = open ? 'Close' : 'Options ›'; $('tbFold').setAttribute('aria-expanded', open); }
$('tbFold').onclick = () => { $('testBanner').classList.toggle('open'); drawTestBox(); };
drawTestBox();
$('tbOn').onclick = async () => { if (await BR.ask(BR.ASK.testOn)) { S.setSandbox(true); home(); } };
$('tbOff').onclick = async () => { if (await BR.ask(BR.ASK.testOff)) { S.setSandbox(false); home(); } };   // asks first, and sits apart from the other options (Michael, Dec 25: Test drive went away)
// Test drive touch check (Michael, Dec 25: on the Home Screen app "I have to touch lower than I should have to"): one screenshot shows
// where the game registers each finger and how big the phone says the page is. Test drive only; nothing is saved or sent.
{ const box = $('touchChk'), info = $('tcInfo'), btn = $('tbTouch'), dots = new Map(); let last = null, tick = 0;
  const want = () => localStorage.getItem('sxs-touchchk') === '1', on = () => S.sandbox && want();
  const label = () => { if (btn) btn.textContent = 'Touch check: ' + (want() ? 'On' : 'Off'); };
  const R4 = el => { if (!el || !el.getClientRects().length) return '-'; const r = el.getBoundingClientRect(); return `${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)}`; };
  const draw = () => { label(); const v = on(); box.hidden = !v; if (!v) { clearInterval(tick); tick = 0; return; } if (!tick) tick = setInterval(draw, 500);
    const vv = window.visualViewport, pc = getComputedStyle($('tcProbe')), px = k => Math.round(parseFloat(pc[k]) || 0);
    const home = navigator.standalone ? 'yes (standalone)' : matchMedia('(display-mode: fullscreen)').matches ? 'yes (fullscreen)' : matchMedia('(display-mode: standalone)').matches ? 'yes (standalone)' : 'no (browser)';
    const el = last ? document.elementFromPoint(last.x, last.y) : null, nm = el ? (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName.toLowerCase()) : '-';
    const inRun = !!run && !$('hud').hidden && getComputedStyle($('hud')).visibility !== 'hidden';
    // on the menus it sits low and short, clear of Names and the Test drive buttons (Michael's screenshot, Dec 25)
    info.classList.toggle('menu', !inRun); info.textContent = [`TOUCH CHECK  ${VERSION}`, `Home Screen app: ${home}`, `page ${innerWidth} x ${innerHeight}   screen ${screen.width} x ${screen.height}   gap ${GAP}   strip ${STRIP.state}`,
      `visual viewport ${vv ? Math.round(vv.width) + ' x ' + Math.round(vv.height) + '  top ' + Math.round(vv.offsetTop) : '-'}   doc ${document.documentElement.clientHeight}`,
      `safe area  top ${px('paddingTop')}  bottom ${px('paddingBottom')}  left ${px('paddingLeft')}  right ${px('paddingRight')}`,
      `canvas ${R4(renderer.domElement)}`, `dash ${R4($('dash'))}`, `gas ${R4($('cG'))}`, `brake ${R4($('cB'))}`, `steer ${R4($('steerZone'))}   tabs ${R4($('tabbar'))}`,
      `last finger ${last ? Math.round(last.x) + ',' + Math.round(last.y) : '-'} on ${nm}`, `tap fix ${FIX ? FIX.dx + ', ' + FIX.dy + ' (for ' + FIX.w + ' x ' + FIX.h + ')' : 'none'}`, `game hears  gas ${input.g ? 'ON' : 'off'}  brake ${input.b ? 'ON' : 'off'}  steer ${input.ax == null ? 'off' : input.ax.toFixed(2)}`, `page shift ${SHIFT}`, ...SHLOG].filter(l => inRun || !/^(canvas|dash|gas|brake|game hears)/.test(l)).map(l => inRun ? l : l.replace(/^steer .*?(tabs)/, '$1')).join('\n'); };
  const touch = e => { if (!on()) return; for (const [k, d] of dots) if (![...e.touches].some(t => 't' + t.identifier === k)) { d.remove(); dots.delete(k); }
    for (const t of e.touches) { const k = 't' + t.identifier; let d = dots.get(k); if (!d) { d = document.createElement('span'); d.className = 'tdot'; d.appendChild(document.createElement('b')); box.appendChild(d); dots.set(k, d); }
      d.style.left = t.clientX + 'px'; d.style.top = t.clientY + 'px'; d.firstChild.textContent = Math.round(t.clientX) + ',' + Math.round(t.clientY); last = { x: t.clientX, y: t.clientY }; } info.classList.toggle('low', !!last && last.y < innerHeight * .3 && last.x > innerWidth * .35);
    draw(); };
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(ev, e => setTimeout(() => touch(e), 0), { capture: true, passive: true });
  if (btn) btn.onclick = () => { localStorage.setItem('sxs-touchchk', want() ? '0' : '1'); draw(); };
  window.touchCheck = draw; label(); setTimeout(draw, 0); }   // not during start-up: the panel reads things set up further down this file, and drawing it now stopped the game from loading (Michael, Dec 25)
// browser taps (menus, horn, light bar, pause): while a correction is on, a tap goes to the button drawn under the finger.
// The game's own copies of the event are not real taps, so a tap is never moved twice; the dash pedals and steering use the corrected touches above
{ const calibOpen = () => !$('calib').hidden;
  const moved = e => { if ((!FIX && !SHIFT) || !e.isTrusted || calibOpen() || e.pointerType === 'mouse') return; const x = e.clientX - (FIX ? FIX.dx : 0), y = e.clientY - (FIX ? FIX.dy : 0) - SHIFT; const el = document.elementFromPoint(x, y); if (!el) return;
    const t = e.target; if (el === t || (t.contains && t.contains(el))) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    if (e.type === 'click') { if (el.matches('select,input,textarea')) { el.focus(); try { el.showPicker?.(); } catch {} } else if (el.click) el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y })); }   // an icon inside a button is drawn as SVG, which has no click()
    else el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType: 'touch', isPrimary: true })); };
  for (const t of ['pointerdown', 'click']) document.addEventListener(t, moved, { capture: true });
  // the button check: five rings, one at a time; a tap anywhere counts for the ring on screen, so it works even when taps are off
  const box = $('calib'), ring = $('calRing'), T = $('calT'), S2 = $('calS'), Rr = $('calR'), hint = $('calHint'); let step = -1, pts = [], targets = [];
  const place = () => { const w = innerWidth, h = innerHeight; targets = [['near the top', w / 2, h * .16], ['the middle', w / 2, h * .48], ['the dash row', w * .22, h - 118], ['GAS', w - 56, h - 74], ['the tabs', w * .8, h - 34]]; };
  const open = () => { place(); step = -1; pts = []; box.hidden = false; ring.hidden = true; $('calBox').hidden = false; T.textContent = 'Button check';
    S2.textContent = 'Five rings show one at a time. Tap the middle of each one with your thumb, the way you press a button.'; Rr.textContent = ''; hint.textContent = 'Tap anywhere to start'; };
  // a ring nobody can reach (a tap that lands off the page never arrives) moves on by itself after 6 seconds
  let wait = 0; const show = () => { const [, x, y] = targets[step]; ring.style.left = x + 'px'; ring.style.top = y + 'px'; ring.hidden = false; $('calBox').hidden = true;
    clearTimeout(wait); const at = step; wait = setTimeout(() => { if (step !== at) return; step++; if (step < targets.length) show(); else finish(); }, window.__calWait || 6000); };
  const finish = () => { clearTimeout(wait); ring.hidden = true; $('calBox').hidden = false; if (pts.length < 3) { T.textContent = 'Try again'; S2.textContent = 'Some rings got no tap. Tap anywhere, then tap the middle of each ring.'; Rr.textContent = ''; hint.textContent = 'Tap anywhere to start again'; step = -1; pts = []; return; }
    const n = pts.length, mx = pts.reduce((a, p) => a + p.dx, 0) / n, my = pts.reduce((a, p) => a + p.dy, 0) / n;
    const sd = Math.sqrt(pts.reduce((a, p) => a + (p.dx - mx) ** 2 + (p.dy - my) ** 2, 0) / n), off = Math.hypot(mx, my), home = isHomeApp();
    const steady = off > 20 && sd < Math.max(12, off * .35), dir = Math.abs(my) >= Math.abs(mx) ? (my > 0 ? 'below' : 'above') : (mx > 0 ? 'right of' : 'left of');
    Rr.textContent = pts.map(p => `${p.name.padEnd(13)} ${p.dx >= 0 ? '+' : ''}${p.dx}, ${p.dy >= 0 ? '+' : ''}${p.dy}`).join('\n') + `\naverage ${Math.round(mx)}, ${Math.round(my)}  spread ${Math.round(sd)}\npage ${innerWidth} x ${innerHeight}  screen ${screen.width} x ${screen.height}  ${home ? 'Home Screen app' : 'browser'}`;
    if (steady && home) { localStorage.setItem('sxs-touchfix', JSON.stringify({ dx: Math.round(mx), dy: Math.round(my), w: innerWidth, h: innerHeight, at: Date.now() })); readFix(); T.textContent = 'Lined up';
      S2.textContent = `Your taps were landing about ${Math.round(off)} points ${dir} the buttons. The game now lines them up while the screen is this size. Run the check again if buttons ever feel off.`; }
    else if (steady) { T.textContent = 'Taps are off'; S2.textContent = `Your taps land about ${Math.round(off)} points ${dir} the buttons. The game only lines them up in the Home Screen app, so nothing changed here.`; }
    else if (off > 20) { T.textContent = 'Try again'; S2.textContent = 'Your taps were spread out, so the check could not tell whether the phone is off. Tap anywhere, then aim for the middle of each ring.'; hint.textContent = 'Tap anywhere to start again'; step = -1; pts = []; return; }
    else { const had = localStorage.getItem('sxs-touchfix'); if (home && had) { try { const f = JSON.parse(had); if (Math.abs(f.w - innerWidth) <= 2 && Math.abs(f.h - innerHeight) <= 2) localStorage.removeItem('sxs-touchfix'); } catch {} readFix(); }
      T.textContent = 'Taps line up'; S2.textContent = `Your taps land where the buttons are drawn, within ${Math.max(1, Math.round(off))} points. Nothing needs changing.`; }
    hint.textContent = 'Tap anywhere to close'; step = 99; };
  const tap = (x, y) => { if (step === -1) { step = 0; show(); return; } if (step === 99) { box.hidden = true; return; }
    const [name, tx, ty] = targets[step]; clearTimeout(wait); pts.push({ name, dx: Math.round(x - tx), dy: Math.round(y - ty) }); step++; if (step < targets.length) show(); else finish(); };
  box.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; tap(t.clientX, t.clientY); }, { passive: false });
  box.addEventListener('mousedown', e => { e.preventDefault(); tap(e.clientX, e.clientY); });
  window.buttonCheck = open; for (const id of ['tbCalib', 'calibOn']) { const b = $(id); if (b) b.onclick = () => open(); }
  const cb = $('calibOn'); if (cb) cb.hidden = !isHomeApp(); }
$('tbReset').onclick = async () => { if (await BR.ask(BR.ASK.testReset)) { S.resetSandbox(); home(); } };
$('tbWipe').onclick = async () => { if (app.driver !== 1) return; if (!await BR.ask(BR.ASK.wipe) || !await BR.ask(BR.ASK.wipeSure)) return;
  $('tbWipe').disabled = true; try { const n = await S.clearFamilyRuns(); toast('Family board cleared', n ? `${n} saved items removed` : 'It was already empty'); } catch (e) { toast('Could not clear the board', 'Check your connection and try again'); } $('tbWipe').disabled = false; };
// the music switch, on the home screen and the pause screen (Batch 17)
function drawMusic() { for (const id of ['musOn', 'pMusic']) { const b = $(id); if (!b) continue; b.hidden = !A.MUSIC_LIVE; if (b.previousSibling?.nodeType === 3 && b.previousSibling.textContent.trim() === '·') b.previousSibling.textContent = A.MUSIC_LIVE ? ' · ' : ' '; b.textContent = `Music: ${A.musicOn() ? 'On' : 'Off'}`; b.setAttribute('aria-pressed', A.musicOn()); b.onclick = () => { A.unlock(); A.setMusic(!A.musicOn()); drawMusic(); }; } footDots(); }
// the dots between the home links: one dot between two shown links, none beside a hidden one
function footDots() { const f = document.querySelector('#home .foot'); if (!f) return; let seen = false;
  for (const b of f.querySelectorAll('.linkbtn')) { const t = b.previousSibling; if (b.hidden) { if (t?.nodeType === 3 && t.textContent.trim() === '·') t.textContent = ''; continue; }
    if (t?.nodeType === 3 && (t.textContent.trim() === '·' || t.textContent === '')) t.textContent = seen ? ' · ' : ''; seen = true; } }
drawMusic();
$('goBtn').onclick = () => { A.unlock(); startRun(LIST().find(t => t.id === app.trail) || TRAILS[0]); };
// the pinned Start: shows on the Drive tab only while the real Start is off screen, so one tap starts a run from anywhere in the list
{ const pin = $('startPin'); let seen = true; pin.onclick = () => $('goBtn').click();
  const sync = () => { const onDrive = document.body.classList.contains('on-home') && !document.querySelector('#home .tabpane[data-pane="drive"]').hidden; pin.hidden = !onDrive || seen;
    $('startPinName').textContent = (LIST().find(t => t.id === app.trail) || {}).name || ''; };
  new IntersectionObserver(es => { seen = es[0].isIntersecting; sync(); }, { threshold: .6 }).observe($('goBtn'));
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] }); document.querySelectorAll('#tabbar .tab').forEach(b => b.addEventListener('click', () => setTimeout(sync)));
  window.__pinSync = sync; }
function loading(msg) { $('loadMsg').textContent = msg; show('loading'); return new Promise(r => setTimeout(r, 60)); }

// ---------- weather & lighting ----------
let sun, hemi, dust, puffs, puffAge, puffI = 0, precip = null, rings = null;
function lightScene(sc, wx) {
  const w = WEATHER[wx];
  skyU.zen.value.set(w.zen); skyU.hor.value.set(w.hor); skyU.gnd.value.set(w.gnd); skyU.sunDir.value.set(...w.sun).normalize(); skyU.sunCol.value.set(w.sunCol); skyU.glow.value = w.glow;
  skyU.gold.value = w.golden ? 1 : 0; skyU.mid.value.set(w.mid || w.hor); skyU.midAmt.value = w.midAmt || 0; skyU.cloud.value = w.cloud || 0; skyU.cover.value = w.cover || 0; skyU.cloudCol.value.set(w.cloudCol || '#fff'); skyU.cloudLit.value.set(w.cloudLit || '#fff');
  sc.add(sky); sky.material = skyMat; stars.visible = !!(w.night || w.stars); stars.material.transparent = true; stars.material.opacity = w.night ? 1 : (w.stars || 0); sc.add(stars);
  sc.fog = new THREE.Fog(w.fog, w.fogN, w.fogF);
  hemi = new THREE.HemisphereLight(w.hemiSky || (w.night ? 0x334466 : 0xcfe2ff), w.hemiGnd || (w.night ? 0x111111 : 0x8a7458), w.hemi * (w.night ? 1.2 : 1)); sc.add(hemi);
  sun = new THREE.DirectionalLight(w.sunCol, w.sunI); sun.castShadow = !w.night; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 1, far: 240 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sc.add(sun, sun.target);
  sun.userData.dir = new THREE.Vector3(w.sun[0], Math.max(w.sun[1], .07), w.sun[2]).normalize();   // a sun just under the horizon still lights from just above it
  const night = w.night, lamps = night ? 1 : (w.lamps || 0);
  G.spots.forEach((s, i) => { s.intensity = lamps && i !== 2 ? [60, 60, 0, 12][i] * lamps : 0; s.castShadow = false; });
  G.barMat.emissiveIntensity = 0; G.ledMat.emissiveIntensity = 3 * lamps; G.headMat.emissiveIntensity = lamps ? 3 * lamps : .05; G.tailGlow.intensity = 2 * lamps;
  G.glows.forEach((g, i) => { const on = i === 2 ? 0 : lamps; g.visible = on > 0; g.material.opacity = Math.min(1, on) * (night ? .9 : .35); });
  // the roof light bar has its own switch (Michael, Dec 21); it starts on for night and dusk runs, as before, and the button turns it on or off
  barWx = { night, lamps }; setBar(night || lamps >= .9); document.body.classList.toggle('nightrun', !!night);
  // dust in the air
  const N = 1800, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = (Math.random() - .5) * 90; p[i * 3 + 1] = Math.random() * 16; p[i * 3 + 2] = (Math.random() - .5) * 90; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#c9a679', size: 1, map: dustTex, transparent: true, opacity: .5 * w.dust, depthWrite: false })); dust.visible = w.dust > 0; sc.add(dust);
  // snow or rain around the car
  if (precip) { sc.remove(precip); precip = null; }
  if (w.precip) { const snow = w.precip === 'snow', N2 = snow ? 2600 : 1800, pp = new Float32Array(N2 * (snow ? 3 : 6)), pg2 = new THREE.BufferGeometry();
    for (let i = 0; i < N2; i++) { const x = (Math.random() - .5) * 70, y = Math.random() * 26, z = (Math.random() - .5) * 70; if (snow) pp.set([x, y, z], i * 3); else pp.set([x, y, z, x - .1, y - 1.1, z], i * 6); }
    pg2.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    precip = snow ? new THREE.Points(pg2, new THREE.PointsMaterial({ color: '#ffffff', size: .28, map: dustTex, transparent: true, opacity: .95, depthWrite: false })) : new THREE.LineSegments(pg2, new THREE.LineBasicMaterial({ color: '#d4dde6', transparent: true, opacity: .34, depthWrite: false }));
    precip.userData.snow = snow; precip.frustumCulled = false; sc.add(precip); }
  // raindrops hitting the ground: little rings that open and fade all around the General
  if (rings) { sc.remove(rings); rings = null; }
  if (w.precip === 'rain') { const RN = 260, rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RN * 3).fill(-9999), 3)); rg.setAttribute('age', new THREE.BufferAttribute(new Float32Array(RN).fill(9), 1));
    rings = new THREE.Points(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { scale: dustScaleU, col: { value: new THREE.Color('#e6eef4') } },
      vertexShader: `attribute float age; uniform float scale; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); mv.xyz *= 1. - .6 / length(mv.xyz); gl_Position = projectionMatrix * mv; vA = clamp(age / .45, 0., 1.); gl_PointSize = vA >= 1. ? 0. : 1.0 * scale / -mv.z; }`,
      fragmentShader: `uniform vec3 col; varying float vA; void main(){ vec2 p = gl_PointCoord - .5; p.y *= 2.2; float d = length(p), r = .06 + .4 * vA; float k = smoothstep(r - .09, r, d) * smoothstep(r + .06, r, d); gl_FragColor = vec4(col, k * (1. - vA) * .85); }` }));
    rings.frustumCulled = false; rings.userData.i = 0; sc.add(rings); }
  // dust puffs behind the wheels
  const PN = 700, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3).fill(-9999), 3)); puffAge = new Float32Array(PN).fill(99);
  pg.setAttribute('age', new THREE.BufferAttribute(new Float32Array(PN).fill(99), 1)); pg.setAttribute('seed', new THREE.BufferAttribute(Float32Array.from({ length: PN }, () => Math.random()), 1));
  const SN = 420, sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SN * 3).fill(-9999), 3)); splashAge = new Float32Array(SN).fill(99);
  splashPts = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#f2f9fb', size: .6, map: dustTex, transparent: true, opacity: .9, depthWrite: false })); splashPts.frustumCulled = false; splashPts.renderOrder = 3; sc.add(splashPts);
  // tire dust: each puff starts small and dense at the tire, then swells, drifts up and thins out (Michael, Dec 20: "dust trails behind the tires")
  const dcol = new THREE.Color(w.precip === 'snow' ? '#f4f6f8' : w.wet ? '#6a5a48' : night ? '#6a5d4e' : '#c4a47a');
  puffs = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true,
    uniforms: { map: { value: dustTex }, col: { value: dcol }, light: { value: night ? .55 : 1 }, scale: dustScaleU, life: { value: 2.6 }, dens: { value: w.wet ? .16 : w.precip === 'snow' ? .3 : .34 }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) },
    vertexShader: `attribute float age; attribute float seed; uniform float scale, life; varying float vA; varying float vS;
      #include <fog_pars_vertex>
      void main(){ vec4 mvPosition = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mvPosition; float a = clamp(age/life,0.,1.); vA = a; vS = seed;
        gl_PointSize = (a >= 1. ? 0. : (1.3 + 5.0 * sqrt(a)) * (.75 + seed * .5)) * scale / -mvPosition.z;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 col; uniform float light, dens; varying float vA; varying float vS;
      #include <fog_pars_fragment>
      void main(){ vec2 uv = gl_PointCoord - .5; float c = cos(vS*6.), s = sin(vS*6.); uv = mat2(c,-s,s,c) * uv; float t = texture2D(map, uv + .5).a;
        float a = t * dens * (1. - vA) * (1. - vA) * smoothstep(0., .06, vA);
        gl_FragColor = vec4(col * light * (.82 + .18 * (1.-vA)), a);
        #include <fog_fragment>
      }` })); puffs.frustumCulled = false; sc.add(puffs);
}

// a gentle scene behind the menus: the General parked in Gerlach
function idleScene() {
  const sc = new THREE.Scene(); const rnd = seeded(5);
  const w = buildWorld(sc, TRAILS[0], rnd); lightScene(sc, 'sunset');
  decorateGeneral(G, [], () => null); G.seat(app.driver); sc.add(G.car); placeCar(w, 0, -6, 0);
  scene = sc; MO.setScene(sc); MO.setFocus(G.car.position); W = w; run = null; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(idleLoop);
}
let idleT = 0;
// behind the menus the scene only drifts, so it's drawn 20 times a second, at a lower resolution, and not at all while a full screen covers it (Dec 25: the phone ran hot)
let idleDrawn = 0; const MENU_PR = Math.min(BASE_PR, 1.25);
function idleLoop(now) { if (!run) raf = requestAnimationFrame(idleLoop); if (now - idleDrawn < 48) return; idleDrawn = now;
  if (renderer.getPixelRatio() !== MENU_PR) { renderer.setPixelRatio(MENU_PR); resize(); }
  const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = Math.max(last, now); idleT += dt;
  setLift(0); const cp = G.car.position; const a = idleT * .12; camera.position.set(cp.x + Math.sin(a) * 11, cp.y + 6.5, cp.z + Math.cos(a) * 11); camera.lookAt(cp.x, cp.y + 1, cp.z);
  sun.position.copy(cp).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(cp);
  if (!menuCovered()) renderer.render(scene, camera); }
const menuCovered = () => [...document.querySelectorAll('.screen.show')].some(e => e.classList.contains('opaque'));

function seeded(s) { s = s % 2147483647 || 1; return () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646); }
function disposeScene(sc) { if (!sc) return; resetBarrett(); sc.remove(G.car); sc.remove(ghost); sc.remove(sky); sc.remove(stars);
  sc.traverse(o => { if (o.geometry && !G.car.getObjectById(o.id)) o.geometry.dispose(); if (o.material && o !== sky) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map && m.map !== dustTex) m.map.dispose(); m.dispose(); }); } }); }

function placeCar(w, x, z, yaw) { const c = G.car; const y = w.surf(x, z); c.position.set(x, y, z); c.rotation.set(0, -yaw, 0); }

// ---------- the run ----------
// this run's weather and time of day, rolled ahead of time so the trail card can show it before you start
function rollWx(trail, season) { const wxKeys = SEASON_WX[season].filter(k => k !== app.lastWx);
  return trail.golden && Math.random() < trail.golden ? (Math.random() < .6 ? 'sunset' : 'dusk') : trail.overcast && app.lastWx !== 'overcast' && season !== 'summer' && Math.random() < trail.overcast ? 'overcast' : wxKeys[Math.floor(Math.random() * wxKeys.length)]; }
function seasonNow(trail) { const prevS = S.sandbox || TEST ? (params.get('season') || localStorage.getItem('sxs-prev-season') || '') : ''; return trail.far ? 'summer' : SEASONS[prevS] ? prevS : seasonOf(new Date()); }
function forecast(trail) { if (params.get('wx')) return params.get('wx'); if (trail.far) return 'sunset';
  if (farOpen() && localStorage.getItem('sxs-yg' + app.driver) === '1') return 'dusk';
  const season = seasonNow(trail); let f = app.nextWx[trail.id]; if (!f || f.season !== season) f = app.nextWx[trail.id] = { season, wx: rollWx(trail, season) }; return f.wx; }
// how the card says it: time of day, then the sky
const WX_ICON = (() => { const S2 = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return { sun: S2('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'), sunlow: S2('<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 7v2M5.6 10.6l1.4 1.4M18.4 10.6 17 12M2 18h1M21 18h1"/>'), moon: S2('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
    clear: S2('<circle cx="12" cy="12" r="3"/><path d="M12 4v1M12 19v1M4 12h1M19 12h1"/>'), cloud: S2('<path d="M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 18z"/>'), rain: S2('<path d="M7 14h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.5A3.3 3.3 0 0 0 7 14zM9 17l-1 3M13 17l-1 3M17 17l-1 3"/>'),
    snow: S2('<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>'), dust: S2('<path d="M3 8h10M3 12h14M3 16h8"/><circle cx="18" cy="7.5" r=".8"/><circle cx="20.5" cy="15" r=".8"/><circle cx="15" cy="17.5" r=".8"/>'), wind: S2('<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8"/>') }; })();
const WX_CARD = { morning: ['Morning', 'Clear'], overcast: ['Daytime', 'Overcast'], midday: ['Midday', 'Hot and clear'], sunset: ['Sunset', 'Clear'], dusk: ['Dusk', 'Clear'], night: ['Night', 'Clear'], dust: ['Afternoon', 'Dust storm'], snow: ['Daytime', 'Snow'], rain: ['Daytime', 'Rain'], wind: ['Afternoon', 'High wind'] };
async function startRun(trail, opts = {}) {
  A.music(trail.far ? null : 'drive'); A.musicDuck(false);   // the last run keeps its own quiet score
  cancelAnimationFrame(raf); clearRunUI(); for (const k in mShown) delete mShown[k]; renderer.setPixelRatio(prAt(QG.lv)); resize(); $('hud').hidden = true; $('replayBar').hidden = true; if (opts.quick) { show(null); await new Promise(r => setTimeout(r, 0)); } else await loading(opts.replay ? 'Loading the replay…' : `Heading to ${trail.name}…`); disposeScene(scene);
  const now = new Date(); const prevS = S.sandbox || TEST ? (params.get('season') || localStorage.getItem('sxs-prev-season') || '') : '', prevH = S.sandbox || TEST ? (params.get('holiday') || localStorage.getItem('sxs-prev-holiday') || '') : '';
  const season = trail.far ? 'summer' : SEASONS[prevS] ? prevS : seasonOf(now); const hols = prevH === 'none' || prevH === 'bday' ? [] : HOLIDAYS.some(h => h.id === prevH) ? [prevH] : holidaysOn(now);
  const yk = 'sxs-yg' + app.driver, firstGlow = !trail.far && !opts.replay && !opts.tutorial && farOpen() && localStorage.getItem(yk) === '1'; if (firstGlow) localStorage.setItem(yk, '2');
  // the trail card already showed this run's weather and time of day (Batch 10): use that forecast, then roll a new one for next time
  const fc = !opts.replay && !opts.wx && !params.get('wx') && !trail.far && !firstGlow && !opts.cup ? app.nextWx[trail.id] : null; delete app.nextWx[trail.id];
  const wx = opts.replay?.wx || opts.wx || params.get('wx') || (trail.far ? 'sunset' : null) || (firstGlow ? 'dusk' : null) || (fc && fc.season === season ? fc.wx : rollWx(trail, season)); if (!opts.replay) app.lastWx = wx;
  await M3.waitReady(9000); if (trail.far) await Promise.all([M3.loadLazy(20000), M3.need('aspen2/single-fall')]); else await Promise.race([Promise.all(finStoneBoys(trail.id).map(k => M3.need('stoneboys2/stoneboy-' + k))), new Promise(r => setTimeout(r, 9000))]); useModels();
  // Granite's and Fox Mountain's aspens load now, only the season this run shows (they used to load at start-up for every run)
  if (trail.id === 'granite' || trail.id === 'fox') { const V = season === 'winter' ? ['winter'] : season === 'fall' ? ['summer', 'fall', 'winter'] : ['summer'];
    await Promise.race([Promise.all(V.flatMap(v => ['single', 'clump'].map(k => M3.need(`aspen2/${k}-${v}`)))), new Promise(r => setTimeout(r, 20000))]); }
  const sc = new THREE.Scene(); const w = buildWorld(sc, trail, seeded(trail.seed * 7919), { snow: WEATHER[wx].precip === 'snow', wet: !!WEATHER[wx].wet, initials: trail.id === 'granite' && !opts.replay && rwLive(app.driver).initials ? (String(nameOf(app.driver) || '').charAt(0) + 'U').toUpperCase() : '' });
  if (w.aspens?.setSeason) w.aspens.setSeason(season); else if (w.aspens?.leaves) { if (season === 'winter') w.aspens.leaves.visible = false; else if (season === 'fall') { const c = new THREE.Color(), gold = ['#f2c21b', '#e8a21a', '#f4d03a', '#d8741a', '#f2b632']; for (let i = 0; i < w.aspens.leaves.count; i++) { c.set(gold[i % 5]); w.aspens.leaves.setColorAt(i, c); } w.aspens.leaves.instanceColor.needsUpdate = true; } }
  lightScene(sc, wx); scene = sc; MO.setScene(sc); MO.setFocus(G.car.position); W = w; if (trail.far && !opts.replay) farSky(w, trail.roam ? .55 : 0); A.score(false); A.amb?.(null); $('hud').classList.toggle('far', !!trail.far);
  const glowFx = !trail.far && !opts.tutorial && !opts.replay && farOpen() ? FAR.glow(sc, firstGlow ? 1 : .45) : null;
  if (w.lakeDecor?.setCalm) w.lakeDecor.setCalm(!!WEATHER[wx].calm || (WEATHER[wx].wind ?? .3) < .15);
  if (w.waterU) w.waterU.skyCol.value.set(WEATHER[wx].night ? '#0e1420' : WEATHER[wx].golden ? WEATHER[wx].mid : WEATHER[wx].hor); if (w.roadU) w.roadU.snowAmt.value = WEATHER[wx].precip === 'snow' ? .22 : 0;
  if (w.lakeDecor) w.lakeDecor.setSky(WEATHER[wx].golden ? WEATHER[wx].mid : WEATHER[wx].hor, WEATHER[wx].night ? .05 : WEATHER[wx].golden ? .16 : .07);
  { const lit = WEATHER[wx].night ? 1 : WEATHER[wx].golden ? .55 : 0; [...(w.town?.winMats || []), ...(w.cedar?.winMats || []), ...(w.finScene?.winMats || []), ...(w.farScene?.winMats || [])].forEach(m => m.emissiveIntensity = .9 * lit); }
  G.paint(paintFor(opts.replay ? opts.replay.slot : app.driver)); G.setRewards?.(rwLive(opts.replay ? opts.replay.slot : app.driver));
  G.seat(opts.replay ? opts.replay.slot : app.driver); resetBarrett(); sc.add(G.car); placeCar(w, 0, 2, 0);
  if (opts.replay) { run = { replay: opts.replay.s, info: opts.replay, rt: 0, speedX: 1, trail, wx, w, state: 'replay', x: 0, z: 2, yaw: 0, v: 0, camMode: 0, camT: 0, slow: 0, shake: 0, camPos: null, end: 0, steer: 0 };
    $('rpName').textContent = `${nameOf(opts.replay.slot)} · ${trail.name} · ${fmt(opts.replay.t)}`; $('rpSpeed').textContent = '1x'; $('replayBar').hidden = false; show(null); last = performance.now(); raf = requestAnimationFrame(loop); return; }
  // wildlife and pickup state are fresh for each run
  // dust devils for windy weather
  const devils = [];
  if (!trail.far && season === 'summer' && (WEATHER[wx].wind > .5 || wx === 'midday' || wx === 'dust')) { const n = wx === 'midday' ? 2 : 3; for (let k = 0; k < n; k++) devils.push(makeDevil(sc, w, 400 + Math.random() * (trail.len - 600))); }
  // ghost: the family record on this trail
  let ghostRun = null, record = null;
  try { record = await S.getRecord(trail.id); } catch {}
  if (app.ghostPick !== 'none' && !(opts.cup && cupInfo().twist.id === 'blind')) { try { const key = app.ghostPick === 'record' ? trail.id : `${trail.id}_${app.ghostPick}`; const g = await S.getGhost(key); if (g?.d) ghostRun = { t: g.t, slot: g.slot, s: S.unpackGhost(g.d) }; } catch {} }
  // checkpoint times for split comparisons
  const CP = [.25, .5, .75].map(f => f * w.finish.s); let gcp = [];
  if (ghostRun) { let ms = -1e9, k = 0; ghostRun.gms = new Float32Array(ghostRun.s.length); ghostRun.s.forEach((p, i) => { ms = Math.max(ms, w.info(p[0], p[1]).s); ghostRun.gms[i] = ms; while (k < CP.length && ms >= CP[k]) { gcp[k] = i * .1; k++; } }); }
  if (ghostRun) sc.add(ghost);
  // Run With the Herd (Batch 23): about one run in four, a rare painted mustang runs with the Red Mountain herd
  { const mh = w.secrets.find(x => x.id === 'mustang'); if (mh && !opts.replay && Math.random() < .25) { const pm = mh.herd[mh.herd.length - 1]; pm.painted = true; pinto(pm); } }
  // Payton loves black horses: when she drives, an all-black horse leads the herds, and sometimes one runs alongside her
  let blackHorse = null;
  if (app.driver === 3) { const paint = a => swapRig(a, 'blackhorse') || a.mdl && M3.has('blackhorse') ? (a.mdl.geometry = M3.get('blackhorse').geo, a.mdl.material = M3.get('blackhorse').mat) : a.g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set('#111214'); o.material.roughness = .45; } });
    const mh = w.secrets.find(x => x.id === 'mustang'); if (mh) paint(mh.herd[0]);
    w.animals.filter(a => a.kind === 'wild horses' && a.role !== 'mustang').forEach((a, k) => { if (k % 3 === 0) paint(a); });
    if (Math.random() < .6) blackHorse = { at: trail.len * (.25 + Math.random() * .45), a: null, t: 0, paint, msg: ['A black mustang runs with you', 'Stay smooth and she keeps pace'] }; }
  /* Run With the Herd at gold (Dec 27): a painted mustang runs beside you into every finish, when its switch is on */
  const finHorse = !opts.replay && !opts.tutorial && !trail.far && !trail.roam && rwLive(app.driver).mustang ? { at: Math.max(0, trail.len - 150), a: null, t: 0, life: 30, paint: pinto } : null;
  // The Country Hearth opens only for someone ahead of the family record when they pull into the lot
  let hearthT = null;
  w.town?.jal?.setNight?.(!!WEATHER[wx].night); w.town?.jal?.set?.(app.badges?.jalisco && WEATHER[wx].night && !opts.tutorial ? 1 : 0);   // Jalisco's stays lit on every night run once you've earned it (Batch 23) w.finDecor?.setDark(!!(WEATHER[wx].night || WEATHER[wx].golden));
  if (w.cedar) { w.cedar.hearth.setOpen(false); w.cedar.hearth.setNight(!!(WEATHER[wx].night || WEATHER[wx].golden)); let rg = app.ghostPick === 'record' ? ghostRun : null;
    if (!rg) { try { const g = await S.getGhost(trail.id); if (g?.d) rg = { t: g.t, s: S.unpackGhost(g.d) }; } catch {} }
    if (rg) { const i = rg.s.findIndex(p => w.info(p[0], p[1]).s >= w.cedar.lotS - 8); hearthT = i >= 0 ? i * .1 : rg.t; } }
  // Loose Hexes lying on this trail, and the ones this driver holds
  const held = new Set(heldBy(app.driver)); const tokens = [];
  for (const h of HEXES) { const r = app.hexes[h.id]; if (r?.holder) continue; const onTrail = (r?.trail || h.trail) === trail.id; const lock = app.hexLocks[`${h.id}_s${app.driver}`] || 0;
    if (onTrail && lock <= 0) { let x = r?.x ?? w.hexSpot.x, z = r?.z ?? w.hexSpot.z; { const hi = w.info(x, z); if (hi.s > w.length - 8 || hi.d > 40) { x = w.hexSpot.x; z = w.hexSpot.z; } }   /* a hex dropped on a run that got shorter goes back on the road */ tokens.push({ id: h.id, x, z, g: makeHexToken(sc, x, z, w.ground(x, z)) }); } }
  drawHeld(held); requestAnimationFrame(placeDashHex);
  $('cBoost').hidden = !(powOn(app.driver) && held.has('spark'));
  if (powOn(app.driver) && held.has('lantern') && WEATHER[wx].night) G.spots.forEach((s, i) => s.intensity *= 1.6);
  const marks = []; if (powOn(app.driver) && held.has('lantern') && WEATHER[wx].night) for (const p of [...w.secrets, w.cache]) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: '#ffe08a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(p.x, w.ground(p.x, p.z) + 2, p.z); m.scale.setScalar(3); sc.add(m); marks.push(m); }
  const ball = buildTennisBall(sc, w, trail.seed), flags = trail.far ? { flags: [], got: 0, update() {} } : buildNevadaFlags(sc, w), jack = !opts.replay && WEATHER[wx].night && (Math.random() < .4 || params.has('jack')) ? buildJackalope(sc, w) : null;
  const school = buildSchool(sc, w.ground, !!w.town.south), wish = buildWish(sc, [1, 2, 3, 4].map(nameOf).concat('Barrett')); const rabbit = { at: trail.len * (.2 + Math.random() * .45), done: Math.random() < .45 };
  const bd = BDAYS[app.driver]; const bday = !opts.replay && bd && ((bd[0] === now.getMonth() + 1 && bd[1] === now.getDate()) || ((S.sandbox || TEST) && (params.get('holiday') || localStorage.getItem('sxs-prev-holiday')) === 'bday')) ? buildBirthday(sc, w, nameOf(app.driver)) : null;
  if (bday) G.paint('bday' + app.driver);
  const H = buildHolidays(sc, w, hols); const deco = decorateGeneral(G, hols, H.flagTex || (() => null));
  run = { bk: { barked: false, barkT: -1, out: false, hot: false, weaves: 0, lastFlip: 0, devils: 0, sheepHit: false, sawBand: false, dooby: false, herdT: 0, collect: null }, ball, flags, jack, bday, school, wish, rabbit, wished: false, wishT: 0, season, hols, H, deco, trail, wx, w, t: 0, x: 0, z: 2, yaw: 0, v: 0, steer: 0, slip: 0, dmg: 0, bar: 100, fuel: 100, water: 100, state: 'count', countT: opts.quick ? 1.7 : 3.6, count0: opts.quick ? 1.7 : 3.6, rec: [], recT: 0, ghostRun, record, devils,
    held, powers: powOn(app.driver), tokens, marks, boost: 0, boostUsed: false, turqUsed: false, featherUsed: false, dropped: false, cacheT: 0, cacheDone: false, cup: opts.cup || null, cupTw: opts.cup ? cupInfo().twist.id : null, cupHits: 0, cupCans: 0, cps: CP, gcp, cpI: 0, hearthT, hearthDone: false, blackHorse, finHorse, slow: 0, hitCool: 0, barkCool: 0, flat: 0, inCreek: false, creekClean: true, creekV: 0, shortMin: 1, shortMax: 0, shortDone: false, stopT: 0, secretsDone: {}, mustangT: -1, warned: {}, shake: 0, bob: 0, bobV: 0, s: 0, dist: 0, lost: false, jal: false, camPos: null };
  run.glow = glowFx;
  if (run.cupTw === 'tank') run.fuel = 50;   /* this week's Cup twist (Batch 25) */
  if (run.cupTw === 'noboost') for (const b of w.boosts || []) { b.taken = true; b.g.visible = false; }
  if (trail.roam && w.farScene) { const F = w.farScene.F, p = F.at(w.length - 130 - F.b0, 0); run.x = p.x; run.z = p.z; run.yaw = run.head = p.head; run.warp = { t: WARP, jumped: true }; run.s = w.length - 130; }
  // first run of the day: the General rolls down the trailer ramp behind the start (about 5 s, tap to skip). The run timer
  // and the ghosts start at the countdown, as always. Tests see it only when they ask for it.
  { const rig = w.town?.rig, day = new Date().toDateString();
    if (rig && !opts.quick && !opts.tutorial && !opts.replay && !trail.far && (TEST ? opts.unload : localStorage.getItem('sxs-unload-day') !== day)) {
      if (!TEST) localStorage.setItem('sxs-unload-day', day); run.state = 'unload'; run.unT = 0; run.rig = rig; rig.setOpen(0); document.body.classList.add('unloading');
      const skip = () => { if (run?.state === 'unload') run.unT = 99; }; document.addEventListener('pointerdown', skip, { once: true, capture: true }); run.unSkip = skip; } }
  document.body.classList.toggle('tut', !!opts.tutorial); if (opts.tutorial) { run.tut = { i: 0, at: 0, ok: 0 }; tutShow(run); } else $('coach').hidden = true;
  $('cPhoto').hidden = !WEATHER[wx].golden || !!opts.tutorial; $('hud').classList.toggle('tutrun', !!opts.tutorial);   /* the SLIDE TO STEER words show only in the tutorial */
  try { unstickAnimals(w); } catch (e) { console.warn('unstick', e); }
  G.setDirt(opts.replay ? .3 : 0, WEATHER[wx].wet ? .7 : 0, WEATHER[wx].precip === 'snow' ? '#8a8072' : DUST_COL[trail.id] || '#bba37e');
  // build every shader while the loading screen still shows, so the first look at the trail doesn't stall the phone (Granite froze at the start, Dec 25)
  if (renderer.compileAsync && !opts.replay) { try { await Promise.race([renderer.compileAsync(sc, camera), new Promise(r => setTimeout(r, 6000))]); } catch (e) { console.warn('compile', e); } }
  if (!opts.replay && !trail.far && !globalThis.__noWarm) { try { warmUp(sc); } catch (e) { console.warn('warm', e); } }
  $('hud').hidden = false; show(null); $('pBar').style.width = FX.old ? '0%' : ''; $('pBar').style.transform = FX.old ? '' : 'scaleX(0)'; $('pGhost').style.left = ''; $('pGhost').style.transform = ''; FX.pw = 0; setTimeout(() => { FX.pw = $('pBar').parentElement.clientWidth; }, 0); $('pGhost').style.display = ghostRun ? 'block' : 'none';
  $('tGhost').textContent = ghostRun ? `vs ${nameOf(ghostRun.slot)} ${fmt(ghostRun.t)}` : (record ? `Record ${fmt(record.t)}` : 'No record yet'); $('tGap').hidden = true; $('gLine').hidden = true; $('hMsg').hidden = true; $('hMid').classList.remove('msg'); $('gTag').hidden = true;
  const tc = $('titleCard'); if (opts.quick) { tc.hidden = true; } else { $('tcName').textContent = opts.tutorial ? 'Driver training' : trail.name; $('tcSky').textContent = WEATHER[wx].label + (hols.length ? ' · ' + HOLIDAYS.find(h => h.id === hols[0]).name : ''); tc.hidden = false; tc.style.animation = 'none'; tc.offsetHeight; tc.style.animation = '';
  setTimeout(() => tc.hidden = true, 2800); }
  if (!opts.replay) A.startUp();
  last = performance.now(); raf = requestAnimationFrame(loop);
}
/* smoothness (Dec 26): before the run starts, draw once everything within WARM_R of the start, onto the game's own screen (the
   loading screen covers it, and the normal view is drawn again right after). Each shape and picture was being sent to the phone's
   graphics chip the first time it came into view, and those sends were the stalls leaving Gerlach. Only the first stretch is sent,
   because sending the whole trail at once would about double the pictures held in memory before the run even starts.
   It has to be the real screen and not a small hidden picture, because the phone builds shaders again for each kind of picture. */
const WARM_R = 450;   /* not on the last run, which already sits close to the phone's memory limit */
function warmUp(sc) { const cam = camera.clone(), back = [], fc = [], off = [], c0 = camera.position.clone(), v = new THREE.Vector3(); sc.updateMatrixWorld(true); cam.layers.enableAll();
  const far = o => { const g = o.geometry; if (!g) return false; if (!g.boundingSphere) g.computeBoundingSphere(); if (o.isInstancedMesh && !o.boundingSphere) o.computeBoundingSphere();
    const bs = o.isInstancedMesh ? o.boundingSphere : g.boundingSphere; if (!bs) return false; v.copy(bs.center).applyMatrix4(o.matrixWorld); const r = bs.radius * o.matrixWorld.getMaxScaleOnAxis(); return Math.hypot(v.x - c0.x, v.z - c0.z) - r > WARM_R; };
  sc.traverse(o => { if (o.isLOD) for (const l of o.levels) if (!l.object.visible) { back.push(l.object); l.object.visible = true; }
    if (o.userData.shadowOnly && !o.visible) { back.push(o); o.visible = true; } });
  sc.traverse(o => { if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.visible) return; if (far(o)) { off.push(o); o.visible = false; } else if (o.frustumCulled) { fc.push(o); o.frustumCulled = false; } });
  const lods = []; sc.traverse(o => { if (o.isLOD && o.autoUpdate) { lods.push(o); o.autoUpdate = false; } });
  try { renderer.shadowMap.needsUpdate = true; renderer.render(sc, cam); }
  finally { for (const o of off) o.visible = true; for (const o of back) o.visible = false; for (const o of fc) o.frustumCulled = true; for (const o of lods) o.autoUpdate = true; }
  renderer.render(sc, camera); }
function stopRun() { woK = 0; A.soften?.(0); cancelAnimationFrame(raf); A.mute(); A.score(false); A.musicDuck(false); if (run) run = null; clearRunUI(); }
// every way out of a run (quit, restart, replay exit, training exit, the trailer intro) clears what the run put on screen, so nothing is left on the menu
function clearRunUI() { for (const id of ['count', 'split', 'gTag', 'flash', 'titleCard', 'flatMini', 'earnMini', 'earn', 'toast', 'coach', 'finRep', 'credits']) { const e = $(id); if (e) e.hidden = true; }
  $('toast')?.classList.remove('badge'); $('backArrow')?.classList.remove('show'); $('aurrera')?.remove(); $('finRep')?.classList.remove('on'); const al = $('alert'); if (al) al.textContent = ''; clearTimeout(alertMsg.h);
  document.querySelectorAll('.tut-hi').forEach(e => e.classList.remove('tut-hi')); document.body.classList.remove('unloading', 'tut'); }

// ---------- input ----------
const input = { l: 0, r: 0, g: 0, b: 0, ax: null };
function bindPad(id, k) { const el = $(id); const on = e => { e.preventDefault(); input[k] = 1; el.classList.add('on'); A.unlock(); }; const off = e => { e.preventDefault(); input[k] = 0; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off); el.addEventListener('contextmenu', e => e.preventDefault()); }
bindPad('cL', 'l'); bindPad('cR', 'r');
// touch controls (Michael, Dec 21: "Sometimes when the run starts the steering input won't respond. Sometimes gas pedal stops
// responding."). The old buttons each listened for their own touches, so a thumb that rolled a little off the gas let go of it
// and never pressed it again, and a thumb already down when the controls appeared (after the unloading scene or under a banner)
// never reached the steering pad. Now every touch on the screen is followed: whichever touches are over GAS or BRAKE right now
// press them, and the first touch to land on or slide onto the steering pad steers until it lifts.
const kb = { g: 0, b: 0 }, tp = new Map(); let steerId = null, steerX0 = 0;
{ const z = $('steerZone'), knob = $('steerKnob'), fill = $('steerFill'), gas = $('cG'), brake = $('cB'); const range = () => Math.max(40, z.clientWidth * .32);
  if (localStorage.getItem('sxs-steer-used')) z.classList.add('used');
  const set = v => { input.ax = v; knob.style.transform = v == null ? '' : `translateX(${v * range()}px) rotate(${v * 120}deg)`; const px = (v || 0) * range(); fill.style.width = Math.abs(px) + 'px'; fill.style.left = `calc(50% + ${Math.min(0, px)}px)`; };
  const inR = (el, x, y, m, mb = m) => { if (!el || !el.offsetParent) return false; const r = el.getBoundingClientRect(); return x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + mb; };
  const hudOn = () => !!run && getComputedStyle($('hud')).visibility !== 'hidden' && !$('hud').hidden;
  // generous pedal areas (Michael, Dec 21: "make it more sensitive to just a light touch"): a thumb resting anywhere from the
  // gap between the pedals out to the screen edge, from a little above the pedal down to the bottom, holds full gas. No pressure needed.
  const zones = () => { const gr = gas.getBoundingClientRect(), br = brake.getBoundingClientRect(), mid = (br.right + gr.left) / 2;
    return { g: { l: mid, r: innerWidth + 40, t: gr.top - 44, b: innerHeight + 40 }, b: { l: br.left - 16, r: mid, t: br.top - 36, b: innerHeight + 40 } }; };
  const inZ = (q, x, y) => x >= q.l && x <= q.r && y >= q.t && y <= q.b;
  // the dash row takes a thumb that lands low: the steering strip, gas and brake reach down to the bottom edge of the screen, never up over the General (Michael's button check, Dec 25: the dash row was his lowest tap)
  const sync = () => { let g = 0, b = 0; const live = hudOn(); const Z = live && tp.size ? zones() : null;
    if (live) for (const [id, p] of tp) { if (id === steerId) continue; if (inZ(Z.g, p.x, p.y)) g = 1; else if (inZ(Z.b, p.x, p.y)) b = 1; }
    if (live && steerId == null) for (const [id, p] of tp) if (inR(z, p.x, p.y, 16, innerHeight) && !inR(gas, p.x, p.y, 14, innerHeight) && !inR(brake, p.x, p.y, 12, innerHeight)) { steerId = id; steerX0 = p.x; z.classList.add('on', 'used'); localStorage.setItem('sxs-steer-used', '1'); A.unlock(); break; }
    if (steerId != null && (!live || !tp.has(steerId))) { steerId = null; z.classList.remove('on'); set(null); }
    if (steerId != null) set(Math.max(-1, Math.min(1, (tp.get(steerId).x - steerX0) / range())));
    input.g = g || kb.g ? 1 : 0; input.b = b || kb.b ? 1 : 0; gas.classList.toggle('on', !!g); brake.classList.toggle('on', !!b); if (g || b) A.unlock(); };
  window.syncTouch = sync;
  // iPhone touches come from touch events, which list every finger on the screen each time, so a finger is never lost;
  // the pointer listeners below are for a mouse or pen.
  const fromTouches = e => { for (const k of [...tp.keys()]) if (typeof k === 'string') tp.delete(k); for (const t of e.touches) tp.set('t' + t.identifier, { x: t.clientX - (FIX ? FIX.dx : 0), y: t.clientY - (FIX ? FIX.dy : 0) - SHIFT }); sync(); };
  for (const ev of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) addEventListener(ev, fromTouches, { capture: true, passive: true });
  // a second thumb on the dash while one steers must never start a page gesture (pinch, zoom, scroll or the press menu):
  // iPhone Safari would cancel every touch to run it, and the gas dropped out while steering (Michael, Dec 21)
  const onDash = e => { if (!hudOn()) return false; for (const t of e.changedTouches) { const el = t.target; if (el && el.closest && el.closest('#dash')) return true; } return false; };
  for (const ev of ['touchstart', 'touchmove']) document.addEventListener(ev, e => { if (onDash(e) && e.cancelable) e.preventDefault(); }, { passive: false });
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => { if (hudOn()) e.preventDefault(); }, { passive: false });
  const isT = e => e.pointerType === 'touch' && 'ontouchstart' in window;
  const down = e => { if (isT(e)) return; tp.set(e.pointerId, { x: e.clientX, y: e.clientY }); sync(); };
  const move = e => { if (isT(e)) return; const p = tp.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; sync(); };
  const up = e => { if (isT(e)) return; if (!tp.delete(e.pointerId)) return; sync(); };
  addEventListener('pointerdown', down, { capture: true, passive: true }); addEventListener('pointermove', move, { capture: true, passive: true });
  addEventListener('pointerup', up, { capture: true, passive: true }); addEventListener('pointercancel', up, { capture: true, passive: true });
  addEventListener('blur', () => { tp.clear(); sync(); });
  for (const el of [z, gas, brake]) { el.addEventListener('pointerdown', e => e.preventDefault()); el.addEventListener('contextmenu', e => e.preventDefault()); } }
$('cHorn').addEventListener('pointerdown', e => { e.preventDefault(); honk(); });
$('cBoost').addEventListener('pointerdown', e => { e.preventDefault(); if (run && run.state === 'go' && !run.boostUsed && hasPow(run, 'spark')) { run.boostUsed = true; run.boost = 15; $('cBoost').hidden = true; toast('Spark Plug', '15 seconds of boost'); } });
const keys = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'g', w: 'g', ArrowDown: 'b', s: 'b' };
const typing = e => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); };
addEventListener('keydown', e => { if (typing(e)) return; if (keys[e.key]) { const k = keys[e.key]; if (k === 'g' || k === 'b') { kb[k] = 1; window.syncTouch?.(); } else input[k] = 1; e.preventDefault(); } if (e.key === 'h') honk(); if (e.key === 'Escape' && run) pause(true); });
addEventListener('keyup', e => { if (typing(e)) return; if (keys[e.key]) { const k = keys[e.key]; if (k === 'g' || k === 'b') { kb[k] = 0; window.syncTouch?.(); } else input[k] = 0; } });
$('pauseBtn').onclick = () => pause(true);
$('pResume').onclick = () => pause(false);
$('pQuit').onclick = () => { pause(false); home(); };
$('pRestart').onclick = () => { if (!run || run.state === 'replay') return; const t = run.trail, cup = run.cup, tut = !!run.tut, wx = run.wx; pause(false); A.unlock(); startRun(t, tut ? { quick: true, tutorial: true, wx } : { quick: true, cup }); };
function pause(v) { if (!run) return; run.paused = v; show(v ? 'pause' : null); if (v) A.mute(); A.musicDuck(v); drawMusic(); last = performance.now(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && run && run.state === 'go') pause(true); });

let barWx = { night: 0, lamps: 0 }, barOn = false;
function setBar(on) { barOn = !!on; const { night, lamps } = barWx, k = night ? 1 : lamps >= .9 ? .8 : lamps > 0 ? .5 : .3;
  G.spots[2].intensity = barOn ? 820 * k : 0; G.barMat.emissiveIntensity = barOn ? 3 : 0;
  const gl = G.glows[2]; if (gl) { gl.visible = barOn; gl.material.opacity = night ? .9 : .5; }
  const b = $('cBar'); if (b) { b.classList.toggle('on', barOn); b.setAttribute('aria-pressed', barOn ? 'true' : 'false'); } }
$('cBar').addEventListener('pointerdown', e => { e.preventDefault(); setBar(!barOn); A.lightSwitch(barOn); haptic('light'); });
function honk() { A.horn(run?.tut ? 'stock' : hornFor(app.driver)); haptic('light'); if (run?.tut) run.tut.honked = true; if (!run || !W) return;
  const cp = G.car.position; const jal = W.town.jal;
  if (!run.jal && Math.hypot(cp.x - jal.x, cp.z - jal.z) < 45) { run.jal = true; jal.set(1); if (app.badges.jalisco) toast("Jalisco's is open", 'You honked out front'); else setTimeout(() => award('jalisco'), 900); }
  const sch = run.school; if (sch && !sch.lit && (WEATHER[run.wx].night || WEATHER[run.wx].lamps) && Math.hypot(cp.x - sch.x, cp.z - sch.z) < 22) { sch.light(true); setTimeout(() => toast('M + I', 'Where it all started'), 900); }
  if (W.farScene?.honk) W.farScene.honk(cp.x, cp.z, run.v);
  /* Artzaina: honk beside the stone boy below the shepherd and he lifts his makila and waves */
  { const sh = W.shepherd; if (sh && !run.tut && run.state === 'go' && !sh.busy && Math.hypot(cp.x - sh.x, cp.z - sh.z) < 40) { sh.wave(); const R = run; setTimeout(() => { if (run === R) earn('artzaina'); }, 1800); } }
  /* Howl at the Moon: stopped under a night sky, a honk gets Barrett howling and the coyotes answer (Batch 25) */
  if (!run.tut && !run.trail.far && run.state === 'go' && WEATHER[run.wx].night && Math.abs(run.v) < .4 && !run.howled) { run.howled = true; const R = run;
    MO.howl(3.6); A.barrettHowl().then(d => { if (d && run === R) setTimeout(() => { if (run === R) earn('howl'); }, d * 1000); }); }
  if (W.sheep) { const [x, z] = W.sheep.center(); if (Math.hypot(x - cp.x, z - cp.z) < 45) W.sheep.hurry = 6; }
  { const nb = W.animals.filter(a => !a.gone && a.state !== 'flee' && Math.hypot(a.g.position.x - cp.x, a.g.position.z - cp.z) < 35); if (nb.some(a => a.kind === 'cattle')) setTimeout(() => A.moo?.(.8), 250); else if (nb.some(a => a.kind === 'wild horses' || a.kind === 'burros')) setTimeout(() => A.whinny?.(.7), 250); }   // Batch 20
  for (const a of W.animals) if (a.kind !== 'rattlesnake' && a.role !== 'joe' && !a.gone && Math.hypot(a.g.position.x - cp.x, a.g.position.z - cp.z) < 35) { if (a.kind === 'cattle' && run.state === 'go') earn('cattle'); a.state = 'flee'; a.fleeDir = Math.atan2(a.g.position.x - cp.x, -(a.g.position.z - cp.z)); }
}

// ---------- sunset postcards ----------
let lastSnap = 0;
const W_ground = (x, z) => W.ground(x, z);
async function snapPostcard() { const R = run; if (!R || R.state === 'replay' || R.paused || performance.now() - lastSnap < 2500) return; lastSnap = performance.now();
  const src = renderer.domElement; const W = 600, H = 440, ph = 400, pw = 560;
  const sw = src.width, sh = src.height, want = pw / (ph - 40), cw = Math.min(sw, sh * want), ch = cw / want;
  // a postcard camera of its own: three-quarter view of the General with the low sun behind it, framed for the card
  const cp = G.car.position, sd = sun.userData.dir, L = Math.hypot(sd.x, sd.z) || 1, a = .55, ux = sd.x / L, uz = sd.z / L, ax = ux * Math.cos(a) - uz * Math.sin(a), az = ux * Math.sin(a) + uz * Math.cos(a);
  const px = cp.x - ax * 8.5, pz = cp.z - az * 8.5, pc = camera.clone(); pc.clearViewOffset();   /* the race camera is slid up to clear the dash; the postcard isn't, or the sunset falls off the top of the card */
  pc.position.set(px, Math.max(W_ground(px, pz) + 1.5, cp.y + 1.7), pz); pc.lookAt(cp.x + ux * 3, cp.y + 1.3, cp.z + uz * 3);
  pc.aspect = sw / sh; pc.fov = 2 * Math.atan(Math.tan(28 * Math.PI / 180) / want * sh / ch) * 180 / Math.PI; pc.updateProjectionMatrix(); { const v = puffs?.visible; if (puffs) puffs.visible = false; renderer.render(scene, pc); if (puffs) puffs.visible = v; }   // without his own tire dust, so the General is clear
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#f4ecdc'; x.fillRect(0, 0, W, H); x.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 20, 20, pw, ph - 40);
  x.fillStyle = '#2a231c'; x.font = 'italic 700 26px "Barlow Condensed", Arial'; x.fillText(`Greetings from ${R.trail.name}`, 22, H - 28, W - 44);
  x.font = '600 12px Barlow, Arial'; x.fillStyle = '#7a6a58'; x.fillText(`AURRERA! · ${nameOf(app.driver).toUpperCase()} · ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}`, 23, H - 10);
  const mk = await BR.markImg(); if (mk) x.drawImage(mk, W - 64, H - 54, 42, 46);   // the A! hex, like a stamp
  const img = c.toDataURL('image/jpeg', .74);
  const f = $('flash'); f.hidden = false; f.style.animation = 'none'; f.offsetHeight; f.style.animation = ''; setTimeout(() => f.hidden = true, 460); A.shutter(); haptic('medium');
  try { await S.addPostcard(app.driver, R.trail.id, img); toast('Postcard saved', 'Find it in the Family tab'); earn('postcard'); } catch { toast('Postcard not saved', 'Try again in a moment'); } }
$('cPhoto').addEventListener('pointerdown', e => { e.preventDefault(); snapPostcard(); });
let pcList = [], pcCur = null;
async function drawPostcards() { const all = await S.getPostcards().catch(() => ({})); pcList = Object.entries(all).map(([id, v]) => ({ id, ...v })).filter(p => p.img && (TRAILS.some(t => t.id === p.trail) || farOpen())).sort((a, b) => b.at - a.at).slice(0, 24);   // the last run's picture only for drivers who have unlocked it
  $('pcWall').innerHTML = pcList.length ? pcList.map((p, i) => `<button data-pc="${i}"><img src="${p.img}" alt="">${esc(nameOf(p.slot))} · ${esc(TRAILS.find(t => t.id === p.trail)?.name || '')}</button>`).join('')
    : '<p class="empty">No postcards yet. On a sunset or dusk run, tap the camera button to snap one.</p>';
  document.querySelectorAll('#pcWall [data-pc]').forEach(b => b.onclick = () => openPostcard(pcList[+b.dataset.pc])); }
function openPostcard(p) { pcCur = p; $('pcImg').src = p.img; $('pcTitle').textContent = TRAILS.find(t => t.id === p.trail)?.name || 'Postcard';
  $('pcKick').textContent = `${nameOf(p.slot).toUpperCase()} · ${new Date(p.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}`; show('pcScreen'); }
$('pcBack').onclick = () => { show('home'); tab('family'); };
$('pcShare').onclick = async () => { if (!pcCur) return; try { const blob = await (await fetch(pcCur.img)).blob(); const file = new File([blob], `aurrera-${pcCur.trail}.jpg`, { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Aurrera! postcard' }); return; }
    const a = document.createElement('a'); a.href = pcCur.img; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); } catch (e) { if (e?.name !== 'AbortError') toast('Press and hold the picture', 'to save it to Photos'); } };
$('pcDel').onclick = async () => { const card = pcCur; if (!card || !await BR.ask(BR.ASK.postcard)) return; await S.removePostcard(card.id).catch(() => {}); show('home'); tab('family'); };

// ---------- Barrett ----------
function resetBarrett() { const b = G.barrett; if (b.userData.fall?.stand) b.userData.fall.stand.parent?.remove(b.userData.fall.stand); b.visible = true; if (b.parent !== barrettHome.parent) barrettHome.parent.add(b); b.position.copy(barrettHome.pos); b.rotation.copy(barrettHome.rot); b.userData.fall = null; }
function barrettHopsOut() { const b = G.barrett; scene.attach(b); b.userData.fall = { vx: Math.sin(run.yaw) * run.v * .6 + Math.cos(run.yaw) * 3, vz: -Math.cos(run.yaw) * run.v * .6 + Math.sin(run.yaw) * 3, vy: 4.5, t: 0 }; }

// ---------- dust devils ----------
function makeDevil(sc, w, sAt) {
  const i = Math.min(w.PX.length - 1, w.i0 + Math.round(sAt / 2)); const side = Math.cos(w.PH[i]) > 0 ? -1 : 1;   // starts upwind and crosses the road the way the wind blows
  const N = 700, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const h = Float32Array.from({ length: N }, () => Math.pow(Math.random(), 1.6) * 30), ang = Float32Array.from({ length: N }, () => Math.random() * 6.283), rr = Float32Array.from({ length: N }, () => Math.random());
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#b89770', size: 1.8, map: dustTex, transparent: true, opacity: .45, depthWrite: false })); sc.add(pts);
  return { pts, h, ang, rr, x: w.PX[i] + Math.cos(w.PH[i]) * 30 * side, z: w.PZ[i] + Math.sin(w.PH[i]) * 30 * side, dir: -side, roadI: i, t: 0 };
}

// ---------- main loop ----------
const fwd = new THREE.Vector3(), tmpV = new THREE.Vector3();
const cardEl = $('card'), tmpS = new THREE.Vector3();
function loop(now) {
  // speed check (Michael, Dec 21): every frame time while driving, shown on the finish card of test drives, so his own iPhone gives the real numbers
  if (run && run.state === 'go' && !run.paused && last) { const ms = now - last; if (ms > 0 && ms < 500) { const F = run.fps || (run.fps = []), FS = run.fpsS || (run.fpsS = []); if (F.length < 20000) { F.push(ms); FS.push(run.s || 0); } qTick(ms); } }
  let dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = Math.max(last, now);
  if (run && run.slow > 0) { run.slow -= dt; dt *= .35; }
  if (run) raf = requestAnimationFrame(loop);   // schedule first, so one bad frame can never freeze a run
  if (tp.size) try { window.syncTouch(); } catch {}   // a thumb resting still when the controls appear still counts
  if (SPD.hold && run) { run.v = 0; input.g = input.b = input.l = input.r = 0; input.ax = null; }
  const t0 = SPD.on ? performance.now() : 0;
  try { if (run && !run.paused) { if (run.frp?.phase === 'play') finRepStep(run, dt); else { step(dt); finRec(run, dt); } } } catch (e) { console.error('step', e); }
  try { if (run && !run.paused) MO.tick(dt); } catch (e) { console.error('motion', e); }   // moving animals, Barrett and the riders (Batch 24)
  const t1 = SPD.on ? performance.now() : 0;
  // paused: the picture doesn't change, so draw it once; the finish card: the scene behind only drifts, so 20 times a second (Dec 25)
  try { if (run) { const card = run.state === 'done' && cardEl.classList.contains('show');
    if (run.paused ? !run.pausedDrawn : !card || now - (run.cardDrawn || 0) > 48) { if (SPD.every > 1) renderer.shadowMap.needsUpdate = (++SPD.fr % SPD.every) === 0; render(dt); if (SPD.on) SPD.fr2 = (SPD.fr2 || 0) + 1; run.pausedDrawn = !!run.paused; if (card) run.cardDrawn = now; } } } catch (e) { console.error('render', e); }
  if (SPD.acc && run) { const a = SPD.acc, ri = renderer.info.render; a.n++; a.step += t1 - t0; a.rend += performance.now() - t1; a.calls += ri.calls; a.tris += ri.triangles; if (a.last) a.frame += now - a.last; a.last = now; }
}

// the General rolls out of the trailer: ramp door down, roll down the ramp, ease onto the start line
const UN = { door: 1.3, roll: 3.4 };
function unloadStep(R, dt) { const rig = R.rig; if (R.unGhost === undefined) { R.unGhost = ghost.visible; ghost.visible = false; } R.unT += dt; const t = R.unT;
  rig.setOpen(Math.min(1, t / UN.door) ** .8);
  const zIn = rig.hingeZ + 2.3, u0 = Math.min(1, Math.max(0, (t - UN.door - .2) / UN.roll)), u = u0 * u0 * (3 - 2 * u0);
  const z = zIn + (2 - zIn) * u; const h = zz => zz >= rig.hingeZ ? rig.floorY - rig.groundY : zz <= rig.rampEndZ ? 0 : (rig.floorY - rig.groundY) * (zz - rig.rampEndZ) / (rig.hingeZ - rig.rampEndZ);
  const yf = h(z - 1.48), yb = h(z + 1.48); placeCar(W, 0, z, 0); G.car.position.y = W.ground(0, z) + (yf + yb) / 2; G.car.rotation.x = Math.atan2(yf - yb, 2.96);
  const v = u0 > 0 && u0 < 1 ? (zIn - 2) / UN.roll * 6 * u0 * (1 - u0) : 0; for (const wh of G.wheels) wh.spin.rotation.x -= v * dt / G.wheelR(); R.v = 0;
  if (t >= UN.door + .2 + UN.roll + .4) { rig.setOpen(1); G.car.rotation.x = 0; placeCar(W, 0, 2, 0); R.x = 0; R.z = 2; R.yaw = 0; R.state = 'count'; R.camPos = null; ghost.visible = R.unGhost; document.body.classList.remove('unloading'); document.removeEventListener('pointerdown', R.unSkip, { capture: true }); } }
// ---------- dust and mud on the General (Batch 10): it builds as you drive, faster off the road, in dust and in the wet; creek crossings splash some off ----------
const DUST_COL = { red: '#a5654a', hole: '#a49178', highrock: '#a8916f', granite: '#a8987c', fox: '#a8987c', stockade: '#a29276' };
function dirtStep(R, inf, wx, offroad, dt, go) { const D = R.dirt || (R.dirt = { d: .02, wet: wx.wet ? .7 : 0, ck: null, col: wx.precip === 'snow' ? '#8a8072' : DUST_COL[R.trail.id] || '#bba37e' });
  const v = Math.abs(R.v), base = wx.wet ? .7 : wx.precip === 'snow' ? .45 : 0;
  if (go || R.state === 'done') { const rate = (offroad ? 2.3 : 1) * (wx.dust ? 1.8 : 1) * (wx.wet ? 1.5 : wx.precip === 'snow' ? 1.25 : 1) * (R.trail.far ? .35 : 1);
    D.d = Math.min(1, D.d + v * dt * rate / 2600); }
  if (inf.inCreek && v > 1.2) { if (D.ck == null) D.ck = D.d; D.d = Math.max(D.ck * .45, D.d - dt * .6 * Math.min(1, v / 7)); D.wet = 1; } else { D.ck = null; D.wet = Math.max(base, D.wet - dt / 30); }
  G.setDirt(D.d, D.wet, D.col); }
function step(dt) {
  if (run.state === 'replay') return replayStep(dt);
  if (run.state === 'unload') return unloadStep(run, dt);
  const R = run, w = W, wx = WEATHER[R.wx];
  if (R.state === 'count') { R.countT -= dt; const c = $('count'); const n = Math.ceil(R.countT - .6);
    if (R.countT > .6 && R.countT < 3.1) { c.hidden = false; c.textContent = n; } else if (R.countT <= .6 && R.countT > 0) { c.textContent = 'GO'; } else if (R.countT <= 0) { c.hidden = true; haptic('medium'); R.state = 'go'; } }
  const go = R.state === 'go';
  if (go) R.t += dt;
  // --- driving ---
  const inf = w.info(R.x, R.z); const offroad = !inf.onShort && !inf.onSpur && inf.d > ROAD_W / 2 + .6;
  // the far run: at the Y a wall of playa dust rolls over the General; inside it the General moves to the far stretch
  if (w.farScene && go) { const F = w.farScene;
    // Batch 22: deep in the whiteout, with nothing outside to see, the General moves to the far stretch. Both stretches run due north,
    // so speed, steering, the line on the road and the camera all carry straight on
    if (!R.warp && R.x < FAR.XB * .5 && R.z < FAR.PORTAL_Z) { R.x += F.jump.dx; R.z += F.jump.dz; G.car.position.x += F.jump.dx; G.car.position.z += F.jump.dz; R.warp = { t: WARP, jumped: true }; } }
  // the Y north of Gerlach: a heads-up on the way out, and a closed gate at the end of the wrong arm
  if (R.trail.fork && go) { /* no hint at the Y: the driver knows the way (Michael, Dec 21); the gate on the wrong arm stays */
    if (inf.onSpur) { if (inf.spurU > .3) alertMsg('Wrong fork! Turn back');
      if (inf.spurU > .9 && R.v > 1) { if (R.v > 6) { A.thump(.5); R.shake = .4; if (!R.tut && R.state === 'go' && !(R.gateT > R.t - 4)) { R.gateT = R.t; const n = (+app.badges.n_wrongway || 0) + 1; keepVal('n_wrongway', n); if (n >= 3) earn('wrongway'); } } R.v = Math.min(R.v, 1); } } }
  const overheat = R.water <= 0, empty = R.fuel <= 0; if (R.state === 'go' && !R.tut) { if (empty) R.bk.out = true; if (overheat) R.bk.hot = true; }
  const SURF = gripOn() && w.surfaceAt ? w.surfaceAt(R.x, R.z, inf) : null; R.surf = SURF?.k;
  let maxV = 29.5 * (offroad ? .55 : 1) * (SURF ? SURF.drag : 1) * (overheat ? .6 : 1) * (R.water < 25 && !overheat ? .85 : 1) * (R.fuel < 15 && !empty ? .85 : 1) * (wx.slow || 1);
  if (w.farScene && w.farScene.cap < maxV) maxV = Math.max(0, w.farScene.cap);
  if (R.flat > 0) { maxV *= .68; R.flat -= go ? dt : 0; if (R.flat <= 0) toast('Tire plugged', 'Back up to speed'); }
  if (R.boost > 0) R.boost -= go ? dt : 0; if (R.lau > 0) R.lau -= go ? dt : 0;
  maxV *= Math.max(R.lau > 0 ? 1.25 : 1, R.boost > 0 ? 1.15 : 1);   // the lauburu boost and the Spark Plug never stack: the stronger one counts (Michael, Batch 17)
  if (inf.inCreek) maxV = Math.min(maxV, 11);
  dirtStep(R, inf, wx, offroad, dt, go);
  if (go && w.flattenAt && Math.abs(R.v) > .8 && inf.d > ROAD_W / 2 - .2 && !inf.onShort) { const fx = Math.sin(R.yaw), fz = -Math.cos(R.yaw); for (const a of [-1.2, 1.2]) w.flattenAt(R.x + fx * a, R.z + fz * a, 1.15); }   // bushes go down under the General (Batch 19, looks only)
  if (empty) maxV = Math.min(maxV, 3.2);
  if (((TEST && autoDrive) || SPD.auto) && go) autopilot(R, inf);
  const thr = go ? input.g : 0, brk = go ? input.b : 0;
  // Granite ends in the aspen clearing and Red Mountain in its willow creek bed: past the finish line the General rolls in and stops right there
  if (R.state === 'done' && (w.clearing || w.redDraw || w.campStop) && R.v > 0) { const left = Math.max(.6, (w.clearing || w.redDraw || w.campStop).stopS - inf.s); R.v = Math.max(0, R.v - Math.max(3, R.v * R.v / (2 * left)) * dt); input.ax = null; }
  const st = R.warp && R.warp.t < WARP ? 0 : input.ax != null && !((TEST && autoDrive) || SPD.auto) ? input.ax : (input.r - input.l); R.steer += (st - R.steer) * Math.min(1, dt * 7);
  if (thr) R.v += (R.lau > 0 ? 15 : R.boost > 0 ? 13 : 10) * dt * Math.max(0, 1 - R.v / maxV); else R.v -= (.7 + Math.abs(R.v) * .03) * dt * Math.sign(R.v);
  if (R.v > maxV) R.v -= 12 * dt;
  if (brk) { if (R.v > .5) R.v -= 22 * dt; else R.v = Math.max(-5, R.v - 6 * dt); }
  if (!thr && !brk && Math.abs(R.v) < .3) R.v = 0;
  const turn = R.steer * 1.9 * Math.min(1, Math.abs(R.v) / 5) / (1 + Math.abs(R.v) * .03) * Math.sign(R.v || 1);
  R.slip *= Math.pow(.25, dt);
  R.yaw += (turn + R.slip) * dt;
  R.yaw = Math.atan2(Math.sin(R.yaw), Math.cos(R.yaw));
  // at speed the direction of travel lags where the nose points, so the General slides a little sideways in turns
  if (R.head === undefined) R.head = R.yaw;
  const slideK = Math.min(1, Math.max(0, (R.v - 14) / 14)), grip = (R.v > 0 ? 14 - 8.5 * slideK * (offroad ? 1.15 : 1) : 30) * (wx.grip || 1) * (SURF ? SURF.grip : 1);
  let dh = R.yaw - R.head; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); R.head += dh * Math.min(1, grip * dt);
  R.drift = dh;
  fwd.set(Math.sin(R.head), 0, -Math.cos(R.head));
  // wind gusts push the General sideways
  // (Michael, Dec 25: "The General should be stationary in the wind while not moving": stopped, wind never moves it. The push fades in
  // over the first few miles an hour, so it never jumps; at driving speed it is exactly the push it had live.)
  if (wx.wind > .5 && go) { const gust = wx.wind * (.5 + .5 * Math.sin(R.t * .8) * Math.sin(R.t * .23 + 1)), mv = Math.min(1, Math.max(0, (Math.abs(R.v) - .3) / 2.5));
    R.x += gust * 1.1 * dt * mv; if (gust > .75) alertMsg('Gusts!'); }
  const moved = R.v * dt; R.x += fwd.x * moved; R.z += fwd.z * moved; if (go && moved > 0) R.dist += moved;
  fwd.set(Math.sin(R.yaw), 0, -Math.cos(R.yaw));
  // fuel and water
  if (go) { R.fuel = Math.max(0, R.fuel - Math.abs(moved) * (100 / 2300) * (.7 + thr * .5)); R.water = Math.max(0, R.water - (Math.abs(moved) * (100 / 3600) + dt * .15) * wx.heat); }
  if (go && empty) alertMsg('Out of fuel: find a red can'); else if (go && overheat) alertMsg('Overheating: find a white can');
  // Barrett: rough driving makes him slide toward the edge; smooth driving lets him settle
  if (go) { if (offroad && R.v > 9) R.bar -= (R.v - 9) * .55 * dt; else if (R.v < 20 && !offroad) R.bar = Math.min(100, R.bar + (R.bar < 50 && R.v < 17 && Math.abs(R.steer) < .5 ? 6 : 1.4) * dt);
    if (Math.abs(R.steer) > .8 && R.v > 24) R.bar -= 1.2 * dt; }
  R.hitCool -= dt; R.barkCool -= dt;
  // --- rocks ---
  for (const o of w.obstacles) { const dx = R.x - o.x, dz = R.z - o.z, d = Math.hypot(dx, dz); if (d < o.r + 1.0) {
      const push = (o.r + 1.0 - d); R.x += dx / d * push; R.z += dz / d * push;
      if (R.hitCool <= 0 && Math.abs(R.v) > 3) { const into = Math.max(0, (Math.sin(R.yaw) * -dx + -Math.cos(R.yaw) * -dz) / d * R.v); hit(Math.max(into, Math.abs(R.v) * .35), 'rock'); R.v *= .35 + .5 * (1 - into / Math.max(3, Math.abs(R.v))); }   // a head-on hit hurts, a scrape mostly doesn't
      // only driving INTO the rock holds you back; backing or steering off it is free, so a rock can never pin the General
      else if ((Math.sin(R.yaw) * -dx + -Math.cos(R.yaw) * -dz) * Math.sign(R.v) > .2 * d) R.v *= Math.pow(.05, dt); } }
  // --- aspen trunks are solid too (Batch 2: the Granite groves you drive through); same feel as a rock ---
  if (w.trunks) for (const o of w.trunks) { const dx = R.x - o.x, dz = R.z - o.z; if (dx * dx + dz * dz > 4) continue; const d = Math.hypot(dx, dz) || .01; if (d < o.r + 1.0) {
      const push = (o.r + 1.0 - d); R.x += dx / d * push; R.z += dz / d * push;
      if (R.hitCool <= 0 && Math.abs(R.v) > 3) { const into = Math.max(0, (Math.sin(R.yaw) * -dx + -Math.cos(R.yaw) * -dz) / d * R.v); hit(Math.max(into, Math.abs(R.v) * .35), 'tree'); R.v *= .35 + .5 * (1 - into / Math.max(3, Math.abs(R.v))); }
      else if ((Math.sin(R.yaw) * -dx + -Math.cos(R.yaw) * -dz) * Math.sign(R.v) > .2 * d) R.v *= Math.pow(.05, dt); } }
  // --- buildings, the parked rig, wagons and fences are solid (Michael, Dec 21) ---
  // The General is three circles along its length; each one is pushed out of any box it gets into. Driving in hard is a crash
  // like a rock: a hit on Barrett, and the General stops dead. Scraping along a wall only slows it.
  if (w.solids) for (const b of w.solids) { const ddx = R.x - b.x, ddz = R.z - b.z; if (ddx * ddx + ddz * ddz > (b.r + 3) ** 2) continue;
    for (const k of [-1.05, 0, 1.05]) { const px = R.x + fwd.x * k, pz = R.z + fwd.z * k, dx = px - b.x, dz = pz - b.z, u = dx * b.ax + dz * b.az, v = dx * b.bx + dz * b.bz, rr = .85;
      if (Math.abs(u) > b.hu + rr || Math.abs(v) > b.hv + rr) continue;
      const cu = Math.max(-b.hu, Math.min(b.hu, u)), cv = Math.max(-b.hv, Math.min(b.hv, v)); let nu = u - cu, nv = v - cv, d = Math.hypot(nu, nv), push;
      if (d > 1e-4) { if (d >= rr) continue; push = rr - d; nu /= d; nv /= d; }
      else { const fu = b.hu - Math.abs(u), fv = b.hv - Math.abs(v); if (fu < fv) { nu = Math.sign(u) || 1; nv = 0; push = fu + rr; } else { nu = 0; nv = Math.sign(v) || 1; push = fv + rr; } }
      const nx = nu * b.ax + nv * b.bx, nz = nu * b.az + nv * b.bz; R.x += nx * push; R.z += nz * push;
      const into = -(Math.sin(R.yaw) * nx - Math.cos(R.yaw) * nz) * R.v;   // speed straight into the wall
      if (into > 0) { if (R.hitCool <= 0 && into > 3) { hit(into, 'building'); R.v *= .12; R.shake = Math.max(R.shake || 0, .35); } else R.v *= Math.pow(.02, dt) * (1 - Math.min(.6, into / Math.max(3, Math.abs(R.v)))); } } }
  // --- wildlife ---
  for (const a of w.animals) animal(a, dt, R);
  // --- pickups ---
  for (const p of w.pickups) { if (p.taken) continue; p.g.rotation.y += dt * 1.2; if (p.y0 != null) p.g.position.y = p.y0 + Math.sin(R.t * 2.4 + p.x) * .08; twinkle(p.g, R.t);   // good things: a gentle bob and a glint (Batch 14)
    if (Math.hypot(R.x - p.x, R.z - p.z) < 2) { p.taken = true; p.g.visible = false; p.ring.visible = false; A.pickup(p.type); if (R.cupTw) R.cupCans++; if (!R.tut && !R.trail.far) addCount('cans');
      const amt = hasPow(R, 'dollar') ? 90 : 45; if (p.type === 'fuel') { R.fuel = Math.min(100, R.fuel + amt); toast('Fuel', `+${amt}%`); } else { R.water = Math.min(100, R.water + amt); toast('Water', `Engine cooled +${amt}%`); } } }
  // --- the gold lauburu boosts (Batch 17): spin, bob and glint like every good thing; grab one for four seconds of speed ---
  for (const b of w.boosts || []) { if (b.taken) continue; b.g.rotation.y = R.t * 1.6 + b.ph; b.g.position.y = b.y0 + Math.sin(R.t * 2.2 + b.ph) * .1; twinkle(b.g, R.t);
    if (go && Math.hypot(R.x - b.x, R.z - b.z) < 2.4) { b.taken = true; b.g.visible = false; R.lau = 4; A.boost?.(); aurrera(); } }
  // --- Loose Hexes on the trail ---
  for (const tk of R.tokens) { if (tk.taken) continue; tk.g.rotation.y += dt * 1.2; tk.y0 ??= tk.g.position.y; tk.g.position.y = tk.y0 + Math.sin(R.t * 2.4 + tk.x) * .08; twinkle(tk.g, R.t);
    if (!R.tut && Math.hypot(R.x - tk.x, R.z - tk.z) < 2.2) { tk.taken = true; tk.g.visible = false; R.held.add(tk.id); const h = HEXES.find(x => x.id === tk.id);
      app.hexes[tk.id] = { holder: app.driver, trail: R.trail.id, at: Date.now() }; S.setHex(tk.id, app.hexes[tk.id]).catch(() => {});
      drawHeld(R.held, { got: tk.id }); if (tk.id === 'spark' && R.powers) $('cBoost').hidden = false;
      toast(h.name, h.power); A.click(); } }
  // --- geocache ---
  if (w.cache && !R.cacheDone) { const d = Math.hypot(R.x - w.cache.x, R.z - w.cache.z); if (d < 7 && Math.abs(R.v) < .8) { R.cacheT += dt; if (R.cacheT > 1) { R.cacheDone = true; signCache(R.trail); } } else R.cacheT = 0; }
  for (const m of R.marks) m.material.opacity = .5 + .5 * Math.sin(R.t * 3);
  // --- arrowheads ---
  for (const ar of w.arrows) { if (ar.hit) continue;   // hazards don't glow or pulse (Batch 14): they're dark, with a shadow under them
    if (Math.hypot(R.x - ar.x, R.z - ar.z) < 1.15 && Math.abs(R.v) > 2) { ar.hit = true; R.flat = R.tut ? 5 : 14; R.v *= .8; R.slip += (Math.random() < .5 ? -1 : 1) * .5; A.thump(.8); A.flat(); flatMini(w.arrows.pics?.[ar.kind || 0]); } }
  // --- creeks ---
  if (inf.inCreek && !R.inCreek) { R.inCreek = true; R.creekClean = true; R.creekV = Math.abs(R.v); if (Math.abs(R.v) > 8) { R.shake = .3; R.bar -= 6; } alertMsg('Creek crossing!'); }
  if (R.inCreek && R.barkCool > 2) R.creekClean = false;
  if (!inf.inCreek && R.inCreek) { R.inCreek = false; if (go && R.creekClean && R.creekV > 5 && R.bar >= 35) award('creek'); }
  if (inf.inCreek && Math.abs(R.v) > 2) splash(R);
  // --- the hidden shortcut ---
  if (inf.onShort && w.short) { R.shortSeen = R.shortSeen || new Set(); R.shortSeen.add(Math.floor(inf.shortU * 10)); if (R.v > 12) R.bar -= .6 * dt;
    if (!R.shortDone && [2, 3, 4, 5, 6, 7].every(k => R.shortSeen.has(k))) { R.shortDone = true; toast(w.short.name || 'Shortcut', 'You found a hidden shortcut'); foundShortcut(R.trail, w.short); } }
  // --- the Red Mountain crawdad: slow down at the creek and it shows itself, then backs under its rock ---
  const cw = w.crawdad; if (cw && cw.t < 0 && Math.hypot(R.x - cw.x, R.z - cw.z) < 11 && Math.abs(R.v) < 5) { cw.t = 0; toast('Crawdad in the creek!', 'It backed under its rock'); }
  if (cw && cw.t >= 0 && cw.t < 1.6) { cw.t += dt; const u = Math.min(1, cw.t / 1.6); cw.obj.position.y = cw.y - u * .35; cw.obj.rotation.y += dt * 2; }
  // --- secrets ---
  for (const sc of w.secrets) { if (R.secretsDone[sc.id]) continue; const d = Math.hypot(R.x - sc.x, R.z - sc.z);
    if (sc.need === 'stop') { const ST = R.stopTs || (R.stopTs = {}); if (d < sc.r && Math.abs(R.v) < .8) { ST[sc.id] = (ST[sc.id] || 0) + dt; if (ST[sc.id] > 1.2) { ST[sc.id] = 0;
          if (sc.dark && !(wx.night || wx.golden)) { if (!R.warned[sc.id]) { R.warned[sc.id] = 1; toast(sc.id === 'bread' ? 'The bread is still baking' : 'The campfire is cold', 'Come back around sunset or after dark'); } }
          else { R.secretsDone[sc.id] = 1; if (sc.id === 'fishin' && w.trout) w.trout.t = 0; secretFound(sc.id, R); } } } }
    if (sc.need === 'slow' && d < sc.r + 8) { if (Math.abs(R.v) < 6.5 && d < sc.r) { R.secretsDone[sc.id] = 1; R.mustangT = 0; for (const h of sc.herd) { h.state = 'gallop'; h.t = 0; } toast('The mustangs run with you', 'Keep it easy, they stay as long as you do'); R.bk.herd = sc; }
      else if (Math.abs(R.v) > 9 && !R.warned[sc.id]) { R.warned[sc.id] = 1; R.secretsDone[sc.id] = 1; for (const h of sc.herd) { h.state = 'flee'; h.t = 0; h.fleeDir = Math.atan2(h.g.position.x - R.x, -(h.g.position.z - R.z)); } toast('Too fast, the horses spooked', 'Come back slow next time'); } } }
  if (w.fire) { const on = wx.night || wx.golden; w.fire.light.intensity = on ? 4.5 + Math.sin(R.t * 13) * 1 + Math.sin(R.t * 7.3) * .8 : 0;   /* Dec 27: softer, so the ring stones keep their color by the fire */ w.fire.flame.visible = w.fire.inner.visible = on;
    w.fire.flame.scale.set(1 + Math.sin(R.t * 11) * .08, 2.1 + Math.sin(R.t * 9) * .25, 1 + Math.cos(R.t * 10) * .08); }
  if (w.trout) { const tr = w.trout; tr.t += dt; const p = tr.t % 5; tr.g.visible = p < .9; if (p < .9) { const u = p / .9; tr.g.position.set(tr.base.x, tr.base.y + Math.sin(u * Math.PI) * 1.1, tr.base.z - u * 1.2); tr.g.rotation.x = (u - .5) * 2.2; } }
  for (const wt of w.waters) wt.offset.y -= dt * .35;
  w.town.jal.flicker(R.t); w.finDecor?.flicker(R.t); if (w.aspens) w.aspens.update(R.t + (wx.wind || .3) * R.t * .6); if (w.short?.decor) w.short.decor.update(R.t, wx.wind || .2); if (w.geyser) w.geyser.update(R.t); if (w.lakeDecor) w.lakeDecor.update(R.t); if (w.finScene?.update) w.finScene.update(R.t, !!(wx.night || wx.golden));
  // --- dust devils ---
  for (const d of R.devils) { d.t += dt; const i = d.roadI; d.x += Math.cos(w.PH[i]) * d.dir * 2.2 * dt + Math.sin(d.t * .7) * .5 * dt; d.z += Math.sin(w.PH[i]) * d.dir * 2.2 * dt;
    const dd = Math.hypot(R.x - d.x, R.z - d.z); if (dd < 9 && go) { if (!d.shoved) { d.shoved = 1; R.bk.devils++; } const k = (9 - dd) / 9, mv = Math.min(1, Math.max(0, (Math.abs(R.v) - .3) / 2.5)); R.x += ((R.x - d.x) / dd * 5 * k * dt + Math.cos(R.t * 9) * 2 * k * dt) * mv; R.slip += (Math.random() - .5) * 2 * k * dt * mv;   /* stopped, a dust devil never moves the General (Michael, Dec 25) */ R.bar -= 4 * k * dt; R.shake = Math.max(R.shake, .25 * k); alertMsg('Dust devil!'); } }
  if (R.trail.far) { R.dmg = 0; R.bar = 100; R.fuel = 100; R.water = 100; R.thrown = false; }
  // Barrett warnings and the hop-out
  if (go && R.bar < 45 && R.barkCool <= 0) { R.bk.barked = true; R.bk.barkT = R.t; A.bark('warn'); R.barkCool = 2.4; alertMsg("Ease off, Barrett's slipping"); }
  $('mBarrett').classList.toggle('warn', R.bar < 45); $('mFuel').classList.toggle('warn', R.fuel < 25); $('mWater').classList.toggle('warn', R.water < 25);
  /* Dec 27 (his final driving screen): say it once in the top strip when fuel or water first runs low */
  if (go && !R.tut) { const lf = R.fuel < 25, lw = R.water < 25; if (lf && !R.lowF) midMsg('', 'Low on gas', 'warn', 2600); else if (lw && !R.lowW) midMsg('', 'Low on water', 'warn', 2600); R.lowF = lf; R.lowW = lw; }
  if (R.thrown && !R.tut) R.bar = 0;   // one big hit: nothing settles him back in
  if (go && R.bar <= 0 && !R.tut) { R.bar = 0; R.state = 'lost'; R.lostT = 0; barrettHopsOut(); A.bark('out'); if (!R.replay) A.shutOff(.9, true); haptic('error'); }
  if (R.state === 'lost') { R.lostT += dt; R.v *= Math.pow(.2, dt); if (R.lostT > 2.6 && !R.cardShown) { R.cardShown = true; endRun(false); } }
  // --- ground follow, pitch and roll ---
  // Michael, Dec 21: "General is not following terrain properly." Each tire now finds the ground it sits on, as drawn
  // (the road on the road, the terrain mesh off it), and the body tilts to the plane of the four tires; the springs take up
  // what's left. This changes only how the General sits, never how fast it goes, so old times stay comparable.
  const c = G.car; const rgt = { x: -fwd.z, z: fwd.x }; const H = []; let nH = 0, yC = 0;
  for (const wh of G.wheels) { const lz = wh.w.userData.z ?? (wh.w.userData.z = wh.w.position.z), lx = wh.w.userData.x ?? (wh.w.userData.x = wh.w.position.x);
    const px = R.x - fwd.x * lz + rgt.x * lx, pz = R.z - fwd.z * lz + rgt.z * lx, hx = w.surf(px, pz) - (w.grain ? w.grain(px, pz) : 0); H.push([lx, lz, hx]); yC += hx; nH++; }
  let yF = 0, yB = 0, yR = 0, yL = 0, nF = 0, nB = 0, nR = 0, nL = 0, wb = 0, tw = 0;
  for (const [lx, lz, hx] of H) { if (lz < 0) { yF += hx; nF++; } else { yB += hx; nB++; } if (lx > 0) { yR += hx; nR++; } else { yL += hx; nL++; } wb = Math.max(wb, Math.abs(lz)); tw = Math.max(tw, Math.abs(lx)); }
  yF /= nF; yB /= nB; yR /= nR; yL /= nL; yC /= nH;
  const pitch = Math.atan2(yF - yB, wb * 2), roll = Math.atan2(yR - yL, tw * 2);
  const plane = (lx, lz) => yC + (-lz / wb) * (yF - yB) * .5 + (lx / tw) * (yR - yL) * .5;
  let lift = 0; for (const [lx, lz, hx] of H) lift = Math.max(lift, hx - plane(lx, lz) - .13);   // a tire that would sink past its travel lifts the body instead
  const y = yC + lift;
  // body bounce on its springs, worked in fixed small steps so it feels the same at 60, 40 or 30 frames a second (it used to shake harder when frames dropped);
  // the graded road rides calm, off the road still bounces as before, and washboard, rocks and creeks bring their own jolts
  { const rough = offroad ? .08 : .01, HS = 1 / 120, kick = rough * Math.abs(R.v) * 40 * Math.sqrt(HS / 60); R.bobAcc = Math.min(.25, (R.bobAcc || 0) + dt);
    while (R.bobAcc >= HS) { R.bobAcc -= HS; R.bobV += (-R.bob * 60 - R.bobV * 8) * HS + (Math.random() - .5) * kick; R.bob += R.bobV * HS; } }
  if (R.pPitch === undefined || Math.abs(pitch - R.pPitch) + Math.abs(roll - R.pRoll) > .6) { R.pPitch = pitch; R.pRoll = roll; }   // light smoothing only where the ground folds between mesh squares
  { const k = 1 - Math.exp(-dt * 22); R.pPitch += (pitch - R.pPitch) * k; R.pRoll += (roll - R.pRoll) * k; }
  c.position.set(R.x, y + R.bob * .5, R.z);
  c.rotation.set(0, 0, 0); c.rotateY(-R.yaw); c.rotateX(R.pPitch); c.rotateZ(R.pRoll + R.steer * Math.min(1, R.v / 20) * .04);   // tilt with the slope: the sign was flipped, so on a sidehill the General leaned into the hill and the downhill wheels hung in the air (Batch 11)
  // suspension (Michael, Dec 20: "suspension that bounces over bumps"): the body squats on the gas, dives on the brake and leans out in turns,
  // and each wheel follows the ground under it, so the General works over ruts and rocks
  { const tp = brk && R.v > 1 ? .055 : thr ? -.03 : 0; R.bPitch = (R.bPitch || 0) + (tp - (R.bPitch || 0)) * Math.min(1, dt * 6);
    const tr = -R.steer * Math.min(1, Math.abs(R.v) / 22) * .045 ; R.bRoll = (R.bRoll || 0) + (tr - (R.bRoll || 0)) * Math.min(1, dt * 5);
    G.body.rotation.x = -R.bPitch; G.body.rotation.z = R.bRoll; G.body.position.y = R.bob * .3;
    G.wheels.forEach((wh, k) => { const [lx, lz, hx] = H[k];
      const off = Math.max(-.13, Math.min(.13, hx - plane(lx, lz) - lift + (offroad ? Math.sin(R.t * 31 + lx * 7 + lz * 3) * .02 * Math.min(1, R.v / 10) : 0)));
      wh.w.position.y = .38 + ((wh.w.position.y - .38) + (off - (wh.w.position.y - .38)) * (1 - Math.exp(-dt * 14))); }); }
  if (G.steerWheel) G.steerWheel.rotation.z = -R.steer * 1.9;   // the cab wheel turns with the slide pad
  for (const [k, wh] of G.wheels.entries()) { wh.spin.rotation.x -= R.v * dt / G.wheelR(); if (wh.front) wh.w.rotation.y = -R.steer * .5; wh.w.scale.y = (R.flat > 0 && k === 1) ? .82 : 1; }
  if (R.flat > 0) c.rotateZ(Math.sin(R.t * 18) * .012);
  // dust puffs
  if (Math.abs(R.v) > 3) { R.dustAcc = (R.dustAcc || 0) + dt * (Math.abs(R.v) * 2.4 + (R.lau > 0 ? 45 : 0) + (offroad ? 30 : 0) + (Math.abs(R.drift || 0) > .06 ? 40 : 0)); const pa = puffs.geometry.attributes.position, ag = puffs.geometry.attributes.age;
    const pv = puffs.userData.v || (puffs.userData.v = new Float32Array(puffAge.length * 2));
    while (R.dustAcc >= 1) { R.dustAcc -= 1; const s = (puffI % 2 ? 1 : -1) * .72, sp = (Math.random() - .5) * 2.2, carry = R.v * (.3 + Math.random() * .18);   // the General's wake drags the dust along behind it for a moment
      pa.setXYZ(puffI, R.x - fwd.x * 1.55 - fwd.z * s + (Math.random() - .5) * .35, y + .25, R.z - fwd.z * 1.55 + fwd.x * s + (Math.random() - .5) * .35); pv[puffI * 2] = fwd.x * carry - fwd.z * (s + sp); pv[puffI * 2 + 1] = fwd.z * carry + fwd.x * (s + sp);
      puffAge[puffI] = 0; ag.setX(puffI, 0); puffI = (puffI + 1) % puffAge.length; } }
  { const pa = puffs.geometry.attributes.position, ag = puffs.geometry.attributes.age, wnd = (wx.wind || .2) * .8, pv = puffs.userData.v, dk = Math.pow(.25, dt); for (let k = 0; k < puffAge.length; k++) { if (puffAge[k] > 3) continue; puffAge[k] += dt; ag.setX(k, puffAge[k]);
      let vx = 0, vz = 0; if (pv) { vx = pv[k * 2] *= dk; vz = pv[k * 2 + 1] *= dk; } pa.setXYZ(k, pa.getX(k) + (vx + wnd) * dt, pa.getY(k) + dt * (.7 - puffAge[k] * .16), pa.getZ(k) + vz * dt); if (puffAge[k] > 3) pa.setXYZ(k, 0, -9999, 0); } pa.needsUpdate = true; ag.needsUpdate = true; }
  { const pa = splashPts.geometry.attributes.position, sv = splashPts.userData.v; for (let k = 0; k < splashAge.length; k++) { if (splashAge[k] > 1) continue; splashAge[k] += dt; if (sv) { sv[k * 3 + 1] -= 9.8 * dt; pa.setXYZ(k, pa.getX(k) + sv[k * 3] * dt, pa.getY(k) + sv[k * 3 + 1] * dt, pa.getZ(k) + sv[k * 3 + 2] * dt); if (sv[k * 3 + 1] < 0 && pa.getY(k) < W.ground(pa.getX(k), pa.getZ(k)) + .55) splashAge[k] = 2; } if (splashAge[k] > 1) pa.setXYZ(k, 0, -9999, 0); } pa.needsUpdate = true; }
  // record for the ghost
  if (go) { R.recT += dt; while (R.recT >= .1) { R.recT -= .1; R.rec.push([R.x, R.z, R.yaw]); } }
  // progress and finish
  // --- Basque Nevada ---
  basqueStep(R, w, dt, go); paceHorse(R, w, dt, go); paceHorse(R, w, dt, go, 'finHorse');
  if (w.cedar && go && !R.hearthDone && Math.hypot(R.x - w.cedar.lot.x, R.z - w.cedar.lot.z) < 6) { R.hearthDone = true;
    if (R.hearthT === null || R.t < R.hearthT) { w.cedar.hearth.setOpen(true); if (app.badges.hearth) A.click(); else award('hearth'); R.hearth = true; R.state = 'done'; R.finClk = R.clk; endRun(true); return; }
    toast("Sorry, we're closed", 'Beat the family record to the porch and they open up'); }
  R.s = Math.max(R.s, inf.s); const L = w.finish.s;
  { const f = Math.min(1, Math.max(0, R.s / L)); if (FX.old) $('pBar').style.width = f * 100 + '%'; else if (Math.abs(f - (R.pbF ?? -1)) > .0005) { R.pbF = f; $('pBar').style.transform = `scaleX(${f.toFixed(4)})`; } }
  while (go && !R.tut && !R.trail.far && R.cpI < R.cps.length && R.s >= R.cps[R.cpI]) { const k = R.cpI++; const el = $('split'); const g = R.gcp[k];
    if (g != null) { const d = R.t - g; if (k === R.cps.length - 1) R.hordago = d > 0; A.split(d <= 0); haptic('light'); midMsg(`Split ${k + 1}`, (d <= 0 ? '−' : '+') + Math.abs(d).toFixed(2) + ' s', d <= 0 ? 'ahead' : 'behind', 2600); }
    else midMsg(`Split ${k + 1}`, fmt(R.t), '', 2600); el.hidden = true; }
  if (R.tut) tutStep(R, dt);
  else if (go && !R.trail.roam && inf.s >= L && inf.d < ROAD_W * 2) { R.state = 'done'; R.finClk = R.clk; MO.cheer(); endRun(true); }
  // ghost playback
  if (R.ghostRun && go) { const gs = R.ghostRun.s; const f = R.t * 10; const i = Math.min(gs.length - 1, Math.floor(f)), j = Math.min(gs.length - 1, i + 1), u = f - Math.floor(f);
    const gx = gs[i][0] + (gs[j][0] - gs[i][0]) * u, gz = gs[i][1] + (gs[j][1] - gs[i][1]) * u; let dy = gs[j][2] - gs[i][2]; if (dy > Math.PI) dy -= 6.283; if (dy < -Math.PI) dy += 6.283;
    // the ghost sits on its four tires like the General does, so it never sinks into a crest or a slope (Michael, Dec 21)
    { const gy = gs[i][2] + dy * u, fx = Math.sin(gy), fz = -Math.cos(gy), rx = -fz, rz = fx; let yF = 0, yB = 0, yL = 0, yR = 0, top = -1e9; const tires = [];
      for (const [lx, lz] of [[-.8, -1.48], [.8, -1.48], [-.8, 1.48], [.8, 1.48]]) { const x = gx + rx * lx - fx * lz, z = gz + rz * lx - fz * lz, h = w.surf(x, z); tires.push([lx, lz, h]); if (lz < 0) yF += h / 2; else yB += h / 2; if (lx > 0) yR += h / 2; else yL += h / 2; }
      const yC = (yF + yB) / 2, plane = (lx, lz) => yC + (-lz / 1.48) * (yF - yB) * .5 + (lx / .8) * (yR - yL) * .5; let lift = Math.max(0, w.surf(gx, gz) - yC); for (const [lx, lz, h] of tires) lift = Math.max(lift, h - plane(lx, lz) - .13);
      ghost.position.set(gx, yC + lift, gz); ghost.rotation.set(0, 0, 0); ghost.rotateY(-gy); ghost.rotateX(Math.atan2(yF - yB, 2.96)); ghost.rotateZ(Math.atan2(yR - yL, 1.6)); }
    { const ahead = (gx - R.x) * Math.sin(R.yaw) - (gz - R.z) * Math.cos(R.yaw), dd = Math.hypot(gx - R.x, gz - R.z); ghostMat.opacity = ahead < 0 ? Math.min(.34, .06 + dd / 45) : .34; }
    const gsI = w.info(gx, gz).s, gf = Math.min(1, Math.max(0, gsI / L)); if (FX.old) $('pGhost').style.left = gf * 100 + '%'; else { const px = Math.round(gf * (FX.pw || ($('pBar').parentElement.clientWidth || 300))); if (px !== R.pgX) { R.pgX = px; $('pGhost').style.transform = `translateX(${px}px)`; } }
    // time gap: when did the ghost pass the spot you're at now?
    const gm = R.ghostRun.gms; let lo = 0, hi = gm.length - 1; if (gm[hi] < R.s) lo = hi; else while (lo < hi) { const m = (lo + hi) >> 1; if (gm[m] < R.s) lo = m + 1; else hi = m; }
    const gt = lo > 0 && gm[lo] > gm[lo - 1] ? (lo - 1 + (R.s - gm[lo - 1]) / (gm[lo] - gm[lo - 1])) * .1 : lo * .1; const dGap = R.t - gt; R.gap = dGap;
    if (R.t > 2) { const el = $('tGap'), tx = (dGap <= 0 ? '−' : '+') + Math.abs(dGap).toFixed(1) + ' s', cl = 'gap ' + (dGap <= 0 ? 'ahead' : 'behind'); if (FX.old || el.hidden) { el.hidden = false; $('gLine').hidden = false; $('gName').textContent = nameOf(R.ghostRun.slot); } if (FX.old || el.className !== cl) el.className = cl; if (FX.old || el.textContent !== tx) el.textContent = tx; } }
  // Barrett falling (family friendly: he hops out and sits by the trail, fine)
  const fb = G.barrett.userData.fall; if (fb) { fb.t += dt; const b = G.barrett; fb.vy -= 12 * dt; b.position.x += fb.vx * dt; b.position.z += fb.vz * dt; b.position.y += fb.vy * dt;
    const gy = w.ground(b.position.x, b.position.z) - .15; if (b.position.y < gy) { b.position.y = gy; fb.vy = 0; fb.vx *= .5; fb.vz *= .5; } b.rotation.y += dt * 2 * Math.max(0, 1 - fb.t);
    // once he's down, Barrett stands up beside the trail and looks back at the General (Michael, Dec 21: "when he falls out he's standing up")
    if (fb.vy === 0 && !fb.stand && fb.t > .35 && M3.has('barrett-standing')) { const st = M3.mesh('barrett-standing'); const sx = b.position.x, sz = b.position.z, sy = (w.surf || w.ground)(sx, sz);
      st.position.set(sx, sy, sz); scene.add(st); b.visible = false; fb.stand = st; fb.st0 = fb.t; }
    if (fb.stand) { const st = fb.stand, a = fb.t - fb.st0, dx = R.x - st.position.x, dz = R.z - st.position.z; st.rotation.y = Math.atan2(-dx, -dz);
      st.rotation.z = a < .6 ? Math.sin(a * 40) * .08 * (1 - a / .6) : 0; } }   // a quick shake-off, then he watches you
  // back to the road (Michael, Dec 21): a little way off the trail, an arrow points back to it. It stays hidden on and near the
  // secret shortcut and around the Y, so it never gives either away
  { const el = $('backArrow'); let show = false, ang = 0;
    if (go && !R.tut && !R.trail.far && !inf.onShort && !inf.onSpur && inf.d > ROAD_W / 2 + 10 && !(R.trail.fork && inf.s < 420)) {
      /* stay quiet only right beside a shortcut, nearer it than the road; it used to hide anywhere within 35 m of one, so off the road near the Empire shortcut it never showed (Dec 25) */
      let nearSc = false; const sh = w.short, lim = Math.min(15, inf.d); if (sh) for (let k = 0; k < sh.SX.length; k += 3) if (Math.abs(sh.SX[k] - R.x) < lim && Math.abs(sh.SZ[k] - R.z) < lim && Math.hypot(sh.SX[k] - R.x, sh.SZ[k] - R.z) < lim) { nearSc = true; break; }
      if (!nearSc && inf.i != null) { const j = Math.min(w.PX.length - 1, inf.i + 6), dx = w.PX[j] - R.x, dz = w.PZ[j] - R.z;
        const ahead = dx * Math.sin(R.yaw) - dz * Math.cos(R.yaw), right = dx * Math.cos(R.yaw) + dz * Math.sin(R.yaw); ang = Math.atan2(right, ahead); show = true; } }
    if (show !== el.classList.contains('show')) el.classList.toggle('show', show); if (show) el.firstElementChild.style.transform = `rotate(${ang.toFixed(3)}rad)`; }
  // HUD
  if (go || R.state === 'count') { const tx = fmt(R.t); if (FX.old || tx !== R.ttShown) { R.ttShown = tx; $('tTime').textContent = tx; } }
  { const mph = Math.round(Math.abs(R.v) * 2.237); if (mph !== R.mphShown) { R.mphShown = mph; $('tSpeed').textContent = mph; $('mphArc').setAttribute('d', mphArc(mph)); } }
  setM('mBarrett', R.bar); setM('mFuel', R.fuel); setM('mWater', R.water);
  { const yN = G.car.position.y; let vy = dt > 0 && R.sndY != null ? (yN - R.sndY) / dt : 0; if (Math.abs(vy) > 12) vy = 0;   /* a jump back to the trail isn't a landing */ R.sndY = yN; R.sndVy = (R.sndVy || 0) + (vy - (R.sndVy || 0)) * Math.min(1, dt * 20);   // Batch 20: what's under the tires and how the General moves, for the sound
    const sk = R.surf || (w.surfaceAt && !R.trail.far ? w.surfaceAt(R.x, R.z, inf).k : null), onRd = inf.d != null && inf.d <= 4.1, wash = onRd && w.washAt && inf.i != null ? w.washAt(inf.i) : 0;
    A.update(Math.abs(R.v), R.state === 'count' ? input.g : thr, offroad, Math.max(wx.wind, woK * .9), R.state !== 'lost' || R.lostT < 2.3, Math.abs(R.drift || 0) + (offroad ? .04 : 0),
      { surf: sk, wash, creek: !!inf.inCreek, vy: R.sndVy, wx: { rain: wx.precip === 'rain' || !!wx.wet, snow: wx.precip === 'snow', dust: !!wx.dust, night: !!wx.night } }); }
  // the world dust follows the camera
  // the dust in the air blows across the ground the same way the wind pushes the General (+x in the world), whatever way you face (Batch 22 fix:
  // it used to spin around the General, so dust ahead of you slid right to left while the gust pushed you right)
  if (dust.visible) { const pa = dust.geometry.attributes.position, arr = pa.array, ox = dust.userData.ox ?? R.x, oz = dust.userData.oz ?? R.z, mx = R.x - ox, mz = R.z - oz, dw = (wx.wind || .3) * 9 * dt; dust.userData.ox = R.x; dust.userData.oz = R.z;
    for (let i = 0; i < arr.length; i += 3) { let px = arr[i] - mx + dw, pz = arr[i + 2] - mz; if (px > 45) px -= 90; if (px < -45) px += 90; if (pz > 45) pz -= 90; if (pz < -45) pz += 90; arr[i] = px; arr[i + 2] = pz; }
    pa.needsUpdate = true; dust.position.set(R.x, y, R.z); }
  if (precip) { const pa = precip.geometry.attributes.position, sn = precip.userData.snow, st2 = sn ? 3 : 6, n2 = pa.count / (sn ? 1 : 2), fall = sn ? 2.2 : 26, ox = precip.userData.ox ?? R.x, oz = precip.userData.oz ?? R.z, mx = R.x - ox, mz = R.z - oz; precip.userData.ox = R.x; precip.userData.oz = R.z;
    const arr = pa.array; for (let i = 0; i < n2; i++) { const b = i * st2; let px = arr[b] - mx + (sn ? 0 : wx.wind * 6 * dt), py = arr[b + 1] - fall * dt, pz = arr[b + 2] - mz; if (sn) { px += Math.sin(R.t * 1.3 + i) * .6 * dt + wx.wind * dt * 1.5; }
      if (py < -2) py += 28; if (px > 35) px -= 70; if (px < -35) px += 70; if (pz > 35) pz -= 70; if (pz < -35) pz += 70; arr[b] = px; arr[b + 1] = py; arr[b + 2] = pz; if (!sn) { arr[b + 3] = px + .2 + wx.wind * .5; arr[b + 4] = py - 1.5; arr[b + 5] = pz; }   /* rain slants the way the wind blows (+x) */ }
    precip.position.set(R.x, y, R.z); pa.needsUpdate = true; }
  /* Batch 25: cattle and horses now call now and then on their own when you're near them, not only when you honk; closer is louder */
  if (R.state === 'go' && W.animals) { R.callT = (R.callT ?? 5 + Math.random() * 5) - dt; if (R.callT <= 0) { R.callT = 8 + Math.random() * 12; let best = null, bd = 60;
      for (const a of W.animals) { if (a.gone || !(a.kind === 'cattle' || a.kind === 'wild horses' || a.kind === 'burros')) continue; const d = Math.hypot(a.g.position.x - R.x, a.g.position.z - R.z); if (d < bd) { bd = d; best = a; } }
      if (best) { const v = .2 + .4 * (1 - bd / 60); if (best.kind === 'cattle') A.moo?.(v); else A.whinny?.(v * .9); } } }
  if (rings) { const rp = rings.geometry.attributes.position, ra = rings.geometry.attributes.age, n = rp.count; rings.userData.acc = (rings.userData.acc || 0) + dt * 220;
    while (rings.userData.acc >= 1) { rings.userData.acc -= 1; const i = rings.userData.i; rings.userData.i = (i + 1) % n; const a = Math.random() * 6.283, d = 2 + Math.random() * 24; const x = R.x + Math.cos(a) * d, z = R.z + Math.sin(a) * d; rp.setXYZ(i, x, (w.topY || w.ground)(x, z) + .08, z);   /* the drawn surface: on the road the rings had sat under the road and never showed */ ra.setX(i, 0); }
    for (let i = 0; i < n; i++) { const a = ra.getX(i); if (a < 9) ra.setX(i, a + dt); } rp.needsUpdate = true; ra.needsUpdate = true; }
  // snow builds up on the road through the run; the creeks keep flowing
  if (w.roadU && wx.precip === 'snow') w.roadU.snowAmt.value = Math.min(.72, .22 + R.t / 150);
  if (w.waterU) w.waterU.wTime.value += dt;
  if (R.H) stepHolidays(R.H, R, w, dt, { dark: !!(wx.night || wx.golden), bump: kind => { R.v *= .78; R.bar -= 2; alertMsg({ reindeer: 'Reindeer crossing!', leprechaun: 'Watch the leprechauns!', bunny: 'Bunnies on the road!', turkey: 'Turkeys crossing!', pumpkin: 'Rolling pumpkins!' }[kind] || 'Look out!'); },
    pickup: (kind, n, of) => { A.pickup(); if (kind === 'shamrock') { R.boost = Math.max(R.boost, 6); toast('Shamrock!', 'Six seconds of luck'); } else if (kind === 'heart') { R.bar = Math.min(100, R.bar + 15); toast('A heart for Barrett', 'He settled right down'); } else toast(`Egg ${n} of ${of}`, n === of ? 'You found them all!' : 'Keep looking along the trail'); } });
  if (R.deco) R.deco.update(R.t, Math.abs(R.v));
  // family Easter eggs
  if (R.bday) { R.bday.update(R.t, dt); const ck = R.bday.cake; if (!ck.taken && Math.hypot(R.x - ck.x, R.z - ck.z) < 2.4) { ck.taken = true; ck.o.visible = false; A.click(); R.boost = Math.max(R.boost, 6); toast(`Happy birthday, ${nameOf(app.driver)}!`, 'Zorionak, congratulations! Cake makes you faster'); } }
  if (R.school) R.school.update(dt);
  { const b = R.ball; b.update(R.t); if (!b.taken && R.state === 'go' && Math.hypot(R.x - b.x, R.z - b.z) < 2.3) { b.taken = true; b.g.visible = false; if (!R.trail.far) addMark('fetch', 'fe_' + R.trail.id); A.bark(); haptic('success'); R.bar = Math.min(100, R.bar + 20); toast('Fetch!', "Barrett's got his tennis ball"); } }
  if (w.farScene && R.state !== 'replay') farSky(w, Math.min(1, Math.max(0, (inf.s - 300) / (R.trail.len - 450))));
  if (w.farScene) { if (go && !R.scoreOn) { R.scoreOn = true; A.score(true); } while (w.farScene.sfx?.length) { const q = w.farScene.sfx.shift(); A[q.kind]?.(q.v); } A.amb?.(w.farScene.amb && !R.paused ? w.farScene.amb : null); { if (!R.warp && (R.state === 'go' || R.state === 'replay') && Math.abs(R.v) > .8) R.pGo = true;   // the dust wall appears only once you start driving (Batch 12)
      const sm = (e0, e1, x) => { const u = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return u * u * (3 - 2 * u); };
      let Wk = 0, WT = 0, tint = 0, wa = 0, wz = FAR.PORTAL_Z - 330; const jumped = R.x > FAR.XB * .5;
      if (!jumped) { if (R.pGo) R.pT = (R.pT || 0) + dt; const zc = FAR.PORTAL_Z + 45, k = Math.min(1, Math.max(0, (2 - R.z) / (2 - zc))), D = 640 * Math.pow(1 - k, 1.6);
        wz = R.z - D; wa = Math.min(1, (R.pT || 0) * .3) * sm(4, 26, D); Wk = R.pGo ? 1 - sm(0, 170, D) : 0; tint = .55 * sm(zc, FAR.PORTAL_Z, R.z); }
      else { const sNow = w.info(R.x, R.z).s; if (R.sJ == null) R.sJ = sNow; const db = sNow - R.sJ; WT = R.cred == null ? sm(18, 230, db) : 1; Wk = WT < 1 ? 1 : 0; tint = .55 + .45 * sm(0, 14, db); }
      w.farScene.wall = { a: wa, x: R.x, z: wz, y: w.ground(R.x, R.z) - 3 }; whiteout(Wk, tint, WT); }
    w.farScene.update(performance.now() / 1000, dt, R, camera, renderer.domElement.height); if (w.farScene.spotted && !R.spotDone && go) { R.spotDone = true; award(FAR.SPOT.id); } if (w.farScene.faithful && !R.faithDone && go) { R.faithDone = true; setTimeout(() => award(FAR.FAITH.id), 2500); } }
  { const T = w.treats; if (T) { T.update(R.t); if (R.state === 'go') for (const q of T) if ((!R.tut || q.tut) && !q.taken && Math.hypot(R.x - q.x, R.z - q.z) < 2.3) { q.taken = true; q.g.visible = false; A.pickup('treat'); haptic('light'); R.bar = Math.min(100, R.bar + 8); toast('Treat!', 'Barrett +8'); } } }   // Barrett's bone treats (Dec 22)
  { const F = R.flags; F.update(R.t); if (R.state === 'go' && !R.tut) for (const f of F.flags) if (!f.taken && Math.hypot(R.x - f.x, R.z - f.z) < 2.4) { f.taken = true; f.g.visible = false; F.got++; A.click(); haptic('light');
      if (F.got >= 3) addMark('flags', 'fl_' + R.trail.id); if (F.got < 3) toast(`Nevada flag ${F.got} of 3`, 'Battle Born'); else if (bbOK(app.driver)) toast('All three Nevada flags', 'Battle Born'); else { app.badges.bb_flags = Date.now(); saveBadges('bb_flags').catch(() => {}); haptic('success'); toast('Battle Born paint unlocked', 'Blue and silver. Pick it under Paint on the home screen'); } } }
  if (R.jack) R.jack.step(R, dt, { seen: () => { earn('jack'); const k = 'sxs-jack-s' + app.driver, n = (+localStorage.getItem(k) || 0) + 1; localStorage.setItem(k, n); haptic('success'); toast('A jackalope!', n > 1 ? `You've seen it ${n} times now` : 'Hardly anybody ever sees one'); } });
  if (R.wish) { R.wish.update(dt); if (!R.wished && R.state === 'go' && wx.night && !wx.cloud && !wx.precip && L - R.s < 45 && Math.abs(R.v) < .4) { R.wishT += dt; if (R.wishT > 4) { R.wished = true; R.wish.start(R.x, w.ground(R.x, R.z), R.z, R.yaw); setTimeout(() => toast('Make a wish', 'The whole family is up there tonight'), 1800); } } else if (Math.abs(R.v) >= .4) R.wishT = 0; }
  if (R.rabbit && R.state === 'go') rabbitStep(R, w, dt, () => makeAnimal(scene, 'jackrabbit', R.x, R.z, w.ground(R.x, R.z), 0, 1, 1e9, Math.random), {
    start: () => { A.bark(); alertMsg('Barrett spotted a jackrabbit!'); },
    goodBoy: () => { A.bark(); R.bar = Math.min(100, R.bar + 10); toast('Good boy, Barrett!', 'You kept pace with his rabbit'); },
    gone: () => alertMsg('The rabbit got away') });
  for (const d of R.devils) { const p = d.pts.geometry.attributes.position; for (let k = 0; k < d.h.length; k++) { d.ang[k] += dt * (3 + 6 * (1 - d.h[k] / 30)); const r = .5 + d.h[k] * .18 + d.rr[k] * 1.2;
      p.setXYZ(k, d.x + Math.cos(d.ang[k]) * r, w.ground(d.x, d.z) + d.h[k], d.z + Math.sin(d.ang[k]) * r); } p.needsUpdate = true; }
}
function dropHex(R) { if (R.tut) return; const ids = [...R.held]; const id = ids[Math.floor(Math.random() * ids.length)]; R.dropped = true; R.held.delete(id); const h = HEXES.find(x => x.id === id);
  app.hexes[id] = { holder: 0, trail: R.trail.id, x: R.x + Math.cos(R.yaw) * 3, z: R.z + Math.sin(R.yaw) * 3, lostBy: app.driver, at: Date.now() }; app.hexLocks[`${id}_s${app.driver}`] = 3;
  S.setHex(id, app.hexes[id]).catch(() => {}); S.setHexLock(`${id}_s${app.driver}`, 3).catch(() => {});
  drawHeld(R.held, { lost: id }); if (id === 'spark') $('cBoost').hidden = true;
  toast(`Lost the ${h.name}!`, `It's lying on ${R.trail.name} now`); }
async function signCache(trail) { if (run?.tut) return; const c = await S.signCache(trail.id, app.driver).catch(() => null); if (c) app.caches[trail.id] = c; else { app.caches[trail.id] = { ...(app.caches[trail.id] || {}), ['s' + app.driver]: Date.now() }; }
  const who = SLOTS.filter(s => app.caches[trail.id]['s' + s.slot]).map(s => nameOf(s.slot)).join(', '); toast(`Geocache: ${CACHES[trail.id]}`, `Logbook: ${who}`); A.click();
  if (Object.values(app.caches).filter(x => x['s' + app.driver]).length >= 5) award('caches'); }
const bbOK = slot => !!((slot === app.driver ? app.badges : app.allBadges['s' + slot]) || {}).bb_flags;   // all three Nevada flags in one run
// Batch 23: the paints a driver can pick. The six basic colors are open to everyone; the rest come with badges.
const BASIC = [['stock', 'Stock'], ['black', 'Black'], ['white', 'White'], ['red', 'Red'], ['blue', 'Blue'], ['green', 'Green'], ['sand', 'Sand']];
const EARNED_PAINT = [['ice', 'Ice blue', 'cool', 3], ['ghost', 'Ghost white', 'ghost', 3], ['sunset', 'Sunset orange', 'dawn', 3], ['geyser', 'Geyser teal', 'geyser', 3], ['mustang', 'Mustang', 'horses', 1], ['rust', 'Desert patina', 'fumes', 3]];
const badgesOf = slot => (slot === app.driver ? app.badges : app.allBadges['s' + slot]) || {};
function paintsFor(slot) { const m = rwBadges(slot), out = BASIC.slice();
  if (brHolder() === slot) out.push(['gold', 'Gold', 'gold']); if (ikOK(slot)) out.push(['ikurrina', 'Ikurriña', 'ik']); if (bbOK(slot)) out.push(['battleborn', 'Battle Born', 'bb']);
  for (const [k, l, b, lv] of EARNED_PAINT) if (lvOf(b, m) >= lv) out.push([k, l]); return out; }
const paintFor = slot => { const c = localStorage.getItem('sxs-paint-' + slot); return paintsFor(slot).some(p => p[0] === c) ? c : 'stock'; };
// the gear badges earn, each switched on or off by its driver
const REWARDS = [{ k: 'wheels', name: 'Black wheels', b: 'clean', lv: 3 }, { k: 'amber', name: 'Amber light bar', b: 'night', lv: 3 }, { k: 'bandana', name: "Barrett's bandana", b: 'goodboy', lv: 3 },
  { k: 'goggles', name: "Barrett's goggles", b: 'fetch', lv: 3 }, { k: 'whip', name: 'Whip flag', b: 'first', lv: 3 }, { k: 'stripe', name: 'Gold pinstripe', b: 'needle', lv: 1 },
  /* Dec 27 (Michael: "Build them first"): every other reward a badge card names, each its own switch */
  { k: 'stk', name: 'Trail stickers', b: '*trail', lv: 1 }, { k: 'rotopax', name: 'Second Rotopax', b: 'tank', lv: 3 }, { k: 'goldpax', name: 'Gold Rotopax', b: 'cans', lv: 3 },
  { k: 'riderg', name: 'Dust goggles', b: 'storm', lv: 3 }, { k: 'doobie', name: 'Doobie Lane sign', b: 'dooby', lv: 3 }, { k: 'snake', name: 'Snakeskin seats', b: 'snake', lv: 3 },
  { k: 'harness', name: "Barrett's harness", b: 'hangon', lv: 3 }, { k: 'jack', name: 'Jackalope ornament', b: 'jack', lv: 3 }, { k: 'flames', name: 'Flame decals', b: 'streak', lv: 3 },
  { k: 'devil', name: 'Dust devil decal', b: 'devil', lv: 1 }, { k: 'pole', name: 'Fishing pole', b: 'fish', lv: 1 }, { k: 'trout', name: 'Trophy trout', b: 'fish', lv: 3 },
  { k: 'chairs', name: 'Camp chairs', b: 'fire', lv: 1 }, { k: 'campcard', name: 'Campfire finish cards', b: 'fire', lv: 1 }, { k: 'workband', name: 'Working-dog bandana', b: 'sheepdog', lv: 1 },
  { k: 'loaf', name: 'Bread loaf', b: 'bread', lv: 1 }, { k: 'heel', name: 'Barrett gets the heel', b: 'bread', lv: 3 }, { k: 'pin2', name: 'Orange pinstripes', b: 'picon', lv: 1 },
  { k: 'wagon', name: 'Sheep wagon decal', b: 'wagon', lv: 3 }, { k: 'pie', name: 'Country Hearth pie', b: 'hearth', lv: 3 }, { k: 'trophy', name: 'Family trophy', b: 'champ', lv: 1 },
  { k: 'mustang', name: 'Painted mustang', b: 'horses', lv: 3 }, { k: 'initials', name: 'Carved initials', b: 'aspen', lv: 1 }];
// the family board extras on a driver's row: the Country Hearth pie, the family trophy and the trophy trout (each a switch under Extras)
const ROWICON = { pie: ['Country Hearth pie', '<path d="M3 15h18l-1.5 3.5h-15Z" fill="#b97a3a"/><path d="M3.5 14.5C5 9 9 6.5 12 6.5S19 9 20.5 14.5Z" fill="#e0a95a"/><path d="M7 12l2-2M11 11l1.5-2M15 12l2-2" stroke="#8a5424" stroke-width="1.2" fill="none" stroke-linecap="round"/>'],
  trophy: ['Family trophy', '<path d="M7 4h10v5a5 5 0 0 1-10 0Z" fill="#e3b54a"/><path d="M7 6H4.5a2.5 2.5 0 0 0 3 4M17 6h2.5a2.5 2.5 0 0 1-3 4" fill="none" stroke="#e3b54a" stroke-width="1.6"/><path d="M11 14h2v3h-2ZM8 17.5h8V20H8Z" fill="#c9952e"/>'],
  trout: ['Trophy trout', '<path d="M3 12c3-4 9-5 13-2l4-3v10l-4-3c-4 3-10 2-13-2Z" fill="#8fa86a"/><path d="M6 12c3-1.5 7-1.5 10 0" stroke="#d86a6a" stroke-width="1.4" fill="none"/><circle cx="6.5" cy="11" r=".9" fill="#1c1c1c"/>'] };
const rowIcons = slot => { const o = rwLive(slot); return Object.entries(ROWICON).filter(([k]) => o[k]).map(([k, [l, d]]) => `<svg class="rowico" viewBox="0 0 24 24" role="img" aria-label="${l}">${d}</svg>`).join(''); };
const STICKERS = ['empire', 'granite', 'red', 'squaw', 'stockade', 'fox', 'hole', 'boulder', 'vya', 'cedarville', 'alturas'];
const rwBadges = slot => S.sandbox && app.realAll ? app.realAll['s' + slot] || {} : badgesOf(slot);   /* Test drive never unlocks a reward: Extras read the real badges */
const rewardsFor = slot => { const m = rwBadges(slot); return REWARDS.filter(r => r.b === '*trail' ? STICKERS.some(t => lvOf(t, m) >= 1) : lvOf(r.b, m) >= r.lv); };
const rwOn = slot => { try { return JSON.parse(localStorage.getItem('sxs-rw-' + slot) || 'null') || { wheels: 1, amber: 0, bandana: 1, goggles: 1, whip: 1, stripe: 1 }; } catch { return {}; } };
const rwLive = slot => { const o = rwOn(slot), out = {}; for (const r of rewardsFor(slot)) out[r.k] = r.k in o ? !!o[r.k] : r.k !== 'amber'; { const m = rwBadges(slot); out.stickers = Object.fromEntries(STICKERS.map(t => [t, lvOf(t, m)])); } out.cupflag = cupFlagSlot() === slot; out.chicken = !!app.chicken?.['s' + slot]; if (TEST && window.__rwForce) Object.assign(out, window.__rwForce); return out; };   /* __rwForce: test pictures only */   /* a reward newer than the saved switches starts on */
const HORNS = [['stock', 'Stock'], ['moo', 'Cow moo', 'cattle', 3], ['bell', "Ewe's bell", 'sheep', 3], ['whistle', 'Sheepdog whistle', 'sheepdog', 1]];
const hornsFor = slot => { const m = rwBadges(slot); return HORNS.filter(h => !h[2] || lvOf(h[2], m) >= h[3]); };
const hornFor = slot => { const c = localStorage.getItem('sxs-horn-' + slot); return hornsFor(slot).some(h => h[0] === c) ? c : 'stock'; };
// a toast the first time a badge level brings a reward
function rewardNote(id, now, before) { const got = [...EARNED_PAINT.filter(p => p[2] === id && now >= p[3] && before < p[3]).map(p => p[1] + ' paint'),
    ...REWARDS.filter(r => r.b === id && now >= r.lv && before < r.lv).map(r => r.name), ...HORNS.filter(h => h[2] === id && now >= h[3] && before < h[3]).map(h => h[1] + ' horn'), ...(STICKERS.includes(id) && now >= 1 && before < 1 ? ['Trail sticker'] : []), ...(STICKERS.includes(id) && now >= 3 && before < 3 ? ['Gold trail sticker'] : [])];
  if (got.length) setTimeout(() => toast(`${got.join(', ')} unlocked`, 'Switch it on under Extras on the home screen'), 3400); }
const ikOK = slot => Object.keys((slot === app.driver ? app.badges : app.allBadges['s' + slot]) || {}).filter(k => k.startsWith('sb_')).length >= BASE_TRAILS.length;
// earned extras are optional: each driver turns them on in the Extras row on the home screen
// ground grip (Batch 19): only in Test drive mode for now, behind its own switch, until Michael has driven it and said yes
// Ground grip by ground is on for every run: Michael drove it on 20261225-2351 and liked how it felt (Dec 25, 4:27 PM); the Test drive choice is gone
const gripOn = () => true;
const powOn = slot => localStorage.getItem('sxs-hexpow-' + slot) === '1';
const hasPow = (R, id) => !!(R && R.powers && R.held && R.held.has(id));
// a painted (pinto) horse: big white patches laid over the horse's own coat, so it reads as a paint from the road (Dec 27: the old tint was lost on the textured model)
const pintoMaps = new Map();
function pinto(a) { a.g.traverse(o => { if (!o.isMesh || !o.material) return; const m = o.material.clone(); const src = m.map?.image;
    if (src && src.width) { let t = pintoMaps.get(src); if (!t) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const x = c.getContext('2d'); x.drawImage(src, 0, 0); const W = c.width, H = c.height;
        let r = 7; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280; x.fillStyle = '#f3eee4';
        for (let k = 0; k < 9; k++) { const cx = rnd() * W, cy = rnd() * H, rr = (.07 + rnd() * .1) * W; x.beginPath(); for (let j = 0; j <= 14; j++) { const an = j / 14 * Math.PI * 2, q = rr * (.7 + rnd() * .5); x[j ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * q, cy + Math.sin(an) * q * .8); } x.closePath(); x.fill(); }
        t = m.map.clone(); t.image = c; t.needsUpdate = true; pintoMaps.set(src, t); } m.map = t; }
    else m.color.set('#efe6d6'); o.material = m; }); }
function paceHorse(R, w, dt, go, key = 'blackHorse') { const B = R[key]; if (!B || !go) return;
  if (!B.a) { if (R.s < B.at || R.v < 8 || R.inCreek) return; const rx = Math.cos(R.yaw), rz = Math.sin(R.yaw); const x = R.x + rx * 7, z = R.z + rz * 7;
    B.a = makeAnimal(scene, 'wild horses', x, z, w.ground(x, z), 0, 1, 1e9, Math.random); B.paint(B.a); B.side = 1; if (B.msg) toast(...B.msg); return; }
  const a = B.a, g = a.g; B.t += dt; const rx = Math.cos(R.yaw), rz = Math.sin(R.yaw), fx = Math.sin(R.yaw), fz = -Math.cos(R.yaw);
  const off = B.t < 14 ? 5.2 + Math.sin(B.t * .7) * .6 : 5.2 + (B.t - 14) * 6, lead = 4 + Math.sin(B.t * .4) * 2.5 + (B.t < 14 ? 0 : (B.t - 14) * 3);
  const tx = R.x + rx * off + fx * lead, tz = R.z + rz * off + fz * lead; const px = g.position.x, pz = g.position.z;
  g.position.x += (tx - px) * Math.min(1, dt * 14); g.position.z += (tz - pz) * Math.min(1, dt * 14); g.position.y = w.surf(g.position.x, g.position.z);
  const mv = Math.hypot(g.position.x - px, g.position.z - pz); if (mv > .01) g.rotation.y = -Math.atan2(g.position.x - px, -(g.position.z - pz));
  const sp = mv / Math.max(dt, .001); const sw = Math.sin(R.t * Math.max(4, sp * .9)) * .8; a.legs.forEach((l, i) => l.rotation.x = (i % 2 ? sw : -sw));
  if (B.t > (B.life || 20)) { g.visible = false; R[key] = null; } }
const isOn = v => v > .55 ? 1 : v < -.55 ? -1 : 0;
// Thread the Needle (Batch 25): drive between the two animals standing in the road with the gas held the whole way in (coasting never
// counts), at 25 mph or more, touching neither, Barrett still aboard. A split second of slow motion when you make it.
function needleStep(R, w) { const thr = input.g;
  for (const p of w.pairs) { if (p.done) continue; const ahead = p.s - R.s;
    if (ahead < 45 && ahead > 0) { p.in = true; if (!thr) p.fail = true; }
    if (p.in && ahead <= 0) { p.done = true; const A0 = p.a.g.position, B0 = p.b.g.position, ux = B0.x - A0.x, uz = B0.z - A0.z, L2 = ux * ux + uz * uz;
      const t = L2 ? ((R.x - A0.x) * ux + (R.z - A0.z) * uz) / L2 : -1, between = t > .12 && t < .88;
      if (between && !p.fail && R.v >= 11.2 && p.a.state === 'pair' && p.b.state === 'pair' && R.state === 'go') { R.slow = .55; addCount('needle'); }
      for (const a of [p.a, p.b]) if (a.state === 'pair') { a.state = 'flee'; a.t = 0; a.fleeDir = Math.atan2(a.g.position.x - R.x, -(a.g.position.z - R.z)); } }
    else if (p.in && ahead < -30) p.done = true; } }
function basqueStep(R, w, dt, go) {
  if (!go || R.tut) return;
  // stone boys: count each one you drive within sight of
  for (const b of w.stoneBoys || []) if (!b.found && Math.hypot(R.x - b.x, R.z - b.z) < 80) { b.found = true; { const b4 = lvOf('stoneboys'); keepVal('n_sbspot', (+app.badges.n_sbspot || 0) + 1); levelUp('stoneboys', b4); } const n = w.stoneBoys.filter(x => x.found).length;
    toast(n === w.stoneBoys.length ? 'All the stone boys!' : `Stone boy ${n} of ${w.stoneBoys.length}`, 'Harri mutilak, stone boys, on the skyline');
    if (n === w.stoneBoys.length) markTrail('sb_', R.trail.id, 'stoneboys', 3); }
  // aspen carvings
  const cv = w.aspens?.carvings; if (cv) for (const c of cv) if (!c.seen && Math.hypot(R.x - c.x, R.z - c.z) < 11) { c.seen = true; const n = cv.filter(x => x.seen).length; toast(`Aspen carving ${n} of ${cv.length}`, 'A sheepherder was here'); addCount('aspen'); if (n === cv.length) earn('aspen', 3); }
  // weaving: picon punch at speed, sheepdog behind the band
  const sgn = isOn(R.steer); if (sgn && sgn !== R.lastSgn) { if (R.lastSgn) { (R.weave = R.weave || []).push(R.t); if (R.v > 10 && R.t - R.bk.lastFlip < 2.5) R.bk.weaves++; R.bk.lastFlip = R.t; } R.lastSgn = sgn; }
  R.weave = (R.weave || []).filter(t => R.t - t < 14);
  
  const band = w.sheep; if (band) { band.update(dt, R, w.ground);
    R.sheepCool = Math.max(0, (R.sheepCool || 0) - dt);
    if (band.bumped) { band.bumped = 0; R.bk.sheepHit = true; if (R.sheepCool <= 0) { R.sheepCool = .8; R.v *= .7; alertMsg('Easy, sheep crossing!'); } }
    if (band.state === 'cross') { R.bk.sawBand = true; const [cx, cz] = band.center(); const d = Math.hypot(R.x - cx, R.z - cz);
      if (d < 30 && d > 5 && Math.abs(R.v) < 10) { R.herd = (R.herd || []).filter(t => R.t - t < 10); if (sgn && sgn !== R.herdSgn) { if (R.herdSgn) R.herd.push(R.t); R.herdSgn = sgn; }
        if (R.herd.length >= 6 && !R.dogged) { R.dogged = true; band.hurry = 8; earn('sheepdog', R.bk.sheepHit ? 1 : 3); } } } }
  if (w.shepherd) w.shepherd.update(dt);
  if (w.pairs?.length && go && !R.tut) needleStep(R, w);
  if (w.sheepCamp) w.sheepCamp.update(R.t, !!(WEATHER[R.wx].night || WEATHER[R.wx].golden));
}
async function markTrail(prefix, trailId, badge, goal) { if (run?.tut) return; const key = prefix + trailId, b4 = BX[badge] ? lvOf(badge) : 0; if (!app.badges[key]) { app.badges[key] = Date.now(); await saveBadges(); }
  const n = Object.keys(app.badges).filter(k => k.startsWith(prefix)).length; if (BX[badge]) levelUp(badge, b4); else if (n >= goal) award(badge);
  if (prefix === 'sb_' && n === BASE_TRAILS.length) { setTimeout(() => toast('Ikurriña paint unlocked', 'Every stone boy found. Pick it under Paint on the home screen.'), 3600); } }
async function foundShortcut(trail, short) { if (run?.tut) return; if (short.name === 'Doobie Lane' && run) { run.bk.dooby = true; toast('Doobie Lane', 'Beat your best time on this run to earn it'); }
  const key = 'sc_' + trail.id; if (!app.badges[key]) { app.badges[key] = Date.now(); await saveBadges(); }
  const n = Object.keys(app.badges).filter(k => k.startsWith('sc_')).length; if (n >= 3) award('scout'); }
let splashPts = null, splashAge = null, splashI = 0;
function splash(R) { if (!splashPts) return; const pa = splashPts.geometry.attributes.position, sv = splashPts.userData.v || (splashPts.userData.v = new Float32Array(splashAge.length * 3)); const n = Math.min(9, 2 + Math.floor(Math.abs(R.v) / 3)); const y = W.ground(R.x, R.z) + .66;
  const fx = Math.sin(R.yaw), fz = -Math.cos(R.yaw), rx = Math.cos(R.yaw), rz = Math.sin(R.yaw);   // water thrown up and out from the wheels, the way a real crossing sprays
  for (let k = 0; k < n; k++) { const sd = Math.random() < .5 ? -1 : 1, fr = Math.random() < .5 ? 1.4 : -1.4; pa.setXYZ(splashI, R.x + rx * .85 * sd + fx * fr + (Math.random() - .5) * .3, y + Math.random() * .15, R.z + rz * .85 * sd + fz * fr + (Math.random() - .5) * .3);
    const out = 1.5 + Math.random() * 2.5 + Math.abs(R.v) * .12; sv[splashI * 3] = rx * sd * out + fx * R.v * .25; sv[splashI * 3 + 1] = 3 + Math.random() * 2.6 + Math.abs(R.v) * .1; sv[splashI * 3 + 2] = rz * sd * out + fz * R.v * .25;
    splashAge[splashI] = 0; splashI = (splashI + 1) % splashAge.length; } }
// the dash speed gauge: an orange sweep from 0 to 60 mph around the ring
function mphArc(mph) { const f = Math.min(1, mph / 60); if (f < .01) return ''; const a0 = -120 * Math.PI / 180, a1 = a0 + f * 240 * Math.PI / 180, r = 43.5;
  const p = a => `${(50 + Math.sin(a) * r).toFixed(2)} ${(50 - Math.cos(a) * r).toFixed(2)}`; return `M${p(a0)} A${r} ${r} 0 ${f * 240 > 180 ? 1 : 0} 1 ${p(a1)}`; }
/* smoothness (Dec 26, round 2): the four bars were rewritten every frame, and the fuel bar drains a little every frame, so the dash
   was laid out and repainted every frame. A bar is now rewritten only when it moves a quarter of a percent, which is under a pixel. */
const mShown = {};
/* Dec 27: the hex meters. The ring's drawn length is the value; it turns orange under half; a refill makes the hex pop once */
function setM(id, v) { const w = Math.round(Math.max(0, Math.min(100, v)) * 4) / 4; const was = mShown[id]; if (was === w && !FX.old) return; mShown[id] = w; const e = $(id); if (!e) return;
  const r = e._hv || (e._hv = e.querySelector('.hv')); r.style.strokeDasharray = w + ' 200'; const half = w < 50; if (e._half !== half) { e._half = half; e.classList.toggle('half', half); }
  if (was != null && w > was + 4) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); clearTimeout(e._pt); e._pt = setTimeout(() => e.classList.remove('pop'), 400); } }

function hit(power, what) { haptic('hit', power / 25); if (run?.cupTw === 'clean' && run.state === 'go' && power > 3) run.cupHits = (run.cupHits || 0) + 1; if (TEST) (run.hits = run.hits || []).push([what, +power.toFixed(1), +run.t.toFixed(1), run._av || 0, W.obstacles.map(o => [+(o.x - run.x).toFixed(1), +(o.z - run.z).toFixed(1), o.r]).filter(a => Math.hypot(a[0], a[1]) < 6), +run.yaw.toFixed(2)]);
  const R = run; R.hitCool = .6; R.dmg = Math.min(100, R.dmg + 2 + power * .6);   /* Dec 27 (Michael: wrench out): no meter and no slowdown any more; kept only to count a clean run for the Clean badges */
  const barLoss = 4 + power * 1.0; if (barLoss > 12 && hasPow(R, 'feather') && !R.featherUsed) { R.featherUsed = true; toast('Sage Hen Feather', 'Barrett shrugged it off'); } else { R.bar -= barLoss * (hasPow(R, 'horseshoe') ? .75 : 1);   /* the Lucky Horseshoe now spares Barrett a quarter of each hit */ if (power >= 20) R.thrown = true; }   // one big hit (about 45 mph into a rock or a cow) throws Barrett out
  if (power > 15 && R.held.size && !R.dropped) dropHex(R); R.shake = Math.min(1, .2 + power * .03); A.thump(power / 8);
  if (power > 8) alertMsg(what === 'rock' ? 'Rock!' : what === 'building' ? 'Crash!' : 'Look out!');
}
// is there something solid here an animal can't walk through: rocks, tree trunks, buildings and corrals, and out on the far run its fences and pines
function solidAt(x, z, r = .6) { const w = W; if (!w) return false;
  for (const o of w.obstacles || []) { const dx = x - o.x, dz = z - o.z, rr = (o.r || .5) + r; if (dx * dx + dz * dz < rr * rr) return true; }
  for (const t of w.trunks || []) if (Math.hypot(x - t.x, z - t.z) < t.r + r) return true;
  for (const b of w.solids || []) { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > ((b.r || 4) + r + 1) ** 2) continue; const u = dx * b.ax + dz * b.az, v = dx * b.bx + dz * b.bz; if (Math.abs(u) < b.hu + r && Math.abs(v) < b.hv + r) return true; }
  return !!w.farScene?.blockedAt?.(x, z, r); }
// at the start of a run, anyone standing inside something solid steps out of it to the nearest clear spot
function unstickAnimals(w) { const free = (g, r) => { if (!solidAt(g.position.x, g.position.z, r)) return; for (let k = 1; k <= 24; k++) { const a = k * 2.4, d = .8 + k * .35, x = g.position.x + Math.cos(a) * d, z = g.position.z + Math.sin(a) * d; if (!solidAt(x, z, r)) { g.position.x = x; g.position.z = z; g.position.y = w.ground(x, z); return; } } };
  for (const a of w.animals || []) if (a.g) free(a.g, Math.min(1.2, (a.r || .6) * .8)); const BR = { bison: 1.6, elk: 1.4, bear: 1.3, wolf: .7, pronghorn: .8 }; for (const a of w.farScene?.beasts || []) if (a.g) { free(a.g, (BR[a.kind] || 1) * (a.calf ? .6 : 1)); a.x = a.g.position.x; a.z = a.g.position.z; }
  w.solidAt = solidAt; if (w.farScene) w.farScene.solidAt = solidAt; }
function animal(a, dt, R) {
  if (a.gone) return; const g = a.g;
  if (!a.seenB && R.state === 'go' && !R.tut && Math.hypot(R.x - g.position.x, R.z - g.position.z) < 45) { a.seenB = 1; seeCritter(a.kind); }   // Critter Spotter (Batch 23)
  if (a.joeCalf && !a.joeSeen && R.state === 'go' && !R.tut && Math.abs(R.v) < 9 && Math.hypot(R.x - g.position.x, R.z - g.position.z) < 16) { a.joeSeen = 1; earn('joe'); }   /* Grandad Joe's Brand: slow down by the calf */
  if (a.role === 'mustang' && (a.state === 'graze' || a.state === 'gallop')) {
    if (a.state === 'graze') { a.t += dt; a.legs.forEach(l => l.rotation.x = 0); g.children[3] && (g.children[3].position.y += Math.sin(a.t * 2 + a.x) * .0015); return; }
    a.t += dt; { const H = R.bk?.herd; if (H && a === H.herd[0] && R.state === 'go') { R.bk.herdT += dt; const pm = H.herd.some(h => h.painted); if (R.bk.herdT > 10 && !R.bk.h10) { R.bk.h10 = 1; earn('horses', pm ? 3 : 1); } if (R.bk.herdT > 30 && !R.bk.h30) { R.bk.h30 = 1; earn('horses', pm ? 3 : 2); } } }
    const sp = Math.max(9, Math.abs(R.v) + 2); const dir = R.yaw + (a.x % 1) * .2; g.position.x += Math.sin(dir) * sp * dt; g.position.z += -Math.cos(dir) * sp * dt;
    g.position.y = W.surf(g.position.x, g.position.z); g.rotation.y = -dir; const sw = Math.sin(performance.now() / 1000 * sp * 1.8 + a.x) * .8; a.legs.forEach((l, i) => l.rotation.x = (i % 2 ? sw : -sw));
    if (a.t > 32 || Math.abs(R.v) > 21 || (a.t > 10 && !run?.bk?.herd)) { a.state = 'flee'; a.t = 0; a.fleeDir = dir + (a.z % 1 > .5 ? .9 : -.9); } return; }
  if (a.kind === 'rattlesnake') {
    // as you come close it rattles and rises up out of its coil, so you see it in time (Batch 14)
    if (a.state === 'wait') { const d = Math.hypot(R.x - a.x, R.z - a.z); if (d < 26 && !a.rattled) { a.rattled = true; A.rattle?.(Math.max(.35, 1 - d / 30)); } if (d > 40) a.rattled = false;
      const up = 1 - Math.min(1, Math.max(0, (d - 4) / 22)); a.rise = (a.rise || 0) + (up - (a.rise || 0)) * Math.min(1, dt * 4); g.scale.set(1, 1 + a.rise * .9, 1); g.rotation.x = 0; if (a.rise > .05) { a.rt = (a.rt || 0) + dt; g.rotation.z = Math.sin(a.rt * 2.2) * .04 * a.rise; } }
    if (a.state === 'wait' && Math.hypot(R.x - a.x, R.z - a.z) < 1.6) { a.state = 'flee'; const side = Math.random() < .5 ? -1 : 1; R.slip += side * (1.2 + R.v * .06); if (R.v > 14) R.v *= .8; R.dmg = Math.min(100, R.dmg + 2); R.bar -= 4 + R.v * .4; alertMsg('Rattlesnake!'); A.thump(.6); }
    if (a.state === 'wait') { const d2 = Math.hypot(R.x - a.x, R.z - a.z); if (d2 < 6) a.near = true; else if (a.near && d2 > 9 && !a.passed) { a.passed = true; if (R.state === 'go' && !R.tut) addCount('snake'); } }   // Snake Dodger (Batch 23)
    if (a.state === 'flee') { a.t += dt; g.position.x += dt * 2; g.scale.setScalar(Math.max(.01, 1 - a.t)); if (a.t > 1) { a.gone = true; g.visible = false; } }
    return; }
  const ahead = a.sAt - R.s;
  if (a.state === 'wait' && ahead < 70 && ahead > -15) { a.wait -= dt; if (a.wait <= 0) a.state = 'cross'; }
  let sp = 0, dir = a.cross;
  if (a.state === 'cross') { sp = a.speed; a.t += dt; if (a.t * sp > 38) { a.gone = true; g.visible = false; } }
  if (a.state === 'flee') { sp = a.speed * 1.8; dir = a.fleeDir; a.t += dt; if (a.t > 4) { a.gone = true; g.visible = false; } }
  if (sp) { { const r0 = Math.min(1.2, (a.r || .6) * .8); let nx = g.position.x + Math.sin(dir) * sp * dt, nz = g.position.z - Math.cos(dir) * sp * dt;   // never through a rock, a fence, a tree or a building (Batch 12)
      if (solidAt(nx, nz, r0)) { for (const tw of [.6, -.6, 1.2, -1.2, 1.9, -1.9]) { const d2 = dir + tw, qx = g.position.x + Math.sin(d2) * sp * dt, qz = g.position.z - Math.cos(d2) * sp * dt; if (!solidAt(qx, qz, r0)) { dir = d2; if (a.state === 'flee') a.fleeDir = d2; else a.cross = d2; nx = qx; nz = qz; break; } } }
      if (!solidAt(nx, nz, r0)) { g.position.x = nx; g.position.z = nz; } }
    g.position.y = W.surf(g.position.x, g.position.z); g.rotation.y = -dir;
    const sw = Math.sin(performance.now() / 1000 * sp * 2.2) * .7; a.legs.forEach((l, i) => l.rotation.x = (i % 2 ? sw : -sw)); }
  if (a.state !== 'flee' && Math.hypot(R.x - g.position.x, R.z - g.position.z) < a.r + 1.1 && Math.abs(R.v) > 1) {
    a.touched = true; a.state = 'flee'; a.t = 0; a.fleeDir = Math.atan2(g.position.x - R.x, -(g.position.z - R.z));       // they always run off unharmed
    if (R.hitCool <= 0) { if (hasPow(R, 'turquoise') && !R.turqUsed) { R.turqUsed = true; R.hitCool = .6; toast('Turquoise Stone', `You slipped past the ${a.kind}`); } else { hit(Math.abs(R.v) * (a.r > .8 ? 1 : .4), 'animal'); R.v *= .55; alertMsg(a.kind === 'cattle' ? 'Watch the cattle!' : 'Look out!'); } } }
}

// ---------- the ghost's name tag: over the ghost when you can see it, pinned to the screen edge pointing at it when you can't ----------
const tagV = new THREE.Vector3();
/* Dec 27: the hex stack never covers the General. A few times a second, if the General's outline on screen comes near the stack, the stack shrinks */
const _hp = new THREE.Vector3(), HEXBOX = new THREE.Box3(new THREE.Vector3(-.95, .25, -1.95), new THREE.Vector3(.95, 1.85, 1.95)); 
/* the General's outline on screen this frame, from the same fitted box the meters use */
function genBox() { G.car.updateMatrixWorld(); camera.updateMatrixWorld(); let a = 1e9, b = 1e9, c = -1e9, d = -1e9, n = 0;
  for (let i = 0; i < 8; i++) { _hp.set(i & 1 ? HEXBOX.max.x : HEXBOX.min.x, i & 2 ? HEXBOX.max.y : HEXBOX.min.y, i & 4 ? HEXBOX.max.z : HEXBOX.min.z).applyMatrix4(G.car.matrixWorld).project(camera); if (_hp.z < 1) { const px = (_hp.x + 1) / 2 * innerWidth, py = (1 - _hp.y) / 2 * innerHeight; a = Math.min(a, px); b = Math.min(b, py); c = Math.max(c, px); d = Math.max(d, py); n++; } }
  return n ? [a, b, c, d] : null; }
function hexClear() { const hx = $('hexes'); if (!hx || !G.car || !hx.offsetParent) return; G.car.updateMatrixWorld(); camera.updateMatrixWorld();   /* this frame's camera, not last frame's */ const lb = HEXBOX; let minX = 1e9, minY = 1e9, maxY = -1e9;   /* the General's body only, not its light beams or roof bar */
  for (let i = 0; i < 8; i++) { _hp.set(i & 1 ? lb.max.x : lb.min.x, i & 2 ? lb.max.y : lb.min.y, i & 4 ? lb.max.z : lb.min.z).applyMatrix4(G.car.matrixWorld).project(camera); if (_hp.z < 1) { minX = Math.min(minX, (_hp.x + 1) / 2 * innerWidth); const y = (1 - _hp.y) / 2 * innerHeight; minY = Math.min(minY, y); maxY = Math.max(maxY, y); } }
  const L = hx.offsetLeft, w = hx.offsetWidth, full = L + w * .871, small = L + w * .82 * .871;   /* right edge of the hex shape itself (not its square box), from layout sizes so a shrink in progress doesn't confuse the check */
  const tight = hx.classList.contains('tight'), wantT = tight ? full > minX - 28 : full > minX - 20; if (wantT !== tight) hx.classList.toggle('tight', wantT);
  const faded = hx.classList.contains('fade'), wantF = wantT && (faded ? small > minX - 24 : small > minX - 18); if (wantF !== faded) hx.classList.toggle('fade', wantF);   /* close: it fades back */
  const bot = hx.offsetTop + hx.offsetHeight, top = bot - hx.offsetHeight * (wantT ? .82 : 1), over = small > minX - 6 && maxY > top - 6 && minY < bot + 6;
  if (over !== hx.classList.contains('gone')) hx.classList.toggle('gone', over); }   /* in a wild swing where he would pass behind it, it steps out of the way entirely, so it never sits on top of him */
/* Dec 27: the held Loose Hexes sit in six small sockets on the dash above the brake, always in the same order. Held ones glow orange; a lost one pops off toward the road as the turquoise token it was, and a new one snaps into its slot */
const DH_ORDER = ['spark', 'horseshoe', 'turquoise', 'feather', 'dollar', 'lantern'], DH_R = 9;
const dhPoly = r => Array.from({ length: 6 }, (_, i) => `${(r * Math.sin(i * Math.PI / 3)).toFixed(2)},${(-r * Math.cos(i * Math.PI / 3)).toFixed(2)}`).join(' ');
const dhIcon = id => BR.hexPic(id).replace('<svg viewBox="0 0 24 24" aria-hidden="true">', '<svg class="ic" x="-5.4" y="-5.4" width="10.8" height="10.8" viewBox="0 0 24 24">');
function drawHeld(held, ev) { const box = $('dashHex'); if (!box) return;
  if (!box.children.length) { const px = DH_R * 2 * .866 + 1.7, py = DH_R * 1.5 + 1.4;
    box.innerHTML = DH_ORDER.map((id, i) => { const row = i < 3 ? 0 : 1, c = i % 3, x = (c - 1) * px + (row ? px / 4 : -px / 4), y = row * py;
      return `<i class="dhx" data-k="${id}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"><svg viewBox="-13 -13 26 26"><polygon class="sk" points="${dhPoly(DH_R)}"/><polygon class="skin" points="${dhPoly(DH_R - .5)}"/><path class="sklip" d="M${-DH_R * .866},${DH_R * .5} L0,${DH_R} L${DH_R * .866},${DH_R * .5}"/><g class="on"><polygon class="g1" points="${dhPoly(DH_R + 3)}"/><polygon class="g2" points="${dhPoly(DH_R + 1.6)}"/><polygon class="face" points="${dhPoly(DH_R - .5)}"/>${dhIcon(id)}</g></svg></i>`; }).join(''); }
  for (const el of box.children) { if (!el.dataset.k) continue; const on = held.has(el.dataset.k); if (el.classList.contains('held') !== on) el.classList.toggle('held', on); }
  if (ev?.got) { const el = box.querySelector(`[data-k="${ev.got}"]`); if (el) { el.classList.remove('snap'); void el.offsetWidth; el.classList.add('snap'); setTimeout(() => el.classList.remove('snap'), 450); } }
  if (ev?.lost) { const el = box.querySelector(`[data-k="${ev.lost}"]`); if (el) { const f = document.createElement('i'), b = el.getBoundingClientRect(); f.className = 'dhfly'; f.style.left = (b.left + b.width / 2) + 'px'; f.style.top = (b.top + b.height / 2) + 'px';   /* it flies above the dash, so it lives outside the dash's clipped box */
    f.innerHTML = `<svg viewBox="-13 -13 26 26"><polygon class="tg" points="${dhPoly(DH_R + 2.5)}"/><polygon class="tf" points="${dhPoly(DH_R - .5)}"/>${dhIcon(ev.lost)}</svg>`; document.body.appendChild(f); setTimeout(() => f.remove(), 900); } } }
/* the sockets' upper row tops line up with the tops of the light bar and horn buttons, centered over the brake */
function placeDashHex() { const box = $('dashHex'), d = $('dash'), b = $('cB'), r = $('cBar'); if (!box || !d || !b || !r || !d.offsetWidth) return; const dr = d.getBoundingClientRect(), br = b.getBoundingClientRect(), rr = r.getBoundingClientRect();
  const sw = document.querySelector('#hud .dash .switches'), tr = document.querySelector('#steerZone .track');
  const hx = $('hexes');
  if (innerWidth > innerHeight && innerHeight <= 500 && sw && tr && hx) { const sr = sw.getBoundingClientRect(), tk = tr.getBoundingClientRect(), py = DH_R * 1.5 + 1.4;   /* sideways the brake sits in the same row as the switches, and the Boost switch widens that row, so the sockets go in the open dash left of the steering track, under the meters, level with the switches */
    const kh = ($('steerKnob')?.offsetWidth || 48) / 2; box.style.left = ((hx.offsetLeft + tk.left - kh) / 2 - dr.left) + 'px';   /* clear of the wheel knob even at full left lock */ box.style.top = (sr.top + sr.height / 2 - py / 2 - dr.top) + 'px'; return; }
  box.style.left = (br.left + br.width / 2 - dr.left) + 'px'; box.style.top = (rr.top - dr.top + DH_R) + 'px'; }
addEventListener('resize', () => requestAnimationFrame(placeDashHex));
function ghostTag(R) { const el = $('gTag'); if (!R.ghostRun || R.state !== 'go' || R.gap == null || R.t < 2 || (R.ghostRun.t && R.t > R.ghostRun.t + .5)) { el.hidden = true; return; }   // gone once the ghost has finished its run
  camera.updateMatrixWorld(); tagV.copy(ghost.position); tagV.y += 2.4; tagV.project(camera); const W2 = innerWidth, H2 = innerHeight; let x = (tagV.x + 1) / 2 * W2, y = (1 - tagV.y) / 2 * H2;
  const behindCam = tagV.z > 1; if (behindCam) { x = W2 - x; y = H2 * 2; }
  const mx = 70, top = bandBot + 24, bot = H2 - (dashPx || 210) - 20; const off = behindCam || x < mx || x > W2 - mx || y < top || y > bot;
  const cx = W2 / 2, cy = (top + bot) / 2; if (off) { const dx = x - cx, dy = y - cy; const sx = dx ? ((dx > 0 ? W2 - mx : mx) - cx) / dx : 1e9, sy = dy ? ((dy > 0 ? bot : top) - cy) / dy : 1e9; const k2 = Math.min(Math.abs(sx), Math.abs(sy)); x = cx + dx * k2; y = cy + dy * k2; }
  // never on top of the run's own messages (Michael's Dec 25 screenshot: the tag sat across "Ease off, Barrett's slipping"): step below whatever it would cover
  { const tw = (el.offsetWidth || 150) / 2 + 6, th = (el.offsetHeight || 34) / 2 + 6;
    for (let pass = 0; pass < 2; pass++) for (const id of ['alert', 'split', 'toast', 'earnMini', 'flatMini', 'backArrow']) { const e = $(id); if (!e || e.hidden || (id === 'alert' && !e.textContent) || (id === 'backArrow' && !e.classList.contains('show'))) continue;
      for (const r of [id === 'alert' ? (e.firstChild && e.firstChild.nodeType === 3 ? (() => { const rg = document.createRange(); rg.selectNodeContents(e); return rg.getBoundingClientRect(); })() : e.getBoundingClientRect()) : e.getBoundingClientRect()]) {
        if (r.width && x + tw > r.left && x - tw < r.right && y + th > r.top && y - th < r.bottom) y = Math.min(bot + th, r.bottom + th); } } }
  const ang = off ? Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90 : 180;   /* the arrow keeps pointing toward the ghost even if it has to step around the General */
  if (off && G.car) { const gb = genBox(), aw = 12, ah = 20;   /* an arrow for a ghost out of view never sits on the General (sideways its edge spot can land on his roof): above him if there is room under the top strip, else beside him */
    if (gb && x + aw > gb[0] - 6 && x - aw < gb[2] + 6 && y > gb[1] - 6 && y - ah < gb[3] + 6) { if (gb[1] - 6 - ah >= bandBot + 6) y = gb[1] - 6; else x = x < (gb[0] + gb[2]) / 2 ? gb[0] - 6 - aw : gb[2] + 6 + aw; } }
  el.hidden = false; el.style.left = x + 'px'; el.style.top = y + 'px'; el.className = 'gtag ' + (R.gap <= 0 ? 'ahead' : 'behind');
  { const dd = Math.hypot(ghost.position.x - R.x, ghost.position.z - R.z), o = off ? '1' : String(Math.min(1, Math.max(0, (dd - 14) / 16)).toFixed(2)); if (el.style.opacity !== o) el.style.opacity = o; }   /* close enough to see the ghost itself: the arrow fades out */
  el.firstElementChild.style.setProperty('--a', ang + 'deg');
}

// ---------- distance culling (smooth on every phone): small props far down the trail drop out of the draw list ----------
// Uses the camera's layer only, so game code that shows or hides things keeps working.
const _cv = new THREE.Vector3();
function buildCull(sc) { const list = [], skip = new Set([sky, stars, puffs, dust, precip, splashPts].filter(Boolean));
  sc.traverse(o => { if (!(o.isMesh || o.isSprite || o.isLine || o.isPoints) || (o.isInstancedMesh && !o.userData.cull) || skip.has(o) || o.userData.noCull) return; for (let p = o; p; p = p.parent) if (p === G.car || p === ghost) return;
    if (o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.updateWorldMatrix(true, false); const r = ((o.isInstancedMesh ? o.boundingSphere?.radius : 0) || o.geometry?.boundingSphere?.radius || 1) * o.matrixWorld.getMaxScaleOnAxis(); if (r > 45 && !o.userData.cullWide) return; list.push({ o, r: o.userData.cullWide ? r : 0, d: o.userData.cullD || 260 + r * 32, c: o.isInstancedMesh ? o.boundingSphere.center.clone().applyMatrix4(o.matrixWorld) : null }); });
  return { list, k: 0 }; }
function cullStep(R) { if (!R.cull) R.cull = buildCull(scene); const C = R.cull, far = scene.fog?.far || 3000, cp = camera.position; const n = C.list.length, per = Math.ceil(n / 6);
  for (let j = 0; j < per; j++) { const e = C.list[C.k]; C.k = (C.k + 1) % n; if (e.c) _cv.copy(e.c); else _cv.setFromMatrixPosition(e.o.matrixWorld); const dd = Math.hypot(_cv.x - cp.x, _cv.z - cp.z); const near = dd - (e.r || 0); const on = near < Math.min(far * 1.02, e.d); if (e.r) { const cs = near < 60; if (e.o.castShadow !== cs) e.o.castShadow = cs; }   /* a long stretch of sagebrush casts a shadow only when some of it is near; drawing it still goes by distance (Dec 25) */ /* a long stretch of roadside bushes counts from its nearest edge: they were too wide to be culled at all (Dec 25) */ if (on) e.o.layers.enable(0); else e.o.layers.disable(0); } }

// ---------- camera ----------
// the dash strip covers the bottom of the screen, so the picture is lifted to frame the General in the space above it
// the banner band: just under the top bar, above the road ahead (Michael, Dec 21: banners covered the course at speed)
function setBand() { const hb = document.querySelector('#hud .hudbar'); if (!hb) return; const b = hb.getBoundingClientRect().bottom; if (!b) return; const st = document.documentElement.style;
  st.setProperty('--bandA', Math.round(b + 8) + 'px'); st.setProperty('--bandB', Math.round(b + 8 + (innerWidth > innerHeight ? 52 : 70)) + 'px'); bandBot = b + 8 + (innerWidth > innerHeight ? 52 : 70); }
let bandBot = 200;
new ResizeObserver(() => setBand()).observe(document.querySelector("#hud .hudbar"));   // the bar grows a line when the ghost gap shows: keep the banners below it
function setLift(px) { px = Math.round(px); if (px === curLift) return; curLift = px; if (px) camera.setViewOffset(innerWidth, innerHeight, 0, px, innerWidth, innerHeight); else camera.clearViewOffset(); }
function render(dt) {
  const R = run, c = G.car; if (R.cred && W?.farScene) { R.cred.t += dt; R.cred.dt = dt; return creditsCam(R); } fwd.set(Math.sin(R.yaw), 0, -Math.cos(R.yaw)); if (scene) try { cullStep(R); } catch (e) { console.warn('cull', e); }
  if (R.frp?.phase === 'play') return finRepCam(R);
  if (R.camOverride || R.state === 'replay' || R.state === 'unload') setLift(0);
  if (TEST && R.camOverride) { { camera.fov = R.camOverride[3] || 60; camera.updateProjectionMatrix(); } camera.position.set(...R.camOverride[0]); camera.lookAt(...R.camOverride[1]); sky.position.copy(camera.position); renderer.render(scene, camera); return; }
  if (R.state === 'replay' && R.camMode !== 0) { const p = c.position; let pos;
    if (R.camMode === 1) pos = R.trackCam;                                                        // trackside, fixed
    else if (R.camMode === 2) { const a = R.rt * .25; pos = new THREE.Vector3(p.x + Math.sin(a) * 16, p.y + 14, p.z + Math.cos(a) * 16); } // helicopter orbit
    else pos = new THREE.Vector3(p.x - fwd.x * 4 + fwd.z * 3.2, p.y + 1.3, p.z - fwd.z * 4 - fwd.x * 3.2);           // low and close
    camera.position.copy(pos); camera.lookAt(p.x, p.y + 1, p.z); sun.position.copy(p).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(p); renderer.render(scene, camera); return; }
  if (R.state === 'unload') { const cp = c.position, a = Math.min(1, R.unT / 5);   // low, ahead and off to the side, watching the General come down the ramp
    camera.position.set(-8.2 + a * 1.2, R.rig.groundY + 2.4 - a * .4, -.6 + a * .4); camera.lookAt(cp.x * .5, cp.y + .9 - a * .2, cp.z + (1 - a) * 1.5);
    sun.position.copy(cp).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(cp); renderer.render(scene, camera); return; }
  if (!dashPx) { placeDashHex(); dashPx = $('dash').offsetHeight; document.documentElement.style.setProperty('--dashPx', dashPx + 'px');   /* the dash's real height, safe area included, for the meter stack; --dashH itself stays as laid out */ setBand(); } setLift(dashPx * (innerWidth > innerHeight ? 1.2 : .55));
  const k = 1 + Math.min(1, Math.abs(R.v) / 26) * .1; const portrait = innerWidth < innerHeight;
  R.lauE = (R.lauE || 0) + ((R.lau > 0 ? 1 : 0) - (R.lauE || 0)) * Math.min(1, dt * (R.lau > 0 ? 3 : 1.2));   // the camera eases back a little while the boost runs
  const wide = (R.trail.far ? 1.24 : 1) * (1 + .13 * R.lauE), back = (portrait ? 8.6 : 7.4) * k * wide, up = (portrait ? 4.6 : 3.7) * k * (R.trail.far ? 1.14 : 1); R.glow?.update(performance.now() / 1000, camera, R.frp || R.state === 'done' ? 0 : 1 - (Math.hypot(R.x, R.z + 330) - 650) / 300);   // classic chase view, low behind the General (Michael, Dec 20)
  tmpV.copy(c.position).addScaledVector(fwd, -back); tmpV.y += up;
  if (R.state === 'count' && !R.tut) {   // every run opens on the driver's side, just ahead, so whoever drives sees themselves at the wheel,
    // then swings around that side to the chase view behind before GO (Michael, Batch 12)
    const c0 = R.count0 || 3.6, el = c0 - R.countT, hold = c0 * .22, sw = c0 * .58; let u = Math.min(1, Math.max(0, (el - hold) / sw)); u = u * u * (3 - 2 * u);
    const lx = fwd.z, lz = -fwd.x, th = (38 + 142 * u) * Math.PI / 180, r = 5.4 + (back - 5.4) * u, h = 1.55 + (up - 1.55) * u;
    camera.position.set(c.position.x + (fwd.x * Math.cos(th) + lx * Math.sin(th)) * r, c.position.y + h, c.position.z + (fwd.z * Math.cos(th) + lz * Math.sin(th)) * r);
    const l0 = new THREE.Vector3(c.position.x + lx * .45, c.position.y + 1.25, c.position.z + lz * .45);
    const l1 = c.position.clone().addScaledVector(fwd, (portrait ? 13 : 12) * k); l1.y += 1.5; camera.lookAt(l0.lerp(l1, u * u)); R.camPos = null;
    { const f = baseFov + (R.trail.far ? 5 : 0); if (Math.abs(camera.fov - f) > .03) { camera.fov = f; camera.updateProjectionMatrix(); } }
    sun.position.copy(c.position).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(c.position); renderer.render(scene, camera); return; }
  { const f = baseFov + (R.trail.far ? 5 : 0) + Math.min(1, Math.max(0, R.v) / 26) * (baseFov > 60 ? 5 : 4); if (Math.abs(camera.fov - f) > .03) { camera.fov += (f - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); } }   // a touch wider at speed, the road ahead stays in view
  // smooth the camera's offset from the General, not its spot on the map: before, at speed the camera trailed several metres
  // further back and the General shrank into the distance (Michael, Dec 21). Turns still swing smoothly.
  tmpV.sub(c.position); if (!R.camPos) R.camPos = tmpV.clone(); R.camPos.lerp(tmpV, 1 - Math.pow(.02, dt));
  camera.position.copy(c.position).add(R.camPos);
  // pressed against a wall, the chase camera slides in toward the General instead of ending up inside the building
  if (W?.solids) { const cp = c.position; for (let it = 0; it < 2; it++) for (const b of W.solids) { const p = camera.position; if (p.y > b.top + .3) continue;
      const dx = p.x - b.x, dz = p.z - b.z; if (dx * dx + dz * dz > (b.r + 1) ** 2) continue; const u = dx * b.ax + dz * b.az, v = dx * b.bx + dz * b.bz; if (Math.abs(u) > b.hu + .45 || Math.abs(v) > b.hv + .45) continue;
      let lo = 0, hi = 1; for (let q = 0; q < 10; q++) { const m = (lo + hi) / 2, x = cp.x + (p.x - cp.x) * m, z = cp.z + (p.z - cp.z) * m, ex = x - b.x, ez = z - b.z;
        if (Math.abs(ex * b.ax + ez * b.az) > b.hu + .45 || Math.abs(ex * b.bx + ez * b.bz) > b.hv + .45) lo = m; else hi = m; }
      const m = Math.max(.25, lo); p.set(cp.x + (p.x - cp.x) * m, Math.max(p.y, cp.y + 2.2), cp.z + (p.z - cp.z) * m); } }
  { const gy = W.surf ? W.surf(camera.position.x, camera.position.z) : W.ground(camera.position.x, camera.position.z); if (camera.position.y < gy + 1) camera.position.y = gy + 1; }
  if (R.shake > 0) { camera.position.x += (Math.random() - .5) * R.shake; camera.position.y += (Math.random() - .5) * R.shake * .5; R.shake = Math.max(0, R.shake - dt * 2); }
  const look = c.position.clone().addScaledVector(fwd, (portrait ? 13 : 12) * k); look.y += 1.5; camera.lookAt(look); ghostTag(R); hexClear();
  tmpS.copy(c.position).addScaledVector(fwd, 10); sun.position.copy(tmpS).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(tmpS);   /* the shadow box sits a little ahead, where the camera looks (Dec 25) */
  renderer.render(scene, camera);
  if (woK > .004) { if (!woFx) woFx = FAR.makeWhiteout(); const U = woFx.U; U.k.value = Math.min(1, woOv * 1.05); U.thin.value = woThin; { const v = G.car.position.clone(); v.y += 1; v.project(camera); U.car.value.set(v.x * .5 + .5, v.y * .5 + .5); } U.col.value.copy(_woC).convertLinearToSRGB(); U.steam.value = Math.max(0, (woTint - .55) / .45); U.t.value = performance.now() / 1000; U.asp.value = innerWidth / innerHeight;
    renderer.autoClear = false; renderer.render(woFx.scene, woFx.cam); renderer.autoClear = true; }
}
// Batch 22: the whiteout over the screen and in the air. k = how thick (0 to 1), tint from playa tan (0) to hot spring steam white (1)
const _woA = new THREE.Color('#c9a77c'), _woB = new THREE.Color('#eeece6'), _woC = new THREE.Color(); let woK = 0;
let woFx = null, woTint = 0, woThin = 0, woOv = 0;
// thin: after the move, how far the steam has cleared, from near to far (0 = still full)
function whiteout(k, tint, thin = 0) { woThin = thin; woOv = k; k = k * (1 - thin * thin * .6); if (k < .004) { if (woK) { woK = 0; A.soften?.(0); G.spots.forEach(sp => { if (sp.userData.wo) { sp.intensity = sp.userData.wo0; sp.userData.wo = 0; } }); } return; }
  woK = k; woTint = tint; _woC.copy(_woA).lerp(_woB, tint); A.soften?.(k * .9);
  if (scene?.fog) { scene.fog.near += (1.5 - scene.fog.near) * k; scene.fog.far += (19 - scene.fog.far) * k; scene.fog.color.lerp(_woC, k); }
  // the General's lamps come up in the murk, so the only things you see are the General, a little road and your lights
  G.spots.forEach((sp, i) => { if (i === 2) return; if (!sp.userData.wo) { sp.userData.wo = 1; sp.userData.wo0 = sp.intensity; } sp.intensity = Math.max(sp.userData.wo0, [40, 40, 0, 10][i] * k); }); G.headMat.emissiveIntensity = Math.max(G.headMat.emissiveIntensity, 2.5 * k); }
// the last run's light: warm afternoon at the start, golden sunset by the time you pull in
const AFTERNOON = { ...WEATHER.morning, zen: '#3a72c0', hor: '#d6dde0', gnd: '#7a7258', sun: [-.42, .5, -.6], sunCol: '#fff0d4', sunI: 2.8, hemi: 1, fog: '#ced6d8', fogN: 500, fogF: 3200, glow: 1, mid: '#e8dcc8', midAmt: .1, cloud: .3, cloudCol: '#8a8c96', cloudLit: '#f2eadc', hemiSky: '#cfe2ff', hemiGnd: '#7a6a50' };
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
const NIGHT = { ...WEATHER.night, zen: '#070c1c', hor: '#1a2238', gnd: '#0c0b0d', sun: [.25, .5, -.6], sunCol: '#9db2de', sunI: .55, hemi: .5, hemiSky: '#46598a', hemiGnd: '#16130f', fog: '#0f1522', fogN: 160, fogF: 1500, glow: 0, mid: '#1a2238', midAmt: 0, cloud: 0, cloudCol: '#101420', cloudLit: '#202838' };
const fogOf = X => X === AFTERNOON ? [X.fogN, X.fogF] : [X.fogN * 2.2, X.fogF * 1.8];
function farSky(w, u, A = AFTERNOON, B = WEATHER.sunset) { const k = u * u * (3 - 2 * u); const mix = (a, b) => _c1.set(a).lerp(_c2.set(b), k); const num = (a, b) => a + (b - a) * k; const fa = fogOf(A), fb = fogOf(B);
  skyU.zen.value.copy(mix(A.zen, B.zen)); skyU.hor.value.copy(mix(A.hor, B.hor)); skyU.gnd.value.copy(mix(A.gnd, B.gnd)); skyU.sunCol.value.copy(mix(A.sunCol, B.sunCol)); skyU.glow.value = num(A.glow, B.glow);
  skyU.sunDir.value.set(num(A.sun[0], B.sun[0]), num(A.sun[1], B.sun[1]), num(A.sun[2], B.sun[2])).normalize(); skyU.gold.value = num(A.golden ? 1 : 0, B.golden ? 1 : 0); skyU.mid.value.copy(mix(A.mid || A.hor, B.mid || B.hor)); skyU.midAmt.value = num(A.midAmt || 0, B.midAmt || 0);
  skyU.cloud.value = num(A.cloud || 0, B.cloud || 0); skyU.cover.value = 0; skyU.cloudCol.value.copy(mix(A.cloudCol || '#fff', B.cloudCol || '#fff')); skyU.cloudLit.value.copy(mix(A.cloudLit || '#fff', B.cloudLit || '#fff'));
  if (scene?.fog) { scene.fog.color.copy(mix(A.fog, B.fog)); scene.fog.near = num(fa[0], fb[0]); scene.fog.far = num(fa[1], fb[1]); }
  if (hemi) { hemi.color.copy(mix(A.hemiSky || '#cfe2ff', B.hemiSky || '#cfe2ff')); hemi.groundColor.copy(mix(A.hemiGnd || '#8a7458', B.hemiGnd || '#8a7458')); hemi.intensity = num(A.hemi, B.hemi); }
  if (sun) { sun.color.copy(mix(A.sunCol, B.sunCol)); sun.intensity = num(A.sunI, B.sunI); sun.userData.dir.set(num(A.sun[0], B.sun[0]), Math.max(num(A.sun[1], B.sun[1]), .07), num(A.sun[2], B.sun[2])).normalize(); }
  if (w?.waterU) w.waterU.skyCol.value.copy(mix(A.hor, B.mid || B.hor)); }
// the end of the last run: the General rolls up, Barrett trots to the porch, then the whole family on the porch and a slow pull back into the sunset
const sm3 = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// the closing scene: the General pulls in, Barrett trots up first; the family on the porch; the trophy wall in the garage;
// the pull back into the sunset with "Welcome Home"; then the stars come out over the ranch and the yard fire glows
function creditsCam(R) { const C = R.cred, t = C.t, c = G.car.position, FS = W.farScene, H = FS.F.home, PO = FS.porch; const P = (f, r, y, base = c) => new THREE.Vector3(base.x + H.fx * f + H.rx * r, (base.y || 0) + y, base.z + H.fz * f + H.rz * r);
  const cut = () => { const fade = $('credFade'); if (fade) { fade.style.opacity = 1; setTimeout(() => fade.style.opacity = 0, 380); } };
  // Barrett hops out and trots up to the porch steps
  if (t > 2.4 && !C.dog && M3.has('barrett-standing')) { const d = M3.mesh('barrett-standing'); const st = P(-1.6, .6, 0); d.position.set(st.x, W.ground(st.x, st.z), st.z); scene.add(d); G.barrett.visible = false; C.dog = { m: d, done: false }; }
  if (C.dog && !C.dog.done) { const d = C.dog.m, tg = PO.steps, dx = tg.x - d.position.x, dz = tg.z - d.position.z, L = Math.hypot(dx, dz); if (L < .4) C.dog.done = true; else { const sp = Math.min(L, 3.4 * R.cred.dt); d.position.x += dx / L * sp; d.position.z += dz / L * sp; d.rotation.y = Math.atan2(-dx, -dz); d.position.y = W.ground(d.position.x, d.position.z) + Math.abs(Math.sin(t * 9)) * .05; } }
  // all five on the porch, whoever drove
  if (t > 5 && !C.porch) { C.porch = true; cut();
    G.car.traverse(o => { if (o.userData.model?.startsWith?.('riders/')) o.visible = false; });
    C.riders = []; FS.chairs.forEach((ch, k) => { const slot = k + 1, sc = RLOOKS[slot]?.scale || 1, m = M3.has(RIDER_FILE[slot]) ? M3.mesh(RIDER_FILE[slot], 1.4 * sc) : null; if (!m) return; m.position.set(ch.x, ch.y + .47 - .6 * sc, ch.z); m.rotation.y = ch.face + Math.PI; scene.add(m); C.riders[k] = { m, sc }; });
    if (C.dog) { const d = C.dog.m, tp = PO.top; d.position.set(tp.x, PO.y, tp.z); d.rotation.y = H.a + Math.PI; C.dog.done = true; } }
  const room = FS.room;
  for (const [at, k, on] of [[15.4, '.cr1', 1], [17.6, '.cr2', 1], [19.4, '.cr3', 1], [22.4, '.cr1', 0], [22.4, '.cr2', 0], [22.4, '.cr3', 0]]) { const key = k + on; if (t > at && !C[key]) { C[key] = 1; C.text?.(k, on); } }
  if (t > 34.5 && !C.ended) { C.ended = true; C.fin?.(); }
  // the porch and garage lights come on one by one as the General pulls in (Michael, Dec 22, Batch 9)
  if (FS.lamps) { const L = FS.lamps; L.list.forEach((_, k) => { const t0 = .7 + k * .55, d = t - t0; L.set(k, d < 0 ? 0 : d < .35 ? (Math.sin(d * 60) > 0 ? 1 : .15) : 1); }); const n = L.list.filter(x => x.on > .5).length; L.pl.intensity = n >= 1 ? 9 : 0; L.gl.intensity = n >= 5 ? 9 : 0; }
  if (t > 9.4 && !C.wall && room) { C.wall = true; cut(); room.g.visible = true; }
  if (t > 14.2 && !C.out) { C.out = true; cut(); if (room) { room.g.visible = false; dropCrest(room); } }
  const FI = FS.fireScene;
  if (t > 22.6 && !C.night) { C.night = true; C.nt = t;
    if (FI) { (C.riders || []).forEach((q, k) => { const st = FI.seats[k]; if (!q || !st) return; q.m.position.set(st.x, st.y + .02 - .6 * q.sc + .47 - .45, st.z); q.m.rotation.y = st.face + Math.PI; });
      if (C.dog) { const d = C.dog.m, s0 = FI.polar(-.36, 3.3); d.position.set(s0.x, W.ground(s0.x, s0.z), s0.z); d.scale.y = 1; C.dog.ring = 0; } } }
  if (C.night && FI && C.dog) { const d = C.dog.m, L = FI.lie, k = t - C.nt;
    // he trots around behind the stumps and comes in to the end seat from outside the ring, never across the fire (Batch 11); since Batch 15 he goes round behind Payton and Landon and lies beside Landon
    if (k > .3 && k <= 1.6) { const u = sm3(.3, 1.6, k), a = -.36 + (1.45 + .36) * u, r = 3.3 - sm3(.6, 1, u), q = FI.polar(a, r); const px = d.position.x, pz = d.position.z;
      d.position.set(q.x, W.ground(q.x, q.z) + Math.abs(Math.sin(k * 9)) * .04, q.z); if (Math.hypot(q.x - px, q.z - pz) > 1e-4) d.rotation.y = Math.atan2(-(q.x - px), -(q.z - pz)); }
    else if (k > 1.6 && k < 4.4) { const a = (k - 1.6) / 2.8 * Math.PI * 4, r = .35, ox = FI.polar(1.45, 2.3), cx = L.x, cz = L.z, a0 = Math.atan2(ox.z - cz, ox.x - cx), x = cx + Math.cos(a0 + a) * r, z = cz + Math.sin(a0 + a) * r; const tx = -Math.sin(a0 + a), tz = Math.cos(a0 + a); d.position.set(x, W.ground(x, z) + Math.abs(Math.sin(k * 9)) * .04, z); d.rotation.y = Math.atan2(-tx, -tz); }
    else if (k >= 4.4) { const u = Math.min(1, (k - 4.4) / .7); d.position.set(L.x, W.ground(L.x, L.z) - .3 * u, L.z); d.rotation.y = Math.atan2(FI.c.x - L.x, FI.c.z - L.z) + Math.PI / 2; } }
  if (C.night && FI) { const u = sm3(C.nt + 5.6, C.nt + 9.6, t); if (!C.gem) C.gem = gemini(); C.gem.show(u); }
  if (C.night) { const u = sm3(C.nt, C.nt + 3.2, t); farSky(W, u, WEATHER.sunset, NIGHT); stars.visible = true; stars.material.opacity = u; FS.fire.on = sm3(C.nt + .6, C.nt + 2.6, t); FS.bd.mat.uniforms.color.value.setScalar(1 - .8 * u); FS.bd.fm.color.setScalar(1 - .75 * u); FS.bd.fm2.color.setScalar(1 - .75 * u); FS.winMats.forEach(m => m.emissiveIntensity = .5 + .7 * u); }
  let pos, look; const hp = PO.house, base = { x: hp.x, y: PO.y, z: hp.z }, row = PO.row - 34;
  if (t < 5) { const u = sm3(0, 5, t); pos = P(-10 + 4 * u, 6 + 4 * u, 3 + 1.5 * u); look = P(10 + 6 * u, -2 * u, 1.2); }
  else if (t < 9.4) { const u = sm3(5, 9.4, t); pos = P(row - 16.5 + 1.8 * u, -.6 + .3 * u, 2.1, base); look = P(row, 0, 1.15, base); }   // wide enough for all five, whoever drove
  else if (t < 14.2 && room) { const g = room.wall.parent, wy = room.wall.position.y, cr = room.crest?.c;
    // it opens on the crest, then turns and slides slowly along the badges (Michael, Dec 25)
    const u = cr ? sm3(10.9, 14.2, t) : sm3(9.4, 14.2, t), px = -room.ww * .37 + room.ww * .74 * u;
    const wp = new THREE.Vector3(px, wy - .1, -room.Dp / 2 + Math.min(4.2, room.Dp * .7)), wl = new THREE.Vector3(px, wy, -room.Dp / 2);
    if (cr) { const k = sm3(10.4, 11.6, t), cy = cr.position.y, push = sm3(9.4, 10.6, t) * .2, cp = new THREE.Vector3(-room.Wd / 2 + Math.min(room.Wd - 1, 2.8) - push, cy - .05, cr.position.z + .3)   /* far enough back that the whole framed crest fits a phone held upright */, cl = new THREE.Vector3(-room.Wd / 2, cy, cr.position.z);
      wp.lerpVectors(cp, wp, k); wl.lerpVectors(cl, wl, k); }
    pos = g.localToWorld(wp); look = g.localToWorld(wl); }
  else if (t < 22.6) { const u = sm3(14.2, 22.6, t); pos = P(row - 14.7 - 46 * u, -.3 - 26 * u, 2.1 + 23.4 * u, base); look = P(row + 400 * u, 6 * u, .9 + 80 * u, base); }
  else if (!FI) { const u = sm3(22.6, 30, t), a = H.P(-3, 21), b = H.P(34, -1), gy0 = W.ground(a.x, a.z); pos = new THREE.Vector3(a.x, gy0 + 2.4, a.z); look = new THREE.Vector3(b.x, gy0 + 2.5 + 18 * u, b.z); }
  else { // from the front of the house to the family around the fire, then up into the stars with Gemini in the middle
    const a = H.P(-3, 21), b = H.P(34, -1), gy0 = W.ground(a.x, a.z), u = sm3(22.6, 25.4, t), v = sm3(28.2, 32.2, t), fc = FI.cam, c0 = FI.c;
    pos = new THREE.Vector3(a.x + (fc.x - a.x) * u, gy0 + 2.4 + (fc.y - gy0 - 2.4) * u, a.z + (fc.z - a.z) * u);
    const lf = new THREE.Vector3(b.x + (c0.x - b.x) * u, gy0 + 2.5 + (c0.y + .8 - gy0 - 2.5) * u, b.z + (c0.z - b.z) * u), D = gemDir(FI);
    look = lf.lerp(pos.clone().addScaledVector(D, 40), v); if (C.gem) C.gem.place(pos, D); }
  camera.position.copy(pos); if (!(t >= 9.4 && t < 14.2 && room)) { const gy = W.ground(pos.x, pos.z) + 1; if (camera.position.y < gy) camera.position.y = gy; } camera.lookAt(look);
  if (C.night) { if (!C.aur) C.aur = aurora(); C.aur.show(sm3(C.nt + 1.5, C.nt + 7, t), t, camera.position, FI?.away); }
  sun.position.copy(c).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(c); renderer.render(scene, camera);
  if (t > 5.9 && !C.card) { C.card = true; porchCard(R); } }
// the northern lights over the ranch at night (Michael, Batch 15: "a beautiful natural looking fading aurora borealis"): soft green
// curtains with rays, a touch of violet at their tops, drifting slowly and fading in and out, low over the far side of the sky
function aurora() { const U = { t: { value: 0 }, o: { value: 0 } }, R = 7000;
  const geo = new THREE.CylinderGeometry(R, R, 1, 96, 1, true, 0, Math.PI * 1.25); geo.rotateY(-Math.PI * .625);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5; p.setY(i, R * (Math.tan(.06) + y * (Math.tan(.78) - Math.tan(.06)))); }
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float t, o; varying vec2 vU;
      float hs(float x){ return fract(sin(x * 127.1) * 43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(hs(i), hs(i + 1.), f); }
      float hs2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hs2(i),hs2(i+vec2(1,0)),f.x), mix(hs2(i+vec2(0,1)),hs2(i+vec2(1,1)),f.x), f.y); }
      float band(float u, float v, float sh, float sp, float w){ float c = .35 + sh + .12 * sin(u * 9. + t * sp) + .06 * sin(u * 23. - t * sp * 1.7) + .05 * (n1(u * 14. + t * .05) - .5);   // the curtain's lower edge wanders
        float d = v - c; float lower = smoothstep(-.015, .02, d), upper = exp(-max(d, 0.) / w); return lower * upper; }
      void main(){ float u = vU.x, v = vU.y; float side = smoothstep(0., .12, u) * smoothstep(1., .88, u);
        float rays = .55 + .45 * n2(vec2(u * 340., t * .6)) * (.6 + .4 * n2(vec2(u * 60., t * .15)));
        float a1 = band(u, v, 0., .05, .22), a2 = band(u + .31, v, .12, .035, .16) * .7;
        float breathe = .55 + .45 * sin(t * .21 + u * 5.) * sin(t * .13 + 1.3 - u * 3.); float k = (a1 + a2) * rays * side * breathe;
        float top = smoothstep(.0, .35, v - (.35 + .12 * sin(u * 9. + t * .05)));
        vec3 col = mix(vec3(.18, 1., .55), vec3(.55, .25, .85), top * .8) + vec3(.6, 1., .8) * smoothstep(.0, .03, v - .33) * (1. - smoothstep(.03, .09, v - .33)) * .0;
        gl_FragColor = vec4(col * k * o * .85, 1.); }` });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = -1; m.visible = false; scene.add(m);
  return { m, show(o, time, cam, away) { U.o.value = o; U.t.value = time; m.visible = o > .01; if (!m.visible) return; m.position.copy(cam); m.position.y = cam.y - 40; if (away) m.rotation.y = Math.atan2(away.x, away.z); } }; }
// Gemini, an Easter egg in the night sky over the ranch (Michael, Dec 22, Batch 9): its brighter stars and faint stick lines,
// placed straight up the camera's final view. RA in hours, Dec in degrees.
function gemDir(FI) { return new THREE.Vector3(FI.away.x * Math.cos(1.0), Math.sin(1.0), FI.away.z * Math.cos(1.0)).normalize(); }
function gemini() { const S = [[7.58, 31.9, 1.6], [7.76, 28.0, 1.2], [6.63, 16.4, 1.9], [6.73, 25.1, 3.0], [6.38, 22.5, 2.9], [6.25, 22.5, 3.3], [7.07, 20.6, 3.8], [7.34, 22.0, 3.5], [7.74, 24.4, 3.6], [7.60, 26.9, 4.1], [7.19, 30.2, 4.4], [6.88, 34.0, 3.6], [7.43, 27.8, 3.8], [6.75, 12.9, 3.4], [7.30, 16.5, 3.6]];
  const E = [[0, 10], [10, 11], [10, 12], [12, 9], [9, 1], [9, 8], [10, 3], [3, 4], [4, 5], [9, 7], [7, 6], [6, 2], [7, 14], [14, 13]];
  const xy = S.map(([ra, de]) => [-(ra - 7.0) * 15 * Math.cos(de * Math.PI / 180) * Math.PI / 180, (de - 23.5) * Math.PI / 180]);
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, 'rgba(235,242,255,.9)'); gr.addColorStop(.45, 'rgba(190,210,255,.25)'); gr.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const tx = new THREE.CanvasTexture(c), grp = new THREE.Group(), sp = S.map(([, , m]) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0 })); s.userData.k = 150 * Math.pow(.72, m); grp.add(s); return s; });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(E.length * 6), 3)); const lm = new THREE.LineBasicMaterial({ color: '#9fb6e8', transparent: true, opacity: 0, fog: false, depthWrite: false }); const lines = new THREE.LineSegments(lg, lm); lines.frustumCulled = false; grp.add(lines); scene.add(grp);
  const R = 9000, up = new THREE.Vector3(0, 1, 0), rt = new THREE.Vector3(), uu = new THREE.Vector3(), w = [];
  return { show(o) { sp.forEach(s => s.material.opacity = o); lm.opacity = .28 * o; grp.visible = o > .01; },
    place(cam, D) { rt.crossVectors(D, up).normalize(); uu.crossVectors(rt, D).normalize(); w.length = 0; xy.forEach(([x, y], i) => { const p = cam.clone().addScaledVector(D, R).addScaledVector(rt, Math.tan(x) * R * 1.35).addScaledVector(uu, Math.tan(y) * R * 1.35); w.push(p); sp[i].position.copy(p); sp[i].scale.setScalar(sp[i].userData.k * .9); });
      const a = lg.attributes.position; E.forEach(([i, j], k) => { const p = w[i].clone().lerp(w[j], .06), q = w[j].clone().lerp(w[i], .06); a.setXYZ(k * 2, p.x, p.y, p.z); a.setXYZ(k * 2 + 1, q.x, q.y, q.z); }); a.needsUpdate = true; } }; }
// the garage wall: every badge the family has, a postcard from each trail, the records board and the gold frame
// the family crest, large on the room's side wall (Michael, Dec 25: "Large on the side wall"): his file exactly, no tone mapping, no fog, never cropped;
// it loads with the room and is let go once the room is left
async function hangCrest(room) { if (!room || room.crest) return; await M3.need('scenery/ugalde-crest'); const c = M3.scene('scenery/ugalde-crest'); if (!c || room.crest) return;
  c.traverse(o => { if (o.isMesh) { for (const m of [].concat(o.material)) { m.toneMapped = false; m.fog = false; m.side = THREE.FrontSide; m.needsUpdate = true; } o.castShadow = o.receiveShadow = false; } });
  const s = Math.min(1.75, (room.Ht - .6) / 1.156), z = Math.max(-room.Dp / 2 + .9, Math.min(room.Dp / 2 - .9, -1.2));
  c.scale.setScalar(s); c.position.set(-room.Wd / 2 + .012, Math.min(room.Ht - .3 - .578 * s, Math.max(.3 + .578 * s, 2.15)), z); c.rotation.y = Math.PI / 2;
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(.976 * s + .5, 1.156 * s + .5), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.6, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), color: '#000', transparent: true, opacity: .45, depthWrite: false, fog: false })); sh.position.set(c.position.x + .004, c.position.y - .06, c.position.z); sh.rotation.y = Math.PI / 2;
  room.g.add(sh, c); room.crest = { c, sh }; }
function dropCrest(room) { if (!room?.crest) return; const { c, sh } = room.crest; room.g.remove(c, sh); sh.geometry.dispose(); sh.material.map?.dispose(); sh.material.dispose(); room.crest = null; M3.drop('scenery/ugalde-crest'); }
async function fillWall(FS) { if (!FS?.room) return; hangCrest(FS.room).catch(e => console.warn('crest', e)); if (FS.room.drawn) return; const load = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
  const all = [...BADGES, FAR.BADGE, FAR.SPOT, FAR.FAITH], when = ts => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const got = []; for (const sl of SLOTS) for (const [id, ts] of Object.entries(app.allBadges['s' + sl.slot] || {})) { const b = all.find(x => x.id === id); if (b && typeof ts === 'number') got.push({ b, slot: sl.slot, ts }); }
  got.sort((a, b) => a.ts - b.ts); const svgs = {};
  const badges = await Promise.all(got.slice(0, 30).map(async q => { const svg = svgs[q.b.id] ||= medal(q.b, true).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="112" '); return { name: q.b.name, who: nameOf(q.slot), at: when(q.ts), img: await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)) }; }));
  const pcs = await S.getPostcards().catch(() => ({})), latest = {}; for (const v of Object.values(pcs)) if (v?.img && v.trail && (!latest[v.trail] || v.at > latest[v.trail].at)) latest[v.trail] = v;
  const order = [...TRAILS, FAR.T]; const cards = await Promise.all(order.filter(tr => latest[tr.id]).map(async tr => ({ trail: tr.name, img: await load(latest[tr.id].img) })));
  const records = TRAILS.map(tr => { let r = null; for (const sl of SLOTS) { const v = app.bests[`${tr.id}_s${sl.slot}`]?.t; if (v && (!r || v < r.t)) r = { t: v, s: sl.slot }; } return { trail: tr.name, t: r ? fmt(r.t) : '', who: r ? nameOf(r.s) : '' }; });
  FAR.drawWall(FS.room, { badges, cards, records, champ: null }); }
async function porchCard(R) { const src = renderer.domElement, Wc = 600, Hc = 440, pw = 560, ph = 360; const sw = src.width, sh = src.height, want = pw / ph, cw = Math.min(sw, sh * want), ch = cw / want;
  const c = document.createElement('canvas'); c.width = Wc; c.height = Hc; const x = c.getContext('2d'); x.fillStyle = '#f4ecdc'; x.fillRect(0, 0, Wc, Hc); x.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 20, 20, pw, ph);
  x.fillStyle = '#2a231c'; x.font = 'italic 700 30px "Barlow Condensed", Arial'; x.fillText(FAR.NAMES.e, 22, Hc - 30, Wc - 44);
  x.font = '600 12px Barlow, Arial'; x.fillStyle = '#7a6a58'; x.fillText(`AURRERA! · ${nameOf(app.driver).toUpperCase()} · ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase()}`, 23, Hc - 10);
  const img = c.toDataURL('image/jpeg', .76); if (TEST) { window.__porchCard = img; return; } try { await S.addPostcard(app.driver, R.trail.id, img); } catch {} }
function rollCredits(R, then) { R.cred = { t: 0, dt: 0 }; if (R.cull) for (const e of R.cull.list) e.o.layers.enable(0);   // the closing scene shows everything at the ranch
  $('hud').hidden = true; fillWall(W?.farScene).catch(e => console.warn('wall', e)); A.score(true, 1.6); let el = $('credits');
  if (!el) { el = document.createElement('div'); el.id = 'credits'; document.body.appendChild(el); el.style.cssText = 'position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;pointer-events:auto;text-align:center;color:#fff;text-shadow:0 2px 18px rgba(0,0,0,.6);'; }
  const names = [1, 2, 3, 4].map(nameOf).map(esc).join(' · ') + ' · Barrett';
  el.innerHTML = `<div id="credFade" style="position:absolute;inset:0;background:#000;opacity:0;transition:opacity .35s;pointer-events:none"></div><div style="position:absolute;inset:auto 0 0 0;height:45%;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.35));pointer-events:none"></div>
    <div class="cr1" style="position:relative;font:800 clamp(44px,12.5vw,92px)/1 'Barlow Condensed',system-ui;text-transform:uppercase;transform:skewX(-6deg);opacity:0;transition:opacity 1.8s">${FAR.NAMES.e}</div><div class="cr2" style="position:relative;font:600 clamp(16px,4.4vw,24px)/1.3 Barlow,system-ui;opacity:0;transition:opacity 1.6s;letter-spacing:.04em">${names}</div><div class="cr3" style="position:relative;font:800 clamp(18px,5vw,26px)/1 'Barlow Condensed',system-ui;color:#ffb060;opacity:0;transition:opacity 1.6s;letter-spacing:.06em">${TITLE.toUpperCase()}</div>`;
  el.hidden = false; el.style.opacity = 1; const q = k => el.querySelector(k); const later = (f, ms) => setTimeout(() => { if (run === R) f(); }, ms);
  R.cred.text = (k, on) => { const e = q(k); if (e) e.style.opacity = on ? 1 : 0; };
  let done = false; const fin = () => { if (done) return; done = true; el.style.transition = 'opacity .8s'; el.style.opacity = 0; setTimeout(() => { el.hidden = true; el.style.transition = ''; if (run === R) R.cred = null; then(); }, 800); };
  setTimeout(() => el.addEventListener('pointerdown', fin, { once: true }), 3000); R.cred.fin = fin; if (TEST && !params.has('cred')) setTimeout(fin, 900); }
// ---------- replays: the ghost data played back with cinematic cameras ----------
function replayStep(dt) { const R = run, w = W, S2 = R.replay; R.rt = Math.max(0, R.rt + dt * R.speedX); const f = R.rt * 10; const i = Math.min(S2.length - 1, Math.floor(f)), j = Math.min(S2.length - 1, i + 1), u = f - Math.floor(f);
  const x = S2[i][0] + (S2[j][0] - S2[i][0]) * u, z = S2[i][1] + (S2[j][1] - S2[i][1]) * u; let dy = S2[j][2] - S2[i][2]; if (dy > Math.PI) dy -= 6.283; if (dy < -Math.PI) dy += 6.283;
  const v = Math.hypot(S2[j][0] - S2[i][0], S2[j][1] - S2[i][1]) * 10; if (R.v - v > 5 && R.slow <= 0) R.slow = 1.2; R.v = v; R.x = x; R.z = z; R.yaw = S2[i][2] + dy * u;
  const c = G.car; const y = w.surf(x, z); c.position.set(x, y, z); c.rotation.set(0, -R.yaw, 0);
  for (const wh of G.wheels) wh.spin.rotation.x -= v * dt / G.wheelR();
  R.camT -= dt; if (R.camT <= 0) { R.camMode = (R.camMode + 1) % 4; R.camT = 4.5; R.camPos = null;
    if (R.camMode === 1) { const k = Math.min(S2.length - 1, i + 35); const sx = S2[k][0], sz = S2[k][1], hd = S2[k][2]; R.trackCam = new THREE.Vector3(sx + Math.cos(hd) * 9, w.ground(sx, sz) + 2.4, sz + Math.sin(hd) * 9); } }
  if (i >= S2.length - 1) { R.end += dt; if (R.end > 1.5) { R.rt = 0; R.end = 0; } }
  $('tTime').textContent = fmt(Math.min(R.rt, R.info.t)); }
$('rpSpeed').onclick = () => { if (!run || run.state !== 'replay') return; run.speedX = run.speedX === 1 ? 2 : run.speedX === 2 ? .5 : 1; $('rpSpeed').textContent = run.speedX + 'x'; };
$('rpExit').onclick = () => { $('replayBar').hidden = true; home(); };

// ---------- the finish replay (Batch 10): the last moments before the line, in slow motion from low beside the road, then the times card ----------
// Every frame the General's pose goes into a short buffer. At the finish it plays back at about a quarter speed; a tap skips it.
function finRec(R, dt) { R.clk = (R.clk || 0) + dt; if (R.state !== 'go' && R.state !== 'done') return; const c = G.car, B = R.fbuf || (R.fbuf = []);
  B.push([R.clk, c.position.x, c.position.y, c.position.z, c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w, G.body.rotation.x, G.body.rotation.z, G.body.position.y, Math.abs(R.v), ...G.wheels.flatMap(wh => [wh.spin.rotation.x, wh.w.position.y, wh.w.rotation.y])]);
  while (B.length > 2 && B[0][0] < R.clk - 7) B.shift();
  const F = R.frp; if (F && F.phase === 'wait' && R.clk >= R.finClk + .8) finRepStart(R); }
// Batch 22: a movie-style title, the place name with Ongi etorri, while the General rolls in past the stone boys
function finTitle(R) { const el = $('finTitle'); if (TEST) window.__ftWhy = [!!R.tut, !!R.trail?.far, !!W?.finDecor, R.state]; if (R.tut || R.trail?.far || !W?.finDecor) return () => {}; $('ftName').textContent = R.hearth ? 'The Country Hearth' : R.trail.name; el.hidden = false; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  el.querySelectorAll('i').forEach(i => { i.style.animation = 'none'; void i.offsetWidth; i.style.animation = ''; }); const t = setTimeout(() => el.hidden = true, 4300); const off = () => { clearTimeout(t); el.hidden = true; }; off.on = true; return off; }
function finishReplay(R, cb) { const off = finTitle(R), cb0 = cb; cb = () => { off(); cb0(); }; if (R.tut || R.finClk == null || !R.fbuf || R.fbuf.length < 20 || params.get('norep')) { setTimeout(cb, off.on ? 2800 : 600); return; }
  R.frp = { phase: 'wait', cb }; if (R.clk >= R.finClk + .8) finRepStart(R); }
const _fq = new THREE.Quaternion(), _fq2 = new THREE.Quaternion();
function finRepStart(R) { const F = R.frp, B = R.fbuf, w = W; F.t0 = Math.max(B[0][0], R.finClk - 1.5); F.t1 = Math.min(B.at(-1)[0], R.finClk + .3); F.pt = F.t0; F.live = B.at(-1);
  // the camera: low beside the road at the line, a little past it, on whichever side has the clearer view
  const p = finPose(R, R.finClk); _fq.set(p[4], p[5], p[6], p[7]); const f = new THREE.Vector3(0, 0, -1).applyQuaternion(_fq); f.y = 0; f.normalize(); const r = new THREE.Vector3(-f.z, 0, f.x);
  const car = new THREE.Vector3(p[1], p[2], p[3]); let best = null;
  // anything that could block the view, near the line: trees, bushes, rocks, posts, buildings (not the ground, which is checked on its own)
  const near = []; scene.traverse(o => { if (!(o.isMesh || o.isInstancedMesh) || !o.visible || o === sky) return; for (let q = o; q; q = q.parent) if (q === G.car || q === ghost) return;
    if (o.material?.transparent && !o.material.alphaTest) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (!o.isInstancedMesh) { const c = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld), r0 = o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r0 > 60 || Math.hypot(c.x - car.x, c.z - car.z) > 40 + r0) return; }
    near.push(o); });
  const rc = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3();
  const blocked = (a, b) => { _d.subVectors(b, a); const L = _d.length(); _d.divideScalar(L); rc.set(a, _d); rc.far = Math.max(.1, L - 1.6); rc.near = .05; return rc.intersectObjects(near, false).length > 0; };
  const samp = []; for (let k = 0; k <= 4; k++) { const q = finPose(R, F.t0 + (F.t1 - F.t0) * k / 4); samp.push(new THREE.Vector3(q[1], q[2] + .9, q[3])); }
  for (const sd of [1, -1]) for (const dist of [4.4, 6, 8, 10]) for (const ah of [-3, 1, 5, 9, 13]) { const cx = car.x + r.x * sd * dist + f.x * ah, cz = car.z + r.z * sd * dist + f.z * ah; let cy = w.ground(cx, cz) + 1, bad = 0;
    for (const q of samp) for (let k = 1; k < 8; k++) { const u = k / 8, x = cx + (q.x - cx) * u, z = cz + (q.z - cz) * u, ly = cy + (q.y - cy) * u; const g = w.ground(x, z); if (g > ly - .25) cy += g - ly + .35; }
    _o.set(cx, cy, cz); for (const q of samp) { if (blocked(_o, q)) bad += 2; if (blocked(q, _o)) bad += 2; }
    /* Dec 27 review: never set the camera down inside a willow or a bush. Short looks out in six directions; leaves on most sides means it's in one */
    { let hits = 0; for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [.7, .4, .7]]) { _d.set(dx, dy, dz).normalize(); rc.set(_o, _d); rc.near = 0; rc.far = 1.4; if (rc.intersectObjects(near, false).length) hits++; } if (hits >= 3) bad += 10; else bad += hits; }
    { const fh = w.finish.head; for (const pq of (w.finDecor ? w.finDecor.sbs.map(b => b.sd * Math.hypot(b.x - w.finish.x, b.z - w.finish.z)) : [-5.4, 5.4])) { const px = w.finish.x + Math.cos(fh) * pq, pz = w.finish.z + Math.sin(fh) * pq; if (Math.hypot(cx - px, cz - pz) < 3.2) bad += 3;   // not beside a finish post,
      for (const q of samp) { const ex = q.x - cx, ez = q.z - cz, L2 = ex * ex + ez * ez || 1, u = Math.max(0, Math.min(1, ((px - cx) * ex + (pz - cz) * ez) / L2)); if (Math.hypot(cx + ex * u - px, cz + ez * u - pz) < 1.3) bad += 1; } } }   // nor with one standing in the shot
    const sc = bad + Math.max(0, cy - w.ground(cx, cz) - 1) * 1.5 + Math.abs(dist - 7) * .12 + Math.abs(ah - 5) * .06; if (!best || sc < best.sc) best = { sc, pos: new THREE.Vector3(cx, cy, cz), f, sd, dist, ah, bad }; }
  F.cam = best; F.phase = 'play'; $('hud').hidden = true; $('finRep').hidden = false; requestAnimationFrame(() => $('finRep').classList.add('on'));
  F.skip = () => { if (R.frp === F && F.phase === 'play') finRepEnd(R); }; setTimeout(() => { if (R.frp === F) document.addEventListener('pointerdown', F.skip, { capture: true, once: true }); }, 250); }
function finPose(R, t) { const B = R.fbuf; let lo = 0, hi = B.length - 1; if (t <= B[0][0]) return B[0]; if (t >= B[hi][0]) return B[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (B[m][0] <= t) lo = m; else hi = m; } const a = B[lo], b = B[hi], u = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
  const o = a.map((v, i) => v + (b[i] - v) * u); _fq.set(a[4], a[5], a[6], a[7]); _fq2.set(b[4], b[5], b[6], b[7]); _fq.slerp(_fq2, u); o[4] = _fq.x; o[5] = _fq.y; o[6] = _fq.z; o[7] = _fq.w; return o; }
function finApply(p) { const c = G.car; c.position.set(p[1], p[2], p[3]); c.quaternion.set(p[4], p[5], p[6], p[7]); G.body.rotation.x = p[8]; G.body.rotation.z = p[9]; G.body.position.y = p[10];
  G.wheels.forEach((wh, k) => { wh.spin.rotation.x = p[12 + k * 3]; wh.w.position.y = p[13 + k * 3]; if (wh.front) wh.w.rotation.y = p[14 + k * 3]; }); }
function finRepStep(R, dt) { const F = R.frp; const near = Math.abs(F.pt - R.finClk); const sp = .2 + .38 * Math.min(1, near / .9); const fdt = dt * sp; F.pt += fdt;
  const p = finPose(R, F.pt); finApply(p);
  // the dust keeps drifting, slowed down with everything else, and the tires still throw a little
  const v = p[11]; if (v > 3) { R.dustAcc = (R.dustAcc || 0) + fdt * v * 2.4; const pa = puffs.geometry.attributes.position, ag = puffs.geometry.attributes.age; _fq.set(p[4], p[5], p[6], p[7]); const fx = new THREE.Vector3(0, 0, -1).applyQuaternion(_fq);
    while (R.dustAcc >= 1) { R.dustAcc -= 1; const s = (puffI % 2 ? 1 : -1) * .72; pa.setXYZ(puffI, p[1] - fx.x * 1.55 - fx.z * s, W.ground(p[1], p[3]) + .25, p[3] - fx.z * 1.55 + fx.x * s); if (puffs.userData.v) { puffs.userData.v[puffI * 2] = fx.x * v * .3; puffs.userData.v[puffI * 2 + 1] = fx.z * v * .3; } puffAge[puffI] = 0; ag.setX(puffI, 0); puffI = (puffI + 1) % puffAge.length; } }
  { const pa = puffs.geometry.attributes.position, ag = puffs.geometry.attributes.age, pv = puffs.userData.v, dk = Math.pow(.25, fdt); for (let k = 0; k < puffAge.length; k++) { if (puffAge[k] > 3) continue; puffAge[k] += fdt; ag.setX(k, puffAge[k]);
      let vx = 0, vz = 0; if (pv) { vx = pv[k * 2] *= dk; vz = pv[k * 2 + 1] *= dk; } pa.setXYZ(k, pa.getX(k) + vx * fdt, pa.getY(k) + fdt * (.7 - puffAge[k] * .16), pa.getZ(k) + vz * fdt); if (puffAge[k] > 3) pa.setXYZ(k, 0, -9999, 0); } pa.needsUpdate = true; ag.needsUpdate = true; }
  if (F.pt >= F.t1) { F.hold = (F.hold || 0) + dt; if (F.hold > .5) finRepEnd(R); } }
function finRepCam(R) { const F = R.frp, c = G.car.position, u = Math.min(1, (F.pt - F.t0) / Math.max(.1, F.t1 - F.t0)); setLift(0);
  camera.position.copy(F.cam.pos).addScaledVector(F.cam.f, -1.2 + u * 2.4); { const fv = innerWidth < innerHeight ? 46 : 32; if (Math.abs(camera.fov - fv) > .01) { camera.fov = fv; camera.updateProjectionMatrix(); } }
  camera.lookAt(c.x, c.y + .85, c.z); sun.position.copy(c).addScaledVector(sun.userData.dir, 120); sun.target.position.copy(c); renderer.render(scene, camera); }
function finRepEnd(R) { const F = R.frp; if (!F || F.phase !== 'play') return; F.phase = 'over'; document.removeEventListener('pointerdown', F.skip, { capture: true });
  finApply(F.live); camera.fov = baseFov; camera.updateProjectionMatrix(); R.camPos = null; const el = $('finRep'); el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 300); F.cb(); }

// ---------- end of a run ----------
function fpsNote(R) { const F = R.fps; if (!S.sandbox || !F || F.length < 60) return ''; const a = [...F].sort((x, y) => x - y), avg = 1000 / (F.reduce((x, y) => x + y, 0) / F.length), low = 1000 / a[Math.floor(a.length * .99)];
  // Test drive also names the slowest 3 seconds (how far along the run) and the lowest picture notch reached, so one screenshot tells us more (Dec 25)
  let worst = 0, at = 0; { let sum = 0, j = 0; for (let i = 0; i < F.length; i++) { sum += F[i]; while (sum > 3000 && j < i) { sum -= F[j]; j++; } const fr = (i - j + 1) / (sum / 1000); if (sum > 2500 && (!worst || fr < worst)) { worst = fr; at = R.fpsS?.[j] || 0; } } }
  const pct = R.w?.length ? Math.round(100 * at / R.w.length) : 0, notch = ['full', 'notch 1', 'notch 2', 'notch 3'][R.qLow || 0];
  return ` Smoothness on this phone: ${Math.round(avg)} frames a second on average, ${Math.round(low)} at the slowest moments. Slowest stretch ${Math.round(worst)} at ${pct}% of the run. Picture: ${notch}. ${VERSION}.`; }
async function endRun(finished) {
  const R = run; if (R.tut) return;
  if (!R.trail.far) brRun(R, finished);   // a Bragging Rights race run (Batch 21)
  if (!R.trail.far) { if (finished && !R.replay) A.musicSting(); else A.music(null); }   // the finish sting (Batch 17)
  { const q = R.newBadges || []; R.newBadges = null; R.newQ = q.length; $('earnMini').hidden = true; $('flatMini').hidden = true; q.forEach((b, k) => setTimeout(() => { if (run === R) badgeFull(b); }, 1200 + k * 3500)); }
  S.addRun(app.driver, R.trail.id, !!finished, (finished ? R.trail.len : Math.max(0, R.s || 0)) / 1609).then(st => { app.stats['s' + app.driver] = st; }).catch(() => {}); A.mute(); $('count').hidden = true; if (finished && !R.replay && !R.trail.far) A.shutOff(A.musicOn() ? 5.9 : 2);   // she shuts off once the finish tune is over
  const base = R.trail, t = R.hearth ? { id: 'hearth', name: 'The Country Hearth' } : base; const wasAll = allDone(app.progress); const slot = app.driver; const idx = TRAILS.findIndex(x => x.id === t.id);
  $('fAgain').onclick = () => { A.unlock(); startRun(base, { quick: true }); };
  $('fHome').onclick = () => home();
  const recCopy = R.rec.slice(), rt = R.t, rslot = app.driver, rwx = R.wx; $('fWatch').hidden = !finished || !recCopy.length;
  $('fWatch').onclick = () => startRun(base, { replay: { t: rt, slot: rslot, s: recCopy, wx: rwx } });
  $('fUnlock').hidden = true; $('fGhost').hidden = true; $('split').hidden = true;
  if (!finished) {
    $('fKind').textContent = 'RUN OVER'; $('fName').textContent = 'Barrett hopped out!'; $('fTime').textContent = fmt(R.t);
    $('fNote').textContent = "He's fine and sitting by the trail. Ease off over the rough stuff and he'll ride all the way." + fpsNote(R); runBadges(R, false);
    setTimeout(() => show('card'), 200); return;
  }
  if (base.far) { $('fKind').textContent = FAR.NAMES.e.toUpperCase(); $('fName').textContent = FAR.T.name; $('fTime').textContent = ''; $('fNote').textContent = FAR.NOTE; $('fWatch').hidden = true;
    rollCredits(R, () => { show('card'); award(FAR.BADGE.id); }); return; }
  const time = R.t; if (R.flat > 0) award('arrow');
  for (const h of HEXES) { const k = `${h.id}_s${slot}`; if ((app.hexLocks[k] || 0) > 0 && (app.hexes[h.id]?.trail || h.trail) === t.id) { app.hexLocks[k]--; S.setHexLock(k, app.hexLocks[k]).catch(() => {}); } }
  $('fCamp').hidden = !(WEATHER[R.wx]?.night && rwLive(app.driver).campcard);   /* Around the Fire: the campfire scene on night finish cards */
  $('fKind').textContent = R.hearth ? 'SECRET FINISH · OPEN FOR YOU' : 'TRAIL COMPLETE'; $('fName').textContent = t.name; $('fTime').textContent = fmt(time);
  let note = '';
  const myBest = app.bests[`${t.id}_s${slot}`]?.t;
  const rec = R.hearth ? await S.getRecord('hearth').catch(() => null) : R.record;
  try {
    if (!myBest || time < myBest) { await S.setBest(t.id, slot, time, [...R.held]); app.bests[`${t.id}_s${slot}`] = { t: time, hex: [...R.held] }; note = myBest ? `New personal best by ${(myBest - time).toFixed(2)} s.` : S.sandbox ? 'First Test drive finish on this trail.' : 'First finish on this trail.';
      if (R.rec.length) await S.setGhost(`${t.id}_s${slot}`, slot, time, S.packGhost(R.rec), R.wx);
      for (const sl of SLOTS) { if (sl.slot === slot) continue; const theirs = app.bests[`${t.id}_s${sl.slot}`]?.t; if (theirs && time < theirs && (!myBest || myBest >= theirs)) await S.pushBeaten(sl.slot, { by: slot, trail: t.id, t: time, theirs, at: Date.now() }); } }
    else note = `Your best is ${fmt(myBest)}.`;
    if (!rec || time < rec.t) { await S.setRecord(t.id, slot, time); if (R.rec.length) await S.setGhost(t.id, slot, time, S.packGhost(R.rec), R.wx); note = S.sandbox ? `New Test drive record! ${note}` : `New family record! ${note}`; }   // Test drive keeps its own board, which starts empty, so it never claims the family record (Dec 25)
    else note += ` Family record: ${nameOf(rec.slot)} ${fmt(rec.t)}.`;
    const bi = TRAILS.findIndex(x => x.id === base.id);   // the Country Hearth finish counts as finishing the Cedarville run
    if (bi >= 0 && !app.progress[base.id]) { await S.markDone(slot, base.id); app.progress[base.id] = true; const next = TRAILS[bi + 1];
      if (next && (!base.added || base.gate)) { $('fUnlock').hidden = false; $('fUnlock').textContent = `Unlocked: ${next.name}`; app.trail = next.id; localStorage.setItem('sxs-trail', next.id); }
      if (!wasAll && allDone(app.progress)) { $('fUnlock').hidden = true; localStorage.setItem('sxs-yg' + slot, '1'); } }
  } catch (e) { console.warn(e); note += ' (Saved on this phone; the family board will catch up.)'; }
  if (R.cup && !R.hearth) { const ct = Math.max(1, cupTime(R)), k = `${R.cup}_s${slot}`; const prev = app.cup[k] && !cupOld(R.cup, app.cup[k]) ? app.cup[k].t : 0; if (!prev || ct < prev) { app.cup[k] = { t: ct, lay: 27 }; await S.setCup(R.cup, slot, ct).catch(() => {}); } const l = cupLeader(R.cup);
    if (Math.abs(ct - time) > .005) note += ` Cup time with this week's twist: ${fmt(ct)}.`; note += l && l.slot === slot ? ' You lead the Family Cup this week.' : ` Cup leader: ${nameOf(l.slot)} ${fmt(l.t)}.`; }
  const won = (app.challenges || []).filter(c => c.trail === t.id && time < c.t);
  if (won.length) { app.challenges = app.challenges.filter(c => !won.includes(c)); await S.setChallenges(slot, app.challenges).catch(() => {});
    if (app.chicken?.['s' + slot] && won.some(c => !c.due || c.due > Date.now())) { app.chicken['s' + slot] = null; await S.setChicken(slot, null).catch(() => {}); G.setRewards?.(rwLive(slot)); note += ' The rubber chicken comes off your light bar.'; } note += ` Challenge won against ${won.map(c => nameOf(c.from)).join(' and ')}!`; }
  $('fNote').textContent = (note + fpsNote(R)).trim();
  const fg = $('fGhost'); if (R.ghostRun && !R.hearth) { const d = time - R.ghostRun.t; fg.hidden = false; fg.className = 'fghost ' + (d < 0 ? 'ahead' : 'behind'); fg.textContent = d < 0 ? `You beat ${nameOf(R.ghostRun.slot)}'s ghost by ${(-d).toFixed(2)} s` : `${nameOf(R.ghostRun.slot)}'s ghost was ${d.toFixed(2)} s faster`; } else fg.hidden = true;
  { R.bk.collect = []; const n0 = (R.newQ || 0); try { await runBadges(R, true, time, rec, myBest); } catch (e) { console.warn(e); } const q = R.bk.collect; R.bk.collect = null;
    q.forEach((b, k) => setTimeout(() => { if (run === R) badgeFull(b); }, 1200 + (n0 + k) * 3500)); }
  if (base.far && !R.hearth) rollCredits(R, () => { show('card'); award(FAR.BADGE.id); }); else finishReplay(R, () => show('card'));
}

// ---------- test hooks (only with ?test) ----------
// ---------- Speed check (Dec 26): Test drive only. Parks the General at Granite's slow spot (47%), then tries one change at a time
// against the full picture, about 4 s each, and shows frames a second, main-thread time (step and drawing apart), draws and triangles
// on one screen, with the version. Nothing is saved. ----------
async function speedCheck() { if (!S.sandbox || SPD.on) return; const tr = TRAILS.find(t => t.id === 'granite'); if (!tr) return;
  const out = $('spdOut'); out.hidden = false; out.innerHTML = '<div class="spdbox"><b>Speed check</b><p id="spdMsg">Loading Granite Mountain…</p></div>';
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await startRun(tr, { wx: 'midday', quick: true }); out.hidden = false;
  for (let k = 0; k < 600 && !(run && run.state === 'go'); k++) await wait(100);
  if (!run || run.state !== 'go') { $('spdMsg').textContent = "The run didn't start. Close and try again."; return; }
  SPD.on = true; SPD.hold = true; const R = run, w = W, lv0 = QG.lv; setQ(0);
  const park = () => { const s = w.length * .47; let bi = 0; for (let i = 0; i < w.PS.length; i++) if (Math.abs(w.PS[i] - s) < Math.abs(w.PS[bi] - s)) bi = i; const j = Math.min(w.PX.length - 1, bi + 3);
    R.x = w.PX[bi]; R.z = w.PZ[bi]; R.yaw = R.head = Math.atan2(w.PX[j] - w.PX[bi], -(w.PZ[j] - w.PZ[bi])); R.v = 0; R.camPos = null; };
  park(); const msg = t => { const m = $('spdMsg'); if (m) m.textContent = t; };
  const hide = []; const vis = (list, v) => list.forEach(o => { o.visible = v; });
  const sage = [], asp = []; scene.traverse(o => { if (o.userData?.aspens) asp.push(o); });   /* every aspen grove (it used to hide only the creek groves) */
  scene.traverse(o => { if (o.userData?.cullWide || o.userData?.sage) sage.push(o); });   /* the roadside band and the run-wide sagebrush */
  const setOld = v => { FX.old = v; document.documentElement.classList.toggle('fxold', v); $('pBar').style.width = ''; $('pBar').style.transform = ''; $('pGhost').style.left = ''; $('pGhost').style.transform = ''; R.pbF = -1; R.pgX = -1; };
  const prSet = k => { renderer.setPixelRatio(BASE_PR * k); resize(); };
  /* Dec 26: which aspens cost the time, the near and middle trees or the far ones; a level is hidden by drawing none of its trees (its shadow copies too) */
  /* Dec 27: near and far go by each grove's distance from the parked General (70 m), not by its drawing level, so the rows mean the
     same in every season (bare winter trees have one level only, so "far" used to hide nothing in winter) */
  const aspLv = pick => { const c = camera.getWorldPosition(new THREE.Vector3()); scene.traverse(o => { if (!o.isLOD || o.userData.model !== 'aspen') return;
    if (o.userData.vis0 === undefined) o.userData.vis0 = o.visible; o.visible = pick ? o.userData.vis0 && !pick(o.getWorldPosition(new THREE.Vector3()).distanceTo(c)) : o.userData.vis0; }); };
  const TESTS = [
    ['Full picture', () => {}, () => {}],
    ['Dash hidden', () => { $('hud').style.visibility = 'hidden'; }, () => { $('hud').style.visibility = ''; }],
    ['Shadows off', () => { sun.castShadow = false; }, () => { sun.castShadow = true; }],
    ['Aspens off', () => vis(asp, false), () => vis(asp, true)],
    ['Near aspens off', () => aspLv(d => d < 70), () => aspLv(null)],
    ['Far aspens off', () => aspLv(d => d >= 70), () => aspLv(null)],
    ['Sagebrush off', () => vis(sage, false), () => vis(sage, true)],
    ['Half resolution', () => prSet(.5), () => prSet(1)],
    ['Empty scene', () => { scene.children.forEach(o => { if (o.visible && !o.isLight) { hide.push(o); o.visible = false; } }); }, () => { hide.forEach(o => o.visible = true); hide.length = 0; }],
    ['Full, driving', () => { SPD.hold = false; SPD.auto = true; }, () => { SPD.auto = false; SPD.hold = true; input.g = 0; park(); }] ];
  const rows = [];
  const measure = async ms => { SPD.acc = { n: 0, step: 0, rend: 0, calls: 0, tris: 0, frame: 0, last: 0 }; const t0 = performance.now(); await wait(ms); const a = SPD.acc, dt = performance.now() - t0; SPD.acc = null;
    return { fps: a.n * 1000 / dt, step: a.step / Math.max(1, a.n), rend: a.rend / Math.max(1, a.n), calls: a.calls / Math.max(1, a.n), tris: a.tris / Math.max(1, a.n) }; };
  /* Dec 26: every part gets its own warm-up (shaders built and a second of drawing, untimed), and the full picture is timed again
     between parts, so each part is compared with the full picture right before and after it, and the drift over the check shows */
  const settle = async () => { try { renderer.compile(scene, camera); } catch { } const f0 = SPD.fr2; const t0 = performance.now(); await wait(1200); while (SPD.fr2 - f0 < 12 && performance.now() - t0 < 8000) await wait(100); };
  const fulls = [];
  /* Dec 27: steadier numbers. A longer warm-up, each timing split in three parts and the middle one kept (a hiccup or a heat dip
     lands in one part only), and the parts tested from both ends of the list toward the middle, so the phone warming up over the
     check doesn't always land on the same rows. Driving stays last, since it moves the General. */
  const med = async ms => { const p = []; for (let k = 0; k < 3; k++) p.push(await measure(ms / 3)); p.sort((x, y) => x.fps - y.fps); return p[1]; };
  const mid = TESTS.slice(1, -1), order = []; for (let i = 0, j = mid.length - 1; i <= j; i++, j--) { order.push(mid[i]); if (j !== i) order.push(mid[j]); } order.push(TESTS.at(-1));
  try { msg('Warming up…'); await settle(); await wait(4000);
    const full = async () => { msg('Timing: full picture'); const r = await med(3000); fulls.push(r); return r; };
    let before = await full();
    for (const [name, on, off] of order) { if (!run || run !== R) break; msg(`Testing: ${name}`); on(); await settle(); const r = await med(3600); off(); await settle(); const after = await full();
      rows.push([name, r, (before.fps + after.fps) / 2]); before = after; }
    rows.sort((x, y) => TESTS.findIndex(t => t[0] === x[0]) - TESTS.findIndex(t => t[0] === y[0]));   /* shown in the usual order */
  } finally { SPD.on = SPD.hold = SPD.auto = false; SPD.every = 1; setOld(false); setQ(lv0); }
  const aa = localStorage.getItem('sxs-noaa') === '1' ? 'off' : 'on', f1 = n => n.toFixed(1);
  out.innerHTML = `<div class="spdbox"><div class="spdhead"><b>Speed check</b><span>${VERSION} · Granite 47% · ${SEASONS[R.season] || R.season} · draws ${+renderer.getPixelRatio().toFixed(2)}x on a ${devicePixelRatio}x screen · edge smoothing ${aa}</span></div>
    <table><tr><th></th><th>fps</th><th>vs full</th><th>step ms</th><th>draw ms</th><th>draws</th><th>tris k</th></tr>${fulls[0] ? `<tr><td>Full picture</td><td>${Math.round(fulls[0].fps)}</td><td></td><td>${f1(fulls[0].step)}</td><td>${f1(fulls[0].rend)}</td><td>${Math.round(fulls[0].calls)}</td><td>${Math.round(fulls[0].tris / 1000)}</td></tr>` : ''}${rows.map(([n, r, nb]) => { const d = Math.round(r.fps - nb); return `<tr><td>${n}</td><td>${Math.round(r.fps)}</td><td>${d > 0 ? '+' : ''}${d}</td><td>${f1(r.step)}</td><td>${f1(r.rend)}</td><td>${Math.round(r.calls)}</td><td>${Math.round(r.tris / 1000)}</td></tr>`; }).join('')}</table>
    <p>Full picture, timed between parts: ${fulls.map(f => Math.round(f.fps)).join(', ')} fps${fulls.length > 1 ? ` (drift ${Math.round(fulls.at(-1).fps - fulls[0].fps) > 0 ? '+' : ''}${Math.round(fulls.at(-1).fps - fulls[0].fps)})` : ''}. "vs full" compares each part with the full picture right before and after it.</p>
    <p>Draw ms is the phone's work to send the picture; the graphics chip's own time shows only in fps. Nothing was saved.</p>
    <div class="row"><button id="spdAgain" class="btn secondary sm">Run again</button><button id="spdClose" class="btn primary sm">Close</button></div></div>`;
  $('spdAgain').onclick = () => { out.hidden = true; speedCheck(); }; $('spdClose').onclick = () => { out.hidden = true; if (run) { pause(false); home(); } }; }
{ const b = $('tbSpeed'); if (b) b.onclick = () => speedCheck(); }
let autoDrive = false;
function autopilot(R, inf) { const w = W; const i = Math.min(w.PX.length - 1, inf.i + 8); let tx = w.PX[i], tz = w.PZ[i];
  { const p = (w.pairs || []).find(q => !q.done && q.s - R.s > 0 && q.s - R.s < 50); if (p) { tx = p.x; tz = p.z; } }   /* test autopilot only: line up on the gap between a Thread the Needle pair */
  { const fx = Math.sin(R.yaw), fz = -Math.cos(R.yaw); let best = null; for (const o of w.obstacles) { const ox = o.x - R.x, oz = o.z - R.z, ah = ox * fx + oz * fz, lat = ox * fz - oz * fx; if (ah > 0 && ah < 40 && Math.abs(lat) < o.r + 2 && (!best || ah < best.ah)) best = { ah, lat, o }; }
    if (best) { const sd = best.lat > 0 ? -1 : 1, k = best.o.r + 2.6; tx = best.o.x + fz * sd * k + fx * 4; tz = best.o.z - fx * sd * k + fz * 4; R._av = (R._av || 0) + 1; } }   // test autopilot only: swerve around rocks
  const want = Math.atan2(tx - R.x, -(tz - R.z));
  let d = want - R.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); input.l = d < -.03 ? 1 : 0; input.r = d > .03 ? 1 : 0; input.g = 1; input.b = 0;
  { const fx = Math.sin(R.yaw), fz = -Math.cos(R.yaw); for (const a of w.animals) { if (a.gone || a.r < .8 || a.kind === 'rattlesnake' || a.role === 'pair') continue; const ox = a.g.position.x - R.x, oz = a.g.position.z - R.z, ah = ox * fx + oz * fz, lat = ox * fz - oz * fx; if (ah > 0 && ah < 30 && Math.abs(lat) < 4) { if (R.v > 9) { input.g = 0; input.b = 1; } if (!R._hk || R.t - R._hk > 2) { R._hk = R.t; honk(); } } } } }   // test autopilot only: brake for big animals
if (TEST) { window.__game = { hit: (p, w) => hit(p, w || 'rock'), G, rwList: () => REWARDS, rwFor: s => rewardsFor(s).map(r => r.k), rwLive: s => rwLive(s), roll() { if (run) rollCredits(run, () => {}); }, cupSet(o, ch) { app.cup = o; if (ch) app.chicken = ch; drawHome(); }, podium() { cupPodium(true); }, cupWeek: () => ({ now: cupInfo(), last: lastWeekKey() }), rewards(slot, extra) { G.setRewards?.({ ...rwLive(slot || app.driver), ...(extra || {}) }); }, badgeSet(o, slot) { if (slot) app.driver = slot; app.badges = o; app.allBadges['s' + app.driver] = o; drawBadges(); show('badgeScreen'); }, badgeCard: id => badgeCard(id), celebrate(id, lv) { const b = BX[id]; badgeFull({ ...b, lvl: lv, name: b.tiered ? `${b.name} · ${LVN[lv]}` : b.name }); }, lvOf: (id, m) => lvOf(id, m), stepOnly(dt) { if (run) step(dt); }, get shift() { return SHIFT; }, get shlog() { return SHLOG; }, audio: A, badgeDemo(n) { app.badges = app.badges || {}; BL().slice(0, n).forEach(b => app.badges[b.id] = 1); drawBadges(); show('badgeScreen'); }, get ghost() { return ghost; }, get rinfo() { return { ...renderer.info.render }; }, toast: (a, b) => toast(a, b), earnMini: id => badgeMini(BL().concat([FAR.BADGE, FAR.SPOT, FAR.FAITH]).find(b => b.id === id)), earnFull: id => badgeFull(BL().concat([FAR.BADGE, FAR.SPOT, FAR.FAITH]).find(b => b.id === id)), carRect() { G.car.updateMatrixWorld(); const b = new THREE.Box3(new THREE.Vector3(-1.9, 0, -1.9), new THREE.Vector3(1.9, 2.2, 1.9)), r = renderer.domElement.getBoundingClientRect(), v = new THREE.Vector3(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(G.car.matrixWorld).project(camera); const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, y0, x1, y1 }; }, set auto(v) { autoDrive = v; }, sim(sec) { for (let i = 0; i < sec * 20 && run && !run.paused; i++) { step(.05); MO.tick(.05); } if (run) run.camPos = null; }, frame(dt = .05) { if (!run) return; if (run.frp?.phase === 'play') finRepStep(run, dt); else { step(dt); finRec(run, dt); } render(dt); }, get camera() { return camera; }, get world() { return W; }, tp(x, z, yaw = 0) { run.x = x; run.z = z; run.yaw = yaw; run.head = yaw; run.v = 0; run.camPos = null; }, app, get run() { return run; }, startRun: (id, o) => startRun([...TRAILS, FAR.T, FAR.RANCH].find(t => t.id === id) || TRAILS[0], o || {}), FAR, input, home, endRun, S, hit, honk, G, ghost, ghostMat, tab, drawHome, renderer, snapPostcard, drawPostcards, medal, fillWall, BADGES, get scene() { return scene; }, step: dt => step(dt), render: dt => render(dt), badgeToast: id => badgeToast(BADGES.find(b => b.id === id)) }; }

BR.dress(); boot().catch(e => { console.error(e); $('bootMsg').textContent = "The General won't start. Pull down to reload."; });
