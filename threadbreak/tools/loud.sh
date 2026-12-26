#!/bin/bash
# bash tools/loud.sh GODOT OUTDIR SECONDS [args] : how loud the game is, from a recording of the real game. Aim: about -18 LUFS while something happens, peak not over -1 dBFS (skill audio-design)
G=$1; O=$2; N=$3; shift 3; cd "$(dirname "$0")/.."; mkdir -p "$O"
timeout ${LIMIT:-110} xvfb-run -a -s "-screen 0 640x360x24" $G --path . --rendering-method gl_compatibility --resolution 320x180 --write-movie "$O/loud.avi" --fixed-fps 30 --quit-after $((N * 30)) -- --auto --known --look=1 "$@" > "$O/log.txt" 2>&1
ffmpeg -hide_banner -nostats -i "$O/loud.avi" -vn -af ebur128=peak=true:framelog=info -f null - 2>&1 | tr '\r' '\n' | awk -v w="$*" '/S:/ && /t:/ {match($0,/S: *[-0-9.]+/); v=substr($0,RSTART+2,RLENGTH-2)+0; if (v>m||m=="") m=v} / I: .*LUFS$/ {i=$2} /Peak:/ {p=$2} END {print w ": whole " i " LUFS, loudest 3 s " m " LUFS, peak " p " dBFS"}'
