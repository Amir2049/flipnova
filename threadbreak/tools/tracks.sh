#!/bin/bash
# bash tools/tracks.sh GODOT [UP_TO=210] : runs all ways, three side by side, and writes the good ones into sim/tracks.gd (about three minutes)
G=$1; N=$(( ${2:-210} / 3 )); cd "$(dirname "$0")/.."; mkdir -p out
for k in 0 1 2; do timeout 400 $G --headless --path . -s tests/run.gd -- tracks $((k*N)) $((k*N+N)) > out/tr_$k.txt 2>&1 & done; wait
python3 - <<'P'
import json
L=[]
for k in range(3):
    for l in open(f'out/tr_{k}.txt'):
        if l.startswith('GOOD '): L+=json.loads(l[5:])
        if 'ways' in l: print(l.strip())
assert len(L)>20
open('sim/tracks.gd','w').write('''extends RefCounted
# THE WAYS THAT PASSED: made by track.gd, run by the clean runner without a fall and twice by unsteady hands (late by up to 0.22 s, one press in twelve forgotten) under 70 s with at most 6 falls together.
# Written by tools/tracks.sh. Change anything in track.gd, player.gd, runner.gd or tune.gd and this list must be made again.
const KIND := %s      # two falls or fewer
const ALL := %s
''' % (json.dumps([q[0] for q in L if q[2]<=2]), json.dumps([q[0] for q in L])))
print(len(L),'ways,',len([q for q in L if q[2]<=2]),'of them kind')
P
