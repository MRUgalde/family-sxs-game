# Aurrera! music, composed and synthesized from scratch here (Batch 17). Western fingerpicked guitar with Basque touches:
# a txistu-like three-hole flute, a trikitixa-style button accordion and a pandero (frame drum with jingles).
# No samples or outside recordings: every sound is made below. Run:  python3 tools/music/compose.py  -> audio/music/*.mp3
import numpy as np, subprocess, os, sys
SR = 32000
rng = np.random.default_rng(1999)   # fixed, so the music renders the same every time
OUT = sys.argv[1] if len(sys.argv) > 1 else 'audio/music'

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def mid(s):  # 'D4', 'F#3', 'Bb2'
    n = NOTE[s[0]]; i = 1
    while s[i] in '#b': n += 1 if s[i] == '#' else -1; i += 1
    return n + 12 * (int(s[i:]) + 1)

def fft_filter(x, lo=None, hi=None):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))

# ---- instruments ----
def guitar(m, dur, vel=1.0, bright=.5, mute=False):
    f = hz(m); N = max(2, int(round(SR / f))); L = int(SR * (min(dur, .35) if mute else dur + .6))
    y = np.zeros(L + 2 * N); exc = rng.uniform(-1, 1, N)
    exc = np.convolve(exc, np.ones(3) / 3, 'same') * (1 - bright) + exc * bright   # pick brightness
    y[:N] = exc * vel; decay = .996 if not mute else .95
    k = 1
    while (k + 1) * N <= len(y):
        prev = y[k * N - 1 - N + N - 1: k * N] if False else None
        a = y[(k - 1) * N:k * N]; b = np.concatenate(([y[(k - 1) * N - 1] if k > 1 else 0.0], a[:-1]))
        y[k * N:(k + 1) * N] = .5 * (a + b) * decay; k += 1
    y = y[:L]; env = np.ones(L); r = int(SR * .08); env[-r:] = np.linspace(1, 0, r)
    body = fft_filter(y, lo=70, hi=5200 if not mute else 1800)   # a small wooden body
    return body * env * .55

def flute(m, dur, vel=1.0):   # txistu-like: bright, breathy, a little vibrato once the note settles
    L = int(SR * (dur + .12)); t = np.arange(L) / SR; f = hz(m)
    vib = 1 + .006 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - .18) / .25, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    tone = np.sin(ph) + .32 * np.sin(2 * ph) + .14 * np.sin(3 * ph) + .05 * np.sin(4 * ph)
    breath = fft_filter(rng.normal(0, 1, L), lo=f * .9, hi=f * 4) * .09
    env = np.clip(t / .045, 0, 1) * np.clip((dur + .1 - t) / .1, 0, 1) * (1 - .12 * np.clip(t / max(dur, .2), 0, 1))
    chiff = np.exp(-t / .02) * fft_filter(rng.normal(0, 1, L), lo=2000, hi=7000) * .25
    return (tone * .55 + breath + chiff) * env * vel * .5

def accordion(ms, dur, vel=1.0):   # two reeds tuned a hair apart give the trikitixa its shimmer
    L = int(SR * (dur + .08)); t = np.arange(L) / SR; out = np.zeros(L)
    for m in ms:
        for det in (-4, 5):
            f = hz(m) * 2 ** (det / 1200); ph = 2 * np.pi * f * t
            out += sum(np.sin(k * ph) / k ** 1.25 for k in range(1, 9)) * .14
    env = np.clip(t / .03, 0, 1) * np.clip((dur + .06 - t) / .06, 0, 1) * (.85 + .15 * np.sin(2 * np.pi * 1.7 * t))
    return fft_filter(out * env, lo=180, hi=3600) * vel * .55

def pandero(kind, vel=1.0):   # 'hit' (skin + jingles), 'jing' (jingles only), 'roll'
    L = int(SR * (.5 if kind != 'roll' else 1.0)); t = np.arange(L) / SR; out = np.zeros(L)
    if kind in ('hit',):
        out += np.sin(2 * np.pi * (110 + 60 * np.exp(-t / .02)) * t) * np.exp(-t / .07) * .7
    n = fft_filter(rng.normal(0, 1, L), lo=5000, hi=12000)
    if kind == 'roll': jing = n * (.35 + .65 * np.abs(np.sin(2 * np.pi * 11 * t))) * np.exp(-t / .5)
    else: jing = n * (np.exp(-t / .09) + .4 * np.exp(-np.maximum(t - .012, 0) / .05) * (t > .012))
    return (out + jing * .45) * vel * .5

