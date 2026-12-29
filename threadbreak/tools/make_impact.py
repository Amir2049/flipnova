#!/usr/bin/env python3
"""10.0: the loud half of audio/*.ogg, built again. No music.
The old ones were mono, dry, and four fifths of their force lay under 150 Hz: a phone's speaker plays nothing down there. So here every blow has
  a crack (first 10 ms), a body between 150 and 900 Hz, a deep push whose overtones carry it on a phone, and a tail in a wide street of houses. Stereo.
Recordings: CC0 only, from ../mayhem/assets_src/audio/src (licences: ../mayhem/docs/AUDIO_LICENSES.md); the rest is noise, sweeps and struck steel made here (numpy).
Run: python3 tools/make_impact.py [name ...]      This is the one to run: it reads the recipes of tools/make_audio.py for everything that is not named here and gives them room, width and overtones too."""
import subprocess, os, sys, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); SRC = R + '/../../mayhem/assets_src/audio/src/'; OUT = R + '/../audio/'; SR = 44100
NEW = set(); ONLY = set(sys.argv[1:]); rng = np.random.default_rng(10); _c = {}
# ------------------------------------------------------------------ tools. A sound is mono (n,) until the end, then (n, 2)
def L(f, rate=1.0, cut=True):
    if f not in _c: _c[f] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC + f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    x = _c[f]
    if cut: k = np.nonzero(np.abs(x) > 0.03 * np.abs(x).max())[0]; x = x[max(0, k[0] - 40):k[-1] + 300]
    x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x); return x / np.abs(x).max()
def hard(x, at=0.4, lead=0.002):      # from the blow itself: many recordings breathe in for a fifth of a second first
    e = np.convolve(np.abs(x), np.ones(90) / 90, 'same'); k = int(np.argmax(e > at * e.max())) - int(lead * SR); return fade(x[max(0, k):], 0.0008, 0.01)
def T(s): return np.arange(int(s * SR)) / SR
def noise(s): return rng.normal(0, 1, int(s * SR))
def norm(x): return x / (np.abs(x).max() + 1e-9)
def env(s, a, d, hold=0.0): t = T(s); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a - hold) / d)
def fit(x, s): n = int(s * SR); return np.pad(x, (0, max(0, n - len(x))))[:n]
def fade(x, a=0.0, z=0.02):
    x = x.copy(); n = min(len(x), int(z * SR)); x[-n:] = (x[-n:].T * np.linspace(1, 0, n)).T
    if a: m = min(len(x), int(a * SR)); x[:m] = (x[:m].T * np.linspace(0, 1, m)).T
    return x
def band(x, lo=0, hi=22050, k=4):      # soft slopes, k = steepness
    n = len(x); m = n + 4096; f = np.maximum(np.fft.rfftfreq(m, 1 / SR), 1.0); g = np.ones_like(f)
    if lo: g /= np.sqrt(1 + (lo / f) ** (2 * k))
    if hi < 22050: g /= np.sqrt(1 + (f / hi) ** (2 * k))
    return np.fft.irfft(np.fft.rfft(x, m) * g, m)[:n]
def sweep(s, path, width=0.5, src=None):      # noise through a window that moves: path(u) = Hz, width in octaves. This is what rushes past
    x = noise(s) if src is None else fit(src, s); N = 1024; H = 256; w = np.hanning(N); y = np.zeros(len(x) + N); f = np.maximum(np.fft.rfftfreq(N, 1 / SR), 20.0); x = np.pad(x, (0, N))
    for i in range(0, len(x) - N, H):
        c = path(min(1.0, i / (s * SR))); g = np.exp(-0.5 * (np.log2(f / c) / width) ** 2); y[i:i + N] += np.fft.irfft(np.fft.rfft(x[i:i + N] * w) * g) * w
    return norm(y[:int(s * SR)])
def drive(x, g=2.0, bias=0.0): y = np.tanh(g * (x + bias)) - np.tanh(g * bias); return y / np.tanh(g)
def punch(f0, f1, tau, s, d, g=2.5): t = T(s); return drive(np.sin(2 * np.pi * np.cumsum((f0 - f1) * np.exp(-t / tau) + f1) / SR) * env(s, 0.001, d), g, 0.15)      # the push: it starts where a phone can still play it
def crack(d=0.006, lo=1500, s=0.05): s = max(s, d * 14); return norm(band(noise(s), lo) * env(s, 0.0003, d) + 0.35 * band(noise(s), lo * 0.6, 7000) * env(s, 0.0003, d * 4.5))      # the click, and the short tearing behind it
def steel(f, s, d, seed=0):      # a struck blade: overtones that do not fit each other, each beating a little
    r = np.random.default_rng(seed); t = T(s); y = np.zeros(len(t))
    for i, m in enumerate([1, 1.52, 2.76, 3.9, 5.40, 7.1, 8.93, 11.3]): a = f * m * (1 + 0.012 * r.normal()); y += (0.9 ** i) * r.uniform(0.4, 1.0) * np.sin(2 * np.pi * a * t + r.uniform(0, 6)) * np.exp(-t / (d / (1 + 0.45 * i))) * (1 + 0.3 * np.sin(2 * np.pi * r.uniform(9, 31) * t))
    return norm(y)
def rubble(s, n, lo, hi, d, seed=3):      # pieces that come down, the big ones first
    r = np.random.default_rng(seed); y = np.zeros(int((s + 0.5) * SR)); src = ['rubberduck_bfh/bfh1_falling_01.ogg', 'rubberduck_bfh/bfh1_hit_06.ogg', 'qubodup_wood/crack04.mp3.flac', 'rubberduck_bfh/bfh1_hit_01.ogg', 'rubberduck_bfh/bfh1_wood_hit_03.ogg', 'rubberduck_bfh/bfh1_falling_03.ogg']
    for i in range(n):
        u = (i + r.random()) / n; x = L(src[r.integers(len(src))], r.uniform(lo, hi) * (0.7 + 0.6 * u))[:int(0.45 * SR)]; k = int(u ** 0.85 * s * SR); x = fade(x, 0, 0.05)[:len(y) - k]; y[k:k + len(x)] += x * r.uniform(0.35, 1.0) * np.exp(-u * s / d)
    return norm(y)
