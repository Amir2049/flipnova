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

## Ported from Ballistica: game modes and the rest of the hit rules
Source (MIT): `bascenev1lib/game/deathmatch.py`, `kingofthehill.py`, `meteorshower.py`, `actor/spaz.py` (HitMessage), `bascenev1/_gameutils.py` (show_damage_count). Rules live in `src/game/modes.js` (render-free, unit-tested); the lobby has a MODE button.

| Mode | Rule (as in the source) | Our changes |
|---|---|---|
| Deathmatch | 5 kills to win in free-for-all; a kill +1; killing yourself −1, never below 0; respawn 3 s for a team of one | Time limit is our round timer (120 s); a tie at the top is a draw |
| King of the Ring | Hold the flag region alone for 30 s, ticks once a second; contested stops the clock; dead or knocked-out players don't count | The hill is the ring mat (radius 1.8 m); no announcer voices (none licensed), a tick sound and a banner for the last 10 s |
| Meteor Shower | No punch, bomb or grab; clusters of 1–2 bombs 0.1 s apart from y 11; interval starts at 2 s, ×0.9 every 5 s (3+ players) or 2.5 s; last one alive; survivors +50 | The landing point is chosen inside our island and the sideways speed is halved (our island is wider than the original box) |

Hit rules added (spaz.py): damage count `-X%` in red for punch hits of 350+ (grey when it was the last hit), drifting along the punch; three punch-sound tiers (≥500, ≥100, below 100) and the extra sound for gloves; an impact that would kill leaves 10 hp unless it is 200+ over; any damage sets off a curse after 0.05 s.

Evidence (all from the real game):
- `tests/modes.test.mjs`: 6 tests. `npm test` 50/50.
- MIZAN scenarios: `mode_deathmatch` (score 1:0, respawn after 3.02 s, own goal back to 0), `mode_koth` (26 s left after 4 s alone, contested freezes the clock), `mode_meteor` (0 punches and 0 bombs from the player, 10–12 meteors in 14 s, meteor time 1.18 s), `curse_any_damage`, `impact_soften` (150 hp − 250 → 10 hp), `damage_count` (with gloves: a 477-hp punch showed `-47%`). ODE 56/56; Rapier 55/56 (crate_footing, failing before this change).
- `node mizan/modematch.mjs --ode 1 --seed 5`, one round each with 4 bots:
  - Elimination: 33.9 s, 6 eliminations.
  - Deathmatch: 95.1 s, P3 won 5–4–4–1, 14 eliminations.
  - King of the Ring: went to time (121 s), held alone 41 s and contested 42 s; P2 won on 14 s held.
  - Meteor: 62.9 s, 67 meteors, P1 survived.
  - Seed 3: the Deathmatch went to time and was a draw (4–4–3–4); the King of the Ring went to time and P1 won on 17 s held. 0 console errors.
- `mizan:bots` (Elimination, seed 3): 0.7 self-falls per minute. This is within the earlier range of 0–0.7 per minute, but bot runs are noisy.
- **Weak points:**
  - King of the Ring rounds with 4 bots usually go to time, because the bots crowd the ring.
  - Deathmatch at 5 kills often hits the 120 s limit when 4 bots play. Kills to win may need to be lower for 4 players.
  - The lobby on a phone was already crowded, so the mode hint is hidden there; the round banner shows it instead.

## Ported from Ballistica: every other game mode, each on its own map
Source: `bascenev1lib/game/*.py` and `actor/spazbot.py` (MIT). The rules were read from the Python and rewritten by hand. They are render-free classes: `modesObjective.js` and `modesCoop.js`, listed in `modeCatalog.js`. The game-side `modeWorld.js` gives them flags, the puck, the ball, eggs, targets, painted regions and goals, and a pool of co-op bots.

**Maps.** `tools/maps/make_maps.mjs` writes one layout per mode to `src/game/maps/<id>.json`, checking every spawn, flag and goal against the real ground shape. `tools/blender/build_maps.py` builds each map's lands and bridges with the arena's own Blender code at about a third of its face count (17 GLBs, 13 MB in total). The game clones trees, rocks, the ring and the sky from `arena.glb`, so the maps share one look. Bots now route over bridges (`ArenaShape.route`). Before this, they stopped at a bridge mouth and never reached the far islet.

| Mode | Map | Rules kept from the source |
|---|---|---|
| Keep Away | clover (4 islets) | 30 s hold, ticks every 1 s; a loose flag goes home after 20 s |
| Chosen One | crown | touching the flag makes you chosen and gives you gloves; your killer takes over; if you kill yourself the flag returns |
| Capture the Flag | forts (two islet bases) | score to win 3; touch-return time 0; idle return after 30 s; you can't pick up your own flag; you score only while your own flag is home |
| Assault | strip | touching the enemy base scores 1 and sends your whole team back to start; score to win 3 |
| Conquest | corners | flag *i* starts as team *i*'s; a touch converts it; a team with no flags can't respawn; holding all flags wins |
| Hockey | rink | punch the puck into their goal; score to win 1; no bombs or pick-ups; the puck dies 1 s after a goal and a new one comes 3 s later |
| Football | gridiron | carrying the ball into their end zone scores 7; score to win 21 |
| Egg Hunt | meadow | 60 s; an egg every 0.25 s up to max_eggs, which grows by 1, then 0.5, then 0.3 |
| Race | loop (4 islets, long bridges) | 3 laps; regions in order; skipping more than 2 regions kills you; bombs land 3 regions ahead of the leader; land mines |
| Target Practice | range | 60 s; 3 targets; rings r1 0.45 / r2 1.1 / r3 2.0 with fudge 0.15; points 10 + min(20, 2×streak), then 4, then 2; impact bombs; no punching |
| Onslaught | bastion | the Training preset's 6 waves; bots placed by angle (`add_bot_at_angle`); spawn time 3.973 s in wave 1 and 2.648 s after; dead players return at a later wave; time bonus |
| Last Stand | hill | the 12-class SpawnInfo weight table (spawnrate / increase / dincrease); the spawn point farthest from the players; the gap shrinks 2 % per spawn |
| Ninja Fight | dojo | Charger bots at 1, 2, 3 and 4 s (plus 5 and 6 s with more players); scored on time |
| Runaround | road (3 paths) | 10 lives; walk speed by class (Bomber 0.48 … Charger 1.0); the first five waves of the 'pro' preset; a lives bonus of 30 per life left |

**Departures, said plainly:**
- At most 8 bots stand at once. ODE holds 16 spazzes and has no remove call, so co-op bots are pooled Fighters. Last Stand has no cap in the original.
- Ballistica's bot characters are not ours. Each class is worn by one of our wrestlers (Bomber → Doble, Brawler → Titan, Trigger → Relámpago, Charger → Casco, Sticky/Explodey → Sonrisa). The ring colour shows the class tier: lite, normal or pro.
- Two teams always split by slot (blue, red). Friendly fire is on, as in spaz.py, which has no team filter.
- The flag, puck and ball are Rapier bodies. On the ODE engine, wrestlers push them through their kinematic proxy, so the push is one way.
- Target Practice bots throw from about 5 m with a full stick. They often catch themselves in their own impact blasts (9 self-kills in the ODE run).

**Measured:** one round of each mode with 4 bots, `mizan/modematch.mjs` (cap 150 s).
- `npm test` 63/63, including 13 new tests for the ported rules.
- Scenarios:
  - ODE 56/56.
  - Rapier 54/56: crate_footing failed before this work too. ice_freezes is borderline: it failed once, then passed twice on rerun.
