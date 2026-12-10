# FLIPNOVA "Inside One Flip" — effects-only mix (no music, no voice) driven by events.json.
# usage: python3 mix.py <events.json> <game_sfx_dir> <retro_dir> <out.wav>
import sys, os, json, subprocess, numpy as np
SR = 48000
EVF, G, Rt, OUT = sys.argv[1:5]
J = json.load(open(EVF)); DUR = J['dur']; N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(48)
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)
find = lambda d, n: next(f'{d}/{n}.{e}' for e in ('wav', 'ogg') if os.path.exists(f'{d}/{n}.{e}'))
C = {}
def snd(kind, n):
    k = kind + n
    if k not in C: C[k] = load(find(G if kind == 'g' else Rt, ('sfx-' + n) if kind == 'g' else n))
    return C[k]
def put(x, t, db=0, pan=0, rate=1.0):
    if rate != 1.0: x = np.interp(np.arange(0, len(x), rate), np.arange(len(x)), x)
    i = int(t * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, N - i)] * 10 ** (db / 20)
    L[i:i + len(x)] += x * np.sqrt((1 - pan) / 2) * 1.414; R[i:i + len(x)] += x * np.sqrt((1 + pan) / 2) * 1.414
def lp(x, k): n = int(k * 6) + 1; ker = np.exp(-np.arange(n) / k); ker /= ker.sum(); return np.convolve(x, ker, 'same')
def noise(d, k=1, hp=False): x = rng.standard_normal(int(SR * d)); y = lp(x, k) if k > 1 else x; return y - lp(y, 60) if hp else y
def env(d, a=.005, r=None): n = int(SR * d); e = np.ones(n); na = max(1, int(SR * a)); e[:na] = np.linspace(0, 1, na); e *= np.exp(-np.arange(n) / (SR * (r or d / 4))); return e
def click(): x = np.zeros(int(SR * .02)); x[0:24] = 1; return lp(x, 1.5) * 3
def micro3():  # unlock, impulse, drop
    x = np.zeros(int(SR * .05)); [x.__setitem__(slice(i, i + 18), a) for i, a in ((0, .5), (700, 1), (1900, .7))]; return (x - lp(x, 20)) * 3
def thump(d=.25, f=18): t = np.arange(int(SR * d)) / SR; return lp(rng.standard_normal(len(t)), 300) * 40 * np.exp(-t * f)
def clack(): return noise(.12, 2, True) * env(.12, .0005, .02) * 2.5 + thump(.12, 30) * .6
def swish(d=.6):
    x = noise(d, 1, True); e = np.sin(np.linspace(0, np.pi, len(x))) ** 2
    return lp(x, 3) * e * 1.4
def air(d=2.0): x = noise(d, 8); e = np.sin(np.linspace(0, np.pi, len(x))) ** 1.5; return x * e * 2.0
# quiet room tone, ducked to silence before the key event
room = lp(rng.standard_normal(N), 40) * .05
tt = np.arange(N) / SR
duck = 1 - np.clip((tt - 42.3) / .3, 0, 1) * (1 - np.clip((tt - 43.0) / .05, 0, 1))
L += room * duck; R += room * duck
last_tick = -1
for e in J['ev']:
    t, n = e['t'], e['type']
    if n == 'clack': put(clack(), t, -6 - (1 - e.get('k', 1)) * 10, (rng.random() - .5) * .6)
    elif n == 'swish': put(swish(.7), t, -6, .3)
    elif n == 'press': put(click(), t, -4, -.2); put(thump(.12, 40), t + .01, -8, -.2)
    elif n == 'tick':
        if t - last_tick < .07: continue
        last_tick = t; put(micro3(), t, -9, .35)
    elif n == 'flip': put(snd('g', 'flip'), t, -4, 0, rate=1 / max(1, e.get('slow', 1)) ** .35); put(air(1.2 if e.get('slow', 1) > 5 else .8), t, -12)
    elif n == 'land': put(thump(.3, 14), t, -6); put(clack(), t, -14)
    elif n == 'sim': put(air(1.4), t, -16, .4)
    elif n == 'crack': put(noise(.3, 1, True) * env(.3, .001, .04) * 2, t, -6, .3); put(snd('g', 'crash'), t + .02, -10, .3)
    elif n == 'perfect': put(snd('g', 'perfect'), t, -3); put(thump(.4, 10), t, -6)
    elif n == 'rise': put(air(3.0), t, -8)
    elif n == 'stamp': put(snd('r', 'letter_thud'), t, -4); put(thump(), t, -8)
x = np.stack([L, R], 1)
peak = np.abs(x).max(); x = x / peak * .7
import wave
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
print('wrote', OUT, DUR)
