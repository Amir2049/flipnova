# Mechanics Behind PES 2021 Gameplay Feel (PES 2017-2021 Fox Engine Generation)

Scope note: PES 2021 ("eFootball PES 2021 Season Update") reuses the PES 2020 game. Most named mechanics were introduced from PES 2017 to PES 2020 and carried forward. Labels used below: **[OFFICIAL]** = Konami press, product page or named Konami staff; **[PRESS]** = journalist or reviewer observation; **[COMMUNITY]** = modder or player documentation; **[INFERENCE]** = my own reasoning, not stated by any source.

Parts (a) to (f) of the objective are tagged inline: (a) weight/inertia/turning, (b) responsiveness/input delay, (c) first touch, ball physics, passing assistance and pass error, (d) dribbling, (e) teammate/CPU AI, (f) tempo/rhythm.

## Q1. What did Konami say officially about PES 2017-2021 gameplay features?

### Takeaway
Konami's official wording is qualitative and never gives numbers. Across the generation it describes one design idea: what happens with the ball depends on context. The receiving body part depends on the pass's height and pace, and pass and shot accuracy depend on player ability, posture, pitch position and pressure. Konami pairs this with a "more realistic pace" (PES 2018) and context-aware teammates (Adaptive AI 2017, Inspire 2020). Konami published no frame, millisecond or speed figures.

