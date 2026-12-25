# 12.0: two friends and a belt (2026-12-25)

The owner: "in all honesty, rate the modes, see what the main direction of the game is, and do it. Then publish it, but make the file smaller."

## 1. The marks, honestly
Out of ten, for this game. From the measurements of 11.4 (bots, `mizan/modes.mjs`) and from what each one asks of a player. **An opinion with numbers behind it, not a vote of players.**

| Mode | Mark | Why | Now |
|---|---|---|---|
| 2 VS 2 with a friend | 9 | it is what the owner asks for again and again; 24 flights a minute, nobody waits long; talking to each other is half of the fun | **the game** |
| BRAWL | 8 | the most flights of the big fights (27), the belt to win; a quarter of the time is spent as a ghost | **the game, alone** |
| LAST STAND | 7 | 38 flights a minute, one hill, one clear question: how long | stays |
| OLD SCHOOL | 7 | the fight without anything on top; close to BRAWL for a new player | stays |
| GIANT ROAD | 7 | thirteen goals, alone or together | stays |
| SKY FIGHT | 6 | nothing else is like it, but a third of the time is quiet | stays |
| MINI GAMES | 6 | short and different; none is deep, they are the break between fights | stays, as one card |
| KO RUSH | 5 | BRAWL with a clock: nobody would miss it next to BRAWL | off |
| COLOSSUS | 5 | a good idea, but another game with rules of its own (clay, no power-ups); the giants live on GIANT ROAD | off |

## 2. The direction
**A funny fight for you and a friend, for one belt.** Everything on the first screen is that:
- two buttons of the same size: **FIGHT** (alone) and **WITH A FRIEND**. Under them, small: MORE GAMES, MY FIGHTER, MORE. Before, a player had six doors and had to know the difference between them.
- WITH A FRIEND asks one thing: two phones or this screen. Everything else is set.
- **2 VS 2 with a friend is a title fight now.** Until this version it led nowhere: one won, and nothing had changed. The two bots are the one who holds the belt (or wants it) and a helper.
  Win and the belt is yours, with his parts for the workshop; lose and it is gone. The harder the more often it is defended, as alone.
- **There is one belt for two people: whoever knocked out more in the match wears it.** Friends on one side, and still something to argue about.
- MORE GAMES: six cards (the mini games, 2 VS 2 with a bot at your side, four other fights).

Design review: *verb* none new; *read* the belt is on somebody's hips and on his card; *decision* help your mate or take the knock-out yourself; *agency* only the players' knock-outs count;
*engines* the same on both. Nothing was added to a fight.

Online the device that opened the room brings its belt and its rival; the other device is sent them (`cfg.two`, cleaned in `cleanPair`). A win counts on the friend's own belt too, a loss costs
the friend nothing: nobody loses a belt in somebody else's fight. With each on another side, or with three or four people, it is a plain 2 VS 2.

## 3. The size
| | 11.4 | 12.0 |
|---|---|---|
| the one-file game (.html) | 30.5 MB | 16.5 MB |
| the Android app (.apk) | 20.8 MB | 12.9 MB |
| the published site on disk (live 9.0: 23.5 MB) | 25 MB | 17.5 MB |

- The models of the full picture had far more triangles than a screen can show (the island 405,000). They keep 30 to 42 % of them when the game is built (`KEEP` in `tools/squeeze.mjs`, with the simplifier that already made the
  phone models). Surfaces move by 1 to 2 mm on a body. Looked at side by side in the game, far and close. The files in `public/` stay as Blender wrote them.
- In the one-file game the code is zipped too. The fonts come once, in one format, with the letters the game writes.
- The four maps no menu leads to are not in the published game (`tools/unused.mjs`).

The one-file game first did not start at all: its code was looked up by the name `game`, and the canvas has that name. `mizan/packaged.mjs` found it.

## 4. Not known
No person has played it. How strong two bots with a belt are against two people is not measured. The marks are mine. No real phone was used.
