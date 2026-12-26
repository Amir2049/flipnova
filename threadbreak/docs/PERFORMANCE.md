# Performance
Time of a frame while the pilot fights, drawn by the processor of a container (no graphics chip). Only good for comparing two versions measured on the same day, one after the other: `bash tools/perf.sh GODOT LOOK FRAMES`.

| Picture | 0.5 | 0.6 |
|---|---|---|
| LOW, median (two runs each) | 44.9, 44.6 ms | 43.5, 45.7 ms |
| MEDIUM, median | 63.5 ms | 64.4 ms |
| draw calls, LOW | 204 | 213 |

So the new fight costs nothing that can be measured here. HIGH was not measured for 0.6.

No real phone was measured.
