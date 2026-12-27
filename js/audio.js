// Sound (Batch 20): almost everything is made here from scratch with Web Audio, with no paid sounds, and it stays light so
// the drive stays smooth. The audio session is set to "ambient" where Safari supports it, so the family's own music app can keep playing.
// Michael's own recordings (the General, Barrett, the family yelling "Aurrera!") drop in through REC below: list a file there and it
// takes over from the made-up sound for that part; with nothing listed, nothing extra is downloaded.
// engine: the real General, from Michael's video of Landon driving it (Dec 25), squeaks taken out. Each loop is { f, hz: engine turns a second in
// the file, at: where the loop starts, len: its length, both in seconds }. low, steady (cruising) and pull (on the gas) carry the driving. idle and rev are
// open slots: with nothing in them engine B plays the idle and the revs, and a recording listed there takes over by itself.
const REC = { engine: { low: { f: 'low.mp3', hz: 38, at: .12, len: 5 }, steady: { f: 'steady.mp3', hz: 75, at: .12, len: 4.986667 }, pull: { f: 'pull.mp3', hz: 66.99982, at: .12, len: 4.179116 }, idle: { f: 'idle.mp3', hz: 22.6, at: .12, len: 8.407823 },
    start: { f: 'start.mp3', sync: 1.62683 }, off: { f: 'off.mp3' }, rev1: { f: 'rev1.mp3', fall: 1.15, sync: 2.21454 }, rev2: { f: 'rev2.mp3', fall: 1.6, sync: 4.98729 }, rev3: { f: 'rev3.mp3', fall: .9, sync: 5.75184 }, rev4: { f: 'rev4.mp3', sync: 6.59686 } }, barks: { urgent: 'urgent.mp3', normal: 'normal.mp3', calm: 'calm.mp3' }, aurrera: [] };   // barks: Barrett himself, in audio/barrett (Dec 25)
let ctx = null, master, comp, runBus, fxBus, worldBus, engBus;
let E = null, G = null, W = null;   // engine, ground and weather voices, built once on the first tap
let last = { surf: 'graded', creek: false, v: 0, vy: 0 }, jit = 0, jitT = 0, rumbleT = 0, thT = 0, critT = 0, wxNow = {};

// ---------- small helpers ----------
// tools/test can record what the game asks of the sound during a drive and play it back offline to make clips
const tr = (n, a) => { const T = globalThis.__sndTrace; if (T) T.push([globalThis.__sndT || 0, n, a]); };
const now = () => ctx.currentTime;
const set = (p, v, tc = .1) => p.setTargetAtTime(v, now(), tc);
function noiseBuf(sec, fill) { const sr = ctx.sampleRate, b = ctx.createBuffer(1, Math.floor(sr * sec), sr), d = b.getChannelData(0); fill(d, sr); return b; }
function loop(buf, rate = 1, to) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; if (to) s.connect(to); s.start(); return s; }
function filt(type, f, q = .7, gain = 0) { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.gain.value = gain; return x; }
function gain(v = 0, to) { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
function chain(...n) { for (let i = 0; i + 1 < n.length; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
// white noise, and a smoothed random wobble that never repeats in a way you can hear (an odd length, played at changing speeds)
let WHITE = null, WOB = null, GRIT = null, DROPS = null;
function bufs() {
  WHITE = noiseBuf(2.7, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  WOB = noiseBuf(7.3, (d, sr) => { let v = 0, tgt = 0; for (let i = 0; i < d.length; i++) { if (i % Math.floor(sr / 23) === 0) tgt = Math.random() * 2 - 1; v += (tgt - v) * .0025; d[i] = v; } });
  // gravel: thousands of tiny stone clicks, each a short decaying tick at a random time and loudness
  GRIT = noiseBuf(3.1, (d, sr) => { for (let k = 0; k < 3.1 * 520; k++) { const i0 = Math.floor(Math.random() * d.length), a = Math.pow(Math.random(), 2.2), len = 40 + Math.random() * 220; for (let j = 0; j < len && i0 + j < d.length; j++) d[i0 + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / (len * .25)); } });
  // rain: drops on the roof and the dirt, sparse and uneven
  DROPS = noiseBuf(2.9, (d, sr) => { for (let k = 0; k < 2.9 * 260; k++) { const i0 = Math.floor(Math.random() * d.length), a = .2 + Math.random() * .8, f = 900 + Math.random() * 2600; for (let j = 0; j < 300 && i0 + j < d.length; j++) d[i0 + j] += Math.sin(j / sr * f * 6.283) * a * Math.exp(-j / 45); } });
}
function shot(buf, to, { rate = 1, at = 0, gain: gv = 1 } = {}) { const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; const g = gain(gv, to); s.connect(g); s.start(now() + at); return { s, g }; }
function tone(type, f, at, dur, peak, to, f2) { const o = ctx.createOscillator(), g = gain(0, to), t = now() + at; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + Math.min(.015, dur * .2)); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); o.start(t); o.stop(t + dur + .05); return o; }
function burst(dur, f, q, peak, to, at = 0, type = 'bandpass') { const t = now() + at, s = ctx.createBufferSource(); s.buffer = WHITE; const bp = filt(type, f, q), g = gain(0, to);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + dur); chain(s, bp, g); s.start(t, Math.random() * 2); s.stop(t + dur + .05); return bp; }

// ---------- the first tap ----------
export function unlock() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return; }
  queueMicrotask(() => { if (ctx) { musicWarm(); const k = musWant; musWant = null; music(k); } });   // music asked for before the first tap starts now
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {}
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  build(new AC());
  // iPhone Safari can suspend or "interrupt" the sound (a call, the lock screen, another app): wake it again on the next touch or when the page comes back
  const wake = () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); };
  addEventListener('touchend', wake, { passive: true }); addEventListener('pointerup', wake, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
}
// tools/test can build the same sound on an offline context to record clips (Batch 20 pictures page)
export function build(c) {
  ctx = c; bufs();
  // the mix: a soft ceiling, so nothing ever clips however much stacks up (a curve that's straight up to 0.6, then bends smoothly under 1).
  // No compressor: Safari and Chrome add their own make-up loudness to one, and the family's music has to sit comfortably under the drive.
  const ceil = ctx.createWaveShaper(); { const k = new Float32Array(2048); for (let i = 0; i < k.length; i++) { const x = i / 1023.5 - 1, a = Math.abs(x); k[i] = Math.sign(x) * (a < .6 ? a : .6 + .38 * Math.tanh((a - .6) / .38)); } ceil.curve = k; }
  comp = ceil; master = gain(.9); softF = filt('lowpass', 20000, .5); chain(master, softF, ceil, ctx.destination);
  runBus = gain(0, master); fxBus = gain(1, master); worldBus = gain(0, master); engBus = gain(1, runBus);
  buildEngine(); buildGround(); buildWeather();
  recEngine();
  barkLoad();
  return ctx;
}

// ---------- the General's engine (a ProStar twin through a CVT) ----------
// Two layers on the same firing note: a round, lumpy idle and a brighter, rougher pull on the gas, with an intake breath on top and a faint belt
// whine underneath. The note follows the revs; a slow random wobble on pitch and loudness keeps it alive, so nothing sounds like a loop.
// Engine tone (Michael, Dec 25: "Make the new sound even lower and throatier!"). b20 is the first Batch 20 engine; a is lower and throatier;
// b goes as far as it can while still sounding like the General. Each: firing note, half-order lope, exhaust rasp, chest (low mids, which
// a phone speaker can play), idle lope, bark on the gas, burble when you let off, belt whine, top-end cut, level.
const TONES = {
  b20: { pitch: 1, half: .38, rasp: 0, chest: 0, body: 7, floor: 260, lope: .2, bark: 0, burble: 0, belt: 1, top: 1, lv: 1 },
  a:   { pitch: .8, half: .55, rasp: .08, chest: 6, body: 2.5, floor: 360, lope: .3, bark: .5, burble: .6, belt: .4, top: .7, lv: .93 },
  b:   { pitch: .66, half: .72, rasp: .13, chest: 9, body: 0, floor: 430, lope: .38, bark: .8, burble: 1, belt: .25, top: .55, lv: 1 } };
