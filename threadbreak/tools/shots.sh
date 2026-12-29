#!/bin/bash
# bash tools/shots.sh GODOT TAG 1,3.6,5 [more args]  : the pilot plays the real game, pictures at those seconds -> out/shots/TAG/*.png (needs xvfb)
G=$1; TAG=$2; AT=$3; shift 3; cd "$(dirname "$0")/.."; D=$PWD/out/shots/$TAG; mkdir -p "$D"
E=$(timeout 25 $G --headless --path . --check-only -s main.gd 2>&1 | grep -A1 "SCRIPT ERROR"); [ -n "$E" ] && { echo "$E" | head -12; exit 1; }
timeout ${LIMIT:-55} xvfb-run -a -s "-screen 0 1280x720x24" $G --path . --audio-driver Dummy --rendering-method gl_compatibility --resolution ${RES:-1280x720} -- ${AUTO---auto} --shots="$D" --at=$AT "$@" 2>&1 | grep -E "^head|SCRIPT|ERROR|at: |shot" | grep -v set_use_vsync | head -${LINES_MAX:-20}
