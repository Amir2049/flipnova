"""IDSSE (Bassek et al. 2025, CC-BY 4.0, huggingface.co/datasets/pysport/idsse-data): 7 Bundesliga matches,
optical tracking at 25 Hz and the official DFL event feed, read through kloppy (BSD-3). Used to tune numbers
only; nothing from it ships in the game."""
import glob
import os

import numpy as np

import scout
from mizan import model


def _files(root, match_id):
    one = lambda pat: glob.glob(os.path.join(root, f"{pat}*{match_id}.xml"))[0]
    return (one("DFL_02_01_matchinformation_"), one("DFL_03_02_events_raw_"),
            one("DFL_04_03_positions_raw_observed_"))


def _centre(x, y, length, width):
    return x - length / 2.0, y - width / 2.0


def load(match_id, root):
    from kloppy import sportec
    meta, events, positions = _files(root, match_id)
    trk = sportec.load_tracking(meta_data=meta, raw_data=positions, coordinates="sportec", only_alive=False)
    pd_ = trk.metadata.pitch_dimensions
    length, width = pd_.pitch_length or 105.0, pd_.pitch_width or 68.0
    # sportec coordinates start at a corner when x_dim.min is 0; already centred otherwise
    centred = (pd_.x_dim.min or 0) < 0
    home = trk.metadata.teams[0]
    team_of = {}
    for ti, t in enumerate(trk.metadata.teams):
        for p in t.players:
            team_of[p.player_id] = 0 if t is home else 1

    frames = trk.frames
    n = len(frames)
    m = model.new_match(f"idsse {match_id}", n, 0.0)
    m.period = np.zeros(n, int)
    pos = {}
    offset = {}    # period id -> seconds on the grid where it starts
    for i, fr in enumerate(frames):
        pid = fr.period.id
        m.period[i] = pid
        offset.setdefault(pid, i / scout.HZ - fr.timestamp.total_seconds())
        b = fr.ball_coordinates
        if b is not None and b.x is not None:
            m.ball[i] = (b.x, b.y) if centred else _centre(b.x, b.y, length, width)
        m.inplay[i] = fr.ball_state is None or fr.ball_state.name == "ALIVE"
        for pl, pdata in fr.players_data.items():
            c = pdata.coordinates
            if c is None or c.x is None:
                continue
            pos.setdefault(pl.player_id, np.full((n, 2), np.nan))[i] = (c.x, c.y) if centred else \
                _centre(c.x, c.y, length, width)
    m.minutes = float(np.sum(m.period > 0)) / scout.HZ / 60.0
    key = lambda pl: f"{team_of[pl]}:{pl}"
    for pl, a in pos.items():
        if pl not in team_of:
            continue
        k = key(pl)
        m.pos[k], m.team[k] = a, team_of[pl]
        m.body[k] = np.full(n, np.nan)
        m.feet[k] = np.full(n, np.nan)

    ev = sportec.load_event(event_data=events, meta_data=meta, coordinates="sportec")
    epd = ev.metadata.pitch_dimensions
    ecent = (epd.x_dim.min or 0) < 0
    team_idx = lambda t: 0 if t is not None and t.team_id == home.team_id else 1
    frame_at = lambda t: int(np.clip(round(t * scout.HZ), 0, n - 1))
    passes, pending, touches = [], [], []
    for e in ev.events:
        if e.period is None or e.period.id not in offset:
            continue
        t = offset[e.period.id] + e.timestamp.total_seconds()
        x = y = float("nan")
        if e.coordinates is not None and e.coordinates.x is not None:
            x, y = (e.coordinates.x, e.coordinates.y) if ecent else _centre(e.coordinates.x, e.coordinates.y,
                                                                            epd.pitch_length or 105.0,
                                                                            epd.pitch_width or 68.0)
        team = team_idx(e.team)
        player = key(e.player.player_id) if e.player is not None and e.player.player_id in team_of else None
        if player and e.event_type.name not in ("SUBSTITUTION", "CARD", "FOUL_COMMITTED"):
            touches.append((t, player))
        add = lambda kind, outcome=None, tm=team: m.events.append(model.Event(t, kind, tm, player, x, y, outcome))
        name = e.event_type.name
        sp = {q.value.name for q in (e.qualifiers or []) if hasattr(q.value, "name")}
        if name == "PASS":
            ok = e.result is not None and e.result.name == "COMPLETE"
            add("pass", "success" if ok else "fail")
            if player:
                pending.append((t, player, team, ok))
        elif name == "SHOT":
            res = e.result.name if e.result is not None else ""
            add("shot", "goal" if res == "GOAL" else "on_target" if res == "SAVED" else "off")
            if res == "SAVED":
                add("save", tm=1 - team)
        elif name == "FOUL_COMMITTED":
            add("foul")
        elif name == "CARD":
            add("card")
        elif name == "GENERIC" and e.event_name == "Offside":
            add("offside")
        elif name == "GENERIC" and e.event_name == "TacklingGame":
            raw = e.raw_event or {}
            win_team = 0 if raw.get("WinnerTeam") == home.team_id else 1
            if raw.get("Type") == "air":
                add("aerial", "won", tm=win_team)
            elif "withBallControl" in (raw.get("WinnerRole"), raw.get("LoserRole")):
                dribbler_won = raw.get("WinnerRole") == "withBallControl"
                carrier = win_team if dribbler_won else 1 - win_team
                add("take_on", "success" if dribbler_won else "fail", tm=carrier)
                if not dribbler_won:
                    add("pressure", "won", tm=win_team)
        elif name == "RECOVERY":
            add("pressure", "recovery")
        if "CORNER_KICK" in sp:
            add("corner")
        elif "FREE_KICK" in sp:
            add("free_kick")
        elif "PENALTY" in sp:
            add("penalty")
    # the feed names no receiver, so the pass arrives at the next on-ball event by another player
    touches.sort()
    tt = np.array([x[0] for x in touches])
    for t, player, team, ok in pending:
        j = int(np.searchsorted(tt, t, side="right"))
        while j < len(touches) and touches[j][1] == player:
            j += 1
        if j < len(touches) and touches[j][0] - t < 10.0:
            passes.append(dict(f0=frame_at(t), f1=frame_at(touches[j][0]), passer=player, team=team, complete=ok,
                               toucher=touches[j][1]))
    m.passes = [p for p in passes if p["f1"] > p["f0"]]
    m.reported_kinds = set(model.EVENT_KINDS)
    return scout._real_passes(m)
