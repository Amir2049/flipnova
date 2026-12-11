# AMIR NEWS issue 02 (anime-cel) sound: no music, no tones. Every effect is shaped noise. Leaves room for AMIR's voice.
import sys, wave, numpy as np
SR, DUR = 48000, 32.0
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

# beds: night wind + far city rumble (ducked to silence for the empty page)
t = np.arange(N) / SR
wind = band(noise(DUR), 150, 900) * (.55 + .45 * np.sin(t * .7) * np.sin(t * .23 + 1))
city = band(noise(DUR), 30, 120)
bed = norm(wind, .05) + norm(city, .025)
duck = np.ones(N); a, b = int(19.4 * SR), int(20.4 * SR); duck[a:b] = .08
duck = np.convolve(duck, np.ones(2400) / 2400, 'same')
gust = np.zeros(N); a, b = int(5.8 * SR), int(7.0 * SR); gust[a:b] = np.sin(np.pi * np.linspace(0, 1, b - a))
mix += bed * duck + norm(band(noise(DUR), 200, 1600), .09) * gust

# s01 AMIR intro
put(whoosh(.3, .3), .5); put(impact(.75), .75); put(swish(.3), .78)
# s02 title
put(whoosh(.25, .3), 1.7); put(impact(.85), 1.92); put(shimmer(.8), 2.1); put(swish(), 2.7); put(swish(), 3.0)
# s03 the Shadow drops in
put(whoosh(.6, .3, 200, 2500), 3.35); put(thump(.6), 3.95); put(scrape(.2, .1), 3.97)
# s04 folder insert
put(whoosh(.7, .28, 400, 5000), 4.6); put(swish(.12), 5.1)
# s06 eyes
put(impact(.7), 7.12)
# s07 chase: footsteps + first gap
for k in range(9): put(step(), 7.85 + k * .17); put(step(.12), 7.93 + k * .17)
put(swish(), 7.8); put(whoosh(.5, .32), 8.6)
# s08 / s09 leaps
put(whoosh(.8, .35, 250, 3000), 9.45); put(thump(.35), 10.45)
put(whoosh(.9, .38, 200, 3000), 10.62); put(impact(.8), 11.2); put(thump(.4), 11.65)
# s10 panels slide in
for k in range(3): put(swish(.22), 11.8 + k * .1)
# s11 the long run
for k in range(9): put(step(), 12.85 + k * .17); put(step(.12), 12.93 + k * .17)
put(whoosh(.5, .3), 13.0); put(whoosh(.5, .32), 13.8)
# s12 skid + take
put(scrape(.4, .26), 14.4); put(thump(.35), 14.85)
# s13 the snatch
put(whoosh(.55, .4, 200, 3500), 15.42); put(impact(.95), 15.95); put(thump(.4), 16.0)
# s14 the Shadow flips away
put(whoosh(.7, .3, 300, 4000), 17.05)
# s15 opening the folder
put(rustle(.7, .14), 18.5)
# s16 silence (bed ducked)
# s17 shock
put(impact(.8), 20.5)
# s18 stamp
put(whoosh(.18, .3, 600, 6000), 22.2); put(stamp(.9), 22.35)
# s20 to camera + end card
put(shimmer(2.6, .05), 27.4); put(swish(.25), 30.4); put(swish(.2), 30.9); put(thump(.45), 31.0); put(shimmer(1.0, .05), 31.0)

mix = np.tanh(mix * 1.1) * .92
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[1])
