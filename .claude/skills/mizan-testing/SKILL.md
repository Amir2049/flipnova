---
name: mizan-testing
description: Run, drive, screenshot, record and measure the real Project Mayhem game headlessly with the MIZAN tools (Playwright + window.MIZAN API). Use to verify any gameplay, visual, audio or performance change in Project Mayhem, to reproduce a bug scenario, or to produce screenshots, videos and test reports.
---
<!-- Origin: written for this project (Project Mayhem: Clay World). Builds on the vetted anthropics/skills webapp-testing approach. -->

# MIZAN (Project Mayhem test harness)

`?mizan=1` boots the game without the title screen and exposes `window.MIZAN`. Its methods:
- `manual(true)` steps the simulation only when you tell it to, so runs are deterministic. `step(n)` runs n frames and renders only the last one.
- `start(players)`, `place(i, x, y, z)` and `input(i, {mx, mz, punch…})` drive the game. `cam({pos, look})` pins the camera.
- `state()`, `events()`, `audioLog()`, `audioInfo()` and `perf()` read results back. `setPreset`, `setStopMotion` and `setPost` switch look-dev settings.

Scripts in `mayhem/mizan/` start Vite themselves. Output goes to `out/`.
- `smoke.mjs`: a full bot match. Saves screenshots, the event log, audio event counts and perf.
- `scenarios.mjs`: scripted physics and gameplay checks (punch off the edge, bomb blast, grab and throw, bounce pad, ring climb, bridge crossing, round flow, no NaNs) with pass/fail results.
- `clay-inspector.mjs`: the Clay Visual Inspector. It renders assets under each light preset and writes an HTML contact sheet with per-tile metrics.
- `record.mjs`: renders a gameplay video and muxes the real audio events into it with ffmpeg.
- `lookdev-shot.mjs`: asset close-ups in `lookdev.html`.

Rules:
- Headless Chromium uses SwiftShader (CPU), so render milliseconds there are not GPU numbers. Report `simMs`, and label any render timing as CPU-rendered.
- Metrics are only clues. Open the PNGs and look at them before saying anything looks good.
- Never hand-edit or fake an output. If a scenario fails, report it as failed.
