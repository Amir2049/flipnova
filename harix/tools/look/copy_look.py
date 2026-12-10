"""Copy the colour look of a reference game onto HARIX, as a grading table.

Takes gameplay frames from a reference (e.g. a PES 2017 broadcast-camera video)
and the same view rendered by HARIX with no grade, and writes the engine's colour
grading strip, media/textures/lut/grade.png, so that HARIX's picture comes out
with the reference's colours. Only colour statistics are taken from the reference
footage; no file of the reference game is read or copied.

How: the pitch and everything else are matched separately, because a single
transform for the whole frame has to trade grass against stands. The grass gets
the linear Monge-Kantorovich colour transfer (Pitie & Kokaram 2007), the closed
form that maps one colour distribution's mean and covariance onto another's;
everything else only a per-channel mean and spread, so kits keep their hue. The
two are blended per colour by how likely that colour is to be grass in HARIX's
own frames, so the table stays smooth.

    copy_look.py --ref pes1.mp4 pes2.mp4 --src harix.mp4 --out grade.png [--preview p.png]

Strip layout (what the engine samples, scenegrade.cpp / postprocess.frag):
x = blue * N + red, y = band * N + green, one band per time of day.
"""

import argparse
import os
import sys

import cv2
import numpy as np
from scipy import ndimage

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "analysis"))
import scout_video as sv  # noqa: E402  (pitch_mask)

# 32, not 33: the engine uploads the strip with OpenGL's default 4-byte row alignment,
# and a 33-wide strip is 1089 px = 3267 bytes a row, so every row slid a byte further
# and the channels rotated with it. That is what made the pitch speckle in two tones and
# turned the lines blue, even through an identity table. 32 gives 1024 px = 3072 bytes.
SIZE = 32
BANDS = 4  # day, cloudy, evening, night (scenegrade.hpp)
HUD_TOP, HUD_BOTTOM = 0.12, 0.20  # scoreboard and radar/name bars, left out of the fit
VIGNETTE = 0.18  # postprocess.frag: frame *= max(0, 1 - r^2 * 0.18)^1.2, after the grade


