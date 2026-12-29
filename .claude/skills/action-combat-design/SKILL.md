---
name: action-combat-design
description: Use when designing, judging, tuning or fixing enemies, enemy rosters, telegraphs, attack tokens, elites, encounters, waves, spawners, arenas, the player's combat verbs (attack, special/AoE, gun, dash, super), resource loops, difficulty curves, playtest combat data, or bosses in a top-down action game or action roguelike (Hades-likes, Hyper Light Drifter-likes, twin-stick and melee brawlers). Also use when a playtester says combat is too easy, too hard, "off", boring, unfair, or that one move does everything. Built from Hades' shipped encounter and enemy data, Doom 2016/Eternal, Hyper Light Drifter, Halo, Left 4 Dead, God of War, Dead Cells, Enter the Gungeon, Nuclear Throne, Souls/Sekiro and GMTK, with exact numbers, named tests, target ranges and checklists.
---

<!-- Origin: https://github.com/cjdum/claude-gamedev-skills @ fcf1449 skills/action-combat-design | License: MIT (LICENSE copied alongside) | Vetted copy: markdown only, nothing executed. Left out: references 02 and 04 (waves, telemetry). Project rules win: no music, no AI-made assets, nothing copied from other games. -->


# Action combat design: the operating manual

This skill holds the laws, tests, numbers and checklists for action combat. Six chapters in `references/` hold the depth and data tables; `07-sources.md` lists every source with its URL. It complements the **game-design** skill (whose chapter 3 covers combat principles from GMTK and Indie Game Clinic): use that one for ideas and pitching, this one for building and tuning fights.

