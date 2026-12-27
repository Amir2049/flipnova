#!/bin/bash
# bash tests/blind.sh GODOT [shaky]  : the loops of buttons that once won with closed eyes, 168 fights on four cores (about a minute and a half). OFF=parts,... leaves a system out. KING=1 (2, 3) in front: against the puppet king
G=${1:-godot}; cd "$(dirname "$0")/.."; for i in 0 6 12 18; do timeout 170 $G --headless --path . -s tests/audit.gd -- known 6 ${2:-0.03} $i 2>/dev/null | grep closed & done | awk '{split($0,a,": "); split(a[2],b," "); w+=b[1]; n+=b[3]} END {print w " of " n " won with closed eyes (" int(100*w/n) " %)"}'; wait
