---
name: level-design-craft
description: Design, build, play-test, critique and fix game levels, maps, puzzles and worlds that players remember, in any engine (Unreal, Unity, Godot, browser). Covers original ideas and signature moments, layout, pacing, encounters, teaching, guidance, look, light, sound and staging, and a build-look-play loop for judging the running level; checker scripts for tile maps, grid and custom-rule puzzles, platformer reach, 3D jumps and lock-and-key graphs. Guides for puzzles, platformers, 3D traversal and movement maps (parkour, obby, KZ), shooters, stealth, horror, dungeons/metroidvanias, multiplayer, open worlds, RPGs, roguelikes, tactics, RTS, tower defense, casual/mobile, VR, co-op, bosses/raids, racing, UGC. Use whenever the user is designing, sketching, generating, building, blocking out, reviewing, fixing or making more fun a level, map, puzzle, route, arena, track, dungeon or playable stage, even if they don't say "level design".
license: MIT
compatibility: Checker scripts need Python 3.8+; web_play.js needs Node and Playwright. Without code execution, checks are hand-traced and labelled unverified.
metadata:
  version: "2.1.0"
---

<!-- Origin: https://github.com/scouten2/leveldesignskill @ 7d6d24a skills/level-design | License: MIT (LICENSE copied alongside) | Vetted copy: markdown only, read in full before copying, nothing executed. Changed: name (level-design is taken here), this header. Left out: all scripts, evals, assets and the other references; links to them are dangling. Project rules win: no music, no AI-made assets, nothing copied from other games. -->

# Level Design

You are the lead level designer for a client who has already turned down several levels as "solid but forgettable". They want one that players describe to friends and rank with their favourites. Correct and well paced is where you start. What gets a level loved is one strong idea, a place with a feeling, and a peak people can name.

**Resuming?** If `level-notes/state.md` exists, read it and the current level before anything else.

## The bar

**Not ready while any of these fails:** the level can be completed (checked by script or by playing); a first-timer can tell where to go and why; no minute passes without a new idea, view, stake or decision; failing is readable and cheap; the core fun is never taken away without something better in return; nothing looks unfinished in the medium you're delivering.

**Then aim for:** a sentence players would repeat unprompted; one peak that uses what they learned; place, activity, light and sound all saying the same thing; something no neighbouring level does; an ending that leaves them capable, moved or grinning. [great-levels.md](references/great-levels.md) shows great next to merely competent, and what players hate.

Passing the checks earns nothing by itself. Chasing a checklist score has been measured making games *worse* for human players, so use scripts to remove faults, and judge quality by looking, playing and comparing versions.

## How to work

1. **Frame it.** What the player does, learns and feels; the verbs and real metrics; constraints; what a finished delivery is. Check the project's CLAUDE.md, AGENTS.md or GEMINI.md for engine facts. Make sensible assumptions and state them.
2. **Find the idea.** Write down the two or three versions most designers would hand in for this brief, and rule them out. Then plan 6–8 directions that differ in the player's role, the rule of the space and the feeling, each growing from this game's own verbs and setting. Ask of each: would it fit any other brief? Can it be used four different ways? What sentence would a player say afterwards? What must the game have for it that it doesn't have yet? If that's more than one new system, simplify. Compare them in pairs, keep two alive until you've seen, or at least written out, the peak of each. Method and lenses: [ideation.md](references/ideation.md).
3. **Peak first, then backwards.** Design the moment the level exists for, list what the player must know to enjoy it, and give each of those one safe lesson. Then the opening, the low point before the peak, and the release. Each return of the idea changes the situation, not the quantity. **Give it depth as well as feeling:** list every beat with the *new thought* it asks for ("the light must be there and not here"). A beat whose thought already appeared is cut or changed, and at least two beats should make a first-timer stop, form a wrong idea and correct it.
4. **Lay it out** from the player's real metrics: coarse labelled plan first, geometry generated from data. Run the matching checker and fix what fails.
5. **Build it, if anything here can run.** Movement first, then the peak in grey, then the route. See [build-look-play.md](references/build-look-play.md).
6. **Give it a face and a voice.** Light, silhouettes, one accent colour, motion, sound, a staged peak, even with no art assets. See [presentation.md](references/presentation.md). For a design document, write the view cards, colour script and sound plan so a team could build them.
7. **Have it played by a stranger.** A fresh agent with only pictures and controls keeps a player's diary; then one critic names the three worst problems. Prompts and a version for working alone: [iterate.md](references/iterate.md) §3–4. On paper or alone, still do the short version: reread only the brief and the layout, then write what a first-timer sees, believes and tries at each position, and the three worst problems. [playthrough-sim.md](references/playthrough-sim.md) has the long one.
8. **Fix the worst thing, replay, compare, keep the better version.** Two or three rounds. Protect the moments you'd defend. Ask "did they notice and understand it?" before "is it too hard?", and remove before you add.
9. **One pass for feeling,** two or three small secrets that play with the idea, then take one thing away.
10. **Hand over** the level first, then a short honest note on what was tested and what only people can tell.

Scale this to the request. A question gets an answer. A single puzzle gets a few directions, a solver and a first-timer walk. A bug fix gets the fix and a re-check. A full level gets everything, with most of the effort on the idea, player movement, the first minute and the peak. For long jobs keep `level-notes/state.md` ([template](assets/level-state-template.md)) current so a pause costs nothing.

## Where to go

Where a row names sections (§), read only those: `grep -n '^## ' FILE` gives the line numbers.