**Use it like this:**
1. Designing an enemy: §1 laws 1–8, the Question Test (§2), the enemy checklist (§4), then chapter 01.
2. Building a room or a spawner: laws 9–14, the Budget Audit and the Intensity Trace (§2), then chapter 02 (it has Hades' encounter generator written out in full).
3. Changing the player's kit: laws 15–20, the Verb Census (§2), then chapter 03.
4. "Too easy / too hard / off / boring": §5 first (read the data), then laws 21–26, then chapter 04.
5. A boss: law 27 and chapter 05. Hit feel and readability: law 28 and chapter 06.

**Numbers marked "Hades data" are exact**, read from Hades' shipped scripts. Numbers marked "suggested" are this skill's starting points; tune them by play.

---

## 1. The laws

### Enemies
1. **The enemy is the problem; the kit is the set of answers.** ("The guns are the tool and the AI is the problem", Doom Eternal.) Write every enemy as a question and name the verb that answers it best.
2. **Different in kind, not in numbers.** Each enemy must change the answer to at least one of the 4 Ps: Priority (who first), Preference (which tool), Preservation (how to get resources back), Position (where to stand). A palette swap with more HP changes none.
3. **If one gear beats everything, the roster is broken.** Doom 2016's super shotgun beat nearly every demon; Eternal added enemies that each demand a specific answer. Fix a dominant verb by changing the enemies first.
4. **Telegraphs are proportional and honest.** Hades data: fodder and standard tells 0.3–0.5 s, heavy single hits 0.5–0.8 s, area and screen-wide attacks 1.0–2.0 s. The same attack always tells the same way. Inconsistent or quieter tells are what players call unfair.
5. **Recovery is the reward for reading the tell.** Hades' big committed attacks leave 1.0–1.8 s of recovery (Thug 1.5 s, Sneak 1.75 s); bosses 2–4 s. An enemy with no punish window is just a damage source.
6. **Three channels for every tell:** pose, a reserved danger colour, a sound that starts with the wind-up. Any one alone should be enough.
7. **Tougher reads as smarter.** Halo's playtests: weak enemies got 36% "too easy" and 20% "not intelligent"; tough ones got 0% and 0%, and 43% "very intelligent". An enemy that dies before it acts looks dumb whatever its AI does.
8. **Personality beats stats.** Halo's Grunts flee when their leader dies, Elites take cover when hurt, Jackals carry shields. Give each enemy a reaction to being hurt, being alone and losing its leader.

### Encounters
9. **One budget per room, rising with depth, spent on enemies with costs.** Hades data: Tartarus budget 30 + 11 per room (a Thug costs 10, a Witch 5, a Numbskull 3, an elite Thug 26); Asphodel 170 + 25; Elysium 220 + 70. Enemy health stays flat inside a biome; the budget, enemy types and elites do the ramping.
10. **Every room has a shape: a dip, then the peak last.** Hades data: three waves split 30 / 15 / 55; four waves 30 / 10 / 20 / 40.
11. **Feature one enemy per room, introduce it alone, then mix.** Hades' "highlight" type is alone in wave 1, joined by a second type in wave 2 and a third in wave 3. An enemy only appears in random mixes after its own intro room.
12. **Cap how many are alive and how many attack.** Hades data: alive cap 2.3 + 0.35 per room in Tartarus up to 8 (Elysium max 6). Doom gives each attack type a pool of tokens and lets a better-placed demon steal one. Raise both with depth before raising enemy health.
13. **The arena is part of the encounter.** Walls, pits, traps and barrels that enemies suffer too; hazards that switch on as the room escalates (Hades turns Asphodel's traps on for the second-to-last wave). A knockback or slam verb with nothing to push enemies into has lost half its job.
14. **Keep the player moving, and author the spikes.** Enemies are chess pieces that push the player off safe spots (Hugo Martin). No safe corners. A room that costs five times the others must be a miniboss, elite or trial the player could see coming, never an accident of the generator.

### The player's kit
15. **Every verb needs a niche, a cost and a reason in most fights,** and must be the only good answer somewhere. If a verb can be ignored, it is decoration.
16. **One verb dominating is a design bug, not a player habit.** The usual fix order: enemies that demand the other verbs → real costs on the dominant verb → rewards tied to the others → raw damage, last.
17. **Interlock the verbs.** Hyper Light Drifter: each sword hit gives back a gun shot, and shooting then slashing cancels the gun's end lag. Hades' Cast lodges in an enemy and (with a talent) makes Attack and Special do up to +50% to it. Doom: chainsaw → ammo, glory kill → health, flame belch → armour.
18. **The resource loop must be needed in ordinary rooms.** Doom Eternal cut ammo capacity so the chainsaw had to be used. If the gun rarely runs dry or the super is never necessary, the loop is invisible.
19. **An AoE needs crowds, walls and a state to break.** Its jobs: hit many, make space, push into hazards, break guards or armour, trigger marks. Design swarms and converging enemies for it, or it becomes a weak single hit.
20. **A super must never fire at nothing** and must be the answer to something specific (armour, an elite, a swarm, a boss phase). Don't consume the gauge when there are no targets.

### Difficulty
21. **Shape before level.** A flat run with one spike is boring and frustrating at once. Fix the curve (ramp within each section, peaks at minibosses and bosses, rests after) before making anything "harder" or "easier".
22. **Make it harder with variety, not health.** Preference order: new enemy combinations → new behaviour (elite perks, faster tempo) → more attackers at once → arena hazards → resource pressure → enemy damage → enemy health. Hades' Pact caps the health dial at +30% while most of its dials change behaviour.
23. **Every hit should matter.** Hades data: an ordinary enemy hit costs 6–20% of Zagreus's 50 starting health; Hyper Light Drifter's 20–40%. Suggested: 8–25% of starting life; heavy and area hits 20–40%.
24. **Fodder dies fast, heavies need the right tool.** Hades base: a Numbskull dies in 2 sword hits, a Witch in 3–4, a Thug in about 2 combos; HLD fodder dies in 1–3 hits. Suggested: fodder 1–3 hits, standard 1–2 combos, heavy 3–5 combos or 1–2 after its armour is broken.
25. **Upgrades must be outpaced, or the late run is boring.** Hades roughly doubles base enemy health per biome while the room budget grows about 3.5× across a biome.
26. **Adapt pacing, not power.** Left 4 Dead's director varies *when* threats come (build up, sustain the peak 3–5 s, fade, relax 30–45 s). Hidden power rubber-banding feels like cheating; explained assists (Hades' God Mode: 20% damage resistance plus 2% per death, up to 80%) don't.

### Bosses and feel
27. **A boss is an exam with phases.** Hades' Bone Hydra changes at 66% and 33%: it becomes invulnerable, spawns 3 then 6 support heads (the AoE's moment), and escalates attacks it already has. Big attacks leave big windows (roar volley: 1.1 s tell, 4.2 s recovery). Every verb should get a moment.
28. **Feedback carries information.** Every hit says "hit", "how much" and "what state now" (staggered, armoured, about to die). Hades data: hit-slow to 10–30% speed for 0.01–0.04 s, back over 0.02–0.10 s, with a 0.2–0.25 s cooldown between slows. Armoured enemies ignore stagger and barely move until their armour breaks. Nothing the player does may hide an enemy tell.

