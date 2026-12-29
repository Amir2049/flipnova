# 7.0 BURN HIS FLEET (design)
The owner, 2026-12-29: "that is no action and nothing to be proud of". An action experience without equal, sound, feel, film shots, another level, stunning, a game from another world. Full freedom.

**What was wrong with 6.0:** it is a flight. He swings and runs; hardly anything is hit, nothing big breaks because of him. Action = I press, and something large happens at once, again and again.

**One sentence:** the king sends his war fleet, ships hung from giant strings in the burning sky, and the hero goes through it from enemy to enemy without touching the ground, and through the hearts of the ships.

**The new verb (same four buttons): FLASH STRIKE.** HIT with somebody in reach (15 m) = he is there. One blow, a blast, he bounces up, the next one is already marked. HIT again as he comes off = GOLD: faster, stronger, the blast takes the neighbours along. Red = not now: thorns that are out throw him back.

| what stands in his way | what it asks |
|---|---|
| rag: runs at him, one blow, flies as a stone into the others | hit |
| boom: carries powder. Hit him first and HE is the bomb | hit early |
| gun: big, three blows; its ball can be batted back into it | hit the ball |
| thorn: red spikes out and in | wait for the moment |
| tailor: big, six blows, a wave along the deck | jump |
| kite: stepping stone in the air between the ships | keep the chain |
| the king's great gun: a ball as big as a house | THREAD: swing it round and give it back |

**A ship:** break its guns -> its heart opens -> HIT: he goes THROUGH the ship, film shot, it breaks in two behind him, and he is already flying at the next one.

| | what | intensity |
|---|---|---|
| 0 | intro: broadside at the whale, it throws him | film |
| 1 | five kites over the abyss: HIT HIT HIT | .5 |
| 2 | THE NEEDLE: two guns, rags, powder | .7 |
| 3 | kites, balls from the next ship | .5 |
| 4 | THE SCISSORS: three guns, thorns, booms, a tailor | .85 |
| 5 | THE BURNING ONE: the ship blows up behind him, 110 m | 1 |
| 6 | up a ladder of kites | .5 |
| 7 | THE CROWN: three waves, guns, the great gun, the heart; the whole fleet goes | 1 |
| | end: the smoke has the king's face. NOW HIM | film |

Falling kills nobody (the whale throws him up again), it costs the chain.
Story: stars (6.0) -> his fleet (7.0) -> the king himself (3.0): three chapters, one after the other.

## What it became
Five ships: THE NEEDLE, THE SCISSORS, THE BURNING ONE (eleven pieces that go off behind him), THE TOWER (upwards, deck by deck), THE CROWN (waves, then the great gun). The end is his fleet burning and the whale rising; the button under it says NOW HIM.

**Film shots, all with the real figures of the game:** the first look (four cuts, 9 s, a tap skips it), through the belly of each ship and out while it breaks in two, the end (three cuts). ZOOM OFF in the settings takes the shots in between away.

## Measured (rules at the buttons, not people)
| | |
|---|---|
| clean pilot, FAIR | home in 46 s, 81 felled, longest chain 67, nothing lost; 61.7 s with the film, 11.5 s of it film |
| pilot up to 0.22 s late, forgetting presses, FAIR | 4 of 4 home, 62 s on average (48 to 75) |
| blind loops (mash, beat, mash and jump, all) in 150 s | none home |
| he against what is behind him (dE, wanted above 40) | 32 to 51; the wall of the tower was the worst (32), made lighter: 36 to 51 |
| loud | -16.5 and -17.3 LUFS, peak -4.7 dBFS (first try: -13.5) |
| a frame, lowest picture, processor graphics | 38 ms against 36 in THE STOLEN SKY |
| the same, highest picture | 189 ms against 116: the highest picture costs clearly more, AUTO steps down |
| frames over 75 ms without a shader cache, first 300 | 23 before, 9 after the rings of light were kept |

## Skills, what each found
`vfx-craft` (new): phases of a blast, the ring that was too bright. `combat-design`: red = not now, each foe asks something else, the ball that can be given back. `game-feel`: longer stop for GOLD, shake by size. `camera-systems`: the shot takes the eye after everything else and hands it back softly; the great gun must be in the picture before it fires. `game-visuals`, `godot-3d-essentials`, `godot-shaders`: crowd in one call each, the sky at war. `stylized-character`: five foes told apart by outline. `audio-design`: three of a kind, 3 dB lower. `game-ui-ux`, `design:ux-copy`: five little ships, two words at the thing. `level-design`: rise and rest between the ships. `design:design-critique`: nothing in front of him. `performance-optimization`: the ring built new at every blow. `design:accessibility-review`: flashes, no colour alone. `superpowers:test-driven-development`, `godot-gdscript-headless-testing`: 58 + 21 checks. `game-asset-pipeline`: sounds layered from recordings with a checked licence.

## Not known
Played by no person yet, on no phone; graphics here are drawn by the processor; nobody here can hear. FIERCE was only flown by the late pilot.
