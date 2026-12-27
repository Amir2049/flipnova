#!/bin/bash
# bash tests/fps.sh GODOT [SECONDS] : the same fight, the same pilot, at 30, 60, 90, 120 and 144 pictures a second: is it the same game? (the whole game, without a window)
G=${1:-godot}; AT=${2:-15}; cd "$(dirname "$0")/.."
f() { echo "$1: $(timeout 100 $G --headless --fixed-fps $1 --path . -- --auto --boss --known --style=mix --state=$AT 2>&1 | grep -E 'state|SCRIPT' | head -3)"; }
for r in 30 60 90; do f $r & done; wait; for r in 120 144; do f $r & done; wait