let TONE = TONES.b;   // Michael's pick, Dec 25: engine B, until his own recordings of the General replace it
function buildEngine() {
  const T = TONE, N = 24, re = new Float32Array(N), im = new Float32Array(N); for (let n = 1; n < N; n++) im[n] = (n === 2 ? 1.25 : n === 3 ? .9 + T.chest * .03 : 1) / Math.pow(n, .95 + (1 - T.top) * .5) * (n % 4 === 0 ? .6 : 1);
  const wave = ctx.createPeriodicWave(re, im);
  const shape = ctx.createWaveShaper(); { const k = new Float32Array(1024); for (let i = 0; i < k.length; i++) { const x = i / 511.5 - 1; k[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); } shape.curve = k; shape.oversample = '2x'; }
  const drive = gain(.6), lp = filt('lowpass', 400, .8), body = filt('peaking', 105, 1.1, T.body), chest = filt('peaking', 320, .8, T.chest), out = gain(0, engBus);
  const lump = gain(1);   // the lumpy idle and the combustion wobble ride on this
  chain(drive, shape, lp, body, chest, lump, out);
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g1 = gain(.75, drive), g2 = gain(T.half, drive);
  o1.setPeriodicWave(wave); o2.setPeriodicWave(wave); o1.frequency.value = 22; o2.frequency.value = 11; o1.connect(g1); o2.connect(g2); o1.start(); o2.start();
  const wob = loop(WOB, 1), wobD = gain(.22); wob.connect(wobD); wobD.connect(lump.gain);
  const wobP = loop(WOB, .37), wobPD = gain(0); wobP.connect(wobPD); wobPD.connect(o1.frequency); wobPD.connect(o2.frequency);
  // exhaust rasp: grit in the low mids that pulses with every firing, so it rides on the note instead of hissing over it
  const rN = loop(WHITE, .6), rBP = filt('bandpass', 380, 1.1), rAM = gain(0), rG = gain(0, out); chain(rN, rBP, rAM, rG); const rD = gain(1); o2.connect(rD); rD.connect(rAM.gain);
  // intake and exhaust breath on the gas
  const inN = loop(WHITE, .7), inBP = filt('bandpass', 700, 1.1), inG = gain(0, engBus); chain(inN, inBP, inG);
  // the belt: a thin whine that rises with road speed
  const belt = ctx.createOscillator(), beltG = gain(0, engBus); belt.type = 'sine'; belt.frequency.value = 300; belt.connect(beltG); belt.start();
  E = { o1, o2, drive, lp, out, wobD, wobPD, inBP, inG, belt, beltG, rBP, rG, rpm: 1250, thr: 0, kickT: -9, boostT: -9, barkT: 0, popT: 0, offT: -9,
    shot: {}, st: null, rv: null, rvN: 0, gasAt: -9, held: 0, off: 0, th: 0, idA: 0, lt: 0, wasRoll: 0 };
}
// letting off from high revs: a few low pops and gurgles in the exhaust, fading out
function burble(n) { for (let k = 0; k < n; k++) { const at = .06 + k * (.09 + Math.random() * .12) + Math.random() * .05, lv = (.05 + Math.random() * .05) * TONE.burble * (1 - k / (n + 1));
  burst(.05 + Math.random() * .05, 260 + Math.random() * 260, 1.4, lv, engBus, at); tone('sine', 70 + Math.random() * 40, at, .07, lv * .7, engBus, 45); } }
// the real engine: the files come down while the menu is up, and every loop starts on the same instant and turns at the same engine speed, so they stay
// in step and fade into each other without a dip. Until they're here (or with no signal) engine B plays everything, as before.
const ENG_RAW = {}, near01 = (x, a, b) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const engGet = k => ENG_RAW[k] ||= fetch(new URL(`../audio/engine/${REC.engine[k].f}${new URL(import.meta.url).search}`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null).then(b => { if (!b) ENG_RAW[k] = null; return b; });
if (typeof window !== 'undefined') setTimeout(() => { for (const k in REC.engine) if (REC.engine[k]) engGet(k); }, 1200);
async function recEngine() {
  const c = ctx, ks = Object.keys(REC.engine).filter(k => REC.engine[k]);
  const bufs = await Promise.all(ks.map(k => engGet(k).then(b => b && new Promise((ok, no) => c.decodeAudioData(b.slice(0), ok, no))).catch(() => null)));
  if (c !== ctx || !E || E.rec || ['low', 'steady', 'pull'].some(k => !bufs[ks.indexOf(k)])) return;
  const L = {}, t0 = now() + .06, f = crankHz(E.rpm), tone = E.tone = filt('highshelf', 480, .7); tone.connect(engBus); ks.forEach((k, i) => { if (!bufs[i]) return; const q = REC.engine[k]; if (!q.hz) { E.shot[k] = bufs[i]; return; } const s = c.createBufferSource(), g = gain(0, k === 'idle' ? engBus : tone); s.buffer = bufs[i]; s.loop = true; s.loopStart = q.at; s.loopEnd = q.at + q.len; s.playbackRate.value = f / q.hz; s.connect(g); s.start(t0, q.at); L[k] = { s, g, hz: q.hz }; });
  E.rec = L; E.th = E.idA = 0; E.lt = t0;
}
// engine turns a second for the revs the game asks for. Engine B turns slower than the real one on purpose (lower and throatier, Michael's pick);
// a real idle, once it's in, starts at its own speed and meets the same top end
const crankHz = rpm => { const u = Math.max(0, 1 - (rpm - 1250) / 7500), lo = REC.engine.idle ? REC.engine.idle.hz - 1250 / 60 * TONE.pitch : 0; return rpm / 60 * TONE.pitch + lo * u * u * u; };
// Michael's own General (Dec 26): she starts up at the beginning of a run, revs on a stab of the gas, and shuts off at the end.
// Each is played once through its own volume, so pulling away can take over from it at any moment.
const IDLE_LV = .55, REVS = ['rev1', 'rev3', 'rev2', 'rev4']; let wantStart = false, offWant = null;
function engShot(k, from = 0) { const b = E.shot[k]; if (!b) return null; const t = now(), s = ctx.createBufferSource(), g = gain(IDLE_LV, engBus); s.buffer = b; if (from) { g.gain.value = 0; g.gain.setTargetAtTime(IDLE_LV, t, .015); } s.connect(g); s.start(t, from); if (REC.engine[k].sync != null) idleFrom(REC.engine[k].sync + from); return { k, s, g, t0: t - from, len: b.duration }; }
// Every start and rev ends on the idle itself, so the idle loop picks up on the very beat the recording leaves off (sync: where in the loop that is).
// Rolling to a stop does the same from the beat the driving loops are on, 40 beats further along (the idle holds the low loop's own tone, and the same stretch twice would swirl). E.th = beats turned since the loops began, E.idA = seconds into the idle loop.
function idleFrom(sec) { const R = E?.rec?.idle; if (!R) return; const t = now(), q = REC.engine.idle, s = ctx.createBufferSource(), g = gain(0, engBus), old = R.g; E.idA = sec % q.len;
  old.gain.cancelScheduledValues(t); old.gain.setTargetAtTime(0, t, .04); try { R.s.stop(t + .3); } catch {} s.buffer = R.s.buffer; s.loop = true; s.loopStart = q.at; s.loopEnd = q.at + q.len; s.connect(g); s.start(t, q.at + E.idA); R.s = s; R.g = g; }
function shotStop(q, tau = .03) { if (!q) return; const t = now(); q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, tau); try { q.s.stop(t + tau * 6); } catch {} }
// the lauburu boost on the real engine: revs and loudness climb hard, sag as the belt catches up, climb again and ease off. Never a held note.
function boostNow(t) { const a = t - E.boostT + 4; if (!(a > 0 && a < 4.4)) return [0, 0]; const up = near01(a, 0, .45) * (1 - near01(a, 3.3, 4.4)), sag = near01(a, .5, 1.7) * (1 - near01(a, 2, 3.2));
  return [up * (.15 - .07 * sag + .012 * Math.sin(a * 7.3) + .009 * Math.sin(a * 12.7 + 1)), up * (1 - .25 * sag + .08 * Math.sin(a * 5.1))]; }
