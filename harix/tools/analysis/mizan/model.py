"""The match MIZAN measures is scout.Match with a few more fields:

  hz       always 25.0 (sources at another rate are resampled on load)
  minutes  physical minutes the track covers (per-90 numbers scale by this, so a run that stopped early counts right)
  events   list of Event, from the source's own event data (real matches)
  totals   match totals for events a source only counts (HARIX's stats JSON); keys as EVENT_KINDS plus
           "on_target", "passes", "passes_completed"
"""
from dataclasses import dataclass
from typing import Optional

import scout

EVENT_KINDS = ("pass", "shot", "save", "foul", "card", "corner", "free_kick", "penalty", "aerial", "take_on",
               "offside", "pressure")


@dataclass
class Event:
    t: float                  # seconds since the track's first frame
    kind: str                 # one of EVENT_KINDS
    team: int                 # 0 / 1, as in Match.team
    player: Optional[str]     # Match.pos key, None when the source has no player
    x: float = float("nan")
    y: float = float("nan")
    outcome: Optional[str] = None   # "success" / "fail" / source specific (shot: "on_target", "goal", "off")


def new_match(name, n, minutes):
    m = scout.Match(name, n)
    m.hz = scout.HZ
    m.minutes = minutes
    m.events = []
    m.totals = {}
    return m


def attach(m, minutes):
    """give a match loaded by scout's own loaders the MIZAN fields"""
    m.hz = scout.HZ
    m.minutes = minutes
    m.events = []
    m.totals = {}
    return m