### Cited Findings
**(c) First touch / Real Touch lineage**
- [OFFICIAL] PES 2017 "Real Touch" was described as the system that "determines the many ways players receive a ball, dependent on the height and power of the pass, and the natural ability of the player". — [Gematsu, PES 2017 announcement](https://www.gematsu.com/2016/05/pro-evolution-soccer-2017-announced); [Konami EU topic 13633](https://www.konami.com/games/eu/en/topics/13633/)
- [PRESS] GameSpot: Real Touch gives finer control over receiving, such as dummies or redirecting the ball while dribbling. — [GameSpot feature](https://www.gamespot.com/articles/pes-2017-strengthens-its-core-and-prepares-to-stea/1100-6442351/)
- [OFFICIAL] PES 2017 "Precise Pass" was described as combining Real Touch with "real ball physics", and pass accuracy "uses the ability of the player with the ball" to determine how accurate each pass is. — [Konami EU topic 13606](https://www.konami.com/games/eu/en/topics/13606/); [Konami EU topic 13890](https://www.konami.com/games/eu/en/topics/13890/)
- [OFFICIAL] PES 2018 "Real Touch+": players receive the ball with permissible body parts (chest, head, legs), depending on the height and pace of the incoming ball. — [Operation Sports](https://operationsports.com/pes-2018-features-strategic-dribbling-real-touch-new-set-pieces); [PlayStation Blog EU](https://blog.eu.playstation.com/2017/05/17/pes-2018-announced-for-ps4-and-ps3-releases-14th-september/)
- [OFFICIAL] PES 2020 product page:
  - "Upgraded Trapping Mechanics: Players will now exhibit enhanced intelligence when interacting with an approaching ball."
  - "Improved Ball Physics: First-touch interactions will now be rendered with far greater realism… a finely-tuned ball control system that will allow them to manipulate the ball."
  - — [Konami PES 2020 product page](https://www.konami.com/games/eu/en/products/pes2020/)
- [OFFICIAL] PES 2020 "Context-Sensitive Kick Accuracy": "the accuracy of each shot and pass you unleash will change relative to how you're positioned on the pitch". Coverage of the same feature adds posture and pressure as inputs. — [Konami PES 2020 product page](https://www.konami.com/games/eu/en/products/pes2020/); [Operation Sports](https://www.operationsports.com/efootball-pes-2020-gameplay-improvements-revealed/)
- [OFFICIAL] PES 2019 shooting:
  - "New shooting mechanics including unique animation based on player and ball position, as well as balancing of ball speed based on player skill and shooting situation."
  - "New shooting mechanics will take into account improved ball physics, player and ball position, and player skills and shot styles."
  - — [Konami EU topic 14584](https://www.konami.com/games/eu/en/topics/14584/); [Konami PES 2019 product page](https://www.konami.com/games/eu/en/products/pes2019/)

**(a)/(f) Stamina, weight, tempo**
- [OFFICIAL] PES 2019 "Visible Fatigue": stamina affects performance and behaviour over the match. Players "give visual signs when they are suffering from fatigue, or simply not having enough energy to get back into position". — [Konami PES 2019 product page](https://www.konami.com/games/eu/en/products/pes2019/); [Konami EU topic 14584](https://www.konami.com/games/eu/en/topics/14584/)
- [OFFICIAL] PES 2018 promotional text: "Matches are played at a more realistic pace", while a new strategic dribbling system gives greater close control, including contextual shielding. — [Operation Sports](https://operationsports.com/pes-2018-features-strategic-dribbling-real-touch-new-set-pieces); [Konami EU topic 14160](https://www.konami.com/games/eu/en/topics/14160/)
- [PRESS] PES 2018 "plays at a slower pace than last year's entry", which the reviewer said made passing and shooting more satisfying. — [GamingBolt review](https://gamingbolt.com/pro-evolution-soccer-2018-review); [Yahoo Sports review](https://uk.sports.yahoo.com/news/pes-2018-review-konami-nails-latest-edition-realism-new-controls-unite-form-serious-fifa-contender-080001330.html)

**(d) Dribbling**
- [OFFICIAL] PES 2018 "Strategic Dribbling": a close-control system with contextual shielding. — [Operation Sports](https://operationsports.com/pes-2018-features-strategic-dribbling-real-touch-new-set-pieces)
- [OFFICIAL] PES 2020 "Finesse Dribble is an advanced technique that will allow you to snake between defenders with exceptional agility." It was developed with Andrés Iniesta as consultant on dribbling, first touch and ball mechanics. — [Konami PES 2020 product page](https://www.konami.com/games/eu/en/products/pes2020/); [RealSport101](https://realsport101.com/article/pes-2020-full-gameplay-breakdown-improved-ball-physics-first-touch-defending-adaptive-player-interaction)
- [OFFICIAL] Lennart Bobzien, Konami European brand manager, on Finesse Dribble:
  - "Even if you move the right stick a little bit to the right or left, the player will make a move." The input is a small right-stick deflection while dribbling, with no threshold-style trick input.
  - It is meant to be "easily accessible for beginners", with mastery requiring practice.
  - — [FourFourTwo](https://www.fourfourtwo.com/features/pes-2020-news-and-hands-impressions-finesse-dribbling-new-matchday-mode-and-revamped-master)
- [OFFICIAL] PES 2020: "several new Ronaldinho-inspired animation sets" were added. — [Konami PES 2020 product page](https://www.konami.com/games/eu/en/products/pes2020/)
- [PRESS] Trusted Reviews: Finesse Dribble is a right-stick input used while running and "feels more fluid" than earlier slow-down dribble features. — [Trusted Reviews](https://www.trustedreviews.com/reviews/pes-2020)

**(e) AI / teammates / defending**
- [OFFICIAL] PES 2017 "Adaptive AI" was described as constantly analysing playing styles and countering specific threats. — [Konami EU topic 13633](https://www.konami.com/games/eu/en/topics/13633/)
- [PRESS] CBS Sports example: repeatedly passing to the same winger makes the CPU send more defenders to that side. — [CBS Sports](https://www.cbssports.com/soccer/news/look-an-early-look-at-pro-evolution-2017-video-game)
- [OFFICIAL] PES 2020 "Adaptive Player Interaction: Inspire": "when a player renowned for his dribbling ability takes possession of the ball, his teammates will spread out". Off-ball spacing reacts to the ball carrier's skill profile. — [Konami PES 2020 product page](https://www.konami.com/games/eu/en/products/pes2020/)
- [OFFICIAL] PES 2020 "Authentic Defensive Behaviour": improvements were made "to accurately recreate every tense moment of play that occurs around the box". — [Konami PES 2020 product page](https://www.konami.com/games/eu/en/products/pes2020/)
- [OFFICIAL] Bobzien on defending:
  - "We've included loads of new animations, not only for the attacking side, but also for the defending side."
  - Defenders block shots "in a completely different way – a more realistic way".
  - — [FourFourTwo](https://www.fourfourtwo.com/features/pes-2020-news-and-hands-impressions-finesse-dribbling-new-matchday-mode-and-revamped-master)
- [OFFICIAL, later engine, eFootball 2022+] "Match-up" belongs to eFootball (Unreal), not PES 2021. Defenders approach a dribbler in smaller steps, always facing the opponent, which helps them stick a foot out and block passes and shots. It is triggered by holding the right trigger while moving; holding the left trigger performs "Dash and Match-up". The same page describes "Shoulder Charge" as bumping the ball holder; a charge from behind can be a foul. Useful because it makes explicit a PES-era defensive behaviour: short steps while facing the attacker. — [Konami eFootball new controls](https://www.konami.com/efootball/en/page/new_controls)
- [OFFICIAL] Advanced Instructions (PES 2021): up to 2 attacking and 2 defensive instructions can be preset on the Game Plan screen and toggled in-match with L2 + a D-pad direction. — [PES myClub Guide](https://pesmyclubguide.com/advanced-instructions/) (fan guide that relays in-game text); [MagicGameWorld controls](https://www.magicgameworld.com/efootball-pes-2021-ps4-special-controls/)

### Inferences
- [INFERENCE] Konami's recurring formula is "outcome = f(incoming ball height × pace, receiver's ability, posture/body orientation, pressure, pitch position)". This applies to the first touch (Real Touch/Real Touch+) and to pass and shot accuracy (Precise Pass, Context-Sensitive Kick Accuracy). For HARIX this maps to an error and trap-quality model with those 5 inputs. Error should never be a flat random value.
- [INFERENCE] Finesse Dribble per Bobzien (small right-stick deflection triggers a move) implies an analogue, low-threshold, directional sidestep. A starting point would be a lateral push-touch plus body shift that fires at a small deflection (perhaps around 0.2-0.3 stick magnitude; my guess) and is gated by a dribbling stat.
- [INFERENCE] "Inspire" and "Adaptive AI" suggest the off-ball AI has two inputs. One is a per-ball-carrier style lookup (a dribbler makes teammates widen the space). The other is a running tally of the opponent's attack channels, which shifts defensive cover toward the favoured side.

### Gaps
- I found no transcript of a 2019-2021 interview with Adam Bhatti, Seitaro Kimura or Kei Masuda that gives technical detail. The 2-hour Bhatti podcast on PES 2021 exists only as audio ([SoundCloud](https://soundcloud.com/user-560111559/lets-talk-pes-with-konami-senior-manager-adam-bhatti)).
- I could not verify the names "Intelligent Movement", "Deliberate Touch" or "Intelligent Ball Control" in any Konami source I fetched. The PES 2020 page uses "Upgraded Trapping Mechanics" and "Improved Ball Physics" instead.
- I found no official definition of Team Spirit, and no official numbers of any kind (frames, ms, speeds).

## Q2. What knobs do PES 2021 PC gameplay mods (Sider Lua modules) expose?

### Takeaway
Sider-based mods expose the engine's hidden tuning scalars:
- game tempo (a per-tick time constant)
- ball weight, stop force/friction and bounce
- player reaction speed
- an "agility and inertia" multiplier
- pass and shot error
- physical contact and shielding
- AI reaction time
- CPU pressing level
- defensive line height
- tackle aggression and accuracy
- stamina drain

That list is close to a ready-made parameter list for HARIX. The most quantitative item is the tempo table. Its values equal exactly 1,000,000/N for N = 48, 51, 54, 57, 60. That strongly suggests vanilla PES 2021 ("speed 0") runs its simulation at about 0.9× real time ([INFERENCE]).

### Cited Findings
**(f) Game speed / tempo**
- [COMMUNITY] SpeedServer (Nesa24 & Digitalfoxx, PES 2021 v1.07.x) default table: 18518.5185 = in-game setting 0; 19607.8431 = −1; 20833.3333 = −2; 17543.8596 = +1; 16666.6667 = +2. The notes say "LOWER THE VALUE FASTER THE GAMEPLAY". Their example "101 = Arsenal 17000 = 1.5 gameplay speed" sets tempo per home team. — [PESNewupdate SpeedServer](https://pesnewupdate.com/pes-2021-speed-server-by-nesa24/)
- [COMMUNITY] Another write-up describes the module as letting you set speeds the game itself can't, such as "+2" or "−2". — [pes-files SpeedServer](https://pes-files.com/pes-2021-speed-server-for-v1-07-02/)
- [COMMUNITY] Nesa24 GamePlay module defaults: `game_speed = 0.200`, `player_reaction_speed = 5`, `ball_weight = 3600.00`, `ball_stopforce = -0.50`, `shootingpower = 1000`. No ranges or units are documented. — [PESNewupdate Nesa24 GamePlay module](https://pesnewupdate.com/2021/11/pes-2021-gameplay-module-by-nesa24.html)
- [COMMUNITY] EmreCakir "ec26Tempo" sets game speed in-game; the author recommends 0.30 or 0.40. It requires Sider 7.4.1. — [pes-files EC Tempo-Speed Mod](https://pes-files.com/pes-2021-ec-tempo-speed-mod-gameplay/)
- [COMMUNITY] The Bromi Gameplay Core V1.1 setup tells users to set in-game speed to 0 for testing. It ships predefined Team Spirit values per profile. — [PeSoccerWorld Bromi Core](https://www.pesoccerworld.com/descargar/pes-2021-bromi-gameplay-core-v1-1-6190.html?lang=en)

**(a)/(c)/(d)/(e) EmreCakir ec26 parameter list (`Ec26_Profiles.ini`)** — all [COMMUNITY], from [pes-files EC Tempo-Speed Mod](https://pes-files.com/pes-2021-ec-tempo-speed-mod-gameplay/). Ranges are the author's suggested min and max; "+" means values beyond the max are possible.

| ID | Parameter | Range | Author's description |
|---|---|---|---|
| e1 | Foul threshold | 0.10–1.00+ | Lower = stricter referee |
| e2 / e3 | Yellow / red card probability | e.g. 500 vs 1000 | 1000 makes a straight red highly likely |
| e4 | Tackle aggression | 0.50–2.50+ | Higher = faster, more decisive tackles and more fouls |
| e5 | General stamina loss | 0.50–2.50+ | Players tire faster from about 2.0 |
| e6 | Dash stamina loss | 0.50–3.00+ | Drain while sprinting or dribbling |
| e7 | Pass error | 0.10–8.00+ | General pass inaccuracy |
| e8 | Shot error | 0.10–5.00+ | Shot accuracy and deviation |
| e9 | Physical contact | 0.50–2.50+ | Ball-holder strength and shoulder battles |
| e10 | Shielding strength | 0.30–2.00+ | Balance with e9: low e10 with high e9 makes players fall |
| e11 | Dribble skills | 0.50–2.00+ | Not described |
| e12 | Shot power bar fill speed | 0.50–5.00+ | |
| e13 | Ball friction | 0.50–2.50+ | Higher = ball stops faster, "heavy/muddy" feel |
| e14 | GK reaction | 0.50–1.50+ | |
| e15 | Player agility and inertia | 0.80–1.30+ | Lower = quicker dribbling and turns; higher = heavier turns |
| e16 | Ball bounce | 0.50–2.50+ | Off ground and players |
| e17 | AI reaction time | 0.70–1.30+ | Lower = quick "ping-pong" passing; higher = more dribbling, holding and mistakes |
| e18 | Advantage time | 0.50–5.00+ | |
| e19 | CPU pressing level | 0.50–5.00+ | Works alongside team tactics |
| e20 | Defensive line height | 0.50–2.00+ | Higher pushes the line toward midfield |
| e21 | Injury probability | 0.01–2.00+ | |
| ADV | DfTackleAccuracy | not stated | Negative values "break the engine": constant misses, fouls and penalties |

**Other mods**
- [COMMUNITY] Jostike's Gameplay Mod v1.04.03 changelog adjusts general speed, ball speed, the gravity and weight of the ball, and the speed of players approaching the ball. — [PES Modding, Jostike](https://www.pesmodding.com/2021/03/pes-2021-jostikes-gameplay-mod-v10403.html)
- [COMMUNITY] albinoRJ "Reaction Player & Ball Physics" (modules `player_reaction_plus.lua`, `ball_physic.lua`) is described as "Movement of players unlocked, run lighter, move more, better melee challenges, ball with better physics, and less bounce". No values are published. — [PES Modding, albinoRJ](https://www.pesmodding.com/2025/09/pes-2021-gameplay-reaction-player-ball.html)
- [COMMUNITY] eSim REALISTIC (tufkar84) 2.0 "completely revamped ball physics" and is installed via Sider's gameplay-loader. — [PESPatchs eSim](https://pespatchs.com/2021/08/pes-2021-esim-realistic-gameplay-mod.html)

### Inferences
- [INFERENCE, high confidence on the arithmetic] The SpeedServer values are exactly 10^6/54, 10^6/51, 10^6/48, 10^6/57 and 10^6/60.
  - That fits a simulation time step in microseconds. Each in-game speed step changes the effective tick rate by 3 Hz: setting 0 ≈ 54 Hz, −2 = 48 Hz, +2 = 60 Hz.
  - If the engine renders at 60 fps and advances the simulation by one such step per frame, then real-time speed is 54/60 = 0.90× at setting 0, 0.80× at −2, 0.85× at −1, 0.95× at +1 and 1.00× at +2.
  - In other words, vanilla PES 2021 at default speed would run about 10% slower than real football. This could be a key reason it "feels weighty and deliberate".
  - This interpretation is mine. The example "17000 = 1.5 gameplay speed" does not fit it (10^6/17000 ≈ 58.8, i.e. 0.98×), so the modder's "1.5" label may use a different scale. Treat the 0.9× figure as a hypothesis to verify, for example by timing a known-length ball roll or sprint in-game against a stopwatch.
- [INFERENCE] The ec26 list points at the dimensions where feel lives in PES. For HARIX the matching knobs would be:
  - a global inertia/agility scalar (e15, default 1.0, sane range 0.8–1.3)
  - ball rolling friction (e13) and restitution (e16)
  - pass and shot error multipliers (e7, e8)
  - AI decision latency (e17, 0.7–1.3×)
  - a pressing intensity scalar (e19)
  - defensive line height (e20)
  - a contact/shield balance pair (e9/e10)
- [INFERENCE] The repeated mod focus on "player reaction speed" (Nesa24 default 5; albinoRJ "run lighter") suggests that the community's main complaint about vanilla PES 2021 is response delay and heaviness. Modders shorten it. So vanilla's "realism" partly comes from deliberate reaction latency.

### Gaps
- None of the mod pages document units or internal semantics. That includes what `ball_weight = 3600` and `game_speed = 0.200` mean in physical terms, and whether `player_reaction_speed = 5` is frames. The Lua source would need to be downloaded and read; I did not do this, as the downloads sit behind file hosts.
- I found no evoweb thread content directly; search did not surface readable threads. "Smoke" and "Fuma" gameplay patches were not found in my searches.

## Q3. How do reviewers and players describe the PES 2021 vs FIFA 21 feel difference?

### Takeaway
Published comparisons describe the difference only in qualitative terms. In PES:
- the ball is not "magnetised" to feet
- play is more strategic and slower, with more 0-0 draws
- players feel grounded

In FIFA:
- play is faster, more arcade-like and higher scoring
- movement looks "on ice"

No review measures inertia, acceleration or AI decisions.

### Cited Findings
- [PRESS] PES 2020 review: the ball "does not feel magnetized to the players' feet". — [DualShockers review](https://www.dualshockers.com/efootball-pro-evolution-soccer-2020-review/)
- [PRESS] Counterpoint: PES 2020's first touch "translated to players taking an age to pass the ball". This is the cost side of realistic touch latency. — [SA Gamer review](https://sagamer.co.za/review-efootball-pes-2020-ps4/)
- [PRESS] FIFA 21 vs PES 2021: PES wins. On FIFA, the reviewer said "players' movements are super odd, as if they are playing on ice". — [Kakuchopurei](https://www.kakuchopurei.com/2020/10/fifa-21-vs-pes-2021-kkp-ultimate-football-game-showdown/)
- [PRESS] PES 2021 is "a more strategic, skill-based experience with realistic scoring". FIFA 21 is fast-paced, high-scoring "arcade" action with broken defence. — [Senses.se](https://www.senses.se/en/derby-fifa-21-vs-efootball-pes-2021/)
- [PRESS] PES 2020 aims to reflect real football, "so you will see many more scoreless draws". FIFA is more arcade-like and easier for newcomers. — [Goal.com FIFA 20 vs PES 2020](https://www.goal.com/en-gb/news/fifa-20-vs-pro-evolution-soccer-2020-which-one-should-i-get/1d81v9c1n7b5h15s3i1uhtwu5f)
- [COMMUNITY] Some players find Finesse Dribble slow and hard to use in practice. — [GamesRadar PES 2021 tips](https://www.gamesradar.com/pes-2021-tips/) (tips piece that also describes the right-stick input); [evoweb PES 2021 console discussion thread](https://evoweb.uk/threads/efootball-pes-2021-discussion-thread-consoles.83069/page-23) (forum thread, observation only)

### Inferences
- [INFERENCE] The combination of reviewer comments translates into measurable targets:
  - "Not magnetised": the ball separates from the foot after each touch, with visible loose-ball frames.
  - "Not on ice": high deceleration and turn cost; foot-planted turns rather than pivot-in-place.
  - "Slower, strategic, more 0-0s": a low tempo multiplier (see the 0.9× hypothesis in Q2), plus high pass and shot error under pressure.
- [INFERENCE] A HARIX validation target could be a goals-per-match distribution resembling real football (about 2.5-2.8 goals per match; general football knowledge, not sourced here). This would sit alongside a draw/0-0 rate that is not suppressed.

### Gaps
- I found no published side-by-side measurement of acceleration, turning radius or top-speed time between PES 2021 and FIFA 21. Neither did I find a YouTube analysis transcript with frame counts.

## Q4. Is there any frame-data or input-lag measurement for PES 2021?

### Takeaway
No. I found no Digital Foundry or community measurement of PES 2021 input latency in frames or ms. Only anecdotal Steam reports exist, which blame V-Sync and report "slow motion" or button delay on PC.

### Cited Findings
- [COMMUNITY] Steam users report input lag and a "slow motion/sluggish game" on PC, with V-Sync often blamed: "even without fps drops, input lag increases". — [Steam: Input lag](https://steamcommunity.com/app/1259970/discussions/0/3056241874931973220/); [Steam: slow motion/sluggish](https://steamcommunity.com/app/1259970/discussions/0/2841165820076609280/)
- [COMMUNITY] One user's claim that L1 "takes like 0.5 ms longer" is subjective, and the figure is implausibly small. It is not a measurement. — [Steam: Input lag](https://steamcommunity.com/app/1259970/discussions/0/3056241874931973220/)
- Reference conversion: one frame lasts about 16.7 ms at 60 Hz. — [Wikipedia: Lag (video games)](https://en.wikipedia.org/wiki/Lag_(video_games))
- Display-lag measurements of the same monitor model vary by up to about 16 ms or more, so any end-to-end PES figure is setup-dependent. — [Wikipedia: Display lag](https://en.wikipedia.org/wiki/Display_lag)

### Inferences
- [INFERENCE] The "slow motion" reports on PC fit the Q2 tempo hypothesis: a simulation running below 1.0× real time at default speed would feel sluggish. Players then blame "lag" for what is actually tempo plus animation commitment.
- [INFERENCE] For HARIX, PES's sense of response is likely not raw input latency. It is commitment: once a touch, turn or kick animation starts, it plays out. The mod knobs "player reaction speed" and "AI reaction time" (Q2) point to a deliberate per-player reaction delay. A measurable target needs HARIX's own instrumentation, for example:
  - frames from stick input to the first change in foot plant or velocity
  - frames from pass input to ball contact

  These should then be compared against frame-counted PES 2021 footage (60 fps capture), which would need to be produced locally.

### Gaps
- I found no frame counts for PES 2021 actions in any source: pass windup, turn duration, first-touch duration, Finesse Dribble animation length or sprint acceleration time. This would need original measurement from 60 fps capture.
- I found no source for Team Spirit's mechanical effect or for numeric values of PES player-speed or ball-speed constants. I am not quoting the in-game "Game Speed" option range (−2 to +2) from an official manual; it is evidenced only by mod docs (Q2).
