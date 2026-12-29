#!/usr/bin/env python3
"""Builds audio/*.ogg. Two kinds of sound, no music:
 - impacts, whooshes, voices of the beast: CC0 recordings that Project Mayhem already holds (../mayhem/assets_src/audio/src, licences in ../mayhem/docs/AUDIO_LICENSES.md)
 - the thread, the wind, the engine: made here from noise and strings (numpy)
Run: python3 tools/make_audio.py"""
import subprocess, os, numpy as np
R = os.path.dirname(os.path.abspath(__file__)); SRC = R + '/../../mayhem/assets_src/audio/src/'; OUT = R + '/../audio/'; SR = 44100
os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(5)
def load(f, rate=1.0):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC + f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float); i = np.arange(0, len(x) - 1, rate); return np.interp(i, np.arange(len(x)), x)
def trim(x, th=0.02):
    k = np.nonzero(np.abs(x) > th * np.abs(x).max())[0]; return x[max(0, k[0] - 60):k[-1] + 400]
def lp(x, hz):   # one-pole, twice
    a = 1 - np.exp(-2 * np.pi * hz / SR)
    from itertools import accumulate
    for _ in range(2): x = np.fromiter(accumulate(x, lambda y, v: y + a * (v - y)), float, len(x))
    return x
def hp(x, hz): return x - lp(x, hz)
def noise(s): return rng.normal(0, 1, int(s * SR))
def t(s): return np.arange(int(s * SR)) / SR
def env(n, a, d): x = np.arange(n) / SR; return np.minimum(1, x / a) * np.exp(-np.maximum(0, x - a) / d)
def pluck(f, s, damp=0.994, bright=0.5):      # Karplus-Strong: a string that is plucked
    n = int(SR / f); b = lp(noise(n / SR + 0.001)[:n], 6000 * bright + 800); out = np.zeros(int(s * SR)); b = list(b)
    for i in range(len(out)): v = b[i % n]; out[i] = v; b[i % n] = damp * 0.5 * (v + b[(i + 1) % n])
    return out
def mix(*xs):
    n = max(len(x) for x, _, _ in xs) + int(max(o for _, _, o in xs) * SR); y = np.zeros(n)
    for x, g, o in xs: k = int(o * SR); y[k:k + len(x)] += x / (np.abs(x).max() + 1e-9) * g
    return y
def save(name, x, peak=0.8, s=None, loop=False):
    if s: x = x[:int(s * SR)]
    if not loop: f = min(len(x), int(0.03 * SR)); x = x.copy(); x[-f:] *= np.linspace(1, 0, f); x[:30] *= np.linspace(0, 1, 30)
    x = x / (np.abs(x).max() + 1e-9) * peak
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', OUT + name + '.ogg'], input=x.astype(np.float32).tobytes(), check=True)
def seam(x, s): k = int(s * SR); w = np.linspace(0, 1, k); y = x[:-k].copy(); y[:k] = y[:k] * np.sqrt(w) + x[-k:] * np.sqrt(1 - w); return y
def L(f, r=1.0): return trim(load(f, r))
# --- him
for i, n in enumerate(['footstep02', 'footstep04', 'footstep06', 'footstep08']): save(f'step_{i+1}', L(f'kenney_rpg/{n}.ogg', 1.15), 0.5)
save('jump_1', mix((L('kenney_rpg/cloth1.ogg', 1.3), 0.7, 0), (L('artisticdude_swishes/swish-3.wav', 1.2), 0.5, 0))); save('jump_2', mix((L('kenney_rpg/cloth3.ogg', 1.25), 0.7, 0), (L('artisticdude_swishes/swish-4.wav', 1.3), 0.5, 0)))
for i, n in enumerate(['wet_towel_on_floor-03', 'wet_towel_on_floor-07']): save(f'land_{i+1}', lp(L(f'qubodup_towel/{n}.flac', 0.85), 2600), 0.6, 0.35)
for i, n in enumerate([6, 9]): save(f'dash_{i+1}', mix((L(f'artisticdude_swishes/swish-{n}.wav', 0.8), 1, 0), (hp(noise(0.22), 1500) * env(int(0.22 * SR), 0.02, 0.06), 0.35, 0)))
for i, n in enumerate([1, 5, 8, 12]): save(f'swing_{i+1}', L(f'artisticdude_swishes/swish-{n}.wav', 1.1 + 0.07 * i), 0.55)
save('hurt_1', mix((L('starninjas_impact/impact.3.ogg', 0.9), 1, 0), (L('haeldb_yells/3grunt2.flac', 1.35), 0.55, 0.02))); save('hurt_2', mix((L('starninjas_impact/impact.5.ogg', 0.9), 1, 0), (L('haeldb_yells/3grunt4.flac', 1.35), 0.55, 0.02)))
save('die', mix((L('rubberduck_100/gong_01.ogg', 0.6), 0.5, 0), (L('starninjas_impact/impact.8.ogg', 0.6), 1, 0)), 0.8, 1.2)
# --- the thread
for i, f in enumerate([150, 168, 190]):
    z = hp(noise(0.09), 2500) * env(int(0.09 * SR), 0.004, 0.025); save(f'catch_{i+1}', mix((z, 0.6, 0), (pluck(f, 0.5, 0.985, 0.7), 1, 0.012), (L('kenney_iface/click_002.ogg'), 0.35, 0.01)), 0.8, 0.45)
