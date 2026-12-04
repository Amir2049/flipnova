#!/usr/bin/env python3
"""The ads' music, synthesised here so it is the game's own: the Maqsoum (the Egyptian darbuka rhythm, doum-tek-tek-doum-tek
over one bar) at 120 bpm on a synth doum, a dry tek and a sub kick, a low drone in Hijaz, and a riser into the drop.

  python3 harix/tools/ad/beat.py <out.wav> <seconds> [drop_at_seconds]

At 120 bpm a beat is 0.5 s = 15 frames at 30 fps, so the edit can cut on the beat.
"""
import sys
import wave

import numpy as np

SR = 48000
BPM = 120.0
BEAT = 60.0 / BPM


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(t / a, 1.0) * np.exp(-t / d)


def doum(n=int(SR * 0.5)):
    t = np.arange(n) / SR
    f = 55 + 90 * np.exp(-t * 18)                    # the skin's pitch drop
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.18)


def tek(rng, n=int(SR * 0.12)):
    t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    noise = np.convolve(noise, [1, -1], "same")      # bright
    return (0.6 * noise + 0.5 * np.sin(2 * np.pi * 1900 * t)) * env(n, 0.0005, 0.025)


def kick(n=int(SR * 0.45)):
    t = np.arange(n) / SR
    f = 42 + 140 * np.exp(-t * 30)
    return np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.22))


def hat(rng, n=int(SR * 0.05)):
    x = np.convolve(rng.normal(0, 1, n), [1, -2, 1], "same")
    return x * env(n, 0.0003, 0.012) * 0.25


def put(buf, x, at, g=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    m = min(len(x), len(buf) - i)
    buf[i:i + m] += g * x[:m]


def main(out, secs, drop=None):
    rng = np.random.default_rng(2049)
    n = int(secs * SR)
    buf = np.zeros(n)
    bar = 4 * BEAT
    # Maqsoum in eighths: D T . T D . T .  (doum on 1 and 2&, tek on 1&, 2&? the classic: D-T-.-T-D-.-T-.)
    pattern = [("D", 0), ("T", 1), ("T", 3), ("D", 4), ("T", 6)]
    b = 0.0
    while b < secs:
        building = drop is not None and drop - 2 * bar <= b < drop
        quiet = drop is not None and b < drop - 2 * bar and b < bar      # the first bar: only the drum, to hook
        for kind, eighth in pattern:
            t = b + eighth * BEAT / 2
            if kind == "D":
                put(buf, doum(), t, 0.9)
                if not quiet:
                    put(buf, kick(), t, 0.55 if not building else 0.3)
            else:
                put(buf, tek(rng), t, 0.45)
        for e in range(8):
            if not quiet:
                put(buf, hat(rng), b + e * BEAT / 2, 0.8 if e % 2 else 0.5)
        if building:                                  # the tek rolls into the drop
            for s in range(16):
                put(buf, tek(rng), b + s * BEAT / 4, 0.18 + 0.02 * s)
        b += bar
    # a Hijaz drone under it all: D, Eb, F#, the colour of the street
    t = np.arange(n) / SR
    drone = sum(np.sin(2 * np.pi * f * t) * g for f, g in ((73.42, 0.5), (77.78, 0.06), (92.5, 0.18)))
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * t / (2 * bar))
    buf += 0.16 * drone * lfo
    if drop is not None:                              # a noise riser into the drop, then a sub hit on it
        r0, r1 = int((drop - 2 * bar) * SR), int(drop * SR)
        if r0 >= 0:
            k = np.linspace(0, 1, r1 - r0) ** 2
            buf[r0:r1] += rng.normal(0, 1, r1 - r0) * k * 0.12
        put(buf, kick(int(SR * 1.2)), drop, 0.9)
    fade = np.ones(n)
    fade[-int(0.6 * SR):] = np.linspace(1, 0, int(0.6 * SR))
    buf = np.tanh(buf * 1.2) * fade * 0.85
    pcm = (np.stack([buf, buf], 1) * 32767).astype(np.int16)
    with wave.open(out, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    a = sys.argv[1:]
    main(a[0], float(a[1]), float(a[2]) if len(a) > 2 else None)
