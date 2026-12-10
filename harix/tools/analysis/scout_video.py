"""SCOUT video: where each player's body and head point, read from match video of any game (PES, eFootball, HARIX).

  python3 harix/tools/analysis/scout_video.py <video or image> --models <dir> [--out track.jsonl] [--every 2]
         [--preview out.png]

Models (Apache-2.0, from huggingface.co/yzd-v/DWPose): <dir>/yolox_l.onnx (person detector) and
<dir>/dw-ll_ucoco_384.onnx (DWPose whole-body keypoints: body, feet, face, hands). Runs on the CPU via rtmlib.

Broadcast players are small, so the frame is scaled up and cut into overlapping 640 px tiles before detection;
boxes are merged with NMS. For each player it writes, per frame:
  torso   facing in the image plane, from the shoulders and hips: yaw in degrees, 0 = facing the camera,
          +-90 = side on, 180 = back to the camera (which shoulder is in front decides the sign)
  head    the same for the head, from nose, eyes and ears; the difference head - torso is where he looks
          relative to his body: a quick swing of it away from the ball and back is a scan
  conf    how sure the keypoints are (face points vanish when a player turns away, which is itself a cue)
An IoU tracker keeps identities across frames, so turns and scans can be counted per player.

What this cannot do on its own: put the angles on the pitch (that needs the camera's pitch homography, which
radar_track or a line detector provides) or tell where the eyes look within the head (no game exposes that).
"""
import argparse
import json
import math
import sys

import cv2
import numpy as np


def load(models):
    """DWPose set (yolox_l.onnx + dw-ll_ucoco_384.onnx) or, when present, the light MMPose set (Apache-2.0):
    yolox_m.onnx (YOLOX-m HumanArt, NMS inside) + rtmpose_m.onnx (RTMPose-m body7, 17 COCO points), about 5x
    faster on a CPU; the torso and head angles use only COCO points, so both sets give the same reads"""
    import os
    from rtmlib import RTMPose
    if os.path.exists(f"{models}/yolox_m.onnx") and os.path.exists(f"{models}/rtmpose_m.onnx"):
        from rtmlib import YOLOX
        det = YOLOX(f"{models}/yolox_m.onnx", model_input_size=(640, 640), backend="onnxruntime", device="cpu")
        pose = RTMPose(f"{models}/rtmpose_m.onnx", model_input_size=(192, 256), backend="onnxruntime",
                       device="cpu")
        return det, pose
    import onnxruntime as ort
    det = ort.InferenceSession(f"{models}/yolox_l.onnx", providers=["CPUExecutionProvider"])
    pose = RTMPose(f"{models}/dw-ll_ucoco_384.onnx", model_input_size=(288, 384), backend="onnxruntime",
                   device="cpu")
    return det, pose


def _yolox(det, tile, score_thr):
    """raw YOLOX output -> person boxes in tile pixels"""
    if callable(det):                     # rtmlib YOLOX with NMS inside: boxes only, already above 0.3
        b = np.asarray(det(tile), float).reshape(-1, 4)
        return b, np.ones(len(b))
    h, w = tile.shape[:2]
    r = min(640 / h, 640 / w)
    pad = np.full((640, 640, 3), 114, np.uint8)
    pad[:int(h * r), :int(w * r)] = cv2.resize(tile, (int(w * r), int(h * r)))
    x = pad.transpose(2, 0, 1)[None].astype(np.float32)
    out = det.run(None, {det.get_inputs()[0].name: x})[0][0]
    grids, strides = [], []
    for s in (8, 16, 32):
        g = 640 // s
        xv, yv = np.meshgrid(np.arange(g), np.arange(g))
        grids.append(np.stack((xv, yv), 2).reshape(-1, 2))
        strides.append(np.full((g * g, 1), s))
    grids, strides = np.concatenate(grids), np.concatenate(strides)
    xy = (out[:, :2] + grids) * strides
    wh = np.exp(out[:, 2:4]) * strides
    score = out[:, 4] * out[:, 5]          # objectness x 'person'
    k = score > score_thr
    b = np.c_[xy[k] - wh[k] / 2, xy[k] + wh[k] / 2] / r
    return b, score[k]