for i, f in enumerate([230, 262]): save(f'let_go_{i+1}', mix((pluck(f, 0.35, 0.97, 0.9), 1, 0), (L('artisticdude_swishes/swish-10.wav', 1.2), 0.7, 0)), 0.65, 0.4)
save('gold', mix((pluck(392, 0.7, 0.995, 1), 0.8, 0), (pluck(588, 0.7, 0.995, 1), 0.6, 0.02), (L('artisticdude_swishes/swish-2.wav', 0.9), 0.9, 0)), 0.75, 0.6)
k = t(0.4); save('zip', mix((np.sin(2 * np.pi * np.cumsum(180 + 1500 * k ** 1.3) / SR) * np.minimum(1, k * 30) * (1 - k / 0.4), 0.25, 0), (hp(noise(0.4), 900) * (k / 0.4) ** 2, 0.7, 0), (L('pyrano_whoosh/whoosh2_0.wav', 1.3), 0.8, 0)), 0.7, 0.45)
save('sling', mix((L('rubberduck_bang/cannon_01.ogg', 1.5), 0.6, 0), (pluck(110, 0.5, 0.98, 1), 1, 0), (L('artisticdude_swishes/swish-7.wav', 0.8), 0.8, 0)), 0.8, 0.6)
h = seam(sum(pluck(f, 3.0, 0.9998, 0.35) for f in (98, 98.7, 196.5)) , 0.8); h = lp(h, 900); save('hum', h / (np.sqrt(lp(h * h, 4)) + 0.05 * np.abs(h).max()), 0.5, None, True)
w = noise(5.0); m = 0.7 + 0.3 * np.sin(2 * np.pi * t(5.0) * 0.4); save('gale', seam(hp(lp(w, 700), 120) * m, 1.0), 0.6, None, True)
# --- blows on metal
D = ['starninjas_ding/ding.1.ogg', 'starninjas_ding/ding.2.ogg', 'starninjas_ding/ding.3.ogg']
for i in range(4): save(f'hit_{i+1}', mix((L(f'starninjas_impact/impact.{[1,2,4,6][i]}.ogg', 1.0), 1, 0), (L(f'rubberduck_bfh/bfh1_hit_0{i+1}.ogg', 1.05), 0.7, 0), (L(D[i % 3], 0.7 + 0.08 * i), 0.22, 0)), 0.8, 0.5)
for i in range(3): save(f'heavy_{i+1}', mix((L(f'starninjas_impact/impact.{[7,9,10][i]}.ogg', 0.75), 1, 0), (L(f'rubberduck_bang/bang_0{i+1}.ogg', 0.8), 0.7, 0), (L(D[i], 0.45), 0.35, 0), (np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t(0.35) * 5) + 34) / SR) * env(int(0.35 * SR), 0.003, 0.12), 0.9, 0)), 0.92, 0.7)
save('parry', mix((L('starninjas_ding/ding.4.ogg', 1.25), 1, 0), (L('kenney_iface/glass_001.ogg', 1.0), 0.4, 0), (L('starninjas_impact/impact.1.ogg', 1.4), 0.6, 0)), 0.85, 0.8)
save('smash', mix((L('rubberduck_bang/bang_04.ogg', 0.8), 1, 0), (L('rubberduck_bfh/bfh1_wood_breaking_02.ogg', 0.7), 0.8, 0), (L('rubberduck_bfh/bfh1_falling_02.ogg', 0.8), 0.6, 0.12), (L(D[1], 0.4), 0.4, 0)), 0.92, 1.4)
# --- the beast
save('roar', mix((L('rubberduck_creature/roar_05.ogg', 0.5), 1, 0), (L('rubberduck_creature/roar_06.ogg', 0.42), 0.8, 0.05), (lp(noise(1.6), 160) * env(int(1.6 * SR), 0.2, 0.6), 0.6, 0), (L('rubberduck_100/gong_02.ogg', 0.35), 0.4, 0)), 0.95, 2.2)
save('growl', mix((L('rubberduck_creature/grunt_08.ogg', 0.5), 1, 0), (L('rubberduck_creature/troll_03.ogg', 0.6), 0.6, 0)), 0.75, 1.0)
k = t(0.9); f = 38 + 70 * (k / 0.9) ** 2; ph = np.cumsum(f) / SR; rev = np.tanh(4 * np.sin(2 * np.pi * ph) * (1 + 0.6 * np.sin(2 * np.pi * ph * 0.5))) + 0.25 * lp(noise(0.9), 1500); save('rev', lp(rev, 1400) * np.minimum(1, k * 8) * (0.4 + 0.6 * k / 0.9), 0.75)
k = t(1.2); f = 105 - 20 * k; ph = np.cumsum(f) / SR; run = np.tanh(3 * np.sin(2 * np.pi * ph)) * (0.7 + 0.3 * np.sin(2 * np.pi * 17 * k)) + 0.6 * lp(noise(1.2), 500); save('charge', lp(run, 1200) * np.exp(-k * 1.1) * np.minimum(1, k * 20), 0.85)
save('crash', mix((L('rubberduck_100/explosion.ogg', 0.75), 1, 0), (L('rubberduck_bang/bang_03.ogg', 0.6), 0.9, 0), (L('rubberduck_100/gong_01.ogg', 0.5), 0.6, 0), (L('rubberduck_bfh/bfh1_falling_03.ogg', 0.7), 0.5, 0.2)), 0.95, 1.8)
save('stomp', mix((L('rubberduck_bang/cannon_02.ogg', 0.6), 1, 0), (L('starninjas_impact/impact.10.ogg', 0.5), 1, 0), (np.sin(2 * np.pi * np.cumsum(70 * np.exp(-t(0.5) * 5) + 28) / SR) * env(int(0.5 * SR), 0.004, 0.2), 1, 0)), 0.95, 1.0)
save('spit', mix((L('rubberduck_bang/cannon_03.ogg', 1.2), 1, 0), (L('rubberduck_bang/fw_loop.ogg', 1.0)[:int(0.3 * SR)], 0.4, 0)), 0.75, 0.6)
save('shake', mix((L('kenney_rpg/creak1.ogg', 0.5), 0.8, 0), (L('rubberduck_creature/roar_04.ogg', 0.7), 1, 0)), 0.8, 0.9)
save('fizz', hp(noise(0.25), 1800) * env(int(0.25 * SR), 0.003, 0.06), 0.35)
save('boom', mix((L('rubberduck_100/explosion.ogg', 0.55), 1, 0), (L('rubberduck_bang/bang_01.ogg', 0.5), 1, 0.08), (L('rubberduck_bang/bang_02.ogg', 0.45), 0.9, 0.35), (L('rubberduck_100/gong_02.ogg', 0.3), 0.5, 0), (L('rubberduck_bfh/bfh1_falling_01.ogg', 0.6), 0.6, 0.6)), 0.97, 3.5)
# --- the place, the buttons
k = t(8.0); a = lp(noise(8.0), 110) * 1.0; a = a / a.std() + 0.35 * np.sin(2 * np.pi * 49.0 * k) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.25 * k)); clank = lp(L('rubberduck_100/gong_01.ogg', 0.4), 700); q = np.zeros(len(a))
for at, g in ((1.6, 0.5), (4.9, 0.32)): c = clank[:int(2.4 * SR)] * np.linspace(1, 0, len(clank[:int(2.4 * SR)])); j = int(at * SR); q[j:j + len(c)] += c / np.abs(c).max() * g * 3
save('place', seam(a + q, 0.6), 0.5, None, True)
save('ui', L('kenney_iface/click_001.ogg'), 0.5); save('go', mix((L('rubberduck_bang/cannon_01.ogg', 0.8), 0.7, 0), (L('kenney_iface/confirmation_001.ogg'), 0.4, 0)), 0.7, 0.8)
print(len(os.listdir(OUT)), 'sounds', sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024, 'kB')
# --- the fight of 0.6: the signs and the new blows
rng = np.random.default_rng(61)
save('glint', mix((pluck(1244, 0.35, 0.990, 1), 0.7, 0), (pluck(1865, 0.30, 0.985, 1), 0.4, 0.01), (L('kenney_iface/glass_001.ogg', 1.5), 0.25, 0)), 0.55, 0.35)      # the ring starts to close: one clear ping
save('guard', mix((L('starninjas_ding/ding.4.ogg', 0.85), 1, 0), (L('starninjas_ding/ding.2.ogg', 1.1), 0.6, 0.01), (L('starninjas_impact/impact.8.ogg', 0.9), 0.9, 0), (L('rubberduck_bang/bang_02.ogg', 1.1), 0.4, 0)), 0.9, 0.9)
save('slip', mix((L('artisticdude_swishes/swish-9.wav', 0.6), 1, 0), (hp(noise(0.4), 2200) * env(int(0.4 * SR), 0.10, 0.09), 0.4, 0), (pluck(523, 0.5, 0.992, 0.8), 0.25, 0.05)), 0.7, 0.5)
k = t(0.42); z = np.zeros(int(0.42 * SR))
for i in range(9): j = int((0.42 * (1 - (1 - i / 9) ** 1.5)) * SR); c = hp(noise(0.03), 1800 + 200 * i) * env(int(0.03 * SR), 0.001, 0.006); z[j:j + len(c)] += c[:len(z) - j]
save('wind', mix((z, 0.7, 0), (hp(noise(0.42), 500) * (k / 0.42) ** 2, 0.25, 0), (np.sin(2 * np.pi * np.cumsum(90 + 170 * k / 0.42) / SR) * (k / 0.42), 0.35, 0)), 0.6)      # the thread is wound: clicks that come faster
save('wound', mix((pluck(196, 0.4, 0.985, 1), 1, 0), (pluck(784, 0.3, 0.985, 1), 0.4, 0), (L('kenney_iface/click_002.ogg', 0.8), 0.5, 0)), 0.7, 0.4)
save('horns', mix((L('artisticdude_swishes/swish-7.wav', 0.55), 1, 0), (lp(noise(0.35), 500) * env(int(0.35 * SR), 0.05, 0.10), 0.9, 0), (L(D[0], 0.4), 0.2, 0.03)), 0.85, 0.5)
save('tail', mix((L('artisticdude_swishes/swish-12.wav', 0.5), 1, 0), (L('rubberduck_100/gong_01.ogg', 1.6), 0.25, 0.10), (L('starninjas_impact/impact.9.ogg', 0.8), 0.8, 0.09)), 0.9, 0.6)
save('trap', mix((pluck(147, 0.6, 0.990, 1), 1, 0.03), (pluck(294, 0.5, 0.990, 1), 0.5, 0.05), (L('kenney_iface/click_002.ogg', 0.6), 0.6, 0), (L('artisticdude_swishes/swish-2.wav', 1.2), 0.5, 0)), 0.75, 0.6)
# --- 2.0: threads between two things, iron on a chain
rng = np.random.default_rng(20)
save('tie', mix((pluck(131, 0.5, 0.988, 1), 1, 0.05), (pluck(196, 0.45, 0.988, 1), 0.7, 0.11), (L('kenney_iface/click_002.ogg', 0.7), 0.5, 0), (L('kenney_iface/click_002.ogg', 0.9), 0.6, 0.10), (L('kenney_rpg/cloth1.ogg', 1.5), 0.4, 0)), 0.75, 0.55)      # two knots, one after the other
for i in range(2): save(f'creak_{i+1}', mix((hp(L(f'kenney_rpg/creak{i+1}.ogg', 1.5), 300)[:int(0.3 * SR)], 1, 0), (pluck(233 + 40 * i, 0.25, 0.97, 0.5), 0.3, 0)), 0.5, 0.3)
k = t(0.34); save('strain', mix((hp(noise(0.34), 1600) * (k / 0.34) ** 1.5, 0.35, 0), (np.sin(2 * np.pi * np.cumsum(520 + 900 * (k / 0.34) ** 2) / SR) * (k / 0.34), 0.35, 0), (pluck(311, 0.34, 0.99, 1), 0.7, 0)), 0.6)      # it is about to go
save('snap', mix((hp(noise(0.08), 1500) * env(int(0.08 * SR), 0.001, 0.015), 1, 0), (pluck(165, 0.5, 0.975, 1), 0.9, 0), (L('artisticdude_swishes/swish-4.wav', 1.4), 0.6, 0.02), (L('starninjas_impact/impact.2.ogg', 1.3), 0.5, 0)), 0.85, 0.5)
for i in range(2): save(f'clang_{i+1}', mix((L(D[i], 0.55), 1, 0), (L('starninjas_ding/ding.4.ogg', 0.6 + 0.08 * i), 0.5, 0), (L(f'starninjas_impact/impact.{4 + i}.ogg', 0.8), 0.9, 0)), 0.8, 0.7)
z = np.zeros(int(0.8 * SR))
for i in range(11): j = int((0.62 * (i / 11) ** 0.7) * SR); c = L(D[i % 3], 1.5 + 0.12 * (i % 4))[:int(0.09 * SR)]; c = c / np.abs(c).max() * np.linspace(1, 0, len(c)); z[j:j + len(c)] += c[:len(z) - j] * (0.5 + 0.5 * rng.random())
save('chain', mix((z, 0.9, 0), (hp(noise(0.6), 2500) * env(int(0.6 * SR), 0.05, 0.25), 0.15, 0), (L('starninjas_impact/impact.6.ogg', 0.9), 0.7, 0)), 0.75, 0.8)      # the chain runs out
save('thud', mix((L('starninjas_impact/impact.10.ogg', 0.6), 1, 0), (L('rubberduck_bang/bang_02.ogg', 0.7), 0.6, 0), (L(D[2], 0.35), 0.35, 0), (np.sin(2 * np.pi * np.cumsum(80 * np.exp(-t(0.4) * 6) + 30) / SR) * env(int(0.4 * SR), 0.003, 0.14), 1, 0)), 0.92, 0.8)
save('spring', mix((pluck(98, 0.5, 0.985, 1), 1, 0), (pluck(147, 0.45, 0.985, 1), 0.6, 0.01), (L('artisticdude_swishes/swish-10.wav', 0.9), 0.8, 0.02)), 0.8, 0.5)
save('steal', mix((pluck(82, 0.7, 0.99, 1), 0.9, 0), (L('rubberduck_creature/grunt_08.ogg', 0.7), 0.6, 0.02), (L('pyrano_whoosh/whoosh2_0.wav', 0.9), 0.9, 0), (L('starninjas_ding/ding.4.ogg', 1.0), 0.4, 0)), 0.88, 0.8)
# --- 2.1: the beast comes apart, the great gear, steam, the unbound thread
rng = np.random.default_rng(21)
save('part', mix((L('rubberduck_bang/bang_02.ogg', 0.9), 0.8, 0), (L('starninjas_ding/ding.4.ogg', 0.5), 0.6, 0.02), (L('kenney_rpg/creak2.ogg', 0.8), 0.5, 0), (L('rubberduck_bfh/bfh1_falling_03.ogg', 0.9), 0.7, 0.10)), 0.92, 1.1)      # bolts give way, a piece falls off
save('loose', mix((L('kenney_rpg/creak1.ogg', 0.7), 0.9, 0), (L(D[1], 0.8), 0.5, 0.05), (L(D[2], 1.0), 0.35, 0.16)), 0.6, 0.6)
k = t(1.3); z = np.zeros(int(1.3 * SR)); at = 0.0; i = 0
while at < 1.2: c = L(D[i % 3], 0.8 + 0.1 * (i % 2))[:int(0.08 * SR)]; c = c / np.abs(c).max() * np.linspace(1, 0, len(c)); j = int(at * SR); z[j:j + len(c)] += c[:len(z) - j]; at += 0.17 - 0.09 * at / 1.2; i += 1
save('gear', mix((z, 0.6, 0.12), (L('starninjas_impact/impact.6.ogg', 0.6), 1, 0), (lp(noise(1.3), 260) * np.minimum(1, k * 4) * (1.3 - k), 0.8, 0)), 0.8, 1.4)      # the switch goes down, teeth begin to run
save('steam', mix((hp(noise(0.95), 1500) * np.minimum(1, t(0.95) * 14) * np.exp(-t(0.95) * 2.4), 0.8, 0), (lp(noise(0.95), 700) * env(int(0.95 * SR), 0.03, 0.3), 0.7, 0)), 0.6)
k = t(1.4); f = 30 + 120 * (k / 1.4) ** 1.6; ph = np.cumsum(f) / SR; save('over', mix((np.tanh(5 * np.sin(2 * np.pi * ph) * (1 + 0.5 * np.sin(2 * np.pi * ph * 0.5))) * (0.3 + 0.7 * k / 1.4), 0.8, 0), (hp(noise(1.4), 900) * (k / 1.4) ** 2, 0.35, 0), (L('rubberduck_creature/roar_04.ogg', 0.6), 0.5, 0)), 0.85)      # the engine climbs: this one is different
save('unbound', mix((pluck(98, 1.1, 0.994, 1), 1, 0), (pluck(147, 1.0, 0.994, 1), 0.8, 0.05), (pluck(196, 0.9, 0.994, 1), 0.7, 0.10), (L('pyrano_whoosh/whoosh2_0.wav', 0.8), 0.8, 0), (L('starninjas_ding/ding.4.ogg', 0.7), 0.3, 0.1)), 0.85, 1.2)      # a second thread springs off his arm: three strings struck at once, no tune
save('knot', mix((pluck(392, 0.22, 0.985, 1), 0.8, 0), (L('kenney_iface/click_002.ogg', 1.1), 0.5, 0)), 0.45, 0.25)
save('break', mix((L('rubberduck_100/explosion.ogg', 0.9), 0.9, 0.03), (L('artisticdude_swishes/swish-7.wav', 0.5), 0.8, 0), (pluck(73, 0.9, 0.99, 1), 0.9, 0), (L('starninjas_impact/impact.10.ogg', 0.5), 1, 0.02), (L('starninjas_ding/ding.4.ogg', 0.6), 0.4, 0.02)), 0.97, 1.3)
# --- 4.0: the living thread. Puppets are wood; a leg is cloth and leather; the reel ticks
rng = np.random.default_rng(40)
for i in range(3): save(f'wood_{i+1}', mix((L(f'rubberduck_bfh/bfh1_wood_hit_0{i+1}.ogg', 1.05), 1, 0), (L(f'rubberduck_100/wooden_0{i+1}.ogg', 1.2), 0.5, 0.004)), 0.75, 0.32)
for i in range(2): save(f'splinter_{i+1}', mix((L(f'rubberduck_bfh/bfh1_wood_breaking_0{i+1}.ogg', 1.1), 1, 0), (L(f'rubberduck_100/wooden_0{i+1}.ogg', 0.8), 0.5, 0.05), (L('rubberduck_bfh/bfh1_wood_hit_02.ogg', 1.5), 0.35, 0.14)), 0.82, 0.8)
for i in range(2): save(f'whirl_{i+1}', mix((L(f'artisticdude_swishes/swish-{7 + 2 * i}.wav', 0.62), 1, 0), (lp(noise(0.36), 420) * np.sin(np.pi * t(0.36) / 0.36) ** 2, 0.8, 0)), 0.7, 0.45)      # somebody goes round on the thread
for i in range(2): save(f'kick_{i+1}', mix((L('artisticdude_swishes/swish-4.wav', 1.1 + 0.2 * i), 0.7, 0), (L('kenney_rpg/cloth1.ogg', 1.2 + 0.2 * i), 0.8, 0.01), (np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t(0.16) * 9) + 40) / SR) * env(int(0.16 * SR), 0.002, 0.05), 0.5, 0.05)), 0.7, 0.35)
z = np.zeros(int(0.42 * SR)); at = 0.0; i = 0
while at < 0.38: c = hp(noise(0.02), 2200) * env(int(0.02 * SR), 0.0006, 0.004); j = int(at * SR); z[j:j + len(c)] += c[:len(z) - j]; at += 0.034 - 0.045 * at; i += 1
save('reel', mix((z, 0.8, 0), (L('artisticdude_swishes/swish-10.wav', 0.8), 0.7, 0), (lp(noise(0.40), 900) * env(int(0.40 * SR), 0.05, 0.14), 0.5, 0)), 0.7, 0.45)      # the thread runs off the reel
save('stitch', mix((hp(noise(0.03), 3000) * env(int(0.03 * SR), 0.0008, 0.007), 0.8, 0), (pluck(523, 0.2, 0.975, 1), 0.6, 0.008), (L('kenney_rpg/cloth1.ogg', 1.8), 0.4, 0)), 0.55, 0.22)
save('drawn', mix((hp(noise(0.12), 1400) * (t(0.12) / 0.12) ** 2, 0.6, 0), (pluck(110, 0.6, 0.985, 1), 1, 0.11), (pluck(220, 0.4, 0.98, 1), 0.6, 0.11), (L('rubberduck_bfh/bfh1_wood_hit_01.ogg', 0.8), 0.9, 0.12), (L('starninjas_impact/impact.2.ogg', 0.9), 0.7, 0.12)), 0.9, 0.7)      # tight, and all of them against each other
# --- 7.0: BURN HIS FLEET. A blast = a crack at once, the body under it, wood that falls after it; three of them, so that no two in a row are the same
rng = np.random.default_rng(70)
def sub(f0, f1, s, d): return np.sin(2 * np.pi * np.cumsum((f0 - f1) * np.exp(-t(s) * 9) + f1) / SR) * env(int(s * SR), 0.003, d)
def roll(s, hz, d): return lp(noise(s), hz) * env(int(s * SR), 0.004, d) * (0.75 + 0.25 * np.sin(2 * np.pi * t(s) * (11 + 3 * np.sin(t(s) * 5))))
for i in range(3):
    save(f'blast_{i+1}', np.tanh(1.7 * mix((L('rubberduck_100/explosion.ogg', 0.82 - 0.09 * i), 1, 0.004), (L(f'rubberduck_bang/bang_0{i+1}.ogg', 0.62), 0.75, 0), (hp(noise(0.05), 1400) * env(int(0.05 * SR), 0.0006, 0.010), 0.55, 0), (sub(120, 34, 0.7, 0.20), 0.95, 0), (roll(1.5, 240, 0.42), 0.55, 0.03), (L(f'rubberduck_bfh/bfh1_wood_breaking_0{i+1}.ogg', 0.8), 0.42, 0.10), (L(f'rubberduck_bfh/bfh1_falling_0{i+1}.ogg', 0.9), 0.30, 0.34)))[:int(1.7 * SR)] * np.exp(-np.maximum(0, t(1.7)[:int(1.7 * SR)] - 0.5) * 2.0), 0.93, 1.7)
