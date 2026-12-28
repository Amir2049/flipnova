# python3 tools/pop.py DIR...  how well he stands off from what is behind him: pictures a_ (with him) and b_ (without), made with --mask. All his pixels: how far his colour is from the colour behind it (Lab, dE76), and his edge alone
import sys, glob, numpy as np
from PIL import Image
def lab(p):
    a = np.asarray(Image.open(p).convert("RGB")).astype(float) / 255; a = np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92)
    x = a @ np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]).T / np.array([.9505, 1, 1.089]); f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
for d in sys.argv[1:]:
    for p in sorted(glob.glob(d + "/a_*.png")):
        a, b = lab(p), lab(p.replace("/a_", "/b_")); e = np.sqrt(((a - b) ** 2).sum(-1)); h = e.shape[0]; m = e > 4
        cx, cy = [float(q) * h / 720 for q in p[:-4].split("_")[-2:]]; r = h * .075; Y, X = np.mgrid[:h, :e.shape[1]]; m &= (X - cx) ** 2 + (Y - cy) ** 2 < r * r
        ring = ((X - cx) ** 2 + (Y - cy) ** 2 < (h * .12) ** 2) & ~m; n = a[ring]; busy = np.sqrt(n.var(0).sum())
        print("%-26s %5d px  dE %5.1f  light %5.1f   behind him: light %4.1f, busy %4.1f" % (d.split("/")[-1], m.sum(), e[m].mean(), np.abs(a[..., 0] - b[..., 0])[m].mean(), n[:, 0].mean(), busy))