- 0 console errors in either run.
- `mizan:bots` (Elimination, ODE, seed 3): 0.7 self-falls per minute, unchanged.

| Mode | ODE, seed 5 | Rapier, seed 3 |
|---|---|---|
| Keep Away | P2 won, 121 s | P3 won, 37 s |
| Chosen One | P3 won, 32 s | P2 won, 101 s |
| CTF | **1–1 draw at time** | **0–0 draw at time** |
| Assault | blue 3–1, 27 s | red 3–1, 25 s |
| Conquest | blue 4–0, 36 s | blue 4–0, 43 s |
| Hockey | blue 1–0, 39 s | red 1–0, 56 s |
| Football | red 21–14, 65 s | blue 21–7, 36 s |
| Egg Hunt | P4 won, 60 s | P4 won, 60 s |
| Race | P2 won, 75 s; 13 self-falls | P3 won, 102 s; **30 self-falls** |
| Target Practice | P1 won, 67 s | P3 won, 67 s |
| Onslaught | lost in wave 2, score 106 | lost, score 94 |
| Last Stand | all down at 26 s, score 15 | all down at 24 s, score 20 |
| Ninja Fight | won, 86 s | won, 28 s |
| Runaround | still going at the 150 s cap | still going at the 150 s cap |

**Weak points:**
- CTF with bots ends in a draw: carriers walk at about 2.2 m/s and get knocked down on the bridges.
- Race bots fall off the long bridges a lot, on Rapier especially.
- Co-op with 4 bot players is hard. They throw their own teammates and die early in Onslaught and Last Stand.
- Assault and Conquest rounds are short (25–45 s).
- No human playtest of any of these modes yet.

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

## Kiln Jars (our own side surprise) and world looks
- **Kiln Jar** (`src/game/kiln.js`): a clay jar with a gold band and a sculpted "?" drops near the fight every 14 to 22 s (the first at 9 s), in modes that allow power-ups. Walk into it to crack it open. The five Kiln Gifts each have their own verb:
  - CLAY GIANT: half the knockback, a bit slower, for 10 s.
  - ROCKET LEGS: ×1.45 move for 8 s.
  - SHRINK RAY: the nearest rival takes double knockback for 8 s.
  - MUD STORM: rivals slowed and unable to run for 4 s.
  - BOOBY KILN: the jar is a bomb.
  - Gifts act only through effect channels (`size`, `knock`, `move`, `noRun`, `trail`). `takeHit` scales knockback by `knock`, so ODE and Rapier behave the same. Bots walk to a jar within 8 m.
  - Measured with `mizan/kilnprobe.mjs` (elimination, gran, seed 3, 70 s): 4 drops, 4 opened (trap, shrink, shrink, giant), 0 console errors.
- **Worlds** (`src/game/worlds.js`): Meadow, Frost Peaks, Sun Dunes, Lava Forge and Candy Clay. Each one sets the clay ground colours, a light and sky preset, a colour grade, a glow strength, a glowing floor below the islands and falling ambience.
  - The glow is a 16-tap pass in the finish shader. UnrealBloomPass turned the whole frame white in this composer chain, so it was dropped.
  - Still open: the background islands and trees stay meadow-green in every world.
- **World set dressing** (`tools/blender/build_world_props.py` → `public/models/world_props.glb`, `npm run build:worldprops`): 8 clay props sculpted from lumps in Blender with baked vertex AO. Frost has ice_crystal and snow_rock, Dunes has cactus and mesa, Lava has basalt and magma_rock, Candy has gumdrop and lollipop.
  - Small copies sit on the island rims and have no colliders, the same as the grass tufts.
  - Large copies (3 to 6.5×) rise from the floor below, in a ring outside every island and bridge.
  - The floor is an animated shader: domain-warped fbm with bright veins, so you get lava crust, ice sheets, sand ripples or syrup.
  - The background diorama (far isles, mountains, peaks, clouds, pines) gets the world's own clay colours. Lava, for example, turns the snow peaks into glowing volcano tops.

## Balloon Brawl and Gem Rush (our own mini games, built from party-game research)
- **The principles used:** short rounds, simple controls (no new buttons), a way for the losing player to come back, and a surprise late in the round.
- **Balloon Brawl** (map gridiron, candy world):
  - Each wrestler has 3 clay balloons trailing on springs. They stretch along the tug, and their strings track the fighter.
  - Any rival hit (punch, throw, blast) pops one, with a 0.8 s cooldown between pops. Falling off also costs one.
  - At 0 balloons you're out. Last one flying wins; at 75 s, the most balloons wins.
  - Comeback: whoever has the fewest balloons gets ×1.15 move (UNDERDOG).
  - modematch seed 3: 30.9 s, 8 pops plus 3 knocked out, P3 won, 0 console errors.
- **Gem Rush** (map dojo, lava world):
  - A geyser spits gems in arcs every 0.5 s; they bounce and settle, and you walk over them to take them.
  - Get hit by a rival and half your gems burst out for anyone to grab, so the leader becomes everyone's target. Falling off loses half.
  - The last 15 s are GOLD RUSH: gold gems are worth 2 and come twice as fast. Collected gems fly into the collector.
  - modematch seed 3: 60.6 s, final gems 39/43/11/20, 4 spills, gold rush fired, 0 console errors.
- Rules are render-free and unit-tested (`tests/partyModes.test.mjs`). Visuals live in `src/game/partyFx.js`. Fighters report hits through `rules.onHit`.

## Meltdown and Rolling Pin (gameplay-design-review applied)
- **Meltdown** (map pan, lava world): the floor heats up after 3 s.
  - A tile cracks under anyone who lingers 0.22 s, so walking cracks it and sprinting doesn't. It turns to lava 2.6 s after that, and the lava stays.
  - Bombs crack every tile within 1.7 m.
  - Lava sizzles for 0.35 s (enough time to hop off), then you're out. From 35 s on, the rim starts cracking too. Last one standing wins.
  - Review answers:
    - Verb: move (sprint versus walk) and jump.
    - Read: dark tiles with glowing seams, then orange pools with a crust.
    - Decision: hold your ground or go after a rival over cracked clay.
    - Counterplay: you see the crack before the lava.
    - Interactions: bombs, punches and grabs (push people onto lava), Kiln Jars.
    - Agency: players cause every crack except the late rim.
    - Engines: rules only, using `kill`.
  - Visuals: `modeWorld.tileGrid`, which instances procedural canvas textures. The instanced meshes are never culled, because their bounds start empty.
  - Measured with modematch (4 bots): Rapier seed 3 lasted 22.1 s, Rapier seed 5 lasted 12.4 s, ODE seed 3 lasted 12.3 s. 0 console errors.
  - Bots still die quickly, often by sprinting off the rim, so human rounds should run longer. Not hand-tested yet.