def mix(*xs):      # (sound, loud, when)
    n = max(len(x) + int(o * SR) for x, _, o in xs); y = np.zeros(n)
    for x, g, o in xs: k = int(o * SR); y[k:k + len(x)] += x * g
    return y
_ir = {}
def room(kind):      # a street between towers: a few hard echoes, then a wide tail
    if kind in _ir: return _ir[kind]
    s, d, taps = {"street": (1.1, 0.24, [0.031, 0.047, 0.071, 0.103]), "canyon": (2.4, 0.60, [0.043, 0.083, 0.131, 0.197, 0.29]), "close": (0.35, 0.07, [0.011, 0.019, 0.027])}[kind]; r = np.random.default_rng(77); o = []
    for c in range(2):
        t = T(s); x = r.normal(0, 1, len(t)); y = band(x, 120, 900) * np.exp(-t / d) + 0.8 * band(r.normal(0, 1, len(t)), 900, 4000) * np.exp(-t / (d * 0.6)) + 0.35 * band(r.normal(0, 1, len(t)), 4000, 9000) * np.exp(-t / (d * 0.3)); y *= np.minimum(1, t / 0.012); y /= np.sqrt((y ** 2).sum())
        for i, q in enumerate(taps): y[int((q + 0.0017 * c * (1 if i % 2 else -1)) * SR)] += 0.30 * 0.75 ** i * (1 if (i + c) % 2 else -1)
        o.append(y)
    _ir[kind] = np.stack(o, 1); return _ir[kind]
def tone(y, lift, mud=-4.0, low=-6.0):      # brighter from 1.4 kHz on, less of the dull part round 260 Hz: a small speaker makes that part of its own
    n = len(y); m = n + 2048; f = np.maximum(np.fft.rfftfreq(m, 1 / SR), 1.0); g = 1 + (10 ** (lift / 20) - 1) * f ** 2 / (f ** 2 + 1400.0 ** 2); g *= 1 + (10 ** (mud / 20) - 1) * np.exp(-0.5 * (np.log2(f / 260.0) / 0.7) ** 2); g *= 10 ** (low / 20 / (1 + (f / 135.0) ** 4)); return np.fft.irfft(np.fft.rfft(y, m, axis=0) * g[:, None], m, axis=0)[:n]
def conv(x, h): n = len(x) + len(h) - 1; m = 1 << int(np.ceil(np.log2(n))); return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(h, m), m)[:n]
def wet(x, kind="street", g=0.35, wide=0.35):      # dry in the middle, its upper part a little apart left and right, tail around it
    h = room(kind); n = len(x) + len(h) - 1; y = np.stack([fit(x, n / SR + 0.001)[:n]] * 2, 1); up = band(x, 700); k = int(0.0011 * SR); a = np.zeros(n); a[k:k + len(up)] = up[:n - k]; y[:, 0] += wide * a; y[:, 1] -= wide * a
    src = band(x, 240); t = np.stack([conv(src, h[:, 0]), conv(src, h[:, 1])], 1); return y + t * (0.55 * g * np.abs(x).max() / (np.abs(t).max() + 1e-9))      # g = how high the tail stands beside the blow
def pan(x, a, z): u = np.linspace(a, z, len(x)); th = (u + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.3
def add(*xs):      # stereo sounds on top of each other
    n = max(len(x) + int(o * SR) for x, _, o in xs); y = np.zeros((n, 2))
    for x, g, o in xs:
        if x.ndim == 1: x = np.stack([x, x], 1)
        k = int(o * SR); y[k:k + len(x)] += x * g
    return y
def press(y, amount=3.0, rel=0.09):      # everything nearer to the loudest: thick without a click
    p = np.abs(y).max(1); H = 64; e = np.array([p[i:i + H].max() for i in range(0, len(p), H)]); g = np.zeros(len(e)); v = 0.0; a = np.exp(-H / SR / rel)
    for i, q in enumerate(e): v = max(q, v * a); g[i] = v
    g = np.interp(np.arange(len(p)), np.arange(len(e)) * H, g) / (np.abs(y).max() + 1e-9); return y * ((g + 0.02) ** (1.0 / amount - 1.0))[:, None]
def heard(y):      # how loud a phone would play it: only what is over 250 Hz counts, its loudest 60 ms
    m = band(y.mean(1), 250, 9000); w = int(0.06 * SR); m = np.pad(m, (0, max(0, w * 2 - len(m)))); return np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'valid').max())
def save(n, y, loud=0.20, s=None, peak=0.86, sq=2.2, q=4, loop=False, lift=8.0, mud=-4.0):
    NEW.add(n)
    if ONLY and n not in ONLY and n.rsplit('_', 1)[0] not in ONLY: return
    if y.ndim == 1: y = np.stack([y, y], 1)
    if s: y = y[:int(s * SR)]
    if not loop and (lift or mud): y = tone(y, lift, mud)
    cut = 62 if n == 'storm' else 34; y = np.stack([band(y[:, 0], cut, 22050, 2), band(y[:, 1], cut, 22050, 2)], 1)
    if not loop: y = fade(press(y / np.abs(y).max(), sq) if sq > 1 else y, 0.0008, min(0.25, len(y) / SR * 0.3))
    y = y / np.abs(y).max(); g = loud / heard(y); y = y * g
    if np.abs(y).max() > peak: y = peak * np.tanh(y / peak * 1.0) if np.abs(y).max() < 3 * peak else y / np.abs(y).max() * peak      # rounded, not cut off
    p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', str(q), OUT + n + '.ogg'], input=y.astype(np.float32).tobytes(), check=True)
    print('%-10s %5.2f s  peak %.2f  on a phone %.3f' % (n, len(y) / SR, np.abs(y).max(), heard(y)))
