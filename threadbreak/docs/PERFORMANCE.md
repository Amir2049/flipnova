# Performance
3.0, the king beside the beast on the same day: 54 to 56 ms against 53 ms, 183 against 230 draw calls, 97 against 110 thousand triangles (`tools/perf.sh GODOT 1 240 --style=mix [--stampede]`).

Time of a frame while the pilot fights, drawn by the processor of a container (no graphics chip). Only good for comparing two versions measured on the same day, one after the other: `bash tools/perf.sh GODOT LOOK FRAMES`.

| Picture | 0.5 | 0.6 |
|---|---|---|
| LOW, median (two runs each) | 44.9, 44.6 ms | 43.5, 45.7 ms |
| MEDIUM, median | 63.5 ms | 64.4 ms |
| draw calls, LOW | 204 | 213 |

So the new fight costs nothing that can be measured here. HIGH was not measured for 0.6.

No real phone was measured.

## 2.0 against 0.9.1 (same day, alone, one after the other, LOW, 500 frames, two runs each)
| | 0.9.1 | 2.0 |
|---|---|---|
| median | 55.3, 55.8 ms | 55.7, 53.3 ms |
| 95 of 100 under | 65.6, 65.7 ms | 66.3, 62.0 ms |
| draw calls | 200 | 214 |

Tied threads, chains and iron cost nothing that can be measured here. No real phone was measured.

## 2.1 (2026-12-27, alone, LOW, 300 frames)
| | median | 95 of 100 under | 99 of 100 | worst | draw calls |
|---|---|---|---|---|---|
| mix | 50.5 ms | 57.0 | 63.8 | 77.2 | 249 |
| weave | 53.3 ms | 59.0 | 62.9 | 76.6 | 258 |

As fast as 2.0 here, 40 draw calls more. Drawn by the processor: it says nothing about 60 pictures a second on a phone.
- Rules alone: 0.22 ms a step in a quiet hall, 0.29 ms with every part torn off, tied and kicked (p99 0.42, worst 1.0). Two steps for each picture at 60.
- `bash tests/fps.sh GODOT 12`: the same fight at 60, 90, 120 and 144 pictures a second ends in the same place; at 30 one step later, the same life left.
