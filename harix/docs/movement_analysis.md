# HARIX movement against real players (2026-12-04)

Compared to real, HARIX players run all the time, keep changing speed, flip direction while moving slowly, and
the team is about 20 m shorter than a real team. Each player holds his own zone about as well as real players do.

## Method

- **Real:** Metrica Sports' open tracking data, two professional matches with every player at 25 Hz, about 68
  player-hours, keepers left out.
- **HARIX:** two CPU-vs-CPU matches from the engine as shipped, recorded with `ZF_TRACK`
  (`match.cpp`) at the same 25 Hz. That is about 75 outfield player-minutes of play, counting only frames where
  the ball is in play.
- Both sets are smoothed the same way (0.2 s running mean) before speeds are taken.
- In HARIX the second half is turned round so each team always defends the same goal.
- Positional discipline is compared over windows of the same length (100 s).

Script: `harix/tools/analysis/movement_vs_real.py`

```
                                                real     HARIX
player-minutes                               4102.94     75.29
  time at    0-1 m/s %                           33.7      15.4
  time at    1-2 m/s %                           35.1       6.1
  time at    2-4 m/s %                           23.9      31.7
  time at  4-5.5 m/s %                            5.5      22.7
  time at  5.5-7 m/s %                            1.5      13.6
  time at     7+ m/s %                            0.4      10.4
mean speed                                      1.74      3.84
p99 speed                                       6.11      7.60
km per 90                                       9.39     20.76
time |a|>3 m/s2 %                               1.84     49.09
time |a|>6 m/s2 %                               0.38     30.68
turns >45deg in 0.2s at >4m/s %                 0.56      1.93
speed at sharp (>60deg/0.2s) turns              2.27      2.44
direction flips per player-minute               0.59      9.66
team length m                                  54.23     33.78
team width m                                   38.88     39.97
players within 10 m of ball                     3.62      4.47
nearest teammate m (median)                     9.88     10.13
herding: team moving one way (0..1)             0.79      0.72
player's spread round his own spot m           15.72     15.19
spread of the team's average spots m           18.24     17.49
animation switches per player-second                      3.71

HARIX animations by share of outfield player time:
    9.6%  media/animations/movement/idle/000_idlelevel1.anim
    4.5%  media/animations/movement/sprint/000_idlelevel1.anim_mirror
    4.4%  media/animations/movement/sprint/000_idlelevel1.anim
    3.5%  autogen [v3 b0] => [v3 b0 a0]
    3.4%  autogen [v3 b0] => [v3 b0 a0]_mirror
    2.9%  media/animations/movement/walk/000_accel.anim
    2.8%  media/animations/movement/walk/000_accel.anim_mirror
    2.1%  media/animations/movement/dribble/angled/D045.anim_mirror
    1.8%  media/animations/movement/dribble/angled/D045.anim
    1.5%  autogen [v2 b-44] => [v2 b-44 a0]
    1.4%  autogen [v2 b45] => [v2 b44 a0]_mirror
    1.2%  autogen [v1 b-44] => [v2 b-44 a0]
    1.2%  autogen [v2 b-44] => [v2 b-44 a0]_mirror
    1.2%  autogen [v1 b-44] => [v2 b-44 a0]_mirror
    1.1%  autogen [v2 b45] => [v3 b0 a0]
```

## What it means

| Finding | Real | HARIX |
|---|---|---|
| Time walking or standing (under 2 m/s) | 69% | 22% |
| Time above 5.5 m/s | 2% | 24% |
| Distance per 90 minutes | 9.4 km | 21 km, which is impossible |
| Time accelerating or braking harder than 3 m/s² | 2% | 49% |
| Direction flips while moving slowly (the jitter) | 0.6 per minute | 9.7 per minute, 16 times more |
| Team length (deepest to highest outfield player) | 54 m | 34 m |
| Players within 10 m of the ball | 3.6 | 4.5 |
| A player's spread round his own spot | 15.7 m | 15.2 m, realistic |
| Spread of the team's average spots | 18.2 m | 17.5 m, realistic |

Source of the short team: `TeamAIController` sets formation `depth = 0.45f` (teamAIcontroller.cpp:48).

## Caveats

- HARIX's sample is short: two matches of about 3.5 minutes of play each.
- Metrica's matches are from an unnamed professional league.

## The untouched engine gives the same numbers

The engine was built clean at zocram4cc commit `efd50d9`, without any of our patches. The only addition was the
`ZF_TRACK` recorder. It played on its own data with the same settings and seeds. Its numbers match ours, so the
movement comes from the engine as it is, not from our changes. The formation `depth = 0.45f` line has been in their
code since 2020.

```
                                                real     HARIX   untouched: HARIX
player-minutes                               4102.94     75.29   untouched: 76.35
  time at    0-1 m/s %                           33.7      15.4   untouched: 16.3
  time at    1-2 m/s %                           35.1       6.1   untouched: 6.4
  time at    2-4 m/s %                           23.9      31.7   untouched: 31.5
  time at  4-5.5 m/s %                            5.5      22.7   untouched: 22.7
  time at  5.5-7 m/s %                            1.5      13.6   untouched: 13.2
  time at     7+ m/s %                            0.4      10.4   untouched: 9.8
mean speed                                      1.74      3.84   untouched: 3.77
p99 speed                                       6.11      7.60   untouched: 7.58
km per 90                                       9.39     20.76   untouched: 20.34
time |a|>3 m/s2 %                               1.84     49.09   untouched: 50.87
time |a|>6 m/s2 %                               0.38     30.68   untouched: 31.73
turns >45deg in 0.2s at >4m/s %                 0.56      1.93   untouched: 1.90
speed at sharp (>60deg/0.2s) turns              2.27      2.44   untouched: 2.40
direction flips per player-minute               0.59      9.66   untouched: 10.49
team length m                                  54.23     33.78   untouched: 33.04
team width m                                   38.88     39.97   untouched: 39.47
players within 10 m of ball                     3.62      4.47   untouched: 4.95
nearest teammate m (median)                     9.88     10.13   untouched: 9.20
herding: team moving one way (0..1)             0.79      0.72   untouched: 0.71
player's spread round his own spot m           15.72     15.19   untouched: 16.45
spread of the team's average spots m           18.24     17.49   untouched: 15.54
animation switches per player-second                      3.71   untouched: 3.74
```
