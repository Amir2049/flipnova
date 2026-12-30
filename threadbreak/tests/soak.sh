#!/bin/bash
# bash tests/soak.sh GODOT [SECONDS] [args] : the whole game, everything pressed without a plan, in every part of the king, of every king, and on the way. Not one script error is allowed (it would have found 2.1's lost pose)
G=${1:-godot}; N=${2:-60}; shift 2; cd "$(dirname "$0")/.."
f() { local e; e=$(timeout 170 $G --headless --fixed-fps 60 --path . -- --auto --state=$N "$@" 2>&1); echo "$*: $(grep -c 'SCRIPT ERROR' <<< "$e") errors, $(grep -o 'state at.*life [0-9.-]*' <<< "$e" | head -1) $(grep -A1 'SCRIPT ERROR' <<< "$e" | sort | uniq -c | head -4)"; }
export -f f; export G N
for q in "--boss --phase=0 --soak=1" "--boss --phase=1 --soak=2" "--boss --phase=2 --soak=3" "--boss --grade=2 --soak=4" "--boss --grade=2 --phase=2 --soak=5" "--way --soak=6" "--way --from=9 --soak=7" "--boss --stampede --soak=8" "--sky --soak=9" "--sky --from=4 --soak=10" "--sky --from=7 --soak=11" "--fleet --soak=12" "--fleet --from=3 --soak=13" "--fleet --from=5 --soak=14" "--duel --soak=15" "--duel --from=1 --soak=16" "--duel --from=2 --soak=17" "--duel --from=3 --soak=18"; do echo $q $*; done | xargs -P 3 -I{} bash -c "f {}"
