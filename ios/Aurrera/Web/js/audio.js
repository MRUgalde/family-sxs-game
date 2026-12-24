// Sound: engine and dirt (no racing music), plus the horn, Barrett's bark and a pickup click.
// The audio session is set to "ambient" where Safari supports it, so the family's own
// music app can keep playing underneath.
let ctx = null, master, eng, engF, engG, dirtG, dirtF, windG, skidG, rumble, rumbleG;

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  queueMicrotask(() => { if (ctx) { musicWarm(); const k = musWant; musWant = null; music(k); } });   // music asked for before the first tap starts now
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {}
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination);
  // engine: two detuned saws through a low-pass
  engF = ctx.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 500; engG = ctx.createGain(); engG.gain.value = 0;
  engF.connect(engG); engG.connect(master);
  eng = [ctx.createOscillator(), ctx.createOscillator()]; eng[0].type = 'sawtooth'; eng[1].type = 'square'; eng[1].detune.value = -1200;
  eng.forEach(o => { o.frequency.value = 40; o.connect(engF); o.start(); });
  // dirt and wind: filtered noise
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n1 = ctx.createBufferSource(); n1.buffer = buf; n1.loop = true; dirtF = ctx.createBiquadFilter(); dirtF.type = 'bandpass'; dirtF.frequency.value = 900; dirtF.Q.value = .6; dirtG = ctx.createGain(); dirtG.gain.value = 0;
  n1.connect(dirtF); dirtF.connect(dirtG); dirtG.connect(master); n1.start();
  const n2 = ctx.createBufferSource(); n2.buffer = buf; n2.loop = true; n2.playbackRate.value = .5; const wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 400; windG = ctx.createGain(); windG.gain.value = 0;
  n2.connect(wf); wf.connect(windG); windG.connect(master); n2.start();
  // tires scrubbing in the dirt when the General slides
  const n3 = ctx.createBufferSource(); n3.buffer = buf; n3.loop = true; n3.playbackRate.value = .8; const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 1700; sf.Q.value = .9; skidG = ctx.createGain(); skidG.gain.value = 0;
  n3.connect(sf); sf.connect(skidG); skidG.connect(master); n3.start();
  // the engine's lumpy idle: a slow tremolo on the engine level, faster as the revs climb
  rumble = ctx.createOscillator(); rumble.frequency.value = 9; rumbleG = ctx.createGain(); rumbleG.gain.value = 0; rumble.connect(rumbleG); rumbleG.connect(engG.gain); rumble.start();
}

export function update(speed, throttle, offroad, wind, on, slide = 0) {
  if (!ctx) return; const t = ctx.currentTime;
  // CVT: the revs jump up when you press the gas, then the belt carries the speed, like the real General
  const rpm = 34 + Math.min(1, speed / 26) * 62 + throttle * (34 + Math.min(1, speed / 26) * 18);
  rumble.frequency.setTargetAtTime(rpm / 4.5, t, .1); rumbleG.gain.setTargetAtTime(on ? .018 * (1 - throttle * .6) : 0, t, .1);
  skidG.gain.setTargetAtTime(on ? Math.min(.13, Math.max(0, slide - .05) * .9 * Math.min(1, speed / 12)) : 0, t, .06);
  eng.forEach(o => o.frequency.setTargetAtTime(rpm, t, .08));
  engF.frequency.setTargetAtTime(380 + throttle * 900 + speed * 20, t, .1);
  engG.gain.setTargetAtTime(on ? .05 + throttle * .06 : 0, t, .1);
  dirtG.gain.setTargetAtTime(on ? Math.min(.16, speed * .006) * (offroad ? 1.8 : 1) : 0, t, .1);
  dirtF.frequency.setTargetAtTime(offroad ? 500 : 900, t, .2);
  windG.gain.setTargetAtTime(on ? wind * .12 : 0, t, .4);
}
export function mute() { if (!ctx) return; const t = ctx.currentTime; if (amb0) for (const k of ['grass', 'river', 'steam']) amb0[k].gain.setTargetAtTime(0, t, .05); engG.gain.setTargetAtTime(0, t, .05); skidG.gain.setTargetAtTime(0, t, .05); rumbleG.gain.setTargetAtTime(0, t, .05); dirtG.gain.setTargetAtTime(0, t, .05); windG.gain.setTargetAtTime(0, t, .05); }

