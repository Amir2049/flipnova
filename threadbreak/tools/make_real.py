#!/usr/bin/env python3
"""12.0: the sounds of the real world (THE DUEL and the way to it): audio/r_*.ogg. No music, nothing that rings like a string.
Measured before (share of the six strongest tones): the caught thread .76, PERFECT .83, the hum of the thread .79, the knot .93: they were plucked strings, and in a photographed city they sounded like toys. His men sounded of wood.
Here: recordings of cloth, belts, wet towels, steps, blows and falling things (CC0 only: kenney_rpg, qubodup_towel, qubodup_hits, artisticdude_swishes, rubberduck_bfh, starninjas_impact, starninjas_ding; licences in ../mayhem/docs/AUDIO_LICENSES.md), and air: wind and a far city are noise in nature too.
view/sfx.gd plays r_X instead of X while the real world is on. Run: python3 tools/make_real.py"""
import os, re
R_ = os.path.dirname(os.path.abspath(__file__)); src = open(R_ + '/make_impact.py').read(); g = {'__file__': R_ + '/make_impact.py', '__name__': 'tools'}
exec(src[:src.index('# ------------------------------------------------------------------ blows')], g); exec('\n'.join(l for l in src.split('\n') if l.startswith(('def loop_', 'def wind_'))), g); globals().update({k: v for k, v in g.items() if not k.startswith('__')})
K = 'kenney_rpg/'; TW = 'qubodup_towel/wet_towel_on_floor-%02d.flac'; HT = 'qubodup_hits/hit%02d.mp3.flac'; SW = 'artisticdude_swishes/swish-%d.wav'; IM = 'starninjas_impact/impact.%d.ogg'; FL = 'rubberduck_bfh/bfh1_falling_%02d.ogg'
air = lambda s, lo, hi, a, d: norm(band(noise(s), lo, hi, 2) * env(s, a, d))
def grains(files, s, n, r0, r1, seed, shape=lambda u: 1.0):      # many small pieces of a recording, thrown over s seconds
    r = np.random.default_rng(seed); y = np.zeros(int((s + 1.5) * SR))
    for i in range(n): x = L(files[r.integers(len(files))], r.uniform(r0, r1)); u = r.random(); k = int(u * s * SR); y[k:k + len(x)] += x[:len(y) - k] * r.uniform(0.3, 1.0) * shape(u)
    return norm(y[:int(s * SR)])
