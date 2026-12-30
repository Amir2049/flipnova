#!/usr/bin/env python3
"""13.0: the sounds of the theatre. Recordings only: wood, cloth, rope, boards, leather. Nothing made in the computer, no noise, no sines, no distortion. No music.
Before (10.0) nearly every sound had a hiss, a sine that falls and a hard distortion on it, and was made brighter by up to 8 dB: that is what sounded awful.
A sound here is one to four recordings laid on each other: the touch, what the thing is made of, the weight behind it. Then only: low rumble off, a little of the highest off, an end that fades.
Recordings: ../mayhem/assets_src/audio/src (licences: ../mayhem/docs/AUDIO_LICENSES.md). All CC0, but the audience: "Crowd Cheering Sounds" by Gregor Quendel, CC BY 4.0, named in audio/SOURCES.md and in the game.
Run: python3 -I tools/make_theatre.py [name ...]"""
import subprocess, os, sys, glob, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); SRC = R + '/../../mayhem/assets_src/audio/src/'; OUT = R + '/../audio/'; SR = 44100; ONLY = set(sys.argv[1:]); _c = {}
H = 'qubodup_hits/hit%02d.mp3.flac'; W = 'qubodup_wood/impactwood%02d.mp3.flac'; K = 'qubodup_wood/crack%02d.mp3.flac'; S = 'artisticdude_swishes/swish-%d.wav'; TW = 'qubodup_towel/wet_towel_on_floor-%02d.flac'; RP = 'kenney_rpg/%s.ogg'; WH = 'rubberduck_bfh/bfh1_wood_hit_%02d.ogg'; WB = 'rubberduck_bfh/bfh1_wood_breaking_%02d.ogg'; WO = 'rubberduck_100/wooden_%02d.ogg'; UI = 'kenney_ui/%s.wav'; IM = 'starninjas_impact/impact.%d.ogg'; DG = 'starninjas_ding/ding.%d.ogg'
CR = 'quendel_crowd/Gregor Quendel - Crowd Cheering Sounds - %s.mp3'
def read(f):
    if f not in _c: _c[f] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f if f[0] == '/' else SRC + f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    return _c[f]
def band(x, lo=0, hi=0, k=2):
    n = len(x); m = n + 8192; f = np.maximum(np.fft.rfftfreq(m, 1 / SR), 1.0); g = np.ones_like(f)
    if lo: g /= np.sqrt(1 + (lo / f) ** (2 * k))
    if hi: g /= np.sqrt(1 + (f / hi) ** (2 * k))
    return np.fft.irfft(np.fft.rfft(x, m) * g, m)[:n]
def ends(x, a, z):
    x = x.copy(); n = max(1, min(len(x), int(z * SR))); x[-n:] *= 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, n)); m = min(len(x), int(a * SR))
    if m: x[:m] *= np.linspace(0, 1, m)
    return x
def r(f, s=9.0, rate=1.0, db=0.0, at=0.0, pan=0.0, lo=0, hi=0, hit=True, frm=0.0, a=0.0008, z=None):
    """one recording: from its blow on (hit), s seconds of it, slower (rate < 1) = bigger, so many dB, beginning at `at`, from the left (-1) or the right (1)"""
    x = read(f)
    if frm: x = x[int(frm * SR):]
    e = np.convolve(np.abs(x), np.ones(90) / 90, 'same'); th = 0.42 if hit else 0.04; k = max(0, int(np.argmax(e > th * e.max())) - int(0.003 * SR)); x = x[k:]
    if rate != 1.0: x = np.interp(np.arange(0, len(x) - 1, rate), np.arange(len(x)), x)
    x = x[:int(s * SR)]; x = band(x, lo, hi) if lo or hi else x; x = ends(x, a, z if z else min(0.6 * len(x) / SR, 0.25)); return (x / (np.abs(x).max() + 1e-9) * 10 ** (db / 20), at, pan)
def mix(*L, room=0.0):
    n = max(int(at * SR) + len(x) for x, at, p in L) + (int(0.11 * SR) if room else 0); y = np.zeros((n, 2))
    for x, at, p in L: k = int(at * SR); th = (p + 1) * np.pi / 4; y[k:k + len(x), 0] += x * np.cos(th) * 1.414; y[k:k + len(x), 1] += x * np.sin(th) * 1.414
    if room:      # the walls of the house: the same sound once more, darker, from the sides
        d = np.stack([band(y[:, 1], 180, 2600), band(y[:, 0], 180, 2600)], 1)
        for t, g in ((0.031, 1.0), (0.053, 0.7), (0.089, 0.45)): k = int(t * SR); y[k:] += d[:-k] * g * room
    return y