export function startUp() { tr('startUp', []); wantStart = true; offWant = null; if (E) { shotStop(E.st); shotStop(E.rv); shotStop(E.of); E.st = E.rv = E.of = null; E.off = 0; } }
// shut her off after `sec` seconds, once she has rolled down to a crawl (soon: right away, however fast)
export function shutOff(sec, soon = false) { tr('shutOff', [sec, soon]); if (!ctx) return; offWant = { at: now() + sec, soon }; }

// ---------- tires and ground ----------
// One rolling rumble whose color changes with the ground, plus the crunch of loose stones, the hiss of sand, the slop of mud, the drum of
// washboard, brush on the skid plate off the road, and creek water. Each fades in and out with what's under the tires.
const SURF = {   // rumble level and brightness, stone crunch, fine hiss, sand, mud
  graded: [.65, 520, .25, .55, 0, 0], ruts: [.8, 420, .35, .4, 0, 0], two: [.8, 400, .3, .35, 0, 0], gravel: [.75, 600, .9, .6, 0, 0],
  dirt: [1, 330, .4, .3, 0, 0], sand: [.45, 260, .08, .1, 1, 0], mud: [.55, 230, 0, 0, 0, 1] };
function buildGround() {
  const gBus = gain(1, runBus);
  const rN = loop(WHITE, .45), rLP = filt('lowpass', 400, .5), rG = gain(0), rAM = gain(1, gBus); chain(rN, rLP, rG, rAM);
  const cN = loop(GRIT, 1), cBP = filt('bandpass', 2300, .8), cG = gain(0, gBus); chain(cN, cBP, cG);
  const hN = loop(WHITE, 1.1), hHP = filt('highpass', 3200, .5), hG = gain(0, gBus); chain(hN, hHP, hG);
  const sN = loop(WHITE, .8), sBP = filt('bandpass', 620, .45), sG = gain(0, gBus); chain(sN, sBP, sG);
  const mN = loop(WHITE, .5), mLP = filt('lowpass', 420, 1.6), mAM = gain(.5), mG = gain(0, gBus); chain(mN, mLP, mAM, mG); { const w = loop(WOB, 3.4), d = gain(.6); w.connect(d); d.connect(mAM.gain); }
  // washboard: the whole rumble pulses at the rate the tires hit the ripples, with a low drum under it
  const wb = ctx.createOscillator(), wbD = gain(0), wbLP = filt('lowpass', 140, .7), wbG = gain(0, gBus); wb.type = 'triangle'; wb.frequency.value = 18; wb.connect(wbD); wbD.connect(rAM.gain); wb.connect(wbLP); wbLP.connect(wbG); wb.start();
  // sagebrush and grass brushing the skid plate when you're off the road
  const bN = loop(WHITE, 1.3), bBP = filt('bandpass', 1500, .6), bAM = gain(0), bG = gain(0, gBus); chain(bN, bBP, bAM, bG); { const w = loop(WOB, 6.1), d = gain(1.4); w.connect(d); d.connect(bAM.gain); }
  // creek water around the tires
  const wN = loop(WHITE, .9), wBP = filt('bandpass', 1700, .6), wLP = filt('lowpass', 500, .7), wG = gain(0, gBus); wN.connect(wBP); wN.connect(wLP); wBP.connect(wG); wLP.connect(wG); { const w = loop(WOB, 4.7), d = gain(500); w.connect(d); d.connect(wBP.frequency); }
  // tires sliding: a scrub whose pitch depends on the ground
  const kN = loop(WHITE, .8), kBP = filt('bandpass', 1600, .9), kG = gain(0, gBus); chain(kN, kBP, kG);
  G = { rLP, rG, cN, cBP, cG, hG, sG, mG, wb, wbD, wbG, bG, wG, kBP, kG };
}

// ---------- weather and the world around you ----------
function buildWeather() {
  // wind: a low push and a higher whistle, both breathing with slow random gusts
  const n1 = loop(WHITE, .35), lp = filt('lowpass', 320, .6), gst = gain(.7), g1 = gain(0, worldBus); chain(n1, lp, gst, g1);
  const n2 = loop(WHITE, .6), bp = filt('bandpass', 900, 2.2), g2 = gain(0, worldBus); chain(n2, bp, gst); gst.connect(g2);
  { const w = loop(WOB, .9), d = gain(.55); w.connect(d); d.connect(gst.gain); const w2 = loop(WOB, .23), d2 = gain(350); w2.connect(d2); d2.connect(bp.frequency); }
  // dust storm grit, rain drops and their hiss, and the hush of snow
  const dN = loop(GRIT, .6), dHP = filt('highpass', 2500, .5), dG = gain(0, worldBus); chain(dN, dHP, dG);
  const rN = loop(DROPS, 1), rG = gain(0, worldBus); rN.connect(rG); const rhN = loop(WHITE, 1.2), rhHP = filt('highpass', 5000, .5), rhG = gain(0, worldBus); chain(rhN, rhHP, rhG);
  const air = loop(WHITE, .5), aBP = filt('bandpass', 500, .4), aG = gain(0, worldBus); chain(air, aBP, aG);   // air rushing past at speed
  W = { g1, g2, dG, rG, rhG, aG };
}