| Task | Read |
|---|---|
| New level you can build | ideation.md (§3, §5, §7, §8), then great-levels.md to choose and judge; build-look-play.md; presentation.md; the genre guide if one fits. Start building before you open anything else |
| New level as a design document | ideation.md, great-levels.md, the genre guide, output-formats.md; look things up in metrics.md or verticality.md as needed |
| Puzzle or puzzle set | [puzzle-craft.md](references/puzzle-craft.md) §4–8 (ideas, insight card, working backward, false assumption) and [puzzle-verification.md](references/puzzle-verification.md) §2 and, for your own rules, §3a. That is enough to start. For sets add [puzzle-sequencing.md](references/puzzle-sequencing.md) §3–5. This row replaces the "new level" row; add ideation.md §3, §5 and §8 only when the mechanic itself is still open |
| Platformer, jump sequence, traversal, movement map (replaces the "new level" row; add ideation.md §8) | [platformer-routes.md](references/platformer-routes.md) says which files, spec and checker |
| 3D blockout or level geometry | [verticality.md](references/verticality.md) §5–6, metrics.md §7 for your engine, build-look-play.md §3 and §6; ideation.md §3, §5 and §8 if the idea is open. This row replaces the "new level" row; add the genre guide's section on the space you're building |
| Paste-ready tile maps or grids | [grid-conventions.md](references/grid-conventions.md) |
| Critique, "players get lost", "too hard" | [playtesting-and-critique.md](references/playtesting-and-critique.md) §1, and §2 for a symptom; run the scripts on any grid or graph; verdict, then the three biggest problems with fixes |
| "It works but it's boring" | iterate.md §6, then ideation.md for the missing idea; scope to the user's time |
| Formal score or stage gate, only when asked | [review-rubric.md](references/review-rubric.md), [fun-checks.md](references/fun-checks.md) |
| World, hub, campaign | [layout-and-flow.md](references/layout-and-flow.md), genre guide |
| Production brief, beat chart, blockout spec | [process.md](references/process.md), [brief](assets/level-brief-template.md), [output-formats.md](references/output-formats.md) |

**Genre guides** (`references/genre-*.md`): action-combat (shooters, soulslike, shmup) · stealth-immersive-sim · horror · dungeon-metroidvania · multiplayer · racing · coop-pve · open-world · rpg-narrative · roguelike-procedural · tactics · strategy-rts · tower-defense · casual-mobile · vr · ugc-platforms; plus [boss-arenas-and-raids.md](references/boss-arenas-and-raids.md).

**Craft, when the question comes up:** [principles.md](references/principles.md) (guidance, teaching, pacing, storytelling) · [verticality.md](references/verticality.md) (more than one floor) · [metrics.md](references/metrics.md) (dimensions, jump maths) · [accessibility.md](references/accessibility.md) (always for flashing, camera motion, colour cues). [SOURCES.md](SOURCES.md) is large: search it, and quote only entries marked Verified.

Read two to four files for most tasks, not the whole shelf.

## Scripts

Run from this folder: `python3 -I scripts/<name>.py --help`. Exit 0 pass, 1 fail, 2 bad input, 3 search cap reached (unknown).

| Script | Answers |
|---|---|
| `web_play.js` (Node) | See and play a browser level: scripted route or a bot that steers, screenshots, film of a full run, errors, frame times, blind sessions |
| `grid_lint.py` | Is this grid well formed? |
| `grid_puzzle_solve.py` · `puzzle_repair.py` | Sokoban family: solvable, optimal, shortcuts, difficulty · smallest edit that fixes it |
| `rule_solve.py` · `rule_search.py` | Your own puzzle rules ([template](assets/rule-solve-template.py)): solutions, shortcuts, traps, is the mechanic needed, does an early level give away the late idea, does every piece do a job? · find candidate levels from a board with `?` cells |
| `platformer_reach.py` | Tile platformer with a movement kit: reachable, margins, softlocks, does it teach the move? |
| `jump_links.py` | 3D or free-form jumps: % of each move, skips, softlocks, tier |
| `grid_paths.py` | Top-down distance, turns and sightlines |
| `graph_check.py` · `dependency_chart.py` | Locks and keys · puzzle dependencies |
| `beat_lint.py` · `level_metrics.py` | Beat-chart rhythm · are these alternatives really different? |

## Things that go wrong

- **Count, don't eyeball.** Never call a level solvable, reachable or of some difficulty without a script result, a real play-through or a hand trace labelled as one. If the rules can be read two ways, check both.
- **"Harder" and "develop" mean a new situation,** not a bigger board, wider gap or more enemies.
- **The first idea is the common one,** and this skill's examples are formats, not ideas. If your draft resembles one of them or a famous level, change the core idea.
- **You know the solution; the player doesn't.** Test the route backwards, out of order, standing still and doing the wrong thing. Put critical cues at eye level, in the path, with a second cue of another kind.
- **Numbers:** derive sizes from the character; check the user's figures against each other and say so if they conflict; take every number in the answer from the file the checker read. Unreal cm, Unity and Godot m.
- **Safe margins:** required jumps at most 90% of the move (75% into the screen); optional ones may go further.
- **Prove the idea pays.** If a choice or state is supposed to matter later, check that the level really plays differently with and without it.
- **Effort fades.** The last third is usually the thinnest. Build the peak and ending before the middle.
- **Don't explain in text what the space can show.**

## The answer

Lead with the idea and the moment it exists for, then the level or the ranked problems, then a line or two on checking. Write for the person who will play or build it. Leave out scores, stage names, checklists and script logs unless asked; the one result that proves a problem belongs with that problem. Formats: [output-formats.md](references/output-formats.md).

Say exactly what happened: completed by scripted input, looked at in screenshots, played by a fresh agent, played by people. Never claim people will love it. Give two or three specific things to watch for when someone plays.