def loud(y): m = (y ** 2).mean(1) if y.ndim > 1 else y ** 2; n = int(0.10 * SR); m = np.pad(m, (0, max(0, n - len(m)))); return 10 * np.log10(np.convolve(m, np.ones(n) / n, 'valid').max() + 1e-12)
def save(k, y, level):
    y = np.stack([band(y[:, i], 45, 9500, 1) for i in (0, 1)], 1); y *= 10 ** ((level - loud(y)) / 20); pk = np.abs(y).max()
    if pk > 0.92: y *= 0.92 / pk      # never squeezed: what is too high gets quieter as a whole
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', OUT + k + '.ogg'], input=y.astype(np.float32).tobytes(), check=True)
    f = np.abs(np.fft.rfft(y.mean(1))) ** 2; q = np.fft.rfftfreq(len(y), 1 / SR); print('%-12s %.2fs  %.1f dB  middle %4.0f Hz' % (k, len(y) / SR, loud(y), (f * q).sum() / (f.sum() + 1e-9)))
def air(L, gap, rate, lo=300, db=0.0): return [r(S % i, 0.3, rate * (1 - 0.06 * j), db - 1.5 * abs(j - 1), gap * j, 0.5 * (-1) ** j * (j > 0), lo, 6500, hit=False, a=0.006) for j, i in enumerate(L)]      # what cuts the air: two or three short ones that run into each other. Nothing under 230 Hz, a phone does not play it
A = {}      # name: (how loud its loudest tenth of a second is, [variants])
# ------------------------------------------------------------------ what he does
A['step'] = (-24, [lambda i=i: mix(r(RP % ('footstep%02d' % i), 0.16, 0.95, lo=90, hi=5000)) for i in (0, 1, 2, 7, 8)])
A['land'] = (-17, [lambda i=i, j=j: mix(r(RP % ('footstep%02d' % i), 0.24, 0.78), r(WH % j, 0.22, 0.85, -8), r(RP % 'cloth2', 0.25, 1.1, -14, 0.01)) for i, j in ((3, 1), (7, 2))])
A['jump'] = (-22, [lambda i=i, q=q: mix(r(RP % q, 0.28, 1.25, hit=False, a=0.01), r(S % i, 0.15, 0.9, -8, 0.03, hit=False)) for i, q in ((4, 'cloth1'), (6, 'cloth3'))])
A['dash'] = (-16, [lambda L=L: mix(*air(L, 0.05, 0.85), r(RP % 'cloth1', 0.3, 1.5, -5, 0.02, -0.3, 200, hit=False)) for L in ((10, 9, 12), (11, 4, 13))])
A['swing'] = (-17, [lambda i=i, p=p: mix(r(S % i, 0.2, p, hit=False, a=0.004, lo=320)) for i, p in ((10, 0.95), (11, 0.9), (12, 0.85), (13, 0.85), (11, 0.75))])
A['swing_big'] = (-13, [lambda L=L: mix(*air(L, 0.075, 0.62, 260), r(RP % 'cloth3', 0.4, 0.9, -5, 0.03, 0.3, 160, hit=False)) for L in ((9, 10, 11), (4, 12, 10))])
A['whirl'] = (-16, [lambda L=L: mix(*air(L, 0.09, 0.72, 280)) for L in ((9, 11, 10), (10, 4, 12), (11, 9, 13))])
A['kick'] = (-15, [lambda i=i: mix(r(S % i, 0.2, 0.6, 0, lo=230, hit=False), r(RP % 'cloth2', 0.2, 1.3, -4, 0.02, lo=150)) for i in (10, 12)])
A['roll'] = (-19, [lambda: mix(r(RP % 'cloth1', 0.4, 0.9, hit=False), r(RP % 'dropLeather', 0.3, 0.9, -6, 0.08))])
A['hurt'] = (-11, [lambda i=i, g=g: mix(r(H % i, 0.35, 0.9), r(TW % 3, 0.25, 0.8, -4), r('haeldb_yells/%s.flac' % g, 0.45, 1.0, -5, 0.03, lo=140)) for i, g in ((23, '3grunt1'), (30, '3grunt3'))])
# ------------------------------------------------------------------ the thread: leather that pulls tight, a hook that bites into wood
A['catch'] = (-15, [lambda i=i, c=c: mix(r(WO % i, 0.12, 1.5, -4), r(RP % 'clothBelt2', 0.16, 0.7, -3, 0.0, hi=5000), r(RP % c, 0.18, 1.6, -9, 0.03, hit=False)) for i, c in ((1, 'creak3'), (2, 'creak1'))])
A['let_go'] = (-17, [lambda i=i: mix(r(S % i, 0.22, 0.7, hit=False, a=0.006), r(RP % 'beltHandle1', 0.12, 0.55, -13, 0, hi=5000), r(RP % 'cloth4', 0.2, 1.2, -6, 0.02)) for i in (2, 6)])
A['sling'] = (-14, [lambda L=L: mix(*air(L, 0.055, 0.82), r(TW % 5, 0.12, 1.5, -5), r(RP % 'cloth1', 0.35, 1.3, -6, 0.03, hit=False)) for L in ((11, 9, 10), (12, 10, 4))])
A['gold'] = (-16, [lambda: mix(r(S % 6, 0.25, 0.6, hit=False), r(DG % 4, 0.5, 1.0, -9, 0.01, hi=5000), r(WO % 1, 0.14, 1.6, -6))])
A['zip'] = (-17, [lambda: mix(r(RP % 'clothBelt', 0.4, 0.7, -2, hit=False, hi=5000, a=0.02), r(S % 9, 0.35, 0.5, -3, 0.05, hit=False))])
def ratchet(n, gap, k, rate=0.8): return [r(UI % ('switch%d' % (1 + i % 3)), 0.06, rate * (1 + 0.04 * (i % 3)), -2.0 * abs(i - n / 2) / n, sum(gap * (1.0 - k * j / n) for j in range(i)), 0.25 * (-1) ** i, hi=4200) for i in range(n)]
A['reel'] = (-19, [lambda: mix(*ratchet(9, 0.045, 0.4), r(RP % 'creak1', 0.4, 1.1, -10, hit=False)), lambda: mix(*ratchet(8, 0.05, 0.5, 0.75), r(RP % 'creak2', 0.4, 1.2, -10, hit=False))])
A['wind'] = (-20, [lambda: mix(*ratchet(11, 0.055, 0.6, 0.7), r(RP % 'creak2', 0.6, 0.9, -8, hit=False))])
A['gear'] = (-18, [lambda: mix(*ratchet(5, 0.11, 0.0, 0.5), r(WH % 2, 0.2, 0.8, -6, 0.44))])
A['creak'] = (-21, [lambda c=c, p=p: mix(r(RP % c, 0.7, p, hit=False, a=0.02, hi=4500)) for c, p in (('creak1', 0.8), ('creak2', 0.75), ('creak3', 0.6))])
A['strain'] = (-19, [lambda: mix(r(RP % 'creak2', 0.8, 0.55, hit=False, a=0.03, hi=4000), r(RP % 'creak3', 0.6, 0.45, -4, 0.2, 0.4, hit=False, hi=4000))])
A['snap'] = (-12, [lambda i=i: mix(r(K % i, 0.10, 0.9, hi=7000), r(TW % 5, 0.16, 1.25, -2), r(RP % 'cloth1', 0.4, 1.2, -9, 0.04, hit=False)) for i in (1, 4)])
A['tie'] = (-18, [lambda: mix(r(RP % 'dropLeather', 0.2, 1.3), r(RP % 'creak3', 0.25, 1.5, -5, 0.05, hit=False))])
A['stitch'] = (-18, [lambda: mix(r(WH % 1, 0.06, 1.9, -2), r(RP % 'cloth2', 0.15, 1.6, 0, 0.01)), lambda: mix(r(WH % 3, 0.06, 1.8, -2), r(RP % 'cloth4', 0.15, 1.4, 0, 0.01))])
A['drawn'] = (-10, [lambda: mix(r(RP % 'creak3', 0.2, 1.3, -6, hit=False), r(TW % 7, 0.3, 0.9, 0, 0.09), r(WB % 3, 0.35, 0.8, -4, 0.09), r(H % 24, 0.4, 0.8, 0, 0.09), room=0.3)])
# ------------------------------------------------------------------ blows. Wood is hit: a knock, a thump, now and then a splinter
A['hit'] = (-13, [lambda i=i, w=w, p=p: mix(r(H % i, 0.2, p, lo=80), r(WO % w, 0.12, 0.9, -5), r(WH % (1 + i % 3), 0.18, 1.0, -4)) for i, w, p in ((10, 1, 1.0), (12, 2, 0.95), (17, 3, 1.0), (23, 1, 0.9), (31, 2, 0.92))])
A['heavy'] = (-10, [lambda i=i, w=w, k=k: mix(r(H % i, 0.45, 0.85), r(W % w, 0.5, 0.9, -5), r(WB % k, 0.25, 0.8, -9, 0.01), r(TW % 8, 0.2, 0.7, -6), room=0.22) for i, w, k in ((21, 8, 3), (24, 9, 4), (20, 7, 1))])
A['body'] = (-14, [lambda i=i, j=j: mix(r(TW % i, 0.3, 0.75), r(WH % j, 0.25, 0.7, -3), r(RP % 'dropLeather', 0.3, 0.9, -5, 0.03)) for i, j in ((8, 1), (1, 2), (3, 3))])
A['thud'] = (-13, [lambda i=i, j=j: mix(r(W % i, 0.5, 0.75, hi=2600), r(TW % j, 0.3, 0.6, -5), room=0.2) for i, j in ((4, 3), (7, 8), (2, 7))])
A['stomp'] = (-10, [lambda i=i: mix(r(W % i, 0.7, 0.62, hi=3200), r(H % 33, 0.5, 0.7, -2), r(WB % 1, 0.2, 0.7, -12, 0.02), room=0.25) for i in (4, 2)])
A['giant'] = (-7, [lambda i=i, j=j: mix(r(W % i, 1.1, 0.5, hi=3600, pan=-0.25), r(W % j, 1.0, 0.56, -3, 0.012, 0.3, hi=3600), r(H % 35, 0.6, 0.6, 0), r(K % 3, 0.6, 0.55, -10, 0.03, hi=5000), room=0.3) for i, j in ((3, 5), (2, 7))])
A['clash'] = (-8, [lambda: mix(r(WO % 1, 0.25, 0.8, 0), r(WO % 2, 0.25, 0.72, -1, 0.006, 0.4), r(W % 8, 0.7, 0.8, -2, pan=-0.3), r(H % 24, 0.45, 0.8, -1), r(K % 2, 0.4, 0.9, -10, 0.03), room=0.3)])
A['wood'] = (-16, [lambda i=i: mix(r(WO % i, 0.2, 0.85), r(WH % i, 0.2, 0.9, -5)) for i in (1, 2, 3)])
A['splinter'] = (-14, [lambda i=i, j=j: mix(r(K % i, 0.7, 0.95, hi=6500), r(WB % j, 0.35, 0.9, -4, 0.02, 0.4)) for i, j in ((1, 3), (2, 1), (6, 4))])
A['smash'] = (-10, [lambda i=i, j=j: mix(r(W % i, 0.9, 0.85), r(K % j, 0.9, 0.85, -4, 0.02, 0.4, hi=6500), r(WB % 3, 0.4, 0.7, -7, 0.06, -0.4), room=0.22) for i, j in ((1, 3), (6, 5))])
A['crash'] = (-9, [lambda: mix(r(W % 5, 1.1, 0.7, pan=-0.3), r(W % 1, 1.0, 0.8, -3, 0.05, 0.4), r(K % 4, 1.0, 0.7, -8, 0.06, hi=6000), r(H % 22, 0.5, 0.7, -3), room=0.3)])
A['break'] = (-9, [lambda: mix(r(H % 21, 0.5, 0.7), r(W % 6, 1.0, 0.75, -3), r(K % 5, 0.8, 0.8, -7, 0.03, 0.4, hi=6500), r(TW % 6, 0.3, 0.6, -5), room=0.3)])
A['crumble'] = (-14, [lambda i=i, j=j: mix(r(W % i, 1.4, 0.6, hit=False, hi=3500), r(K % j, 1.2, 0.6, -6, 0.15, 0.4, hi=5000), r(W % 7, 0.8, 0.8, -8, 0.4, -0.5)) for i, j in ((5, 3), (6, 1))])
A['crit'] = (-9, [lambda i=i: mix(r(H % i, 0.5, 0.75), r(W % 8, 0.6, 0.8, -4), r(TW % 6, 0.25, 0.7, -4), r(DG % 4, 0.4, 0.8, -15, 0.0, hi=5000), room=0.3) for i in (27, 22)])
A['boom'] = (-8, [lambda: mix(r('rubberduck_bang/bang_03.ogg', 1.0, 0.7), r(W % 2, 1.0, 0.5, -4, hi=3000), r(H % 34, 0.6, 0.55, -3), room=0.25)])
A['knot'] = (-15, [lambda: mix(r(WO % 1, 0.16, 1.1, -2), r(RP % 'clothBelt2', 0.2, 0.8, -4, hi=5000), r(DG % 4, 0.6, 0.8, -8, 0.06, hi=4500))])
A['unbound'] = (-8, [lambda: mix(r(RP % 'creak3', 0.25, 1.1, -8, hit=False), r(H % 20, 0.6, 0.6, 0, 0.12), r(W % 3, 1.1, 0.6, -2, 0.12, -0.3), r(RP % 'cloth1', 0.8, 0.6, -5, 0.14, 0.4, hit=False), r(DG % 2, 1.2, 0.7, -14, 0.12, hi=3000), room=0.3)])
A['over'] = (-12, [lambda: mix(r(W % 7, 0.6, 0.7), r(RP % 'cloth3', 0.6, 0.6, -4, 0.05, hit=False), r(DG % 4, 0.6, 0.7, -10, 0.02, hi=4000))])
A['slip'] = (-15, [lambda: mix(*air((12, 10, 11), 0.05, 1.0), r(RP % 'cloth4', 0.25, 1.0, -3, 0.02))])
A['steal'] = (-12, [lambda: mix(r(TW % 7, 0.25, 0.9), r(RP % 'clothBelt2', 0.3, 0.6, -4, 0.02, hi=4500), r(H % 24, 0.35, 0.85, -3))])
A['trap'] = (-15, [lambda: mix(r(WO % 2, 0.2, 0.8), r(RP % 'dropLeather', 0.3, 0.9, -4, 0.04))])
A['loose'] = (-14, [lambda: mix(r(K % 2, 0.5, 0.8, hi=5000), r(RP % 'dropLeather', 0.3, 0.8, -4, 0.05))])
A['part'] = (-11, [lambda: mix(r(W % 6, 0.9, 0.8), r(WB % 4, 0.35, 0.7, -5, 0.03), room=0.2)])
A['shake'] = (-14, [lambda: mix(r(W % 5, 0.8, 0.45, hi=1800), r(RP % 'creak2', 0.6, 0.6, -8, hit=False))])
A['stamp'] = (-11, [lambda: mix(r(W % 4, 0.6, 0.7, hi=3000), r(H % 26, 0.4, 0.8, -3), room=0.2)])
A['clank'] = (-15, [lambda: mix(r(IM % 9, 0.35, 0.95, hi=3800, lo=250), r(WO % 3, 0.15, 0.8, -5))])
A['horns'] = (-12, [lambda: mix(r(RP % 'creak1', 1.4, 0.42, hit=False, a=0.05, hi=2600), r(W % 2, 1.2, 0.4, -4, 0.2, hi=1500), room=0.3)])
A['die'] = (-12, [lambda: mix(r(H % 34, 0.5, 0.7), r(TW % 1, 0.4, 0.6, -2, 0.02), r(RP % 'cloth3', 0.8, 0.6, -4, 0.1, hit=False), r(WO % 1, 0.25, 0.6, -6, 0.35), room=0.3)])
A['go'] = (-13, [lambda: mix(r(RP % 'cloth1', 0.8, 0.6, -2, hit=False), r(WO % 1, 0.2, 0.8, 0, 0.35), r(WO % 1, 0.25, 0.65, 1, 0.52), room=0.25)])
A['spit'] = (-14, [lambda: mix(r('rubberduck_100/plop_02.ogg', 0.3, 0.7, hi=3000), r(S % 10, 0.2, 0.6, -4, 0.02, lo=300, hit=False))])
A['wound'] = (-16, [lambda: mix(*ratchet(4, 0.05, 0.3), r(RP % 'creak3', 0.25, 1.0, -4, 0.1, hit=False))])
# ------------------------------------------------------------------ iron and the gold star, soft: it was the sharpest of all
A['guard'] = (-13, [lambda i=i, p=p: mix(r(IM % i, 0.3, p, hi=4200, lo=250), r(WO % 2, 0.12, 0.8, -4), r(H % 17, 0.2, 0.9, -6)) for i, p in ((8, 1.0), (10, 0.9))])
A['parry'] = (-12, [lambda i=i, p=p: mix(r(IM % i, 0.5, p, hi=4600, lo=250), r(DG % 4, 0.5, 0.9, -8, hi=5000), r(H % 12, 0.2, 0.9, -5)) for i, p in ((6, 1.0), (8, 1.15))])
A['clang'] = (-15, [lambda i=i, p=p: mix(r(IM % i, 0.5, p, hi=3600, lo=200), r(W % 9, 0.4, 0.8, -5)) for i, p in ((4, 0.8), (5, 0.75), (9, 0.8))])
A['chain'] = (-19, [lambda: mix(*[r(IM % (6 + i % 3), 0.12, 1.1 + 0.07 * (i % 4), -3 * (i % 2), 0.06 * i + 0.015 * (i % 3), 0.3 * (-1) ** i, hi=4000, lo=300) for i in range(6)])])
A['glint'] = (-22, [lambda p=p: mix(r(DG % 4, 0.45, p, hi=5000)) for p in (1.0, 1.06)])
A['ui'] = (-22, [lambda: mix(r(UI % 'click3', 0.09, 0.8, hi=5000), r(WO % 1, 0.08, 1.4, -8))])
A['spring'] = (-15, [lambda i=i, p=p: mix(r('bart_springs/door spring - Region #5.wav', 0.3, p, hi=4000), r(RP % 'dropLeather', 0.25, 0.9, -3), r(S % 6, 0.25, 0.6, -6, 0.03, hit=False)) for i, p in ((0, 0.9), (1, 1.0))])
# ------------------------------------------------------------------ the house, the strong ones, the king
A['curtain'] = (-12, [lambda: mix(r(RP % 'cloth1', 1.2, 0.42, hit=False, a=0.03, pan=-0.4), r(RP % 'cloth3', 1.0, 0.4, -2, 0.12, 0.4, hit=False, a=0.03), r(TW % 11, 0.7, 0.55, -3, 0.30), r(W % 4, 0.7, 0.6, -4, 0.36, hi=2200), room=0.25)])
A['cloth'] = (-17, [lambda i=i: mix(r(RP % ('cloth%d' % i), 0.45, 0.8, hit=False, a=0.01)) for i in (1, 2, 3)])
A['clack'] = (-12, [lambda: mix(r(WO % 1, 0.2, 0.72), r(WH % 2, 0.2, 0.8, -4), r(WO % 1, 0.22, 0.64, -1, 0.13, 0.2), r(WH % 3, 0.2, 0.7, -4, 0.13), room=0.25), lambda: mix(r(WO % 3, 0.2, 0.6), r(WO % 1, 0.22, 0.68, 0, 0.11, -0.2), r(WO % 1, 0.22, 0.58, 0, 0.23, 0.2), r(WH % 1, 0.22, 0.7, -3, 0.23), room=0.25)])
A['heels'] = (-16, [lambda: mix(r(WH % 1, 0.10, 1.5, pan=-0.2), r(WH % 3, 0.10, 1.6, 0, 0.09, 0.2), r(WH % 1, 0.12, 1.35, 1, 0.20), room=0.25)])
A['dart'] = (-15, [lambda i=i: mix(r(S % i, 0.12, 1.2, hit=False), r(WH % 1, 0.12, 1.4, -3, 0.05), r(RP % 'creak3', 0.12, 2.0, -12, 0.06)) for i in (10, 12)])
A['kneel'] = (-10, [lambda: mix(r(RP % 'creak1', 0.5, 0.5, -5, hit=False, hi=3500), r(W % 7, 0.8, 0.7, 0, 0.20), r(WO % 3, 0.25, 0.6, -3, 0.27, 0.4), r(W % 4, 0.7, 0.7, -2, 0.40, -0.3, hi=2500), room=0.3)])
A['knot_off'] = (-7, [lambda: mix(r(K % 1, 0.12, 0.7, 0, hi=6000), r(TW % 5, 0.2, 0.9, -1), r(W % 1, 1.0, 0.65, -1, 0.03), r(H % 21, 0.5, 0.65, 0, 0.03), r(RP % 'cloth1', 0.6, 0.8, -6, 0.10, 0.4, hit=False), room=0.35)])
A['cheer'] = (-15, [lambda: mix(r(CR % '04 - Strong cheering - II - Short', 3.2, 1.0, hit=False, frm=0.4, a=0.25, z=1.6)), lambda: mix(r(CR % '05 - Soft cheering - I', 3.2, 1.0, hit=False, frm=2.0, a=0.25, z=1.6))])
A['growl'] = (-13, [lambda c=c, p=p: mix(r(RP % c, 1.3, p, hit=False, a=0.05, hi=2600), r(W % 6, 1.2, 0.35, -7, 0.1, 0.3, hit=False, hi=1500), room=0.3) for c, p in (('creak1', 0.36), ('creak2', 0.40))])
A['roar'] = (-9, [lambda: mix(r(RP % 'creak2', 1.8, 0.30, hit=False, a=0.06, hi=2800), r('rubberduck_creature/roar_04.ogg', 1.6, 0.55, -4, 0.05, hit=False, hi=2400), r(W % 5, 1.6, 0.40, -3, 0.0, 0.3, hi=2000), room=0.3)])
A['tail'] = (-16, [lambda: mix(r(W % 9, 0.5, 0.8), r(RP % 'creak3', 0.4, 0.9, -6, hit=False))])
A['steam'] = (-20, [lambda: mix(r('pyrano_whoosh/whoosh2_0.wav', 0.9, 1.3, hit=False, a=0.04, lo=900, hi=6000))])
A['whistle'] = (-20, [lambda: mix(r('pyrano_whoosh/whoosh2_0.wav', 1.0, 1.6, hit=False, a=0.1, lo=500, hi=5000))])
# ------------------------------------------------------------------ 14.0, the rope is the weapon: every one its own shape, a blow first, then the rope
A['limp'] = (-14, [lambda i=i, c=c: mix(r(K % i, 0.09, 1.0, -2, hi=7000), r(TW % 5, 0.14, 1.1, -4), r(WO % 2, 0.12, 0.9, -6, 0.10, -0.3), r(WO % 3, 0.12, 0.8, -8, 0.19, 0.3), r(RP % c, 0.4, 1.0, -9, 0.08, hit=False)) for i, c in ((1, 'creak2'), (4, 'creak3'))])
A['jerked'] = (-15, [lambda: mix(r(RP % 'creak1', 0.45, 0.55, 0, hit=False, a=0.02, hi=3600), r(TW % 5, 0.14, 0.9, -2, 0.22), r(WO % 3, 0.16, 0.7, -3, 0.24))])
A['ball'] = (-12, [lambda i=i: mix(r(TW % i, 0.22, 0.75, -2), r(RP % 'clothBelt2', 0.25, 0.6, 0, 0.03, hi=5000), r(RP % 'creak3', 0.35, 1.2, -7, 0.08, hit=False), *air((9, 11), 0.09, 0.55, 230, -5)) for i in (8, 1)])
A['ball_hit'] = (-9, [lambda i=i, w=w, k=k: mix(r(H % i, 0.45, 0.72), r(W % w, 0.55, 0.8, -3), r(WB % k, 0.3, 0.75, -6, 0.012, 0.3), r(TW % 8, 0.25, 0.6, -5, 0.0), room=0.25) for i, w, k in ((21, 7, 3), (24, 8, 1))])
A['bungee'] = (-8, [lambda: mix(r(W % 7, 0.9, 0.6, 0), r(H % 21, 0.5, 0.6, -1), r(WB % 4, 0.35, 0.7, -6, 0.015, -0.4), r(RP % 'clothBelt2', 0.3, 0.5, -3, 0.16, hi=5000), r(RP % 'creak1', 0.5, 1.4, -7, 0.18, hit=False), *[(x, at + 0.24, p) for x, at, p in air((11, 9, 12), 0.07, 0.7, 260, -3)], room=0.3)])
A['hooked'] = (-11, [lambda i=i, q=q: mix(r(S % q, 0.16, 0.9, -7, 0.0, hit=False), r(H % i, 0.3, 0.9, 0, 0.02), r(TW % 1, 0.22, 0.85, -3, 0.02), r(WO % 1, 0.1, 1.2, -6, 0.02), r(RP % 'clothBelt', 0.2, 1.4, -8, 0.0, hi=5000)) for i, q in ((20, 10), (24, 12), (30, 11))])
A['strung'] = (-14, [lambda: mix(*ratchet(6, 0.035, 0.3, 0.95), r(TW % 5, 0.16, 1.0, 0, 0.18), r(RP % 'creak2', 0.6, 0.8, -5, 0.20, hit=False), r(WO % 2, 0.14, 0.8, -6, 0.30, 0.3))])
A['torn'] = (-10, [lambda: mix(r(RP % 'creak3', 0.16, 1.4, -5, hit=False), r(WB % 2, 0.4, 0.85, 0, 0.09), r(K % 4, 0.12, 0.8, -2, 0.09, hi=7000), r(TW % 5, 0.2, 0.9, -3, 0.09), *[(x, at + 0.14, p) for x, at, p in air((9, 10), 0.08, 0.6, 250, -6)], room=0.2)])
A['strand'] = (-12, [lambda: mix(r(K % 1, 0.12, 0.75, -2, hi=6000), r(RP % 'creak2', 0.9, 0.5, 0, 0.05, hit=False, hi=4000), r(TW % 5, 0.16, 1.2, -5, 0.22), r(TW % 5, 0.16, 1.4, -8, 0.36, 0.4), room=0.25)])
A['club'] = (-16, [lambda L=L: mix(*air(L, 0.10, 0.55, 230)) for L in ((9, 11, 10), (12, 4, 9))])
# ------------------------------------------------------------------ 15.0: his plays (ball, pins, kegs, crates, wind, ship, guns)
BG = 'rubberduck_bang/%s.ogg'; RD_ = 'rubberduck_100/%s.ogg'
A['ball_kick'] = (-9, [lambda i=i: mix(r(H % i, 0.35, 0.62), r(TW % 8, 0.25, 0.5, -3), r(WB % 1, 0.3, 0.6, -8, 0.01), room=0.2) for i in (21, 24)])
A['ball_wall'] = (-16, [lambda: mix(r(W % 7, 0.5, 0.6), r(TW % 8, 0.25, 0.45, -3), room=0.25)])
A['keg_kick'] = (-10, [lambda i=i: mix(r(W % i, 0.4, 0.85), r(WH % 2, 0.2, 0.75, -3), r(IM % 4, 0.2, 0.9, -10, 0.01, hi=3500)) for i in (6, 9)])
A['bowl_over'] = (-9, [lambda i=i, w=w: mix(r(WB % w, 0.4, 0.8), r(H % i, 0.35, 0.8, -2), r(WO % 1, 0.15, 0.8, -5, 0.07, 0.4), r(WO % 3, 0.15, 0.7, -7, 0.14, -0.4)) for i, w in ((24, 3), (30, 1))])
A['pin'] = (-14, [lambda i=i, p=p: mix(r(WO % i, 0.2, p), r(WH % i, 0.16, p * 1.1, -5, 0.004)) for i, p in ((1, 1.15), (2, 1.05), (3, 1.2))])
A['crates'] = (-7, [lambda k=k: mix(r(K % k, 0.5, 0.7, 0, hi=7000), r(WB % 4, 0.5, 0.6, -1), r(W % 5, 0.9, 0.6, -2), r(WB % 2, 0.4, 0.8, -6, 0.12, 0.5), r(WO % 3, 0.2, 0.7, -8, 0.26, -0.5), r(WO % 1, 0.2, 0.6, -9, 0.38, 0.4), room=0.3) for k in (1, 4)])
A['gust'] = (-12, [lambda: mix(r('pyrano_whoosh/whoosh2_0.wav', 1.1, 0.75, hit=False, a=0.03, lo=160, hi=4200), r(RP % 'cloth1', 0.9, 0.5, -5, 0.05, 0.4, hit=False), room=0.2)])
A['load'] = (-14, [lambda: mix(r(RP % 'dropLeather', 0.3, 0.7), r(W % 9, 0.4, 0.5, -3, 0.10, hi=1800), r(RP % 'cloth2', 0.3, 0.8, -6, hit=False))])
A['gun'] = (-6, [lambda i=i: mix(r(BG % ('cannon_0%d' % i), 1.3, 0.72, 0, hi=6500), r(W % 5, 1.1, 0.45, -4, hi=2200), r(TW % 8, 0.3, 0.5, -6), room=0.35) for i in (1, 3)])
A['boom_keg'] = (-8, [lambda i=i, k=k: mix(r(BG % ('bang_0%d' % i), 0.9, 0.7, 0, hi=6000), r(RD_ % 'explosion', 1.0, 0.75, -5, hi=3600), r(K % k, 0.4, 0.75, -6, 0.02, hi=7000), r(WB % 2, 0.35, 0.8, -8, 0.16, 0.5), room=0.3) for i, k in ((1, 1), (3, 4))])
A['whistle_down'] = (-18, [lambda: mix(r('pyrano_whoosh/whoosh2_0.wav', 0.9, 1.15, hit=False, a=0.15, lo=400, hi=5000))])
A['fuse_short'] = (-15, [lambda: mix(r(W % 6, 0.4, 0.7, 0), r('pyrano_whoosh/whoosh2_0.wav', 1.1, 1.9, -9, 0.05, hit=False, a=0.05, lo=1800, hi=9000))])
A['bell_ship'] = (-15, [lambda: mix(r(RD_ % 'bell_01', 1.4, 0.9, hi=5000), r(RD_ % 'bell_01', 1.2, 0.9, -3, 0.30, hi=5000), room=0.25)])
A['tear_face'] = (-6, [lambda: mix(r(K % 4, 0.5, 0.6, 0, hi=7000), r(RP % 'cloth3', 1.0, 0.45, 0, 0.0, -0.4, hit=False), r(RP % 'cloth1', 1.0, 0.6, -2, 0.05, 0.4, hit=False), r(WB % 4, 0.5, 0.55, -1), r(W % 5, 1.0, 0.5, -3), r(CR % '04 - Strong cheering - II - Short', 2.2, 1.0, -9, 0.3, hit=False, frm=0.4, a=0.3, z=1.2), room=0.3)])
# ------------------------------------------------------------------ 16.0: the flying kick and the lane
A['foot_wood'] = (-7, [lambda i=i, k=k: mix(r(W % i, 0.22, 0.95, 0, hi=7500), r(WH % k, 0.16, 0.8, -2), r(IM % 4, 0.12, 0.9, -9, hi=4200), r(TW % 8, 0.18, 0.8, -9)) for i, k in ((6, 1), (9, 2), (5, 3))])
# ------------------------------------------------------------------ what goes on all the time
def loop(f, s, frm, rate, lo, hi, x=1.0):
    y = read(f)[int(frm * SR):]; y = np.interp(np.arange(0, len(y) - 1, rate), np.arange(len(y)), y); n = int(s * SR); m = int(x * SR); y = np.tile(y, 1 + (n + m) // len(y))[:n + m]; y = band(y, lo, hi); w = np.sqrt(np.linspace(0, 1, m)); out = y[:n].copy(); out[:m] = out[:m] * w + y[n:n + m] * np.sqrt(1 - np.linspace(0, 1, m)); return out
def wide(a, b): return np.stack([a + 0.5 * b, b + 0.5 * a], 1)
A['house'] = (-27, [lambda: wide(loop(CR % '10 - Ambience', 14, 3, 0.86, 120, 2200, 2.0), loop(CR % '10 - Ambience', 14, 16, 0.80, 120, 2200, 2.0))])
A['gale'] = (-20, [lambda: wide(loop('pyrano_whoosh/whoosh2_0.wav', 4, 0.5, 0.42, 110, 900, 1.0), loop('pyrano_whoosh/whoosh2_0.wav', 4, 1.1, 0.37, 110, 900, 1.0))])
if __name__ == '__main__':
    for k, (lv, V) in A.items():
        if ONLY and k not in ONLY: continue
        for f in [q for q in glob.glob(OUT + k + '*.ogg') if os.path.basename(q)[:-4].removeprefix(k).lstrip('_').isdigit() or os.path.basename(q)[:-4] == k]: os.remove(f)
        for i, v in enumerate(V): save(k if len(V) == 1 else '%s_%d' % (k, i + 1), v(), lv)