// ---------- every frame of a run ----------
// speed m/s, throttle 0-1, off the road, wind 0-1, sound on, slide amount, and what's under the tires:
// x = { surf: ground kind, wash: 0-1 washboard, creek: in a creek, vy: up-down speed of the General, wx: { rain, snow, dust, night } }
export function update(speed, throttle, offroad, wind, on, slide = 0, x = {}) { tr('update', [speed, throttle, offroad, wind, on, slide, x]);
  if (!ctx) return; const t = now(), v = Math.abs(speed), sv = Math.min(1, v / 26);
  set(runBus.gain, on ? 1 : 0, .05); set(worldBus.gain, on ? 1 : 0, .3);
  // revs: the CVT jumps the revs up when you press the gas, then the belt carries the speed, like the real General
  const rpm = 1250 + sv * 3900 + throttle * (2100 + sv * 1500); E.rpm += (rpm - E.rpm) * .35;
  if (t > jitT) { jitT = t + .3 + Math.random() * .5; jit = (Math.random() - .5) * .018; }
  const T = TONE, [bUp, bLv] = E.rec?.idle ? boostNow(t) : [0, 0], f = (E.rec?.idle ? crankHz(E.rpm) : E.rpm / 60 * T.pitch) * (1 + jit) * (1 + bUp), idle = 1 - Math.min(1, (E.rpm - 1250) / 2500);
  const shotOn = !!(E.st || E.rv), idRate = E.rec?.idle ? shotOn ? 1 : Math.min(1.45, f / E.rec.idle.hz) : 1; if (E.rec) { const dt = Math.max(0, t - E.lt); E.th += E.fNow ? E.fNow / 2 * dt : 0; E.idA += (E.idR || 1) * dt; if (t > E.lt) E.lt = t; E.fNow = f; E.idR = idRate; }
  // a stab of the gas barks: the note jumps up a little and opens for a quarter second; letting off from high revs burbles
  if (throttle - E.thr > .35 && t > E.barkT) E.barkT = t + .28; const barking = t < E.barkT ? T.bark : 0;
  if (E.thr > .5 && throttle < .08 && E.rpm > 3000 && t > E.popT && T.burble && !E.rec?.idle) { E.popT = t + 1.5; burble(3 + Math.floor(Math.random() * 3 + T.burble * 2)); }
  const stab = throttle - E.thr > .35, letOff = E.thr - throttle > .35; if (stab) { E.kickT = t; E.gasAt = t; }
  if (E.rec?.idle && on) {   // the one-time sounds: starting, revving at a standstill, shutting off
    if (wantStart) { wantStart = false; E.st = engShot('start'); }
    const busy = E.st && t < E.st.t0 + .8;
    if (offWant && t > offWant.at && (offWant.soon || v < 6) && !E.off) { shotStop(E.st, .08); shotStop(E.rv, .08); E.st = E.rv = null; const bt = 2 / REC.engine.idle.hz; E.of = engShot('off', (offWant.soon ? 5 * bt : 0) + E.idA % bt); E.off = 1; offWant = null; }
    if (!E.off && !busy && v < 3 && (stab && t - (E.rv?.t0 ?? -9) > .3 || letOff && E.held > .5)) { let k = REVS[E.rvN++ % 4], from = 0; if (!stab) { if (k === 'rev4') k = REVS[E.rvN++ % 4]; from = REC.engine[k].fall; } shotStop(E.rv); shotStop(E.st, .06); E.st = null; E.rv = engShot(k, from); }
  }
  E.thr = throttle;
  set(E.o1.frequency, f, .06); set(E.o2.frequency, f / 2, .06); set(E.wobPD.gain, f * .012, .2);
  set(E.drive.gain, .45 + throttle * .55 + barking * .4, .05); set(E.lp.frequency, T.floor + (f * 5 + throttle * 1500) * T.top + barking * 500, .07);
  set(E.wobD.gain, .1 + idle * T.lope - throttle * .05, .2);
  set(E.rBP.frequency, 260 + f * 3.2, .1); set(E.rG.gain, T.rasp * (.6 + idle * 1.1 + throttle * 1.4 + barking), .08);
  const coast = throttle < .05 && v > 6;   // off the gas at speed: quieter and darker, the engine braking against the belt
  const engLv = (.1 + throttle * .045 + sv * .02 + barking * .03) * T.lv * (coast ? .7 : 1);
  // how much of the sound is the real engine: all of it once she's rolling, engine B for the idle and the revs at a standstill
  const R = E.rec, kick = Math.exp(-(t - E.kickT) / .4), held = E.held = R?.idle ? near01(throttle, .3, .8) * near01(t - E.gasAt, .5, 1.1) * (E.off ? 0 : 1) : 0,
    rolling = !R ? 0 : R.idle ? Math.max(held, near01(f, 23, 31) * near01(v, 1.5, 6)) : near01(f, 21, 31) * near01(v, 1.5, 6), revs = R ? Math.min(1, Math.max(kick * .6, E.boostT > t && !R.idle ? .75 : 0, throttle * (1 - near01(v, 2, 9)) * .8)) : 0;
  const mine = R ? Math.sqrt(1 - rolling) : 1, bed = R?.idle ? 0 : .16 + revs * .3;   // engine B's share: all of it until the recordings are in, and none once the whole General is; the same goes for the intake breath, the belt whine and the let-off pops (Michael, Dec 26)
  set(E.out.gain, engLv * (!R ? 1 : R.idle ? Math.sqrt(rolling) * bed * (1 - E.off) : Math.max(mine, bed)), .06);
  set(E.inBP.frequency, (500 + f * 9) * (.6 + .4 * T.top), .1); set(E.inG.gain, throttle * (.018 + sv * .02) * (R ? R.idle ? 0 : .5 : 1), .08);
  set(E.belt.frequency, 220 + v * 38, .15); set(E.beltG.gain, R?.idle ? 0 : (.0035 * sv + (coast ? .003 * sv : 0)) * T.belt, .2);
  if (R) { const lv = ENG_LV * (R.idle ? 1.12 : 1) * (.62 + throttle * .3 + sv * .12) * (coast ? R.idle ? .78 : .6 : 1) * (1 + .38 * bLv), hi = near01(f, 36, 50), roll = Math.sqrt(rolling), base = lv * roll * (1 - E.off), gas = .2 + throttle * .8;
    for (const k in R) set(R[k].s.playbackRate, k === 'idle' ? idRate : f / R[k].hz, .06);
    set(R.low.g.gain, base * (1 - hi), .08); set(R.steady.g.gain, base * hi * (1 - gas), .1); set(R.pull.g.gain, base * hi * gas, .1);
    set(E.tone.gain, R.idle ? -6.5 * near01(f, 62, 77) : 0, .08);   // the harder she turns, the brighter the loops get: hold the idle's tone
    if (R.idle) {   // idle steps aside for a start or a rev and comes back up as it dies down; rolling away fades all three
      const up = (q, d) => q ? Math.sin(Math.PI / 2 * Math.min(1, Math.max(0, (t - q.t0 - q.len + d) / d))) ** 2 : 1, away = Math.sqrt(1 - rolling); if (E.wasRoll > .995 && rolling <= .995 && !shotOn) idleFrom((E.th + 40) / 95 * REC.engine.idle.len); E.wasRoll = rolling;
      set(R.idle.g.gain, IDLE_LV * away * Math.min(up(E.st, 1.5), up(E.rv, .65)) * (1 - E.off), .04);
      if (E.st) set(E.st.g.gain, IDLE_LV * away, .06); if (E.rv) set(E.rv.g.gain, IDLE_LV * (stab ? 1 : away), .06);
      if (E.st && t > E.st.t0 + E.st.len) E.st = null; if (E.rv && t > E.rv.t0 + E.rv.len) E.rv = null; } }
  // ground
  const k = x.creek ? 'mud' : (x.surf || (offroad ? 'dirt' : 'graded')), P = SURF[k] || SURF.dirt, roll = Math.min(1, v / 18), wet = x.wx?.rain ? .6 : 1;
  set(G.rG.gain, P[0] * roll * .16, .15); set(G.rLP.frequency, P[1] + v * 14, .15);
  set(G.cN.playbackRate, .55 + v / 22, .1); set(G.cG.gain, P[2] * roll * .1 * wet, .15); set(G.hG.gain, P[3] * roll * .022 * wet * (x.wx?.snow ? .4 : 1), .15);
  set(G.sG.gain, P[4] * roll * .07, .2); set(G.mG.gain, (P[5] + (x.wx?.rain && offroad ? .3 : 0)) * roll * .09, .2);
  const wash = (x.wash || 0) * Math.min(1, v / 6);
  set(G.wb.frequency, Math.max(4, v / .72), .05); set(G.wbD.gain, wash * .7, .1); set(G.wbG.gain, wash * .1, .1);
  set(G.bG.gain, offroad && k !== 'sand' ? roll * .05 : 0, .15);
  set(G.wG.gain, x.creek ? Math.min(1, v / 8) * .15 + .02 : 0, .12);
  if (x.creek && !last.creek && v > 2) splash(Math.min(1.4, v / 8));
  const kf = { gravel: 2300, graded: 1900, ruts: 1700, two: 1700, dirt: 1400, sand: 900, mud: 600 }[k] || 1500; set(G.kBP.frequency, kf, .1);
  set(G.kG.gain, Math.min(.12, Math.max(0, slide - .05) * .9 * Math.min(1, v / 12)), .06);
  // a landing: the General was coming down fast and the ground stopped it
  const vy = x.vy || 0; if (on && last.vy < -2.2 && vy > last.vy + 2 && t > rumbleT) { land(Math.min(1.5, -last.vy / 4)); rumbleT = t + .35; }
  // weather
  const wxx = x.wx || {}; wxNow = wxx;
  set(W.g1.gain, wind * .13 + (wxx.dust ? .05 : 0), .5); set(W.g2.gain, wind * .035, .5); set(W.dG.gain, wxx.dust ? .035 * (.5 + wind) : 0, .6);
  set(W.rG.gain, wxx.rain ? .09 : 0, .8); set(W.rhG.gain, wxx.rain ? .02 : wxx.snow ? .006 : 0, .8); set(W.aG.gain, sv * sv * .05, .3);
  if (wxx.rain && Math.random() < .0006 && t > thT) { thunder(); thT = t + 25; }
  // now and then, far off: coyotes at night, a meadowlark in the daytime
  if (on && t > critT) { critT = t + 35 + Math.random() * 50; if (critT > 0 && t > 8) { if (wxx.night) coyote(.6); else if (!wxx.rain && !wxx.dust && !wxx.snow) meadowlark(.5); } }
  last = { surf: k, creek: !!x.creek, v, vy };
}
// silence the drive (pause, the end of a run): the engine, the tires and the weather fade out quickly; one-shots already playing finish
export function mute() { tr('mute', []); if (!ctx) return; const t = now(); runBus.gain.cancelScheduledValues(t); runBus.gain.setTargetAtTime(0, t, .04); worldBus.gain.setTargetAtTime(0, t, .08);
  if (amb0) for (const k of ['grass', 'river', 'steam']) amb0[k].gain.setTargetAtTime(0, t, .05); }
// a bark, Barrett's warning or anything loud pulls the engine down for a moment so it's heard
function duck(depth = .55, sec = .45) { const t = now(); engBus.gain.cancelScheduledValues(t); engBus.gain.setTargetAtTime(depth, t, .02); engBus.gain.setTargetAtTime(1, t + sec, .15); }