# ---- the rope: it flies, it grips, it slides
for i in range(3): save(f'r_catch_{i+1}', wet(mix((hard(L(K + ['beltHandle1.ogg', 'creak3.ogg'][i % 2], 1.05 + .12 * i)), .9, .0), (band(hard(L(TW % [5, 4, 2][i], 1.7)), 250), .55, .004), (L(SW % [4, 6, 2][i], 1.0), .35, 0), (L(K + 'cloth2.ogg', 1.2 + .1 * i), .30, .03)), g=.16), loud=.10, s=.5, lift=4)
for i in range(2): save(f'r_let_go_{i+1}', wet(mix((L(SW % [10, 12][i], .75), .9, 0), (L(K + ['cloth3.ogg', 'cloth4.ogg'][i], 1.15), .6, .01)), g=.16), loud=.075, s=.45, lift=3)
save('r_gold', wet(mix((rush(.5, 300, 1500, .35, .6), .8, 0), (L(SW % 8, .7), .8, .03), (band(hard(L(TW % 9, 1.0)), 120, 3000), .55, .02), (L(K + 'cloth1.ogg', .85), .5, .06)), g=.26), loud=.13, s=.7, lift=4)
save('r_zip', wet(mix((grains([K + 'clothBelt.ogg', K + 'clothBelt2.ogg'], .32, 7, 1.7, 2.3, 4), .8, 0), (rush(.4, 260, 1300, .7), .7, 0)), g=.18), loud=.10, s=.5, lift=3)
save('r_sling', wet(mix((rush(.5, 160, 900, .25, .7), 1, 0), (band(hard(L(TW % 12, .8)), 90, 2600), .7, .0), (L(K + 'cloth1.ogg', .9), .5, .05)), g=.28), loud=.15, s=.8, lift=4)
save('r_reel', wet(grains([K + 'clothBelt2.ogg', K + 'beltHandle1.ogg', K + 'creak3.ogg'], .42, 9, 1.3, 1.9, 7), g=.16), loud=.085, s=.6, lift=2)
save('r_snap', wet(mix((hard(L(TW % 5, 2.1)), 1, 0), (crack(.004, 1800), .5, 0), (L(SW % 9, .9), .5, .01)), g=.3), loud=.16, s=.6, lift=4)
save('r_wind', wet(grains([K + 'clothBelt.ogg', K + 'creak1.ogg'], .7, 9, 1.0, 1.4, 9, lambda u: .3 + .7 * u), g=.15), loud=.07, s=.9, lift=2)
save('r_wound', wet(mix((hard(L(K + 'beltHandle1.ogg', .8)), 1, 0), (L(K + 'creak2.ogg', 1.2), .4, .02)), g=.15), loud=.09, s=.6, lift=2)
# ---- he: boots on wet concrete, a jacket
for i, n in enumerate((1, 3, 5, 7)): save(f'r_step_{i+1}', mix((band(L(K + f'footstep0{n}.ogg', .86), 90, 4200), 1, 0), (air(.09, 1800, 6500, .004, .022), .16, .012), (L(K + 'cloth4.ogg', 1.4), .07, .02)), loud=.055, s=.3, lift=2)
for i in range(2): save(f'r_land_{i+1}', wet(mix((band(L(K + f'footstep0{[2, 8][i]}.ogg', .62), 60, 3200), 1, 0), (band(hard(L(TW % [3, 7][i], .85)), 70, 1500), .65, .006), (L(K + 'cloth1.ogg', 1.2), .3, .02)), g=.14), loud=.10, s=.5, lift=2)
for i in range(2): save(f'r_jump_{i+1}', mix((L(K + ['cloth1.ogg', 'cloth3.ogg'][i], 1.15), .8, 0), (L(SW % [3, 5][i], .85), .35, 0), (band(L(K + 'footstep04.ogg', .9), 100, 3000), .4, 0)), loud=.055, s=.45, lift=2)
# ---- blows on a man in a coat: dull, near, short; the last one goes through him
for i, n in enumerate((3, 9, 14, 25)): save(f'r_hit_{i+1}', wet(mix((hard(L(HT % n, 1.02)), 1, 0), (band(hard(L(TW % (i + 1), 1.15)), 120, 3500), .6, .002), (punch(150, 62, .03, .14, .045), .35, 0), (L(K + 'cloth4.ogg', 1.2), .22, .02)), g=.16), loud=.17, s=.5, lift=4)
for i, n in enumerate((5, 8, 27)): save(f'r_heavy_{i+1}', wet(mix((hard(L(HT % n, .82)), 1, 0), (hard(L(IM % [7, 9, 10][i], .9)), .5, 0), (band(hard(L(TW % (10 + i), .7)), 70, 2400), .8, .004), (punch(170, 48, .05, .3, .10), .6, 0), (L(K + 'cloth1.ogg', .9), .3, .05)), g=.30), loud=.25, s=.95, lift=5)
for i in range(3): save(f'r_wood_{i+1}', mix((band(hard(L(TW % [6, 8, 11][i], 1.1)), 120, 3000), 1, 0), (L(K + ['cloth2.ogg', 'clothBelt.ogg', 'cloth4.ogg'][i], 1.0), .55, .012)), loud=.10, s=.45, lift=2)
save('r_thud', wet(mix((band(hard(L(TW % 12, .62)), 45, 1800), 1, 0), (band(L(FL % 2, .9), 100, 3000), .4, .02), (punch(120, 42, .05, .3, .09), .5, 0)), g=.24), loud=.19, s=.8, lift=4)
# ---- his men were only cloth: it tears, falls together, and the white face rings on the roof last
for i in range(2): save(f'r_splinter_{i+1}', wet(mix((grains([K + 'cloth1.ogg', K + 'cloth3.ogg', K + 'clothBelt2.ogg'], .28, 12, 1.5, 2.4, 20 + i), 1, 0), (sweep(.3, lambda u: 2400 - 1300 * u, .7), .4, 0), (L(K + 'dropLeather.ogg', .8), .6, .30), (band(hard(L('kenney_iface/glass_002.ogg', .75)), 500, 5000), .22, .52 + .06 * i)), g=.22), loud=.13, s=1.1, lift=3)
save('r_smash', wet(mix((hard(L(HT % 20, .7)), .8, 0), (rubble(.8, 16, .7, 1.2, .3, 8), .8, .05), (L(FL % 1, .8), .6, .06)), g=.3), loud=.19, s=1.3, lift=4)
save('r_knot', wet(mix((band(L(SW % 7, .5), 100, 2500), .7, 0), (L(K + 'cloth1.ogg', .7), .6, .05), (punch(95, 55, .06, .3, .08, 1.6), .6, .10), (punch(95, 55, .06, .3, .08, 1.6), .45, .34)), g=.2), loud=.10, s=.9, lift=3)
save('r_glint', wet(mix((band(hard(L('starninjas_ding/ding.4.ogg', 1.0)), 1200, 7500), .5, 0), (L(SW % 11, 1.0), .7, 0)), g=.3), loud=.075, s=.5, lift=2)
# ---- what never stops: the city from a roof, the wind at his ears with his jacket in it, the rope that carries him
def slow(s, seed, lo, hi, n=9): r = np.random.default_rng(seed); k = int(s * SR); p = r.uniform(lo, hi, n); p[-1] = p[0]; return np.interp(np.arange(k), np.linspace(0, k, n), p)
def bed(s, seed): far_ = band(np.random.default_rng(seed).normal(0, 1, int(s * SR)), 55, 210, 2) * slow(s, seed + 1, .55, 1.0, 12); mid = band(np.random.default_rng(seed + 2).normal(0, 1, int(s * SR)), 260, 900, 1) * slow(s, seed + 3, .25, .7, 17) ** 1.5; br = band(np.random.default_rng(seed + 4).normal(0, 1, int(s * SR)), 500, 2600, 1) * slow(s, seed + 5, .0, 1.0, 13) ** 2.2; return norm(far_) * 1.0 + norm(mid) * .34 + norm(br) * .30
D_ = 11.0; save('r_place', np.stack([loop_(bed(D_ + 1, 40), D_), loop_(bed(D_ + 1, 60), D_)], 1), loud=.07, loop=True, lift=2)
def ears(s, seed): r = np.random.default_rng(seed); n = int(s * SR); g_ = np.interp(np.arange(n), np.linspace(0, n, int(s * 9)), r.uniform(.35, 1.0, int(s * 9))) ** 1.6; return norm(band(r.normal(0, 1, n), 90, 620, 2) * g_) + .22 * norm(band(r.normal(0, 1, n), 900, 4200, 1) * g_ ** 2) + .30 * grains([K + 'cloth2.ogg', K + 'cloth4.ogg'], s, int(s * 6), .9, 1.5, seed + 9)
save('r_gale', np.stack([loop_(ears(7.0, 5), 6.0), loop_(ears(7.0, 15), 6.0)], 1), loud=.10, loop=True, lift=2)
rope = grains([K + 'creak1.ogg', K + 'creak2.ogg', K + 'clothBelt.ogg'], 6.0, 26, .45, .8, 31); save('r_hum', loop_(band(rope, 120, 2600), 5.0), loud=.05, loop=True, lift=1)
