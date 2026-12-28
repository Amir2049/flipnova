"""The strokes of the brush, made by numbers: one tile of 1024 x 1024 that every painted thing of PAINT looks into (models/strokes.webp).
python3 tools/strokes.py models/strokes.webp      R = how light this stroke is (one value a stroke, hairs in it), G = its relief (a ridge at one side, 0.5 = flat), B = a second number of its own (hue, which way it leans)"""
import sys, math, numpy as np
from PIL import Image
N = 1024; r = np.random.default_rng(12); tone = np.full((N, N), .5, np.float32); rel = np.full((N, N), .5, np.float32); two = np.full((N, N), .5, np.float32)
def smooth(a, n):
    for _ in range(n): a = (np.roll(a, 1) + a * 2 + np.roll(a, -1)) / 4
    return a
def stroke(cx, cy, L, W, ang, v, w):
    R = int(L / 2 + W) + 4; y, x = np.mgrid[-R:R, -R:R].astype(np.float32); c, s = math.cos(ang), math.sin(ang); bow = r.uniform(-.0011, .0011)
    a = x * c + y * s; b = -x * s + y * c + bow * a * a; u = a / L + .5; q = b / W + .5; k = np.clip((q * 63).astype(int), 0, 63)
    hair = smooth(r.random(64), 2); hair = (hair - hair.min()) / (np.ptp(hair) + 1e-6); e0 = smooth(r.random(64), 1) * .16; e1 = 1 - smooth(r.random(64), 1) * .34      # every hair begins and ends where it wants
    m = (q > 0) & (q < 1) & (u > e0[k]) & (u < e1[k]); dry = np.clip((u - .62) / .38, 0, 1) * hair[k]; al = m * np.clip(np.minimum(q, 1 - q) * W / 1.6, 0, 1) * np.clip(1.15 - dry * 1.25, 0, 1)
    ys = (int(cy) + np.arange(-R, R)) % N; xs = (int(cx) + np.arange(-R, R)) % N; I = np.ix_(ys, xs); al = al.astype(np.float32)
    t = v + (hair[k] - .5) * .20; g = .5 + (hair[k] - .5) * .34 + .42 * np.exp(-((q - .07) / .07) ** 2) - .40 * np.exp(-((q - .94) / .07) ** 2) + .16 * np.exp(-((u - e1[k]) / .03) ** 2)
    for A, B in ((tone, t), (rel, g), (two, w)): A[I] = A[I] * (1 - al) + B * al
for n, L0, L1, W0, W1 in ((420, 190, 320, 44, 74), (900, 120, 220, 26, 48), (700, 60, 140, 14, 28)):
    for _ in range(n): stroke(r.uniform(0, N), r.uniform(0, N), r.uniform(L0, L1), r.uniform(W0, W1), r.normal(0, .20), np.clip(r.normal(.5, .20), .05, .95), r.random())
im = np.stack([tone, rel, two], -1); print("mean", im.reshape(-1, 3).mean(0), "spread", im.reshape(-1, 3).std(0)); Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).save(sys.argv[1], quality=90, method=6)
