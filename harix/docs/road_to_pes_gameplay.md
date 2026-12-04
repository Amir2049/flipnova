# HARIX: the road to PES-level gameplay (2026-12-04)

## The decision

**The target is PES-level gameplay. It is not PES-level graphics or animation.**

- **Reachable with open sources:** how players think, position themselves and move.
- **Not reachable with open sources, from start to finish:** the look and the animations.
  - PES 21 had a motion-capture studio with real players and hundreds of staff.
  - No free football mocap with a clear commercial licence exists.

Every task below serves the gameplay target.

## Where we stand

These are measured with `tools/analysis/movement_vs_real.py` against two real matches (Metrica). The full
numbers are in `movement_analysis.md`.

| | Real | HARIX before | HARIX with the HELIOS-style pacing (local, not yet in the patch) |
|---|---|---|---|
| km per 90 | 9.4 | 20.8 | 14.7 |
| direction flips per player-minute | 0.6 | 9.7 | 3.2 |
| time standing (<1 m/s) | 34% | 15% | 31% |
| time with \|a\| > 3 m/s² | 2% | 49% | 30% |
| team length | 54 m | 34 m | 34 m |

The two problems left:
- The team is too compact.
- Everyone is drawn to the ball, because nobody chooses a space.

## The sources, by how much they matter

Licences are as found on 2026-12-04. Check each LICENSE file again before copying code.

### 1. Positioning and team AI: the gameplay core

| Source | What it gives us | Licence | How we use it |
|---|---|---|---|
| Pitch Control + EPV (Spearman's model; Friends of Tracking, code by Laurie Shaw) | For every point on the pitch: who controls it and what it is worth to the attack | Repository licence not confirmed; the model is published | Write it ourselves. Each off-ball player looks for the free, valuable space near his formation spot instead of running at the ball. Runs on the Metrica data we already have. |
| TiZero (OpenRL-Lab) | A team AI trained by reinforcement learning on Google Research Football, which descends from the same GameplayFootball engine as zocram | Apache-2.0 (PyPI) | Study its team behaviour; maybe distil rules from it |
| TiKick (TARTRL) | The earlier system from the same group | Not confirmed | Reading only |
| HELIOS base | Off-ball pacing, Delaunay-triangulation formations | MIT (librcsc is LGPL: never ship it) | The pacing is done. The DT formations are next. |
| SkillCorner Open Data | Broadcast tracking of real matches | Repository says MIT | A second real reference besides Metrica |
| Metrica sample data | Two full matches of tracking at 25 Hz | Open sample | Already our yardstick |

### 2. Animation: will improve, will not reach PES

| Source | What it gives us | Licence | How we use it |
|---|---|---|---|
| ozz-animation | C++ animation runtime: blending, two-bone IK, aim IK | MIT | Foot locking (no skating) and turning the head and body towards the ball |
| Motion Matching (Daniel Holden; Ubisoft La Forge "Learned Motion Matching") | The method most big sports games use for smooth movement | Method is public; JLPM22/MotionMatching is MIT (Unity) | Take the method and write our own version for zocram |
| 100STYLE | About 4M frames of walking, running, sidestepping and idling | CC BY 4.0: commercial use allowed with credit ("The 100STYLE Dataset - Ian Mason") | Natural off-ball locomotion |
| CMU Mocap | General mocap | Allowed inside a sold product; the data itself may not be resold | A few extra clips |
| Football-specific mocap: shots, dribbles, first touches | — | None found with a clear commercial licence. Soccer-X and SoccerKicks are unclear; Alfheim is non-commercial. | Buy a pack with a commercial licence, or capture our own. This is the one item that costs money. |

### 3. Graphics: last, and the biggest job

| Source | What it gives us | Licence |
|---|---|---|
| Google Filament | A PBR renderer built for Android and GLES 3 | Apache-2.0 |

### 4. Research to learn from (no code to take)

- **PhysicsFC (SIGGRAPH 2025):** a physics-based football player that can move, trap, dribble and kick. It
  explains why kinematic game players look artificial. No code was found.

## Order of work

1. **Finish the off-ball pacing.**
   - Put it into `engine/patches/zocram-headless.patch`.
   - Spread the team out: formation depth, and the DT formations.
   - Target: team length close to 54 m.
2. **Pitch-control positioning for off-ball players.**
   - Target: players near the ball close to 3.6.
   - Target: the zone and spread numbers stay realistic.
3. **IK with ozz-animation:** foot locking and looking at the ball.
4. **100STYLE locomotion:** fill in the walking and jogging states.
5. **A licensed football animation pack:** needs a budget decision.
6. **Filament:** only if the gameplay is done and the phones can afford it.

Re-measure with `movement_vs_real.py` after every step. A change that does not move the numbers towards real does
not ship.

## Sources

- TiZero: <https://github.com/openrl-lab/tizero>, <https://arxiv.org/abs/2302.07515v2>,
  <https://libraries.io/pypi/tizero>
- TiKick: <https://github.com/TARTRL/TiKick>
- ozz-animation: <https://guillaumeblanc.github.io/ozz-animation>
- Learned Motion Matching:
  <https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching>
- Motion Matching (Unity, MIT): <https://jlpm22.github.io/motionmatching-docs>
- 100STYLE: <https://ianxmason.github.io/100style>
- CMU Mocap: <https://mocap.cs.cmu.edu/resources.php>
- Soccer-X: <https://arxiv.org/pdf/2411.16216>
- Alfheim: <https://datasets.simula.no/alfheim/>
- PhysicsFC: <https://arxiv.org/abs/2504.21216v2>
- LaurieOnTracking: <https://github.com/Friends-of-Tracking-Data-FoTD/LaurieOnTracking>
- SkillCorner Open Data: <https://github.com/SkillCorner/opendata>
- Metrica: <https://github.com/metrica-sports/sample-data>
- Filament: <https://github.com/google/filament>
