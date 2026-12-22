# كرباج (Korbag): playable prototype

One idea: **whatever you kill becomes a link of your whip, in the order you killed it.**

- One finger drags the hero. The whip behind it is simulated, and its speed is the damage. A slow whip only pushes.
- Three links of the same kind in a row fuse into one stronger link, and fusions can chain. So "which one do I hit next?" matters all the time.
- Red hits harder, orange explodes, yellow shocks its neighbours, blue freezes, purple cuts the whip.
- A bite takes one of three hearts, and 40% of the whip comes back to life as enemies.
- A beaten boss becomes a link you keep for the rest of the run, and gives a heart back.

`index.html` is the whole game: no libraries, no server, no music. It stores only the best score and the number of plays, on the device.

## Checks

`NODE_PATH=$(npm root -g) node prototypes/korbag/test.js [screenshot-folder]`

Plays with real touch input, then runs bots of rising skill and requires the better ones to kill more.
Bots show that skill pays and that a run ends. **They do not show that it is fun: only a person playing can.**

Keep it only if people start another run on their own, about ten times in a row. Otherwise drop it.