for i in range(2): save(f'pop_{i+1}', mix((L(f'rubberduck_bang/bang_0{i+3}.ogg', 1.35), 1, 0), (sub(170, 60, 0.22, 0.06), 0.7, 0), (hp(noise(0.16), 900) * env(int(0.16 * SR), 0.001, 0.04), 0.35, 0.004)), 0.75, 0.42)
for i in range(2): save(f'cannon_{i+1}', np.tanh(1.5 * mix((L(f'rubberduck_bang/cannon_0{i+1}.ogg', 0.62), 1, 0), (sub(95, 38, 0.6, 0.20), 1, 0), (hp(noise(0.04), 1800) * env(int(0.04 * SR), 0.0005, 0.008), 0.5, 0), (roll(1.0, 330, 0.28), 0.45, 0.04))), 0.92, 1.1)
save('shot', mix((L('rubberduck_bang/cannon_03.ogg', 1.5), 1, 0), (hp(noise(0.10), 1500) * env(int(0.10 * SR), 0.0008, 0.02), 0.5, 0)), 0.7, 0.35)
k = t(0.8); z = hp(noise(0.8), 2600) * (0.55 + 0.45 * np.minimum(1, np.abs(lp(noise(0.8), 60)) * 14)); save('fuse', z * np.minimum(1, k * 18) * (0.45 + 0.7 * k / 0.8), 0.42)      # it burns, and gets louder until it goes
k = t(0.95); f = 1500 - 1050 * (k / 0.95) ** 1.25; save('whistle', mix((np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, k * 7) * (0.35 + 0.65 * k / 0.95), 0.5, 0), (hp(lp(noise(0.95), 2400), 700) * (k / 0.95) ** 1.5, 0.6, 0)), 0.55)      # something falls from the sky
save('tear', np.tanh(1.5 * mix((L('rubberduck_bfh/bfh1_wood_breaking_04.ogg', 0.45), 1, 0), (L('rubberduck_bfh/bfh1_wood_breaking_02.ogg', 0.5), 0.9, 0.22), (L('rubberduck_bfh/bfh1_wood_breaking_01.ogg', 0.4), 0.8, 0.52), (L('kenney_rpg/creak1.ogg', 0.38), 0.75, 0.05), (roll(2.1, 190, 0.8), 0.8, 0), (sub(70, 27, 1.2, 0.5), 0.8, 0.02), (L('rubberduck_bfh/bfh1_falling_03.ogg', 0.6), 0.6, 0.85))), 0.95, 2.4)      # a hull goes in two
for i in range(2): save(f'far_gun_{i+1}', lp(mix((L(f'rubberduck_bang/cannon_0{i+1}.ogg', 0.45), 1, 0), (roll(1.8, 150, 0.6), 0.9, 0.06), (L('rubberduck_bang/bang_01.ogg', 0.4), 0.4, 0.34 + 0.2 * i)), 420), 0.6, 1.9)
# the flash strike: the thread is suddenly tight (go), and he is there (strike): string, blade through the air, a dry knock with a floor under it
save('strike_go', mix((pluck(440, 0.16, 0.970, 1), 0.7, 0), (hp(noise(0.10), 1800) * (t(0.10) / 0.10) ** 1.6, 0.6, 0), (L('artisticdude_swishes/swish-10.wav', 1.7), 0.6, 0)), 0.55, 0.18)
for i in range(3): save(f'strike_{i+1}', np.tanh(1.4 * mix((L(f'artisticdude_swishes/swish-{[4, 9, 12][i]}.wav', 1.25), 0.65, 0), (L(f'starninjas_impact/impact.{[2, 4, 6][i]}.ogg', 1.1), 1, 0.012), (L(f'rubberduck_bfh/bfh1_hit_0{i+2}.ogg', 1.0), 0.6, 0.012), (sub(150, 48, 0.28, 0.08), 0.95, 0.012), (hp(noise(0.03), 2400) * env(int(0.03 * SR), 0.0005, 0.006), 0.5, 0.012), (pluck(196 + 24 * i, 0.3, 0.980, 1), 0.45, 0.015))), 0.88, 0.45)
# --- 8.0: THE DUEL. He is steel that sings before it cuts; blade on needle rings; a world that opens takes the air out of the room first
rng = np.random.default_rng(80)
def ring_(f, s, d): return sum(a * np.sin(2 * np.pi * f * m * t(s) + p) * env(int(s * SR), 0.0008, d / (1 + 0.35 * i)) for i, (m, a, p) in enumerate([(1, 1, 0), (2.76, .6, 1), (5.40, .35, 2), (8.93, .18, 3)]))      # a bar of steel: its overtones do not fit, so it is no note
def slide(s, lo, up=True): k = t(s) / s; return hp(noise(s), lo) * ((k if up else 1 - k) ** 1.8)
for i in range(3): save(f'cut_{i+1}', np.tanh(1.5 * mix((slide(0.05, 2600), 0.7, 0), (hp(noise(0.05), 3200) * env(int(0.05 * SR), 0.0005, 0.008), 0.9, 0.045), (L(f'artisticdude_swishes/swish-{[4, 9, 12][i]}.wav', 1.7), 0.8, 0.0), (ring_(1180 + 170 * i, 0.55, 0.13), 0.22, 0.048), (sub(150, 46, 0.30, 0.08), 0.7, 0.048))), 0.8, 0.55)
k = t(0.62); save('cut_tell', mix((ring_(1960, 0.62, 0.5) * (k / 0.62) ** 1.4, 0.35, 0), (hp(noise(0.62), 5200) * (k / 0.62) ** 2.2, 0.30, 0)), 0.42)      # it sings, louder and louder, until it is there
for i in range(3): save(f'steel_{i+1}', np.tanh(1.5 * mix((L(f'starninjas_impact/impact.{[2, 4, 6][i]}.ogg', 1.25), 0.9, 0), (ring_(820 + 90 * i, 0.9, 0.24), 0.42, 0.002), (L('starninjas_ding/ding.4.ogg', 1.3 + 0.1 * i), 0.3, 0.0), (hp(noise(0.05), 2500) * env(int(0.05 * SR), 0.0005, 0.010), 0.7, 0), (sub(140, 44, 0.35, 0.10), 0.9, 0))), 0.9, 0.95)      # blade on needle
save('snip', mix((slide(0.10, 3000), 0.6, 0), (ring_(1500, 0.30, 0.06), 0.35, 0.09), (hp(noise(0.03), 2500) * env(int(0.03 * SR), 0.0005, 0.006), 0.9, 0.095), (slide(0.08, 3600), 0.4, 0.16), (ring_(1760, 0.35, 0.08), 0.35, 0.235), (hp(noise(0.03), 2500) * env(int(0.03 * SR), 0.0005, 0.006), 0.9, 0.235)), 0.6, 0.6)      # the shears behind his head
z = np.zeros(int(0.95 * SR)); at = 0.0
while at < 0.8: c = hp(noise(0.012), 1800) * env(int(0.012 * SR), 0.0005, 0.003) * (0.4 + rng.random()); j = int(at * SR); z[j:j + len(c)] += c[:len(z) - j]; at += 0.0035 + 0.009 * rng.random()
save('rip', np.tanh(1.6 * mix((z, 0.9, 0), (hp(lp(noise(0.95), 5200), 900) * env(int(0.95 * SR), 0.02, 0.32), 0.45, 0), (sub(110, 32, 0.9, 0.30), 0.9, 0), (ring_(980, 0.8, 0.25), 0.18, 0))), 0.9, 0.95)      # cloth as big as the sky
k = t(1.9); save('world', np.tanh(1.5 * mix((lp(noise(0.55), 700) * (t(0.55) / 0.55) ** 2.5, 0.9, 0), (sub(70, 27, 1.35, 0.55), 1.2, 0.55), (roll(1.3, 240, 0.5), 0.7, 0.55), (hp(noise(0.06), 1500) * env(int(0.06 * SR), 0.0008, 0.014), 0.5, 0.55), (ring_(310, 1.2, 0.5), 0.12, 0.56))), 0.92, 1.9)      # the air goes out, then it is there
save('weave', mix(*[(pluck(f, 1.2, 0.995, 1), 0.55, 0.012 * i) for i, f in enumerate([98, 131, 147, 196, 262, 294, 392])], (L('pyrano_whoosh/whoosh2_0.wav', 0.6), 0.9, 0), (hp(noise(0.9), 3500) * env(int(0.9 * SR), 0.10, 0.25), 0.15, 0)), 0.85, 1.4)      # all threads of a loom go tight at once: one sound, not a tune
save('hush', mix((lp(noise(0.7), 900) * (t(0.7) / 0.7) ** 3, 0.8, 0), (slide(0.7, 2500), 0.35, 0)), 0.55, 0.7)      # before the great ones: the air is drawn in
