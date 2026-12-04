# usage: python3 mix.py <sounds-dir> <out-prefix>   (silent mp4 + sfx.json -> final mp4 with the game's own SFX)
import json, subprocess, sys
S, P = sys.argv[1].rstrip('/') + '/', sys.argv[2]
cues = json.load(open(P + '.sfx.json'))
args = ['ffmpeg', '-loglevel', 'error', '-y', '-i', P + '.silent.mp4']
fl = []
for i, c in enumerate(cues):
    args += ['-i', S + 'sfx-' + c['name'] + '.wav']
    d = int(c['t'] * 1000)
    fl.append(f"[{i+1}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={c['vol']},adelay={d}|{d}[a{i}]")
fl.append(''.join(f'[a{i}]' for i in range(len(cues))) + f"amix=inputs={len(cues)}:normalize=0:dropout_transition=0,apad,atrim=0:21,alimiter=limit=0.9[aout]")
args += ['-filter_complex', ';'.join(fl), '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', P + '.mp4']
subprocess.run(args, check=True)
