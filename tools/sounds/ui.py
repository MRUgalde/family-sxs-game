# Aurrera! small sounds (Dec 25): a guitar lick for badges, a real switch, a camera and a license card. All made from scratch here,
# in D like the game's music, no samples and no outside recordings. Run: python3 ui.py out
import numpy as np, subprocess, os, sys
SR = 96000; OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'; rng = np.random.default_rng(1999); os.makedirs(OUT, exist_ok=True)
N8 = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def hz(s): n = N8[s[0]] + ('#' in s); return 440 * 2 ** ((n + 12 * (int(s[-1]) + 1) - 69) / 12)
def filt(x, lo=None, hi=None, o=4):
    n = len(x); X = np.fft.rfft(x, 2 * n); f = np.maximum(np.fft.rfftfreq(2 * n, 1 / SR), 1); g = np.ones_like(f)
    if lo: g /= 1 + (lo / f) ** o
    if hi: g /= 1 + (f / hi) ** o
    return np.fft.irfft(X * g, 2 * n)[:n]
def pluck(f, dur, vel=1., pick=.5, f2=None, at2=0):   # a steel string: a pick, a loop that loses its highs, a wooden body. f2 = hammer on or slide to a second pitch
    L = int(SR * (dur + .05)); y = np.zeros(L); N = int(round(SR / f)); e = rng.uniform(-1, 1, N); e = filt(np.tile(e, 3), hi=2200 + 5200 * pick)[N:2 * N]
    c = int(N * .16); e = e - np.roll(e, c); e /= np.abs(e).max()
    buf = e.copy(); i = 0; sw = int(at2 * SR) if f2 else 1 << 40
    while i < L:
        if i >= sw:   # the finger comes down: same string, new length
            M = int(round(SR / f2)); buf = np.interp(np.linspace(0, len(buf), M, endpoint=False), np.arange(len(buf) + 1), np.append(buf, buf[0])); buf += .12 * filt(np.tile(rng.uniform(-1, 1, M), 3), hi=3500)[M:2 * M]; sw = 1 << 40
        m = min(len(buf), L - i); y[i:i + m] = buf[:m]; i += m; buf = (.5 * buf + .25 * np.roll(buf, 2) + .25 * np.roll(buf, -2)) * .9965
    t = np.arange(L) / SR; body = filt(y, lo=90, hi=6000); body += .5 * filt(y, lo=170, hi=260) + .35 * filt(y, lo=380, hi=520)
    tick = filt(rng.normal(0, 1, L), lo=2500, hi=8000) * np.exp(-t / .0035) * .12
    return (body * np.exp(-t / .62) + tick) * vel * np.clip((dur + .05 - t) / .05, 0, 1) * np.clip(t / .0008, 0, 1)
class Mix:
    def __init__(s, sec): s.b = np.zeros((2, int(SR * sec)))
    def add(s, x, at, pan=0., g=1.): i = int(at * SR); n = min(len(x), s.b.shape[1] - i); s.b[0, i:i + n] += x[:n] * g * np.sqrt(.5 * (1 - pan)); s.b[1, i:i + n] += x[:n] * g * np.sqrt(.5 * (1 + pan))
    def room(s, wet, tau, hi=5000):
        t = np.arange(int(SR * tau * 6)) / SR; L = s.b.shape[1]; n = 1 << int(np.ceil(np.log2(L + len(t))))
        for c in range(2):
            ir = filt(rng.normal(0, 1, len(t)) * np.exp(-t / tau), lo=180, hi=hi); ir /= np.sqrt((ir ** 2).sum()); s.b[c] += wet * np.fft.irfft(np.fft.rfft(s.b[c], n) * np.fft.rfft(ir, n), n)[:L]
        return s
def save(m, name, peak, fade=.12):
    y = m.b if isinstance(m, Mix) else np.vstack([m, m]); y = y - y.mean(1, keepdims=True); y = y / np.abs(y).max() * peak; nz = np.where(np.abs(y).max(0) > peak * .002)[0]; y = y[:, max(0, nz[0] - 40):nz[-1] + 1]
    f = min(int(SR * fade), y.shape[1] // 3); y[:, -f:] *= np.linspace(1, 0, f) ** 1.5; raw = f'/tmp/{name}.f32'; y.T.astype('<f4').tofile(raw)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw, '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '160k', f'{OUT}/{name}.mp3'], check=True); print(name, round(y.shape[1] / SR, 2), 's')
def modes(freqs, taus, amps, sec):   # something small and hard being struck
    t = np.arange(int(SR * sec)) / SR; return sum(a * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t / d) for f, d, a in zip(freqs, taus, amps)) * np.clip(t / .0002, 0, 1)
