<!-- Origin: https://github.com/cjdum/claude-gamedev-skills @ fcf1449 skills/action-combat-design | License: MIT (LICENSE copied alongside) | Vetted copy: markdown only, nothing executed. Left out: references 02 and 04 (waves, telemetry). Project rules win: no music, no AI-made assets, nothing copied from other games. -->

# 7. Sources

Tags in brackets are the ones used in chapters 1–6. "Read" means the page or file was opened and read while building this skill (October 2026); "cited" means it is a well-known source referenced from memory or a search summary and was not re-read. Everything is paraphrased; no long passages are copied.

## Primary data (exact numbers)

| Tag | Source | Status |
|---|---|---|
| [HadesData] | Hades (Supergiant, 2020) shipped Lua scripts, mirrored at https://github.com/zhang-wen-guang/Hades : `EncounterData.lua` (encounter templates, budgets, wave patterns, alive caps), `RunManager.lua` (`GenerateEncounter`, `FillEnemyTypes`, `FillEnemyCounts`), `EnemyData.lua` (health, armour, budget costs, max counts, surround AI, elite attributes), `EnemySets.lua` (biome sets, elite attribute lists), `WeaponData.lua` (enemy attack tell and recovery durations, player hit-slow parameters), `HeroData.lua` (player health, post-hit invulnerability), `CombatPresentation.lua` (screen shake, last-kill slow) | Read |
| [EncounterBalancer] | cgull, Hades EncounterBalancer mod (wave-count averages per biome, elite ramp): https://github.com/cgullsHadesMods/hades-EncounterBalancer/blob/main/EncounterBalancer.lua | Read |
| [HadesWiki-Enemies] | Hades Wiki enemy infoboxes (health, armour, damage), read via the wiki API: https://hades.fandom.com/wiki/Category:Enemies | Read |
| [HadesWiki-Pact] | Pact of Punishment: https://hades.fandom.com/wiki/Pact_of_Punishment | Read |
| [HadesWiki-Blade] | Stygian Blade: https://hades.fandom.com/wiki/Stygian_Blade | Read |
| [HadesWiki-Cast] | Cast: https://hades.fandom.com/wiki/Cast | Read |
| [HadesWiki-Armor] | Armor: https://hades.fandom.com/wiki/Armor ; armoured-foe behaviour also summarised from https://hades.fandom.com/wiki/Elysium | Read |
| [HadesWiki-Chamber] | Chamber (encounter types, minibosses, survival, trials): https://hades.fandom.com/wiki/Chamber | Read |
| [HadesWiki-Hydra] | Bone Hydra: https://hades.fandom.com/wiki/Bone_Hydra | Read |
| [HLDWiki] | Hyper Light Drifter Wiki: Pistol https://hyperlightdrifter.fandom.com/wiki/Pistol ; Sword https://hyperlightdrifter.fandom.com/wiki/Sword ; Regular Enemies https://hyperlightdrifter.fandom.com/wiki/Category:Regular_Enemies | Read |
| [NTWiki] | Nuclear Throne Wiki: Bandit https://nuclear-throne.fandom.com/wiki/Bandit ; Big Bandit https://nuclear-throne.fandom.com/wiki/Big_Bandit ; Enemies https://nuclear-throne.fandom.com/wiki/Enemies | Read |
| [DeadCellsWiki] | Dead Cells Wiki: Enemies (elites) https://deadcells.wiki.gg/wiki/Enemies ; Shieldbearer https://deadcells.wiki.gg/wiki/Shieldbearer ; Grenadier https://deadcells.wiki.gg/wiki/Grenadier | Read |
| [DeadCellsWiki-BSC] | Boss Stem Cells: https://deadcells.wiki.gg/wiki/Boss_Stem_Cells | Read |
| [DoomWiki-Chainsaw] | Chainsaw (Doom Eternal): https://doomwiki.org/wiki/Chainsaw_(Doom_Eternal) | Read |
| [DoomWiki-Belch] | Flame belch: https://doomwiki.org/wiki/Flame_belch | Search summary |
| [DoomWiki-Glory] | Glory kill: https://doomwiki.org/wiki/Glory_kill | Read |

## Talks, papers and developer write-ups

