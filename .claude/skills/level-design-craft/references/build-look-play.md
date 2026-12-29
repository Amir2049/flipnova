# Build, Look, Play

Read when you can produce something that runs: a browser page, a Godot, Unity or Unreal project, a tile map in a real engine.

Contents: 1 Why · 2 Choosing a target · 3 Building so it can be tested · 4 The loop · 5 Browser tool · 6 Godot, Unity, Unreal · 7 Reports you can trust

## 1. Why this is the centre of the work

In a study of 979 AI-made builds of 135 games with 11,794 human play sessions, scores on a functional checklist hardly tracked human ratings (rank correlation .17). In a follow-up on 15 games, three rounds of revising against that checklist *lowered* human ratings by 3–4 points out of 100, and generic "test and polish" instructions changed nothing much. Comments from real developers and players raised ratings by about 3–5, and kept over 90% of what already worked against 68% for the checklist. Separately, a tester that plays the build beat the builder rereading its own code, 72% against 59% (AI-judged). So make it run, look at it, have it played, and fix the specific things a player would complain about. In the same tests real people's reports beat the AI player's every round, so take real comments whenever you can get them. (`SOURCES.md` §29)

## 2. Choosing a target

Use the project's engine if you can run it here. If the user named no engine and wants a level rather than a document, build for the browser: the loop is quickest and they can play it at once. If the engine can't run here, deliver the level data or spec, say it is unplayed, and consider a small browser prototype of the one interaction the level depends on.

## 3. Building so it can be tested

- **Lay out in a coarse labelled grid first**, each cell about one large object or the player's working space (roughly 1 m indoors), with the intent of each area. Generate geometry from that data in code. In a furniture-layout study this cut colliding objects from 67% to 14% and computed collision feedback removed the rest; cells half that size lost most of the gain.
- **Keep the level as data**, separate from engine code: platforms, triggers, lights, beats. Then you can move a ledge without breaking the game, and draw a top-down or side map from the same data.
- **Keep the rules apart from the page**: a `step(state, input)` that touches no canvas or document also runs in plain Node, thousands of times faster than the browser. For rules no checker models, that lets you flood-fill what can be reached without the tool, press random keys for hours of game time, and measure how precise a throw or jump has to be.
- **Fixed simulation step**, independent of drawing, driven by the time passed to the frame callback. Clamp long frames.
- **Expose a test hook**: `window.__level = { state(), goto(beat) }`, with `state()` returning player position, velocity, grounded, current beat, deaths, finished. For a follow camera add `aim(x, z)`, which turns the view toward a point: held keys drift off course without it. Add a switch that turns off automatic quality changes, or the slow test machine will blur your screenshots. The route test uses real key presses; the hook only reads state and jumps to a beat for screenshots.
- **Hard facts in code, once:** goal reachable, jump gaps inside the kit, nothing overlapping or floating, spawn safe, reset after death restores everything, triggers survive being reached backwards or out of order. Agents know the golden path, so off-path faults are the ones they miss.
- **Faults that keep turning up in finished builds:** a checkpoint that needs touching and can be run or flown past (trigger by position along the route); an aim key that also walks the player off the ledge; a goal or landmark that isn't visible in the first screenshot; a scripted ride that stalls when the player does nothing.
- **The likely quitting point.** Find the beat where a newcomer will fail most often and work on it more than on the peak. A sign there has to show *what to do*, in order; "deeper means higher" states the principle and leaves the player stuck on the action. After about three failures, show more. If the answer is a creature or an object the player must use, let it do its thing once by itself, in view (the fish rams something) before the player needs it; one that waits for them to come close looks like a dead end. And once you've understood the answer, carrying it out should work first or second try: widen the timing and the aim.

## 4. The loop

