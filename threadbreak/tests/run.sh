#!/bin/bash
# bash tests/run.sh [GODOT] [fights]  : every script is parsed first (a script that does not load would hang), then the parts run side by side
G=${1:-godot}; N=${2:-6}; cd "$(dirname "$0")/.."; mkdir -p out
python3 tests/elsetrap.py || exit 1
export G; bad=$(ls sim/*.gd net/*.gd view/*.gd tests/run.gd main.gd | xargs -P 3 -I{} sh -c 'e=$(timeout 30 "$G" --headless --path . --check-only -s {} 2>&1 | grep -A1 "SCRIPT ERROR"); [ -n "$e" ] && { echo "== {}"; echo "$e" | head -8; }'); [ -n "$bad" ] && { echo "$bad"; exit 1; }
for p in feel blows way "fast $N" "slow $N"; do timeout 55 $G --headless --path . -s tests/run.gd -- $p > out/t_${p%% *}.txt 2>&1 & done; wait
for p in seen bars two parts scenes words; do timeout 55 $G --headless --path . -s tests/$p.gd > out/t_$p.txt 2>&1 & done; wait; grep -hE "seen:|presses 0.[1-4]|its own" out/t_seen.txt out/t_bars.txt; grep -q "^ok   seen" out/t_seen.txt || echo "FAIL seen" >> out/t_seen.txt
cat out/t_two.txt out/t_parts.txt out/t_scenes.txt out/t_words.txt out/t_feel.txt out/t_blows.txt out/t_way.txt out/t_fast.txt out/t_slow.txt | grep -vE "^Godot Engine|^$"
# the race: some of the ways, the rival, who beats the beast without the thread, and two real games over a bad line
for p in "tracks 0 8" "races 0 3" "lazy masher 3"; do timeout 55 $G --headless --path . -s tests/run.gd -- $p > out/t_${p%% *}.txt 2>&1 & done; TAG=t_on PORT=9170 LIMIT=50 bash tests/online.sh $G 90 60 0.05 quick > /dev/null 2>&1 & wait
cat out/t_tracks.txt out/t_races.txt out/t_lazy.txt | grep -vE "^Godot Engine|^$"; for x in host guest; do grep NET out/t_on_$x.txt | tail -1; done; grep -q '"mode":"play"' out/t_on_host.txt && grep -q '"mode":"play"' out/t_on_guest.txt || { echo "FAIL the two never raced"; exit 1; }
grep -q "SCRIPT ERROR" out/t_*.txt && { echo "SCRIPT ERRORS"; exit 1; }; ! grep -q "^FAIL" out/t_*.txt
