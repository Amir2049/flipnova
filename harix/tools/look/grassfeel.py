"""Grass "feel" numbers for side-by-side checks against reference footage.

    grassfeel.py run1/v.mp4 [pes/clip.mp4 ...]

Per frame, on eroded grass pixels in the central band: mean RGB, grain (fine
per-pixel noise: std of L minus a 1.2 px blur, over mean L), broad (blotches and
mow bands: std of a 6 px blur minus a 60 px blur, over mean L) and coh (how much
those broad changes line up in one direction, 1 = clean parallel bands). Medians
over 24 frames. PES 2017 wide-camera clips read rgb ~(112-124, 137-142, 71-87),
grain 0.020-0.024, broad 0.048-0.070, coh 0.25-0.44.
"""
import os, sys, cv2, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "analysis"))
import scout_video as sv

def stats(im):
    h, w = im.shape[:2]
    m = sv.pitch_mask(im)
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    g = (cv2.inRange(hsv, (25, 30, 15), (95, 255, 255)) > 0) & m
    g = cv2.erode(g.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    band = np.zeros_like(g); band[int(h * .30):int(h * .86), int(w * .05):int(w * .95)] = True
    g &= band
    if g.sum() < 5000: return None
    L = im.astype(np.float32).mean(2)
    s = h / 720.0  # scale blur radii to resolution
    fine = L - cv2.GaussianBlur(L, (0, 0), 1.2 * s)
    b1 = cv2.GaussianBlur(L, (0, 0), 6 * s); b2 = cv2.GaussianBlur(L, (0, 0), 60 * s)
    broad = b1 - b2
    gx = cv2.Sobel(b1, cv2.CV_32F, 1, 0, ksize=5); gy = cv2.Sobel(b1, cv2.CV_32F, 0, 1, ksize=5)
    z = (gx + 1j * gy)[g]
    coh = abs((z ** 2).sum()) / (abs(z) ** 2).sum()
    mu = L[g].mean()
    rgb = im[g].mean(0)[::-1]
    return dict(rgb=rgb, grain=fine[g].std() / mu, broad=broad[g].std() / mu, coh=coh)

def video(path, n=24):
    c = cv2.VideoCapture(path); N = int(c.get(7)); out = []
    for f in np.linspace(N * .2, N - 2, n).astype(int):
        c.set(1, f); ok, im = c.read()
        if ok:
            r = stats(im)
            if r: out.append(r)
    return out

if __name__ == "__main__":
    for p in sys.argv[1:]:
        rs = video(p)
        rgb = np.mean([r["rgb"] for r in rs], 0).round()
        print(f"{p.split('/')[-2]+'/'+p.split('/')[-1]:28s} rgb {rgb} grain {np.median([r['grain'] for r in rs]):.4f} broad {np.median([r['broad'] for r in rs]):.4f} coh {np.median([r['coh'] for r in rs]):.3f} (n={len(rs)})")