def bass(m, dur, vel=1.0):
    L = int(SR * (dur + .2)); t = np.arange(L) / SR; f = hz(m)
    ph = 2 * np.pi * f * t; y = (np.sin(ph) + .25 * np.sin(2 * ph) + .08 * np.sin(3 * ph)) * np.exp(-t / max(.25, dur * .9))
    return y * np.clip(t / .006, 0, 1) * vel * .45

# ---- mixing ----
class Track:
    def __init__(s, secs): s.L = int(SR * secs); s.buf = np.zeros((2, s.L + SR * 4))
    def add(s, x, at, pan=0.0, gain=1.0):
        i = int(at * SR); x = x * gain; n = min(len(x), s.buf.shape[1] - i)
        if n <= 0: return
        s.buf[0, i:i + n] += x[:n] * np.sqrt(.5 * (1 - pan)); s.buf[1, i:i + n] += x[:n] * np.sqrt(.5 * (1 + pan))
    def render(s, loop=True, verb=.22):
        y = s.buf.copy(); L2 = y.shape[1]
        ir_t = np.arange(int(SR * 2.2)) / SR   # a warm room: a decaying wash of noise, slightly different per side
        for c in range(2):
            ir = rng.normal(0, 1, len(ir_t)) * np.exp(-ir_t / .55); ir = fft_filter(ir, lo=150, hi=5000); ir /= np.sqrt((ir ** 2).sum())
            n = 1 << int(np.ceil(np.log2(L2 + len(ir))))
            wet = np.fft.irfft(np.fft.rfft(y[c], n) * np.fft.rfft(ir, n), n)[:L2]
            y[c] = y[c] + wet * verb
        if loop:   # fold everything past the loop point back onto its start, so the loop joins without a seam
            out = y[:, :s.L].copy(); tail = y[:, s.L:]; out[:, :tail.shape[1]] += tail[:, :min(tail.shape[1], s.L)]
        else:
            out = y; nz = np.where(np.abs(out).max(0) > 1e-4)[0]; out = out[:, :nz[-1] + SR // 4]
            f = int(SR * .2); out[:, -f:] *= np.linspace(1, 0, f)
        return out

def save(stereo, name, peak=.89, kbps='128k'):
    stereo = stereo / np.abs(stereo).max() * peak
    os.makedirs(OUT, exist_ok=True); raw = f'/tmp/{name}.f32'; stereo.T.astype('<f4').tofile(raw)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw, '-c:a', 'libmp3lame', '-b:a', kbps, f'{OUT}/{name}.mp3'], check=True)
    print(name, round(stereo.shape[1] / SR, 2), 's')

