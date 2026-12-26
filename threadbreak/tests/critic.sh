#!/bin/bash
# bash tests/critic.sh GODOT [SECONDS] : tries to break the fight. One blow only, blind loops bred for damage (two families), and what a fight is made of. About two minutes on four cores
G=${1:-godot}; N=${2:-75}; cd "$(dirname "$0")/.."; mkdir -p out; r() { timeout 300 $G --headless --path . -s tests/audit.gd -- "$@" 2>&1 | grep -vE "^Godot|^OpenGL|^$"; }
(r one 16 clever,lash,heavy,air; r one 8 rise,bounce,orbit) > out/cr1.txt & (r one 16 grapple,sling; r one 8 counter; r hands; r depth 6 0.2 mix) > out/cr2.txt & r loops $N 2 > out/cr3.txt & r loops $N 3 > out/cr4.txt & wait; cat out/cr[1234].txt | cut -c1-700
