# Skills log

Every skill in `.claude/skills/` is listed here: where it came from, what it does, and what it actually contributed. Third-party skills were read in full before install and none of their scripts were run. Each vendored copy carries a provenance comment at the top of its `SKILL.md`.

| Skill | Origin (commit) | Licence | Why it's here | Real contribution |
|---|---|---|---|---|
| `game-detail-bar` | github.com/Xyloforge/claude-game-skills @ 5bbdcce | MIT | A quality bar for games: feedback on every action, camera, seeded randomness, sim timing, UI that never spills out of its frames. | It drove several concrete choices: a fixed 1/120 s sim step plus hit-stop, a seeded RNG with deterministic MIZAN replays, buffered and coyote jumps, layered impact feedback (sound + squash + particles + camera kick), and the "done means it looks, sounds and reads right" review loop. |
| `game-asset-pipeline` | same repo @ 5bbdcce, **SFX subset only** | MIT | Methods for processing SFX: trim, normalise, variants, layering. | Shaped the recipe design in `tools/audio/build_audio.py`. Its music, image-generation and scraper parts (`free_sfx.mjs`) were **excluded**: the project bans music and AI images, and the scraper would hit sites with no licence check. |
| `blender-image-to-3d` | github.com/majidmanzarpour/blender-game-skills @ f5a1a73, **docs only** | MIT | Blender 5.x API notes, gated "render evidence from the game camera" workflow. | `blender-5-notes.md` saved time on 5.x API breaks: voxel remesh, glTF exporter flags, colour attributes. Its gate rule ("judge at gameplay pixel size") is why every asset is checked in `smoke`/`lookdev` from the real camera. Its bpy scripts were left out because they weren't fully reviewed. |
| `webapp-testing` | github.com/anthropics/skills @ c82f95b | Apache-2.0 | Playwright patterns for driving local web apps. | The basis of MIZAN: headless Chromium, console capture, screenshots, and waiting on in-page readiness flags. |
| `clay-asset-pipeline` | written for this project | — | How to sculpt, colour, bake and verify assets with the scripted Blender clay pipeline. | Documents `clay_lib.py` (metaball → remesh → lumps → thumb presses), `clay_finish()` for exact lofts, layout-first arena edits, and the checks to run afterwards. |
| `gameplay-design-review` | written for this project | — | An 8-question check (verb, read, decision, counterplay, interactions, agency, engines, cost) plus the evidence a mechanic needs before it counts as done. | Used to judge all 12 proposed mechanics in `GAMEPLAY_VISION.md`, and to build clay shaping. |
| `mizan-testing` | written for this project | — | How to run the MIZAN tools: smoke, scenarios, Clay Visual Inspector, recorder. | The day-to-day verification procedure, including the SwiftShader caveat for perf numbers. |

## Evaluated and rejected
- **claude-plugins-official** (b0128d0): surveyed. Nothing game-specific beyond what's above.
- **setcodes** (096c224): rejected. Its Blender socket bridge runs arbitrary code sent over a socket.
- **Skyrant** (7eb1b53): rejected. Beginner-level material, aimed at Godot and Unity.

## egm (Elephant-Goldfish Model), plugin
- **Source:** github.com/google/elephant-goldfish-model @ 999dbc8f3d621912876b7f9321c8fd0f4e8f7d5a, Apache-2.0, Google LLC.
- **Why:** the user asked for it by name (2026-12-18). It covers designing a spec with full context and then reviewing it with fresh agents.
- **Vetting:** cloned read-only into the session scratchpad and read before installing. The Claude plugin has no hooks and no MCP servers; it is only markdown skills plus 10 reviewer agent prompts. The repo's Python is CI and release tooling and is never run.
- **Install:** `claude plugin marketplace add <clone>` then `claude plugin install egm@egm` (user scope). This lives in the container only, so a new session has to install it again.

