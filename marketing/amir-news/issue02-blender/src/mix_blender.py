# AMIR NEWS issue 02 (Blender 3D) sound: no music, no tones. Every effect is shaped noise. Leaves room for AMIR's voice.
import sys, wave, numpy as np
SR, FPS = 48000, 24
DUR = 678 / FPS          # 630 film frames + 48-frame end-card hold
N = int(SR * DUR)
rng = np.random.default_rng(7)
def noise(sec): return rng.standard_normal(max(1, int(sec * SR)))
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def env(n, a, d):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(d, 1e-4))
def norm(x, pk): m = np.abs(x).max(); return x / m * pk if m > 0 else x
mix = np.zeros(N)
def put(x, t):
    i = int(t * SR); j = min(N, i + len(x))
    if i < N: mix[i:j] += x[:j - i]

def whoosh(d=.45, pk=.35, lo=300, hi=3500):
    n = noise(d); k = np.linspace(0, 1, len(n)); s = np.sin(np.pi * k) ** 2
    return norm(band(n, lo, hi) * s, pk)
def impact(pk=.8):
    a = band(noise(.9), 25, 140) * env(int(.9 * SR), .002, .22)
    b = band(noise(.25), 800, 6000) * env(int(.25 * SR), .001, .04)
    x = norm(a, pk) ; x[:len(b)] += norm(b, pk * .45); return x
def thump(pk=.5): return norm(band(noise(.35), 30, 220) * env(int(.35 * SR), .002, .07), pk)
def step(pk=.16): return norm(band(noise(.08), 400, 3000) * env(int(.08 * SR), .001, .012), pk)
def swish(pk=.25): return whoosh(.22, pk, 1500, 9000)
def scrape(d=.35, pk=.22): n = noise(d); return norm(band(n, 1200, 7000) * (np.sin(np.pi * np.linspace(0, 1, len(n))) * (.6 + .4 * np.abs(np.sin(np.arange(len(n)) / SR * 90)))), pk)
def rustle(d=.6, pk=.12):
    n = noise(d); g = (rng.random(len(n)) < .004).astype(float); g = np.convolve(g, np.exp(-np.arange(400) / 60), 'same')
    return norm(band(n, 2000, 9000) * g, pk)
def stamp(pk=.85):
    x = impact(pk); s = band(noise(.12), 300, 2500) * env(int(.12 * SR), .001, .025); x[:len(s)] += norm(s, pk * .6); return x
def shimmer(d=1.2, pk=.06):
    n = noise(d); g = (rng.random(len(n)) < .0015).astype(float); g = np.convolve(g, np.exp(-np.arange(900) / 150), 'same')
    return norm(band(n, 6000, 14000) * g * np.sin(np.pi * np.linspace(0, 1, len(n))), pk)


def F(f): return (f - 1) / FPS            # film frame -> seconds

# beds: night wind + far city rumble, ducked to near-silence on the empty page
t = np.arange(N) / SR
wind = band(noise(DUR), 150, 900) * (.55 + .45 * np.sin(t * .7) * np.sin(t * .23 + 1))
city = band(noise(DUR), 30, 120)
bed = norm(wind, .05) + norm(city, .028)
duck = np.ones(N); a, b = int(F(396) * SR), int(F(419) * SR); duck[a:b] = .06
duck = np.convolve(duck, np.ones(2400) / 2400, 'same')
gust = np.zeros(N)
for g0, g1 in ((41, 88), (479, 550)):
    a, b = int(F(g0) * SR), int(F(g1) * SR); gust[a:b] += np.sin(np.pi * np.linspace(0, 1, b - a))
mix += bed * duck + norm(band(noise(DUR), 200, 1600), .08) * gust

def steps(f0, f1, per=4.2, pk=.15):
    f = f0
    while f < f1:
        put(step(pk), F(f)); f += per

# 1 intro: the eyes switch on, crown glint
put(thump(.35), F(12)); put(swish(.12), F(12)); put(shimmer(.9, .05), F(22))
# 2 city crane, the Shadow running with the file
put(whoosh(1.2, .25, 200, 2500), F(41)); steps(44, 88, 4.0, .08)
# 3 file tossed and caught
put(whoosh(.5, .26, 500, 6000), F(90)); put(rustle(.4, .1), F(92)); put(thump(.25), F(116))
# 4 eyes narrow
put(impact(.7), F(130)); put(swish(.2), F(131))
# 5 side run, first gap
steps(143, 164, 4.2); put(whoosh(.5, .32), F(164)); put(thump(.4), F(175)); steps(176, 190, 4.2)
# 6 leap against the moon
put(whoosh(1.3, .38, 200, 3000), F(193))
# 7 feet / cape / look back
put(thump(.5), F(228)); put(scrape(.25, .14), F(228)); steps(232, 238, 4.0)
put(whoosh(.35, .22, 600, 5000), F(240)); put(swish(.22), F(252)); put(thump(.3), F(255))
# 8 past the billboard
steps(263, 310, 4.2); put(whoosh(.6, .26), F(282))
# 9 big jump, the snatch
steps(311, 318, 3.5); put(whoosh(.7, .4, 200, 3500), F(318)); put(impact(.95), F(332)); put(swish(.3), F(333))
put(whoosh(.8, .3, 300, 4000), F(335))
# 10 landing
put(impact(.95), F(347)); put(thump(.5), F(348))
# 11 opening the file
put(rustle(.8, .15), F(366)); put(swish(.12), F(370))
# 12 empty page: silence
# 13 shock, crown pops off and lands
put(impact(.85), F(419)); put(swish(.25), F(420)); put(thump(.25), F(432))
# 14 stamp
put(whoosh(.25, .3, 600, 6000), F(452)); put(stamp(.95), F(458))
# 15 alone (wind gust in the bed)
# 16 turns to camera, happy eyes, end card
put(swish(.22), F(556)); put(shimmer(1.6, .05), F(590)); put(whoosh(.4, .25), F(629)); put(thump(.45), F(631)); put(shimmer(1.2, .05), F(632))

mix = np.tanh(mix * 1.1) * .92
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[1])