export function horn() {
  if (!ctx) return; const t = ctx.currentTime; const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.setValueAtTime(.12, t + .45); g.gain.linearRampToValueAtTime(0, t + .55); f.connect(g); g.connect(master);
  for (const fr of [392, 494]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + .6); }
}
export function bark() {
  if (!ctx) return; const t = ctx.currentTime;
  for (const off of [0, .22]) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.5;
    o.frequency.setValueAtTime(420, t + off); o.frequency.exponentialRampToValueAtTime(230, t + off + .13);
    g.gain.setValueAtTime(0, t + off); g.gain.linearRampToValueAtTime(.22, t + off + .015); g.gain.exponentialRampToValueAtTime(.001, t + off + .16);
    o.connect(f); f.connect(g); g.connect(master); o.start(t + off); o.stop(t + off + .2); }
}
export function thump(power = 1) {
  if (!ctx) return; const t = ctx.currentTime; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + .2);
  g.gain.setValueAtTime(Math.min(.5, .15 * power), t); g.gain.exponentialRampToValueAtTime(.001, t + .25); o.connect(g); g.connect(master); o.start(t); o.stop(t + .3);
}
export function click() {
  if (!ctx) return; const t = ctx.currentTime; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1320, t + .06);
  g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(g); g.connect(master); o.start(t); o.stop(t + .2);
}

export function split(ahead) {   // a short two-note chime at each checkpoint: rising when you're ahead of the ghost, falling when behind
  if (!ctx) return; const t = ctx.currentTime; const notes = ahead ? [660, 990] : [620, 410];
  notes.forEach((f, k) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t + k * .11);
    g.gain.setValueAtTime(0, t + k * .11); g.gain.linearRampToValueAtTime(.11, t + k * .11 + .01); g.gain.exponentialRampToValueAtTime(.001, t + k * .11 + .2); o.connect(g); g.connect(master); o.start(t + k * .11); o.stop(t + k * .11 + .24); });
}
export function whoosh() {   // a long rush of air that rises and fades, for the ride through at the Y
  if (!ctx) return; const t = ctx.currentTime; const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ctx.createBufferSource(); n.buffer = buf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(220, t); f.frequency.exponentialRampToValueAtTime(1800, t + 1.6); f.frequency.exponentialRampToValueAtTime(500, t + 3.4);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .5); g.gain.setValueAtTime(.2, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 3.5);
  n.connect(f); f.connect(g); g.connect(master); n.start(t); n.stop(t + 3.6);
  const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(140, t + 2.6); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(.08, t + .6); og.gain.linearRampToValueAtTime(0, t + 3.4); o.connect(og); og.connect(master); o.start(t); o.stop(t + 3.5);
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
export function boost() { if (!ctx) return; const t = ctx.currentTime;
  [[880, 0], [1318.5, .09]].forEach(([f, d]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.12, t + d + .01); g.gain.exponentialRampToValueAtTime(.001, t + d + .5); o.connect(g); g.connect(master); o.start(t + d); o.stop(t + d + .55); });
  const sr = ctx.sampleRate, buf = ctx.createBuffer(1, sr * 1.4, sr), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = ctx.createBufferSource(); n.buffer = buf; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = 1.4; nf.frequency.setValueAtTime(400, t); nf.frequency.exponentialRampToValueAtTime(2600, t + 1.1);
  const ng = ctx.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(.16, t + .2); ng.gain.linearRampToValueAtTime(0, t + 1.3); n.connect(nf); nf.connect(ng); ng.connect(master); n.start(t); n.stop(t + 1.4);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + .7); f.frequency.linearRampToValueAtTime(700, t + 4.2);
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .35); g.gain.setValueAtTime(.07, t + 3.3); g.gain.linearRampToValueAtTime(0, t + 4.3); f.connect(g); g.connect(master);
  for (const dt of [-7, 7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = dt; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(190, t + .8); o.frequency.setValueAtTime(190, t + 3.4); o.frequency.exponentialRampToValueAtTime(120, t + 4.3); o.connect(f); o.start(t); o.stop(t + 4.4); } }

// ---------- music (Batch 17): an original theme for the menus, driving music for the runs, a short sting at the finish ----------
// Western fingerpicked guitar with Basque touches (txistu, trikitixa, pandero), made from scratch by tools/music/compose.py.
// On by default with a switch the family can flip; the audio session stays "ambient", so their own music app can play
// alongside, and anyone who'd rather hear their own songs turns ours off once and the phone remembers.
export const MUSIC_LIVE = false;   // the music waits for Michael's pick of a new menu theme (Batch 18); nothing plays and the switch stays hidden until then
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
export async function musicSting() { music(null); if (!ctx || !musOn || !MUSIC_LIVE) return; const buf = await musLoad('finish'); if (!buf) return;
  if (!musG) { musG = ctx.createGain(); musG.connect(master); } const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = MV.finish; src.buffer = buf; src.connect(g); g.connect(musG); src.start(); }
export function musicOn() { return musOn; }
export function setMusic(on) { musOn = !!on; try { localStorage.setItem('sxs-music', on ? '1' : '0'); } catch {} if (on) { const k = musWant; musWant = null; music(k); } else { const k = musWant; music(null); musWant = k; } }
export function musicWarm() { if (ctx && MUSIC_LIVE) for (const k of ['theme', 'drive', 'finish']) musLoad(k); }
