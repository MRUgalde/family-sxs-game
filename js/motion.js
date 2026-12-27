// Batch 24: the moving parts of Michael's approved models (Dec 21, ledger J08 and J09), all free, no Meshy.
// Animals walk on diagonal leg pairs (front left with back right), faster and wider as they speed up, with a small dip of the body,
// a swishing tail and a head that turns toward the General when it comes close. Jackrabbits twitch their heads, then hop.
// Barrett, lying in the back, looks around, leans into turns, dips on bumps and looks at the driver after a hard hit.
// The riders lean into turns, brace on bumps, sway a little, look around, glance at the driver and do a happy bounce at the finish.
// Everything is worked out from how the parts' own place moves, so it needs nothing from the driving code.
import * as THREE from 'three';

const live = new Set();
const UP = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
let scene = null, focus = null, driverAt = () => { for (const st of live) if (st.driver && st.r.head) return st.r.head.getWorldPosition(v3); return null; };
export const setScene = s => { scene = s; };
export const setFocus = p => { focus = p; };                 // where the General is (animals look at it)
const rnd = Math.random, clamp = (x, a) => Math.max(-a, Math.min(a, x)), ease = (a, b, k) => a + (b - a) * Math.min(1, k);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// the part's rest turn, then each (axis, angle) in the file's own frame
function turn(o, a1, t1, a2, t2) { if (!o) return; o.quaternion.copy(o.userData.q0); if (t1) o.quaternion.multiply(qa.setFromAxisAngle(a1, t1)); if (t2) o.quaternion.multiply(qa.setFromAxisAngle(a2, t2)); }

export function animate(r, kind, opts = {}) { if (!r) return null;
  const s = r.fix.scale.x * r.root.scale.x;
  const st = { r, kind, ph: rnd() * 6.28, amp: 0, v: 0, hy: 0, hp: 0, hyT: 0, hold: rnd() * 2, ts: rnd() * 6, tf: .45 + rnd() * .4, Lm: r.L * s, k: 0, lx: null, lz: null, ly: 0,
    vx: 0, vy: 0, vz: 0, ax: 0, ay: 0, az: 0, roll: 0, pitch: 0, dip: 0, glance: 0, sway: rnd() * 6.28, swf: 1 / (3 + rnd() * 2), win: -1, ...opts };
  r.st = st; live.add(st); return st; }
export function stop(r) { if (r?.st) live.delete(r.st); }
// the riders' happy bounce at the finish (twice), heads up toward the driver
export const HOWL_P = .45;
export function howl(sec) { for (const st of live) if (st.kind === 'dog') st.howl = sec; }
export function cheer() { for (const st of live) if (st.kind === 'rider') st.win = 0; }

function inScene(o) { let p = o; while (p.parent) p = p.parent; return p === scene; }
// the angle (about up) from the model's front to a point, in the world
function yawTo(st, px, pz) { const e = st.r.fix.matrixWorld.elements; v1.copy(st.r.front).transformDirection(st.r.fix.matrixWorld);
  return wrap(Math.atan2(px - e[12], pz - e[14]) - Math.atan2(v1.x, v1.z)); }

