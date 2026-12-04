# design.wav (music-free sound design) + the game's own SFX on the cue frames -> two-pass loudnorm -14 LUFS / -1.5 dBTP -> master
import json, subprocess, sys, re
snd, pre = sys.argv[1].rstrip('/') + '/', sys.argv[2]
d = json.load(open(pre + '.cues.json')); dur = d['N'] / d['FPS']
# only the game's non-melodic effects (no jingles): music-free cut
MAP = {'flip': ('flip', .55), 'whoosh': ('glitch', .4), 'hit': ('line', .6), 'boom': ('crash', .8), 'coin': ('coin', .45), 'logo': ('crash', .7), 'portal': ('glitch', .5), 'swap': ('glitch', .45), 'tick': ('ui', .35), 'freeze': ('lock', .7), 'shatter': ('crash', .6), 'land': ('near', .6), 'cta': ('ui', .6), 'tap': ('ui', .7), 'wipe': ('glitch', .5)}
args = ['ffmpeg', '-y', '-i', pre + '.silent.mp4', '-i', 'out/score.wav']; fl = ['[1:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=1.0[m]']; ins = ['[m]']
for i, c in enumerate(x for x in d['cues'] if x['name'] in MAP):
    n, v = MAP[c['name']]; args += ['-i', snd + 'sfx-' + n + '.wav']; ms = int(c['t'] * 1000)
    fl.append(f"[{i+2}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={v*c['vol']},adelay={ms}|{ms}[s{i}]"); ins.append(f'[s{i}]')
mixf = ';'.join(fl) + ';' + ''.join(ins) + f"amix=inputs={len(ins)}:normalize=0:dropout_transition=0,apad,atrim=0:{dur},afade=t=out:st={dur-0.8}:d=0.8,alimiter=limit=0.5:attack=2:release=60:level=false"
m = subprocess.run(args + ['-filter_complex', mixf + ',loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json[a]', '-map', '[a]', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(re.findall(r'\{[^{}]*"input_i"[^{}]*\}', m)[-1])
ln = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
subprocess.run(args + ['-loglevel', 'error', '-filter_complex', mixf + ',' + ln + ',aresample=48000[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', pre + '.mp4'], check=True)
print('ok', pre + '.mp4')