## promo-video (vetted copy, 2026-12-18)
- Source: https://github.com/PlayableIntelligence/game-creator, file `skills/promo-video/SKILL.md` (author OpusGameLabs). Licence: MIT, per the skill's frontmatter and the repo README.
- Vetting: the markdown was downloaded into its own scratch folder and read. Its helper script (`scripts/cdp.mjs`) was not downloaded or run. Stored at `.claude/skills/promo-video/SKILL.md` with an origin header.
- Why: a skill written for game promo footage. Its rules carry over: a hook in the first second, continuous gameplay with no game-over screen, short clips, 9:16 for social, and high fps through slowed capture.
- How it's used here: it targets Phaser, so we apply its rules through MIZAN's deterministic stepping instead (`mizan/trailer.mjs`). Every frame is one fixed game step, so the frame rate is exact without slow motion.
- Rejected:
  - VideoDB and Hyper Marketing plugins: they generate and edit video with hosted AI and upload the footage, which breaks the no-AI-video rule.
  - Generic ffmpeg/Remotion editing skills: not game-specific.

## kinetic-typography (2026-12-18)
- Source: https://github.com/PHANTOMTONYT/motion-design-skills, `kinetic-typography/SKILL.md`. MIT licence. Copied the markdown only, read before use, ran nothing.
- Why: rules for type-as-picture motion graphics. Words fill 50–80% of the frame; one hero word; entries 0.18–0.35 s, exits 0.12–0.18 s; slam, stack, stretch, cascade and flip moves; colour flips on key beats.
- How it's used here: the moves are re-implemented in our own `render(t)` page (`mizan/ad.mjs`). There's no HyperFrames, GSAP or CDN. There's no music, so the rhythm is a fixed tempo locked to SFX hits.

## review-game-trailer (2026-12-18)
- Source: https://github.com/GarrettPetersen/indie-game-marketing-skills, `skills/review-game-trailer/SKILL.md`. MIT licence. Copied the markdown only.
- Why: a beat sheet that proves each claim with real footage, a frame-by-frame audit at every cut, and a check for pop-in on each shot's first frames.
- Override: the owner asked Claude to write the ad copy, so the skill's "human-only wording" rule does not apply here.

## Looked at, not used
- `vargHQ/skills` `code-game-trailer` (MIT). Its trailer camera paths and slow-motion ideas fit, but it's built around a music bed, which is banned here.

## scenario-game-ua-ads (vetted copy, 2026-12-18)
- Source: https://github.com/scenario-labs/skills @ ba5474f, `skills/scenario-game-ua-ads/SKILL.md`. MIT licence, Copyright (c) 2026 Scenario Inc. The licence file is copied next to it. The repo was cloned read-only into the scratchpad with hooks off. Only the markdown was read; its Python scripts were not copied or run.
- Why: the user asked for skills made for game ads after the v2 ad had dull shots. This is the only one found that is written for game ads.
- Override: its engine is Scenario's AI image and video generation plus a music bed, and the project bans both. None of that is used. The ad's footage is always real rounds.
- What it changed in the ad (v3):
  - The first frame is gameplay, with motion by 0.3 s.
  - The wrestlers read at phone size. That rule is why `mizan/adtakes.mjs` exists: a close action camera instead of the wide game camera, which left wrestlers about 15 px tall.
  - Fewer dead colour frames at cuts. Solid-colour frames went from 44 to 29 in the whole ad (frames with almost no luma variation at 64×36): goo and whip cuts hold 1–2, ink splats 3–4.
  - Its "no dead or static shots" rule made the shot picker score on-screen motion as well as sound. That is why Clay Sumo and Balloon Brawl (too still) were swapped for Ninja Fight and Deathmatch.
  - Loudness is in its −16 to −14 LUFS window: measured −15.3 LUFS integrated, true peak −1.0 dBTP, on both cuts.
  - The reject list is used in the audit.

## Looked at for ads, not installed (2026-12-18)
- `SallyRS/video-director` (MIT): good general rules, which the v3 audit used, but it is not installed. It is built around generated clips, image generation, HyperFrames and fitted music, all banned here or not used. The rules:
  - Continuity, not slides.
  - A grid only when every cell is alive.
  - No floating filler.
  - Hold the claim for one second.
- `Vincentwei1021/video-shotcraft` (Apache-2.0): Remotion product-video shot cards, in Chinese. It is for product videos, not games. One rule was borrowed: at most about 3 full-frame camera impacts per film, and the ad now saves its camera punches for the big hits.
- `rampstackco/claude-skills` `ads-creative-development` (MIT): a general marketing hook library (problem-agitate-solve, social proof, and so on). Nothing game-specific.
- `game-video-ad-pipeline` (claudskills.com listing): no source repo could be found, so it couldn't be vetted. Not used.