SW = lambda i, r=1.0: L(f'artisticdude_swishes/swish-{i}.wav', r); IM = lambda i, r=1.0: hard(L(f'starninjas_impact/impact.{i}.ogg', r)); BF = lambda n, r=1.0: hard(L(f'rubberduck_bfh/bfh1_{n}.ogg', r)); BA = lambda n, r=1.0: hard(L(f'rubberduck_bang/{n}.ogg', r)); RD = lambda n, r=1.0: hard(L(f'rubberduck_100/{n}.ogg', r)); DI = lambda i, r=1.0: hard(L(f'starninjas_ding/ding.{i}.ogg', r), 0.3); CR = lambda n, r=1.0: L(f'rubberduck_creature/{n}.ogg', r); QH = lambda i, r=1.0: hard(L('qubodup_hits/hit%02d.mp3.flac' % i, r)); QW = lambda n, r=1.0: hard(L(f'qubodup_wood/{n}.mp3.flac', r)); YE = lambda n, r=1.0: L(f'haeldb_yells/{n}.flac', r)
def rush(s, f0, f1, peak=0.6, w=0.45, body=0.6):      # past the ear: the pitch climbs to it and falls behind it
    up = lambda u: f0 * (f1 / f0) ** (np.sin(np.pi * min(1.0, u / (2 * peak))) if u < peak else np.cos(np.pi / 2 * (u - peak) / (1 - peak))); t = T(s) / s; e = np.where(t < peak, (t / peak) ** 2.2, np.exp(-(t - peak) / (1 - peak) * 3.2)); return norm(sweep(s, up, w) * e + body * sweep(s, lambda u: up(u) * 0.33, w) * e)

# ------------------------------------------------------------------ blows
for i in range(5):      # HIT. Heard forty times a minute: short, hard, each a little different
    x = mix((crack(0.005, 1800), 0.55, 0), (band(IM([2, 4, 6, 8, 5][i], [1.15, 1.0, 1.1, 0.9, 1.05][i])[:int(0.22 * SR)], 250), 0.8, 0.0), (BF('hit_0%d' % [1, 6, 4, 6, 1][i], [0.85, 0.8, 0.75, 1.0, 1.1][i])[:int(0.3 * SR)], 0.6, 0), (band(QH([20, 25, 30, 25, 20][i], [1.2, 1.1, 1.2, 0.95, 1.05][i])[:int(0.3 * SR)], 90), 0.7, 0), (punch(420 + 30 * i, 105, 0.022, 0.26, 0.07, 3.0), 0.9, 0))
    save(f'strike_{i+1}', wet(drive(norm(x), 2.4), 'street', 0.30), 0.24, 0.62)
for i in range(3):      # the golden one: the same and a blade of light through it
    x = mix((crack(0.007, 1500), 0.7, 0), (band(IM([7, 10, 3][i], 0.9)[:int(0.35 * SR)], 200), 0.9, 0), (BA(['bang_01', 'bang_04', 'bang_02'][i], 0.95)[:int(0.5 * SR)], 0.8, 0), (punch(520, 84, 0.034, 0.42, 0.13, 3.2), 1.0, 0), (QH([25, 20, 30][i], 0.85)[:int(0.4 * SR)], 0.6, 0))
    save(f'crit_{i+1}', add((wet(drive(norm(x), 2.8), 'street', 0.42), 1.0, 0), (wet(band(steel(1240 + 160 * i, 0.9, 0.20, i), 900) * 0.30 + 0.4 * fit(sweep(0.35, lambda u: 9000 * 0.25 ** u, 0.35) * env(0.35, 0.002, 0.10), 0.9), 'street', 0.5, 0.6), 0.55, 0.004)), 0.28, 1.0)
for i in range(3):      # what ends a chain, breaks a tower, opens an eye: the greatest there is
    x = mix((crack(0.012, 900, 0.08), 0.9, 0), (BA(['bang_03', 'bang_01', 'cannon_02'][i], [0.62, 0.55, 0.66][i]), 1.0, 0), (BA(['cannon_01', 'cannon_02', 'bang_04'][i], 0.7), 0.7, 0.01), (punch(620, 62, 0.060, 0.9, 0.30, 3.6), 1.1, 0), (RD('explosion', 0.6), 0.9, 0.012), (QH([20, 35, 25][i], 0.7), 0.7, 0))
    save(f'mega_{i+1}', add((wet(drive(norm(x), 3.4), 'canyon', 0.75, 0.45), 1.0, 0), (wet(rubble(1.5, 20, 0.6, 1.1, 0.7, i), 'canyon', 0.5, 0.8), 0.30, 0.16), (band(noise(2.0), 150, 700) * env(2.0, 0.03, 0.5), 0.05, 0.02)), 0.34, 2.5, sq=3.0)
for i in range(3):      # heavy: a body thrown against something
    save(f'heavy_{i+1}', wet(drive(norm(mix((crack(0.008, 1000), 0.5, 0), (IM([7, 9, 10][i], 0.72)[:int(0.5 * SR)], 0.8, 0), (BA(f'bang_0{i+1}', 0.72), 0.8, 0), (punch(380, 72, 0.045, 0.5, 0.16, 3), 1.0, 0))), 2.8), 'street', 0.5), 0.28, 1.1)
