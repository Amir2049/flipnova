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