## Wrestler looks and punch feel (vetted copies, 2026-12-18)
A friend's playtest note: the wrestlers' looks and the hitting are "not the best". Three skills were added for it. Each repo was cloned read-only into the scratchpad; only markdown was read and copied, nothing was run.
- `game-feel`: https://github.com/gamedev-skills/awesome-gamedev-agent-skills @ 47ad654 (`skills/disciplines/game-feel`), Apache-2.0, LICENSE and NOTICE copied. Used for: hit-stop tiers kept under about 0.15 s, a directional camera kick, effects that start from the contact point, and cosmetic randomness on its own generator.
- `combat-design`: https://github.com/omer-metin/skills-for-antigravity @ e8dcf4e, Apache-2.0, LICENSE copied (SKILL.md and `references/sharp_edges.md` only). Used for: the hit reaction needs knockback and a readable flinch, not only damage.
- `stylized-character`: merged from https://github.com/arjun988/blender-skills @ 7b6c2b1 (stylized-style, character-artist, body-proportions, facial-topology), MIT, LICENSE copied. Its Blender-MCP workflow is not used. Used for: one shared adult body grid (about four heads tall, V-taper, thick neck), shape language per character, and colour blocking by costume.
- Looked at, not installed: `akillness/jeo-skills` game-feel, because it ships a Python validator and the markdown adds nothing over the one above.

## Creative thinking (2026-12-24)
The owner asked for skills for creative thinking, to find a big idea.
- `pantarhei-brainstorm`: https://github.com/fairyanna85/pantarhei-brainstorm @ c9a0ce2, code MIT, method texts CC BY 4.0. A small, new repo (no stars). Cloned read-only outside the project, only its markdown and JSON read, nothing run, not copied here. Used for: `docs/specs/2026-12-24-ideas-session.md` (seven method cards, 41 ideas, judged only at the end).
- `smixs/creative-director-skill` and `abagames/ai-builds-games-humans-refine`: found by search, access was not given in the session, so they were not read.

## Level design for THREADBREAK (vetted copy, 2026-12-26)
The owner asked for skills to be found and used, and whether they make a difference. The work was the journey to the beast.
- `level-design`: https://github.com/gamedev-skills/awesome-gamedev-agent-skills @ 47ad654, Apache-2.0, LICENSE and NOTICE copied. Only markdown, read in full, nothing run. Used for: measuring the jump before drawing a gap (`threadbreak/tests/metrics.gd`), pacing as data with a check, teach before test, a rest before the climax, grey boxes and checks before pictures. What came of it: `threadbreak/docs/2026-12-26-journey.md`.
- Read, not copied: `omer-metin/skills-for-antigravity` level-design (`sharp_edges.md`, Apache-2.0): way back after a fall, rule of three.
- Looked at, not used: Godot Optimization plugin (2D, Godot 4.7/4.8), GameGene (a remote server), GodotPrompter (needs another plugin), Claude-Code-Game-Studios (a team of agents), pluginagentmarketplace level-design (Unity), Skyrant's copy (the same text again).

## The strongest set of game skills (vetted copies, 2026-12-26)
The owner asked for the strongest collection to be found and downloaded. Chosen: https://github.com/gamedev-skills/awesome-gamedev-agent-skills @ 47ad654 (80 skills and a router, Apache-2.0): each skill has checks that can be run and dated sources. Ten more of it copied, for the engine and the kind of game we have: `platformer`, `camera-systems`, `audio-design`, `game-ui-ux`, `game-visuals`, `performance-optimization`, `game-loop`, `godot-3d-essentials`, `godot-shaders`, `godot-gdscript-headless-testing` (`game-feel` and `level-design` were here already). Markdown only, read before copying, nothing run; scripts, agent files, the unlimited "ultra" mode and the music chapter left out. The rest is for Unity, Unreal, Roblox, other engines and other genres.
- What came of it at once: `audio-design` (measure loudness) found THREADBREAK 0.8 clipping at -3.5 LUFS on the train; `game-ui-ux` (safe area) found that a notch could cover hearts and pause; `godot-shaders`: all 15 shaders compile. `platformer`: late and early jumps (0.12 / 0.15 s) and `camera-systems`: smoothing were already as they advise.
- `Donchitos/Claude-Code-Game-Studios` @ abc0de7 (MIT), looked at, not used: 70+ commands for a studio of agents, tied to its own hooks and shell scripts.
- `thedivergentai/GD-Agentic-Skills` and `jame581/GodotPrompter`: found by search, access was not given in the session, so they were not read.