for i in range(4): save(f'hit_{i+1}', wet(drive(norm(mix((crack(0.004, 2000), 0.5, 0), (IM([1, 2, 4, 6][i], 1.0)[:int(0.3 * SR)], 0.8, 0), (BF('hit_0%d' % [1, 6, 1, 6][i], 1.0)[:int(0.3 * SR)], 0.6, 0), (punch(360, 110, 0.02, 0.22, 0.06), 0.7, 0))), 2.2), 'street', 0.25), 0.21, 0.55)
for i in range(2): save(f'kick_{i+1}', wet(drive(norm(mix((SW([4, 9][i], 1.1), 0.5, 0), (QH([20, 25][i], 1.1)[:int(0.3 * SR)], 0.9, 0.04), (punch(400, 100, 0.02, 0.22, 0.06), 0.8, 0.04), (crack(), 0.4, 0.04))), 2.2), 'street', 0.25), 0.21, 0.5)
for i in range(4):      # blade on blade: a crack, teeth, and steel that sings on
    x = mix((crack(0.010, 2200, 0.07), 0.9, 0), (band(IM([2, 3, 6, 1][i], 1.25)[:int(0.4 * SR)], 400), 0.8, 0), (DI([4, 1, 4, 2][i], [1.0, 1.5, 0.84, 1.6][i])[:int(0.9 * SR)], 0.55, 0), (BF('hit_04', 1.1), 0.5, 0), (punch(480, 120, 0.025, 0.3, 0.09, 3), 0.8, 0)); sp = band(noise(0.7), 4500, 12000) * (rng.random(int(0.7 * SR)) > 0.985) * env(0.7, 0.002, 0.16)
    save(f'steel_{i+1}', add((wet(drive(norm(x), 2.4), 'street', 0.45), 1.0, 0), (wet(steel([690, 760, 610, 835][i], 1.1, 0.30, 20 + i), 'canyon', 0.3, 0.7), 0.42, 0.002), (wet(norm(sp), 'close', 0.2, 0.9), 0.25, 0.02)), 0.28, 1.4)
save('guard', wet(drive(norm(mix((crack(0.006, 2000), 0.6, 0), (DI(4, 0.9), 0.7, 0), (IM(8, 1.1)[:int(0.3 * SR)], 0.7, 0), (steel(540, 0.7, 0.16, 5), 0.4, 0))), 2), 'street', 0.35), 0.22, 0.9)
save('parry', add((wet(drive(norm(mix((crack(0.008, 2200), 0.8, 0), (DI(4, 1.2), 0.8, 0), (IM(1, 1.3)[:int(0.3 * SR)], 0.7, 0), (punch(500, 130, 0.02, 0.25, 0.07), 0.6, 0))), 2.4), 'street', 0.4), 1, 0), (wet(steel(980, 0.8, 0.22, 8), 'street', 0.4, 0.7), 0.4, 0)), 0.26, 1.0)
for i in range(2): save(f'clang_{i+1}', wet(drive(norm(mix((crack(0.005, 1500), 0.5, 0), (DI([2, 1][i], 0.8)[:int(1.0 * SR)], 0.8, 0), (IM([3, 5][i], 0.8)[:int(0.4 * SR)], 0.7, 0))), 2), 'street', 0.45), 0.20, 1.2)
save('smash', add((wet(drive(norm(mix((crack(0.012, 900, 0.08), 0.7, 0), (QW('crack04', 0.85)[:int(1.0 * SR)], 0.9, 0), (BA('bang_04', 0.8), 0.8, 0), (punch(420, 80, 0.04, 0.4, 0.12, 3), 0.9, 0))), 2.8), 'street', 0.5), 1, 0), (rubble(1.0, 12, 0.8, 1.4, 0.5, 9), 0.35, 0.08)), 0.28, 1.7)
save('break', add((wet(drive(norm(mix((crack(0.02, 2500, 0.12), 0.8, 0), (QW('crack05', 1.3)[:int(0.9 * SR)], 0.8, 0), (L('kenney_iface/glass_004.ogg', 0.8), 0.8, 0), (L('kenney_iface/glass_001.ogg', 0.7), 0.7, 0.02), (punch(420, 120, 0.03, 0.3, 0.08), 0.6, 0))), 2), 'street', 0.4), 1, 0), (band(rubble(1.0, 26, 1.8, 3.2, 0.5, 11), 1800), 0.45, 0.05)), 0.24, 1.6)
# ------------------------------------------------------------------ his lines: a sheet of air is cut from one side to the other
for i in range(4):
    a, z = [(-0.9, 0.9), (0.9, -0.9), (-0.7, 0.8), (0.8, -0.6)][i]; w = rush(0.34, 900, 7500, 0.30, 0.40, 0.5); x = mix((crack(0.007, 2600), 0.8, 0.045), (band(IM([2, 6, 1, 8][i], 1.3)[:int(0.25 * SR)], 500), 0.5, 0.05), (punch(560, 120, 0.028, 0.3, 0.08, 3), 0.8, 0.045), (SW([4, 9, 7, 3][i], 0.9), 0.5, 0.0)); y = sweep(0.5, lambda u: 5200 * 0.20 ** u, 0.30) * env(0.5, 0.004, 0.12)
    save(f'cut_{i+1}', add((pan(w, a, z), 0.8, 0), (wet(drive(norm(x), 2.4), 'street', 0.45), 0.8, 0), (pan(y, z, a), 0.4, 0.05), (wet(steel(1500 + 210 * i, 0.6, 0.10, 40 + i), 'canyon', 0.5, 0.8), 0.16, 0.05)), 0.23, 0.95)
for i in range(2):      # the warning: teeth drawn along steel, short. No whistle any more
    s = 0.42; g = band(noise(s), 1200, 7000) * (0.35 + 0.65 * (np.sin(2 * np.pi * np.cumsum(38 + 90 * T(s) / s) / SR) > 0.2)) * (T(s) / s) ** 1.3; save(f'cut_tell_{i+1}', add((pan(norm(g), -0.5 + i, 0.5 - i), 0.8, 0), (pan(rush(s, 500, 2600, 0.92, 0.4, 0.8), 0.6 - i, -0.4 + i), 0.7, 0)), 0.10, s, sq=1.5, lift=-3.0, mud=0.0)
