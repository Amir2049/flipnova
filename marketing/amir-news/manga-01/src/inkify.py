"""Turn the 3 panel passes into a manga panel: ink lines (object/depth + normal breaks), 3-level screentone
(45-degree dot screen), solid blacks, white highlights, one red spot colour. Usage: inkify.py <prefix> <out.png>"""
import sys

import numpy as np
from PIL import Image, ImageFilter

pre, out = sys.argv[1], sys.argv[2]
bea = np.asarray(Image.open(pre + "_beauty.png").convert("RGB"), np.float32) / 255
nrm = np.asarray(Image.open(pre + "_normal.png").convert("RGB"), np.float32) / 255
oid = np.asarray(Image.open(pre + "_id.png").convert("RGB"), np.float32) / 255
H, W, _ = bea.shape
S = W / 1000.0                                               # line / dot scale follows panel size


def grad(a):
    gx = np.zeros_like(a)
    gy = np.zeros_like(a)
    gx[:, 1:-1] = a[:, 2:] - a[:, :-2]
    gy[1:-1] = a[2:] - a[:-2]
    return np.sqrt((gx ** 2 + gy ** 2).sum(-1)) if a.ndim == 3 else np.sqrt(gx ** 2 + gy ** 2)


sil = grad(oid) > 0.06                                       # object or depth break: outline
cre = grad(nrm) > 0.35                                       # surface break: inner line
line = Image.fromarray((sil * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(max(3, int(2 * S) | 1)))
line = np.maximum(np.asarray(line) > 0, cre)
line = np.asarray(Image.fromarray((line * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6 * S))) > 90

L = bea @ np.array([0.30, 0.59, 0.11], np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
per = 7.0 * S
u = (xx + yy) / per * np.pi * np.sqrt(2)
v = (xx - yy) / per * np.pi * np.sqrt(2)
screen = (np.cos(u) * np.cos(v)) * 0.5 + 0.5                 # 0..1 dot field
dark = np.select([L > 0.50, L > 0.24, L > 0.075], [0.0, 0.28, 0.55], 1.0)
ink = (dark > screen) | line

img = np.where(ink[..., None], 0.06, 0.97).astype(np.float32) * np.array([1.0, 0.98, 0.95], np.float32)
r, g, b = bea[..., 0], bea[..., 1], bea[..., 2]
red = (r > 0.32) & (r > g * 2.2) & (r > b * 2.2)              # spot colour: eyes, cape, stamp ink, beacons
red = np.asarray(Image.fromarray((red * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))) > 0
img[red & ~line] = (0.86, 0.10, 0.12)
glow = L > 0.82                                              # light sources and hot highlights stay paper-white
img[glow & ~line & ~red] = (0.97, 0.96, 0.93)
Image.fromarray((img * 255).astype(np.uint8)).save(out)
print("inked", out)
