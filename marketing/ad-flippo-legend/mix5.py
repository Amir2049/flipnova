# Effects-only sound for the ad, two kits to compare (no music, no background bed):
#   game  = only the game's own sound effects (what players hear in FLIPNOVA)
#   retro = CC0 "50 retro / synth SFX" (8-bit arcade style, matches the pixel look)
# usage: python3 mix5.py <gameSoundsDir> <outPrefix> <game|retro> <out.mp4>
import json, subprocess, sys, re, wave
import numpy as np
SR = 48000
snd, pre, kit, dst = sys.argv[1].rstrip('/') + '/', sys.argv[2], sys.argv[3], sys.argv[4]
d = json.load(open(pre + '.cues.json')); FPS = d['FPS']; B = d['B']; dur = d['N'] / FPS
S = {k: (v['a'] / FPS, v['b'] / FPS) for k, v in d['S'].items()}; BEAT = B / FPS
out = np.zeros((int(SR * (dur + 2)), 2), np.float32); _c = {}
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
G = lambda n: snd + 'sfx-' + n + '.wav'; R = lambda n: 'sfxretro/' + n + '.wav'
KG = dict(up=(G('flip'), 0, None), down=(G('flip'), 0, None), slam=(G('crash'), 0, 0.9), big=(G('crash'), 2, 1.2), cut=(G('glitch'), -6, 0.35),
             tick=(G('ui'), -8, 0.12), tap=(G('ui'), -2, 0.2), coin=(G('coin'), -4, None), hit=(G('line'), -4, 0.4), freeze=(G('lock'), -2, None),
land=(G('near'), -3, None), step=(G('lock'), -22, None), cheer=(G('combo'), -6, None), flipA=(G('flip'), -2, None), flipB=(G('flip'), -2, None))
KR = dict(up=(R('synth_misc_12'), -2, None), down=(R('air_whoosh'), -4, None), slam=(R('retro_explosion_03'), 0, None), big=(R('retro_explosion_05'), 2, None),
             cut=(R('air_whoosh'), -6, None), tick=(R('retro_misc_02'), -8, None), tap=(R('synth_beep_01'), -4, None), coin=(R('retro_coin_01'), -6, None),
             hit=(R('retro_explosion_03'), -4, 0.5), freeze=(R('retro_misc_03'), -3, None), land=(R('retro_misc_03'), -4, None), step=(R('retro_misc_02'), -24, None),
             cheer=(R('retro_coin_02'), -4, None), flipA=(R('synth_misc_04'), -6, 0.4), flipB=(R('swish_7'), -6, None))
# kit 'game+retro': the game's own sounds as the base, the arcade sounds layered under them (-5 dB)
KITS = {'game': [(KG, 0)], 'retro': [(KR, 0)], 'game+retro': [(KG, 0), (KR, -5)]}[kit]
def ev(k, t, extra=0):
    for K, lv in KITS:
        p, db, ln = K[k]; put(p, t, db + extra + lv, ln)
# hook: rise, ceiling slam (beat 1), tap, fall, floor slam (beat 3)
HK = S['hook'][0]; HF = d['S']['hook']['a']; PF = d['S']['portal']['a']; EF = d['S']['end']['a']
ev('up', HK + 0.05); ev('slam', HK + BEAT); ev('tap', HK + 34 / FPS); ev('down', HK + 44 / FPS); ev('slam', HK + 53 / FPS, 2)
for k in ['hook', 'portal', 'mech', 'orbit', 'worlds', 'kin', 'skins', 'claim', 'end']: ev('cut', S[k][0] - 0.05)
ev('big', S['hero'][0] + BEAT, 2)
seen = set(); nf = 0
for c in d['cues']:
    t, n, f = c['t'], c['name'], c['f']
    if (f, n) in seen or (f - HF) in (0, 18, 34, 53): continue
    seen.add((f, n))
    if S['hero'][0] - 0.05 <= t < S['hero'][0] + BEAT: continue
    if n == 'tick' and f < PF + 40: put(R('letter_thud'), t, -9)  # logo letters land: a soft low thud (the click was irritating)
    elif n == 'tick': put(R('count_tick'), t, -8)  # worlds count-up to 12: a light gear click (no beeps)
    elif n in ('boom', 'shatter', 'logo') and f != EF + 97: ev('big' if n != 'boom' or f == PF + 36 else 'slam', t)
    elif n == 'flip': ev('flipA' if nf % 2 == 0 else 'flipB', t); nf += 1
    elif n == 'hit': ev('hit', t)
    elif n == 'freeze': ev('freeze', t)
    elif n == 'land': ev('land', t)
    elif n == 'coin': ev('coin', t)
e0 = S['end'][0]
for i, f in enumerate(range(0, 66, 3)): ev('step', e0 + f / FPS)
ev('cheer', e0 + 97 / FPS); ev('slam', e0 + 104 / FPS, -4)
h0 = int(SR * S['hero'][0]); out[h0:h0 + int(SR * BEAT)] *= 0
n = int(SR * dur); y = out[:n]; y = y / max(1e-6, np.abs(y).max()) * 0.9
with wave.open('out/design.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes())
chain = 'alimiter=limit=0.5:attack=1:release=60:level=false'
m = subprocess.run(['ffmpeg', '-i', 'out/design.wav', '-af', chain + ',loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', m)[-1])
ln = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', pre + '.silent.mp4', '-i', 'out/design.wav', '-af', chain + ',' + ln + ',aresample=48000', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', dst], check=True)
print('ok', dst)