---

## 2. Named tests

Run the relevant ones and write the results down before claiming a fight works.

1. **The Question Test.** For each enemy: one sentence for the question it asks, its best-answer verb, a second valid answer, and what happens if ignored for 5 s. Two enemies with the same answers: merge or cut one. A verb that is nobody's best answer: it is optional.
2. **The 4 Ps Test.** In a recording of one room, mark each moment the player re-answered Priority, Preference, Preservation and Position. Fewer than one change every few seconds means the fight has collapsed into a routine.
3. **The Stand-Still-and-Mash Test.** Play a room standing still, mashing the main attack (and dashing only when hit). If you clear it with little damage, the room has no Position or Preference pressure.
4. **The One-Gear Test.** Can the whole run be cleared using only the main attack and the dash? If yes, the other verbs are decoration.
5. **The Verb Census.** From the logs, per verb per room: damage share, uses, hits per use, useful-use rate, kills, and non-damage jobs (armour broken, interrupts, hazard kills, shots refilled). Suggested healthy ranges in §3.
6. **The Squint Test.** In a still at the real game camera, can someone name every enemy type and spot which one is about to attack within a second? Then with colour removed? Then with sound only (eyes closed, does the tell sound?)
7. **The Telegraph Ladder.** List every attack with its tell length, recovery and damage. Tell length should rise with damage and area; recovery should rise with commitment. Outliers are bugs or deliberate spice that needs a reason.
8. **The Budget Audit.** For each room: its budget, wave split, alive cap, attack tokens and elite count, plotted against depth. It should rise steadily inside a section, with authored peaks.
9. **The Intensity Trace.** Per room, plot damage taken, enemies alive and enemies attacking over time. Look for build-up → peak → fade → rest. Flat lines mean boredom; a cliff means an unannounced spike.
10. **The Health Budget.** (Max life + healing offered + expected life upgrades − the margin you want at the boss) ÷ combat rooms (minibosses weighted 2–3×) = the per-room damage target. Compare every room with it.
11. **The Super Value Test.** For each super use: targets hit, damage, threat removed. Any use at zero targets fails; a gauge that's always full fails (nothing needs it).
12. **The Off-Screen Audit.** Count damage the player took from enemies that were off screen or hidden behind effects at the time of the tell. The target is zero without an indicator.
13. **The Combo Pair Test.** For each pair of enemies that can share a room: does the pair change the answer to Priority or Position compared with each alone? Keep and feature the pairs that do.
14. **The Lazy Player Test** (game-design skill gate 4): what is the laziest way to win this fight? If it works, the design permits it, and players will find it.

---

## 3. Numbers and target ranges