// ---------- one-shots ----------
export function horn(kind) { tr('horn', [kind || '']);
  if (!ctx) return; if (kind === 'moo' || kind === 'bell' || kind === 'whistle') return hornAlt(kind); const t = now(); const g = gain(0, fxBus), f = filt('lowpass', 1800); duck(.6, .6);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.setValueAtTime(.12, t + .45); g.gain.linearRampToValueAtTime(0, t + .55); f.connect(g);
  for (const fr of [392, 494]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + .6); }
}
// Batch 23 rewards for the horn: a cow's moo (Cattle Drive), the lead ewe's bell (Sheep Band) and a sheepdog whistle (Sheepdog)
function hornAlt(kind) { const t = now(); duck(.6, .9);
  if (kind === 'moo') { const g = gain(0, fxBus), f = filt('lowpass', 900), f2 = filt('bandpass', 520); f2.Q.value = 2.5; f.connect(g); f2.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .12); g.gain.setValueAtTime(.2, t + .7); g.gain.linearRampToValueAtTime(0, t + 1.05);
    for (const [fr, to] of [[150, 118], [151.5, 119]]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fr * .92, t); o.frequency.linearRampToValueAtTime(fr, t + .25); o.frequency.exponentialRampToValueAtTime(to, t + 1); o.connect(f); o.connect(f2); o.start(t); o.stop(t + 1.1); }
    return; }
  if (kind === 'bell') { for (const [fr, pk, d] of [[620, .13, 1.6], [1488, .06, 1.1], [2346, .035, .7], [3410, .02, .45]]) for (const k of [0, .42]) { const g = gain(0, fxBus), o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
      g.gain.setValueAtTime(0, t + k); g.gain.linearRampToValueAtTime(pk, t + k + .005); g.gain.exponentialRampToValueAtTime(.0005, t + k + d); o.connect(g); o.start(t + k); o.stop(t + k + d + .05); }
    return; }
  if (kind === 'whistle') { for (const [a, b, at, d] of [[1650, 2650, 0, .32], [2650, 1900, .42, .5]]) { const g = gain(0, fxBus), o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(a, t + at); o.frequency.exponentialRampToValueAtTime(b, t + at + d * .8);
      g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(.09, t + at + .03); g.gain.setValueAtTime(.09, t + at + d * .8); g.gain.linearRampToValueAtTime(0, t + at + d); o.connect(g); o.start(t + at); o.stop(t + at + d + .05); } } }
// Barrett: a big shepherd's woof, a throaty tone and a puff of breath through two mouth shapes. kind: 'happy' (a ball, a rabbit),
// 'warn' (he's slipping: two sharp woofs and a whine), 'out' (he hopped out). This one only plays until his real barks have loaded.
// his three: urgent and excited, normal, and his most normal (calm). The files come down when the game opens and are ready before the first run.
const BARK_RAW = {}, BARK = {};
function barkGet(k) { return BARK_RAW[k] ||= fetch(new URL(`../audio/barrett/${REC.barks[k]}${new URL(import.meta.url).search}`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null).then(b => { if (!b) BARK_RAW[k] = null; return b; }); }
function barkLoad() { for (const k in REC.barks || {}) if (!BARK[k]) barkGet(k).then(b => b && ctx && new Promise((ok, no) => ctx.decodeAudioData(b.slice(0), ok, no))).then(buf => { if (!buf) return;
  const d = buf.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .004) i++; BARK[k] = { buf, on: Math.max(0, i / buf.sampleRate - .002) }; }).catch(() => {}); }
if (typeof window !== 'undefined') setTimeout(() => { for (const k in REC.barks || {}) barkGet(k); }, 1500);
const ENG_LV = 1.5;   // how loud the real engine sits against everything else
const BARK_LV = .44, near = (v, by) => v * (1 + (Math.random() * 2 - 1) * by);   // a little different every time, so it never sounds like a loop
function woofReal(k, at = 0, lv = 1, rate = 1) { const b = BARK[k], s = ctx.createBufferSource(), g = gain(BARK_LV * near(lv, .1), fxBus); s.buffer = b.buf; s.playbackRate.value = near(rate, .025); s.connect(g); s.start(now() + at, b.on); }
export function bark(kind = 'happy') { tr('bark', [kind]);
  if (!ctx) return; duck(.45, kind === 'warn' ? .9 : .55);
  const pick = kind === 'happy' ? (Math.random() < .75 ? 'calm' : 'normal') : 'urgent', k = BARK[pick] ? pick : null;
  if (k) { woofReal(k); if (kind === 'warn') woofReal(k, near(.42, .08), .88, 1.03); return; }
  barkLoad();   // not here yet (no signal): the made-up bark below stands in
  const woof = (at, p, lv) => { const t = now() + at, o = ctx.createOscillator(), f1 = filt('bandpass', 520 * p, 4), f2 = filt('bandpass', 1350 * p, 5), g = gain(0, fxBus);
    o.type = 'sawtooth'; o.frequency.setValueAtTime(330 * p, t); o.frequency.linearRampToValueAtTime(410 * p, t + .03); o.frequency.exponentialRampToValueAtTime(190 * p, t + .16);
    o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .19); o.start(t); o.stop(t + .22);
    burst(.09, 1100 * p, 1.2, lv * .45, fxBus, at); };
  const p = .95 + Math.random() * .1;
  if (kind === 'warn') { woof(0, p, .55); woof(.24, p * 1.04, .6); const t = now() + .55, o = ctx.createOscillator(), f = filt('bandpass', 900, 3), g = gain(0, fxBus); o.type = 'triangle';
    o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(1050, t + .25); o.frequency.linearRampToValueAtTime(620, t + .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .08); g.gain.linearRampToValueAtTime(0, t + .6); o.connect(f); f.connect(g); o.start(t); o.stop(t + .65); }
  else if (kind === 'out') { woof(0, p * .95, .6); woof(.3, p * .92, .5); woof(.62, p * .9, .45); }
  else { woof(0, p * 1.05, .5); woof(.21, p * 1.1, .45); }
}
// a hit: a deep thud, the frame and skid plate banging, and grit, all scaled to how hard it was
export function thump(power = 1) { tr('thump', [power]);
  if (!ctx) return; const p = Math.min(2, Math.max(.2, power)); duck(.7, .3);
  tone('sine', 95, 0, .28, Math.min(.5, .2 * p), fxBus, 38);
  tone('triangle', 180 + Math.random() * 40, 0, .22, .05 * p, fxBus, 120);
  if (p > .5) { tone('square', 523 + Math.random() * 60, 0, .12, .018 * p, fxBus, 470); tone('square', 731 + Math.random() * 60, .01, .1, .014 * p, fxBus, 700); }
  burst(.18, 900, .7, .08 * p, fxBus); burst(.35, 2600, .6, .03 * p, fxBus, .03);
}
// coming down off a bump: the suspension takes it with a soft, low thud
export function land(power = 1) { tr('land', [power]); if (!ctx) return; tone('sine', 70, 0, .24, .16 * power, fxBus, 34); burst(.14, 380, .8, .05 * power, fxBus); tone('triangle', 240, .02, .08, .012 * power, fxBus, 200); }
// a tire going flat on an arrowhead: a hiss that fades
export function flat() { tr('flat', []); if (!ctx) return; const bp = burst(1.3, 5200, 1.5, .07, fxBus); bp.frequency.setTargetAtTime(3400, now(), .5); }
// splashing into a creek
export function splash(power = 1) { if (!ctx) return; burst(.6, 1300, .5, .14 * power, fxBus); burst(.9, 500, .6, .1 * power, fxBus, .04, 'lowpass'); for (let k = 0; k < 6; k++) tone('sine', 700 + Math.random() * 900, .05 + Math.random() * .4, .08, .02 * power, fxBus, 1400 + Math.random() * 800); }
// buttons and small rewards
export function click() { tr('click', []);
  if (!ctx || Math.abs(now() - lickAt) < .4) return; tone('triangle', 880, 0, .12, .07, fxBus); tone('triangle', 1320, .06, .14, .06, fxBus);
}
// good things picked up off the trail, each with its own sound: fuel glugs, water sloshes cool, a treat sparkles, anything else chimes
export function pickup(kind = 'other') { tr('pickup', [kind]);
  if (!ctx) return;
  if (kind === 'fuel') { [523.3, 659.3, 784].forEach((f, k) => tone('triangle', f, k * .07, .3, .07, fxBus)); for (let k = 0; k < 4; k++) tone('sine', 180 + k * 30, .05 + k * .07, .09, .05, fxBus, 120 + k * 20); }
  else if (kind === 'water') { [587.3, 784, 987.8].forEach((f, k) => tone('sine', f, k * .07, .32, .075, fxBus)); burst(.35, 1800, .6, .03, fxBus, .05); }
  else if (kind === 'treat') { [1046.5, 1318.5, 1568, 2093].forEach((f, k) => tone('sine', f, k * .045, .22, .045, fxBus)); }
  else { tone('triangle', 784, 0, .2, .07, fxBus); tone('triangle', 1174.7, .08, .3, .07, fxBus); }
}
// far-off life: coyotes yipping at night, a meadowlark's falling song in the day, a cow lowing when the horn moves cattle
export function coyote(v = .6) { if (!ctx) return; const out = far(.12 * v); for (let k = 0; k < 4 + Math.floor(Math.random() * 3); k++) { const at = k * .23 + Math.random() * .1, b = 700 + Math.random() * 300; tone('triangle', b, at, .2, .5, out, b * 1.35); }
  tone('sine', 900, 1.3, 1.1, .4, out, 620); }