def read_frames(path, count=40):
    """Up to `count` frames spread evenly over the video (skipping the first quarter)."""
    cap = cv2.VideoCapture(path)
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 0
    picks = set(np.linspace(n // 4, max(n - 1, n // 4), count).astype(int).tolist()) if n else None
    out, i = [], 0
    while True:
        ok, im = cap.read()
        if not ok:
            break
        if picks is None or i in picks:
            out.append(im)
        i += 1
    return out


def unvignette(rgb):
    h, w = rgb.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    u, v = (x + 0.5) / w * 2 - 1, (y + 0.5) / h * 2 - 1
    gain = np.maximum(1e-3, 1 - (u * u + v * v) * VIGNETTE) ** 1.2
    return np.clip(rgb / gain[..., None], 0, 1)


def split_pixels(frames, undo_vignette=False, step=3):
    """RGB in 0..1 of grass and of everything else, HUD bands cut off."""
    grass, rest = [], []
    for im in frames:
        h = im.shape[0]
        mask = sv.pitch_mask(im)
        hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
        green = cv2.inRange(hsv, (25, 30, 15), (95, 255, 255)) > 0
        rgb = im[..., ::-1].astype(np.float64) / 255
        if undo_vignette:
            rgb = unvignette(rgb)
        a, b = int(h * HUD_TOP), int(h * (1 - HUD_BOTTOM))
        g = (mask & green)[a:b:step, ::step]
        px = rgb[a:b:step, ::step]
        grass.append(px[g])
        rest.append(px[~g])
    return np.vstack(grass), np.vstack(rest)


def _sqrtm(m):
    vals, vecs = np.linalg.eigh(m)
    return vecs @ np.diag(np.sqrt(np.maximum(vals, 1e-12))) @ vecs.T


def mkl(src, ref):
    """(A, mu_src, mu_ref) so that A @ (x - mu_src) + mu_ref carries src's mean and
    covariance onto ref's (Pitie & Kokaram 2007)."""
    ms, mr = src.mean(0), ref.mean(0)
    cs = np.cov(src.T) + np.eye(3) * 1e-6
    cr = np.cov(ref.T) + np.eye(3) * 1e-6
    s = _sqrtm(cs)
    s_inv = np.linalg.inv(s)
    a = s_inv @ _sqrtm(s @ cr @ s) @ s_inv
    return a, ms, mr


def per_channel(src, ref):
    """Mean and spread per channel only. No channel mixing, so a red kit stays red:
    the full transfer, fitted on stands and kits together, turned red shirts orange."""
    ms, mr = src.mean(0), ref.mean(0)
    a = np.diag(ref.std(0) / np.maximum(src.std(0), 1e-6))
    return a, ms, mr


def apply_affine(t, x):
    a, ms, mr = t
    return (x - ms) @ a.T + mr


def grass_weight(src_grass, src_rest, size=SIZE, sigma=2.0, reach=2.5):
    """Per lattice colour, how far the grass transfer applies: the share of HARIX pixels
    of that colour that are grass, times a falloff outside the grass colour cloud.

    The falloff matters more than it looks. The transfer is affine and fitted on a
    tight cloud, so far from it it extrapolates: a distant white line, which reaches
    the frame as pale green, came out blue, and the cream logo mint."""
    edges = [np.linspace(0, 1, size + 1)] * 3
    hg, _ = np.histogramdd(src_grass, bins=edges)
    hr, _ = np.histogramdd(src_rest, bins=edges)
    hg = ndimage.gaussian_filter(hg / max(len(src_grass), 1), sigma)
    hr = ndimage.gaussian_filter(hr / max(len(src_rest), 1), sigma)
    share = hg / (hg + hr + 0.02 * hg.max())  # colours seen in neither: not grass
    axis = np.linspace(0, 1, size)
    c = np.stack(np.meshgrid(axis, axis, axis, indexing="ij"), -1).reshape(-1, 3)
    mu, cov = src_grass.mean(0), np.cov(src_grass.T) + np.eye(3) * 1e-5
    dm = np.sqrt(np.einsum("ij,jk,ik->i", c - mu, np.linalg.inv(cov), c - mu))
    fall = np.exp(-0.5 * np.maximum(0, dm - reach) ** 2).reshape(share.shape)
    return share * fall  # indexed [r, g, b]


def green_gate(size=SIZE):
    """1 for lattice colours that can be turf (green hue, some saturation), 0 elsewhere,
    with soft edges. Without it the grass transfer leaked onto anything near grass in
    colour space: the red and cream centre logo came out green."""
    axis = np.linspace(0, 1, size)
    r, g, b = np.meshgrid(axis, axis, axis, indexing="ij")
    hsv = cv2.cvtColor(np.stack([b, g, r], -1).reshape(-1, 1, 3).astype(np.float32), cv2.COLOR_BGR2HSV)
    h, sat = hsv[..., 0].reshape(r.shape), hsv[..., 1].reshape(r.shape)  # h in degrees
    ramp = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
    return ramp(h, 50, 70) * (1 - ramp(h, 165, 185)) * ramp(sat, 0.12, 0.25)


def build_lut(t_grass, t_rest, weight, size=SIZE):
    """size^3 x 3 table, indexed [r, g, b], values 0..1."""
    axis = np.linspace(0, 1, size)
    r, g, b = np.meshgrid(axis, axis, axis, indexing="ij")
    c = np.stack([r, g, b], -1).reshape(-1, 3)
    w = (weight * green_gate(size)).reshape(-1, 1)
    out = w * apply_affine(t_grass, c) + (1 - w) * apply_affine(t_rest, c)
    return np.clip(out, 0, 1).reshape(size, size, size, 3)


def lut_to_strip(lut, bands=BANDS):
    """The engine's PNG layout, as an RGB uint8 image (height = bands * N)."""
    n = lut.shape[0]
    band = np.zeros((n, n * n, 3), np.float64)
    for bi in range(n):
        band[:, bi * n:(bi + 1) * n, :] = lut[:, :, bi, :].transpose(1, 0, 2)  # rows g, cols r
    strip = np.vstack([band] * bands)
    return np.round(strip * 255).astype(np.uint8)


def strip_to_lut(strip):
    n = int(round(strip.shape[1] ** 0.5))
    band = strip[:n].astype(np.float64) / 255
    lut = np.zeros((n, n, n, 3))
    for bi in range(n):
        lut[:, :, bi, :] = band[:, bi * n:(bi + 1) * n, :].transpose(1, 0, 2)
    return lut


def compose(after, before):
    """One table doing `before` and then `after`."""
    return apply_lut(after, before.reshape(-1, 3)).reshape(before.shape)


def apply_lut(lut, rgb):
    """Trilinear lookup, like the shader. rgb: (..., 3) in 0..1."""
    n = lut.shape[0]
    flat = np.clip(rgb.reshape(-1, 3), 0, 1) * (n - 1)
    out = np.stack([ndimage.map_coordinates(lut[..., k], flat.T, order=1, mode="nearest") for k in range(3)], -1)
    return out.reshape(rgb.shape)


def linear_to_display(c):
    c = np.clip(c, 0, 1)
    return np.where(c > 0.0031308, 1.055 * c ** (1 / 2.4) - 0.055, c * 12.92)


def display_to_linear(c):
    c = np.clip(c, 0, 1)
    return np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)


def engine_grade(lut, rgb):
    """What the engine shows for a recorded value with the table on. postprocess.frag's
    LutGrade is DisplayToLinear(table(LinearToDisplay(c))), and the GLES build has no
    sRGB framebuffer, so the recording holds c itself. Measured: a table giving
    0.25/0.5/0.75 everywhere recorded 12/54/131, which is DisplayToLinear of it."""
    return display_to_linear(apply_lut(lut, linear_to_display(rgb)))


def grade_frame(lut, bgr):
    """A recorded (ungraded) HARIX frame as it would look with the table: vignette off,
    grade, vignette back on."""
    rgb = unvignette(bgr[..., ::-1].astype(np.float64) / 255)
    h, w = rgb.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    u, v = (x + 0.5) / w * 2 - 1, (y + 0.5) / h * 2 - 1
    vig = np.maximum(0, 1 - (u * u + v * v) * VIGNETTE) ** 1.2
    out = engine_grade(lut, rgb) * vig[..., None]
    return np.round(np.clip(out, 0, 1)[..., ::-1] * 255).astype(np.uint8)


def summary(name, grass, rest):
    print(f"  {name:6s} grass RGB {np.round(grass.mean(0) * 255)}  rest RGB {np.round(rest.mean(0) * 255)}")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--ref", nargs="+", required=True, help="reference gameplay videos or images")
    ap.add_argument("--src", nargs="+", required=True, help="HARIX renders of the same view, no grade")
    ap.add_argument("--out", required=True, help="grade.png to write")
    ap.add_argument("--frames", type=int, default=40)
    ap.add_argument("--preview", help="side-by-side image: HARIX before | after | reference")
    ap.add_argument("--rest", choices=["keep", "per-channel"], default="keep",
                    help="what happens to everything that is not turf: keep it (default; lines, "
                    "kits and logos stay as made) or move it per channel toward the reference")
    ap.add_argument("--prev", help="the grade.png the --src renders were made with: what is still off "
                    "is measured on them and folded into this table (closes the loop on the engine)")
    args = ap.parse_args(argv)

    def load(paths):
        fr = []
        for p in paths:
            fr += read_frames(p, args.frames) if p.endswith(".mp4") else [cv2.imread(p)]
        return fr

    ref, src = load(args.ref), load(args.src)
    rg, rr = split_pixels(ref)
    sg, sr = split_pixels(src, undo_vignette=True)
    summary("ref", rg, rr)
    summary("harix", sg, sr)
    # fitted where the shader looks the table up: display space on both sides
    d = linear_to_display
    keep = (np.eye(3), np.zeros(3), np.zeros(3))
    t_rest = per_channel(d(sr), d(rr)) if args.rest == "per-channel" else keep
    lut = build_lut(mkl(d(sg), d(rg)), t_rest, grass_weight(d(sg), d(sr)))
    if args.prev:
        prev = strip_to_lut(cv2.imread(args.prev)[..., ::-1])
        lut = compose(lut, prev)
        print("  folded into", args.prev)
    cv2.imwrite(args.out, lut_to_strip(lut)[..., ::-1])
    if not args.prev:
        summary("graded", engine_grade(lut, sg), engine_grade(lut, sr))
    print("wrote", args.out)
    if args.preview:
        a = src[len(src) // 3]
        b = grade_frame(lut, a)
        c = cv2.resize(ref[len(ref) // 2], (a.shape[1], a.shape[0]))
        cv2.imwrite(args.preview, np.vstack([a, b, c]))
        print("wrote", args.preview)


if __name__ == "__main__":
    main()
