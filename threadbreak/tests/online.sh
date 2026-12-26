#!/bin/bash
# bash tests/online.sh GODOT [LAG JITTER LOSS] [cut|leave|quick|roads] : two real games (no window, bots at the buttons) play a match over a slow line. One line a second from each: out/on_host.txt, out/on_guest.txt
G=$1; LAG=${2:-60}; JIT=${3:-30}; LOSS=${4:-0}; W=$5; P=${PORT:-9101}; cd "$(dirname "$0")/.."; mkdir -p out; T=${TAG:-on}; NET=ws://127.0.0.1:$P
node tools/broker.cjs $P $LAG $JIT $LOSS > /dev/null & B=$!; sleep 0.5
# roads: the first server is down, the second dies in the middle of the race, the third must carry on
if [ "$W" = roads ]; then node tools/broker.cjs $((P+1)) $LAG $JIT $LOSS > /dev/null & B2=$!; NET=ws://127.0.0.1:$((P+2)),ws://127.0.0.1:$P,ws://127.0.0.1:$((P+1)); sleep 0.5; fi
timeout ${LIMIT:-100} $G --headless --path . -- --race --bot --host --room=ACDE --net=$NET > out/${T}_host.txt 2>&1 & H=$!; sleep 1.5
timeout ${LIMIT:-100} $G --headless --path . -- --race --bot --room=ACDE --net=$NET > out/${T}_guest.txt 2>&1 & J=$!
if [ "$W" = cut ]; then sleep 14; curl -s 127.0.0.1:$P/cut; sleep 5; curl -s 127.0.0.1:$P/heal; sleep 6; curl -s 127.0.0.1:$P/kick; echo; fi
if [ "$W" = roads ]; then sleep 14; kill $B; sleep 24; kill $H $J; fi
if [ "$W" = leave ]; then sleep 14; kill $J; fi
if [ "$W" = quick ]; then sleep 25; kill $H $J; fi
wait $H $J 2>/dev/null; kill $B $B2 2>/dev/null
