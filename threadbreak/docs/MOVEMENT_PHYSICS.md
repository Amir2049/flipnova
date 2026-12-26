# Movement
Numbers: `sim/tune.gd`. Rules run at 120 steps a second whatever the screen does; the picture is drawn between two steps.

| Asked for | Is |
|---|---|
| coyote 100 ms, jump buffer 120 ms | 120, 150 |
| buffer for blow, dash, thread 100 ms | 100, 100 (new), 160 |
| full speed after 100 ms | about 95 |
| dash 150 ms, rest 350 ms | the same |
| apex 340 ms, variable jump, fast fall, corners | 345, yes, yes, yes |

- **Thread**: anchors are scored by direction (what he points at, or where he flies) minus distance, with a small bonus for the one already meant, so the choice does not flicker. Nothing behind a wall. `Player.score`.
- The thread takes away only the part of his speed that points along it; the rest stays. Speed has a ceiling (27 m/s), pumping is limited, so swinging never makes energy without end.
- Slingshot (DASH on the thread) flies to the anchor and through; walls stop him as always.
- A press is used once: every buffer is emptied by the action it starts.

**See it**: start with `--debug` (or `-- --debug --boss`): speed, tangential speed, anchors with distance and score, thread length and tension, the path if he let go now, hit areas, frames of the blow. F6 stops, F7 one step, F8 hides. Green = he, red = the beast's live attack, yellow = his blow, cyan = thread, purple = weak point, orange = parry.