export function meadowlark(v = .5) { if (!ctx) return; const out = far(.08 * v); [[2600, .12], [3300, .1], [2900, .09], [2300, .14], [1900, .2]].reduce((at, [f, d]) => { tone('sine', f, at, d, .6, out, f * .85); return at + d * .9; }, 0); }
export function moo(v = .6) { tr('moo', [v]); if (!ctx) return; const t = now(), o = ctx.createOscillator(), f = filt('lowpass', 600, 4), g = gain(0, worldBus); o.type = 'sawtooth'; o.frequency.setValueAtTime(130, t); o.frequency.linearRampToValueAtTime(155, t + .4); o.frequency.linearRampToValueAtTime(110, t + 1.2);
  f.frequency.setValueAtTime(350, t); f.frequency.linearRampToValueAtTime(800, t + .4); f.frequency.linearRampToValueAtTime(300, t + 1.2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09 * v, t + .2); g.gain.linearRampToValueAtTime(0, t + 1.25); o.connect(f); f.connect(g); o.start(t); o.stop(t + 1.3); }
export function whinny(v = .6) { tr('whinny', [v]); if (!ctx) return; const t = now(), o = ctx.createOscillator(), f = filt('bandpass', 1200, 2), g = gain(0, worldBus), lfo = ctx.createOscillator(), lg = gain(60); lfo.frequency.value = 14; lfo.connect(lg); lg.connect(o.frequency);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.linearRampToValueAtTime(1300, t + .25); o.frequency.exponentialRampToValueAtTime(420, t + 1.1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * v, t + .1); g.gain.linearRampToValueAtTime(0, t + 1.15);
  o.connect(f); f.connect(g); o.start(t); lfo.start(t); o.stop(t + 1.2); lfo.stop(t + 1.2); }
function thunder() { const out = far(.25); burst(3.5, 90, .5, .6, out, 0, 'lowpass'); burst(2.5, 200, .5, .3, out, .3, 'lowpass'); }
// the family's "Aurrera!" on the boost, once their recording is in REC
let aurBufs = null;
export function aurrera() { tr('aurrera', []); if (!ctx || !REC.aurrera.length) return; if (!aurBufs) { aurBufs = []; REC.aurrera.forEach(async f => { try { const r = await fetch(new URL('../sounds/' + f, import.meta.url)); if (r.ok) aurBufs.push(await ctx.decodeAudioData(await r.arrayBuffer())); } catch {} }); return; }
  if (aurBufs.length) { duck(.5, 1); shot(aurBufs[Math.floor(Math.random() * aurBufs.length)], fxBus, { gain: .6 }); } }

export function split(ahead) { tr('split', [ahead]);   // a short two-note chime at each checkpoint: rising when you're ahead of the ghost, falling when behind
  if (!ctx) return; const notes = ahead ? [660, 990] : [620, 410]; notes.forEach((f, k) => tone('triangle', f, k * .11, .2, .11, fxBus));
}
// Batch 22: inside the whiteout at the Y everything goes soft and muffled (k from 0 to 1), then opens back up
let softF = null, softK = 0;
export function soften(k) { if (!ctx || !softF || Math.abs(k - softK) < .01) return; softK = k; const t = now(); softF.frequency.setTargetAtTime(20000 * Math.pow(1 - k, 2) + 650 * k, t, .15); master.gain.setTargetAtTime(.9 * (1 - .3 * k), t, .15); }
export function whoosh() { tr('whoosh', []);   // a long rush of air that rises and fades, for the ride through at the Y
  if (!ctx) return; const t = now(); const n = ctx.createBufferSource(); n.buffer = WHITE; n.loop = true; const f = filt('bandpass', 220, 1.2); f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(1800, t + 1.6); f.frequency.exponentialRampToValueAtTime(500, t + 3.4);
  const g = gain(0, fxBus); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .5); g.gain.setValueAtTime(.2, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 3.5);
  n.connect(f); f.connect(g); n.start(t); n.stop(t + 3.6);
  const o = ctx.createOscillator(), og = gain(0, fxBus); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(140, t + 2.6); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.08, t + .6); og.gain.linearRampToValueAtTime(0, t + 3.4); o.connect(og); o.start(t); o.stop(t + 3.5);
}

// a quiet score for the long drive home: slow open chords that swell and fade, a few soft high notes over them
let scoreG = null, scoreT = 0, scoreK = 0;
const CHORDS = [[146.8, 220, 370, 329.6], [123.5, 185, 293.7, 440], [98, 196, 246.9, 370], [110, 164.8, 277.2, 329.6]];
function scoreChord() { if (!ctx || !scoreG) return; const t = ctx.currentTime, ch = CHORDS[scoreK++ % CHORDS.length], f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; f.connect(scoreG);
  ch.forEach((fr, i) => { for (const dt of [-4, 4]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = fr; o.detune.value = dt;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .16 : .2, t + 2.4); g.gain.setValueAtTime(i ? .16 : .2, t + 5.2); g.gain.linearRampToValueAtTime(0, t + 8.5); o.connect(g); g.connect(f); o.start(t); o.stop(t + 8.6); } });
  if (scoreK % 2 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(), n = ch[2] * 2 * (Math.random() < .5 ? 1 : 1.122); o.type = 'sine'; o.frequency.value = n; g.gain.setValueAtTime(0, t + 1.5); g.gain.linearRampToValueAtTime(.07, t + 1.9); g.gain.exponentialRampToValueAtTime(.001, t + 4.8); o.connect(g); g.connect(scoreG); o.start(t + 1.5); o.stop(t + 5); } }
export function score(on, level = 1) { if (!ctx) return; const t = ctx.currentTime;
  if (on) { if (!scoreG) { scoreG = ctx.createGain(); scoreG.gain.value = 0; scoreG.connect(master); scoreChord(); scoreT = setInterval(scoreChord, 6500); } scoreG.gain.setTargetAtTime(.22 * level, t, 1.5); }
  else if (scoreG) { const g = scoreG; scoreG = null; clearInterval(scoreT); g.gain.setTargetAtTime(0, t, .6); setTimeout(() => g.disconnect(), 4000); } }

// out in the valley: an elk bugles, a wolf howls. Both far off, so soft and a little hollow.
function far(v) { const g = ctx.createGain(), d = ctx.createDelay(1), fb = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; g.gain.value = v; d.delayTime.value = .32; fb.gain.value = .32;
  g.connect(f); f.connect(master); f.connect(d); d.connect(fb); fb.connect(d); d.connect(master); setTimeout(() => { g.disconnect(); d.disconnect(); }, 9000); return g; }
