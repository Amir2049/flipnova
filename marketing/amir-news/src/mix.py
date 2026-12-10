# AMIR NEWS sound: no music, no tones. Projector bed + foley, all synthesized from noise. Leaves room for AMIR's voice.
import json, sys, wave, numpy as np
ev = json.load(open(sys.argv[1])); out = sys.argv[2]
SR = 48000; N = int(ev['dur'] * SR); rng = np.random.default_rng(1926)
def band(x, lo, hi):  # FFT band-pass
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def env(n, a, d):  # attack/decay in seconds
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def noise(sec): return rng.standard_normal(int(sec * SR))
def norm(x, peak): m = np.abs(x).max(); return x / m * peak if m > 0 else x
S = {}
S['arc'] = lambda: norm(band(noise(.5), 800, 9000) * env(int(.5 * SR), .001, .08) * (rng.random(int(.5 * SR)) > .7), .5)
S['thump'] = lambda: norm(band(noise(.35), 30, 220) * env(int(.35 * SR), .003, .07), .9)
S['slap'] = lambda: norm(band(noise(.2), 600, 6000) * env(int(.2 * SR), .001, .03), .55)
S['slam'] = lambda: S['thump']() + np.pad(S['slap'](), (0, int(.15 * SR)))
def whoosh(d):
    n = int(d * SR); x = noise(d); k = np.linspace(0, 1, n); y = band(x, 300, 3500) * np.sin(np.pi * k) ** 2 * (1 + .5 * np.sin(2 * np.pi * 9 * k * d))
    return norm(y, .35)
S['whoosh'] = lambda d=.9: whoosh(d)
S['iris'] = lambda: whoosh(.35) * .7
S['wipe'] = lambda: whoosh(.3) * .8
def scratch(d, lo, hi, pk):
    n = int(d * SR); grit = band(noise(d), lo, hi) * (.6 + .4 * (rng.random(n) > .5)); return norm(grit * np.sin(np.linspace(0, np.pi, n)) ** .5, pk)
S['squeak'] = lambda d=.3: scratch(d, 1800, 7000, .22)
S['lead'] = lambda d=.3: scratch(d, 900, 5000, .18)
S['key'] = lambda: norm(band(noise(.05), 1500, 8000) * env(int(.05 * SR), .0005, .008) + band(noise(.05), 120, 600) * env(int(.05 * SR), .001, .012) * .6, .4)
S['stamp'] = lambda: S['thump']() * .9 + np.pad(S['slap'](), (0, int(.15 * SR))) * .6
S['cut'] = lambda: np.zeros(10)
mix = np.zeros(N + SR)
for e in ev['ev']:
    fn = S[e['s']]; x = fn(e['d']) if 'd' in e else fn(); x = x * e.get('v', 1)
    i = int(e['t'] * SR); mix[i:i + len(x)] += x[:len(mix) - i]
# projector bed: claw clatter at 24/s, motor rumble, optical hiss; never stops
t = np.arange(N + SR) / SR; claw = np.zeros_like(t); per = SR // 24
for i in range(0, len(t), per): k = band(noise(.012), 1500, 6000) * env(int(.012 * SR), .0003, .003); claw[i:i + len(k)] += k[:len(claw) - i]
bed = norm(claw, .05) + norm(band(noise(len(t) / SR), 40, 180), .03) + norm(band(noise(len(t) / SR), 4000, 12000), .012)
mix = (mix + bed)[:N]
fade = np.ones(N); fl = int(.6 * SR); fade[-fl:] = np.linspace(1, 0, fl); mix *= fade
mix = np.tanh(mix * 1.1) * .9
with wave.open(out, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