| Tag | Source | Status |
|---|---|---|
| [L4D-Booth] | Michael Booth, "The AI Systems of Left 4 Dead" (GDC/AIIDE 2009 slides): https://steamcdn-a.akamaihd.net/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf | Read (intensity model, build-up/peak/fade/relax) |
| [Halo-Illusion] | Chris Butcher and Jaime Griesemer, "The Illusion of Intelligence: The Integration of AI and Level Design in Halo" (GDC 2002): https://www.jmeiners.com/shamans/papers/ai/the_illusion_of_intelligence.pdf | Read (design goals, weak vs tough playtest numbers, racial roles) |
| [Halo-30s] | Engadget, "Half-Minute Halo: An Interview with Jaime Griesemer" (2011): https://www.engadget.com/2011-07-14-half-minute-halo-an-interview-with-jaime-griesemer.html | Search summary |
| [DoomGDC] | Kurt Loudy and Jake Campbell, "Embracing Push Forward Combat in DOOM" (GDC 2018): https://www.gdcvault.com/play/1024940/Embracing-Push-Forward-Combat-in ; video https://www.youtube.com/watch?v=2KQNpQD8Ayo | Cited (via [DoomAI]) |
| [DoomAI] | Tommy Thompson, "Cyber Demons: The AI of DOOM (2016)", Game Developer: https://www.gamedeveloper.com/design/cyber-demons-the-ai-of-doom-2016- | Read (tokens, inverted cover, pain states, accuracy vs speed) |
| [DoomEternalGD] | Game Developer, "The aggressive resource management of Doom Eternal": https://gamedeveloper.com/design/the-aggressive-resource-management-of-i-doom-eternal-i- | Read |
| [Shack-DoomEternal] | Shacknews, "Hell Razer: The Making of Doom Eternal", page 4 ("The Racecar and the Chess Pieces"): https://www.shacknews.com/article/116635/hell-razer-the-making-of-doom-eternal?page=4 | Read |
| [DoomEternal-PCGN] | PCGamesN on Doom Eternal's demons and Hugo Martin's "chess pieces": https://www.pcgamesn.com/doom-eternal/demons-video | Search summary |
| [Noclip-Doom] | Bethesda/Noclip, "Designing Demons": https://slayersclub.bethesda.net/en-AU/article/designing-demons-noclip | Read (teaser only; the video holds the detail) |
| [AdamAtomic-Doom] | Adam Saltsman, "Design of Doom Eternal": https://blog.adamatomic.com/post/613311014289768448/design-of-doom-eternal | Read |
| [GoW-GDC] | Mihir Sheth, "Evolving Combat in 'God of War' for a New Perspective" (GDC 2019): https://gdconf.com/news/see-how-god-wars-combat-evolved-match-its-new-camera-system-gdc | Search summary (off-screen anxiety, aggression scoring) |
| [Prima-GoW] | Prima guide, God of War UI (threat indicator colours): https://primagames.com/eguides/god-of-war-eguide/the-basics/user-interface | Search summary |
| [GD-GoWLevel] | Game Developer, "Level design case study: recreating the first level in God of War (2018)": https://www.gamedeveloper.com/design/level-design-case-study-recreating-the-first-level-in-god-of-war-2018- | Search summary |
| [DigiPen-Gorinstein] | DigiPen, "Eduardo Gorinstein delivers challenge and fun in Hades": https://digipen.edu/showcase/news/eduardo-gorinstein-delivers-challenge-and-fun-hades | Search summary |
| [Inverse-GodMode] | Inverse, Hades God Mode interview: https://inverse.com/gaming/hades-god-mode-interview ; Can I Play That, "Hades God Mode explained by Supergiant": https://caniplaythat.com/2021/08/11/hades-god-mode-explained-by-supergiant-games | Search summary |
| [Gungeon-QA] | Game Developer, "Q&A: The guns and dungeons of Enter the Gungeon": https://www.gamedeveloper.com/design/q-a-the-guns-and-dungeons-of-i-enter-the-gungeon-i- | Read |
| [Gungeon-Exit] | Game Developer, "Building Enter the Gungeon's dungeon-climbing spin-off Exit the Gungeon": https://gamasutra.com/design/building-i-enter-the-gungeon-i-s-dungeon-climbing-spin-off-i-exit-the-gungeon-i- | Search summary (hitboxes) |
| [Platinum-Bayo] | PlatinumGames blog on Bayonetta's enemy design: https://platinumgames.com/official-blog/article/1365 ; Kamiya interview in the Let's Play Archive: https://lparchive.org/Bayonetta/Update%2047 | Search summary |
| [Superjump-Sekiro] | Superjump, "The Art and Science of Sekiro's Combat": https://www.superjumpmagazine.com/the-art-and-science-of-sekiros-combat/ ; counterpoint, Game Wisdom, "Breaking Down Sekiro's Combat": https://game-wisdom.com/critical/breakdown-sekiros-combat-broken | Search summary |
| [DeadCells-Steam] | Steam discussion on Dead Cells enemies with shorter, quieter tells: https://steamcommunity.com/app/588650/discussions/0/1813170373215338482 | Search summary (player opinion, not developer) |
| [Wired-Halo3] | Clive Thompson, "Halo 3: How Microsoft Labs Invented a New Science of Play", Wired (2007): https://www.wired.com/2007/08/ff-halo/ | Cited (site blocked fetching) |
| [Chen-Flow] | Jenova Chen, "Flow in Games" (MFA thesis, 2006): https://www.jenovachen.com/flowingames/Flow_in_games_final.pdf | Cited |
| [Hunicke-DDA] | Robin Hunicke, "The Case for Dynamic Difficulty Adjustment in Games" (ACE 2005): https://dl.acm.org/doi/10.1145/1178477.1178573 | Cited |
| [Hodent] | Celia Hodent, *The Gamer's Brain: How Neuroscience and UX Can Impact Video Game Design* (CRC Press, 2017); https://celiahodent.com | Cited |
| [Screenshake] | Jan Willem Nijman, "The Art of Screenshake" (INDIGO 2013): https://www.youtube.com/watch?v=AJdEqssNZ-U | Cited |

