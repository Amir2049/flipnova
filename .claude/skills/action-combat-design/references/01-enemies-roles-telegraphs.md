<!-- Origin: https://github.com/cjdum/claude-gamedev-skills @ fcf1449 skills/action-combat-design | License: MIT (LICENSE copied alongside) | Vetted copy: markdown only, nothing executed. Left out: references 02 and 04 (waves, telemetry). Project rules win: no music, no AI-made assets, nothing copied from other games. -->

# 1. Enemies: roles, telegraphs, tokens, elites and personality

Open this chapter when you are designing an enemy, judging a roster, setting attack timings, deciding how many enemies may attack at once, or adding elites and modifiers.

Sources are listed in `07-sources.md` and tagged in brackets here, for example [HadesData] or [DoomAI]. Numbers marked **[HadesData]** were read straight from Hades' shipped Lua scripts (`EnemyData.lua`, `WeaponData.lua`), so they are exact for Hades 1, not estimates.

---

## 1.1 An enemy is a question, and the kit is the set of answers

- **The enemy is the problem and the gun is the tool.** Hugo Martin's summary of Doom Eternal: the guns are the tools and the AI is the problem [DoomEternalGD]. Write each enemy as a question the player must answer, then check that a verb in the kit is the best answer to it.
- **"Different in kind", not in numbers.** A roster of enemies that each force a different verb, position or target order makes more variety than any number of palette swaps [GMTK-4Ps]. Doom 2016's flaw, by its own director, was that walking up and firing the super shotgun beat nearly everything, so the player could play the whole game "in one gear" [Shack-DoomEternal]. Eternal's fix was to make each demon demand a specific response: weak points, a Mancubus that pounds the ground when you get close, Archviles that must be prioritised.
- **The 4 Ps** [GMTK-4Ps]: every fight should keep re-asking *Priority* (which enemy first), *Preference* (which tool), *Preservation* (how do I get resources back) and *Position* (where do I stand). An enemy earns its slot by changing at least one of these answers.
- **Halo's racial roles** [Halo-Illusion]: Grunts flee easily, Elites seek cover when hurt, Jackals carry shields. Each type has a "black box" that picks from the same actions in its own way. That is a *personality*: the same verbs, different priorities. Players read personality faster than stats.

### The role matrix (use it to audit a roster)

For each enemy, fill one row. If two rows are the same, cut or merge one. If a verb column is empty, nothing in the roster demands that verb.

| Column | Question it answers |
|---|---|
| Role | Fodder, pressure, ranged, artillery, area denial, tank, shield/guard, support (heal/buff), summoner, assassin/flanker, swarm, elite, miniboss |
| Threat range | Contact / melee / mid / long / area |
| Question asked | "Kill me first", "get behind me", "close the distance", "keep moving", "break my armour", "kill me before I explode", "don't stand in lines" |
| Best answer (verb) | The one verb that answers it best |
| Other valid answers | At least one, so the player has a choice |
| Punish if ignored | What happens if the player does nothing about it for 5 s |
| Punish window | What the player gets for answering it well (stagger, exposed back, long recovery, resource drop) |
| Tell | Shape, colour, sound and length of its wind-up |
| Budget cost | How much of a wave it uses (see chapter 2) |

### Roles that force verb choices (patterns from shipped games)

