# Barrett's real barks (Michael's recordings, Dec 25): trim, light cleanup, same loudness, soft ends. No pitch change.
# Run: python3 clean.py <folder of originals> <out>
import numpy as np, subprocess, sys, os
SRC, OUT = sys.argv[1], sys.argv[2]; SR = 48000; os.makedirs(OUT, exist_ok=True)
CUT = {'urgent': ('bark-1-urgent', .034, .60, .012, .24), 'normal': ('bark-2-normal', .090, .68, .03, .18), 'calm': ('bark-3-most-normal', .262, .80, .02, .20)}   # start, end, fade in, fade out
def hp(x, f, o=4): n = len(x); X = np.fft.rfft(x, 2 * n); fr = np.maximum(np.fft.rfftfreq(2 * n, 1 / SR), 1); return np.fft.irfft(X / (1 + (f / fr) ** o), 2 * n)[:n]
def clean(y, noise, most=.4):   # turn the steady hiss down by at most 8 dB, only where the bark isn't
    N, H = 1024, 256; w = np.hanning(N + 1)[:N]; pad = np.pad(y, N); P = np.zeros(N // 2 + 1); c = 0
    for i in range(0, len(noise) - N, H): P += np.abs(np.fft.rfft(noise[i:i + N] * w)) ** 2; c += 1
    P /= max(1, c); out = np.zeros(len(pad)); norm = np.zeros(len(pad)); g0 = np.ones(N // 2 + 1)
    for i in range(0, len(pad) - N, H):
        X = np.fft.rfft(pad[i:i + N] * w); snr = np.abs(X) ** 2 / (P + 1e-20); g = np.clip(1 - 2 / np.maximum(snr, 1e-6), most, 1); g = np.convolve(np.pad(g, 2, 'edge'), np.ones(5) / 5, 'valid'); g0 = np.maximum(g, .7 * g0 + .3 * g)
        out[i:i + N] += np.fft.irfft(X * g0) * w; norm[i:i + N] += w * w
    return (out / np.maximum(norm, 1e-3))[N:-N]
def loud(x): z = hp(x, 250); w = int(.2 * SR); c = np.cumsum(np.concatenate([[0], z ** 2])); return np.sqrt((c[w:] - c[:-w]).max() / w)
res = {}
for k, (f, a, b, fi, fo) in CUT.items():
    y = np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{SRC}/{f}.m4a', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').astype(float); y = hp(y, 90)
    w = 2048; q = sorted(range(0, len(y) - w, 512), key=lambda i: (y[i:i + w] ** 2).sum())[:6]; noise = np.concatenate([y[i:i + w] for i in q])
    x = clean(y, noise)[int(a * SR):int(b * SR)].copy(); n, m = int(fi * SR), int(fo * SR); x[:n] *= .5 - .5 * np.cos(np.pi * np.arange(n) / n); x[-m:] *= .5 + .5 * np.cos(np.pi * np.arange(m) / m); res[k] = x / loud(x)
top = .84 / max(np.abs(x).max() for x in res.values())
for k, x in res.items():
    x = x * top; open(f'/tmp/{k}.f32', 'wb').write(x.astype('<f4').tobytes()); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', f'/tmp/{k}.f32', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', f'{OUT}/{k}.mp3'], check=True)
    print(k, round(len(x) / SR, 2), 's peak', round(np.abs(x).max(), 2), 'loudness', round(loud(x), 3), 'crest', round(np.abs(x).max() / loud(x), 1), [int(1000 * np.sqrt((x[i:i + 960] ** 2).mean())) for i in range(0, len(x) - 960, 960)])