| Measure | Range | Basis |
|---|---|---|
| Fodder/standard tell | 0.3–0.5 s | Hades data |
| Heavy single-hit tell | 0.5–0.8 s | Hades data |
| Area / arena-wide tell | 1.0–2.0 s | Hades data (Hades' beam 2.0 s) |
| Recovery after a committed heavy attack | 1.0–1.8 s; bosses 2–4 s | Hades data |
| Combo tells | long first, then shorter (0.50 / 0.30 / 0.15) | Hades data (Longspear) |
| Enemies alive at once | 2–3 early → 6–8 late | Hades data |
| Enemies attacking at once | 1–2 early → 2–4 late (by attack type) | Hades MaxAttackers 1–4; Doom tokens by difficulty |
| Waves per room | 1–3 early, 2–3 mid, 3 late | Hades data |
| Ordinary room clear time | 25–50 s | Hades fast-clear thresholds 25/40/45/50 s |
| Spawn spacing within a wave | ~0.2 s, never above the alive cap | Hades data |
| Gap between waves | ~1 s | Hades data |
| Fodder hits-to-kill | 1–3 | Hades, HLD |
| Standard hits-to-kill | 1–2 combos | Hades |
| Heavy | 3–5 combos, or 1–2 after armour breaks | Hades, suggested |
| Elite | 2–4× base and a behaviour change | Hades armour values, suggested |
| Miniboss fight | 15–40 s | suggested |
| Boss fight at expected power | 60–120 s first section; 90–180 s later; under 2× for a weak build | suggested |
| Ordinary enemy hit on the player | 8–25% of starting life | Hades 6–20%, HLD 20–40% |
| Post-hit invulnerability | ~1.3 s, only after a big hit | Hades data |
| Hit-slow per hit | 10–30% speed for 0.01–0.04 s, recover 0.02–0.1 s, ≥0.2 s cooldown | Hades data |
| Frozen time in a heavy fight | under ~10% of real time | suggested |
| Main attack's share of damage (melee-first kit) | 40–60%; above ~70% investigate | suggested |
| Each other damage verb | ≥10% of damage, or a measured non-damage job | suggested |
| Useful-use rate per verb | ≥70% of uses hit something or do their job | suggested |
| Super uses on a real target | ≥90% | suggested |
| Zero-damage rooms (competent player, mid-run) | under ~30% | suggested |
| Ordinary room cost (competent, mid-run) | 5–15% of max life; no ordinary room above ~3× the median | suggested (Health Budget) |
| Enemy health growth per new section | ~2× | Hades (Thug 160 → Bloodless 310 → Brightsword 700) |
| Room budget growth across a section | ~3–4× | Hades data (Tartarus 41 → ~150) |
| Elite types per room | 0 early in a section → 1 mid → 2 late | Hades caps 1/2/3 by biome; EncounterBalancer ramp |

---

## 4. Checklists

### A new enemy
1. Question it asks; best-answer verb; second answer; what happens if ignored for 5 s.
2. Tell: pose, colour, sound, length (Telegraph Ladder).
3. Recovery / punish window and what the player gains.
4. Silhouette and size class distinct from every other enemy.
5. Its best combo partner and how the pair changes Priority or Position.
6. Personality: what it does hurt, alone, or when its leader dies.
7. Hits-to-kill, damage per hit, budget cost, max per room.
8. Elite version: what *behaviour* changes.
9. Where it is introduced alone.

### A room
1. Highlight enemy introduced alone first.
2. Budget vs neighbouring rooms; wave split with a dip and a final peak.
3. Alive cap and tokens for this depth.
4. What punishes standing still, and from where.
5. Which verb the room shape favours; which verb the mix demands.
6. Walls, hazards and props for knockback and AoE; hazards that switch on later.
7. Spawn warning: marker, sound, time; nothing behind or on top of the player.
8. Target clear time and damage cost.
9. If it is a spike: authored, signposted, rewarded.

### A kit change
1. Niche, cost and best enemy for each verb.
2. Cancel and buffer rules.
3. Which resource each verb feeds; does the loop run in ordinary rooms?
4. Does any verb beat the main attack at its own job while being safer? (It will dominate.)
5. Verb Census before and after.

### A difficulty pass
1. Plot the per-room damage series and the Intensity Trace for several runs.
2. Run the Health Budget; mark rooms above and below target.
3. Find the spikes' causes (enemy, combo, elite, off-screen, attention).
4. Fix the curve's shape (budget ramp, elite ramp, tokens, alive cap) before any health change.
5. Re-run the same seeds; compare series, not just win rate.
6. Play it yourself; then a playtester plays. Their feel is the verdict.

### A boss
1. The exam: which verbs and enemy questions it tests, and which bad habit it punishes.
2. 3–5 base attacks, each with a distinct tell and a distinct correct answer.
3. Tells 0.6–1.0 s for strikes, 1.0–2.0 s for area attacks; recoveries 1.0–1.5 s, 2–4 s after the biggest.
4. Two or three phases at fixed health thresholds, each changing the problem (adds, hazards, space), with a readable transition.
5. Every verb gets a moment; the whole fight is on screen.
6. Health from a target fight length at expected power; check a weak build stays under 2×.
7. A later-run twist (new technique, variant), not just more health.

---

## 4b. Common mistakes (seen in shipped games and prototypes)

- **"Fairness" multipliers applied to everything.** Slowing all enemies and stretching all tells after an "unfair" complaint fixes the few bad attacks and makes the rest boring. Fix the specific attacks (off-screen, inconsistent, too quiet) instead.
- **Raising health to fix "too easy".** It makes fights longer, not more interesting, and makes fodder a chore. Raise attackers, tempo, combinations and elites first.
- **Lowering health to fix "slow".** Enemies then die before showing behaviour, and Halo's data says players will call them dumb.
- **Hand-placed waves that never scale.** A fixed list per room with no budget-by-depth produces a flat curve; one odd room then becomes the spike.
- **Stun on every hit of the main attack.** Enemies can't act, so they look dumb and the main attack wins (Doom 2016 cut a minigun's permanent falter on the Cacodemon). Make heavies, armour and elites resist light-hit stagger.
- **A slam with no crowds and no walls.** It will log many uses and little damage.
- **A super that can be fired at nothing.**
- **A dash-strike that out-damages the combo.** The dash becomes the attack.
- **Upgrades that only add numbers** while enemies don't ramp: the player stops caring about upgrades because nothing needs solving. (For upgrades, offers, run structure and scaling against the player's power curve, use the `roguelike-design` skill.)

