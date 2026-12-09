# Industry methods for football-game movement feel and team AI (patents, developer talks, papers)

Scope: published techniques from Konami (PES/eFootball), Electronic Arts (FIFA/FC), Sports Interactive (Football Manager) and adjacent work, for HARIX (open-source, GameplayFootball/GRF C++ engine, PES 2021 feel on Android). Every claim has a source. Patent status and expiry figures are Google Patents' own estimates ("an assumption, not a legal conclusion"); check claims and legal status before shipping anything close to an active patent. Nothing here is legal advice.

Quick patent status table (what HARIX must watch):

| Patent | Owner | Topic | Priority | Status / est. expiry |
|---|---|---|---|---|
| US 7,588,493 B2 | Electronic Arts | Voronoi-diagram analysis of soccer positions (runs, passes, dribbles, marking) | 2001-10-26 | **Expired**, est. 2026-03-11 -> free to use |
| US 8,444,463 B2 | Konami Digital Entertainment | Pass-target selection button + control switch to receiver + auto pass after clear lane or 3 s | 2008-08-05 | Active, est. 2029-06-17 |
| US 8,398,487 B2 | Konami Digital Entertainment | "Press defense" command, blocked near own goal by a score-dependent distance, override after ~10 s | 2008-02-20 | Active, est. 2029-06-16 |
| US 9,180,371 B2 | Konami Digital Entertainment | Pass assistance: 8 candidate receiving spots around the ball holder, teammates sent to open ones | 2011-06-14 | Active, est. 2032-04-06 |
| US 10,765,944 B2 | Electronic Arts | ML models (logistic regression/NN) decide which animation outcome to trigger after an event | 2018-09-07 | Active, est. 2038-09-15 |
| US 12,508,508 B2 | Electronic Arts | Motion-inferred player characteristics from mocap + volumetric capture (soccer players) | filed ~2023 | Active (granted ~Dec 2025) |
| EP (Konami, EPO Board of Appeal) | Konami | Visual indicator of the ball holder and nearest passable teammate | (early 2000s) | Status not checked |

## Which Konami patents describe PES gameplay mechanics?

### Takeaway
Three Konami Digital Entertainment US patents on soccer gameplay were found and read in detail: pass-target selection with control switching (US 8,444,463), team "press defense" with a score-dependent no-press zone (US 8,398,487), and AI pass support via eight candidate receiving positions (US 9,180,371). All three are still active (to 2029 and 2032), so HARIX should not copy their claimed combinations, though the general ideas underneath (send a teammate into open space, have the nearest defender press) are older common knowledge. No Konami patent on locomotion, inertia, turning, trapping or dribble physics was found.

