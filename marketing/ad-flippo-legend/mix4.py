# Music-free sound design from real recorded sound effects (no instruments, no melody).
# Background: designed wind + sub atmosphere + clockwork mechanisms + solar wind, per section, crossfaded.
# Hits: real cinematic impacts / swooshes (Gregor Quendel "Designed Series", CC-BY 4.0) + CC0 swishes/whooshes
# + the game's own non-melodic SFX, all placed from the film's cue sheet. Two-pass loudnorm -14 LUFS / -1.5 dBTP.
# usage: python3 mix4.py <gameSoundsDir> <outPrefix>
import json, subprocess, sys, re, wave
import numpy as np
SR = 48000
snd, pre = sys.argv[1].rstrip('/') + '/', sys.argv[2]
d = json.load(open(pre + '.cues.json')); FPS = d['FPS']; B = d['B']; dur = d['N'] / FPS
S = {k: (v['a'] / FPS, v['b'] / FPS) for k, v in d['S'].items()}
BEAT = B / FPS
out = np.zeros((int(SR * (dur + 2)), 2), np.float32)
_c = {}
def load(path):
    if path not in _c:
        raw = subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
        _c[path] = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
    return _c[path]
L = lambda n: 'sfxlib/' + n + '.ogg'
G = lambda n: snd + 'sfx-' + n + '.wav'
def put(path, t, db=0, align=0, off=None, length=None, fi=0.005, fo=0.05, pan=0):
    x = load(path); s0 = int(SR * (off if off is not None else 0)); x = x[s0:]
    if length: x = x[:int(SR * length)]
    x = x * (10 ** (db / 20)); n = len(x)
    if n == 0: return
    e = np.ones(n, np.float32); a = min(n, max(1, int(SR * fi))); b = min(n, max(1, int(SR * fo)))
    e[:a] *= np.linspace(0, 1, a); e[-b:] *= np.linspace(1, 0, b); x = x * e[:, None]
    if pan: x = x * np.array([1 - max(0, pan), 1 + min(0, pan)], np.float32)
    st = int(SR * (t - (align - (off or 0))))
    if st < 0: x = x[-st:]; st = 0
    end = min(len(out), st + len(x)); out[st:end] += x[:end - st]

# ---------------- background beds (one per section, 0.35 s crossfades); one beat of silence before the boss slam
BED = {'hook': [('Atmospheres_-_Sub_-_003_-_III', -6, 10), ('Atmospheres_-_Wind_-_001_-_II', -9, 3)],
       'portal': [('Mecha_-_Sequences_-_Ambience_06', -4, 2), ('Atmospheres_-_Sub_-_003_-_III', -14, 20)],
       'mech': [('Atmospheres_-_Wind_-_001_-_II', -6, 12), ('Atmospheres_-_Sub_-_003_-_III', -9, 30)],
       'orbit': [('Sci-Fi_-_SolarWind_01', -5, 0), ('Atmospheres_-_Wind_-_001_-_II', -12, 20)],
       'worlds': [('Sci-Fi_-_SolarWind_01', -5, 5), ('Atmospheres_-_Sub_-_003_-_III', -12, 40)],
       'esc': [('Fire_-_Textures_-_Glitch_Ripples', -9, 1), ('Atmospheres_-_Sub_-_003_-_III', -6, 50)],
       'hero': [('Fire_-_Textures_-_Glitch_Ripples', -10, 5), ('Atmospheres_-_Sub_-_003_-_III', -5, 52)],
       'rush': [('Fire_-_Winds_-_Swoosh_04', -8, 2), ('Atmospheres_-_Sub_-_003_-_III', -5, 56)],
       'claim': [('Atmospheres_-_Wind_-_001_-_II', -12, 30)],
       'end': [('Mecha_-_Sequences_-_Ambience_06', -7, 8), ('Atmospheres_-_Wind_-_001_-_II', -12, 40)]}
for k, layers in BED.items():
    a, b = S[k]
    if k == 'hero': a += BEAT
    for n, db, off in layers: put(L(n), a, db - 10, align=off, off=off, length=b - a + 0.35, fi=0.35, fo=0.35)
# hard silence for the break beat (everything, beds included)
h0 = int(SR * S['hero'][0]); out[h0 - int(SR * 0.05):h0 + int(SR * BEAT)] *= 0

