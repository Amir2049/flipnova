# FLIPNOVA hd-2d ad: effects-only mix (no music). Game SFX + CC0 retro kit + synthesized ambience (wind, lava rumble, thunder).
# usage: python3 mix.py <game_sfx_dir> <retro_dir> <out.wav>
import sys, subprocess, numpy as np
SR, DUR = 48000, 26.0
G, Rt, OUT = sys.argv[1:4]
N = int(SR * DUR); L = np.zeros(N); Rr = np.zeros(N)
rng = np.random.default_rng(7)
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)
def put(x, t, db=0, pan=0, rate=1.0):
    if rate != 1.0: x = np.interp(np.arange(0, len(x), rate), np.arange(len(x)), x)
    g = 10 ** (db / 20); i = int(t * SR); x = x[:max(0, N - i)] * g
    L[i:i + len(x)] += x * np.sqrt((1 - pan) / 2) * 1.414; Rr[i:i + len(x)] += x * np.sqrt((1 + pan) / 2) * 1.414
def lp(x, k):  # smoothing via exponential kernel convolution
    n = int(k * 6) + 1; ker = np.exp(-np.arange(n) / k); ker /= ker.sum(); return np.convolve(x, ker, 'same')
def env(t0, t1, fi, fo):
    t = np.arange(N) / SR; return np.clip((t - t0) / fi, 0, 1) * np.clip((t1 - t) / fo, 0, 1)
import os
find = (lambda d, n: next(f'{d}/{n}.{e}' for e in ('wav', 'ogg') if os.path.exists(f'{d}/{n}.{e}')))
g = lambda n: load(find(G, f'sfx-{n}')); r = lambda n: load(find(Rt, n))
T = np.arange(N) / SR
# —— ambience ——
wind = lp(rng.standard_normal(N), 40) - lp(rng.standard_normal(N), 400) * .5
wind *= (0.6 + 0.4 * np.sin(T * 1.3) * np.sin(T * .37 + 1)) * 3.0
wind_env = env(0, 4.45, .3, .08) * (1 - .9 * env(3.0, 3.32, .05, .02)) + env(19.0, 26.0, 1.0, 1.5) * .6
put(wind * wind_env, 0, -24, -.2)
rumble = lp(rng.standard_normal(N), 900) * 18
put(rumble * env(9.95, 14.0, .05, .3), 0, -10)
crackle = (rng.random(N) > .9993) * rng.standard_normal(N) * .5
put(lp(crackle, 3) * env(10, 14, .3, .3), 0, -14, .2)
# thunder: noise burst, double strike, long tail
th = rng.standard_normal(N); thE = np.zeros(N)
for t0, a, d in [(10.0, 1, .9), (10.14, .7, 2.2)]:
    m = T >= t0; thE[m] += a * np.exp(-(T[m] - t0) / d)
put(lp(th * thE, 25) * 3.0, 0, -6)
put(r('retro_explosion_05'), 10.0, -12, rate=.7)
# —— the run ——
for k, t in enumerate(np.arange(.24, 3.25, .22)): put(r('count_tick'), t, -26 + (k % 2) * 2, -.1, rate=.8)
put(r('letter_thud'), 1.2, -10)
put(r('air_whoosh'), 3.18, -11, .3, rate=1.2)
put(g('flip'), 3.3, -3)
put(r('synth_misc_12'), 3.32, -16, -.3)
put(r('letter_thud'), 3.6, -8)
for k, t in enumerate(np.arange(4.62, 6.0, .25)): put(r('count_tick'), t, -30, rate=.8)
# —— the map lights up ——
put(r('air_whoosh'), 4.5, -12, -.2, rate=.6)
for i in range(1, 12):
    t = 5.6 + (i - 1) * .27; put(g('lock'), t, -12 + i * .3, (i % 3 - 1) * .4, rate=1 / (1 + i * .03))
put(g('perfect'), 8.57, -6); put(r('letter_thud'), 8.57, -8)
put(r('swish_7'), 9.0, -10, rate=.7)
# —— the boss ——
put(g('crash'), 10.02, -14, rate=.8)
for k in range(0, 31, 2): put(r('synth_beep_01'), 10.8 + k / 22, -27 + (k % 4), rate=1.4)
put(r('letter_thud'), 11.6, -7); put(r('retro_explosion_03'), 11.6, -16, rate=.8)
# —— skins: a lamp click per skin ——
for i in range(8): put(g('ui'), 14.3 + i * .55, -14, -.6 + i * .17); put(r('retro_misc_02'), 14.3 + i * .55, -20, -.6 + i * .17)
put(r('letter_thud'), 15.6, -8); put(g('gem'), 15.62, -12)
# —— save point + end card ——
put(r('swish_7'), 19.0, -12, rate=.6)
put(g('world'), 20.0, -9); put(r('synth_misc_04'), 20.02, -18)
put(r('retro_explosion_01'), 21.0, -9, rate=.75); put(r('letter_thud'), 21.0, -5)
put(r('retro_coin_01'), 22.2, -8); put(g('coin'), 22.22, -12)
put(r('count_tick'), 22.8, -14)
st = np.stack([L, Rr], 1); st[-int(SR * .5):] *= np.linspace(1, 0, int(SR * .5))[:, None]
raw = (np.clip(st, -4, 4)).astype(np.float32).tobytes()
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', OUT], input=raw, check=True)
