#!/bin/bash
# bash tests/styles.sh GODOT [fights] [late]  : every way to fight, and every way that must not work, side by side
G=${1:-godot}; N=${2:-12}; L=${3:-0.2}; cd "$(dirname "$0")/.."; mkdir -p out
for k in air,ground thread,mix weave,masher camper,waiter,hopper; do timeout 170 $G --headless --path . -s tests/run.gd -- styles $N $L $k 2>&1 | grep -E "won|damage|parts off|SCRIPT|\.gd" > out/st_${k%%,*}.txt & done; wait; cat out/st_air.txt out/st_thread.txt out/st_weave.txt out/st_camper.txt