### Cited Findings
**US 9,180,371 B2 — pass assistance by candidate receiving positions (Konami, inventor Shin Tsuchiya)**
- Priority JP 2011-06-14, US grant 2015-11-10; Google estimates expiry 2032-04-06, status active — [Google Patents US9180371B2](https://patents.google.com/patent/US9180371B2/en)
- Problem: help the user pass by making a teammate move to an open receiving spot. When a user-team player holds the ball, **8 candidate positions** are set around the holder: 4 on the ±X/±Z axes at reference distance **L**, and 4 on the diagonals at **L·√2** (a square around the holder). The candidates move with the holder. The patent also allows other polygons, circles, or directions based on the holder's facing — [Google Patents US9180371B2](https://patents.google.com/patent/US9180371B2/en)
- Selection: the candidates are split into **3 groups** and at most one candidate per group is picked. A candidate is "open" if no opponent is within a set distance, or (alternative) by **time-to-reach**: distance ÷ running-speed parameter. It qualifies if the opponent's time ≥ a reference time and a teammate can get there first. Ties are broken at random or by picking the spot farthest from opponents — [Google Patents US9180371B2](https://patents.google.com/patent/US9180371B2/en)
- Assignment: the nearest teammate goes to each selected spot (one spot per teammate). A teammate is skipped if the spot is too far from its formation base position. The target may be nudged away from nearby opponents. The runner is highlighted (color, effect or marker). Loop at 1/60 s; ability parameters run 0–100; L and the thresholds are not given as numbers ("predetermined" or set from an options screen) — [Google Patents US9180371B2](https://patents.google.com/patent/US9180371B2/en)

**US 8,444,463 B2 — pass-target selection and control switching (Konami, inventors Toshiyuki Terada, Naoya Hatsumi)**
- Priority JP 2008-08-05; active, est. expiry 2029-06-17 — [Google Patents US8444463](https://patents.google.com/patent/US8444463)
- How it works: while A holds the ball, each press of a "pass target" button cycles a marker through teammates in order of closeness to the ball carrier (the goalkeeper may be excluded). Choosing B **switches user control to B**, and A becomes CPU-controlled. A keeps the ball with a dribble that stays out of a radius **R** around each opponent (the direction is corrected if the next step falls inside one), moving a distance D based on its speed. Every frame the game checks whether the lane A→B is clear (e.g., zero opponents between them). If it is, the pass goes automatically. If not, the pass is forced after a **3 s** reference period (a variant uses 3 s and 5 s for two buttons), with a controller rumble about **1 s** before it expires. A variant picks targets inside an angle **θ** of the aimed direction (closest wins). Update rate 1/60 s — [Google Patents US8444463](https://patents.google.com/patent/US8444463)

**US 8,398,487 B2 — "press defense" instruction (Konami, inventor Tadakatsu Izumi)**
- Priority 2008-02-20; active, est. expiry 2029-06-16 — [Google Patents US8398487](https://patents.google.com/patent/US8398487)
- How it works: when the opponent has the ball, the user or CPU can order a press. One or more defenders are picked (e.g., the one nearest the ball or the ball carrier) and each moves a set distance per frame toward the ball or the carrier. **Pressing is blocked while the ball carrier is inside a "restriction region"** in the presser's own half, within distance Da/Db of the goal line. That distance depends on the **score difference** (values D1<D2<D3<D4<D5, no numbers given) and may also be scaled by strength, CPU level and team ability. A counter overrides the block after about **10 s** (constant T) of the ball sitting in the region. Loop at 1/60 s — [Google Patents US8398487](https://patents.google.com/patent/US8398487)

**Other Konami soccer items**
- The EPO Technical Board of Appeal granted Konami a European patent (first refused) on a soccer system that identifies the ball holder and the nearest teammate the ball can be passed to, with a visual indicator of the pass target — [Game Developer: Konami Overturns Patent Ruling](https://www.gamedeveloper.com/game-platforms/konami-overturns-patent-ruling)
- Other Konami soccer-related filings surfaced but were not read: US 8,827,785 (character control based on "visibility"; mentions pass and shoot actions) — [FreePatentsOnline 8827785](https://www.freepatentsonline.com/8827785.html); US 2014/0120993 (the publication of US 9,180,371) — [Google Patents US20140120993](https://patents.google.com/patent/US20140120993?oq=inassignee:%22Konami+Digital+Entertainment%22); JP5735942B2 (game system where each user controls a designated player character) — [Google Patents JP5735942B2](https://patents.google.com/patent/JP5735942B2/en). A Justia class index (USPC 463/4, "simulated court game or athletic event") lists many more sports patents — [Justia class 463/4](https://patents.justia.com/patents-by-us-classification/463/4?page=2)
- Konami's own player-facing docs (not patents) describe PES mechanics such as the hold-to-contain/press defence lock-on in PES 2019 — [PES 2019 online manual](https://dds.konami.com/games/manual/pes2019/PS4/en/control_player.html) — and, for eFootball, more freedom in how the player traps the ball — [Konami eFootball gamescom 2021](https://www.konami.com/games/us/en/topics/1756/)

### Inferences
- Reimplementability for HARIX:
  - **Pass-support runs (US 9,180,371):** the underlying idea (teammates move to open space reachable before opponents) is generic. EA's expired 2001 Voronoi patent below already covers runs to "first-reachable" points. Build HARIX support runs on the Voronoi / time-to-reach (pitch-control) approach rather than on Konami's specific "8 candidates at L and L√2 in 3 groups, nearest teammate per group" scheme.
  - **Manual pass-target switch (US 8,444,463):** avoid the claimed combination (cycle button + control switch to receiver + CPU dribble for the holder + auto-pass on clear lane or timeout). HARIX's tap-on-pitch passing is a different input model.
  - **Pressing (US 8,398,487):** "nearest defender presses the ball" is old and generic. Avoid copying the specific "no-press zone near own goal sized by score difference + ~10 s override" logic. A pressing trigger based on pitch zone and tactic (e.g., FM-style Low/Mid/High block) is different in structure.
- The useful numbers for tuning feel are timings, not distances: 60 Hz logic and input scan, a 3 s auto-pass timeout, a ~1 s warning and a ~10 s press override. The patents deliberately leave distances unspecified.

### Gaps
- No Konami patent was found on locomotion, inertia, turning radius, first touch/trapping, dribble touch distance, or input buffering. Searches returned only passing and pressing patents. A direct Google Patents query (assignee "Konami Digital Entertainment" + "dribble" / "trap" / "turn") was not run within the tool budget.
- GB2365362A "Character control in team game" and EP1184059A1 "Game machine" turned up in results. Their assignee and contents were not checked — [GB2365362A](https://patents.google.com/patent/GB2365362A/en), [EP1184059A1](https://patents.google.com/patent/EP1184059A1)
- The EPO number and expiry for Konami's pass-indicator patent were not retrieved.
- No published Konami developer talk (GDC or CEDEC) on PES movement or AI was found in English sources.

## Which EA patents describe FIFA/FC movement, animation selection, positioning, tactical AI, HyperMotion and ML-driven NPCs?

### Takeaway
The most useful EA patent for HARIX is **US 7,588,493 (Voronoi analysis of soccer situations)**, and it has **expired** (est. 2026-03-11). It describes using Voronoi cells and vertices for off-ball runs, pass targets, dribble paths and marking, so HARIX can adopt it freely. EA's newer ML animation patents (US 10,765,944, active to 2038; US 12,508,508 on mocap + volumetric player style) are active. No patent was found that names HyperMotion, ML-Flow or FIFA's "Tactical AI" directly.

### Cited Findings
**US 7,588,493 B2 — "Methods and apparatus for analyzing a game situation using positional information in a game space" (EA; Jason Rupert, Geoffrey Harrower)**
- Priority 2001-10-26, filed 2002-10-22, granted 2009-09-15; **"Expired - Lifetime", est. 2026-03-11** — [Google Patents US7588493](https://patents.google.com/patent/US7588493)
- Worked example: a computer-controlled soccer team that analyzes the game in real time. Sites = each player's position, or a **forecast position offset forward by speed and momentum**. **Six diagrams** are built: each team with and without its goalkeeper, and both teams combined with and without goalkeepers — [Google Patents US7588493](https://patents.google.com/patent/US7588493)
- Computation: Fortune's sweepline algorithm, **warm-started from the previous frame's diagram** (players move little per update). The work can be **split over 3 frames** — [Google Patents US7588493](https://patents.google.com/patent/US7588493)
- Uses:
  - Offensive runs go to a Voronoi vertex the player can reach first, beyond the offside line.
  - Pass targets lie inside the receiver's cell, on the segment where the receiver reaches the ball first.
  - Dribbling heads for the vertex nearest a target point while avoiding opponents.
  - Marking candidates come from Voronoi neighbours or the Delaunay triangulation.
  - Situation recognition matches diagram topology (edge angles, lengths, cell areas) against stored situations.
  - Weighted or nonlinear distances based on attributes (strength, agility, speed) are mentioned, but no formula is given.
  - [Google Patents US7588493](https://patents.google.com/patent/US7588493)
- An open-source hobby project cites this patent as the basis for "Voronoi space ownership" support runs and pass targets — [classicFutbol PR #26](https://github.com/LopeWale/classicFutbol/pull/26) (secondary; the patent text above is primary).

**US 10,765,944 B2 — "Machine learning models for implementing animation actions" (EA; Cesar Dantas de Castro)**
- Priority 2018-09-07, granted 2020-09-08; active, est. expiry 2038-09-15 — [Google Patents US10765944B2](https://patents.google.com/patent/US10765944B2/en)
- Problem: decide physical outcomes such as "falls / does not fall" or a catch broken up after a contact event, instead of hand-written rules.
  - Inputs: event parameters (force, contact area and location, proximity, stance, speed, plus derived features).
  - Labels: developers replay recorded play and annotate the correct outcome.
  - Models: logistic regression (cheap) or neural nets, decision trees, random forests and others.
  - Outputs: mostly binary, chainable outcomes that call an animation subroutine at runtime.
  - The examples are American football, not soccer.
  - [Google Patents US10765944B2](https://patents.google.com/patent/US10765944B2/en)

**US 12,508,508 B2 — "Motion-inferred player characteristics" (EA)**
- Combines motion capture with volumetric capture to extract a player's style. The main example is soccer players, and an ML or statistical method finds frames showing a player's typical motions — [Google Patents US12508508](https://patents.google.com/patent/US12508508); [PatentArcade summary](https://www.patentarcade.com/video-game-patent/US12508508/motion-inferred-player-characteristics). The grant date is reported as 2025-12-30, while another listing gives 2023-10-09, which is likely the filing date — [Future of Gaming](https://futureofgaming.com/publications/patents/12508508-ea-patents-storage-efficient-system-for-authentic-player-animations)

**Other EA filings**
- EA filed a patent application on motion matching with a **periodic autoencoder** (a network that learns periodic or phase features from unstructured motion data), applied to rendering character poses — [Verdict / GlobalData](https://www.verdict.co.uk/data-insights/electronic-arts-files-patent-for-a-computer-implemented-method-for-motion-matching-in-video-games/). It does not tie the filing to soccer.
- US 10,839,215 B2 "Artificial intelligence for emulating human playstyles" switches between offence and defence AI models depending on possession. It is not soccer-specific — [Google Patents US10839215B2](https://patents.google.com/patent/US10839215B2/en)

**What EA has said publicly (marketing / Pitch Notes, not patents)**
- FIFA 22 HyperMotion: ML-Flow learns from **8.7 million frames** of 11v11 "Advanced Match Capture" and writes animations in real time (e.g., ball approach), with **4,000+ new animations** — [80.lv](https://80.lv/articles/ea-uses-machine-learning-for-animations-in-fifa-22); [EA HyperMotion page](https://www.ea.com/games/fifa/fifa-22/hypermotion?setLocale=de-de). One outlet reports 7.8M frames instead — [ScreenRant](https://screenrant.com/fifa-22-gameplay-trailer-breakdown-ai-improvements-ea/) (conflict; 8.7M is EA's own figure).
- FIFA 22 Tactical AI: attackers make "**up to 6× more decisions per second**". The defensive AI was rewritten to move as a unit, keeping shape and covering vacant space. The Defensive Awareness attribute matters most, and defensive work rate and fatigue strongly affect positioning — [EA FIFA 22 Pitch Notes (mirror)](https://linksinsight.co.uk/www.ea.com/games/fifa/fifa-22/news/pitch-notes-fifa-22-gameplay-deep-dive); [Operation Sports](https://www.operationsports.com/fifa-22-gameplay-improvements-deep-dive-part-1/). This is EA's own claim, with no base rate given.
- EA FC 25 "FC IQ": an AI model "powered by real-world data" drives off-ball behaviour through **Player Roles**: **31 roles, each with 1–3 Focuses, 52 combinations** at launch. Roles are tied to positions with a Familiarity level. Work Rate and Player Instructions were removed. HyperMotionV uses volumetric data from real matches — [EA FC 25 Pitch Notes: FC IQ deep dive](https://www.ea.com/games/ea-sports-fc/fc-25/news/pitch-notes-fc-25-fc-iq-deep-dive)

### Inferences
- **HARIX can use the Voronoi method freely:** per-frame Voronoi (or its continuous cousin, time-to-reach pitch control) over forecast positions gives support runs (vertices beyond the offside line that we reach first), pass targets (points in the receiver's cell where it reaches the ball first), dribble lanes and marking pairs (Delaunay neighbours). Warm-starting and splitting work over 3 frames suit a phone CPU (22 sites is trivial anyway).
- The role/focus split in FC 25 (role = base off-ball behaviour, focus = 1–2 tweaks, familiarity = how well the player does it) is a data-design pattern, not a patented algorithm (none found). It maps well onto GRF's per-player role and tactic parameters.
- EA's ML-outcome patent covers learned outcome classifiers that trigger animations. HARIX should keep outcome logic hand-tuned or physics-based, or use generic ML for which no EA patent claim was found, and read the claims before shipping a learned contact-outcome model.

### Gaps
- No EA patent was found that explicitly claims FIFA's locomotion system (inertia, plant-and-turn, "agile dribbling", stride/foot-planting) or input buffering. FIFA's "Real Player Motion" / "Player Impact Engine" patents were not located in the tool budget.
- No primary source gives FIFA's decision tick rate in absolute terms (only "6× more").
- The periodic-autoencoder motion-matching filing's number and status were not retrieved.

## What GDC (and similar) talks exist on football/soccer game AI or feel, and what do they claim?

### Takeaway
GDC has EA talks on FIFA animation (2010 turn-animation warping for responsiveness; 2022 HyperMotion full-match mocap -> ML-Flow) and the general motion-matching talk (Clavet, Ubisoft, 2016). No GDC talk on FIFA/PES positioning AI or on the Football Manager match engine was found; FM's engine is documented only in Sports Interactive feature articles. Rocket League's physics talk is the closest "feel" talk in an adjacent genre.

### Cited Findings
- **"Animation Warping for Responsiveness in FIFA Soccer"**, GDC 2010, Paul McComas and Jason Sanmiya (EA). Problem: mocap turns feel unresponsive. They warp turn animations **procedurally at runtime** so they still look right, and extend the method to any animation that must reach a given point at a given time. The talk compares warping with blending — [GDC Vault 1012342](https://gdcvault.com/play/1012342/Animation-Warping-for-Responsiveness-in). The abstract gives no numbers.
- **"FIFA 22's Hypermotion: Full-Match Mocap Driving Machine Learning Technology"**, GDC 2022 Animation Summit, Ryan Cardinal, Luke Shier and David Wong (EA). Content: a 90-minute 11v11 professional match captured with **Xsens inertial suits + LPS (local positioning system) tracking + static cameras**. The data improved athleticism and ball-physics realism and trained ML-Flow; the outline lists "Generic ML Runtime Inputs/Outputs" and "Training Deep Neural Network" — [GDC Vault 1027746](https://gdcvault.com/play/1027746/Animation-Summit-FIFA-22-s); [YouTube recording](https://www.youtube.com/watch?v=lJYmMCQ2r-0); [Class Central](https://www.classcentral.com/course/youtube-fifa-22-s-hypermotion-full-match-mocap-driving-machine-learning-technology-157943). Architecture and runtime cost are not on the public page (members-only).
- **"Motion Matching and The Road to Next-Gen Animation"**, GDC 2016, Simon Clavet (Ubisoft Montreal, For Honor). It introduces motion matching, presented earlier by Büttner and Clavet (2015) as a greedy approximation of Motion Fields — [GDC Vault 1022985](https://www.gdcvault.com/play/1022985/Motion-Matching-and-The-Road). Ubisoft La Forge later published "Learned Motion Matching" (Holden et al.), which compresses the motion-matching database with neural networks — [Ubisoft La Forge](https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching)
- Adjacent locomotion/AI talks on GDC Vault:
  - "Animation Driven Locomotion for Smoother Navigation" — [GDC Vault 1015387](https://www.gdcvault.com/play/1015387/Animation-Driven-Locomotion-for-Smoother)
  - "Managing the Movement" (IO Interactive and Havok), on combining path following and RVO avoidance with animation — [GDC Vault 1018060](https://gdcvault.com/play/1018060/Managing-the-Movement-Getting-Your)
  - Sebastian Starke's ML Summit talk on neural character control (basketball examples) — [GDC Vault 1027978](https://gdcvault.com/play/1027978/Machine-Learning-Summit-4-Years)
  - NetEase "AI Animator" real-time motion completion — [GDC Vault 1027981](https://gdcvault.com/play/1027981/Machine-Learning-Summit-AI-Animator)
- **Rocket League**: "It IS Rocket Science! The Physics of Rocket League Detailed", GDC 2018, Jared Cone (Psyonix) — [Rocket League news](https://www.rocketleague.com/news/rocket-league-at-gdc-2018); [Game Developer video](https://gamedeveloper.com/design/video-the-rocket-science-behind-i-rocket-league-s-i-physics). A secondary summary says the simulation runs at **120 Hz (~8 ms/frame)**, which is unverified — [Glasp summary](https://glasp.co/youtube/ueEmiDM94IE)
- **Football Manager match engine (Sports Interactive feature articles, no conference talk found):**
  - FM23 added **IK** to the engine and playback, reducing foot sliding and jitter and improving blends.
  - A **selection-criteria system using incoming/outgoing speed and velocity** picks key animations.
  - Animation data shrank to **1/30 of the previous disk size**.
  - Defensive AI improved at winning tackles, reading interceptions, and applying back and side pressure.
  - First touches can bobble and carry the pass's momentum.
  - Pressing is set as **Low Block / Mid Block / High Press** "line of engagement", plus wide or central pressing traps that funnel opponents.
  - AI managers assess each phase of the match to choose formations and roles.
  - [FM: Match AI and Animation](https://www.footballmanager.com/features/match-ai-and-animation)
- FM21: AMC and striker positioning were improved, and midfielders "actively look to **block passing lanes** rather than following the movement of the ball" — [FM21 Match Engine AI](https://www.footballmanager.com/news/match-engine-ai-fm21)

### Inferences
- **Turn warping (FIFA 2010)** is the most direct published answer to "stick turn latency": warp the mocap turn's root rotation and translation to the stick direction and target point instead of blending to a separate clip. It maps onto HARIX's pending "stick turn latency" work. No patent was found for it, but the abstract is all that is public.
- **Motion matching** is widely published (2015–2016) and has open implementations. Learned motion matching cuts memory, which matters on Android. Patent status was not checked (see Gaps).
- FM's speed-in/speed-out animation selection plus IK foot-locking is a cheap recipe that fits mobile and matches HARIX's pending "foot locking IK" task.
- FM's "block passing lanes instead of ball-watching" and Low/Mid/High block pressing levels are design rules that can be built on GRF's AI without touching any Konami claim.

### Gaps
- No GDC, nucl.ai or AIIDE talk on FIFA/PES **positioning or team AI** was found. A "FIFA positioning" GDC talk could not be confirmed to exist.
- No public Sports Interactive conference talk on the FM match engine was found.
- Motion-matching patents (Ubisoft or EA) and their status were not checked.
- The Rocket League 120 Hz figure is from a secondary AI summary and is unverified.

## What does academic work on football-game AI realism / believable soccer agents say?

### Takeaway
The best recent industrial-academic result is EA SEED's RL goalkeeper for EA FC 25 (2025). It shows a learned positioning policy can beat the hand-made keeper AI in save rate and that experts rate it more human-like. Older academic work (Mozgovoy et al.) shows that "behaviour capture" from human play gives believable team behaviour in a small 5-a-side simulator. Believability is usually judged by expert or human ratings, with some automated proxies.

### Cited Findings
- **EA SEED / EA Sports, "Human-Like Goalkeeping in a Realistic Football Simulation" (arXiv 2510.23216, 2025):**
  - Setup: an SAC agent controls **only keeper positioning** in FC 25. Actions are a relative XZ move vector plus a movement-intensity value. It observes ~110 normalized features (33 ego features, the 5 nearest opponents × 13, the 4 nearest teammates × 3).
  - Reward: catch/deflect, a dense reward for covering the area between the goal and the ball, and a **penalty for noisy movement** (humans save energy; the agent has infinite stamina).
  - Training: 5-layer 256-unit MLPs, 5 action repeats, 3-phase curriculum, network resets every 100k steps, 600k steps ≈ 18–24 h on one A6000.
  - Results: save rate **73.5% vs 65.6%** for the built-in AI over 2,000 shots; vs humans over 400 games, conceding rate 25.3% vs 29.1%; reaches top performance about 50% faster than plain SAC.
  - The built-in keeper is described as "hand-crafted, non-realistic, complex-to-maintain" and passive (covers the near post, leaves the far post); the RL keeper closes the angle.
  - Note: the abstract's "+10%" is ~6 points in the table.
  - [arXiv 2510.23216v1](https://arxiv.org/html/2510.23216v1)
- **Mozgovoy et al., "Believable Team Behavior: Towards Behavior Capture AI for the Game of Soccer"**: in a 2D 5-a-side simulator, AI learned from a human's play showed believable behaviour sharing the human's distinctive patterns — [PDF](https://mmozgovoy.dev/papers/mu11a.pdf); [ResearchGate](https://www.researchgate.net/publication/228411969_Believable_Team_Behavior_Towards_Behavior_Capture_AI_for_the_Game_of_Soccer)
- **"Learning Believable Player Movement Patterns from Human Data in a Soccer Game"** (IEEE): drives movement from real-player tracking data and validates it by comparing AI and professional actions — [IEEE Xplore 9061246](https://ieeexplore.ieee.org/abstract/document/9061246/)
- **Tencé & Buche**: an automated believability score that represents behaviour as vectors, so human reference data can be reused to judge many agents — [arXiv 1009.0501](https://arxiv.org/pdf/1009.0501)
- Off-ball valuation via multi-agent deep RL on real tracking data (useful as a reward or critic for support runs) — [arXiv 2305.17886](https://arxiv.org/pdf/2305.17886)

### Inferences
- For HARIX the transferable lessons are:
  - Penalize jittery, energy-wasting movement explicitly (an RL reward term, or a hand-tuned damping term).
  - The keeper should cover the goal–ball area and close the angle rather than sit on the near post.
  - Evaluate "feel" with expert A/B ratings plus fixed scenario suites (EA used a scenario test suite and 2,000-shot batteries).
- GRF already offers an RL environment, so an SAC keeper or positioning policy in the same style is feasible offline. The trained MLP (~5×256) is small enough for phone inference. No patent restriction was found on the paper's method, but its patent status was not checked.

### Gaps
- No AIIDE or IEEE CoG paper was found that compares FIFA/PES team AI quantitatively.
- The full IEEE 9061246 paper (authors, metrics) was not read.
