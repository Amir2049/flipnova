# Game feel pass

Measured with the MIZAN Feel Lab (`node mizan/feel-lab.mjs --ode 1 --tag <name>`, results in `out/feel/<name>.json`).
It drives the real game with virtual inputs at a fixed 60 Hz on the ODE (Ballistica spaz) engine, with Titan on the open back strip.
These numbers describe responsiveness only. They do not measure fun, and no player feedback was collected.

## Measured: before → after (ODE)

| Measure | Before (`baseline_ode`) | After (`phaseA2_ode`) |
|---|---|---|
| Jump pressed 33 / 67 / 100 ms before landing | no jump / no jump / no jump | jumps 0.85 m / 0.85 m / 0.85 m |
| Standing jump: press → lift, rise, air time | 33 ms, 0.47 m, 483 ms | unchanged |
| Running jumps that fire (12 presses) | 12/12 | 12/12 |
| Start: first movement, 50 %, 90 % of top speed | 17 / 83 / 933 ms | unchanged |
| Stop to standstill | 350 ms | unchanged |
| Reverse at 3.9 m/s: velocity flips | 900 ms | unchanged (deliberate, see below) |
| Sim cost, 4 bots (avg / p95) | 1.95 / 3.1 ms | 1.77 / 2.4 ms (noise; no new cost) |

ODE runs aren't frame-identical from one run to the next.
The lab therefore records the frame each buffered press actually lands on (`landedFramesAfterPress`), and the 150 ms case really landed 2 frames after the press.

## What changed

- **Jump buffer (ODE).** A jump press is kept for 160 ms. It fires once the spaz has had 3 frames of footing.
  - Before, a press in the air was simply lost and also burned the 250 ms cooldown.
  - The 3-frame wait is measured, not guessed. Firing on the landing frame gave only 0.18 m: the landing impact eats the push. With 2 frames it was still weak after a 1.4 m drop.
- **Clay rebound hop.** A buffered jump springs off the landing squash, so it goes higher than a standing jump (0.6–0.85 m against 0.47 m).
  - Chained hops level off around 0.6–0.7 m and don't grow (checked over 8 hops), so it's a bounded reward for timing, not an exploit.
  - It's shown with extra stretch, a ring of dust and a higher-pitched jump sound, and logged as the `rebound_hop` event.
- **Screen shake setting:** off / low / normal / strong (×0, 0.5, 1, 1.5). "Off" was checked to add exactly zero shake.
- **Vibration setting:** on / off.
  - Gamepads get a short `dual-rumble` when you land a punch (weak), take one (stronger), get flattened, or are near a blast (scaled by distance).
  - Phones (touch) use `navigator.vibrate`.
  - It can't be felt in headless tests, so the code path was run but the rumble itself is untested on real hardware.
- Shake and vibration are saved in `localStorage` (`mayhem.feel`). Verified across a page reload.
- The `jump_late_press` scenario now tests the new rule: a press 0.1 s early is buffered, a press 0.3 s early is still ignored.

## Left alone on purpose

- **Turning, reversing and acceleration.** These come from Ballistica's spaz motor, which was ported line for line and which the project owner asked to keep exact.
  - Reversing takes 900 ms and reaching 90 % of top speed takes 933 ms.
  - Tuning them would change the core feel of the copied system, so they stay as measured. A skid puff already marks hard reversals.
- **Landing recovery.** The roller keeps its speed through a running-jump landing (speed back to 90 % on the landing frame), so there is nothing to fix.

## Failed experiments

- Firing the buffered jump on the landing frame: 0.18 m rise. Rejected.
- Waiting 2 frames: full jump after a normal hop, but weak (0.36 m) after a 1.4 m drop. Rejected.
- Waiting 5 frames (0.08 s): 1.02 m super-jumps. Too strong and inconsistent. Rejected.
- First version of the lab's buffer check counted the landing bounce as a jump (vy > 1.5). Replaced by a real rise of more than 0.25 m above the landing height.

## Not done yet from the directive

- Interactive arena objects beyond the existing ones (spring beds, mud, ropes, mushroom, crates, barrels).
- New SFX (would need licence-verified sources).
- Before/after video footage.
- A Fun Lab with real players.