---

## 5. Reading a playtest

**Read the shape before the average.** A per-room damage series of 6, 0, 9, 0, 50, 12, 0 averages 11, which describes no room: it is a boring plateau plus one unannounced spike. **Then check which rooms were fights:** in that log the second 0 was a non-combat room, and the spike was a 3-enemy room where two heavies landed 17, 17 and 16 while every other enemy hit for 3.

| What you see or hear | Check first |
|---|---|
| "Too easy"; many zero-damage rooms | alive cap and tokens; tell lengths and fairness multipliers; enemy speed; enemies dying before they act; post-hit invulnerability; player damage growth vs enemy ramp |
| "Enemies are boring" | Question Test (do they differ in kind?); do they live long enough to show behaviour? combos; elites that change behaviour; arenas that interact |
| "Not interested in upgrades" | no felt pressure for upgrades to solve; upgrades that change numbers, not behaviour; base kit already wins |
| One huge spike | unannounced authored peak; generator variance; stacking attacks; alive cap jump; off-screen hits; attention (a long pick just before) |
| "Unfair", "didn't see it" | Off-Screen Audit; inconsistent or quiet tells; attacks landing during the player's lockout; effects hiding tells |
| One verb does most of the damage | Verb Census; chapter 03's symptom table |
| AoE used a lot for little damage | no crowds, no walls or hazards, used as an escape; give it a state to break |
| Super used with no targets | targeting/UI; no designed situation; gauge consumed on nothing |
| Dash spam wins | dash-strike out-damages the combo; dash i-frames too long; nothing punishes the dash's end point |
| "Difficulty is off" overall | flat budget vs depth plus random spikes; damage multipliers by depth; elite rate by depth |

