# FLIPNOVA "FLIP FRENZY" — effects-only mix (no music) driven by events.json (exported from the page's timeline).
# usage: python3 mix.py <events.json> <game_sfx_dir> <retro_dir> <out.wav>
import sys, os, json, subprocess, numpy as np
SR = 48000
EVF, G, Rt, OUT = sys.argv[1:5]
J = json.load(open(EVF)); DUR = J['dur']; N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(11)
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)
find = lambda d, n: next(f'{d}/{n}.{e}' for e in ('wav', 'ogg') if os.path.exists(f'{d}/{n}.{e}'))
C = {}
def snd(kind, n): k = kind + n; C[k] = C.get(k) if k in C else load(find(G if kind == 'g' else Rt, ('sfx-' + n) if kind == 'g' else n)); return C[k]
def put(x, t, db=0, pan=0, rate=1.0):
    if rate != 1.0: x = np.interp(np.arange(0, len(x), rate), np.arange(len(x)), x)
    i = int(t * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, N - i)] * 10 ** (db / 20)
    L[i:i + len(x)] += x * np.sqrt((1 - pan) / 2) * 1.414; R[i:i + len(x)] += x * np.sqrt((1 + pan) / 2) * 1.414
def lp(x, k): n = int(k * 6) + 1; ker = np.exp(-np.arange(n) / k); ker /= ker.sum(); return np.convolve(x, ker, 'same')
def noise(d, k=1, hp=False): x = rng.standard_normal(int(SR * d)); y = lp(x, k) if k > 1 else x; return y - lp(y, 60) if hp else y
def env(d, a=.005, r=None): n = int(SR * d); e = np.ones(n); na = max(1, int(SR * a)); e[:na] = np.linspace(0, 1, na); e *= np.exp(-np.arange(n) / (SR * (r or d / 4))); return e
# synthesized foley per medium (no tones, no instruments)
def scratch(d=.35): x = noise(d, 1, True); return x * env(d, .01, .12) * (0.6 + 0.4 * np.sign(np.sin(np.arange(len(x)) / SR * 2 * np.pi * 9)))   # wax squeak/scratch
def splat(): x = noise(.45, 6); return x * env(.45, .002, .08) * 1.6
def thunk(): x = noise(.18, 30); return x * env(.18, .001, .03) * 3
def relay(): x = np.zeros(int(SR * .06)); x[0:60] = 1; x[900:960] = -.8; return lp(x, 2) * 4
def ratchet(): x = np.zeros(int(SR * .3)); [x.__setitem__(slice(i, i + 40), 1) for i in range(0, len(x) - 40, 1800)]; return lp(x, 3) * 3
def sizzle(d): return noise(d, 1, True) * .12 * (0.7 + 0.3 * rng.random(int(SR * d)))
def thump(): t = np.arange(int(SR * .25)) / SR; return lp(rng.standard_normal(len(t)), 300) * 40 * np.exp(-t * 18)
MED = {'pixel': None, 'crayon': scratch, 'ink': splat, 'riso': thunk, 'ascii': relay, 'blue': ratchet, 'boss': None}
for e in J['ev']:
    t, n, v = e['t'], e['n'], e['v']
    if n == 'tick': put(snd('r', 'count_tick'), t, -14 if v else -9, .15 * (1 if v % 2 else -1), rate=.9)
    elif n == 'tickb': put(snd('r', 'count_tick'), t, -11, 0, rate=1.15); put(thump(), t, -14)
    elif n == 'tick_home': put(snd('r', 'retro_misc_02'), t, -20, rate=.8)
    elif n == 'slam': put(snd('r', 'letter_thud'), t, -4); put(snd('r', 'air_whoosh'), t - .05, -14, rate=1.4)
    elif n == 'fuse': put(sizzle(v), t, -16)
    elif n.startswith('med_'):
        f = MED[n[4:]]
        if f: [put(f(), t + .5 + k * .5, -12, (k % 2) * .4 - .2) for k in range(3)]
    elif n == 'flip': put(snd('g', 'flip'), t, -3)
    elif n == 'whoosh_out': put(snd('r', 'swish_7'), t, -10, rate=.8)
    elif n == 'ok': put(snd('g', 'perfect'), t, -6); put(snd('r', 'retro_coin_02'), t + .05, -12)
    elif n == 'bad': put(snd('r', 'retro_explosion_03'), t, -12, rate=1.3)
    elif n == 'crack': put(noise(.25, 1, True) * env(.25, .001, .03) * 2, t, -8); put(snd('g', 'crash'), t + .05, -14, rate=1.5)
    elif n == 'lights_off': put(thunk(), t, -4); put(thump(), t + .45, -6); put(thump(), t + .9, -6); put(thump(), t + 1.35, -6)
    elif n == 'cheer': put(snd('g', 'record'), t, -8)
    elif n == 'speedup': put(snd('r', 'air_whoosh'), t, -6, rate=.6); put(snd('r', 'synth_misc_12'), t + .1, -14)
    elif n == 'boss': put(snd('r', 'retro_explosion_05'), t, -8, rate=.7); put(thump(), t, -4)
    elif n == 'fire': put(snd('r', 'retro_explosion_01'), t, -18, rate=1.8)
    elif n == 'yay': put(snd('g', 'gem'), t, -12)
    elif n == 'bonk': put(splat(), t, -4); put(snd('r', 'letter_thud'), t, -6, rate=.8)
    elif n == 'gem': put(snd('g', 'gem'), t, -6); put(snd('g', 'coin'), t, -10)
    elif n == 'crush': put(ratchet(), t, -6); put(snd('g', 'crash'), t, -9)
    elif n == 'dash': put(snd('r', 'air_whoosh'), t, -6, rate=1.3)
    elif n == 'hit': put(snd('r', 'retro_explosion_01'), t, 0, rate=.8); put(snd('g', 'crash'), t, -4); put(thump(), t, 0)
    elif n == 'type': [put(snd('r', 'synth_beep_01'), t + k * .03, -18, rate=1.5) for k in range(0, 8, 2)]
    elif n == 'logo': put(snd('r', 'letter_thud'), t, -2); put(snd('r', 'retro_explosion_03'), t, -10, rate=.7)
    elif n == 'coin': put(snd('r', 'retro_coin_01'), t, -6)
    elif n == 'ui': put(snd('g', 'ui'), t, -10)
# the real silence before the boss's final hit: duck everything in the 0.7 s before it
hit = [e['t'] for e in J['ev'] if e['n'] == 'hit'][0]; i0, i1 = int((hit - .72) * SR), int((hit - .02) * SR)
g = np.ones(N); g[i0:i1] = .04; g = lp(g, 200); L *= g; R *= g
put(thump(), hit - .4, -10)   # one heartbeat in the silence
st = np.stack([L, R], 1); st[-int(SR * .4):] *= np.linspace(1, 0, int(SR * .4))[:, None]
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', OUT], input=np.clip(st, -4, 4).astype(np.float32).tobytes(), check=True)
