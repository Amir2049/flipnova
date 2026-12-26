#!/bin/bash
# bash tools/perf.sh GODOT [LOOK 1..4] [FRAMES] [args]  : how long a frame takes while the pilot fights (same play every time). Here the processor draws, so only compare such numbers with each other.
G=$1; L=${2:-3}; N=${3:-200}; shift 3; cd "$(dirname "$0")/.."
timeout ${LIMIT:-100} xvfb-run -a -s "-screen 0 1280x720x24" $G --path . --audio-driver Dummy --rendering-method gl_compatibility --disable-vsync --resolution ${RES:-1280x720} -- --auto --boss --known --look=$L --perf=$N "$@" 2>&1 | grep -E "perf|SCRIPT"
