#!/bin/bash
# bash tools/watch.sh GODOT WxH [--touch] [--style=air|ground|thread|mix] : a whole fight, is he and what threatens him in the picture? (tests/watch.gd)
G=$1; R=$2; shift 2; cd "$(dirname "$0")/.."
timeout ${LIMIT:-170} xvfb-run -a -s "-screen 0 1280x720x24" $G --path . --audio-driver Dummy --rendering-method gl_compatibility --disable-vsync --resolution $R -- --auto --boss --known --look=1 --perf=${N:-2400} --watch "$@" 2>&1 | grep -E "OUT|puppets that|watched|moves|the eye|SCRIPT" | sed "s/^/$R $*: /"
