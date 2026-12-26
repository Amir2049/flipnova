#!/bin/bash
# bash tests/run.sh [GODOT] [fights]  : every script is parsed first (a script that does not load would hang), then the parts run side by side
G=${1:-godot}; N=${2:-6}; cd "$(dirname "$0")/.."; mkdir -p out
python3 tests/elsetrap.py || exit 1
for f in sim/*.gd net/*.gd view/*.gd tests/run.gd main.gd; do [ -f $f ] && { e=$(timeout 30 $G --headless --path . --check-only -s $f 2>&1 | grep -A1 "SCRIPT ERROR"); [ -n "$e" ] && { echo "== $f"; echo "$e" | head -8; bad=1; }; }; done; [ -n "$bad" ] && exit 1
for p in feel way "fast $N" "slow $N"; do timeout 55 $G --headless --path . -s tests/run.gd -- $p > out/t_${p%% *}.txt 2>&1 & done; wait
cat out/t_feel.txt out/t_way.txt out/t_fast.txt out/t_slow.txt | grep -vE "^Godot Engine|^$"
grep -q "SCRIPT ERROR" out/t_*.txt && { echo "SCRIPT ERRORS"; exit 1; }; ! grep -q "^FAIL" out/t_*.txt