save('snip', add((pan(rush(0.10, 1500, 6000, 0.8), -0.6, 0.2), 0.6, 0), (wet(drive(norm(mix((crack(0.008, 2500), 1, 0), (DI(4, 1.7)[:int(0.25 * SR)], 0.7, 0), (punch(500, 200, 0.02, 0.15, 0.04), 0.5, 0))), 2.4), 'street', 0.5), 0.8, 0.09), (wet(drive(norm(mix((crack(0.010, 2200), 1, 0), (DI(4, 1.45)[:int(0.35 * SR)], 0.8, 0), (IM(6, 1.2)[:int(0.2 * SR)], 0.7, 0), (punch(440, 130, 0.03, 0.25, 0.07), 0.8, 0))), 2.6), 'canyon', 0.5), 1, 0.23)), 0.24, 1.1)
z = np.zeros(int(1.3 * SR)); at = 0.0
while at < 1.15: c = band(noise(0.02), 900, 9000) * env(0.02, 0.0004, 0.004) * (0.3 + rng.random()); j = int(at * SR); z[j:j + len(c)] += c[:len(z) - j]; at += (0.002 + 0.011 * rng.random()) * (0.6 + at)
save('rip', add((pan(norm(z), -0.9, 0.9), 0.9, 0), (pan(sweep(1.3, lambda u: 700 * 7.0 ** u, 0.5) * env(1.3, 0.02, 0.6), 0.8, -0.8), 0.6, 0), (wet(drive(norm(mix((punch(500, 66, 0.08, 1.0, 0.34, 3.4), 1, 0), (BA('bang_03', 0.7), 0.7, 0), (crack(0.012, 1200, 0.08), 0.6, 0))), 3), 'canyon', 0.6), 0.9, 0)), 0.30, 2.0)
save('tear', add((wet(drive(norm(mix((QW('crack06', 0.7), 1.0, 0), (QW('crack02', 0.6), 0.8, 0.1), (band(noise(2.0), 80, 420) * env(2.0, 0.05, 0.7) * 0.25, 0.7, 0), (punch(300, 58, 0.12, 1.2, 0.4, 3), 0.7, 0))), 2.6), 'canyon', 0.55), 1, 0), (rubble(1.8, 18, 0.55, 1.0, 1.0, 21), 0.4, 0.2)), 0.26, 2.8)
for i in range(2): save(f'crumble_{i+1}', add((wet(drive(rubble(2.0, 34, 0.5, 1.0, 1.1, 31 + i), 2.2), 'canyon', 0.6, 0.7), 1, 0.05), (wet(band(noise(2.4), 90, 600) * env(2.4, 0.10, 0.8), 'canyon', 0.3, 0.8), 0.14, 0), (wet(drive(norm(mix((BA('cannon_02', 0.55), 1, 0), (punch(280, 60, 0.09, 0.9, 0.3, 3), 0.8, 0))), 2.6), 'canyon', 0.5), 0.8, 0)), 0.25, 3.0)      # a tower comes down
# ------------------------------------------------------------------ fire
for i in range(4): save(f'blast_{i+1}', add((wet(drive(norm(mix((crack(0.014, 800, 0.1), 0.8, 0), (BA(['bang_01', 'cannon_01', 'bang_03', 'cannon_02'][i], [0.75, 0.62, 0.68, 0.6][i]), 1, 0), (RD('explosion', [0.7, 0.8, 0.62, 0.75][i]), 0.8, 0.01), (punch(460, 64, 0.06, 0.7, 0.22, 3.4), 0.9, 0))), 3.0), 'canyon', 0.6), 1, 0), (rubble(1.0, 10, 0.8, 1.5, 0.5, 51 + i), 0.22, 0.15)), 0.28, 1.9)
save('boom', wet(drive(norm(mix((BA('cannon_02', 0.5), 1, 0), (RD('explosion', 0.45), 0.8, 0), (punch(320, 58, 0.10, 1.3, 0.42, 3.2), 0.9, 0), (band(noise(1.6), 100, 500) * env(1.6, 0.02, 0.5) * 0.2, 0.5, 0))), 2.8), 'canyon', 0.8, 0.5), 0.25, 2.8)
for i in range(2): save(f'pop_{i+1}', wet(drive(norm(mix((BA(f'bang_0{[2, 4][i]}', 1.15), 1, 0), (crack(), 0.5, 0), (punch(380, 110, 0.03, 0.25, 0.07), 0.7, 0))), 2.2), 'street', 0.4), 0.20, 0.8)
for i in range(2): save(f'cannon_{i+1}', wet(drive(norm(mix((crack(0.012, 900, 0.08), 0.7, 0), (BA(['cannon_01', 'cannon_03'][i], 0.7), 1, 0), (punch(440, 70, 0.05, 0.6, 0.2, 3.2), 0.9, 0))), 2.8), 'canyon', 0.65), 0.25, 1.7)
# ------------------------------------------------------------------ speed
for i in range(3): save(f'dash_{i+1}', add((pan(rush(0.34, [420, 360, 480][i], [3400, 2800, 4200][i], 0.28, 0.5, 0.9), -0.8, 0.8), 1, 0), (wet(drive(norm(mix((SW([7, 4, 9][i], 0.75), 1, 0), (punch(340, 120, 0.03, 0.2, 0.06), 0.6, 0.01))), 2), 'street', 0.35), 0.7, 0)), 0.20, 0.6)
for i in range(3): save(f'strike_go_{i+1}', add((pan(rush(0.22, 700, [5200, 6400, 4600][i], 0.75, 0.42, 0.7), 0.7, -0.5), 1, 0), (wet(SW([10, 12, 11][i], 1.0), 'close', 0.3), 0.45, 0.02)), 0.15, 0.24, sq=1.6)
for i in range(3): a = [-1, 1, -0.8][i]; save(f'pass_{i+1}', add((pan(rush([0.75, 0.62, 0.9][i], 190, [1300, 1600, 1000][i], 0.45, 0.55, 1.0), a, -a), 1, 0), (pan(band(noise(0.7), 110, 420) * env(0.7, 0.28, 0.14), a, -a), 0.25, 0)), 0.19, 0.95)      # a tower goes by his ear
for i in range(2): save(f'whirl_{i+1}', add((pan(rush(0.45, 300, [2000, 1600][i], 0.45, 0.5, 0.9), [-0.9, 0.9][i], [0.9, -0.9][i]), 1, 0), (wet(SW([3, 9][i], 0.55), 'close', 0.3), 0.6, 0.03)), 0.17, 0.6)
save('sling', add((pan(rush(0.6, 260, 5000, 0.35, 0.5, 0.9), -0.7, 0.9), 1, 0.03), (wet(drive(norm(mix((crack(0.006, 1500), 0.8, 0), (RD('spring_02', 0.7), 0.4, 0), (punch(620, 110, 0.05, 0.35, 0.11, 3), 1, 0))), 2.6), 'street', 0.5), 0.9, 0)), 0.24, 1.0)
for i in range(2): save(f'jump_{i+1}', add((pan(rush(0.26, 380, [1900, 2300][i], 0.4, 0.5, 0.8), -0.3, 0.3), 1, 0), (wet(SW([5, 8][i], 0.9), 'close', 0.25), 0.6, 0)), 0.12, 0.34, sq=1.6)
for i in range(2): save(f'land_{i+1}', wet(drive(norm(mix((QH([25, 30][i], 1.2)[:int(0.25 * SR)], 0.8, 0), (BF('wood_hit_03', 0.9), 0.6, 0), (punch(300, 90, 0.025, 0.2, 0.06), 0.8, 0), (band(noise(0.2), 800, 5000) * env(0.2, 0.002, 0.03) * 0.3, 0.6, 0))), 2.2), 'street', 0.3), 0.18, 0.5)
# ------------------------------------------------------------------ before and after: what makes the great one great
s = 0.75; save('hush', add((pan(sweep(s, lambda u: 260 * 14.0 ** u, 0.5) * (T(s) / s) ** 2.4, -0.9, 0.0), 1, 0), (pan(sweep(s, lambda u: 240 * 12.0 ** u, 0.5) * (T(s) / s) ** 2.4, 0.9, 0.0), 1, 0), (np.concatenate([L('starninjas_ding/ding.1.ogg', 0.9)[:int(s * SR)][::-1]]) * 1.0, 0.35, 0)), 0.17, s, sq=1.4, lift=0.0, mud=0.0)      # the air is drawn in, then nothing: the blow comes into silence
s = 1.9; u_ = T(s) / s; trem = 0.55 + 0.45 * np.sin(2 * np.pi * np.cumsum(5 + 24 * u_ ** 2) / SR); save('riser', add((pan(sweep(s, lambda u: 180 * 26.0 ** (u ** 1.3), 0.55) * u_ ** 1.8 * trem, -0.8, 0.5), 1, 0), (pan(sweep(s, lambda u: 160 * 22.0 ** (u ** 1.3), 0.55) * u_ ** 1.8 * trem, 0.8, -0.5), 1, 0), (drive(np.sin(2 * np.pi * np.cumsum(70 * 6.0 ** u_) / SR + 3 * np.sin(2 * np.pi * np.cumsum(31 * 5.0 ** u_) / SR)) * u_ ** 2.2, 3), 0.22, 0)), 0.20, s, sq=1.4, lift=0.0, mud=0.0)
save('slow_in', add((pan(sweep(0.6, lambda u: 3200 * 0.06 ** u, 0.5) * env(0.6, 0.01, 0.22), 0.9, -0.9), 1, 0), (wet(drive(punch(240, 58, 0.16, 0.6, 0.26, 3), 2), 'canyon', 0.6), 0.7, 0)), 0.17, 1.2)      # time goes thick
save('slow_out', pan(rush(0.4, 200, 2600, 0.8, 0.5, 0.8), -0.6, 0.6), 0.15, 0.4, sq=1.5, lift=0.0, mud=0.0)
save('heart', wet(drive(norm(mix((punch(190, 62, 0.04, 0.28, 0.08, 3.6), 1, 0), (punch(160, 56, 0.04, 0.3, 0.09, 3.6), 0.75, 0.19), (band(noise(0.1), 200, 700) * env(0.1, 0.002, 0.02) * 0.3, 0.4, 0))), 3), 'close', 0.4), 0.11, 0.75)
save('world', add((wet(drive(norm(mix((crack(0.02, 700, 0.12), 0.9, 0), (BA('bang_03', 0.5), 1, 0), (BA('cannon_01', 0.5), 0.8, 0.01), (punch(700, 54, 0.09, 1.6, 0.5, 3.8), 1.1, 0), (RD('gong_02', 0.45), 0.35, 0.0))), 3.4), 'canyon', 0.95, 0.5), 1, 0), (pan(sweep(1.8, lambda u: 6000 * 0.03 ** u, 0.5) * env(1.8, 0.004, 0.5), -0.9, 0.9), 0.45, 0), (rubble(1.6, 16, 0.5, 1.0, 0.9, 71), 0.25, 0.2)), 0.34, 3.0, sq=3)      # another world, all at once
# ------------------------------------------------------------------ throats. The hero: one man, short. SEVER: another, doubled with steel. The giant: a beast at half its speed
def bark(n, a, d, r=1.0):      # the loud part of a shout, from where it starts
    x = YE(n, r); e = np.convolve(np.abs(x), np.ones(900) / 900, 'same'); k = int(np.argmax(e > 0.35 * e.max())); return fade(x[max(0, k - 500):][:int(d * SR)], 0.004, 0.06)
