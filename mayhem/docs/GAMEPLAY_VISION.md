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

## Built in this phase: POWER THEFT
Every wrestler is born with one clay **trait**. A trait is an effect with modifiers on channels that other systems already read (`traits.js`).

| Trait | Who | Channels |
|---|---|---|
| **RUBBER** | El Relámpago | spring ×1.3, rope ×1.25, `slamBounce` (your slam bounces you 7.5 m/s back up) |
| **HEAVY** | Titan | slamPush ×1.5, slamRadius ×1.3, knock ×0.65 (others' slams move you less), spring ×0.85, rope ×0.85 |

**The rules.** They use existing buttons only:
1. **Grab and throw** a wrestler, and their trait pops out as a glowing blob in the trait's colour. It springs about 2 m toward the middle of the land it was on, so a throw off the edge never carries it into the void.
2. **Touch the blob** after it pops (0.35 s) and you **steal** it for 12 s. You fight with both traits, and they multiply by channel.
3. The **owner** touching it takes it back at once. Knocked-out wrestlers can't pick anything up.
4. A stolen trait **goes home** when:
   - its 12 s end;
   - the thief is eliminated;
   - the thief steals another one (one stolen trait at a time, so no stacking).
5. An untouched blob seeps home after 6 s. You can't take a trait you already have.

**Combination without pair code.** HEAVY + RUBBER is a wide, hard slam that also bounces you up for the next one; the toast calls it **BOUNCE QUAKE**. It comes out of `EffectSet.mod`, and a unit test checks it (spring 1.3 × 0.85, push 1.5, bounce flag).

**What you can read on screen.**
- The blob is a bobbing, pulsing sphere in the trait colour with a ring under it. It blinks for its last 1.5 s.
- The thief has a small orb of the stolen colour circling their head, which blinks for the last 2 s.
- Each player card shows the native trait chip (struck through and grey while lost), plus the stolen chip (dashed, pulsing, with a timer bar).
- Toasts: DROPPED / STOLE / BACK.

**Design review.**
- **Decision.** After a throw, do you chase the blob, or the victim, who is now weak and coming for it? As the victim, do you race back or stay safe? Blobs that land near bombs or mud become bait.
- **Counterplay.** Don't get grabbed (break free by mashing). Run to your blob. Knock the thief off. The thief is marked for 12 s.
- **Interactions.**
  - Grabs and throws (the trigger).
  - Clay slam (push, radius, bounce) and spring beds (launch).
  - Ropes (rebound) and bots (they chase blobs).
- **Engines.** Velocities and effects only. The bounce is applied 1/30 s after landing, because the landing kills vertical speed on the impact frame.

**Measured in the real game.**
- **Scenarios on both engines:**
  - `theft_steal`: the throw drops RUBBER and Titan walks over and steals it.
  - `theft_reclaim`: the victim walks to their own blob.
  - `theft_combo_slam`, heavy slam vs heavy+rubber slam:

    | | push | reach | rises (centre above standing) | upward speed |
    |---|---|---|---|---|
    | Rapier, heavy | 8.25 | 2.47 m | 0 m | — |
    | Rapier, heavy+rubber | 8.25 | 2.47 m | 1.33 m | 7.16 m/s |
    | ODE, heavy | 8.25 | 2.47 m | 0.46 m (the ODE spaz recoils on its own) | — |
    | ODE, heavy+rubber | 8.25 | 2.47 m | 0.80 m | 7.13 m/s |

  - `theft_timeout`: both traits at 11.5 s, home at 12.5 s.
- **Full runs:** ODE 50/50, Rapier 49/50 (`crate_footing`, an older failure).
- **Unit tests:** 44/44, including 7 for `TraitLogic`.
- **Bots** (`mizan:bots`, 4 bots, about 114 s):

  | | ODE | Rapier |
  |---|---|---|
  | traits dropped | 4 | 7 |
  | stolen | 3 | 6 |
  | lost to the void | 0 | 0 |
  | seeped home | 1 | 1 |
  | BOUNCE slams | 14 | 12 |
  | self-falls | 1 | 0 |

- **Before the inward pop:** blobs followed the thrown victim over the edge, and bots stole 0 of 5.
- **Cost:** `mizan:smoke` simMs p95, measured today on the same machine:

  | | run 1 | run 2 |
  |---|---|---|
  | last commit (before theft) | 4.1 ms | 4.8 ms |
  | with theft | 3.5 ms | 4.0 ms |

  So theft adds nothing measurable. But both are above the 1.8 ms baseline and the 2 ms target: the container is slower today. That is still open.
- **Not done:** no human playtest yet. Only two traits exist, so the "combination" is one pair. Evolution and custom combos need more traits.

## Verdicts on the other mechanics in the directive
Judged with `.claude/skills/gameplay-design-review`.

| # | Mechanic | Verdict | Plan |
|---|---|---|---|
| 8 | Clay physics | **Built (core)** | Next: a **wall** state (needs runtime static colliders in ODE; the wasm has no remove-geom call yet, so it has to be added and built) and a **slick** state from ice bombs |
| 5 | Multi-stage arenas | **Built in spirit**, extend | Player-driven bed states are the stage changes. Next: bridges that crumble after N slams and re-form when someone slams them again. No timers. |
| 10 | Rule breaker | **Merged into 8** | Only local rules (one bed's elasticity). Global rule flips were rejected: they take control away and confuse. |
| 7 | Adaptation | **Framework built** (`EffectSet` `adapt`, unit-tested), not yet applied | Apply to freeze and stun-lock effects once Power Theft exists. Our simpler alternatives already in place: cooldowns (slam 0.9 s) and a reshape lock (0.8 s). |
| 1 | Power theft | **Built** (see above) | Next: more traits (e.g. STICKY: you cling to ropes; SLICK: mud doesn't slow you), so that combinations become a real space. |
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
