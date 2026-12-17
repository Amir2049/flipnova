# Tools and skills

The detailed record of every vendored skill (origin commit, licence, what it actually changed) is `SKILLS_LOG.md`. This file adds the tools used for the gameplay-evolution work.

## In use
| Tool | Why |
|---|---|
| MIZAN (`mizan/`: scenarios, botstats, smoke, shot) | Every new rule gets scripted scenarios on both engines, plus 4-bot statistics, before it counts as done |
| `node --test` | Render-free rule classes (`BedLogic`, `EffectSet`) |
| `.claude/skills/gameplay-design-review` (new, written for this project) | The checklist used to judge each mechanic in `GAMEPLAY_VISION.md` before building it |
| `.claude/skills/mizan-testing`, `game-detail-bar` | Existing; see `SKILLS_LOG.md` |

## Considered, not used (this phase)
- **New external skills or plugins:** none installed. The official plugin catalogue was already surveyed (see `SKILLS_LOG.md`), and nothing in it adds game-design or physics value over the local skills.
- **No new web research was done in this phase.** The design rests on the Ballistica source study (`research/ballistica-study.md`) and on measurements of our own game.
- **Unrestricted soft-body clay:** rejected on cost. Clay shaping uses per-state height profiles on a small polar mesh, with exactly matching rule discs (see `GAMEPLAY_VISION.md`).
- **Subagents:** not used. The work touched the same few files (`game.js`, `fighter.js`, `ai.js`), so parallel agents would have collided.