## Game Maker's Toolkit (summarised in the game-design skill's notes)

| Tag | Video |
|---|---|
| [GMTK-4Ps] | "The 4 'P's of DOOM's Amazing Combat": https://youtu.be/I9ZsFT_eqXY |
| [GMTK-WhatWeLearn] | "What We Can Learn From DOOM": https://youtu.be/yuOObGjCA7Q |
| [GMTK-Cuphead] | "How Cuphead's Bosses (Try to) Kill You": https://youtu.be/F8T6Ul4aHTI |
| [GMTK-AI] | "What Makes Good AI?": https://youtu.be/9bbhJi0NBkk |
| [GMTK-Juice] | "Secrets of Game Feel and Juice": https://youtu.be/216_5nu4aVQ |
| [GMTK-Combat] | "What Makes a Good Combat System?": https://youtu.be/8X4fx-YncqA |
| [GMTK-PacMan] | "What Pac-Man Brought to Game Design": https://youtu.be/S4RHbnBkyh0 |
| [GMTK-DeadSpace] | "The Design of Dead Space" Part 1: https://youtu.be/m5A0qttazXo ; Part 2: https://youtu.be/A1x6Jy2CYNo |
| [GMTK-Depth] | "Depth, Mastery, and Vanquish": https://youtu.be/IG8LVpuzYls |
| [GMTK-Downwell] | "Downwell's Dual Purpose Design": https://youtu.be/i5C1Uj7jJCg |
| [GMTK-Hard] | "What's The Point Of Hard Games, Anyway?": https://youtu.be/Ip5pYl-MuYs |
| [GMTK-Axe] | "Forging God of War's Leviathan Axe": https://youtu.be/vwbz9gxoQFg |

## Cross-references

- `../../game-design/references/03-combat-enemies-bosses.md` (GMTK and Indie Game Clinic principles on combat, enemies, AI, encounters and bosses), `05-difficulty-accessibility.md`, `07-feel-feedback-readability.md`.

## Gaps (not found or not verified this session)

- No published per-room damage-taken targets for Hades; the targets in chapter 4 marked "suggested" are this skill's.
- No primary source for Devil May Cry's enemy design philosophy was found; DMC and Bayonetta points rest on Kamiya's Bayonetta interview and common knowledge of the games.
- The Doom GDC talks and the God of War GDC talk were summarised second-hand; their recordings on GDC Vault hold more detail.
- Exact Doom Eternal token counts and Blood Punch timings were not found.
