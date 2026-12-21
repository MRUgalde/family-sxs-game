// Sound: engine and dirt only (no music), plus the horn, Barrett's bark and a pickup click.
// The audio session is set to "ambient" where Safari supports it, so the family's own
// music app can keep playing underneath.
let ctx = null, master, eng, engF, engG, dirtG, dirtF, windG, skidG, rumble, rumbleG;

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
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
export function mute() { if (!ctx) return; const t = ctx.currentTime; engG.gain.setTargetAtTime(0, t, .05); skidG.gain.setTargetAtTime(0, t, .05); rumbleG.gain.setTargetAtTime(0, t, .05); dirtG.gain.setTargetAtTime(0, t, .05); windG.gain.setTargetAtTime(0, t, .05); }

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
