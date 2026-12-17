# Gameplay vision: physics clay arena fighter

## Identity in one sentence
**The arena is made of clay, and you shape it with your body.** Fights in BombSquad happen *on* a map. Ours happen *to* the map: every slam and every blast leaves the ground in a new, temporary shape that both players must read and use.

## Pillars, and how they connect
1. **Interactive clay environments** (built first: the signature system).
2. **Adaptive characters.** Temporary traits come through one effects layer (`effects.js`).
3. **Creative competitive expression.** A few verbs combine with a few clay states to give many situations.

They connect through two small vocabularies:
- **Clay states:** soft, spring, mud. Planned additions: wall, slick.
- **Effect channels:** `move`, `noRun`. Planned: `jump`, `knock`, `grip`.

Every mechanic must either change a clay state or add an effect. Nothing talks to anything directly.

## Built in this phase: CLAY SHAPING
Two rules, using existing buttons only:

| You do | The clay does | Lasts |
|---|---|---|
| **Slam:** press jump again near the top of a jump (not while already falling fast) | You dive. On landing you shove everyone within 1.9 m (stun 0.35 s), anywhere. Landing on a **clay bed** packs it into a **spring**, which launches whoever steps on it (you too). | 9 s |
| **Blast:** any bomb goes off on a bed | The bed splatters into **mud** that is 1.5× wider. Inside it you can't run, move at half input, and bombs that land in it stop dead. | 7 s |

- **Changing state.** A bed blinks for 1.5 s before it slumps back to soft. Slamming mud packs it into a spring, and blasting a spring splatters it. A bed ignores a new change for 0.8 s after the last one, so two simultaneous causes can't flicker it.
- **Bed locations.** There are 7 beds: 4 on the main island, 1 in the middle of the ring, and 1 on each islet. Positions are in `arenaLayout.json` and checked by a unit test: on ground, clear of spawns, even at mud size.

**Why it is good, by the design-review checklist:**
- **Decisions.**
  - Make a spring next to the ring to launch over the ropes.
  - Make one on an islet as an escape route.
  - Mud your opponent's path, then bomb them while they can't run.
  - Bombs stop in mud, so a mud pool becomes a bomb trap that you also have to avoid.
- **Counterplay.**
  - Every state is a big, coloured, animated shape: a bright orange pulsing dome, or a dark spread-out pool.
  - Springs launch *anyone*, so the opponent can use yours.
  - Mud is visible before you step in.
  - The slam has a tell (the dive and a whoosh) and a 0.9 s cooldown.
- **Interactions.**
  - Bombs: mud traps them, blasts create mud.
  - Ropes: a spring in the ring launches people over or into them.
  - Grabs: a thrown body landing on a spring bounces.
  - Items: springs pop crates and bombs up.
  - Effects: mud goes through `EffectSet`.
- **Agency.** Nothing changes on a timer or at random. Only players change beds.
- **Engines.** Effects bend the input, and launches and shoves set velocities, so ODE and Rapier pass the same scenarios.

**Measured in the real game** (`mizan:bots`, 4 bots, about 114 s; bots now slam near enemies and on soft beds):

| Per run | ODE | Rapier |
|---|---|---|
| slams | 21 | 29 |
| slams that hit someone | 11 | 22 |
| beds shaped | 11 | 13 |
| spring launches | 1 | 19 |
| rope bounces | 14 | 29 |
| self-falls | 1 | 0 |

Full scenario runs after the final changes: ODE 46/46, Rapier 45/46 (`crate_footing`, which already failed before this phase). Unit tests 37/37.

MIZAN scenarios on both engines:
- `clay_slam_spring`: a spring launch peaks at centre y 4.8–4.9 m.
- `clay_blast_mud`: speed in mud 1.1 m/s vs 3.8–4.0 m/s outside.
- `clay_slam_knock`: the victim moves 1.8 m.
- `clay_revert`

**Representation.** Each bed is a 9-ring × 36-segment polar mesh. Its heights morph between per-state profiles, which is localised deformation from predefined states, not soft-body simulation. The rule disc and the drawn disc share one radius, so what you see is what the rule uses.

## Verdicts on the other mechanics in the directive
Judged with `.claude/skills/gameplay-design-review`.

| # | Mechanic | Verdict | Plan |
|---|---|---|---|
| 8 | Clay physics | **Built (core)** | Next: a **wall** state (needs runtime static colliders in ODE; the wasm has no remove-geom call yet, so it has to be added and built) and a **slick** state from ice bombs |
| 5 | Multi-stage arenas | **Built in spirit**, extend | Player-driven bed states are the stage changes. Next: bridges that crumble after N slams and re-form when someone slams them again. No timers. |
| 10 | Rule breaker | **Merged into 8** | Only local rules (one bed's elasticity). Global rule flips were rejected: they take control away and confuse. |
| 7 | Adaptation | **Framework built** (`EffectSet` `adapt`, unit-tested), not yet applied | Apply to freeze and stun-lock effects once Power Theft exists. Our simpler alternatives already in place: cooldowns (slam 0.9 s) and a reshape lock (0.8 s). |
| 1 | Power theft | **Next phase** | Each wrestler gets one clay **trait**, as an effect: Relámpago *rubber* (springs launch higher, rope rebounds stronger); Titan *heavy* (a slam turns beds into mud-proof packed clay and shoves harder). A **thrown** victim drops their trait as a visible clay blob for 6 s, which anyone can pick up (you can deny it by grabbing it first). Effects compose by channel, so each pair needs no special code. |
| 9 | Awakening | Next phase, after theft | Earned by shaping beds and landing slams near enemies (contextual events, already logged). It **changes rules, not stats**, e.g. your slam makes springs on any ground for 10 s. Short: about 0.6 s squash-and-stretch, camera punch, no cinematic. |
| 2 | Evolution | Later | It needs 2–3 traits per direction to choose from. It will reuse effect tags (mobility from spring launches and rope bounces; trickery from Echo). Choices only between rounds, never in a live menu. |
| 12 | Echo | Later, promising | A recorded input and pose history (already deterministic) replays as a grey clay ghost that bots may target. No recursion: echoes cannot make echoes. |
| 3 | Custom combos | Later | Needs at least 6 traits first. A pre-match 3-slot pick of traits, plus a training island. |
| 4 | Ghost mode | Later, casual-only | A spirit that can only slam soft beds from above. No direct contact with players. One return token per match in casual mode; off in competitive. |
| 6 | Sacrifice | **Deferred** | Little value until characters have several abilities to trade. |
| 11 | Fusion | **Deferred / likely rejected** | Without online play it is two people sharing one couch character. High cost and frustration risk for the value; revisit if teams mode lands. |

## Not done, said plainly
- No network multiplayer exists. The sim is deterministic and seed-replayable, which is the prerequisite for it.
- No real-device or human playtest of clay shaping yet. All numbers above are from bots and scripts.
- Bots shape beds by chance when standing on them. They don't yet *plan* springs or mud traps.