| Pattern | Example | Verb it forces |
|---|---|---|
| **Must be killed first, from range** | Doom's Archvile summoning; Hades' Voidstone shielding allies; healers | Ranged tool, target switching |
| **Armour that one tool breaks** | Hades armoured elites are stagger-immune until armour breaks and barely knocked back [HadesWiki-Armor]; Doom Eternal weak points (Arachnotron turret, Mancubus cannons) | The armour-breaking verb |
| **Front shield** | Dead Cells Shieldbearer is immune from the front and stuns a melee attacker; beaten from behind, by stuns or fire [DeadCellsWiki] | Dash behind, AoE, status |
| **Close-range punisher** | Mancubus ground pound when you get close [Shack-DoomEternal]; Hades Wretched Lout's slam | Ranged or hit-and-run; don't stand next to it |
| **Ranged fragile** | Hades Wretched Witch (80 HP) [HadesData]; Nuclear Throne Bandit (4 HP) runs away when you are close and can't shoot [NTWiki] | Close the gap (dash) |
| **Swarm** | Hades Numbskulls (30 HP, cost 3) [HadesData]; HLD Slimes and Robot Spiders (1 HP, in packs) [HLDWiki] | Area attack (the AoE's main job) |
| **Explode on death / bomber** | Hades Bloodless Self-Destruct; Nuclear Throne barrels that kill the bandits around them [NTWiki] | Positioning, using enemies against each other |
| **Mines and traps** | Hades Wretched Pest lays mines (5 per mine) [HadesData] | Move to clean ground; area control |
| **Summoner** | Hades Skullomat summons Numbskulls (120 HP, max 4 per room) [HadesData] | Priority; burst on one target |
| **Charger** | Hades Wretched Lout, Nemean Chariot; Doom Pinky (dodge, then hit the tail) | Dodge on the tell, punish the recovery |
| **Grabber** | Hades Wringer grab (0.3 s tell, 1.0 s recovery) [HadesData] | Don't stand still; interrupt |
| **Teleporter / flanker** | Hades Wretched Sneak (stab 0.1 s tell, 1.75 s recovery) [HadesData] | Read the reappearance; punish its long recovery |
| **Sniper perch** | Halo Jackal snipers; Hades Strongbow | Use cover lines; close in or use the long-range tool |

### Combo enemies (pairs that make more than the sum)

Variety comes from **combinations** more than from new enemies [GMTK-4Ps][GMTK-DeadSpace]. Design pairs on purpose:
- **Anvil and hammer:** a slow tank that pins the player's position + a ranged enemy that punishes standing still behind it.
- **Shield + shooter:** the shielded enemy blocks your easy line to the shooter (Doom's Carcass shield walls block both glory kills and your rockets, so you switch to the shotgun to kill the Carcass first [DoomEternalGD]).
- **Swarm + bomber:** the swarm pins, the bomber's blast also hurts the swarm if you lure it.
- **Support + anything:** a healer or shield caster turns a mid enemy into a priority puzzle (Hades Voidstone).
- **Area denial + charger:** the hazard limits where you can dodge to.

Test each pair: *does the mix change the answer to Priority or Position compared with each enemy alone?* If not, it is just more bodies.

---

## 1.2 Telegraphs: length, readability, colour and sound

### Hades' attack timing data [HadesData]

`PreAttackDuration` is the scripted hold before the attack fires (animation adds to what the player sees). `PostAttackDuration` is the recovery after it, which is the punish window.

| Enemy (biome) | Attack | Tell (s) | Recovery (s) |
|---|---|---|---|
| Wretched Thug (Tartarus) | club swing | 0.40 | **1.50** |
| Thug elite | shockwave | 0.20 | 0.80 |
| Wretched Lout (Tartarus) | belly slam | 0.66 | 1.10 |
| Wringer (Tartarus) | grab | 0.30 | 1.00 |
| Wretched Sneak (Tartarus) | stab after teleport | 0.10 | **1.75** |
| Bloodless (Asphodel) | melee | 0.42 | 0.45 |
| Bloodless Wave-Maker | wave fist | 0.80 | 1.50 |
| Bloodless pitcher | skull toss | 0.50 | 1.50 |
| Brightsword (Elysium) | sword | 0.42 | 0.0 (chains) |
| Brightsword | overhead | 0.50 | 0.50 |
| Greatshield (Elysium) | shield melee | 0.55 | 1.30 |
| Longspear (Elysium) | leap | 0.55 | 1.30 |
| Longspear | 3-thrust combo | 0.50 / 0.30 / 0.15 | 0.1 / 0.2 / 0.7 |
| Strongbow (Elysium) | split shot | 1.00 | 1.00 |
| Satyr Cultist (Styx) | single shot | 0.80 | 0.80 |
| Megaera (boss) | lunge | 0.82 | 1.20 |
| Megaera | whip combo 1-2-3 | 0.65 / 0.10 / 0.30 | 0.3 / 0.1 / **1.5** |
| Bone Hydra (boss) | lunge | 1.50 | 0.25 |
| Bone Hydra | dart volley | 1.30 | 1.00 |
| Bone Hydra | roar volley | 1.10 | **4.20** |
| Asterius (boss) | 5-hit axe combo | 0.80 / 0.25 / 0.40 / 0.35 / 0.30 | ... / **2.8** at the end |
| Asterius | armoured axe spin | 1.30 | 2.00 |
| Hades (boss) | cast beam | 2.00 | 1.40 |
| Hades | bident throw | 1.00 | 0.40 |

**What the table teaches:**
1. **Fodder and standard enemies tell for 0.3–0.5 s, heavy single hits 0.5–0.8 s, area and screen-wide attacks 1.0–2.0 s.** Telegraph length scales with the size of the threat, not with the enemy's tier.
2. **Recovery is where the design lives.** Big committed attacks leave 1.0–1.8 s of recovery (Thug 1.5 s, Sneak 1.75 s). That is the *reward for reading the tell*. A short tell with a long recovery (Sneak 0.1 / 1.75) is a "dodge on reflex, then punish" enemy; a long tell with a short recovery is a "get out of the way" enemy.
3. **Combos front-load the tell and shorten the later hits** (Longspear 0.50 → 0.30 → 0.15). The first tell warns; the later ones test rhythm. The longest recovery comes at the end of the combo.
4. **Bosses telegraph longer and recover much longer** (Hydra roar 4.2 s recovery), because they attack less often and each attack is an exam.

### Rules for telegraphs

- **Proportional telegraphs.** The longer and louder the tell, the bigger the attack. Cuphead's bosses follow this strictly [GMTK-Cuphead].
- **Three channels: pose, colour, sound.** Each big attack should read with any one of them alone. Use a held anticipation pose (exaggerated wind-up), a *reserved* danger colour that nothing harmless uses, and a distinct sound that starts at the tell, not at the hit [GMTK-Juice][Hodent].
- **One reserved danger colour.** God of War 2018's off-screen indicators use white for a nearby enemy, flashing red for an incoming melee attack and purple for an incoming projectile [Prima-GoW]. A colour code only works if it is never used decoratively.
- **Tells must be honest.** Players in Dead Cells singled out the enemies with *shorter and quieter* tells than the rest as the unfair ones, and the enemies they could clearly hear and see as fair [DeadCells-Steam]. Inconsistency is worse than shortness: a 0.3 s tell that is always 0.3 s is learnable; a tell that is sometimes cut is not.
- **No hits from off screen without a warning.** God of War found that enemies leaving the screen made players anxious and less aggressive, and added an aggression score that accounts for where each enemy is relative to Kratos, plus the indicators above [GoW-GDC]. Doom 2016 reduces enemy accuracy the faster the player moves [DoomAI].
- **Delayed and feint attacks are a spice, not a base.** Souls bosses use delayed swings to punish panic-rolling; used on fodder they read as unfair. Introduce them on a named elite or boss after the player has learned the honest version.
- **Show intent, not just the attack.** Halo's AI design goal: no hidden states; inform the player with language, posture, gesture and focus of attention [Halo-Illusion]. An enemy that visibly turns to face you before attacking is easier to read than one that attacks from any facing.
- **Readable at the game camera.** Squint test: in a still at the real camera distance, can you tell every enemy type and which one is about to attack in under a second?
- **Silhouette before detail.** Each role needs a distinct silhouette and size class; detail and colour come second [GMTK-Juice][Hodent].
- **Bayonetta rule: show remaining health on the body.** Kamiya asked that players read an enemy's remaining health from how it looks: shells fall off as it takes damage [Platinum-Bayo]. Health bars over every fodder enemy are clutter; body damage states and a bar on elites and bosses read better.

---

## 1.3 Attack tokens: who is allowed to attack

A token system caps how many enemies attack at once so that damage spikes are designed, not random.

- **Doom 2016** [DoomAI]: each attack *type* (melee, ranged, charged, etc.) has a limited pool of tokens. A demon must take a token to attack and returns it when done. Token counts rise on harder difficulties. Demons can *steal* a token from another demon that is worse placed, so the demon in front of the player is never left idle while one behind attacks. The AI cannot start a new attack while the player is in a glory kill.
- **Hades** [HadesData]: surround-style units have a `MaxAttackers` of 1 to 4 (most at 2) with a `StandOffTime` of 0.2 to 1.2 s and a `SurroundDistance` of 550 to 800 units: enemies circle at a distance and only a few commit at once. Separately, the *active enemy cap* (chapter 2) limits how many are alive.
- **Doom's inverted cover** [DoomAI]: instead of hiding, demons pick open spots near cover where the player can see and target them. Enemies should stand where they are a readable target.

**Tuning tokens:**
- Start with 1 melee + 1–2 ranged tokens early, rising to 2–3 + 2–3 late (Doom scales by difficulty; Hades varies by unit).
- Give separate pools per attack type, or a heavy attack will be blocked by a stream of light ones.
- Let a better-placed enemy steal a token (Doom), or enemies queue up behind the player and look broken.
- Hand tokens out on a short cooldown after an attack ends (Hades' stand-off times) so there is a rhythm of attack, gap, attack.
- **Tokens make fights fair; they also make them easy.** If the player can always kill the one attacker before the next commits, the room is a queue. Raise tokens with depth, or give each token-holder more threatening attacks, before raising HP.

---

## 1.4 Elites, modifiers and minibosses

### What Hades does [HadesData][HadesWiki-Pact]

- **Elites are a separate budget entry**, with armour (`HealthBuffer`) added on top of the base health and a higher budget cost. Example: Wretched Thug 160 HP, cost 10; Thug elite +480 armour, cost 26; Thug "super elite" (miniboss) +1500 armour, cost 100.
- **Elite types per room are capped by biome:** 1 in Tartarus, 2 in Asphodel, 3 in Elysium (5 in hard rooms) [HadesData]. A speedrun-balancing mod ramps the minimum elite types from 0 in the first third of a biome to 1 in the middle and 2 near the end [EncounterBalancer], which matches how the game feels.
- **Armour is a state change, not just more HP:** armoured foes ignore stagger until the armour breaks and are barely knocked back [HadesWiki-Armor]. So armour changes *which verb is good* (heavy hits and casts to break it, then the fast combo).
- **Elite perks** ("Benefits Package", +1 or +2 per elite under Heat) [HadesData]:

| Perk | Effect |
|---|---|
| Blink | Teleports to a random spawn point every 5.5–9 s, with a 0.5 s warning |
| Heavy Armor | ×1.5 health |
| Extra Damage | More damage |
| Death Spread Hit Shields | On death, gives nearby foes a shield that ignores one hit |
| Frenzy | +50% attack and move speed |
| Vacuuming | Pulls the player in |
| Beams (Tartarus only) | Adds beam attacks |
| Disguise (Asphodel only) | Looks like a normal enemy |
| Molten (Elysium only) | Leaves lava |
| Homing (ranged only) | Shots home |

### What Dead Cells does [DeadCellsWiki]

- Elites have a name tag and an aura, 20% resistance to crowd control, and higher attack, speed and health.
- The first time an elite is hit, and again at 50% health, time slows for a moment and the player is knocked away: a built-in "this is a big fight" beat.
- Below 50% the elite can teleport to the player if out of range, so it can't be kited forever.
- Elite abilities added later: invisibility (attack prompts still show), a clone that splits HP 55/55, rotating lasers, a crystal force field (immune until two crystals are destroyed; they respawn after 6 s), a crystal turret, an electric cage.
- Elites drop better gear (two levels higher).

### Rules

- **A modifier must change the question, not just the numbers.** Frenzy (faster tells) and Blink (it repositions) change how you fight; +50% HP only makes the fight longer. Prefer modifiers that change behaviour; use pure stat modifiers sparingly.
- **Mark elites clearly and consistently** (aura, size, name tag). Never disguise an elite in the first hours (Hades only adds Disguise as a Heat perk).
- **An elite should arrive once the player knows its base form.** Hades only lets an enemy appear in random mixes after its intro encounter has been completed (`RequiredIntroEncounter`) [HadesData].
- **Minibosses are elites with a room to themselves.** Hades Tartarus has one miniboss room: two armoured Bloodless, a Doomstone or a Wretched Sneak [HadesWiki-Chamber]. The miniboss version is the same enemy with armour, new attacks and a solo stage, which teaches the base enemy deeper.
- **Elites are a reward source.** Dead Cells and similar games drop better loot from elites; the risk/reward should be visible before the fight starts.

---

## 1.5 Enemy personality and "smart" behaviour

- **Tougher reads as smarter.** Bungie playtested Halo with weak and tough versions of the same enemies. With weak enemies, 36% of testers called it too easy and 20% called the AI "not intelligent"; with tough enemies, 92% called the difficulty about right, 0% too easy, 43% called the AI "very intelligent" and none "not intelligent" [Halo-Illusion]. Their rule: *smarter = tougher, tougher = smarter.* An enemy that dies before it can show its behaviour seems dumb, whatever its AI does.
- **Visible reactions sell intelligence.** Halo's enemies react with surprise, anger and awe, and have breaking points: flee in terror, berserk, retreat, defend [Halo-Illusion]. Grunts fleeing when their Elite dies is personality the player can exploit (kill the leader first).
- **Discourage boring tactics with negative reinforcement, and reward experimentation** [Halo-Illusion]. If camping a corner or mashing one button works, give an enemy whose behaviour punishes exactly that (Doom's AI moves in on a player playing peek-a-boo [DoomEternalGD]).
- **Things to avoid** (Bungie's list) [Halo-Illusion]: subtlety (players miss it), looking broken (an enemy stuck or idle), insufficient challenge. **Things to refine:** communication, animation, engagement distances.
- **Design owns the 3-minute scope, code the 30-second scope** [Halo-Illusion]: the encounter designer decides the role and strategic goal of a group over minutes; the AI makes good split-second choices. Don't ask the AI to invent the encounter.
- **Infighting is personality.** Doom 2016 tracks accidental damage between demon types to trigger infighting [DoomAI]; Nuclear Throne's bandits die to their own barrels [NTWiki]. Hazards and friendly fire that enemies suffer make the arena part of the toolkit.
- **Predictable actions, unpredictable consequences.** Halo threw out randomness as a goal and got unpredictability from reacting to an unpredictable player and situation [Halo-Illusion]. Randomise *which* enemy acts and *where*, never *how a known tell resolves*.

---

## 1.6 Health, hits-to-kill and damage per hit (exact data)

### Hades, Tartarus (biome 1), base values [HadesData]

Zagreus starts with 50 health. The Stygian Blade combo does 20 / 25 / 30 (75 per 3-hit combo); the Cast does 50 [HadesWiki-Blade][HadesWiki-Cast].

| Enemy | Health | Elite armour | Budget cost (elite) | Damage per hit | Base sword hits to kill |
|---|---|---|---|---|---|
| Numbskull (swarm) | 30 | +50 | 3 (7) | 3 | 2 |
| Wretched Pest (mines) | 40 | +60 | 8 (17) | 5 per mine | 2 |
| Brimstone (beam turret) | 60 | +90 | 8 (20) | 17 per beam | 3 |
| Wretched Witch (ranged) | 80 | +120 | 5 (15) | 5 | 3–4 |
| Skullomat (summoner) | 120 | (+500) | 10, max 4 | – | 5 |
| Wringer (grabber) | 140 | +230 | 11 (20) | 5 | 6 |
| Wretched Thug (heavy melee) | 160 | +480 | 10 (26) | 10 | 6–7 (about 2 combos) |
| Wretched Lout (charger) | 210 | +310 | 15 (35) | 8 | 8–9 |
| Wretched Sneak (assassin) | 300 | +700 | 7 | 4 dart / 8 jab | 12 |
| Doomstone | 850 | – | 80 | 34 per beam | (miniboss) |

### Hades, later biomes (base health / budget cost) [HadesData]

| Biome | Enemies |
|---|---|
| Asphodel | Bloodless 310 / 12 (elite +250 / 25); Bone-Raker 400 / 30; Wave-Maker 430 / 40; Inferno-Bomber 500 / 50 (max 2); Burn-Flinger 350 / 50; Skull-Crusher 420 / 40 (max 1); Spreader 150 / 20; Voidstone (shields allies) 350 / 20 (max 2) |
| Elysium | Flame Wheel 60 / 15; Splitter 250 / 35; Strongbow 450 / 55; Greatshield 650 / 70; Brightsword 700 / 45; Longspear 850 / 60; Nemean Chariot 1100 / 80; Soul Catcher 1100 / 60 |
| Styx | Crawler 1 / 10; Gigantic Vermin 1600 / 75; Satyr Cultist 1300 / 130 |

**Reading it:**
- Base enemy health rises about **4–5× from Tartarus to Elysium** (Thug 160 → Brightsword 700). That tracks the player's expected damage growth from boons, so hits-to-kill stays roughly level across the run. Health scales by *biome*, not by room.
- Within a biome, difficulty rises through the **budget** (more and harder enemies), **types** (more types per wave) and **elites**, not through per-room HP inflation (chapter 2).
- **Each enemy hit costs about 6–20% of base life** (3–10 of 50). Zagreus can take 5–15 ordinary hits before upgrades. That keeps every hit meaningful.

### Hyper Light Drifter [HLDWiki]

The Drifter has 5 health pips. The sword does 1 damage; the starting pistol holds 6 shots of 1 damage, and **each sword hit on an enemy gives back a shot**. After three slashes there is a lockout of about 0.3–0.4 s.

| Enemy | Health | Damage |
|---|---|---|
| Slime, Robot Spider, Crystal Spider, Vulture | 1 | 1 |
| Dirk Rifleman, Bomber Toad, Ninja Toad, Crystal Wolf, Vulture Acolyte | 2 | 1–2 |
| Dirk (basic melee), Crystal Knight Pistoleer | 3 | 1 |
| Bladebot | 4 | 1–2 |
| Dirk Rocketeer, Crystal Knight, Vulture Shaman | 5 | 1–2 |
| Plant Beast | 6 | 2 |
| Leaper | 7 | 1–2 |
| Crystal Brute | 9 | 1–2 |
| Dirk Gunman | 12 | 1 per bullet (7-shot burst) |

**Reading it:** fodder dies to one combo or less; the toughest regular enemy dies to about four combos. Each hit on the player costs 20–40% of life. Fights are short and lethal both ways. Alternating a shot and a slash ("plinking") roughly doubles damage while keeping the gun full, which is exactly the blade-refills-the-gun loop.

### Nuclear Throne [NTWiki]

The Bandit, the basic enemy, has 4 health and fires single bullets that do 3 damage, and it aims *after* firing, so its shots spray. It runs to keep its distance, so standing close stops it shooting. Each loop raises all enemy health by 5%; difficulty (the number of portals entered) raises the *number* of enemies.

### Targets this suggests (a starting point; tune by play)

| Tier | Hits-to-kill with the main attack, at the moment the enemy is introduced |
|---|---|
| Swarm / fodder | 1–3 hits (one combo or less) |
| Standard | 1–2 full combos |
| Heavy | 3–5 combos, or 1–2 combos after its armour or guard is broken by the right verb |
| Elite | 2–4× its base form, and a behaviour change |
| Miniboss | 15–40 s of focused fighting |

Damage to the player: an ordinary hit should cost **8–25% of starting life**; a heavy or area attack 20–40%. If the player can absorb more than about 15 ordinary hits without healing, individual enemies stop mattering.

---

## 1.7 Checklist for a new enemy

1. What question does it ask (one sentence)? Which verb is its best answer, and what is a second valid answer?
2. What happens if the player ignores it for 5 seconds?
3. What is its tell (pose, colour, sound), how long, and is that proportional to the damage?
4. What is its recovery or punish window, and what does the player get for using it?
5. Does it look different from every other enemy in silhouette at the game camera?
6. Which other enemy does it combo with, and how does that pair change Priority or Position?
7. What does its elite version change in *behaviour*?
8. Hits-to-kill and damage per hit against the tier table above.
9. Its budget cost and the maximum per room.
10. Its personality: what does it do when hurt, when alone, when its leader dies?
11. Where is it introduced alone, before it appears in mixes?
