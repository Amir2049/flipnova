#!/usr/bin/env python3
"""Sculpts the fighters from signed-distance shapes and writes assets/<id>.bin + assets/fighters.json.
No downloaded or generated models: every shape below is written by hand.   python3 tools/sculpt.py [id ...]
Space: metres, Y up, the fighter looks at +Z, his LEFT is +X. Bind pose = arms 40 degrees down."""
import sys, json, os, math, types
import numpy as np
from multiprocessing import Pool
A = np.array; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR', 't1', 't2', 't3', 't4']
BI = {b: i for i, b in enumerate(BONES)}

# ---------------------------------------------------------------- distance shapes
def rc(P, a, b, ra, rb):
    a, b = A(a, float), A(b, float); d = b - a; t = np.clip(((P - a) @ d) / max(d @ d, 1e-9), 0, 1)
    return np.linalg.norm(P - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
def rot(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = [f(math.radians(v)) for v in (rx, ry, rz) for f in (math.cos, math.sin)]
    return A([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]) @ A([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ A([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
def el(P, c, r, R=None):
    q = P - A(c, float); q = q @ R if R is not None else q; r = A(r, float); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1) + 1e-9
    return k0 * (k0 - 1) / k1
def box(P, c, h, rad=.01, R=None):
    q = P - A(c, float); q = q @ R if R is not None else q; d = np.abs(q) - (A(h, float) - rad)
    return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(axis=1), 0) - rad
def ring(P, c, rx, rz, r, h=None, R=None):  # elliptical torus lying flat (h = vertical half size for a flat band)
    q = P - A(c, float); q = q @ R if R is not None else q; a = np.sqrt((q[:, 0] / rx) ** 2 + (q[:, 2] / rz) ** 2) + 1e-9; m = (a - 1) * np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2) / a
    if h is None: return np.sqrt(m * m + q[:, 1] ** 2) - r
    dx, dy = np.abs(m) - r, np.abs(q[:, 1]) - h; return np.sqrt(np.maximum(dx, 0) ** 2 + np.maximum(dy, 0) ** 2) + np.minimum(np.maximum(dx, dy), 0) - .004
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def U(ds, k):
    o = ds[0]
    for d in ds[1:]: o = smin(o, d, k)
    return o
def pick(v, a, b, e=.012): m = np.clip(np.asarray(v) / e + .5, 0, 1)[:, None]; return A(a) * m + A(b) * (1 - m)  # soft painted edge: a where v > 0
mx = lambda v, s: [v[0] * s, v[1], v[2]]

# ---------------------------------------------------------------- surface nets + projection onto the true surface
DETAIL = float(os.environ.get('DETAIL', 1.42))  # bigger = fewer triangles
def mesh(f, lo, hi, h):
    h *= DETAIL if h > .006 else 1 + (DETAIL - 1) * .5
    lo, hi = A(lo, float), A(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3).astype(np.float32); v = np.concatenate([f(c) for c in np.array_split(G, max(1, len(G) // 200000))]).reshape(n); s = v < 0
    c = np.zeros(n - 1, int); acc = np.zeros((*(n - 1), 3)); cnt = np.zeros(n - 1)
    for i in range(8): o = [(i >> k) & 1 for k in range(3)]; c += s[o[0]:n[0] - 1 + o[0], o[1]:n[1] - 1 + o[1], o[2]:n[2] - 1 + o[2]]
    act = (c > 0) & (c < 8)
    for a in range(3):
        for i in range(4):
            o = [0, 0, 0]; o[(a + 1) % 3] = i & 1; o[(a + 2) % 3] = i >> 1; e = list(o); e[a] = 1
            v0 = v[tuple(slice(o[k], n[k] - 1 + o[k]) for k in range(3))]; v1 = v[tuple(slice(e[k], n[k] - 1 + e[k]) for k in range(3))]; m = (v0 < 0) != (v1 < 0); t = np.where(m, v0 / np.where(m, v0 - v1, 1), 0)
            for k in range(3): acc[..., k] += np.where(m, t if k == a else o[k], 0)
            cnt += m
    idx = -np.ones(n - 1, int); idx[act] = np.arange(act.sum()); cell = np.argwhere(act); V = lo + (cell + acc[act] / cnt[act][:, None]) * h; T = []
    for a in range(3):
        b, d = (a + 1) % 3, (a + 2) % 3; sl0 = [slice(None)] * 3; sl1 = [slice(None)] * 3; sl0[a] = slice(0, n[a] - 1); sl1[a] = slice(1, n[a]); s0, s1 = s[tuple(sl0)], s[tuple(sl1)]; E = np.argwhere(s0 != s1); E = E[(E[:, b] > 0) & (E[:, d] > 0) & (E[:, b] < n[b] - 1) & (E[:, d] < n[d] - 1)]
        if not len(E): continue
        fl = s0[tuple(E.T)]
        def at(db, dd): q = E.copy(); q[:, b] -= db; q[:, d] -= dd; return idx[tuple(q.T)]
        q = np.stack([at(1, 1), at(0, 1), at(0, 0), at(1, 0)], 1); q[~fl] = q[~fl][:, ::-1]; T += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    T = np.concatenate(T)
    for _ in range(4): N, d = grad(f, V, h * .35); V = V - N * np.clip(d, -h * .5, h * .5)[:, None]
    return V, T, grad(f, V, h * .45)[0]
def grad(f, V, e):
    g = np.stack([f(V + e * np.eye(3)[i]) - f(V - e * np.eye(3)[i]) for i in range(3)], 1) / (2 * e); L = np.linalg.norm(g, axis=1) + 1e-9; return g / L[:, None], f(V) / L

# ---------------------------------------------------------------- a body from proportions
class Body:
    def __init__(s, sh=.2, hip=.1, arm=1., leg=1., mus=1., waist=.118, belly=0., chest=1., headk=1.12, fem=0., bulk=1.):
        s.__dict__.update({k: v for k, v in locals().items() if k != 's'}); J = s.J = {}
        J['hips'] = [0, .95, 0]; J['spine'] = [0, 1.07, 0]; J['chest'] = [0, 1.22, 0]; J['neck'] = [0, 1.475, -.012]; J['head'] = [0, 1.555, .0]
        ca, sa = math.cos(math.radians(42)), math.sin(math.radians(42)); u, f = .285 * arm, .265 * arm
        for S, x in (('L', 1), ('R', -1)):
            a = [sh * x, 1.415, -.008]; e = [a[0] + ca * u * x, a[1] - sa * u, a[2] - .008]; w = [e[0] + ca * f * x, e[1] - sa * f, e[2] + .02]; J['arm' + S], J['fore' + S], J['hand' + S] = a, e, w
            J['leg' + S] = [hip * x, .915, 0]; J['shin' + S] = [(hip + .025) * x, .5, .012]; J['foot' + S] = [(hip + .04) * x, .085, -.012]
        s.hc = A(J['head']) + [0, .105 * headk, .012]; s.prims = s.make()
    def make(s):  # (bone, group, fn): group sets the blend size
        J, m, b, L = s.J, s.mus, s.bulk, []; ad = lambda bone, fn, k=.045: L.append((bone, fn, k)); w = s.waist
        ad('hips', lambda P: el(P, [0, .945, -.004], [(.128 + s.hip * .28 + .012 * s.fem) * b, .1, .108 * b])); ad('spine', lambda P: el(P, [0, 1.08, .0], [w * b, .14, w * .8 * b]), .07); ad('chest', lambda P: el(P, [0, 1.285, -.006], [.15 * s.chest * (1 - .06 * s.fem), .17, .108 * s.chest]), .07)
        if s.belly: ad('spine', lambda P: el(P, [0, 1.06, .055], [w * 1.18 * b, .15, .1 + s.belly * .09]), .06)
        for S, x in (('L', 1), ('R', -1)):
            a, e, h, l, k, f = [A(J[n + S]) for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot')]; r = b
            if s.fem: ad('chest', lambda P, x=x: el(P, [.058 * x, 1.325, .072], [.062, .06, .058]), .03)
            else: ad('chest', lambda P, x=x: el(P, [.072 * x * s.chest, 1.352, .066 * s.chest], [.088 * s.chest, .062, .046 + .014 * m], rot(0, 14 * x, -8 * x)), .018)
            ad('chest', lambda P, x=x: el(P, [.112 * x * s.chest, 1.27, -.032], [.066 * m, .14, .07], rot(0, 0, -9 * x)), .04); ad('chest', lambda P, x=x, a=a: rc(P, [.03 * x, 1.49, -.022], a + [-.03 * x, .022, -.008], .04 * m, .046 * m), .05)
            ad('arm' + S, lambda P, a=a, x=x: el(P, a + [.018 * x, .004, 0], [.066 * m * r, .074 * m * r, .066 * m * r], rot(0, 0, -30 * x)), .03); ad('arm' + S, lambda P, a=a, e=e: rc(P, a, e, .05 * r, .039 * r)); d = e - a
            ad('arm' + S, lambda P, a=a, d=d, r=r: rc(P, a + d * .35 + [0, 0, .016], a + d * .72 + [0, 0, .014], .041 * m * r, .036 * m * r), .02); ad('arm' + S, lambda P, a=a, d=d, r=r: rc(P, a + d * .3 + [0, 0, -.018], a + d * .66 + [0, 0, -.018], .04 * m * r, .032 * m * r), .02)
            g = h - e; ad('fore' + S, lambda P, e=e, g=g, r=r: rc(P, e + g * .16, e + g * .45, .046 * m * r, .042 * m * r), .03); ad('fore' + S, lambda P, e=e, h=h, r=r: rc(P, e, h, .038 * r, .029 * r), .03); ad('hand' + S, lambda P, h=h, g=g: rc(P, h, h + g * .2, .028 * r, .026), .02)
            t = .092 * s.leg * r; ad('leg' + S, lambda P, l=l, k=k, t=t: rc(P, l + [0, -.03, 0], k + [0, .04, -.004], t, .056 * s.leg * r)); q = k - l
            ad('leg' + S, lambda P, l=l, q=q, x=x: el(P, l + q * .42 + [.012 * x, 0, .03], [.066 * m * s.leg * r, .16, .058 * m * s.leg * r]), .03); ad('hips', lambda P, x=x: el(P, [.062 * x * r, .915, -.058], [.078 * r, .088, .072 * r]), .035)
            z = f - k; ad('shin' + S, lambda P, k=k, f=f: rc(P, k, f, .05 * s.leg * r, .034 * r)); ad('shin' + S, lambda P, k=k, z=z: el(P, k + z * .3 + [0, 0, -.03], [.046 * m * s.leg * r, .11, .044 * m * s.leg * r]), .03); ad('shin' + S, lambda P, k=k: el(P, k + [0, .004, .026], [.038 * r, .046, .032 * r]), .025); ad('foot' + S, lambda P, f=f: rc(P, f, f + [0, -.03, .02], .036, .034), .03)
        n, h = A(J['neck']), A(J['head']); ad('neck', lambda P: rc(P, n + [0, -.04, -.01], h + [0, .02, -.004], .056 * (.85 + .15 * m) * (1 - .14 * s.fem), .05 * (1 - .14 * s.fem)), .04)
        return L
    def sdf(s, P, skip=(), only=None):
        o = None
        for b, f, k in s.prims:
            if b in skip or (only and b not in only): continue
            d = f(P); o = d if o is None else smin(o, d, k)
        return o
    def abs_(s, P, d):  # cut the six-pack and the sternum line into a torso
        for y in (1.03, 1.095, 1.16): d = smax(d, -rc(P, [-.05, y, .125 * s.bulk], [.05, y, .125 * s.bulk], .017, .017), .022)
        return smax(d, -rc(P, [0, .98, .128 * s.bulk], [0, 1.39, .118], .013, .012), .02)
    def weights(s, P, extra=None):
        D = np.full((len(P), len(BONES)), 9., np.float32)
        for b, f, _ in s.prims: i = BI[b]; D[:, i] = np.minimum(D[:, i], f(P))
        D[:, BI['head']] = np.minimum(D[:, BI['head']], el(P, s.hc, [.09 * s.headk, .125 * s.headk, .1 * s.headk])); return soft(D)
def soft(D, tau=.017):
    w = np.exp(-(D - D.min(1, keepdims=True)) / tau); o = np.argsort(-w, 1)[:, :4]; W = np.take_along_axis(w, o, 1); W[W < .02] = 0; return o, W / W.sum(1, keepdims=True)

# ---------------------------------------------------------------- parts
class Fighter:
    def __init__(s, id, body, scale): s.id, s.b, s.scale, s.parts, s.tail = id, body, scale, [], None
    def part(s, f, lo, hi, h, col, gloss=.1, emis=0., bone=None, hide=None, paint=None, cav=1.):
        f = types.FunctionType(f.__code__, f.__globals__, None, f.__defaults__, tuple(types.CellType(c.cell_contents) for c in f.__closure__ or ()))  # freeze loop variables: the shape is asked again later for shading
        V, T, N = mesh(f, lo, hi, h)
        if hide is not None: gone = hide(V) < -.008; T = T[~gone[T].all(1)]
        use = np.unique(T); m = -np.ones(len(V), int); m[use] = np.arange(len(use)); V, N, T = V[use], N[use], m[T]
        C = np.tile(A(col, float), (len(V), 1)); lap = lambda r: np.mean([f(V + r * d) for d in np.concatenate([np.eye(3), -np.eye(3)])], 0) / r; c = np.clip(lap(max(h * 1.3, .012)) * 2.2, -1, 1) * cav
        C = C * (1 + np.where(c < 0, c * .75, c * .22))[:, None]  # painted creases and worn edges
        if paint: C = paint(V, N, C)
        if bone is None: I, W = s.b.weights(V)
        elif callable(bone): I, W = bone(V)
        else: I = np.zeros((len(V), 4), int); I[:, 0] = BI[bone]; W = np.zeros((len(V), 4)); W[:, 0] = 1
        s.parts.append((V, N, C, np.tile([gloss, emis], (len(V), 1)), I, W, T, f))
    def sym(s, f, lo, hi, h, col, bones=None, **k):  # f(P, S, x)
        for S, x in (('L', 1), ('R', -1)):
            a, b = (lo, hi) if x > 0 else ([-hi[0], *lo[1:]], [-lo[0], *hi[1:]]); s.part(lambda P, S=S, x=x: f(P, S, x), a, b, h, col, bone=bones and bones + S, **k)
    def save(s):
        V = np.concatenate([p[0] for p in s.parts]); N = np.concatenate([p[1] for p in s.parts]); C = np.concatenate([p[2] for p in s.parts]); M = np.concatenate([p[3] for p in s.parts]); I = np.concatenate([p[4] for p in s.parts]); W = np.concatenate([p[5] for p in s.parts]); o, T = 0, []
        for p in s.parts: T.append(p[6] + o); o += len(p[0])
        T = np.concatenate(T); ao = np.ones(len(V))
        fs = [(p[7], p[0].min(0) - .12, p[0].max(0) + .12) for p in s.parts]
        for r, k in ((.022, .5), (.055, .75), (.11, .8)):  # occlusion from every part, so clothes darken the skin under them
            Q = V + N * r; d = np.full(len(V), r)
            for f, lo, hi in fs:
                m = ((Q > lo) & (Q < hi)).all(1)
                if m.any(): d[m] = np.minimum(d[m], f(Q[m]))
            ao -= k * np.clip((r - d) / r, 0, 1) * .5
        ao = np.clip(ao, .12, 1); q = np.round(W * 255).astype(int); q[:, 0] += 255 - q.sum(1); n = len(V)
        blob = b''.join([np.round(V * 12000).astype('<i2').tobytes(), np.pad(np.round(N * 127), ((0, 0), (0, 1))).astype('i1').tobytes(), np.round(np.clip(np.c_[C, ao], 0, 1) * 255).astype('u1').tobytes(), np.round(np.clip(np.c_[M, np.zeros((n, 2))], 0, 1) * 255).astype('u1').tobytes(), I.astype('u1').tobytes(), q.astype('u1').tobytes()])
        blob += b'\0' * (-len(blob) % 4) + T.astype('<u4').tobytes(); open(f'{OUT}/{s.id}.bin', 'wb').write(blob); assert np.abs(V).max() < 2.7
        J = dict(s.b.J); t = s.tail or ('chest', [[0, 1.3, -.1], [0, 1.2, -.12], [0, 1.1, -.12], [0, 1., -.12]])
        for i, p in enumerate(t[1]): J[f't{i + 1}'] = list(map(float, p))
        print(s.id, n, 'verts', len(T), 'tris', len(blob) // 1024, 'KB', flush=True); return dict(id=s.id, n=n, t=len(T), scale=s.scale, joints=[[round(float(c), 4) for c in J[b]] for b in BONES], tailParent=t[0])

# ---------------------------------------------------------------- shared pieces
def head(F, skin, brow, iris, *, jaw=1., nose=1., fem=0., anger=1., lip=None, ears=True, glow=None, hood=None):
    k, c = F.b.headk, F.b.hc; L = lambda P: (P - c) / k; lip = lip or [v * .72 for v in skin]
    def f(P):
        q = L(P); d = U([el(q, [0, .03, -.012], [.082, .09, .097]), el(q, [0, -.045, .022], [.056 * jaw, .06, .064]), rc(q, [-.012 * jaw, -.094, .062], [.012 * jaw, -.094, .062], .018 * (1 - .15 * fem), .018 * (1 - .15 * fem))], .05)
        for x in (1, -1): d = U([d, el(q, [.046 * x * jaw, -.052, .004], [.022, .034, .034]), el(q, [.043 * x, -.016, .066], [.024, .018, .02])], .03); d = smin(d, el(q, [.083 * x, -.006, -.006], [.011, .028, .019], rot(0, 25 * x, 0)), .012) if ears else d
        d = smin(d, rc(q, [-.04, .026, .08], [.04, .026, .08], .012 * (1 - .4 * fem), .012 * (1 - .4 * fem)), .026)
        for x in (1, -1): d = smax(d, -el(q, [.034 * x, .003, .103], [.0225, .0145, .02]), .012)
        d = U([d, rc(q, [0, .018, .09], [0, -.026, .104 + .008 * nose], .0085 * nose, .0125 * nose)], .014); d = U([d, el(q, [.0125 * nose, -.03, .098], [.0085, .007, .01]), el(q, [-.0125 * nose, -.03, .098], [.0085, .007, .01])], .008)
        d = smin(d, el(q, [0, -.0585, .083], [.026, .013, .011]), .012); d = smax(d, -rc(q, [-.021, -.0585, .092], [.021, -.0585, .092], .0028, .0028), .004); return smin(d * k, rc(P, F.b.J['neck'], F.b.J['head'], .045, .048), .03)
    def paint(V, N, C):
        q = L(V); r = np.exp(-(((np.abs(q[:, 0]) - .046) / .02) ** 2 + ((q[:, 1] + .022) / .02) ** 2)) * (q[:, 2] > .04); C = C * (1 - r[:, None] * A([0., .16, .16])); m = np.exp(-((q[:, 0] / .022) ** 2 + ((q[:, 1] + .0585) / .009) ** 2) ** 2) * (q[:, 2] > .07); C = C + (A(lip) - C) * (m * .8)[:, None]
        z = np.exp(-(((np.abs(q[:, 0]) - .034) / .027) ** 2 + ((q[:, 1] - .004) / .018) ** 2) ** 2) * (q[:, 2] > .05); return C * (1 - (.3 + .25 * fem) * z)[:, None]
    lo, hi = c - A([.12, .19, .12]) * k, c + A([.12, .135, .135]) * k; F.part(f, lo, hi, .0068, skin, .22, bone=None, hide=hood, paint=paint)
    for x in (1, -1):
        e = A([.0335 * x, .0025, .0765]); F.part(lambda P: el(L(P), e, [.0215, .0145, .0145], rot(0, 20 * x, 0)) * k, c + (e - .03) * k, c + (e + .03) * k, .0045, glow or [.97, .96, .93], .5, 1. if glow else 0., bone='head', cav=0)
        if not glow: p = A([.031 * x, .0015, .0895]); F.part(lambda P: el(L(P), p, [.0088, .0102, .005], rot(0, 14 * x, 0)) * k, c + (p - .02) * k, c + (p + .02) * k, .003, iris, .9, bone='head', cav=0, paint=lambda V, N, C: np.where((np.linalg.norm((L(V) - p)[:, :2], axis=1) < .0052)[:, None], .03, C))
        a, b = [.012 * x, .0235 - .004 * anger, .1], [.056 * x, .031 + .004 * anger, .0775]; F.part(lambda P: U([rc(L(P), a, A(a) * .5 + A(b) * .5 + [0, .004, .004], .0068 * (1 - .3 * fem), .0072 * (1 - .3 * fem)), rc(L(P), A(a) * .5 + A(b) * .5 + [0, .004, .004], b, .0072 * (1 - .3 * fem), .0035)], .006) * k, c + (np.minimum(a, b) - .018) * k, c + (np.maximum(a, b) + .018) * k, .0045, brow, .05, bone='head')
def fists(F, col, gloss=.2, wrap=None, size=1.):
    J = F.b.J
    for S, x in (('L', 1), ('R', -1)):
        h, e = A(J['hand' + S]), A(J['fore' + S]); u = (h - e) / np.linalg.norm(h - e); side = A([0, 0, 1.]); up = np.cross(side, u) * x; up = up if up[1] > 0 else -up; M = np.stack([u, up, side], 1); o = h + u * .055 * size  # local: x along the arm, y back of the hand, z to the thumb
        def f(P, M=M, o=o):
            q = (P - o) @ M / size; d = box(q, [-.004, .006, 0], [.034, .026, .042], .018)
            for i in range(4): z = -.031 + i * .0205; d = U([d, rc(q, [.03, .02, z], [.046, .002, z], .0125, .0125)], .006); d = smin(d, rc(q, [.046, .002, z], [.024, -.024, z], .0122, .011), .005)
            d = smin(d, rc(q, [-.012, -.004, .04], [.022, -.022, .042], .0135, .012), .01); d = smin(d, rc(q, [.022, -.022, .042], [.036, -.027, .012], .012, .0105), .007); return smin(d, rc(q, [-.075, 0, 0], [-.02, 0, 0], .027, .026), .02) * size
        F.part(f, o - .1 * size, o + .1 * size, .0072, col, gloss, bone='hand' + S)
def shoes(F, col, sole, size=1., boot=0., gloss=.25, lace=None):
    for S, x in (('L', 1), ('R', -1)):
        f = A(F.b.J['foot' + S]); y = lambda P: P * 1.
        def up(P, f=f):
            q = (P - A([f[0], 0, f[2]])) / size; d = U([rc(q, [0, .052, -.028], [.004 * x, .042, .125], .043, .036), rc(q, [0, .08, -.01], [0, .1 + boot, -.004], .044, .046 + boot * .06), rc(q, [0, .07, .05], [0, .05, .11], .036, .034)], .03); return smax(d, -(q[:, 1] - .024), .008) * size
        def so(P, f=f):
            q = (P - A([f[0], 0, f[2]])) / size; d = rc(q * [1, .0, 1], [0, 0, -.032], [.004 * x, 0, .132], .05, .045); return smax(d, np.abs(q[:, 1] - .015) - .0155, .012) * size
        F.part(up, A([f[0] - .08 * size, -.01, f[2] - .1 * size]), A([f[0] + .08 * size, (.17 + boot) * size, f[2] + .19 * size]), .0095, col, gloss, bone=(lambda V, S=S: soft(np.stack([np.where(i == BI['foot' + S], np.maximum(V[:, 1] - .1, 0) * 1.2, np.where(i == BI['shin' + S], np.maximum(.17 - V[:, 1], 0) * 1.2, 9.)) for i in range(len(BONES))], 1))))
        F.part(so, A([f[0] - .08 * size, -.01, f[2] - .1 * size]), A([f[0] + .08 * size, .05, f[2] + .2 * size]), .0095, sole, .1, bone='foot' + S)
        if lace: F.part(lambda P, f=f: U([rc((P - A([f[0], 0, f[2]])) / size, [-.026, .1 - i * .012, .044 + i * .02], [.026, .1 - i * .012, .044 + i * .02], .005, .005) for i in range(4)], .001) * size, A([f[0] - .05, .04, f[2] + .02]), A([f[0] + .05, .13, f[2] + .13]) + (size - 1) * .1, .005, lace, .1, bone='foot' + S)
def fold(P, a=.004, f=60, tilt=.5): return a * np.sin(P[:, 1] * f + np.sin(P[:, 0] * 23 + P[:, 2] * 17) * 1.3 + P[:, 0] * f * tilt)
LEGS = ('hips', 'legL', 'legR', 'shinL', 'shinR')
def pants(F, col, loose=.016, bottom=.13, top=1.01, cuff=.0, paint=None, flare=0., gloss=.06, h=.0135):
    b = F.b
    def f(P):
        d = b.sdf(P, only=LEGS) - loose - fold(P, .0035, 48) * np.clip((.95 - P[:, 1]) * 4, 0, 1)
        for S in 'LR':
            k, ft = A(b.J['shin' + S]), A(b.J['foot' + S]); d = smin(d, rc(P, k + [0, .02, 0], A([ft[0], bottom + .02, ft[2]]), .066 * b.leg * b.bulk + loose * .4, .05 + loose * .5 + flare), .04)
        return smax(smax(d, P[:, 1] - top, .01), bottom - P[:, 1], .012)
    w = .3 * b.bulk + b.hip * .4 + flare; F.part(f, [-w, bottom - .03, -.24 - flare], [w, top + .03, .24 + flare], h, col, gloss, paint=paint); return f
def tailpath(F, parent, pts): F.tail = (parent, pts); return lambda V: chainw(V, pts, parent)
def chainw(V, pts, parent):
    D = np.full((len(V), len(BONES)), 9.); p = [A(q, float) for q in pts]; p.append(p[-1] * 2 - p[-2])
    for i in range(4): D[:, BI[f't{i + 1}']] = rc(V, p[i], p[i + 1], .01, .01)
    return soft(D, .02)
def ribbon(P, pts, w, t, R=None):
    ds = []; p = [A(q, float) for q in pts]
    for a, b in zip(p, p[1:]): d = b - a; tt = np.clip(((P - a) @ d) / (d @ d), 0, 1); q = P - a - tt[:, None] * d; z = np.cross(d / np.linalg.norm(d), [1, 0, 0]); ds.append(np.linalg.norm(np.stack([np.maximum(np.abs(q[:, 0]) - w, 0), q @ (z / np.linalg.norm(z)) , (q @ d) / np.linalg.norm(d)], 1), axis=1) - t)
    return U(ds, .01)
def skin(F, col, hide=None, abs_=True, lo=None, hi=None, h=.0135, extra=None):
    b = F.b; f = (lambda P: b.abs_(P, b.sdf(P, skip=()))) if abs_ else (lambda P: b.sdf(P)); r = .78; F.part(f, lo or [-r, .02, -.24], hi or [r, 1.6, .26], h, col, .24, hide=hide, paint=extra)
def torso(F, off, y0, y1, arms=0., k=.0): # an offset shell of the torso, with sleeves of a given length (0..1 upper, 1..2 fore)
    b = F.b; J = b.J
    def f(P):
        d = b.sdf(P, only=('hips', 'spine', 'chest')); 
        for S in 'LR':
            a, e, h = A(J['arm' + S]), A(J['fore' + S]), A(J['hand' + S]); x = 1 if S == 'L' else -1
            if arms > 0: u = min(arms, 1); d = smin(d, U([rc(P, a, a + (e - a) * u, .066 * b.mus * b.bulk, .052 * b.mus * b.bulk)] + ([rc(P, e, e + (h - e) * (arms - 1), .05 * b.mus * b.bulk, .043 * b.bulk)] if arms > 1 else []), .03), .04)
            else: d = smax(d, -(rc(P, a + [.035 * x, -.03, 0], a + [.2 * x, .0, 0], .068 * b.mus, .12)), .012)
        return smax(smax(d - off - fold(P, .0025, 42), y0 - P[:, 1], .01), P[:, 1] - y1, .01)
    return f
def belt(F, y, col, r=.011, h=.026, gloss=.3, grow=.014):
    b = F.b; Q = np.stack([np.r_[np.linspace(0, .4, 400), np.zeros(400)], np.full(800, y), np.r_[np.zeros(400), np.linspace(0, .4, 400)]], 1); d = b.sdf(Q, only=('hips', 'spine', 'legL', 'legR')); rx, rz = np.linspace(0, .4, 400)[np.argmax(d[:400] > 0)] + grow, np.linspace(0, .4, 400)[np.argmax(d[400:] > 0)] + grow
    F.part(lambda P: ring(P, [0, y, 0], rx, rz, r, h), [-rx - .05, y - h - .03, -rz - .05], [rx + .05, y + h + .03, rz + .05], .0095, col, gloss, bone='hips' if y < 1.03 else 'spine'); return rx, rz
def bands(F, seg, t0, t1, r, col, n=5, gloss=.05, thick=.006, rough=.35):  # wraps round a limb
    J = F.b.J
    for S in 'LR':
        a, b = A(J[seg[0] + S]), A(J[seg[1] + S]); d = b - a; L = np.linalg.norm(d); u = d / L
        def f(P, a=a, u=u, L=L):
            q = P - a; s = q @ u; rad = np.linalg.norm(q - s[:, None] * u, axis=1); t = s / L; rr = r[0] + (r[1] - r[0]) * (t - t0) / (t1 - t0); return smax(rad - rr - thick * np.abs(np.sin((t - t0) / (t1 - t0) * n * math.pi + q[:, 2] * 22 * rough)), np.abs(t - (t0 + t1) / 2) * L - (t1 - t0) / 2 * L, .006)
        p, q = a + d * t0, a + d * t1; m = max(r) + .03; F.part(f, np.minimum(p, q) - m, np.maximum(p, q) + m, .0085, col, gloss, bone=seg[0] + S)

# ================================================================ the cast
def zein():
    F = Fighter('zein', Body(sh=.2, mus=1.02, waist=.136, chest=.93, headk=1.2, bulk=1.04), 1.0); sk = [.80, .53, .36]; J = F.b.J
    red, dark, white = [.86, .10, .11], [.115, .12, .165], [.93, .91, .86]
    pf = pants(F, dark, .014, .14, 1.0, paint=lambda V, N, C: pick(np.where(np.abs(N[:, 0]) > .55, .03 - np.abs(V[:, 2] - .004), -1), white, dark)); tee = torso(F, .008, .97, 1.44)
    base = torso(F, .032, .97, 1.475, .85); jk = lambda P: smax(base(P), -box(P, [0, 1.2, .2], [.05 + .0, .4, .2], .02) + np.clip((P[:, 1] - 1.2) * -.12, -.03, .02), .012); F.part(jk, [-.5, .93, -.24], [.5, 1.5, .24], .0125, red, .16, paint=lambda V, N, C: np.where(((V[:, 1] < 1.0))[:, None], A(dark), C))
    F.part(tee, [-.27, .94, -.2], [.27, 1.48, .2], .0125, white, .05, hide=jk)
    F.part(lambda P: U([rc(P, [.1 * x, 1.44, .055], [.085 * x, 1.49, -.05], .022, .03) for x in (1, -1)] + [rc(P, [-.085, 1.49, -.05], [.085, 1.49, -.05], .03, .03), el(P, [0, 1.44, -.105], [.1, .07, .045])], .03), [-.17, 1.34, -.2], [.17, 1.56, .11], .011, [.7, .07, .085], .1)
    skin(F, sk, lambda P: np.minimum(np.minimum(pf(P), tee(P)), jk(P)), abs_=False); bands(F, ('fore', 'hand'), .42, 1.02, (.044, .036), white, 5); fists(F, white, .05, size=1.16); shoes(F, white, [.75, .08, .09], 1.08, .02, lace=red); belt(F, .95, [.07, .07, .09], .008, .018)
    head(F, sk, [.09, .06, .05], [.33, .17, .07]); c, k = F.b.hc, F.b.headk
    rs = np.random.RandomState(7); locks = []
    for i in range(46):
        t, a = rs.uniform(0, 1), rs.uniform(-1, 1); o = A([.066 * a, .098 - .035 * a * a - .05 * max(0, t - .55), .07 - .16 * t]); d = A([.028 * a + .012 * rs.randn(), .062 - .05 * t + .012 * rs.rand(), .034 - .085 * t]); locks.append((o, o + d * (1.05 + .3 * rs.rand())))
    hair = lambda P: U([smax(el((P - c) / k, [0, .038, -.018], [.0885, .092, .1]), -((P - c) / k)[:, 1] + .028 - np.clip(((P - c) / k)[:, 2] * -1.1, -.05, .085) * 1. + np.clip(((P - c) / k)[:, 2] - .035, 0, 1) * 1.1, .012)] + [rc((P - c) / k, a, b, .022, .0045) for a, b in locks], .01) * k
    F.part(hair, c - A([.12, .1, .14]) * k, c + A([.13, .23, .16]) * k, .0056, [.10, .06, .05], .35, bone='head')
    F.part(lambda P: ring((P - c) / k, [0, .05, -.01], .0885, .1, .004, .0125, rot(-9)) * k, c + A([-.11, .01, -.13]) * k, c + A([.11, .09, .12]) * k, .0062, red, .1, bone='head')
    pts = [c + A(v) * k for v in ([0, .035, -.112], [0, .015, -.18], [0, -.02, -.24], [0, -.06, -.3])]; end = [*pts, c + A([0, -.1, -.36]) * k]; F.part(lambda P: np.minimum(ribbon(P - [.018, 0, 0], end, .013, .0105), ribbon(P - [-.02, .01, 0], end[:-1], .013, .0105)), c + A([-.06, -.13, -.4]) * k, c + A([.06, .07, -.09]) * k, .0075, red, .1, bone=tailpath(F, 'head', pts)); return F
def shams():
    F = Fighter('shams', Body(sh=.168, hip=.105, mus=.84, waist=.104, chest=.86, leg=.98, fem=1., headk=1.22), .97); sk = [.66, .42, .28]; teal, yel, blk = [.02, .42, .45], [1., .66, .06], [.08, .07, .1]
    pf = pants(F, blk, .02, .3, 1.0, flare=.028, paint=lambda V, N, C: pick(.345 - V[:, 1], yel, C)); base = torso(F, .008, .98, 1.47); top = lambda P: smax(base(P), -rc(P, [0, 1.5, .1], [0, 1.44, .12], .06, .045), .01)
    F.part(top, [-.25, .95, -.18], [.25, 1.5, .2], .0115, teal, .18, paint=lambda V, N, C: pick(.024 - np.abs(V[:, 0] * .8 + (V[:, 1] - 1.2)), yel, C)); skin(F, sk, lambda P: np.minimum(pf(P), top(P)), abs_=False)
    rx, rz = belt(F, 1.0, yel, .016, .034, .08, .02); F.part(lambda P: U([el(P, [.09, .99, rz - .005], [.034, .03, .022]), ribbon(P, [[.09, .98, rz], [.1, .86, rz + .03], [.105, .74, rz + .035]], .024, .0115)], .012), [.03, .7, .03], [.17, 1.05, rz + .08], .0095, yel, .08, bone='hips')
    bands(F, ('fore', 'hand'), .2, 1.02, (.04, .032), yel, 7); fists(F, sk, size=1.03); bands(F, ('shin', 'foot'), .48, 1.04, (.045, .042), yel, 6); shoes(F, blk, yel, .96, 0.)
    head(F, sk, [.06, .035, .03], [.05, .32, .3], jaw=.88, nose=.8, fem=1., anger=.8, lip=[.62, .16, .16]); c, k = F.b.hc, F.b.headk; q = lambda P: (P - c) / k
    hair = lambda P: U([smax(el(q(P), [0, .036, -.018], [.0895, .094, .102]), -q(P)[:, 1] + .02 - np.clip(q(P)[:, 2] * -1.2, -.06, .075) + np.clip(q(P)[:, 2] - .03, 0, 1) * 1.2, .012), rc(q(P), [.05, .075, .07], [.088, -.02, .058], .017, .008), rc(q(P), [-.05, .075, .07], [-.088, -.02, .058], .017, .008), rc(q(P), [.03, .1, .06], [-.055, .055, .085], .02, .007), el(q(P), [0, .105, -.095], [.032, .032, .032])], .014) * k
    F.part(hair, c - A([.13, .11, .16]) * k, c + A([.13, .17, .13]) * k, .0072, [.11, .045, .03], .4, bone='head'); F.part(lambda P: el(q(P), [0, .11, -.118], [.024, .024, .014], rot(30)) * k, c + A([-.04, .07, -.15]) * k, c + A([.04, .15, -.08]) * k, .006, yel, .2, bone='head')
    pts = [c + A(v) * k for v in ([0, .115, -.125], [0, .08, -.21], [0, -.0, -.26], [0, -.09, -.275])]; e = c + A([0, -.2, -.265]) * k
    F.part(lambda P: U([rc(P, pts[0], pts[1], .026, .046), rc(P, pts[1], pts[2], .046, .05), rc(P, pts[2], pts[3], .05, .04), rc(P, pts[3], e, .04, .006)], .03) + .004 * np.sin(np.arctan2(P[:, 0], P[:, 2] + 1) * 60 + P[:, 0] * 260), c + A([-.08, -.24, -.36]) * k, c + A([.08, .18, -.08]) * k, .0095, [.11, .045, .03], .4, bone=tailpath(F, 'head', pts)); return F
def gabal():
    F = Fighter('gabal', Body(sh=.262, hip=.125, arm=1.1, leg=1.18, mus=1.3, waist=.16, belly=.62, chest=1.34, headk=1.1, bulk=1.2), 1.12); sk = [.62, .38, .25]; grn, lea, gold = [.17, .30, .17], [.27, .13, .07], [.85, .58, .2]
    pf = pants(F, grn, .022, .22, .99, paint=lambda V, N, C: pick(np.sin(np.arctan2(V[:, 2], np.abs(V[:, 0]) - .15) * 7) - .55, [.75, .66, .44], C, .35)); skin(F, sk, pf, abs_=False, lo=[-.9, .02, -.32], hi=[.9, 1.62, .36], h=.0155, extra=lambda V, N, C: C * (1 - .3 * (np.exp(-(V[:, 0] / .07) ** 2 - ((V[:, 1] - 1.32) / .09) ** 2) * (N[:, 2] > .3)))[:, None])
    rx, rz = belt(F, .985, lea, .02, .056, .35, .02); F.part(lambda P: smax(el(P, [0, .985, rz + .02], [.07, .06, .024]), -(np.abs(np.linalg.norm((P - A([0, .985, 0]))[:, :2], axis=1) - .036) - .006) , .004), [-.1, .9, rz - .03], [.1, 1.07, rz + .06], .0085, gold, .9, bone='hips')
    F.part(lambda P: rc(P, [-.2, 1.5, -.02], [.23, 1.03, .1], .001, .001) if 0 else smax(np.abs(F.b.sdf(P, only=('chest', 'spine', 'hips')) - .012) - .008, np.abs((P[:, 0] * .72 + (P[:, 1] - 1.26) * .69)) - .032, .008), [-.36, .96, -.3], [.36, 1.56, .34], .0115, lea, .3)
    bands(F, ('fore', 'hand'), .3, .98, (.07, .055), lea, 3, .35, .005, 0); fists(F, sk, size=1.5); shoes(F, lea, [.1, .06, .05], 1.3, .07)
    for x in (1, -1):
        for S in 'LR': pass
    head(F, sk, [.1, .06, .045], [.2, .12, .06], jaw=1.2, nose=1.35, anger=1.3); c, k = F.b.hc, F.b.headk; q = lambda P: (P - c) / k; rs = np.random.RandomState(2)
    bl = [(A([.055 * math.sin(a), -.055 - .02 * math.cos(a), .02 + .058 * math.cos(a)]), A([.05 * math.sin(a), -.15 - .05 * math.cos(a) - .012 * rs.rand(), .03 + .07 * math.cos(a)])) for a in np.linspace(-1.45, 1.45, 13)]
    F.part(lambda P: smax(U([rc(q(P), a, b, .026, .007) for a, b in bl] + [rc(q(P), [.076 * x, .005, .012], [.062 * x, -.06, .03], .013, .024) for x in (1, -1)] + [rc(q(P), [.004 * x, -.043, .101], [.046 * x, -.062, .082], .0115, .008) for x in (1, -1)], .012), -el(q(P), [0, -.0605, .1], [.026, .0075, .03]), .005) * k, c + A([-.12, -.25, -.05]) * k, c + A([.12, .04, .15]) * k, .0075, [.1, .055, .04], .15, bone='head')
    F.part(lambda P: U([ring(q(P), [.088 * x, -.04, .0], .013, .013, .0035, None, rot(90, 0, 0)) for x in (1, -1)], .001) * k, c + A([-.12, -.07, -.03]) * k, c + A([.12, -.01, .03]) * k, .0045, gold, .9, bone='head')
    pts = [[0, .94, rz + .01], [0, .84, rz + .035], [0, .73, rz + .035], [0, .62, rz + .03]]; F.part(lambda P: ribbon(P, [*pts, [0, .52, rz + .02]], .064, .0125), [-.09, .48, rz - .04], [.09, .97, rz + .09], .0115, [.62, .1, .07], .08, bone=tailpath(F, 'hips', pts), paint=lambda V, N, C: pick(np.maximum(np.abs(V[:, 0]) - .046, .55 - V[:, 1]), gold, C)); return F
def shabah():
    F = Fighter('shabah', Body(sh=.185, mus=.95, waist=.125, chest=.9, leg=.98, headk=1.18), .99); ind, dk, cy, sil = [.13, .12, .28], [.06, .06, .11], [.2, .95, 1.], [.62, .66, .75]
    pf = pants(F, ind, .018, .2, 1.0); base = torso(F, .013, .9, 1.47, 1.35); F.part(base, [-.62, .87, -.22], [.62, 1.5, .2], .0125, ind, .1, paint=lambda V, N, C: pick(np.where(N[:, 2] > 0, .012 - np.abs(V[:, 0] - (V[:, 1] - 1.12) * .42), -1), cy, C))
    skin(F, dk, lambda P: np.minimum(pf(P), base(P)), abs_=False); bands(F, ('fore', 'hand'), .25, 1.0, (.047, .037), sil, 4, .75, .004, 0); bands(F, ('shin', 'foot'), .22, .98, (.058, .05), sil, 4, .75, .004, 0); fists(F, dk, .3, size=1.06); shoes(F, dk, [.1, .1, .16], .98, .03); belt(F, 1.0, sil, .01, .03, .4)
    for x in (1, -1): a = A(F.b.J['armL' if x > 0 else 'armR']); F.part(lambda P: smax(np.minimum(np.abs(el(P, a + [.022 * x, .006, 0], [.09, .092, .09])) - .013, np.abs(el(P, a + [.05 * x, -.03, 0], [.085, .085, .084])) - .013), -((P - a) @ A([.75 * x, .66, 0])) - .0, .008), a - .14, a + .14, .0095, sil, .75, bone='armL' if x > 0 else 'armR')
    head(F, dk, dk, cy, jaw=.95, nose=1.1, glow=cy, ears=False); c, k = F.b.hc, F.b.headk; q = lambda P: (P - c) / k
    F.part(lambda P: smax(U([el(q(P), [0, .034, -.014], [.1, .108, .116]), rc(q(P), [0, .09, -.06], [0, .1, -.15], .05, .008), el(q(P), [0, -.07, -.03], [.086, .07, .09])], .04), -el(q(P), [0, -.006, .12], [.064, .062, .1]), .014) * k, c + A([-.14, -.17, -.19]) * k, c + A([.14, .17, .14]) * k, .0085, ind, .08, bone='head')
    F.part(lambda P: (el(q(P), [0, -.052, .032], [.068, .052, .078]) + .0015 * np.sin(q(P)[:, 1] * 340)) * k, c + A([-.1, -.12, -.06]) * k, c + A([.1, .02, .13]) * k, .0075, [.035, .035, .06], .12, bone='head'); n = A(F.b.J['neck'])
    F.part(lambda P: U([ring(P, n + [0, .02, .0], .085, .085, .027, None, rot(8)), ring(P, n + [0, -.018, .01], .1, .095, .025, None, rot(14, 0, 6))], .012), n - [.16, .1, .16], n + [.16, .1, .16], .0105, [.9, .13, .3], .06, bone='chest')
    pts = [n + A(v) for v in ([.03, .01, -.11], [.03, -.04, -.24], [.03, -.12, -.36], [.03, -.22, -.46])]; e = n + A([.03, -.33, -.54]); F.part(lambda P: np.minimum(ribbon(P, [*pts, e], .04, .0115), ribbon(P + [.06, .02, .0], [*pts], .033, .0115)), n + [-.12, -.4, -.62], n + [.12, .06, -.05], .011, [.9, .13, .3], .06, bone=tailpath(F, 'chest', pts)); return F
def hares():
    F = Fighter('hares', Body(sh=.232, hip=.11, arm=1.06, leg=1.04, mus=1.18, waist=.15, chest=1.16, headk=1.18, bulk=1.06), 1.16); sk = [.20, .16, .2]; gold, lap, glow = [1., .67, .2], [.05, .14, .52], [.25, .9, 1.]
    skin(F, sk, lambda P: np.minimum(sh(P), pl(P)), lo=[-.88, .02, -.28], hi=[.88, 1.62, .3], h=.0145) if 0 else None
    b = F.b; j = b.J; b0 = torso(F, .02, 1.2, 1.5); pl = lambda P: smax(b0(P), -rc(P, [0, 1.55, .1], [0, 1.47, .16], .075, .05), .01)
    kb = lambda P: smax(smax(U([b.sdf(P, only=('hips', 'legL', 'legR')) - .028, el(P, [0, .74, .01], [.235, .3, .19])], .05) - .006 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 34), P[:, 1] - 1.0, .01), .6 - P[:, 1], .012); sh = kb
    skin(F, sk, lambda P: np.minimum(sh(P), pl(P)), lo=[-.88, .02, -.28], hi=[.88, 1.62, .3], h=.0145)
    F.part(pl, [-.34, 1.16, -.24], [.34, 1.54, .26], .0125, gold, .95, paint=lambda V, N, C: pick(np.sin(np.linalg.norm(V - A([0, 1.46, 0]), axis=1) * 70) - .25, lap, C, .6)); F.part(kb, [-.32, .56, -.27], [.32, 1.03, .29], .0125, [.9, .86, .76], .1, paint=lambda V, N, C: pick(.64 - V[:, 1], gold, pick(np.where(V[:, 2] > 0, .062 - np.abs(V[:, 0]), -1), pick(np.sin(V[:, 1] * 62), lap, gold, .7), C)))
    F.part(lambda P: el(P, [0, 1.33, .165], [.03, .03, .018]), [-.05, 1.28, .12], [.05, 1.38, .2], .006, glow, .9, 1., bone='chest'); belt(F, 1.0, gold, .014, .034, .95); bands(F, ('fore', 'hand'), .22, 1.0, (.06, .046), gold, 4, .95, .005, 0); bands(F, ('shin', 'foot'), .1, .98, (.07, .052), gold, 5, .95, .005, 0); fists(F, sk, .3, size=1.34); shoes(F, gold, lap, 1.16, 0., .9)
    for x in (1, -1):
        S = 'L' if x > 0 else 'R'; a = A(j['arm' + S]); bands_ = [(0, .0, .108), (.05, -.036, .1), (.09, -.075, .09)]
        F.part(lambda P: smax(U([np.abs(el(P, a + [(.02 + o) * x, .012 + y, 0], [r, r, r])) - .0135 for o, y, r in bands_], .002), -((P - a) @ A([.72 * x, .69, 0])) - .005, .008), a - .2, a + .2, .0115, gold, .95, bone='arm' + S, paint=lambda V, N, C: C)
    head(F, gold, [.05, .1, .4], glow, jaw=1., nose=1.05, glow=glow, ears=False, lip=[.8, .5, .12]); c, k = b.hc, b.headk; q = lambda P: (P - c) / k
    nem = lambda P: smax(U([el(q(P), [0, .045, -.02], [.1, .1, .112]), rc(q(P), [.09, .03, -.015], [.115, -.1, .0], .024, .034), rc(q(P), [-.09, .03, -.015], [-.115, -.1, .0], .024, .034), rc(q(P), [.112, -.1, .01], [.092, -.23, .075], .034, .026), rc(q(P), [-.112, -.1, .01], [-.092, -.23, .075], .034, .026), rc(q(P), [0, .02, -.1], [0, -.16, -.12], .05, .045)], .04), -el(q(P), [0, -.03, .11], [.074, .088, .1]), .012) * k
    F.part(nem, c + A([-.18, -.3, -.2]) * k, c + A([.18, .17, .16]) * k, .009, lap, .4, bone='head', paint=lambda V, N, C: pick(np.sin((q(V)[:, 1] + q(V)[:, 2] * .35) * 128), gold, C, .8))
    F.part(lambda P: U([ring(q(P), [0, .06, -.012], .101, .112, .005, .011, rot(-8)) , rc(q(P), [0, .07, .108], [0, .115, .125], .013, .012), rc(q(P), [0, .115, .125], [0, .125, .145], .012, .006)], .006) * k, c + A([-.13, .02, -.15]) * k, c + A([.13, .16, .17]) * k, .0068, gold, .95, bone='head'); F.part(lambda P: rc(q(P), [0, -.1, .075], [0, -.2, .1], .013, .019) * k, c + A([-.04, -.24, .04]) * k, c + A([.04, -.07, .14]) * k, .007, lap, .5, bone='head')
    pts = [[0, 1.42, -.17], [0, 1.18, -.21], [0, .92, -.235], [0, .66, -.25]]; F.part(lambda P: ribbon(P, [*pts, [0, .42, -.26]], .15, .013) + .008 * np.sin(P[:, 0] * 75) * 0 + (.012 * np.cos(P[:, 0] * 60) - .006) * .5, [-.22, .38, -.33], [.22, 1.46, -.12], .0145, [.07, .08, .3], .1, bone=tailpath(F, 'chest', pts), paint=lambda V, N, C: pick(np.maximum(.48 - V[:, 1], np.abs(V[:, 0]) - .125), gold, C)); return F
CAST = dict(zein=zein, shams=shams, gabal=gabal, shabah=shabah, hares=hares)
def run(id): return CAST[id]().save()
if __name__ == '__main__':
    ids = sys.argv[1:] or list(CAST); os.makedirs(OUT, exist_ok=True); p = f'{OUT}/fighters.json'; old = json.load(open(p)) if os.path.exists(p) else {'bones': BONES, 'cast': {}}
    with Pool(4) as pool:
        for r in pool.imap_unordered(run, ids): old['cast'][r['id']] = r
    json.dump(old, open(p, 'w'))
