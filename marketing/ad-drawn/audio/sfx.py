# Sound for the drawn film: effects only (no music, no melody, no bed) — the game's own SFX with CC0 8-bit arcade
# sounds layered under them (-5 dB), every one placed from the film's CUEs (js/timeline.mjs → out/cues.json).
# usage: python3 audio/sfx.py <gameSoundsDir> <retroDir>   →  out/music.wav (the render picks it up)
import json, subprocess, sys, wave
import numpy as np
SR = 48000
snd, retro = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
d = json.load(open('out/cues.json')); C, S, dur = d['CUE'], d['S'], d['D']; BEAT = 0.6
out = np.zeros((int(SR * (dur + 1)), 2), np.float32); _c = {}
def load(p):
    if p not in _c: _c[p] = np.frombuffer(subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).copy()
    return _c[p]
def put(p, t, db=0, length=None, fo=0.03):
    x = load(p)
    if length: x = x[:int(SR * length)]
    x = x * (10 ** (db / 20)); n = len(x)
    if not n: return
    b = min(n, int(SR * fo)); x[-b:] *= np.linspace(1, 0, b)[:, None]
    st = max(0, int(SR * t)); e = min(len(out), st + n); out[st:e] += x[:e - st]
G = lambda n: snd + 'sfx-' + n + '.wav'; R = lambda n: retro + n + '.wav'
KG = dict(up=(G('flip'), 0, None), slam=(G('crash'), 0, 0.9), big=(G('crash'), 2, 1.2), whoosh=(G('glitch'), -6, 0.35), tick=(G('ui'), -10, 0.12), tap=(G('ui'), -2, 0.2),
          coin=(G('coin'), -4, None), hit=(G('line'), -4, 0.4), land=(G('near'), -3, None), cheer=(G('combo'), -6, None), flip=(G('flip'), -2, None))
KR = dict(up=(R('synth_misc_12'), -2, None), slam=(R('retro_explosion_03'), 0, None), big=(R('retro_explosion_05'), 2, None), whoosh=(R('air_whoosh'), -4, None),
          tick=(R('count_tick'), -6, None), tap=(R('synth_beep_01'), -4, None), coin=(R('retro_coin_01'), -6, None), hit=(R('retro_explosion_03'), -4, 0.5),
          land=(R('retro_misc_03'), -4, None), cheer=(R('retro_coin_02'), -4, None), flip=(R('swish_7'), -6, None))
def ev(k, t, extra=0):
    for K, lv in ((KG, 0), (KR, -5)):
        p, db, ln = K[k]; put(p, t, db + extra + lv, ln)
# hook
ev('up', 0.0); ev('hit', C['w1']); ev('slam', C['w2']); ev('hit', C['w3']); ev('tap', C['tap0']); ev('flip', C['tap0'] + 0.03); ev('slam', C['land0'], 2)
# one tap = one flip
for i, f in enumerate(C['flips']): ev('tap', f - 0.01, -3); ev('flip', f); ev('coin', f + 0.05, -8)
ev('hit', S['tap'][0] + 0.02, -3)
# worlds: a soft tick per tile, the count lands, the wave
for i in range(12): put(R('count_tick'), S['worlds'][0] + 0.05 + i * 0.055 + 0.1, -9)
ev('big', C['n12'], -3); ev('flip', C['wave'], -2)
# boss: silence on the hole, then the biggest hit of the film; the roar
ev('big', C['bossIn'], 3); ev('slam', C['bosses']); ev('big', C['roar'], 0); ev('slam', C['roar'] + 0.12, -4); ev('flip', C['roar'] + 0.05, -2)
# skins: a light pop on every swap, a cheer on 40+
t = S['skins'][0]; end = C['skinsN'] + 0.9
while t < end - 0.01: put(R('count_tick'), t, -10); t += 0.15
ev('hit', C['skinsN'], -1); ev('cheer', end); ev('slam', end, -3)
# free / no ads
ev('big', C['free'], -1); ev('coin', C['free'] + 0.1); ev('coin', C['free'] + 0.4, -3); ev('slam', C['noads'], -2); ev('hit', C['noads'] + 0.1, -2)
# lockup: letters land, the logo hit, the CTA pop, the hop wave, the last hit
for i in range(8): put(R('letter_thud'), C['logo'] + i * 0.05, -9)
ev('big', C['logo'] + 0.35); ev('coin', C['cta']); ev('cheer', C['hop'], -3); ev('slam', C['final'], -1)
# whooshes into every seam
for k in ['tap', 'worlds', 'boss', 'skins', 'free', 'lockup']: ev('whoosh', S[k][0] - 0.25)
# hard silence on the hole before the boss
h0, h1 = int(SR * C['hole']), int(SR * C['bossIn']); out[h0:h1] *= 0.0
n = int(SR * dur); y = out[:n]; y = y / max(1e-6, np.abs(y).max()) * 0.9; fl = int(SR * 0.6); y[-fl:] *= np.linspace(1, 0, fl)[:, None]
with wave.open('out/raw.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', 'out/raw.wav', '-af', 'alimiter=limit=0.5:attack=1:release=60:level=false,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000', 'out/music.wav'], check=True)
print('ok out/music.wav')