export function bugle(v = .7) { if (!ctx) return; const t = ctx.currentTime, out = far(.16 * v);
  const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sine'; o2.type = 'triangle';
  for (const [x, m] of [[o, 1], [o2, 2]]) { x.frequency.setValueAtTime(380 * m, t); x.frequency.exponentialRampToValueAtTime(900 * m, t + .35); x.frequency.exponentialRampToValueAtTime(1450 * m, t + .9); x.frequency.setValueAtTime(1450 * m, t + 1.9); x.frequency.exponentialRampToValueAtTime(700 * m, t + 2.3); }
  lfo.frequency.value = 6.5; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + 2.6);
  const g2 = ctx.createGain(); g2.gain.value = .25; o2.connect(g2); g2.connect(g); o.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.6, t + .3); g.gain.setValueAtTime(.6, t + 1.8); g.gain.linearRampToValueAtTime(0, t + 2.4); g.connect(out);
  o.start(t); o2.start(t); o.stop(t + 2.5); o2.stop(t + 2.5);
  for (const k of [0, 1, 2]) { const q = ctx.createOscillator(), qg = ctx.createGain(), t0 = t + 2.6 + k * .32; q.type = 'sawtooth'; q.frequency.setValueAtTime(140, t0); q.frequency.exponentialRampToValueAtTime(90, t0 + .18); qg.gain.setValueAtTime(0, t0); qg.gain.linearRampToValueAtTime(.18, t0 + .03); qg.gain.exponentialRampToValueAtTime(.001, t0 + .22); q.connect(qg); qg.connect(out); q.start(t0); q.stop(t0 + .25); } }
export function howl(v = .7) { if (!ctx) return; const t = ctx.currentTime, out = far(.14 * v);
  for (const [k, d0, p] of [[0, 0, 1], [1, .9, 1.19], [2, 1.6, .87]]) { if (k && Math.random() < .3) continue; const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), t0 = t + d0; o.type = 'sine';
    o.frequency.setValueAtTime(330 * p, t0); o.frequency.exponentialRampToValueAtTime(620 * p, t0 + 1.1); o.frequency.setValueAtTime(620 * p, t0 + 2.4); o.frequency.exponentialRampToValueAtTime(410 * p, t0 + 3.6);
    lfo.frequency.value = 5; lg.gain.value = 7; lfo.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.55, t0 + .6); g.gain.setValueAtTime(.55, t0 + 2.6); g.gain.linearRampToValueAtTime(0, t0 + 3.7);
    o.connect(g); g.connect(out); o.start(t0); lfo.start(t0); o.stop(t0 + 3.8); lfo.stop(t0 + 3.8); } }

// the sounds of the far country (Michael, Batch 13): wind moving through the grass in slow gusts, the river, the hiss of the
// hot springs. Each is a loop of soft noise whose level follows how near you are; the game sets the levels every frame.
let amb0 = null;
function noiseLoop(rate = 1) { const buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .7 + w * .3; d[i] = i % 2 ? w : b; }
  const n = ctx.createBufferSource(); n.buffer = buf; n.loop = true; n.playbackRate.value = rate; n.start(); return n; }
function ambBuild() { const A = {}; const out = ctx.createGain(); out.gain.value = 1; out.connect(master);
  // grass: a breathy rustle with gusts that come and go
  { const n = noiseLoop(.9), bp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain(), gust = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), lfo2 = ctx.createOscillator(), lg2 = ctx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = .45; hp.type = 'highpass'; hp.frequency.value = 350; g.gain.value = 0; gust.gain.value = .55;
    lfo.frequency.value = .11; lg.gain.value = .35; lfo.connect(lg); lg.connect(gust.gain); lfo2.frequency.value = .043; lg2.gain.value = .2; lfo2.connect(lg2); lg2.connect(gust.gain); lfo.start(); lfo2.start();
    n.connect(hp); hp.connect(bp); bp.connect(gust); gust.connect(g); g.connect(out); A.grass = g; }
  // the river: a low, steady rush with a little babble on top
  { const n = noiseLoop(.6), lp = ctx.createBiquadFilter(), g = ctx.createGain(), n2 = noiseLoop(1.3), bp = ctx.createBiquadFilter(), g2 = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 700; bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 2.2; g2.gain.value = .25; lfo.frequency.value = 3.1; lg.gain.value = 600; lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    g.gain.value = 0; n.connect(lp); lp.connect(g); n2.connect(bp); bp.connect(g2); g2.connect(g); g.connect(out); A.river = g; }
  // steam: a bright hiss that flutters
  { const n = noiseLoop(1.1), hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), fl = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 2600; bp.type = 'peaking'; bp.frequency.value = 5200; bp.gain.value = 6; fl.gain.value = .8; lfo.frequency.value = 7; lg.gain.value = .2; lfo.connect(lg); lg.connect(fl.gain); lfo.start();
    g.gain.value = 0; n.connect(hp); hp.connect(bp); bp.connect(fl); fl.connect(g); g.connect(out); A.steam = g; }
  return A; }
export function amb(lv) { if (!ctx) return; if (!lv) { if (amb0) { const t = ctx.currentTime; for (const k of ['grass', 'river', 'steam']) amb0[k].gain.setTargetAtTime(0, t, .4); } return; }
  if (!amb0) amb0 = ambBuild(); const t = ctx.currentTime; amb0.grass.gain.setTargetAtTime(.07 * (lv.grass || 0), t, .8); amb0.river.gain.setTargetAtTime(.13 * (lv.river || 0), t, .6); amb0.steam.gain.setTargetAtTime(.06 * (lv.steam || 0), t, .4); }
// a bison close by: a deep grunt through the nose, sometimes two
export function grunt(v = .7) { if (!ctx) return; const t = ctx.currentTime; const n = 1 + (Math.random() < .4 ? 1 : 0);
  for (let k = 0; k < n; k++) { const t0 = t + k * .7, o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = .85 + Math.random() * .3;
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.setValueAtTime(380, t0); f.frequency.exponentialRampToValueAtTime(160, t0 + .55); f.Q.value = 3;
    for (const [x, m] of [[o, 1], [o2, .5]]) { x.frequency.setValueAtTime(92 * p * m, t0); x.frequency.exponentialRampToValueAtTime(64 * p * m, t0 + .55); x.connect(f); x.start(t0); x.stop(t0 + .7); }
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.3 * v, t0 + .06); g.gain.exponentialRampToValueAtTime(.001, t0 + .62); f.connect(g); g.connect(master); }
  // a short snort of breath after it
  const buf = ctx.createBuffer(1, ctx.sampleRate * .4, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const sn = ctx.createBufferSource(), sf = ctx.createBiquadFilter(), sg = ctx.createGain(); sn.buffer = buf; sf.type = 'bandpass'; sf.frequency.value = 800; sf.Q.value = .8; sg.gain.value = .12 * v; sn.connect(sf); sf.connect(sg); sg.connect(master); sn.start(t + .1 + n * .7); }
// a rattlesnake's rattle: a fast dry buzz of tiny clicks, rising then dying away (Batch 14)
export function rattle(v = .7) { if (!ctx) return; const t = ctx.currentTime, dur = 1.8, sr = ctx.sampleRate, buf = ctx.createBuffer(1, Math.floor(sr * dur), sr), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) { const tt = i / sr, rate = 48 + 10 * Math.sin(tt * 3), ph = (tt * rate) % 1, env = Math.min(1, tt / .15) * Math.min(1, (dur - tt) / .5); d[i] = (Math.random() * 2 - 1) * Math.exp(-ph * 14) * env; }
  const n = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 2400; bp.type = 'peaking'; bp.frequency.value = 6000; bp.gain.value = 5; g.gain.value = .32 * v;
  n.connect(hp); hp.connect(bp); bp.connect(g); g.connect(master); n.start(t); }
// the lauburu boost (Batch 17): a bright two-note chime for grabbing it, a rush of air, and the engine roaring up for four seconds
export function boost() { tr('boost', []); if (!ctx) return; const t = ctx.currentTime; E.boostT = t + 4;
  [[880, 0], [1318.5, .09]].forEach(([f, d]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.12, t + d + .01); g.gain.exponentialRampToValueAtTime(.001, t + d + .5); o.connect(g); g.connect(master); o.start(t + d); o.stop(t + d + .55); });
  const sr = ctx.sampleRate, buf = ctx.createBuffer(1, sr * 1.4, sr), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ctx.createBufferSource(); n.buffer = buf; const nf = ctx.createBiquadFilter(), real = !!E.rec?.idle; nf.type = 'bandpass'; nf.Q.value = real ? .9 : 1.4; nf.frequency.setValueAtTime(real ? 260 : 400, t); nf.frequency.exponentialRampToValueAtTime(real ? 700 : 2600, t + (real ? .5 : 1.1));
  const ng = ctx.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(real ? .05 : .16, t + (real ? .1 : .2)); ng.gain.linearRampToValueAtTime(0, t + (real ? .7 : 1.3)); n.connect(nf); nf.connect(ng); ng.connect(master); n.start(t); n.stop(t + 1.4);
  if (real) return;   // the push comes from the General itself (see boostNow); the made-up roar below sounded like a prop plane over it (Michael, Dec 26)
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + .7); f.frequency.linearRampToValueAtTime(700, t + 4.2);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .35); g.gain.setValueAtTime(.07, t + 3.3); g.gain.linearRampToValueAtTime(0, t + 4.3); f.connect(g); g.connect(master);
  for (const dt of [-7, 7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = dt; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(190, t + .8); o.frequency.setValueAtTime(190, t + 3.4); o.frequency.exponentialRampToValueAtTime(120, t + 4.3); o.connect(f); o.start(t); o.stop(t + 4.4); } }

