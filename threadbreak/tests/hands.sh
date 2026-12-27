#!/bin/bash
# bash tests/hands.sh GODOT  : unsteady hands on four cores: 0.3 s and 0.4 s late, two sets each: how many tries a win over the beast costs
G=${1:-godot}; cd "$(dirname "$0")/.."; for q in "0.3 5 0" "0.3 5 5" "0.4 5 0" "0.4 5 5"; do timeout 170 $G --headless --path . -s tests/run.gd -- clumsy $q 2>/dev/null | grep hands & done | sed -E 's/, one press.*way done ([0-9]+ of [0-9]+).*beast: (.*)/ | way \1 | beast \2/'; wait