def detect(det, img, scale=2.0, score_thr=0.25):
    """scale up, tile with overlap, detect, merge"""
    big = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    H, Wd = big.shape[:2]
    step = 480
    boxes, scores = [], []
    for y0 in range(0, max(1, H - 160), step):
        for x0 in range(0, max(1, Wd - 160), step):
            tile = big[y0:y0 + 640, x0:x0 + 640]
            b, s = _yolox(det, tile, score_thr)
            if len(b):
                boxes.append(b + [x0, y0, x0, y0])
                scores.append(s)
    if not boxes:
        return np.zeros((0, 4)), np.zeros(0)
    b, s = np.concatenate(boxes) / scale, np.concatenate(scores)
    keep = cv2.dnn.NMSBoxes([[float(v[0]), float(v[1]), float(v[2] - v[0]), float(v[3] - v[1])] for v in b],
                            s.tolist(), score_thr, 0.45)
    keep = np.array(keep).reshape(-1)
    b, s = b[keep], s[keep]
    return _drop_nested(b, s)


def _drop_nested(b, s, inside=0.7):
    """tiles overlap, so one player can come back as a whole box and a part box; drop a box mostly inside a
    bigger one"""
    area = (b[:, 2] - b[:, 0]) * (b[:, 3] - b[:, 1])
    drop = np.zeros(len(b), bool)
    for i in range(len(b)):
        for j in range(len(b)):
            if i == j or area[j] <= area[i] or drop[j]:
                continue
            ix = max(0, min(b[i, 2], b[j, 2]) - max(b[i, 0], b[j, 0]))
            iy = max(0, min(b[i, 3], b[j, 3]) - max(b[i, 1], b[j, 1]))
            if ix * iy >= inside * area[i]:
                drop[i] = True
                break
    return b[~drop], s[~drop]