// ---------- music (Batch 17): an original theme for the menus, driving music for the runs, a short sting at the finish ----------
// Western fingerpicked guitar with Basque touches (txistu, trikitixa, pandero), made from scratch by tools/music/compose.py.
// On by default with a switch the family can flip; the audio session stays "ambient", so their own music app can play
// alongside, and anyone who'd rather hear their own songs turns ours off once and the phone remembers.
export const MUSIC_LIVE = true;   // Michael picked menu theme A, Open road (Dec 25): the music plays, with its on/off switch
const MV = { theme: .5, drive: .26, finish: .55 }, MQ = new URL(import.meta.url).search;
let musG = null, musWant = null, musCur = null, musSrc = null, musDuck = 1; const MB = {}, MP = {};
let musOn = (() => { try { return localStorage.getItem('sxs-music') !== '0'; } catch { return true; } })();
function musLoad(k) { if (MB[k]) return Promise.resolve(MB[k]); if (MP[k]) return MP[k];
  return MP[k] = fetch(new URL(`../audio/music/${k}.mp3${MQ}`, import.meta.url)).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(buf => (MB[k] = buf)).catch(() => { MP[k] = null; return null; }); }
function musFade(src, g, to, sec) { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(to, t + sec); if (to === 0 && src) { try { src.stop(t + sec + .05); } catch {} } }
async function musStart(k) { if (!ctx || !musOn || !k) return; if (musCur === k && musSrc) return;
  const buf = await musLoad(k); if (!buf || musWant !== k) return; if (musCur === k && musSrc) return;
  if (!musG) { musG = ctx.createGain(); musG.gain.value = 1; musG.connect(master); }
  if (musSrc) musFade(musSrc.src, musSrc.g, 0, .9);
  const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = buf; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(musG); src.start();
  musFade(null, g, MV[k] * musDuck, 1.2); musSrc = { src, g, k }; musCur = k; }
// music('theme' | 'drive' | null): what should be playing now
export function music(k) { musWant = k; if (!ctx || !MUSIC_LIVE) return; if (!k || !musOn) { if (musSrc) { musFade(musSrc.src, musSrc.g, 0, .8); musSrc = null; musCur = null; } return; } musStart(k); }
export function musicDuck(on) { musDuck = on ? .35 : 1; if (ctx && musSrc) musFade(null, musSrc.g, MV[musSrc.k] * musDuck, .4); }
export async function musicSting() { music(null); if (!ctx || !musOn || !MUSIC_LIVE) return; stingAt = now(); if (stingAt - lickAt < 1.7) { lickStop(); badge(); }   // a badge earned right at the line: the finish tune goes first, the guitar follows
  const buf = await musLoad('finish'); if (!buf) return;
  if (!musG) { musG = ctx.createGain(); musG.connect(master); } const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = MV.finish; src.buffer = buf; src.connect(g); g.connect(musG); src.start(); }
// ---------- the small real sounds (Dec 25, Michael's picks): a guitar lick for a badge, a switch, a camera, a card flicked over ----------
// Made from scratch by tools/sounds/ui.py in D, the key of the game's music. Before this all four played the same beep.
const UV = { badge: .42, 'switch-on': .5, 'switch-off': .5, camera: .5, license: .5 }, UA = {}, UB = {};
let lickAt = -99, lick = null, stingAt = -99;
const uiGet = k => UA[k] ||= fetch(new URL(`../audio/ui/${k}.mp3${MQ}`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => { UA[k] = null; return null; });
// decoded once, with the silent bit an mp3 starts with skipped, so a switch clicks the moment it's pressed
const uiLoad = k => UB[k] ||= uiGet(k).then(b => b && new Promise((ok, no) => ctx.decodeAudioData(b.slice(0), ok, no))).then(buf => { if (!buf) { UB[k] = null; return null; } const d = buf.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .004) i++; return { buf, on: Math.max(0, i / buf.sampleRate - .001) }; }).catch(() => { UB[k] = null; return null; });
export function uiWarm() { for (const k in UV) ctx ? uiLoad(k) : uiGet(k); }
async function ui(k, wait = 0) { if (!ctx) return null; const t0 = now(), b = await uiLoad(k); if (!b || now() - t0 > .35) return null;   // too late to belong to the tap: skip it
  const s = ctx.createBufferSource(), g = gain(UV[k], fxBus); s.buffer = b.buf; s.connect(g); s.start(Math.max(now(), t0 + wait), b.on); return { s, g }; }
export function lightSwitch(on) { tr('lightSwitch', [on]); ui(on ? 'switch-on' : 'switch-off'); }
export function shutter() { tr('shutter', []); ui('camera'); }
export function flip() { tr('flip', []); ui('license'); }
// one lick at a time: a second badge inside a second and a half shares the first one's. After the finish tune it waits its turn.
// It's guitar, so it follows the Music switch. The engine and the driving music dip under it for a moment.
export function badge() { tr('badge', []); if (!ctx || !musOn) return; const t = now(), at = Math.max(t, stingAt + 1.7); if (at < lickAt + 1.5) return; lickAt = at;
  const mine = ui('badge', at - t); lick = mine; if (at === t) duck(.6, .9);
  if (musG) { musG.gain.cancelScheduledValues(t); musG.gain.setTargetAtTime(.45, at, .04); musG.gain.setTargetAtTime(1, at + 1.3, .35); } }
function lickStop() { const l = lick; lick = null; lickAt = -99; l?.then(x => { if (x) { x.g.gain.setTargetAtTime(0, now(), .02); try { x.s.stop(now() + .12); } catch {} } }); }
if (typeof window !== 'undefined') setTimeout(uiWarm, 1500);
export function musicOn() { return musOn; }
export function setMusic(on) { musOn = !!on; try { localStorage.setItem('sxs-music', on ? '1' : '0'); } catch {} if (on) { const k = musWant; musWant = null; music(k); } else { const k = musWant; music(null); musWant = k; } }
export function musicWarm() { uiWarm(); if (ctx && MUSIC_LIVE) for (const k of ['theme', 'drive', 'finish']) musLoad(k); }
// Batch 25, Howl at the Moon: Barrett's own howl (two real recordings, Michael's), then a coyote pack answers from far off with
// their high yips, never a second dog's howl. Returns how long it runs, in seconds.
const HOWL = ['howl1.mp3', 'howl2.mp3'], HOWLB = [];
function howlLoad() { HOWL.forEach((f, k) => { if (HOWLB[k] || !ctx) return; HOWLB[k] = fetch(new URL(`../audio/barrett/${f}${new URL(import.meta.url).search}`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null)
  .then(b => b && new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(() => null).then(buf => { if (!buf) HOWLB[k] = null; return buf; }); }); }
export function prepHowl() { howlLoad(); }
export async function barrettHowl() { tr('barrettHowl', []); if (!ctx) return 0; howlLoad(); const k = Math.random() < .6 ? 0 : 1; const buf = await (HOWLB[k] || HOWLB[1 - k]); if (!buf) return 0;
  duck(.35, buf.duration + 2.6); const s = ctx.createBufferSource(), g = gain(.5, fxBus); s.buffer = buf; s.connect(g); s.start(now() + .05);
  const at = buf.duration + .5; setTimeout(() => { coyote(1); setTimeout(() => coyote(.8), 650); setTimeout(() => coyote(.55), 1500); }, at * 1000); return at + 2.6; }
