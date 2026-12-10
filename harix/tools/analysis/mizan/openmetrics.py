"""MIZAN numbers taken from published sports-science models through floodlight (MIT, Raabe et al. 2022, JOSS),
not written by us:

- metabolic power (di Prampero & Osgnach, running cost after Minetti & Pavei): the energy a player spends per kg
  per second to move at his speed AND acceleration. A stop-start mover pays for every hard start, so it shows
  jerky movement in a unit sports science already uses. 20 W/kg is the usual "high power" line (Osgnach 2010).
- space control (discrete Voronoi): the share of the pitch each team reaches first. Who owns the space, not
  only where the ball goes.

Both read the same 10 Hz smoothed positions as metrics.kinematics, so every source is measured the same way."""
import numpy as np

import scout

NAN = float("nan")
HIGH_POWER_WKG = 20.0
SPACE_HZ = 1.0             # Voronoi frames per second of play
SPACE_XPOINTS = 50         # mesh columns over 105 m (about 2 m cells)
SPACE_MIN_PLAYERS = 9      # per team on the track for a frame to count
PITCH_X, PITCH_Y = 52.5, 34.0
FAR = 1.0e4                # a player not on the track sits here and owns nothing


def metabolic(m, kin, outfield):
    """mean metabolic power (W/kg) and share of time above HIGH_POWER_WKG, outfield players in play"""
    from floodlight import XY
    from floodlight.models.kinetics import MetabolicPowerModel
    ps = [p for p in outfield if "xy" in kin[p]]
    if not ps:
        return dict(met_power_wkg=NAN, hi_power_pct=NAN)
    xy = np.concatenate([kin[p]["xy"] for p in ps], 1)
    model = MetabolicPowerModel()
    model.fit(XY(xy, framerate=10))
    mp = model.metabolic_power().property
    vals = np.concatenate([mp[:, i][kin[p]["present"] & kin[p]["inplay"] & ~np.isnan(mp[:, i])]
                           for i, p in enumerate(ps)])
    if not len(vals):
        return dict(met_power_wkg=NAN, hi_power_pct=NAN)
    return dict(met_power_wkg=float(np.mean(vals)), hi_power_pct=float(np.mean(vals > HIGH_POWER_WKG)))


def _team_xy(m, team, frames):
    ps = [p for p in m.pos if m.team[p] == team]
    a = np.stack([m.pos[p][frames] for p in ps], 1)            # (T, N, 2)
    cnt = np.sum(~np.isnan(a[:, :, 0]), 1)
    return np.nan_to_num(a, nan=FAR).reshape(len(frames), -1), cnt


def space(m, dirs, own):
    """share of the pitch (0..1) the team in possession reaches first, and its share of the attacking third"""
    r = dict(space_poss_pct=NAN, space_att_third_pct=NAN)
    if dirs is None or not (own >= 0).any():
        return r
    from floodlight import XY, Pitch
    from floodlight.models.space import DiscreteVoronoiModel
    step = max(1, int(round(scout.HZ / SPACE_HZ)))
    frames = np.arange(0, m.n, step)
    frames = frames[m.inplay[frames] & (own[frames] >= 0)]
    if not len(frames):
        return r
    xy0, c0 = _team_xy(m, 0, frames)
    xy1, c1 = _team_xy(m, 1, frames)
    keep = (c0 >= SPACE_MIN_PLAYERS) & (c1 >= SPACE_MIN_PLAYERS)
    frames, xy0, xy1 = frames[keep], xy0[keep], xy1[keep]
    if not len(frames):
        return r
    pitch = Pitch(xlim=(-PITCH_X, PITCH_X), ylim=(-PITCH_Y, PITCH_Y), unit="m", boundaries="fixed", sport="football")
    vm = DiscreteVoronoiModel(pitch, xpoints=SPACE_XPOINTS)
    vm.fit(XY(xy0, framerate=SPACE_HZ), XY(xy1, framerate=SPACE_HZ))
    team0 = vm._cell_controls_ < vm._N1_                       # (T, ny, nx): cell reached first by team 0
    mx = vm._meshx_
    poss, third = [], []
    for i, f in enumerate(frames):
        t = own[f]
        mine = team0[i] if t == 0 else ~team0[i]
        poss.append(mine.mean())
        att = mx * dirs[t][f] > PITCH_X / 3.0                 # the attacking third of the team in possession
        third.append(mine[att].mean())
    r["space_poss_pct"] = float(np.mean(poss))
    r["space_att_third_pct"] = float(np.mean(third))
    return r