IMP = ['Fire_-_Impacts_-_Complex_04', 'Sci-Fi_-_Noids_Korvax_01', 'Mecha_-_Elements_-_Impact_01']
def whoosh_in(t, db=-2, big=True):  # a swoosh that peaks exactly on t
    if big: put(L('Fire_-_Swooshes_-_Burst_Evolving_19'), t, db, align=0.5, off=0.0, length=0.9, fi=0.02, fo=0.3)
    else: put(L('Fire_-_Short_-_Swoosh_Burst_Sizzling_01'), t, db, align=0.9, off=0.2, length=1.0, fi=0.05, fo=0.25)
def impact(t, db=0, kind=0, boom=False):
    put(L(IMP[kind % 3]), t, db, fo=0.4)
    if boom: put(L('explosion_01'), t, db - 3, fo=0.5); put(L('Rocks_-_Elements_09'), t, db - 8, align=0.25, fo=0.6)

# ---------------- hook: the world falls UP, ceiling slam (beat 1), the tap, everything falls DOWN, floor slam
whoosh_in(0.55, -1, big=False); impact(BEAT, -2, 2, boom=True)
put(G('ui'), 34 / FPS, -6)
whoosh_in(53 / FPS, -1, big=False); impact(53 / FPS, 0, 0, boom=True)
# every section cut: a big swoosh into it and a hit on it
for i, k in enumerate(['portal', 'mech', 'orbit', 'worlds', 'esc', 'rush', 'claim', 'end']):
    t = S[k][0]; whoosh_in(t, -3); impact(t, -5, i)
# rise into the boss slam, then the biggest hit of the film after the silent beat
put(L('Sci-Fi_-_Summon_01'), S['hero'][0], -6, align=3.4, off=0.0, length=3.4, fi=0.4, fo=0.05)
impact(S['hero'][0] + BEAT, 2, 0, boom=True); impact(S['hero'][0] + BEAT, -4, 1)
put(L('teleport_02'), S['end'][0] + 1.8, -8, align=1.0)  # rise into the end logo

# ---------------- the picture's own hits (cue sheet)
seen = set(); sw = ['swish-3', 'swish-7', 'swish-11', 'swish-5']; nfl = 0
for c in d['cues']:
    t, n, f = c['t'], c['name'], c['f']
    if (f, n) in seen or (S['hero'][0] - 0.05 <= t < S['hero'][0] + BEAT): continue
    seen.add((f, n))
    if n == 'tick': put(L('Mecha_-_Elements_-_Mechanism_01'), t, -10, off=1.25, length=0.4, fo=0.15) if f < 200 else put(G('ui'), t, -14)
    elif n == 'boom' and f != 835: impact(t, -1, 0, boom=True)
    elif n == 'flip' and f not in (53, 126):
        put(L(sw[nfl % 4]), t - 0.03, -3); put(G('flip'), t, -6); put(L('Sci-Fi_-_Noids_Korvax_01'), t, -9, fo=0.3); nfl += 1
    elif n in ('hit', 'freeze', 'land'): impact(t, -4, 2 if n == 'hit' else 1)
    elif n == 'shatter': impact(t, 0, 0, boom=True); put(G('crash'), t, -4)
    elif n == 'wipe': whoosh_in(t + 0.25, -3, big=False)
    elif n == 'coin': put(G('coin'), t, -10)
    elif n == 'logo': impact(t, 1, 0, boom=True)
    elif n == 'whoosh' and f > 0: whoosh_in(t + 0.1, -6, big=False)
# end: the parade's footsteps, the celebration jump + landing
e0 = S['end'][0]
for i, f in enumerate(range(0, 66, 3)): put(L(sw[i % 4]), e0 + f / FPS, -20 + 2 * np.sin(i))
put(L('Fire_-_Short_-_Swoosh_Burst_Sizzling_01'), e0 + 90 / FPS, -6, align=0.9, off=0.2, length=1.0)
impact(e0 + 104 / FPS, -3, 2)

# ---------------- write, fade, loudness
n = int(SR * dur); y = out[:n]; fl = int(SR * 0.8); y[-fl:] *= np.linspace(1, 0, fl)[:, None]
y = y / max(1e-6, np.abs(y).max()) * 0.9
with wave.open('out/design.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes())
chain = 'alimiter=limit=0.6:attack=1:release=80:level=false'
m = subprocess.run(['ffmpeg', '-i', 'out/design.wav', '-af', chain + ',loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', m)[-1])
ln = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', pre + '.silent.mp4', '-i', 'out/design.wav', '-af', chain + ',' + ln + ',aresample=48000', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', pre + '.mp4'], check=True)
print('ok', pre + '.mp4')