CH = {'D': ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5'], 'G': ['G2', 'D3', 'G3', 'B3', 'D4', 'G4'], 'A': ['A2', 'E3', 'A3', 'C#4', 'E4', 'A4'],
      'Bm': ['B2', 'F#3', 'B3', 'D4', 'F#4', 'B4'], 'Em': ['E2', 'B2', 'E3', 'G3', 'B3', 'E4'], 'C': ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'], 'F#m': ['F#2', 'C#3', 'F#3', 'A3', 'C#4', 'F#4']}

def strum(T, chord, at, up=False, vel=.8, mute=False, spread=.012):
    notes = CH[chord][1:] if up else CH[chord]
    order = list(reversed(notes)) if up else notes
    for k, n in enumerate(order): T.add(guitar(mid(n), .9 if not mute else .2, vel * (.85 + .15 * rng.random()), .55, mute), at + k * spread, pan=-.25 + k * .1)

# ---- 1. main theme: an easy 6/8 fingerpicked tune with the txistu singing over it (the menus) ----
def theme():
    E = 60 / (84 * 3)   # one eighth note at 84 dotted quarters a minute
    prog = ['D', 'G', 'D', 'A', 'Bm', 'G', 'A', 'D'] * 2 + ['G', 'D', 'Em', 'A', 'G', 'D', 'A', 'D'] * 2
    T = Track(len(prog) * 6 * E)
    pat = [0, 2, 3, 4, 3, 5]
    for b, c in enumerate(prog):
        t0 = b * 6 * E
        for k, idx in enumerate(pat): T.add(guitar(mid(CH[c][idx]), E * 2.5, .75 if k else .95, .45), t0 + k * E + rng.normal(0, .004), pan=-.3)
        T.add(bass(mid(CH[c][0]) - 12 if mid(CH[c][0]) > 45 else mid(CH[c][0]), E * 5, .6), t0)
        if b % 2 == 1: T.add(pandero('jing', .35), t0 + 3 * E, pan=.4)
    # the tune (bars 9-16 and 25-32): D major with a mixolydian C natural for the Basque turn
    tune = [('A4', 2), ('F#4', 1), ('A4', 2), ('B4', 1), ('A4', 3), ('F#4', 3), ('G4', 2), ('E4', 1), ('G4', 2), ('A4', 1), ('B4', 6),
            ('A4', 2), ('B4', 1), ('C5', 2), ('B4', 1), ('A4', 3), ('F#4', 3), ('E4', 2), ('F#4', 1), ('G4', 2), ('E4', 1), ('D4', 6),
            ('F#4', 2), ('G4', 1), ('A4', 2), ('D5', 1), ('C#5', 3), ('A4', 3), ('B4', 2), ('A4', 1), ('G4', 2), ('F#4', 1), ('E4', 6),
            ('D5', 2), ('C5', 1), ('A4', 2), ('B4', 1), ('A4', 3), ('F#4', 3), ('E4', 2), ('F#4', 1), ('E4', 2), ('C#4', 1), ('D4', 6)]
    for start in (8, 24):
        t = start * 6 * E
        for n, d in tune: T.add(flute(mid(n), d * E * .95, .8), t, pan=.25); t += d * E
    return T.render(loop=True, verb=.3)

# ---- 2. driving music: a quick 2/4 arin-arin feel, boom-chuck guitar, pandero eighths, accordion and txistu ----
def drive():
    E = 60 / (132 * 2)   # eighth at 132 quarters a minute
    A = ['D', 'D', 'G', 'A', 'D', 'D', 'A', 'D']; B = ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'A', 'A']
    prog = A + A + B + A + A + B + A + A
    T = Track(len(prog) * 4 * E)
    for b, c in enumerate(prog):
        t0 = b * 4 * E; sec = b // 16
        T.add(bass(mid(CH[c][0]) - (12 if mid(CH[c][0]) > 45 else 0), E * 1.6, .8), t0)
        T.add(bass(mid(CH[c][1]) - 12, E * 1.6, .6), t0 + 2 * E)
        strum(T, c, t0 + E, vel=.5, mute=True); strum(T, c, t0 + 3 * E, up=True, vel=.42, mute=True, spread=.008)
        for k in range(4): T.add(pandero('hit' if k % 2 == 0 else 'jing', .55 if k == 0 else .35), t0 + k * E + rng.normal(0, .003), pan=.35)
        if sec in (1, 3) and b % 2 == 0: T.add(accordion([mid(n) for n in CH[c][2:5]], E * .7, .55), t0 + E, pan=-.15); T.add(accordion([mid(n) for n in CH[c][2:5]], E * .7, .5), t0 + 3 * E, pan=-.15)
    run_ = [('D5', 1), ('C#5', 1), ('D5', 1), ('A4', 1), ('B4', 1), ('A4', 1), ('F#4', 2), ('G4', 1), ('A4', 1), ('B4', 1), ('G4', 1), ('A4', 4),
            ('D5', 1), ('C#5', 1), ('D5', 1), ('E5', 1), ('F#5', 1), ('E5', 1), ('D5', 2), ('C5', 1), ('B4', 1), ('A4', 1), ('C#5', 1), ('D5', 4)]
    for sec in (1, 3):
        t = sec * 16 * 4 * E
        for rep in range(2):
            for n, d in run_: T.add(flute(mid(n), d * E * .9, .75), t, pan=.25); t += d * E
    return T.render(loop=True, verb=.18)

# ---- 3. finish sting: a strummed flourish, the pandero rolls, the txistu climbs and the band lands on D ----
def sting():
    T = Track(4.5)
    for k, c in enumerate(['G', 'A']): strum(T, c, .0 + k * .28, vel=.7, spread=.01)
    T.add(pandero('roll', .6), 0, pan=.3)
    for k, n in enumerate(['D4', 'F#4', 'A4', 'D5']): T.add(flute(mid(n), .14 if k < 3 else 1.6, .85), .1 + k * .14, pan=.2)
    strum(T, 'D', .62, vel=1.0, spread=.016); T.add(bass(mid('D2'), 2.4, 1.0), .62); T.add(pandero('hit', .9), .62, pan=.3)
    T.add(accordion([mid('D4'), mid('F#4'), mid('A4')], 1.6, .5), .62, pan=-.2)
    return T.render(loop=False, verb=.35)

if __name__ == '__main__':
    save(theme(), 'theme', .72); save(drive(), 'drive', .76); save(sting(), 'finish', .8, '160k')   # headroom so the mp3 never clips