for i, (n, d) in enumerate([('3grunt3', 0.26), ('3grunt4', 0.24), ('3grunt5', 0.26), ('3yell4', 0.34), ('3grunt1', 0.32), ('3yell9', 0.36)]): save(f'kiai_{i+1}', wet(drive(norm(band(bark(n, 0, d, 1.06), 160, 9000)), 2.2), 'street', 0.40, 0.2), 0.17, 0.8, lift=3.0, mud=0.0)
for i, (n, d) in enumerate([('3yell2', 0.8), ('3yell14', 0.95), ('3yell1', 1.0)]): save(f'yell_{i+1}', wet(drive(norm(band(bark(n, 0, d, 1.04), 160, 9000)), 2.6), 'canyon', 0.6, 0.25), 0.24, 1.9, lift=3.0, mud=0.0)
for i, (n, d) in enumerate([('1yell12', 0.5), ('1yell5', 0.55), ('1yell4', 0.6), ('1yell3', 0.8)]):
    x = bark(n, 0, d, 0.86); lo = bark(n, 0, d, 0.60); m = max(len(x), len(lo)); t = np.arange(m) / SR; x = fit(x, m / SR + 1e-6)[:m]; lo = fit(lo, m / SR + 1e-6)[:m]; y = norm(x) * (0.7 + 0.3 * np.sin(2 * np.pi * 83 * t)) + 0.7 * norm(lo) + 0.25 * norm(band(noise(m / SR + 1e-6)[:m], 2500, 8000) * np.abs(x)); save(f'sever_{i+1}', wet(drive(norm(y), 2.6), 'canyon', 0.7, 0.5), 0.19, 1.6, lift=3.0, mud=0.0)