export function tick(dt) { if (!(dt > 0)) return;
  for (const st of live) { const r = st.r, root = r.root;
    if (!inScene(root)) { live.delete(st); continue; }
    if (!root.visible || (root.parent && !root.parent.visible)) { st.lx = null; continue; }
    r.fix.updateWorldMatrix(true, false); const e = r.fix.matrixWorld.elements, x = e[12], y = e[13], z = e[14];
    // far off: not drawn at all (the sheep bands and herds stood in the draw list from the start line), and nothing to move
    if (st.kind !== 'rider' && st.kind !== 'dog' && focus) { const d = Math.hypot(x - focus.x, z - focus.z), far = d > 170, mid = !far && d > 70 && !!r.still;
      if (r.fix.visible === (far || mid)) r.fix.visible = !(far || mid); if (r.still && r.still.visible !== mid) r.still.visible = mid; if (far || mid) { st.lx = null; continue; } }   /* past 70 m: the one-piece still (Dec 27) */
    // how fast its own place is moving (and, for the ones riding in the General, how hard it is being pushed)
    if (st.lx !== null) { const nvx = (x - st.lx) / dt, nvy = (y - st.ly) / dt, nvz = (z - st.lz) / dt;
      if (Math.hypot(nvx, nvz) < 80) { const k = Math.min(1, dt / .07); const ax = (nvx - st.vx) / dt, ay = (nvy - st.vy) / dt, az = (nvz - st.vz) / dt;
        st.vx = ease(st.vx, nvx, k); st.vy = ease(st.vy, nvy, k); st.vz = ease(st.vz, nvz, k); const ka = Math.min(1, dt / .16);
        st.ax = ease(st.ax, clamp(ax, 60), ka); st.ay = ease(st.ay, clamp(ay, 60), ka); st.az = ease(st.az, clamp(az, 60), ka); } }
    st.lx = x; st.ly = y; st.lz = z; st.v = Math.hypot(st.vx, st.vz);
    if (st.kind === 'quad') quad(st, dt); else if (st.kind === 'hop') hop(st, dt); else if (st.kind === 'dog') dog(st, dt); else if (st.kind === 'rider') rider(st, dt);
  } }

// ---------- four legs: walk ±18°, trot ±25°, run ±32°, about one stride per body length ----------
function quad(st, dt) { const r = st.r, L = Math.max(.35, st.Lm), g = st.v / L;
  st.ph += 6.283 * Math.min(g, 3.1) * dt;
  const target = st.v < .12 ? 0 : g < .8 ? .31 : g < 2 ? .31 + (g - .8) / 1.2 * .13 : Math.min(.56, .44 + (g - 2) * .08);
  st.amp = ease(st.amp, target, dt * 5); const s = Math.sin(st.ph) * st.amp, an = Math.min(1, st.amp / .44);
  if (r.legs.length === 4) { turn(r.legs[0], r.axis, s); turn(r.legs[3], r.axis, s); turn(r.legs[1], r.axis, -s); turn(r.legs[2], r.axis, -s); }
  r.body.position.y = r.body.userData.p0.y - Math.abs(Math.sin(st.ph)) * .028 * r.H * an;   // the body dips a little as the legs reach out
  // head: toward the General when it is close, else a slow look around while standing; a small nod at each step
  let want = 0; const near = focus && Math.hypot(focus.x - st.lx, focus.z - st.lz) < 24;
  if (near) want = clamp(yawTo(st, focus.x, focus.z), .52);
  else { st.hold -= dt; if (st.hold < 0) { st.hold = 2 + rnd() * 3; st.hyT = st.v < .5 ? (rnd() - .5) * .7 : 0; } want = st.hyT; }
  st.hy = ease(st.hy, want, dt * 3); st.hp = Math.sin(st.ph * 2) * .06 * an;
  turn(r.head, UP, st.hy, r.axis, st.hp);
  // tail: a gentle swish, slower than the legs; horses and cattle swish more
  st.ts += dt * 6.283 * st.tf * (1 + an * .5); turn(r.tail, UP, Math.sin(st.ts) * (st.big ? .42 : .3)); }

// ---------- jackrabbits: quick head twitches, then the whole body hops ----------
function hop(st, dt) { const r = st.r;
  st.hold -= dt; if (st.hold < 0) { st.hold = .35 + rnd() * 1.1; st.hyT = (rnd() - .5) * .88; }
  st.hy = ease(st.hy, st.hyT, dt * 14); turn(r.head, UP, st.hy);
  const moving = st.v > .5; st.amp = ease(st.amp, moving ? 1 : 0, dt * 8); if (moving || st.amp > .02) st.ph += dt * 6.283 * 3.2;
  const h = Math.abs(Math.sin(st.ph)); r.body.position.y = r.body.userData.p0.y + h * .32 * r.H * st.amp;
  turn(r.body, r.axis, Math.cos(st.ph) * .16 * st.amp); }

// how hard the ride is pushing it, on its own right and up (from its own place moving): lean, brace and big hits
function push(st) { v2.copy(st.r.axis).transformDirection(st.r.fix.matrixWorld); const side = st.ax * v2.x + st.az * v2.z;
  return { side, up: st.ay, hard: Math.hypot(st.ax, st.az) }; }