## THREADBREAK 2.1 (2026-12-27): no new skill, those here held against the result
- `combat-design` + `gameplay-design-review`: LAUNCH was spent by every bounce, so there was nothing to choose. `game-feel` + `game-detail-bar` (one headline at a time): gold words on each other. `superpowers:systematic-debugging`: the weak floor style was its script. `superpowers:test-driven-development`: the checks failed first. `camera-systems`, `audio-design`, `performance-optimization`: measured, nothing to mend.

## THREADBREAK 3.0 (2026-12-27): no new skill, those here held against the result
- `superpowers:brainstorming` (three ways to a giant, one chosen; the owner had handed the decisions over), `combat-design` + `game-detail-bar` action combat (phases that change the rules, a mark that locks, an entrance, a soak bot: **the soak idea is theirs and the run found a blow without a pose since 2.1**), `gameplay-design-review` (blind loops: hammering beat knowing him, hence taut and free ropes), `camera-systems` (what threatens was outside the picture in up to 48 % of the warnings), `game-ui-ux` + `design:ux-copy` (words stood over his mouth; "it lies there" while the hands were in the air; "jump" while the hand fell), `level-design` (the hand is learned on the train, where it costs less), `blender-image-to-3d` + `stylized-character` (king, far picture), `superpowers:test-driven-development` and `systematic-debugging`, `audio-design` (loudness measured), `performance-optimization` (beside the bull), `godot-gdscript-headless-testing`, `superpowers:verification-before-completion`.

## THREADBREAK 3.2 (2026-12-27): no new skill, those here held against the result
- `gameplay-design-review` + `combat-design`: the king's fight had something to hit under a third of the time; small puppets, about half now. `game-detail-bar` (teaching, action combat, assist option): one new thing at a time, a prompt goes when the thing is done, assisted times kept apart. `level-design` + `platformer`: one guard alone, then one bell alone, then two guards, then both together, then in the hall. `game-ui-ux` + `design:ux-copy` + `design:accessibility-review`: one question, FAIR has the focus, a tick and not only a colour. `stylized-character` + Blender script: the puppet. `game-feel`, `audio-design`: tiers of a hit, loudness measured. `superpowers:systematic-debugging`: the bell that hung for ever. `superpowers:verification-before-completion`: `tests/start.gd`, written because nobody had checked the first minute from an empty profile.

