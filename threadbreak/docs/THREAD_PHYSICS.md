# The thread: how it pulls
Rules: `sim/player.gd` (his own thread), `sim/ties.gd` (threads between two things), numbers `sim/tune.gd`. Everything runs 120 times a second, whatever the screen does; no physics engine. Every number here is a first choice that held up in our own checks with scripted hands, not something established.

- **His own thread** is a rod with a length: speed along it is taken away, speed across it stays. It never pushes.
- **A thread between two things** pulls by `STIFF * stretch + DAMP * how fast it stretches`, never under 0, never over `MOST` (600). No length, no direction: nothing is divided by zero.
- **Elastic or tight**: if one end can move (weight, plate, horn) it is elastic and shortens. If neither can (rings, floor) it is tight: a floor to slide on, a bow, a bar across the beast's way.
- **How hard it pulls** is one number from 0 to 1 with four stages at .40, .70, .90: thin cyan; white and trembling; thick gold; red, fraying, about to snap. Shape and trembling say it too, not only colour, and nothing flashes. Over the last stage for 0.22 s (0.9 s on a winch) it snaps. The first three steps are the owner's; what happens above .90 is **own**, his text stops there.
- **Limits**: two at once, the oldest makes room; 1.6 to 19 m; 14 s; an end in his hand 6 s. Not through walls: a red cross says so before he presses.
- **Letting go**: one number from angle, speed and direction. Normal keeps the speed, then +5, +10, +15 %, a share of what he has, once, under the cap of 27 m/s.
- Checked by `tests/two.gd` (74 checks), among them: a weight tied for half a minute gains no energy; a sloping thread can be drawn without sliding off.