// ---------- Barrett: looks around (±25°, hold 1-3 s), at the driver after a hard hit, leans into turns, dips on bumps ----------
function dog(st, dt) { const r = st.r, P = push(st);
  st.glance = Math.max(0, st.glance - dt); if (P.hard > 26 && st.glance <= 0) { st.glance = 1.6; st.hold = 0; }
  st.hold -= dt; if (st.hold < 0) { st.hold = 1 + rnd() * 2; st.hyT = (rnd() - .5) * .87; st.hpT = (rnd() - .4) * .12; }
  let want = st.hyT; if (st.glance > 0 && driverAt) { const d = driverAt(); if (d) want = clamp(yawTo(st, d.x, d.z), .44); }
  if (st.howl > 0) { st.howl -= dt; want = 0; }   /* Howl at the Moon: nose up to the sky while he howls (Batch 25) */
  st.hy = ease(st.hy, clamp(want, .44), dt * 4); st.hp = ease(st.hp, st.howl > 0 ? HOWL_P : st.hpT || 0, dt * (st.howl > 0 ? 5 : 3));
  turn(r.head, UP, st.hy, r.axis, st.hp + st.dip * 1.2);
  st.roll = ease(st.roll, clamp(P.side / 9.8 * .3, .14), dt * 4);    // into the turn, at most 8°
  const bump = clamp(-(P.up) / 9.8, 1.5); st.dip = ease(st.dip, Math.max(0, bump) * .05, dt * 8);
  turn(r.body, r.front, st.roll); r.body.position.y = r.body.userData.p0.y - st.dip * r.H * .5; }

// ---------- the riders: lean (±8°), brace on bumps (3-6°), idle sway (±1.5°, 3-5 s), look around (±22°, 1-4 s), win bounce ----------
function rider(st, dt) { const r = st.r, P = push(st);
  st.roll = ease(st.roll, clamp(P.side / 9.8 * .28, .14), dt * 4);
  const jolt = clamp(Math.abs(P.up) / 9.8, 2); st.pitch = ease(st.pitch, -Math.min(.1, .05 * jolt), dt * (jolt > .3 ? 10 : 2.5));
  st.sway += dt * 6.283 * st.swf; const sway = Math.sin(st.sway) * .026;
  let bp = 0, by = 0; if (st.win >= 0) { st.win += dt; const w = st.win; if (w < 1.3) { const b = Math.max(0, Math.sin(w / .65 * Math.PI)); bp = b * .07; by = b * .02; } else st.win = -1; }
  turn(r.body, r.front, st.roll + sway * .3, r.axis, st.pitch + bp + sway * .4);
  r.body.position.y = r.body.userData.p0.y + by / (r.fix.scale.x * r.root.scale.x || 1);
  // head
  st.glance = Math.max(0, st.glance - dt); if (P.hard > 26 && st.glance <= 0 && !st.driver) { st.glance = 1.4; st.hold = 0; }
  st.hold -= dt; if (st.hold < 0) { st.hold = 1 + rnd() * 3; const shot = st.seat === 'shot' && rnd() < .3; st.lookDriver = shot ? 1.2 + rnd() : 0; st.hyT = st.driver ? (rnd() - .5) * .3 : (rnd() - .5) * .76; st.hpT = (rnd() - .5) * .08; }
  st.lookDriver = Math.max(0, (st.lookDriver || 0) - dt);
  let want = st.hyT; if ((st.glance > 0 || st.lookDriver > 0 || st.win >= 0) && !st.driver && driverAt) { const d = driverAt(); if (d) want = yawTo(st, d.x, d.z); }
  if (st.win >= 0 && st.driver) want = 0;
  st.hy = ease(st.hy, clamp(want, .38), dt * 3.5); st.hp = ease(st.hp, (st.win >= 0 ? .12 : st.hpT || 0) - Math.min(.08, jolt * .03), dt * 4);
  turn(r.head, UP, st.hy, r.axis, st.hp); }
