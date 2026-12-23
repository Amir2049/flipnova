# GIANT ROAD: design (3.0)

COLOSSUS answers "what do I do now?". It did not answer "what do I do tomorrow?". Reviews of games of this kind name the same
weakness again and again: great for an evening, then nothing to come back for, and little for somebody on their own. The Giant
Road is that reason: thirteen giants in a row, alone or with friends, each a small riddle, with a medal that can be bettered.

## The rule, turned round
He starts as the giant and has **all** the clay. You start small.
1. Knock it off him. It lies there for a while, then **crawls back to him** like a caterpillar.
2. Pick it up first. Every lump you carry is one he does not get back, and it makes you bigger.
3. With 20 you grow: **giant against giant**, for ten seconds, then you are down to nine.
4. At two thirds and at one third he roars and his rule gets worse. A third that is lost stays lost.
5. A hundred seconds. What is left of them is the medal: 40 % gold, 20 % silver, anything bronze.

No new button. Everything learned in COLOSSUS counts here: climbing (two lumps from the top, and it spoils his big move),
bombs, crates, slams, signatures. A hunter who falls is back in two seconds with half his clay. The giant can be thrown off
as well: it costs him a tenth, and he comes back.

## Thirteen rules
| # | Giant | Rule | What a good player does |
|---|---|---|---|
| 1 | Gallo | his clay crawls home; chicks fetch it | picks up first, punches the chick |
| 2 | Hongo | spores burst where you stand | keeps moving |
| 3 | Cacto | a fist from the front hurts the fist | gets behind him, climbs, bombs |
| 4 | Yeti | a shell of ice | bombs, crates, slams; then everything at once |
| 5 | Croco | eats what lies about | fights where he can scoop |
| 6 | Faraon | mummies, made of clay | eats the mummies |
| 7 | Buzo | a wave over the whole island | jumps it |
| 8 | Hueso | falls apart, then stands up again | takes his bones |
| 9 | Tornillo | steel, but steams after his big move | waits, dodges, hits then |
| 10 | Pulpo | a whirlpool, for people and clay | runs out, comes back |
| 11 | Calabaza | bombs from the sky | gives them back |
| 12 | Rayo | jumps two, three, four times | lets him miss |
| 13 | Titan | some of all of it | everything |

## Around it
- The next giant opens when the last one is down. Medals and best times are kept on the device (`roadBook.js`, with a copy).
- Gold unlocks that fighter in **midnight clay**, a sixth colour to wear anywhere, online too.
- Two losses in a row to the same giant and he comes back "sore": 7 % less clay, up to four times. A win resets it. Never online,
  where both must have the same giant.
- The losing screen says how much was left on him and repeats his one line.
- Online the host picks the giant; both get the medal.

## Not done on purpose
No health bars, no levels, no currency, no energy, no purchases. No new controls. Friends cannot hurt each other here.

## Measured (bots stood in for people)
`node mizan/road.mjs --boss all --hunters 1|2 --skill 0.6`; read it as "harder or easier than", not as a promise.
| # | Giant | One bot: won / fought | Two bots: won / fought |
|---|---|---|---|
| 1 | Gallo | 2/2 | 1/1 |
| 2 | Hongo | 2/2 | 1/1 |
| 3 | Cacto | 1/2 | 1/1 |
| 4 | Yeti | 4/8 | 1/1 |
| 5 | Croco | 2/2 | 1/1 |
| 6 | Faraon | 2/4 | 0/1 |
| 7 | Buzo | 1/2 | 1/1 |
| 8 | Hueso | 1/2 | 1/1 |
| 9 | Tornillo | 2/4 | 1/1 |
| 10 | Pulpo | 2/2 | 1/1 |
| 11 | Calabaza | 2/2 | 1/1 |
| 12 | Rayo | 2/4 | 0/1 |
| 13 | Titan | 2/2 | 0/1 |

One bot alone won 25 of 38 fights, two together 10 of 13; most wins took 40 to 90 of the 100 seconds. These are few fights: enough
to find a giant nobody can beat (the Yeti was one, 0 of 2, before he lost ice and two lumps), not enough to rank them. The order is
the order in which their rules are easiest to understand, not a measured curve.

**Found by the tests and fixed:** the skeleton could never stand up again against one hunter (his bones were worth more than
the "lost third" let him keep); a giant's bar changed its picture to whoever grew next to him; an arm that reeled in a crate
while it broke stopped the game; bots backed away from the robot over the edge.