1. **Verb first.** Player movement in an empty space until it feels right in numbers and in a short run. Measure the real speeds, heights and sink rates in the running game; the constants in the code are often not what comes out.
2. **Peak next.** Build the moment the level exists for, rough. If it isn't exciting in grey, change the idea now, while it's cheap.
3. **Work backwards**: one lesson for each thing the peak needs, then the opening.
4. **Run the whole route** from first input to ending with real inputs, using a plan file or, once anything moves by itself, a bot that steers (§5). A full run can take minutes of real time, longest in 3D: start it in the background, or use `--dt 33`, and test single beats with `goto()` meanwhile. Its time is a floor, not the level's length: a player who doesn't know the answers stops to think at every new idea and retries. If you must state a first-run time, call it a guess. Then send in the awkward players:
   - **the passenger**, who presses nothing during rides, lifts and set pieces;
   - **the masher**, random keys for a few minutes from each checkpoint: the quickest way to find spots where a player gets wedged;
   - **the forgetful one**, who reaches each beat without the tool, the companion or the last checkpoint;
   - **the explorer**, who goes the wrong way first and comes back.
5. **Look** at the contact sheet (`presentation.md` §8). At every launch, apex, landing and choice point, is the next goal actually on screen?
6. **Play it as a stranger** (`iterate.md` §3), ideally with a fresh agent that sees only pictures and controls.
7. **Fix the worst thing**, replay, keep the better version. Two or three rounds.

Budget: movement, the peak and the opening deserve most of the time. The first minute decides whether there is a second one (Roblox, for one, ranks on players who leave within 60 seconds).

## 5. Browser tool: `scripts/web_play.js`

Needs Node and Playwright. Time in the page is virtual, so the level waits while you look, and long stretches run quickly.

```bash
# scripted route, screenshots, contact sheet, page errors
node scripts/web_play.js run path/to/index.html --plan route.json --out shots
# interactive: look, act, look again
node scripts/web_play.js open path/to/index.html --session s1
node scripts/web_play.js send --session s1 '[{"hold":["ArrowRight","Space"],"ms":500},{"shot":"now"}]'
node scripts/web_play.js close --session s1
# code that steers: moving platforms, companions, branches. --every films the run in contact sheets
node scripts/web_play.js bot path/to/index.html --script bot.js --out shots --every 3000
# frame times in real time; and the double-click case
node scripts/web_play.js perf path/to/index.html
node scripts/web_play.js run path/to/index.html --file --plan route.json --out shots_file
```

`--help` lists the steps (`hold`, `tap`, `look`, `click`, `until`, `eval`, `shot`…) and the bot functions; a bot reads `__level.state()` and presses real keys, so put what it needs (companion position, what the player stands on) in `state()`. `--blind` refuses `eval`, for testers who shouldn't see inside. Open the pictures; a passing run only proves the page didn't crash. Audio runs on real time, so check sound by reading its code and triggering each cue without errors, and tell the user you haven't heard it. For heavy 3D scenes use `--dt 33` and a smaller `--size`.

When a scripted route fails, find out whether the script or the level is at fault: a jump your bot needs six tries for is a jump a person may hate.

## 6. Godot, Unity, Unreal

- **Godot 4:** `--headless` gives no images. This does, on a machine without a display, with the project set to `gl_compatibility`:
  `xvfb-run -a -s "-screen 0 1280x720x24" godot --path proj --rendering-driver opengl3 --audio-driver Dummy --write-movie out/f.png --fixed-fps 30 --quit-after 300`
  Exit code 0 proves nothing: print a line when your scene is ready and search the log for `SCRIPT ERROR`. Import the project once first.
- **Unity, Unreal:** use the project's editor tools (MCP server, editor scripting). Capture from the game camera, not the editor view. Changing a script's defaults doesn't change components already placed. A tool's success message shows an edit happened, not that it was the right one, so look. Read the built level back (names, positions, sizes) and check that, not only your plan. A navmesh path proves walking only: jumps, climbs and drops need `jump_links.py` or a real run. How to drive the editor belongs in the project's own instructions; follow those.

## 7. Reports you can trust

Say which of these happened: completed by scripted input, looked at in screenshots, played by a fresh agent, played by a person. Only the last tells you whether it's fun.