for i in range(2):
    a = CR(['roar_04', 'roar_05'][i], 0.48); b = CR(['troll_02', 'roar_06'][i], 0.42); c = bark(['1yell4', '1yell3'][i], 0, 0.9, 0.5); x = mix((a, 1, 0), (b, 0.8, 0.05), (c, 0.5, 0.03)); n_ = band(noise(len(x) / SR + 1e-6)[:len(x)], 300, 2600) * np.convolve(np.abs(x), np.ones(1200) / 1200, 'same'); save(f'roar_big_{i+1}', wet(drive(norm(norm(x) + 0.5 * norm(n_)), 3.6), 'canyon', 0.85, 0.5), 0.32, 3.0, sq=2.6, lift=3.0, mud=0.0)
save('growl', wet(drive(norm(mix((CR('roar_06', 0.6), 1, 0), (CR('troll_03', 0.55), 0.8, 0.04), (CR('grunt_08', 0.6), 0.7, 0.1))), 3), 'street', 0.5), 0.22, 1.6)
for i, (n, d) in enumerate([('3yell6', 0.42), ('3grunt2', 0.38)]): save(f'hurt_{i+1}', add((wet(drive(norm(band(bark(n, 0, d, 1.0), 160, 9000)), 2.2), 'street', 0.35, 0.2), 0.8, 0.02), (wet(drive(norm(mix((crack(0.006, 1200), 0.7, 0), (QH(20, 1.0)[:int(0.3 * SR)], 0.8, 0), (punch(420, 90, 0.03, 0.3, 0.08, 3), 1, 0))), 2.8), 'street', 0.3), 0.9, 0)), 0.24, 1.0)
for i in range(2): save(f'stamp_{i+1}', add((wet(drive(norm(mix((BA('cannon_02', [0.5, 0.45][i]), 1, 0), (punch(300, 60, 0.07, 0.7, 0.2, 3.6), 1, 0), (crack(0.01, 700, 0.06), 0.4, 0))), 3), 'canyon', 0.7), 1, 0), (rubble(0.7, 7, 0.7, 1.3, 0.4, 81 + i), 0.25, 0.06)), 0.24, 1.7)      # something as big as a house takes a step
# ------------------------------------------------------------------ the thread
def zap(f, s, d, seed): return norm(drive(steel(f, s, d, seed) * 0.6 + 0.6 * np.sin(2 * np.pi * np.cumsum(f * (1 + 2.2 * np.exp(-T(s) / 0.018))) / SR) * env(s, 0.001, d * 0.6), 2.2))
for i in range(3): save(f'catch_{i+1}', add((wet(mix((zap([392, 440, 349][i], 0.5, 0.13, 90 + i), 0.8, 0), (crack(0.004, 2500), 0.6, 0), (SW([10, 12, 11][i], 1.2), 0.4, 0)), 'street', 0.45, 0.5), 1, 0), (pan(rush(0.2, 900, 4200, 0.3), -0.5, 0.5), 0.35, 0)), 0.17, 0.8)
for i in range(2): save(f'let_go_{i+1}', add((pan(rush(0.36, 480, [3600, 3000][i], 0.25, 0.45, 0.7), -0.6, 0.7), 1, 0), (wet(zap([330, 294][i], 0.4, 0.09, 95 + i), 'street', 0.4, 0.5), 0.5, 0)), 0.17, 0.7)
save('snap', wet(drive(norm(mix((crack(0.007, 1800), 1, 0), (zap(520, 0.4, 0.07, 99), 0.7, 0), (punch(520, 160, 0.02, 0.18, 0.05), 0.7, 0))), 2.4), 'street', 0.45, 0.5), 0.19, 0.7)
save('unbound', add((wet(drive(norm(mix((crack(0.01, 1200, 0.07), 0.6, 0), (punch(640, 86, 0.06, 0.7, 0.22, 3.4), 1, 0), (zap(196, 1.2, 0.34, 101), 0.6, 0), (BA('bang_02', 0.8), 0.6, 0))), 2.8), 'canyon', 0.7, 0.5), 1, 0), (pan(sweep(1.1, lambda u: 700 * 9.0 ** u, 0.45) * env(1.1, 0.25, 0.3), -0.8, 0.8), 0.6, 0.02)), 0.27, 2.0)
save('weave', add((wet(drive(norm(mix(*[(zap(f, 1.2, 0.35, 110 + i), 0.5, 0.014 * i) for i, f in enumerate([98, 147, 207, 311, 466, 659])], (punch(560, 80, 0.06, 0.8, 0.25, 3), 0.9, 0.05), (crack(0.01, 1500, 0.07), 0.5, 0.05))), 2.4), 'canyon', 0.7, 0.6), 1, 0), (pan(rush(0.8, 400, 6000, 0.2, 0.5), -0.9, 0.9), 0.5, 0)), 0.27, 2.2)      # every thread goes tight at once: one crash, not a chord
save('stitch', add((wet(drive(norm(mix((crack(0.005, 2200), 0.9, 0.05), (zap(494, 0.3, 0.06, 120), 0.8, 0.05), (punch(480, 150, 0.02, 0.18, 0.05), 0.8, 0.05))), 2.2), 'street', 0.4, 0.5), 1, 0), (pan(rush(0.12, 1200, 5000, 0.7), -0.6, 0.6), 0.5, 0)), 0.20, 0.6)
save('gold', wet(mix((band(steel(1660, 0.6, 0.10, 130), 1200), 0.6, 0), (sweep(0.3, lambda u: 10000 * 0.4 ** u, 0.3) * env(0.3, 0.001, 0.07), 0.6, 0), (crack(0.003, 4000), 0.4, 0)), 'street', 0.5, 0.8), 0.10, 0.6, sq=1.5, lift=0.0, mud=0.0)
save('glint', wet(mix((band(DI(4, 1.5), 900), 0.7, 0), (sweep(0.25, lambda u: 3000 * 3.0 ** u, 0.3) * env(0.25, 0.06, 0.05), 0.6, 0)), 'street', 0.5, 0.8), 0.12, 0.7, sq=1.5, lift=0.0, mud=0.0)
save('charge', add((pan(sweep(0.9, lambda u: 220 * 12.0 ** u, 0.5) * (T(0.9) / 0.9) ** 1.5, -0.8, 0.6), 1, 0), (drive(np.sin(2 * np.pi * np.cumsum(90 * 4.0 ** (T(0.9) / 0.9)) / SR) * (T(0.9) / 0.9) ** 1.4, 4), 0.25, 0), (wet(norm(band(noise(0.9), 1500, 8000) * (rng.random(int(0.9 * SR)) > 0.97) * (T(0.9) / 0.9)), 'close', 0.2, 0.9), 0.3, 0)), 0.19, 0.9, sq=1.5, lift=0.0, mud=0.0)
save('go', add((wet(drive(norm(mix((crack(0.01, 1200, 0.07), 0.7, 0), (BA('bang_01', 0.8), 0.9, 0), (punch(520, 80, 0.05, 0.5, 0.16, 3.2), 1, 0), (DI(4, 1.0), 0.4, 0))), 2.8), 'canyon', 0.6), 1, 0), (pan(rush(0.5, 500, 5000, 0.2), -0.8, 0.8), 0.5, 0)), 0.26, 1.7)
save('die', add((wet(drive(norm(mix((bark('3yell6', 0, 0.9, 0.9), 0.8, 0.02), (BA('bang_03', 0.6), 0.9, 0), (punch(420, 52, 0.12, 1.2, 0.4, 3.4), 1, 0))), 2.8), 'canyon', 0.8), 1, 0), (pan(sweep(1.4, lambda u: 3500 * 0.05 ** u, 0.5) * env(1.4, 0.01, 0.4), 0.9, -0.9), 0.5, 0)), 0.27, 2.4)
# ------------------------------------------------------------------ what never stops
def loop_(x, s, over=0.8): n = int(s * SR); k = int(over * SR); y = x[:n].copy(); u = np.linspace(0, 1, k); y[:k] = (y[:k].T * np.sqrt(u) + x[n:n + k].T * np.sqrt(1 - u)).T; return y
def wind_(s, lo, hi, seed): r = np.random.default_rng(seed); n = int(s * SR); g = np.interp(np.arange(n), np.linspace(0, n, 14), r.uniform(0.55, 1.0, 14)); return norm(band(r.normal(0, 1, n), lo, hi, 2) * g)
save('gale', loop_(np.stack([wind_(5.8, 260, 1500, 1) + 0.35 * wind_(5.8, 1800, 5200, 2), wind_(5.8, 260, 1500, 3) + 0.35 * wind_(5.8, 1800, 5200, 4)], 1), 5.0), 0.20, sq=1, loop=True)
x = np.stack([wind_(8.8, 70, 420, 5) + 0.25 * wind_(8.8, 500, 1600, 6), wind_(8.8, 70, 420, 7) + 0.25 * wind_(8.8, 500, 1600, 8)], 1); save('place', loop_(x, 8.0), 0.10, sq=1, loop=True)
t = T(4.8); eng = lambda ph: drive(norm(sum(np.sin(2 * np.pi * f * t + ph * i) / (1 + 0.5 * i) for i, f in enumerate([55, 82.5, 110, 137.5, 220, 275]))) * (0.6 + 0.4 * np.sin(2 * np.pi * 11.25 * t)), 4); save('storm', loop_(np.stack([0.6 * eng(0.0) + 0.8 * wind_(4.8, 300, 2600, 9), 0.6 * eng(1.3) + 0.8 * wind_(4.8, 300, 2600, 10)], 1), 4.0), 0.18, sq=1, loop=True)      # the third side: he falls through it at sixty metres a second
# ------------------------------------------------------------------ everything older: the recipes of make_audio.py as they are, then room, width and overtones a phone can play. As loud against each other as before
KEEP = {'hum', 'ui', 'glint'}
def refit(name, x, peak=0.8, length=None, _loop=False):
    if name in NEW or (ONLY and name not in ONLY and name.rsplit('_', 1)[0] not in ONLY): return
    x = np.asarray(x, float); x = x[:int(length * SR)] if length else x
    if name in KEEP: old_save(name, x, peak, length); return
    x = norm(x) * peak; was = heard(np.stack([x, x], 1)); low = band(x, 40, 260); over = band(drive(low / (np.abs(low).max() + 1e-9), 5.0, 0.2), 170, 1600) * np.abs(low).max() * 0.55
    y = wet(drive(norm(x + over), 1.7), 'close' if name.startswith(('step', 'swing')) else 'street', 0.18 if name.startswith('step') else 0.34, 0.45); save(name, y, max(was * 1.05, 0.04), len(x) / SR + (0.12 if name.startswith(('step', 'swing')) else 0.55), sq=1.5, q=3, lift=4.0)
head, recipes = open(R + '/make_audio.py').read().split('# --- him\n', 1); g = {'__file__': R + '/make_audio.py'}; exec(head, g); old_save = g['save']; done = set(NEW)
def pass_(n, x, *p, **o):
    if o.get('loop') and n not in done and not ONLY: old_save(n, x, *p, **o)
    elif n not in done and not o.get('loop'): refit(n, x, *p, **o)
g['save'] = pass_; exec(recipes, g)