- **Rolling Pin** (map rink, frost world): a launch pad sits at each end of the island.
  - Stand on a pad and a giant clay pin rolls across the island (2.6 s cooldown, at most 2 pins at once, speed rising from 4 to 8 m/s).
  - It flattens anyone on the ground into a pancake (a squash with a wobble, then KO). The baker is safe from their own pin.
  - If nobody launches for 7 s, a pin rolls on its own after a 1.2 s warning. 3 lives each.
  - Review answers:
    - Verb: jump, or take the pad.
    - Read: a huge pin with a dust trail.
    - Decision: hold the pad (you're exposed at the edge) or stay central and jump.
    - Counterplay: jump, or punch the baker off the pad.
    - Agency: the pins come from players. The idle auto-roll is telegraphed.
  - The hitbox is forgiving: you're safe once your body is 0.24 m up.
  - modematch Rapier seed 3: 27.8 s, 5 pins, 8 flattened. ODE seed 3: 19.4 s, 4 pins, 11 flattened.
  - The bots' jump timing is weak, so they get flattened often.

## Bot training (mizan/train_bots.mjs)
- What it is: an evolutionary search over each mini game's bot parameters (`BOT_TUNE` in `modesClay.js`), scored in real headless rounds (4 bots, skill 0.8, Rapier, seeds 3/5/7, 10 sets per generation, 4 generations, 25 sets per game). It is honest parameter optimisation on the real physics, not a neural network. `globalThis.__botTune` overrides the values while training. Reports go to `out/train/`.
- Meltdown bots got a real planner instead of random sampling, the way trail games are played well:
  - BFS over the tile grid gives a distance transform (steps to the nearest hot or rim tile).
  - A Voronoi split (my BFS steps against the nearest rival's) marks territory I reach first.
  - The bot walks the BFS path toward the best-scoring reachable tile, so it never crosses lava.
  - The weights (`wSafe`, `wOwn`, `wDist`), reach, margins and speeds are trained.
- First run, scored only on its own 3 seeds: +60% on Meltdown, but about +1% on 4 unseen seeds. The search had picked noise, because one round can last anywhere from 9 to 23 s depending on the seed. The trainer now searches on 6 seeds (3, 5, 7, 9, 21, 23) and checks the top 3 sets on 4 validation seeds it never sees (11, 13, 17, 19). A set is accepted only if it beats the current one there.
- Validated results (Rapier):
  - Meltdown: 15.2 s → 19.4 s on unseen seeds (+28%), accepted. An earlier unseen-seed check on ODE went from 10.8 s to 17.4 s.
  - Rolling Pin: fitness (pins + 1) / (flats + 1) + t/90 went from 0.83 to 1.16 on unseen seeds, accepted. An earlier unseen-seed run was neutral (0.90 against 0.88), so treat this gain as small and uncertain.
  - Mat Rush: no set beat the current one on validation, so it was kept.
- Mistake caught: the first Mat Rush fitness counted rushes, and the search gamed it. Its "best" set never claimed mats, so the stamp kept missing (10 misses in a 90 s round). The fitness is now rushes that took one fighter per stamp, minus misses.
- Caveat: a seed doesn't fully fix a round, because state carries over between rounds in one page. So the validation itself is noisy at 4 seeds.
- Bot level (Settings): Easy 0.35, Normal 0.6, Hard 0.8, Expert 1.0, saved with the feel settings. Easy bots decide up to 1.4× slower and Expert bots 1.25× faster. Normal and Hard keep the base rate and differ in punchiness and clay-bed use.

## Mat Rush (gameplay-design-review applied)
- How it plays (map meadow):
  - Everyone roams and brawls for 3.5–6 s.
  - Then clay mats spring out of the floor, one fewer than the fighters still in.
  - A mat belongs to whoever steps on it first. It stays theirs until they're 0.35 m past its rim, so your own punch lunge doesn't bump you off.
  - After 4 s a giant clay stamp drops on everyone without a mat. If nobody holds a mat, the stamp misses and the mats rise again.
  - Falls just respawn; only the stamp knocks you out. Last one standing wins.
- Review answers:
  - Verb: move, punch, grab.
  - Read: mats spring up with a wobble, a yellow fuse ring closes around each one and flashes red at the end, and a claimed mat takes the owner's colour.
  - Decision: run for the far free mat, or knock someone off a near one.
  - Counterplay: hold the centre of your mat and punch whoever comes close.
  - Interactions: punches and grabs move owners, Kiln Jar gifts (shrink, mud, rocket) change who gets there, and bombs.
  - Agency: mat spots are random, but players decide who stands on them.
  - Engines: rules only (positions).
- Bots: free mats are shared out by a greedy global assignment (closest fighter–mat pair first), so bots don't pile onto one mat. Bots left without a mat go after the nearest owner.
- Mats never rise on the map's clay beds, because they look alike.
- Not yet hand-tested. Sounds are reused (`bounce_pad`, `powerup_spawn`, `powerup_pickup`, `land_heavy`); there's no dedicated bell sound.

## Trailer (mizan/trailer.mjs)
- Cut like a party-game trailer:
  - Hook: the Mat Rush stamp coming down.
  - The real title screen, with the menu hidden and the logo centred.
  - A fast montage of 9 mini games, about 3 s each, each with a caption and a one-line rule.
  - An end card on the title screen: "27 GAME MODES · 5 WORLDS" and "up to 4 players · one couch · total clay mayhem".
- Every shot is a real round played by bots (skill 0.85). It's captured frame by frame at 30 fps with the game's own camera, and the sound is the game's own SFX log re-rendered.
- No music, no generated imagery, no staging: the script only waits for the moment, such as the first pin rolling.
- Captions are page text in Lilita One, animated per frame. They sit bottom-right during play because the kill feed is bottom-left.
- Outputs: `out/trailer/ProjectMayhem_trailer.mp4` (16:9) and `_9x16.mp4`. The 9:16 version is the full frame over a blurred copy, for Reels, TikTok and Shorts.

## Motion-graphics ad (mizan/ad.mjs)
- v3 is a 31.4 s ad in eight scenes. It was rebuilt after a frame-by-frame audit of v2, which found these problems:
  - All the gameplay was the wide game camera, with wrestlers about 15 px tall.
  - It opened with 2.4 s of text before any game.
  - About 0.15 s (4–5 frames) of solid colour sat at most cuts.
  - Some shots were nearly still: Clay Sumo and Balloon Brawl had a mean frame-to-frame change of 3–6 against 7–16 for the rest.
  - A static "5 WORLDS" card of coloured dots.
  - A drift zoom that jumped every 1.67 s.
- The eight scenes:
  1. Cold open: gameplay from the first frame, close on an Elimination fight. It freezes on a real explosion at 0.77 s ("BAM!"), then "4 FRIENDS / 1 COUCH / ZERO MERCY" slam over the footage. If the Elimination take has no hit to freeze on in a cut-free window, the cold open takes the montage take with the best one.
  2. The logo builds letter by letter, then the camera zooms through it.
  3. "PICK YOUR WRESTLER": the five wrestlers rise on skewed comic panels with name plates.
  4. Eight mini games, 1.7 s each, filmed close: Mat Rush, Meltdown, Gem Rush, Rolling Pin, Deathmatch, Hot Clay, Paint Clay, Ninja Fight. The footage is on screen from the cut. A goo or whip wipe covers the screen for 1–2 frames, an ink splat for 3–4. The four beats with the strongest hit freeze on it.
  5. "27 GAME MODES": four more modes, live and labelled (Meteor Shower, Football, Capture the Flag, King of the Ring). `MODE_KEYS` has 27.
  6. VS clash: Titan against El Relámpago mid-punch. After the VS slam the two keep closing in, so the card never sits still.
  7. "5 CLAY WORLDS": five strips of live footage, one per world (Clay Meadow, Frost Peaks, Sun Dunes, Lava Forge, Candy Clay), each from a round on a map of that world.
  8. The end card, with Sonrisa and Casco.
- Footage: `node mizan/adtakes.mjs` films real bot rounds with an action camera, after the game's own frame, so the round is unchanged.
  - The camera aims at the last hit (victim and attacker), otherwise at the closest pair, about 7–13 m wide.
  - A jump of more than 7 m is a cut, and shots avoid cuts.
  - It keeps every frame, the round's sound, and its sound-event log (`out/ad/takes/`).
  - It renders at about 1.2 s a frame on SwiftShader, so 13 takes of 8 s take about 75 minutes, or 25 in three parallel processes (`--only`).
  - It also saves every voice as played (variant, rate, gain, pan, cut-off), so a take's sound can be re-rendered later without filming it again.
  - `--seed` and `--out` film alternatives aside. Elimination and Paint Clay in the current cut are seed-11 takes: at seed 7 the Elimination take had no hit in a cut-free cold-open window, and the Paint take hardly moved.
- Shot picking: `ad.mjs` scores each window by the real sound events in it (heavy punches and explosions 3, punches and balloon pops 2, and so on).
  - It adds the on-screen motion: the window's mean luma change between frames, plus its stillest third of a second, so a window with a dead stretch loses. Motion is measured from the take's own frames at 96×54 and cached in `out/ad/takes/<mode>.motion.json`.
  - Clay Sumo, Hockey and Balloon Brawl were filmed and dropped for being too still. Ninja Fight (the most motion of any take) and Deathmatch replaced them.
  - A freeze lands exactly on a real hit's frame (punch, heavy punch, explosion, knockout, balloon pop or stamp).
  - `out/ad/shots.json` logs every pick.
  - During a freeze the shot's sound pauses and a heavy hit plays.
- The wrestlers are real in-game renders from `node mizan/heroes.mjs`: the game's model, posed by its own animator, re-lit on transparency. Poses that show a wrestler's back aren't used.
- Camera punches only land on the three biggest slams (ZERO MERCY, VS, the end card).
- Sound: the shots' own game audio plus game SFX on the beats (138 cues), with no music. It goes through two-pass EBU R128 normalisation to −15 LUFS with a −2.5 dBTP ceiling, because AAC encoding added up to 1.6 dB on the hits. Measured on the final mp4: −15.5 LUFS integrated, true peak −1.4 dBTP.
- Footsteps (2026-12-18): the takes were filmed again after the game's footstep fix (see the next section). The old takes had 21–115 footsteps a second; the new ones have 4–16. The quietest tenth of the ad's 100 ms windows, the bed under the action, went from −29.8 to −35.7 dBFS.
- Every frame comes from `render(t)` and is screenshotted. `--stills 0.6,8.2` renders only those frames to `out/ad/stills/`.
- The 9:16 cut is still the 16:9 frame over a blurred fill. A native vertical layout is not done yet.
- The Remotion skill was looked at but not installed. It needs the Remotion npm runtime, which downloads its own Chrome and has a company licence. Its approach (springs, interpolation, scenes as functions of time) is what `render(t)` does.

## Footsteps (2026-12-18)
- The complaint: the footsteps were far too much, a constant clatter under everything.
- The cause: a footstep played on every half turn of the gait circle. That circle is BombSquad's run (`spaz_pose.cc`) and turns fast, so each running wrestler made 10–18 steps a second. With 4–10 wrestlers a round had 30–115 a second, and 4 voices were always busy.
- The fix:
  - `fighter.js` still puts a step on a foot plant, but only once a running cadence has passed since the last one (0.28 s at full speed, 0.42 s slow): at most about 3.5 steps a second per wrestler.
  - The manifest's footstep is quieter (volume 0.22 → 0.16), fades out by 16 m from the action (`range`, `minGain`), and has 2 voices. With `steal: 'quietest'`, a new step only replaces a quieter one, otherwise it's dropped, so the near steps are the ones heard.
  - A voice now counts as playing until its sound has played out on the game's audio clock, not until the browser's `onended`, which can't fire while the sim runs ahead of real time (MIZAN, recordings).
  - Sound variety (variant, pitch jitter, `chance`) draws from its own seeded RNG. It used to draw from the gameplay RNG, so the number of sounds played, or a browser without WebAudio, changed how a round played.
- Measured with `npm run mizan:footsteps` (real 4-bot rounds, 8 s each, offline re-render of the round's own sound log):

  | | before | after |
  |---|---|---|
  | footsteps heard per second | 29–86 | 5.6–9.9 |
  | footsteps under everything else (integrated) | 12–19 LU | 22–28 LU |
  | 100 ms windows where footsteps are the loudest sound | 5–11 % | 3–4 % (the quiet gaps) |

## Combo, signature moves, taunts (2026-12-22)
Asked for by the player: "teach them animation, hitting, lots of facial expressions". Code: `signature.js` (rules and the thirteen moves), `moves.js` (each fighter's stance, run, idles, taunt, win and lose), `expressions.js` (41 faces), `dangle.js` (loose clay), `emotes.js` (signs off the head).

| You do | What happens |
|---|---|
| **Three punches that land in a row** | Hands alternate, you step in after them, and the third is the fighter's own finisher (uppercut, hook, hammer, backfist or headbutt): 60 ms more wind-up, 1.6x damage, a 0.6 s knock-down. The next punch must come within 0.65 s. The first two keep Ballistica's numbers. |
| **Keep holding PUNCH** (ring glowing, bar full) | Wind-up of at least 0.35 s, stronger up to 0.9 s, at 40 % speed. Let go to fire. A hit cancels it. 7 s wait, 2.5 s at the start of a life. |
| **TAUNT** (T / O / LB / touch button) | The fighter's own act. Finished undisturbed, it takes 3 s off the wait. Moving or being hit breaks it. |

A punch pressed up to 0.18 s before the arm is back now counts, once. Before, it was lost: found because the second punch of a combo never came out.

| Fighter | Signature | Verb | Answer |
|---|---|---|---|
| Titan | Thunderclap | pushes a cone, bombs too | stay out of the front |
| Rayo | Flying Crossbody | leaps; a miss leaves him flat 0.55 s | step aside |
| Cacto | Spine Burst | all round, short | keep 3 m away |
| Yeti | Snowball | rolls, grows, slows | side-step it early, while it is small |
| Tornillo | Rocket Fist | straight line, long | get off the line |
| Hueso | Bonerang | hits out and back; a catch gives 2 s back | watch your back |
| Croco | Tail Sweep | a full turn, knocks down | jump, or stay out |
| Gallo | Peck Flurry | seven pecks, the last knocks down | leave sideways |
| Hongo | Spore Cloud | reverses your stick inside | walk the wrong way on purpose |
| Pulpo | Tentacle Yank | pulls a fighter or an item in | get off the line |
| Buzo | Big Bubble | floats you away | mash; or have a friend hit you |
| Faraon | Sand Dive | digs, comes up under you | the mound stops 0.2 s before he does |
| Calabaza | Fire Breath | burning people cannot stand still; lights bomb fuses | get behind him |

**Checklist.** Read: shape and motion say it (ring swells, body winds up), the HUD bar only repeats it. Interactions: bombs, crates, clay beds, power theft, effects (snow puts fire out and the other way round). Engines: only velocities, `takeHit` and effects, so ODE and Rapier play it the same.

**Measured in the game**
- Scenarios for every move, the combo, cancelling, taunting, mashing out of the bubble, catching the bone and lighting a bomb pass on ODE and on Rapier.
- Bots (three 90 s runs, all thirteen fighters, ODE): every signature is used, 11 finishers landed, self-falls 0 to 0.7 a minute (the range before was 0 to 0.7).
- Sim time, same machine, one after the other, four bots: 2.38 ms average, p95 4.0 (before this change 3.03 and 6.7). Not slower, but over the 2 ms p95 target on this machine, as it was before.
- `hand_steady_run` failed on the new runs: arms swung at the legs' rate and shook. Arm swing is now capped at about two swings a second.
- Not done: nobody has played it by hand, or on a phone or a real GPU. The numbers for damage and waits are a first guess.

## Fun pass: ghosts, twists, the crown, replays (2026-12-22)
Asked for by the player: "how can the game be fun? Make it much, much more fun". First measured with `mizan/fun.mjs` (bots, skill 0.7, ODE, normal rules), then built against what it showed: a knocked-out player sat and watched for most of a round, and one mini game was broken. Code: `ghosts.js`, `twists.js`, `hype.js`, `replay.js`.

| What | Rule | Why / answer |
|---|---|---|
| **Ghosts** | Out for the round? After 0.9 s you fly over it: stick to fly, any button drops a clay pie (every 1.15 s). A pie does no damage; it shoves the way you were flying and slows for 1.1 s. Four hits bring you back with one life, once a round (Elimination, Sumo, Hot Clay). Elsewhere you only haunt. Not in co-op. | Nobody waits. Answer: watch the ring on the ground, stay off the edge. A pie also puts out fire and nudges bombs. |
| **Twists** | From round 2, whoever has the fewest stars picks 1 of 3 cards; the whole round is played by it. Moon Clay, All Giants, All Tiny, Turbo Feet, Showtime, Stolen Moves, Glass Jaws, Bomb Party, Bomb Rain. Never the same one twice running, never one the mode has no use for. | Catch-up as a choice, and the rule is the same for all. Can be switched off in Settings. |
| **Hype and the crown** | Each knock-out gets at most one headline (first, double, triple, revenge, by a thread, from beyond, own goal…). Three in a row puts a crown on you. Knocking the crown out: signature ready, 300 hp back. | The leader has a price on his head. |
| **Replay** | The blow that ended the round, on the real models, slow, from the side, 3.4 s. Any button skips it. The simulation stands still. | The best moment is seen by everyone. Can be switched off. |
| **Sudden death** | Elimination, after 45 s: damage x2, knock x1.5, no more comebacks. | Ghosts made rounds longer; this ends them. |
| **Awards** | The last screen gives everyone one award from what they really did. | Losing is funny too. |

**Found and fixed on the way**
- Freeze Tag: 60 s with not one freeze. Bots looked ahead over the edge of a bridge, turned for home and danced in the middle for ever, on every map with bridges. They now walk along the planks. Runners standing on a small island did not flee at all. And falling off counted as being caught.
- After a champion was crowned, a new round started behind the results screen; in a party every map was built twice.
- Bots carrying someone could push into a mushroom for ever; they go round it now.
- Ice bombs froze you for 5 s with nothing to do: mashing now breaks out in about 1.6 s.
- Paint the Clay: bombs and knock-outs splash the colour of whoever did it. Hot Clay's fuse is 7 to 13 s (was 10 to 18). The party plays its ten games in a new order each time.

**Measured (bots, same seeds, before → after)**

| | waiting a round | mean length | longest quiet gap |
|---|---|---|---|
| Elimination, titan gallo buzo yeti, 5 rounds | 26.4 s → 2.4 s | 46.1 s → 50.2 s | 9.1 s → 8.0 s |
| Elimination, cacto robot hueso croco, 5 rounds | 40.1 s → 2.6 s | 59.2 s → 64.7 s | 9.7 s → 9.1 s |
| Party, 10 rounds | 16.6 s → 1.3 s | 38.1 s → 40.9 s | 15.3 s → 8.9 s |

One of those ten Elimination rounds still ran 123 s with a quiet gap of 20.9 s; Gem Rush still has gaps of 18 s in this count. Sim time with four bots, measured alone: 2.52 ms average, p95 4.2 (2.38 and 4.0 before), still over the 2 ms target on this machine. Scenarios: 84 of 84 on ODE, 83 of 84 on Rapier (`crate_footing`, failing since before).

"Waiting" is the time all knocked-out players together had nothing to control. The quiet gap counts more kinds of events after than before (mini-game events were added to the list), so only its Elimination rows compare like with like. "Fun" itself is not a thing bots can measure: nobody has played this by hand yet, or on a phone or a real GPU.

## The ledge, and hits you can read (2026-12-22)
Asked for by the player: "what makes it fun? Search for it, build it, mind the small details". What the search said: in Gang Beasts the best moments are hanging off a ledge and dragging somebody down, and its weak point is that you rarely know why somebody went limp ([PC Gamer](https://www.pcgamer.com/gang-beasts-review)); TowerFall added trails because people could not follow who went where, and layers its moves on the same few buttons ([Game Developer](https://www.gamedeveloper.com/design/the-magic-of-i-towerfall-i-depth-simplicity-community)); a comeback should be an opening you play for, not a present ([CritPoints](https://critpoints.net/2017/04/01/comeback-mechanics-2/)). Here, crossing the rim was simply death. Code: `ledge.js`.

| Question | Answer |
|---|---|
| Verb | Same buttons. Fall awake: hands catch the rim within 0.95 m, 1.8 m if you push the stick back toward the land. Hanging: JUMP or stick inward climbs (0.5 s), PUNCH or GRAB pulls down whoever stands within 1.3 m, stick sideways shuffles along. |
| Read | Two hands on the rim, legs pedalling, a ring over the head that empties green to red, clay crumbs, one hand coming off when tired. |
| Decision | Climb now and be safe, or hang still and wait for the greedy one? Above: go and finish him, or keep out of reach? |
| Counterplay | A punch on the fingers costs 1.5 s of grip and stops a climb; a jump on them is the end. Against the pull: do not stand over him; it has a 0.16 s wind-up. |
| Limits | Grip lasts 3.4 s, then 2.2, then 1.3 in one life, and no fourth time. Knocked out, stunned, frozen or in a bubble: no catch. A bomb or a signature takes you off. |
| Interactions | Ghost pies cost 1 s of grip; ice; bombs; throws; the crown; headlines ("DRAGGED DOWN!", "MIND YOUR FINGERS!", "BY THE FINGERNAILS!"); two awards. |

**Small details in the same pass:** the one who was hit shivers across the blow during hit-stop (scaled by the shake setting); launched bodies leave a ribbon in their colour; toes over the drop makes a fighter windmill with a shocked face; the feed says how somebody went (dragged, stomped, thrown, blown up, pied, by which signature) with an icon; the camera tips down when somebody hangs off the front rim; people see "JUMP climb, PUNCH pull them down" over the head the first three times.

**Found by looking and measuring, and fixed:** with a 0.95 m reach only about one catch a round happened, because most awake fallers were 0.8 to 1.7 m out; hence the stretch. The octopus captain hung with his back to the land (his jump has a twirl, and hanging counted as the top of a jump); the scenario `ledge_all` now checks all thirteen.

**Measured (bots, skill 0.7, ODE, same seed and number of rounds, before → after)**

| | catches a round | climbed back | pulled down | mean length | longest quiet gap, same event list |
|---|---|---|---|---|---|
| Elimination, titan gallo buzo yeti, 5 rounds | 0 → 4.6 | 3.6 | 0.6 | 63.4 → 65.6 s | 6.4 → 7.8 s (6.3 counting the ledge) |
| Elimination, cacto robot hueso croco, 5 rounds | 0 → 1.8 | 1.0 | 0.2 | 53.0 → 63.2 s | 7.1 → 9.2 s (8.1) |
| Party, 6 rounds | 0 → 1.3 | 0.8 | 0.3 | 31.2 → 33.1 s | 6.7 → 6.9 s (6.5) |

So the ledge adds drama at the rim; it does **not** shorten the quiet gaps, and rounds got a little longer. Five rounds is a small sample. Pulling somebody down is still rare among bots. Nobody has played this by hand, or on a phone or a real GPU.

## Growing the game: learn it, keep playing it, run it anywhere (2026-12-23)

The plan came from the weaknesses we could name, not from a wish list: a new player got no help beyond a page of text; nothing was left over after a match; two friends had no score between them; and the simulation alone cost 2.5 ms a frame with fixed, expensive graphics.

| Piece | What it is | Files |
|---|---|---|
| Learn to fight | Eight lessons, each learned by doing it to a scarecrow: move, punch, throw, bomb, slam, signature, climb the ledge, knock him off. The prompt names the real key or touch button; help text and SKIP appear only when somebody is stuck. First button on the title until it has been done once | `training.js`, `clubUi.js` |
| Clay album | Three stars per fighter: win a match, ten knock-outs, and one feat of his own (a different one for all thirteen). Three stars give his **gold** version, also online. Nothing earned is taken back; versioned save with a backup | `album.js` |
| Score of the evening | Two friends in one room see `YOU 3 : 2 Omar` in the room and on the results. Co-op does not count; a new room starts at 0 : 0 | `online.js` |
| Cheaper simulation | Clay beds are rebuilt once per drawn frame instead of every physics step, and sleep when at rest | `clayBeds.js` |
| Graphics that fit the device | Five levels; steps down when frames are slow, back up when calm, stops trying if it does not help. Never read by the rules, so two friends may sit on different levels | `levels.js`, `stage.js` |
| Smaller things | On a phone the lobby lets you choose your fighter (it was always Titan before); room codes have no look-alike letters; the results fit a short laptop window | `ui.js`, `transport.js` |

**Measured**
- Simulation, four bots, 30 s, headless CPU, no other load, before → after: average 2.47 → 1.12 ms, p95 3.3 → 1.8, p99 4.1 → 2.9 per 1/60 s. With the CPU slowed four times: average 4.7, p95 6.7. (`mizan:smoke` gave p95 2.2 while another test was running beside it, so the 2 ms target is met only just.)
- Training: a scripted pupil that uses only the buttons learned all eight lessons in 32 to 38 s of game time, on both physics engines and at phone size (`mizan/training.mjs`). A person will need longer; no person has tried it.
- Bots, 60 s, ODE: self-falls 0.0 a minute, 6.4 knocked off by others.

**Found by looking and measuring, and fixed:** wins, rounds and knock-outs were counted twice in the album; a device with every frame over 0.3 s was taken for a sleeping tab, so the slowest devices never got lighter graphics; the results buttons were cut off in a 562-pixel-high window; the score badge covered a fighter's name.

**Not known:** whether the lessons are clear to somebody new, whether the feats are fun or a chore, and how it runs on a real phone or GPU. Everything above was driven by scripts and bots.

## COLOSSUS: one rule instead of twenty (2026-12-23)

The player's verdict on 1.3: "the game itself is random, and there are things in it that feel like filler". True: 27 modes in a random playlist, power-ups every 8 s, gift jars, stolen traits, twist cards, and none of it talked to the rest. So the new main game has one rule and removes the others: **your clay is your size, your strength, your life and your score.** The full design with its review is in `docs/specs/2026-12-23-colossus-design.md`.

| Question | Answer |
|---|---|
| Verb | The same buttons. Hit people, run over what falls off them, reach 20 lumps and become the giant; survive 14 s (12, 10, 8 after each giant that fell) and the round is yours |
| Read | Size, patches in the colour of whoever lost the clay, a crown, a clock ring on the ground, the last five seconds over his head |
| Decision | Fight or scoop. Throw a bomb (a lump of yourself) or keep it. Go for the giant, or for the clay that falls off him, because you may be next |
| Counterplay | The size warns you long before; he grows for 1.25 s in full view; every hit shrinks him; no ledge holds a giant |
| Interactions | Bombs, throws, slams, combos, signatures, ropes, springs, ledge. Off in this mode: power-ups, gift jars, traits, twists, ghosts, lives |
| Agency | Nothing is drawn at random. Lost clay comes back out of the well in the middle on a fixed beat |

**Files:** `colossus.js` (rules, render-free), `colossusFx.js` (lumps, well, clock, headlines), `clayDamage.js` and `clayMaterial.js` (patches), `ui.js` (`_clayHud`, `_clayTip`, the giant's bar). The other modes are still there: MINI GAMES (a playlist) and CLASSIC (pick one).

**Found by looking and measuring, and fixed**
- The size of a body had been computed but never drawn since the animator was written: giants, shrink gifts and the rolling-pin pancake all came out at normal size.
- The giant never fell in the first measurements (100 % of stands), because he ate the clay that was knocked off him. A giant no longer picks anything up.
- Two punches in three showed nothing (43 damage a jab, 125 a lump). Now every clean blow costs a lump.
- An inline comment swallowed the end of a line and the screen announced "COLOSSUS DOWN!" on every tick of the clock. The rules were right; `mizan/colossusui.mjs` now checks what the screen says.
- Seat 2 did better than seat 4 (28 against 22.5 % of the clay); the starting corners now go round, one place a round.

**Measured:** the numbers are in the design document. Simulation with four bots in COLOSSUS: 0.8 ms average, p95 1.3 per 1/60 s (headless CPU). Scenarios 96 of 96 on ODE and 95 of 96 on Rapier (`crate_footing`, failing since before), seven of them new. Two browsers played it online over a bad line and over the backup route with every fingerprint equal.

**Not known:** whether it is fun. Bots cannot say. Nobody has played it by hand, on a phone, or on a real GPU.

## 3.0: climb him, catch it, walk the road (2026-12-23)

The request: "add a lot, and take the fun as high as it goes". What a player would have said against 2.0: the giant is only a bigger punchbag, everybody's giant is the same, a fist cannot be answered, and there is nothing to come back for alone. One answer for each.

| Added | Verb | Read | Counterplay |
|---|---|---|---|
| **Climb the colossus** (`climb.js`) | GRAB next to a giant: up his back, PUNCH from the top of his head takes two lumps and spoils his big move | he is on him, everybody sees it | he reaches for you (0.36 s to see it), lifts you and throws you; his landings shake you; your arms tire |
| **Thirteen giant signatures** (`mega.js`) | hold PUNCH as a giant: waves, cracks, traps, rolling and falling things | marks on the ground, and the bar says the answer: JUMP, GET BEHIND, KEEP MOVING, FIND THE GAP | the answer; or a rider's fist |
| **Catch** (`catch.js`) | GRAB just before a fist lands: he flies past, dazed, and you keep two or three of his lumps | a bell, a freeze, green CAUGHT! | a press at nothing leaves you open for 0.8 s; a giant cannot be caught |
| **Crates full of clay** | two punches or one bomb | lumps fly out | whoever stands there gets them |
| **Giant Road** (`road.js`) | the same buttons against thirteen giants, each with a rule of his own | one line before the fight, one line on his bar | see `docs/specs/2026-12-23-giant-road-design.md` |

Around them: ten lessons instead of eight (catch a fist, climb the giant), two more first-time tips, phone buttons that say what they do at this moment (CLIMB, PULL, LEAP, THROW), two awards, the whole giant kept in the picture.

**Found by looking and measuring, and fixed**
- An arm that reeled in a crate while it broke stopped the whole game. The skeleton could never stand up again against one hunter.
- The fourth giant (Yeti) beat a lone bot both times: less ice and two lumps fewer, and it is 4 of 8.
- With two people on one phone (thumbs and a gamepad) every fighter wrote on the touch buttons. They now belong to whoever plays by touch.
- On windows between a phone and a laptop two of the four result buttons were cut off; `mizan/results.mjs` now checks the road's endings at five sizes, alone, as host and as guest.
- The winning blow's replay cut off a giant's head: the camera now steps back by his size.
- A scenario pressed jump twice in the air, which is a slam into the very wave it should clear, and blamed the game. The scenario was wrong.

**Checked on the final rules:** 166 unit tests; 108 scenarios on each engine: all on ODE, 107 on Rapier (`crate_footing`, failing since before 2.0); the ten lessons by buttons only on desktop, phone and Rapier; COLOSSUS and the last giant online between two browsers over a bad line, every fingerprint equal; the single file and the files inside the Android app playing online with each other. Simulation per 1/60 s (headless CPU): COLOSSUS 0.8 ms average, p95 1.2; Giant Road 1.1 ms, p95 2.1, a little over our 2 ms line. Fights against the giants: `docs/specs/2026-12-23-giant-road-design.md`.

**Not known:** the same as before, and it matters more now: whether it is fun, whether the first giant is too easy and the last too hard for people. Bots stood in for players in every number here. Nobody has played it by hand, on a phone, or on a real GPU.

## 4.0: the clay comes apart and goes together (2026-12-23)

The request: "radical changes, and honestly I don't know what to tell you to change". So the question was what this game can do that no other brawler can. Its people are clay, and until now they only lost crumbs. Design: `docs/specs/2026-12-23-clay-apart-design.md`.

| Added | Verb | Read | Counterplay |
|---|---|---|---|
| **Heads off** (`heads.js`) | knock somebody down, run over his head, hold PUNCH: his big move is yours, once | a body feeling its way without a head; a head rolling and shouting on the grass; two heads on one neck | get there first; floor the wearer and all he borrowed comes off; it always comes home |
| **A giant's head** | bring a colossus down (or a road giant to his last third) and put it on | a head as big as you are, on you | everybody runs for it; on the road he comes for it himself after five seconds |
| **Clay Workshop** (`workshop.js`, `mix.js`) | tap a face: that head, body, arms or legs is on him at once | he turns on a table, taunts with a new head, runs with new legs | heavy bodies slow light legs down, strong arms on a light body hit softer: a clever build is a little better, never twice |
| **The road pays in parts** | beat a giant | "his parts are yours" | five fighters are open from the start |

Around them: an eleventh lesson (wear his head, use it), a hint while you wear one, a missing or borrowed head on the cards at the top, HOLD! on the phone's button, three awards, bots who come as somebody nobody has seen before, and your own fighter brawling behind the title.

**Found by looking and measuring, and fixed**
- Heads hovered over bodies whose own head hides that there is no neck: such a pair now gets a short one. Wide trousers poked through robes: they are tucked in, in sixteen directions.
- Bots used a borrowed move one time in five: they are four times as eager now.
- The road got harder with heads (one bot won 14 of 26) and nobody wore the giant's: a hunter's head costs one lump there, the giant waits before he fetches his own, and it cannot roll off the island. Now 19 of 26 (3.0: 25 of 38).
- The first mixes were better than anybody from the cast: legs now have to carry the body, and a body the arms.
- On a small phone the title's eight buttons and the bar under the cards ran out of the window (the title did already in 3.0).
- On the workshop's table every hop of a dance was added to the last one, until the man left the picture: found in the picture meant for the owner. `mizan/workshop.mjs` now watches all thirteen.
- Two new scenarios failed, and both were wrong themselves: one pushed the headless man onto his own head, one threw the head off the island.

**Checked on the final rules:** 185 unit tests; 114 scenarios on each engine: all on ODE, 113 on Rapier (`crate_footing`, failing since before 2.0); all eleven lessons by buttons only on desktop and phone; the workshop by clicks at five window sizes; every head, every pair of arms and every pair of legs on every body looked at; the fists of five mixes on their hitboxes; an online match with a built fighter, every fingerprint equal. Simulation costs the same as 3.0 on the same machine (COLOSSUS 1.6 ms against 1.5 a frame, Giant Road 1.8 against 2.1, with the profiler on).
**Bots, 20 rounds of COLOSSUS:** 66 s a round, 2.7 giants a round of which one in three survives, 7.7 heads off, 1.4 fetched by their owner, 3.1 worn by somebody else, 0.9 moves used from them. **36 rounds with random mixes:** every part took between 21 and 33 % of the clay (25 would be even); 5 to 18 rounds a part, so the order says little.

**Not known:** whether it is fun. Bots and scripts stood in for players in every number here; nobody has played 4.0 by hand, on a real phone, or on a real GPU.

## 4.1: four friends in one room (2026-12-23)

Online was for two, and one dropped line ended the match. A party game is played by a group, so:
- **Two to four in a room**, an empty chair in it with the code and the link; bots fill what is left.
- **A cut line comes back** to its own fighter, colour and score; the others see whom they wait for and how long.
- **Late is not too late**: whoever opens the link during a match waits and is in the next one.
- **Nobody is trapped**: a friend who left, or whose page stopped playing, becomes a bot; the match goes on.
- Hands that are still fighting when the match ends no longer press LEAVE in the room (an old test caught it), and leaving asks twice.

**Checked:** 190 unit tests; three and four real pages in one room, every fingerprint equal in every run: a line cut and back, a fourth who came late, a page closed, a friend who stopped playing, the host gone; three over the real meeting server, by the direct and the backup route. All on one computer with random buttons: **not** tried between real phones on real networks. If the host leaves, the group does not stay together.

## 5.0: THE BELT, a goal for the whole game
One belt. Win a title fight and wear it, defend it, send it to a friend as a challenge link. Design, measurements and what is not known: `docs/specs/2026-12-23-the-belt-design.md`.
- **Verb:** no new button. **Read:** the belt is on the body and on the card at the top. **Decision:** defend with this fighter or another; now or send it. **Counterplay:** whoever wins the fight wears it.
- The title has one big button instead of eight equal ones; first press, first fight.
- Early rivals show off and can be hit; the first fight went from 5/12 to 11/12 wins for a bot of ordinary skill.
- 12.9 MB until the title instead of 40.1.

**Checked:** 198 unit tests; 114/114 scenarios on ODE, 113/114 on Rapier (`crate_footing`, an old failure); three title fights to their natural end (48 to 66 s, a bot's brain on the player's body); on the live site: the whole belt story, a friend's link on a second device, three friends with a cut line, the .html and the .apk against the site. Title after 8.6 MB there. All on one computer with scripts: no real people, no real phones.

## 6.0: BREAK THE WORLD
The floor is made of slabs that crack, fall and grow back; six stages with a rule each; the belt goes round them. Design and measurements: `docs/specs/2026-12-23-break-the-world-design.md`.
- **Verb:** no new button: slam, bomb, throw and big move now also break the ground. **Read:** cracks, a shake, a hole. **Decision:** hit him or what he stands on; the safe middle with everybody, or the edge with the clay. **Counterplay:** 0.7 s of shaking, the middle, the ledge. **Interactions:** bombs, slams, stomps, big moves, giants, ledge, lumps, heads, crates.
- Taken back while tuning: a cracked slab alone was not enough to threaten a giant (nobody was ever dropped), so his weight cracks whole ones too, and the world cracks when he is born.

**Checked:** 208 unit tests; 119/119 scenarios on ODE, 118/119 on Rapier (`crate_footing`, an old failure), five of them new: break, run over the seams on all six, giant, hanging hands, stage rules. The belt by its real buttons at three window sizes; three and four friends in one room with a cut line and a late one, all fingerprints equal; the .html and the app's contents against a 6.0 page over the real meeting server, all fingerprints equal.
**Drawing:** a stage takes 54 to 62 draw calls and about 0.3 million triangles; the first map takes 315 and 1.65 million. A match no longer leaves shapes on the graphics card (16 matches: 423 before, 119 now).
**Not known:** whether it is fun by hand; how it runs on a real phone.

## 6.1: ONE GAME (2026-12-23)
Eight classic modes and three road giants moved onto the breaking floor, the thirteen fighters were evened out by bot matches, and every world got its own small life. Design, numbers and
what is not known: `docs/specs/2026-12-23-one-world-design.md`.

**Checked:** 211 unit tests; ODE (the engine everybody plays on) 119/119 scenarios after one was repaired (the Yeti held a bomb of his own in the test); Rapier (the reserve) 117/119: `crate_footing`, an old failure, and `floor_run`, 13 cm of bump on the moon where 12 are allowed; `mode_meteor` failed once there and passed on its own. The belt start to finish at 1280x720, 844x390 and 667x375; the eleven lessons; two players online in COLOSSUS, Elimination and Hot Clay across a change of map, three with a cut line and a late friend, four in a room: every fingerprint equal. Simulation at a quarter of the speed of this machine: 5.3 ms a frame on average, 7.7 at p95. A stage costs 63 to 74 draw calls. Sixteen matches in a row leave no more on the graphics card than one or two. Not played by hand, not tried on a real phone.

## 7.0: FEED THE BEAST (2026-12-24)

**Verdict: in, and it is the main game.** The goal was the user's standing complaint, and adding things around it (the giant, the belt, the tour) had not cured it. Now it is one sentence: throw them in his mouth, seven bites win. Falling off, which happened most and counted for nothing, is the goal itself; nobody waits longer than three seconds; the clay, the giant and the breaking floor are tools for it. Goal moments went from 1 a round to 13 a minute with bots, and being ahead early no longer decides the round. Rules, numbers and the comparison: `docs/specs/2026-12-24-feed-the-beast-design.md`.

## 7.1: THREE BEAST GAMES (2026-12-24)

**Verdict: in, all three, beside the older games, which did not change.** The user wanted different goals and many beasts, not one goal everywhere. BE THE BEAST gives everybody a turn as the monster; BEAST WISHES gives each of the six worlds a goal of its own and is what the belt is fought for; RAISE YOUR BEAST is a nursery and then a rodeo. The rules, the review and all measured numbers: `docs/specs/2026-12-24-three-beast-games-design.md`. The most useful number: with a fall costing half a beast, whoever fed best won no more often than chance; now it is 6 of 9 bot rounds. No person has played them yet.

## 8.0: MINI GAMES (2026-12-24)

**Verdict: in, and it is the only mode.** The user asked for one thing to do instead of a menu of modes. Twenty games of half a minute, a card before each, a star for the winner, the last one picks the next, three stars take the belt. The Giant Road and the classic modes left the menus; their rules live on inside the twenty. Rules, review, all measured numbers and what is not known: `docs/specs/2026-12-24-mini-games-design.md`.

## 9.0: THE FIGHT again (2026-12-24)
The owner found the mini games alone not fun and did not like the floors that fall apart. The brawl is the main game again, on seven new solid arenas with one machine each, with seven weapons, 2 VS 2 and three new round rules; the mini games are the second button. Design: `docs/specs/2026-12-24-fight-again-design.md`.
Verdict: build. Every machine answers the review's questions the same way: the button is PUNCH, running or standing somewhere; the warning is on the floor; the one who set it off gets the credit.

## 9.0.1: NO MORE STANDING STILL (2026-12-24)
The owner: it lags very badly. Seven causes found by measuring a player's whole way from the page to the fight, all fixed; no rule of the game changed. Causes, numbers and what is not known: `docs/specs/2026-12-24-smooth-design.md`.

## 9.1: TWO FRIENDS AGAINST TWO BOTS (2026-12-25)
The owner asked for 2 VS 2 with a friend against bots, bots that can fight, bigger arenas with a camera further back, and a better picture. All in. The new bots beat the old ones 13 : 5 at the same skill (18 rounds of 2 VS 2). Design, numbers and what is not known: `docs/specs/2026-12-25-two-vs-two-design.md`.

## 10.0: MUCH MORE INSIDE THE MATCH (2026-12-25)
The owner: "it needs a lot of additions, it is boring", "inside the match". One idea holds them together: a match is about what you turn into. 26 clay cards that stack (one before every round, 23 pairs), six moments to fight over, the dropkick, thrown bodies that knock others over, and in 2 VS 2 the thrown mate and the high five. Verdict: in. All with the old buttons; no floor falls. Design, review, numbers and what is not known: `docs/specs/2026-12-25-more-in-the-match-design.md`.

## 11.0: EVERY CHARACTER HAS HIS OWN THINGS (2026-12-25)
The owner: "make the characters have things". Thirteen attacks on PUNCH, thirteen quick moves on TAUNT, thirteen traits and five roles, in the brawl and in 2 VS 2; no new button. Verdict: in. Choosing a fighter is choosing a way to play. Table, review, numbers and what is not known: `docs/specs/2026-12-25-kits-design.md`.

## 11.2: BODIES WITH A WEIGHT OF THEIR OWN (2026-12-25)
The owner: "port all the feel". Read in Ballistica's source and measured against it in the same physics core: bodies turn over in the air, a head that hits the floor hurts, red barrels are TNT, a big last blow takes the clay apart, and thirteen voices that scream until the landing. Verdict: in; no new button and nothing to learn. Table, numbers and what is not known: `docs/specs/2026-12-25-bodies-design.md`.

## 11.3: THE REST OF IT (2026-12-25)
The owner: "keep porting, why only a part?". Ice that breaks, boxes in sets, warnings, a curse that ticks, bombs one can punch away, a blast for every bomb, an announcer, and three fights: OLD SCHOOL (only fists, bombs, boxes), SLOW MOTION and SKY FIGHT (wings on JUMP). Verdict: in; the brawl's numbers did not move, no new button. Table, review, numbers and what is not known: `docs/specs/2026-12-25-port-the-rest-design.md`.

## 11.4: FEWER THINGS TO CHOOSE FROM (2026-12-25)
The owner: "what is copied, what is missing, and which modes do we not need?" Every mode measured with bots under one ruler. The list of fights went from eleven to eight and the mini games from twenty to seventeen; SLOW MOTION is a switch on any fight; LAST STAND took the place of ONSLAUGHT. No rules were thrown away. Counts of what comes from Ballistica, the verdict on every mode, and what is not known: `docs/specs/2026-12-25-copied-and-modes-design.md`.

## 12.0: TWO FRIENDS AND A BELT (2026-12-25)
The owner: "rate the modes honestly, find the main direction, do it, publish it smaller." The direction: a funny fight for you and a friend, for one belt. Two big buttons on the title, alone or with a friend; 2 VS 2 with a friend is a title fight and the one with more knock-outs wears the belt; KO RUSH and COLOSSUS left the menus. Verdict: in; nothing was added to a fight. Marks, review, sizes and what is not known: `docs/specs/2026-12-25-two-and-a-belt-design.md`.