**Rules:** keep the problems, ignore proposed fixes; count across players; change one thing at a time and change it a lot (double or halve); a bot that sometimes loses does not prove a human is challenged; ask how it *felt* as well as measuring (Halo asked "too hard?" and "intelligent?").

---

## 6. Questions to ask of any combat design

- What does this enemy, room or verb ask the player to decide, and how often?
- Which verb answers it best, and what else could?
- What does the player gain for reading it well (window, resource, kill)?
- What punishes the lazy answer?
- Can it be read in a still, in greyscale, and by sound alone?
- Where are the valleys in this room and this run?
- Is this spike authored and signposted?
- Does every verb get a moment in this room or this boss?
- If the player's damage doubles, what keeps this fight interesting?
- What would Hades, Hyper Light Drifter or Doom do here, exactly? (Look it up; the data tables are in the chapters.)

---

## 7. Proven systems to copy (summary)

| System | Source | What to copy |
|---|---|---|
| Budgeted encounter generator with wave patterns, highlight enemy, alive cap, intro rule | Hades | Chapter 02 §2.1, field by field |
| Attack tokens per attack type, with stealing | Doom 2016 | Chapter 01 §1.3 |
| Melee refills the gun; shoot-then-slash cancel | Hyper Light Drifter | Chapter 03 §3.1 |
| Resource triangle from enemies (ammo, health, armour) | Doom Eternal | Chapter 03 §3.1–3.2 |
| A ranged verb that marks targets for the other verbs | Hades Cast (+50% Attack and Special to lodged foes) | Chapter 03 §3.1 |
| Armour as a stagger-immune second bar | Hades | Chapters 01 §1.4, 06 §6.2 |
| Elite perks that change behaviour | Hades (Blink, Frenzy, Vacuuming…), Dead Cells | Chapter 01 §1.4 |
| Difficulty dials that mostly change behaviour | Hades Pact, Dead Cells Boss Cells | Chapter 04 §4.2 |
| Intensity-driven pacing | Left 4 Dead | Chapter 02 §2.2 |
| Off-screen threat indicators | God of War 2018 | Chapter 06 §6.5 |
| Health-threshold boss phases with adds | Hades Bone Hydra | Chapter 05 §5.2 |
| Hit-slow with a cooldown | Hades | Chapter 06 §6.4 |

---

## 8. The chapters

| Chapter | Open when |
|---|---|
| `references/01-enemies-roles-telegraphs.md` | Designing or auditing enemies: role matrix, telegraph timing table (Hades), tokens, elites and perks, personality, health and damage tables (Hades, HLD, Nuclear Throne) |
| `references/02-encounters-waves-pacing.md` | Rooms, waves, spawners, alive caps, pacing curves, arenas, room goals (Hades' generator in full; Left 4 Dead's director) |
| `references/03-player-kit-verbs.md` | Verb niches and costs, resource loops, dominant-verb fixes, cancels, making an AoE or a super matter |
| `references/04-difficulty-tuning-telemetry.md` | Curves, difficulty as variety (Pact, Boss Cells), target ranges, the health budget, what to log, symptom → cause, adaptive vs fixed |
| `references/05-bosses.md` | Boss and miniboss health, phases, telegraphs (Hades data), building a boss |
| `references/06-feel-hit-reactions.md` | Hit reactions, stagger, armour, knockback, hit-stop numbers, being hit, readability under chaos |
| `references/07-sources.md` | Every source with its URL, what was read vs cited, and known gaps |

---
