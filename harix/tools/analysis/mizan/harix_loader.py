"""HARIX headless output: the ZF_TRACK dump (positions, facing, last touch at 25 Hz) and the match stats JSON
the engine writes at full time (data/stats/<date>.json)."""
import json

import scout
from mizan import model


def _track_minutes(path):
    first = last = None
    for line in open(path):
        if line.startswith("F "):
            ms = int(line.split(None, 2)[1])
            first = ms if first is None else first
            last = ms
    if first is None:
        return 0.0
    # the last frame covers one sample period too
    return (last - first) / 60000.0 + 1.0 / scout.HZ / 60.0


def load(track_path, stats_path=None):
    m = model.attach(scout.load_zf(track_path), _track_minutes(track_path))
    if stats_path:
        teams = json.load(open(stats_path))["teams"]
        tot = lambda k: sum(int(t.get(k) or 0) for t in teams)
        m.totals = dict(shot=tot("shots"), on_target=tot("shotsOnTarget"), save=tot("saves"),
                        corner=tot("corners"), foul=tot("fouls"), offside=tot("offsides"),
                        card=sum(len(t.get("cards") or []) for t in teams),
                        passes=tot("passes"), passes_completed=tot("passesCompleted"))
    return m