def pitch_mask(img):
    """the playing surface: the convex hull of the largest green region, so a logo or a centre-circle painting
    inside the pitch counts as pitch while the stands and boards outside it do not. The green band is wide
    enough for grass in shadow."""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    g = cv2.inRange(hsv, (30, 40, 20), (90, 255, 255))
    k = max(5, (img.shape[0] // 60) | 1)
    g = cv2.morphologyEx(g, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    cs, _ = cv2.findContours(g, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    m = np.zeros(img.shape[:2], np.uint8)
    if cs:
        cv2.fillConvexPoly(m, cv2.convexHull(max(cs, key=cv2.contourArea)), 255)
    return m > 0


def on_pitch(img, boxes, need=0.35):
    """keep boxes standing on the pitch (drops the crowd, benches and advertising boards, which a person
    detector also finds): the strip under the feet lies mostly inside the pitch mask"""
    if not len(boxes):
        return np.zeros(0, bool)
    m = pitch_mask(img)
    H, W = img.shape[:2]
    keep = []
    for x0, y0, x1, y1 in boxes:
        bh = y1 - y0
        ya, yb = int(np.clip(y1 - 0.1 * bh, 0, H - 1)), int(np.clip(y1 + 0.25 * bh, 1, H))
        xa, xb = int(np.clip(x0 - 0.5 * (x1 - x0), 0, W - 1)), int(np.clip(x1 + 0.5 * (x1 - x0), 1, W))
        strip = m[ya:yb, xa:xb]
        keep.append(bool(strip.size) and strip.mean() >= need)
    return np.array(keep)


# COCO body keypoints inside the 133-point whole-body set
NOSE, LEYE, REYE, LEAR, REAR, LSH, RSH, LHIP, RHIP = 0, 1, 2, 3, 4, 5, 6, 11, 12


def yaw_from_pair(left, right, cl, cr, width_ref, thr=0.3):
    """yaw of a left/right point pair seen by the camera. Facing the camera, the player's left point is on the
    image right (x_left > x_right). The apparent width over the reference width gives |cos(yaw)|."""
    if cl < thr or cr < thr or width_ref <= 0:
        return math.nan
    dx = left[0] - right[0]
    c = float(np.clip(abs(dx) / width_ref, 0, 1))
    a = math.degrees(math.acos(c))          # 0 facing / back, 90 side on
    return a if dx > 0 else 180 - a         # dx > 0: front view; dx < 0: back view


def angles(kp, sc):
    """torso and head yaw (0 = facing camera, 180 = back to camera, ~90 = side on)"""
    sh = np.hypot(*(kp[LSH] - kp[RSH]))
    hip_h = np.hypot(*((kp[LSH] + kp[RSH]) / 2 - (kp[LHIP] + kp[RHIP]) / 2))
    # a player's shoulder width is ~0.45 of his shoulder-to-hip height... seen square on
    torso = yaw_from_pair(kp[LSH], kp[RSH], sc[LSH], sc[RSH], 0.75 * hip_h)
    face = sc[[NOSE, LEYE, REYE]]
    ears = sc[[LEAR, REAR]]
    if face.max() < 0.3 and ears.max() >= 0.3:
        head = 180.0                         # only the back of the head: looking away from the camera
    elif sc[LEAR] >= 0.3 and sc[REAR] >= 0.3 and sc[NOSE] >= 0.3:
        mid = (kp[LEAR][0] + kp[REAR][0]) / 2
        span = abs(kp[LEAR][0] - kp[REAR][0]) + 1e-6
        head = float(np.clip((kp[NOSE][0] - mid) / (span / 2), -1, 1))
        head = math.degrees(math.asin(head))                     # 0 facing, +-90 profile
    elif sc[NOSE] >= 0.3 and ears.max() >= 0.3:
        e = LEAR if sc[LEAR] > sc[REAR] else REAR
        head = 75.0 if kp[NOSE][0] < kp[e][0] else -75.0         # profile: one ear and the nose
    else:
        head = math.nan
    return torso, head


class Tracker:
    def __init__(self):
        self.tracks, self.next = {}, 0

    def update(self, boxes):
        ids = [-1] * len(boxes)
        used = set()
        for i, b in enumerate(boxes):
            best, bid = 0.3, None
            for tid, tb in self.tracks.items():
                if tid in used:
                    continue
                iou = _iou(b, tb)
                if iou > best:
                    best, bid = iou, tid
            if bid is None:
                bid, self.next = self.next, self.next + 1
            ids[i] = bid
            used.add(bid)
            self.tracks[bid] = b
        self.tracks = {k: v for k, v in self.tracks.items() if k in used}
        return ids


def _iou(a, b):
    x0, y0, x1, y1 = max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])
    inter = max(0, x1 - x0) * max(0, y1 - y0)
    return inter / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter + 1e-9)


def frames(path, every):
    img = cv2.imread(path)
    if img is not None:
        yield 0, img
        return
    cap = cv2.VideoCapture(path)
    i = 0
    while True:
        ok, f = cap.read()
        if not ok:
            break
        if i % every == 0:
            yield i, f
        i += 1


def draw(img, rows):
    out = img.copy()
    for r in rows:
        x0, y0, x1, y1 = map(int, r["box"])
        cv2.rectangle(out, (x0, y0), (x1, y1), (0, 255, 255), 1)
        lab = f"{r['id']} T{'' if math.isnan(r['torso']) else int(r['torso'])} H{'' if math.isnan(r['head']) else int(r['head'])}"
        cv2.putText(out, lab, (x0, y0 - 3), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (0, 255, 255), 1, cv2.LINE_AA)
        for k in (NOSE, LEAR, REAR, LSH, RSH, LHIP, RHIP):
            if r["kc"][k] > 0.3:
                cv2.circle(out, tuple(int(v) for v in r["kp"][k]), 2, (0, 0, 255) if k <= REAR else (255, 0, 0), -1)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("--models", required=True)
    ap.add_argument("--out")
    ap.add_argument("--every", type=int, default=2)
    ap.add_argument("--scale", type=float, default=2.0)
    ap.add_argument("--preview")
    ap.add_argument("--all-people", action="store_true", help="keep people off the grass too (crowd, benches)")
    ap.add_argument("--max-frames", type=int, default=10 ** 9)
    a = ap.parse_args()
    det, pose = load(a.models)
    trk = Tracker()
    out = open(a.out, "w") if a.out else None
    for n, (fi, img) in enumerate(frames(a.src, a.every)):
        if n >= a.max_frames:
            break
        boxes, scores = detect(det, img, a.scale)
        if not a.all_people and len(boxes):
            k = on_pitch(img, boxes)
            boxes, scores = boxes[k], scores[k]
        rows = []
        if len(boxes):
            kps, kcs = pose(img, bboxes=boxes.tolist())
            ids = trk.update(boxes)
            for b, kp, kc, tid in zip(boxes, kps, kcs, ids):
                t, h = angles(kp, kc)
                rows.append(dict(id=tid, box=b.round(1).tolist(), torso=t, head=h, kp=kp, kc=kc))
        if out:
            out.write(json.dumps(dict(frame=fi, players=[dict(id=r["id"], box=r["box"],
                                 torso=None if math.isnan(r["torso"]) else round(r["torso"]),
                                 head=None if math.isnan(r["head"]) else round(r["head"]),
                                 conf=round(float(np.mean(r["kc"][:17])), 2)) for r in rows])) + "\n")
        if a.preview and n == 0:
            cv2.imwrite(a.preview, draw(img, rows))
        print(f"frame {fi}: {len(rows)} players", file=sys.stderr)


if __name__ == "__main__":
    main()