def nz(sec, tau, lo, hi): t = np.arange(int(SR * sec)) / SR; return filt(rng.normal(0, 1, len(t)), lo=lo, hi=hi) * np.exp(-t / tau)

# 1A. badge: a quick run up the neck with a hammer-on, landing on D
def lickA():
    m = Mix(2.6); e = .088
    for k, (n, v, h) in enumerate([('A3', .75, None), ('B3', .7, None), ('D4', .85, None), ('E4', .7, 'F#4'), ('A4', .9, None), ('B4', .8, None)]): m.add(pluck(hz(n), .5, v, .55, hz(h) if h else None, .05), k * e + (.02 if k > 3 else 0), -.12 + k * .05)
    for k, n in enumerate(['D3', 'A3', 'F#4', 'D5']): m.add(pluck(hz(n), 1.7, .95 if n == 'D5' else .62, .6), 6 * e + .03 + k * .014, -.2 + k * .13)
    return m.room(.28, .28)
# 1B. badge: slower and twangier, two strings together sliding home
def lickB():
    m = Mix(2.8)
    for a, b, at, v in [('E4', 'C#5', 0, .75), ('F#4', 'D5', .15, .85), ('G4', 'E5', .3, .8)]: m.add(pluck(hz(a), .42, v, .7), at, -.15); m.add(pluck(hz(b), .42, v, .7), at + .008, .15)
    m.add(pluck(hz('F4'), 1.7, .85, .7, hz('F#4'), .07), .52, -.15); m.add(pluck(hz('D5'), 1.7, .95, .7), .53, .15); m.add(pluck(hz('D3'), 1.8, .7, .4), .52, 0)
    return m.room(.32, .3)
# 2. the light bar's rocker: the spring snaps over, then the paddle meets its stop
def switch(on=True):
    k = 1. if on else .84; m = Mix(.35)
    m.add(modes([2350 * k, 3720 * k, 5480 * k], [.0035, .0025, .0018], [.7, .5, .3], .05) + nz(.05, .0016, 1800, 9000) * .5, .004, 0, .6)
    m.add(modes([410 * k, 960 * k, 1720 * k, 3150 * k], [.013, .008, .005, .003], [1., .7, .55, .35], .12) + nz(.12, .003, 700, 6000) * .5, .026, 0, 1.)
    return m.room(.05, .03, 4000)
# 3. the postcard camera: the shutter opens, closes, and the film winds on a click
def shutter():
    m = Mix(.8)
    def clack(at, g, k): m.add(modes([620 * k, 1480 * k, 2600 * k, 4300 * k], [.009, .006, .004, .003], [.8, .7, .5, .4], .1) + nz(.1, .007, 900, 9000) * .8, at, 0, g)
    clack(.004, .8, 1.05); clack(.085, 1., .88)
    for i in range(9): m.add(modes([2100, 3900], [.002, .0015], [.6, .5], .03) + nz(.03, .0012, 1500, 8000) * .4, .17 + i * .021, 0, .16 + .012 * i)
    clack(.375, .38, 1.25); return m.room(.07, .045, 4500)
# 4. the license: a plastic card flicked over. Michael took the set-down off the end (Dec 25), so the flick breathes out by itself
def card():
    m = Mix(.6); n = int(SR * .17); N = int(SR * .34); t = np.arange(N) / n; w = rng.normal(0, 1, n); s = np.zeros(N)
    tick = modes([1250, 2900], [.004, .003], [.6, .4], .05) + nz(.05, .002, 1500, 8000) * .5; w = np.concatenate([w, rng.normal(0, 1, N - n)])
    for lo, hi, c in [(500, 1400, .25), (1000, 2600, .45), (2000, 5200, .65)]: s += filt(w, lo=lo, hi=hi) * np.exp(-((t - c) / .22) ** 2)
    m.add(s, 0, 0, .55); m.add(tick, .012, -.1, .4); return m.room(.05, .03, 4000)
def old():   # what plays today, for comparison
    m = Mix(.35)
    for f, at, d, p in [(880, 0, .12, .07), (1320, .06, .14, .06)]:
        t = np.arange(int(SR * d)) / SR; a = np.minimum(t / min(.015, d * .2), 1) * np.where(t < min(.015, d * .2), 1, (.0008 / p) ** ((t - .015) / (d - .015))); m.add(2 / np.pi * np.arcsin(np.sin(2 * np.pi * f * t)) * a * p, at)
    return m
save(lickA(), 'badge-a', .8, .4); save(lickB(), 'badge-b', .8, .4); save(switch(True), 'switch-on', .75, .02); save(switch(False), 'switch-off', .7, .02); save(shutter(), 'camera', .75, .04); save(card(), 'license', .32, .08); save(old(), 'now', .5, .02)