## THREADBREAK 3.3 (2026-12-27): no new skill copied
Called for it: `superpowers:writing-plans`, `superpowers:executing-plans`, `code-review` (found that the king wiped out the player's threads when he drew his hand back), `design:user-research` (playtest sheet). All others were held against the result again; the table with what each decided is in `threadbreak/docs/action-progress.md`.

## THREADBREAK 3.4 (2026-12-27): no new skill copied
Called: `design:design-critique`. `stylized-npr` and `game-art-director` were found by searching, adding their repositories was refused, neither was read. What the others decided: `threadbreak/docs/2026-12-27-looks.md`.

## THREADBREAK 3.5 (2026-12-27): no new skill copied, none newly called
What those here decided for CINEMATIC and PAINT+: `threadbreak/docs/2026-12-27-paint-plus.md`.

## THREADBREAK 4.0 (2026-12-27): two copied
- `godot-animation`, `input-systems` from gamedev-skills/awesome-gamedev-agent-skills @ 47ad654 (Apache-2.0), read in full, markdown only, scripts and assets left out. The first: one owner of the pose, blends that keep the speed of the body, the blow's own clock. The second: hold and tap apart, a press remembered for a moment, words of the buttons by what they do now.
- What the others decided: `threadbreak/docs/2026-12-27-living-thread.md` and its commit messages.

## THREADBREAK 6.0 (2026-12-29): looked for new ones, no skill copied
Searched for skills on spectacle, story and visual effects for games; what was found was either already covered by the ones here or its repository was not allowed, so none was read or copied. Called: `game-trend-skills:brainstorming-game-ideas` (three ideas weighed, one chosen), `game-ui-ux`, `audio-design`. What they and the others decided: `threadbreak/docs/2026-12-28-stolen-sky.md`.

## THREADBREAK 7.0 (2026-12-29): one copied, one only read
- `vfx-craft` = `references/craft.md` of HoangLong256/spritefx @ e5867cc (MIT), one markdown file, read in full; the tool itself was not copied and never run. What it decided: a blast is a dark moment, a white one, bubbles hottest in the middle, fire that goes fast and smoke that stays; the first shock ring was too thick and too bright (its anti-pattern "a rim as light as the core").
- edemaistre/godot-expert-skills @ 3f3d5be was read and **not copied** (no licence): effects as separate layers, few copies of one sound at a time, film shots as cuts on a timeline.
- `performance-optimization` (first-use hitch) found that every ring of light drawn by a blow was built new and stopped the picture for about 0.1 s without a shader cache; so it had been since the first version. `design:accessibility-review`: red never means "wait" by colour alone (thorns out, a word), no more than three white flashes a second, FLASHES OFF takes the white away.
- What the others decided: `threadbreak/docs/2026-12-29-burn-his-fleet.md`.

## THREADBREAK 8.0 (2026-12-29): no skill copied
Opened for it (fourteen, from the session's log): `superpowers:brainstorming`, `superpowers:executing-plans`, `kinetic-typography`, `game-loop`, `level-design`, `gameplay-design-review`, `camera-systems`, `combat-design`, `design:ux-copy`, `review-game-trailer`, `code-review`, `webapp-testing`, `game-detail-bar`, `superpowers:verification-before-completion`. `code-review` found two real bugs. The others were held against the result. What each decided, and which were not used and why: end of `threadbreak/docs/2026-12-29-sever.md`.

## THREADBREAK 9.0 (2026-12-29): no skill copied, two only read
- Searched again (shot direction, action, 3D). Two public MIT skills were read as pages and their rules put into own words, nothing copied, nothing run: `shot-director` (https://github.com/AustinZ21/cinematic-skills) and `camera-cinematography` (https://github.com/arjun988/blender-skills): one move per shot, a person in every wide one, one screen direction, silence before the blow.
- Opened for it (seventeen, from the session's log): `superpowers:brainstorming`, `vfx-craft`, `game-feel`, `superpowers:writing-plans`, `combat-design`, `level-design`, `design:design-critique`, `superpowers:systematic-debugging`, `audio-design`, `design:accessibility-review`, `design:ux-copy`, `code-review`, `camera-systems`, `performance-optimization`, `review-game-trailer`, `webapp-testing`, `superpowers:verification-before-completion`. Of `game-detail-bar` only the two guides `3d-scenes` and `action-combat` were read.
- Not opened again, their rules from earlier versions were followed: `godot-shaders`, `godot-3d-essentials`, `game-visuals`, `kinetic-typography`, `godot-gdscript-headless-testing`, `superpowers:test-driven-development`.
- What each found: `threadbreak/docs/2026-12-29-third-side.md`, Results.

## THREADBREAK 10.0 (2026-12-29): no skill copied
Opened for it: `audio-design`, `game-asset-pipeline`, `superpowers:test-driven-development`, `review-game-trailer`, `design:design-critique`.

## THREADBREAK 11.0 (2026-12-29): four copied, for bosses and hand-to-hand fighting
All read in full before copying, markdown only, nothing executed, licence copied alongside.
- `gamedev-boss-encounter` = sekaikx/forgeskills @ cefbba0 (Apache-2.0): attacks as a table, hurt only while live, never three times the same.
- `action-combat-design` = cjdum/claude-gamedev-skills @ fcf1449 (MIT): Stand-Still-and-Mash, One-Gear and Lazy Player tests. They showed that the old check "hammering loses" was false and found a second hole (HIT and DASH blindly).
- `act-combat-design` = koisama0411/act-combat-design @ 167f804 (MIT): balance as a second bar, reward right after risk.
- `sakurai` = kociden/sakurai-skill @ bc98900 (CC-BY-4.0): stop by weight, the struck one shakes.
- MengTo/Skills and jammyfu/open-game-skills could not be added (not allowed), neither was read.
- What each decided: `threadbreak/docs/2026-12-29-blade-to-blade.md`, Results.

## THREADBREAK 12.0 (2026-12-29): two copied, for levels
Read in full before copying, markdown only, nothing executed, licence copied alongside.
- `level-design-craft` = scouten2/leveldesignskill @ 7d6d24a (MIT): one idea, the peak first and then backwards, every beat a new thought, a stranger walks through it.
- `combat-spaces` = mattstruble/skills @ c116eb7 (MIT): fights in which the place takes part (here: his shears kill his own men), the last heavy one ends the fight.
- hackertron/hackertron-gdc-skill, jdconley/game-craft-skills and MistRain-1/game-design-skill could not be added (not allowed), none was read.
- What each decided: `threadbreak/docs/2026-12-29-his-shears.md`.

## THREADBREAK 12.1 (2026-12-30): the climb
No new skill. Opened for it: `platformer` (steering locked 0.16 s after a wall kick, ground before wall before air), `level-design` (each move alone first, failure cheap: pins cost no knot), `godot-animation` (one owner a pose). Opened earlier and held against the result: `review-game-trailer` (the film looked through every 0.4 s: over the pit the cushions had left the picture), `camera-systems`, `verification-before-completion` (547 errors in SEVER's body found by running every check).

## THREADBREAK 13.0 (2026-12-30): inside the theatre
No new skill was added. Opened for this work, and what each changed: game-detail-bar with its action-combat guide (every blow its own sound and pose; one headline at a time: OFF BALANCE went away because it lay over the sign), act-combat-design (table of attacks, no attack three times), action-combat-design (a big attack leaves more than a second: LADY POINT gets dizzy), game-feel (stops per weight), superpowers:brainstorming (three ways into the theatre, one chosen), vfx-craft (what a blow leaves; no smears), game-ui-ux (signs, board, touch), superpowers:systematic-debugging (why the late pilot was hurt; a log instead of guesses), webapp-testing (the built page). Not opened again, only their text held against the result: audio-design (the trim belongs before the limiter; loudness), game-asset-pipeline (recordings only), design:design-critique, superpowers:test-driven-development, superpowers:verification-before-completion, review-game-trailer.

## THREADBREAK 14.0 (2026-12-30): the rope is the weapon
No new skill was added. Opened for this work and what each changed: combat-design and action-combat-design, chapter 3 (one verb wins because no enemy asks for another: the enemies changed, not the numbers), gameplay-design-review (each new blow answers "what does he decide", bots must use it: `tests/crowd.gd`), superpowers:systematic-debugging (2407 errors of the random presser in the duel had one cause: a stand-in without a rope), audio-design (ten new sounds, each another shape), camera-systems (the eye comes nearer in a fight, eased, as near as all fit), design:ux-copy (GRAB HIM for the thread, TAKE HIM ALONG for the swing: two things, two words). Opened earlier and held against the result: game-feel (one owner for the short stops), vfx-craft (thin strings instead of beams), review-game-trailer (the film's edges were cut off: filmed again).

## THREADBREAK 15.0 and 16.0 (2026-12-31): his plays, the flying kick, the lane
No new skill was added. Opened for this work and what each changed: level-design-craft and combat-spaces (each machine alone first; in the lane one soldier comes, the other one waits), superpowers:test-driven-development (rules and camera: the test failed first), superpowers:systematic-debugging (why the bounce, the arc and the launch on glass failed), input-systems (one decision, a press forgotten after 0.34 s, no input lost in the pause), action-combat-design and act-combat-design (two answers to every blade, recovery for a slam on nothing, blind loops counted), combat-design (own wind-up, contact and answer of the body for each blow), camera-systems (the eye goes up before him), game-feel (the pause belongs to the two alone), godot-animation (key poses), design:ux-copy and game-ui-ux (words on the buttons, one sign at a time), design:design-critique (an arrow under a sign, a banner while he is in the air: gone), review-game-trailer (the short film).

## Skills about fun (2026-12-31)
The owner asked for skills made for fun, to make THREADBREAK simpler. Added: `game-design` (https://github.com/saschb2b/skills @ f4dfa32, MIT, markdown only, nothing executed; only its `references/design`). Its test for us: the bare moment-to-moment action must be fun without any progress around it; then one verb deepened, and cut before adding. Looked at on their public pages only and not taken (general text): game-design-theory (jarrodmedrano), design-game-design-fundamentals (fcsouza), game-design-theory (pluginagentmarketplace).
