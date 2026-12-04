# Sound for the drawn film: effects only (no music, no melody, no bed) — the game's own SFX with CC0 8-bit arcade
# sounds layered under them (-5 dB), every one placed from the film's CUEs (js/timeline.mjs → out/cues.json).
# usage: python3 audio/sfx.py <gameSoundsDir> <retroDir>   →  out/music.wav (the render picks it up)
import json, subprocess, sys, wave
import numpy as np
SR = 48000
snd, retro = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
dur = 21.0; BEAT = 0.6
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
# hook: three words, then THE FLIP (the world turns over)
ev('hit', 0.0, -2); ev('hit', 0.6, -2); ev('hit', 1.2, 0); ev('tap', 1.75); ev('flip', 1.8, 2); ev('big', 1.8, -2); ev('whoosh', 1.85)
FL = [3.0, 3.6, 4.2, 4.8, 5.4, 6.0, 6.6, 7.5, 8.1, 8.7, 9.3, 9.9]
for f in FL: ev('flip', f, -1); ev('tap', f - 0.02, -6)
ev('hit', 2.4, -3); ev('hit', 3.0, -4)
# worlds: a hit on the first portal, a tick per portal
ev('slam', 7.2, -2)
for i in range(12): put(R('count_tick'), 7.2 + i * 0.3, -7)
# boss: silence, the hit, the title, the roar
ev('whoosh', 10.55); ev('big', 11.4, 3); ev('slam', 12.0); ev('big', 13.2, 0); ev('slam', 13.32, -4); ev('flip', 13.25, -3)
# skins: swaps, the count lands
ev('hit', 13.8, -2)
t = 13.8
while t < 16.0: put(R('count_tick'), t, -8); t += 0.3
ev('cheer', 15.0); ev('slam', 15.0, -4)
# logo
ev('whoosh', 16.0)
for i in range(8): put(R('letter_thud'), 16.8 + i * 0.06, -8)
ev('big', 17.0); ev('slam', 18.0, -3); ev('coin', 18.6); ev('cheer', 19.2, -3); ev('land', 19.6, -4)
h0, h1 = int(SR * 10.8), int(SR * 11.4); out[h0:h1] *= 0.0
n = int(SR * dur); y = out[:n]; y = y / max(1e-6, np.abs(y).max()) * 0.9; fl = int(SR * 0.6); y[-fl:] *= np.linspace(1, 0, fl)[:, None]
with wave.open('raw.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', 'raw.wav', '-af', 'alimiter=limit=0.5:attack=1:release=60:level=false,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000', 'sfx.wav'], check=True)
print('ok sfx.wav')
