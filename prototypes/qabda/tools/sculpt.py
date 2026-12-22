#!/usr/bin/env python3
"""Sculpts the fighters from signed-distance shapes and writes assets/<id>.bin + assets/fighters.json.
No downloaded or generated models: every shape below is written by hand.   python3 tools/sculpt.py [id ...]
Space: metres, Y up, the fighter looks at +Z, his LEFT is +X. Bind pose = arms 40 degrees down."""
import sys, json, os, math, types, gzip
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
SKIN, CLOTH, LEATHER, METAL, HAIR, EYE, GLOW = range(7)  # what a part is made of; the shader draws pores, weave, grain, scratches, strands
DETAIL = float(os.environ.get('DETAIL', 1.25))  # bigger = fewer triangles
def mesh(f, lo, hi, h):
    h *= DETAIL; lo, hi = A(lo, float), A(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    B = 4; nb = -(-n // B); bc = np.stack(np.meshgrid(*[lo[i] + (np.arange(nb[i]) * B + 1.5) * h for i in range(3)], indexing='ij'), -1).reshape(-1, 3); dc = f(bc).reshape(nb)  # coarse first, fine only near the skin
    up = lambda q: np.repeat(np.repeat(np.repeat(q, B, 0), B, 1), B, 2)[:n[0], :n[1], :n[2]]; v = up(dc).copy(); near = up(np.abs(dc) < 7 * h); ii = np.argwhere(near); Pn = lo + ii * h
    v[tuple(ii.T)] = np.concatenate([f(c) for c in np.array_split(Pn, max(1, len(Pn) // 100000))]); s = v < 0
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

# ---------------------------------------------------------------- a body from proportions: bones, then muscle by muscle
class Body:
    def __init__(s, sh=.2, hip=.1, arm=1., leg=1., mus=1., waist=.118, belly=0., chest=1., headk=1.05, fem=0., bulk=1., cut=1.):
        s.__dict__.update({k: v for k, v in locals().items() if k != 's'}); J = s.J = {}
        J['hips'] = [0, .95, 0]; J['spine'] = [0, 1.07, 0]; J['chest'] = [0, 1.22, 0]; J['neck'] = [0, 1.475, -.012]; J['head'] = [0, 1.555, .0]
        ca, sa = math.cos(math.radians(42)), math.sin(math.radians(42)); u, f = .285 * arm, .265 * arm
        for S, x in (('L', 1), ('R', -1)):
            a = [sh * x, 1.415, -.008]; e = [a[0] + ca * u * x, a[1] - sa * u, a[2] - .008]; w = [e[0] + ca * f * x, e[1] - sa * f, e[2] + .02]; J['arm' + S], J['fore' + S], J['hand' + S] = a, e, w
            J['leg' + S] = [hip * x, .915, 0]; J['shin' + S] = [(hip + .025) * x, .5, .012]; J['foot' + S] = [(hip + .04) * x, .085, -.012]
        s.hc = A(J['head']) + [0, .105 * headk, .012]; s.make()
    def make(s):  # (bone, shape, blend size, fine detail?)
        J, m, b, c = s.J, s.mus, s.bulk, s.chest; L = s.prims = []; ad = lambda bone, fn, k=.045, det=0: L.append((bone, fn, k, det)); w = s.waist; fe = s.fem; X = (('L', 1), ('R', -1))
        ad('hips', lambda P: el(P, [0, .945, -.004], [(.128 + s.hip * .28 + .012 * fe) * b, .1, .106 * b])); ad('spine', lambda P: el(P, [0, 1.08, .0], [w * b, .14, w * .8 * b]), .07); ad('chest', lambda P: el(P, [0, 1.29, -.008], [.146 * c * (1 - .06 * fe), .175, .104 * c]), .07)
        if s.belly: ad('spine', lambda P: el(P, [0, 1.06, .055], [w * 1.18 * b, .15, .1 + s.belly * .09]), .06)
        for S, x in X:
            ad('chest', lambda P, x=x: el(P, [.108 * x * c, 1.265, -.035], [.062 * m, .15, .066], rot(0, 0, -10 * x)), .035)  # lats
            ad('chest', lambda P, x=x: el(P, [.066 * x * c, 1.375, -.082 * c], [.058 * m, .07, .03 * m], rot(0, 0, 14 * x)), .03)  # shoulder blades
            ad('chest', lambda P, x=x: rc(P, [.026 * x, 1.515, -.03], A(J['arm' + S]) + [-.035 * x, .03, -.012], .034 * m, .04 * m), .04)  # traps
            if fe: ad('chest', lambda P, x=x: el(P, [.056 * x, 1.325, .068], [.058, .058, .054]), .028)
            else: ad('chest', lambda P, x=x: el(P, [.074 * x * c, 1.36, .064 * c], [.086 * c, .06 + .004 * m, .042 + .016 * m], rot(0, 16 * x, -10 * x)), .014); ad('chest', lambda P, x=x: rc(P, [.1 * x * c, 1.385, .06 * c], A(J['arm' + S]) + [.02 * x, -.02, .03], .036 * m, .028 * m), .03)
            ad('chest', lambda P, x=x: rc(P, [.014 * x, 1.452, .05 * c], [(s.sh - .05) * x, 1.472, .012], .0095, .011), .02, 1)  # collar bone
            ad('hips', lambda P, x=x: el(P, [.064 * x * b, .912, -.06], [.08 * b, .09, .072 * b]), .03); ad('hips', lambda P, x=x: rc(P, [(w * .92 + .004) * x * b, 1.02, .03], [.05 * x, .9, .1 * b], .022, .012), .03, 1)
        front = lambda x, y: s.hit([x, y, 0], [0, 0, 1])
        if not s.belly and s.cut:
            for y, r in ((.995, .026), (1.052, .0265), (1.112, .026), (1.168, .024)):
                for S, x in X: z = front(.03 * x, y); ad('spine', lambda P, x=x, y=y, z=z, r=r: el(P, [.0315 * x, y, z - .009], [.029, r, .0135 + .003 * s.cut]), .008, 1)
        if s.cut:
            for i in range(3):
                for S, x in X: o = A([.0, 1.255 - i * .042, .035 - i * .006]); d = A([x, 0, .62]); d = d / np.linalg.norm(d); t = s.hit(o, d); ad('chest', lambda P, o=o, d=d, t=t: rc(P, o + d * (t - .008) + [0, .016, -.018], o + d * (t - .008) + [0, -.012, .014], .0125, .0085), .014, 1)  # serratus
            for S, x in X: o = A([0, 1.08, .02]); d = A([x, 0, .45]); d = d / np.linalg.norm(d); t = s.hit(o, d); ad('spine', lambda P, o=o, d=d, t=t, x=x: rc(P, o + d * (t - .02) + [.004 * x, .07, -.01], o + d * (t - .02) + [0, -.075, .01], .024, .027), .03, 1)  # obliques
        for S, x in X:
            a, e, h, l, k, f = [A(J[n + S]) for n in ('arm', 'fore', 'hand', 'leg', 'shin', 'foot')]; r = b; d = e - a; u = d / np.linalg.norm(d); Z = A([0, 0, 1.]); n = np.cross(Z, u) * x; n = n if n[1] > 0 else -n; g = h - e; q = k - l; z = f - k; t = .09 * s.leg * r; gm = m * r; ins = a + d * .5 + n * .012; lm = m * s.leg * r
            C = lambda bone, p0, p1, r0, r1, kk, det=0: ad(bone + S, lambda P: rc(P, p0, p1, r0, r1), kk, det)
            C('arm', a, e, .043 * r, .036 * r, .03); C('arm', a + n * .012 + Z * .024, ins + Z * .008, .04 * gm, .015, .02); C('arm', a + n * .024 + u * .012, ins, .042 * gm, .015, .012); C('arm', a + n * .01 - Z * .026, ins - Z * .008, .038 * gm, .015, .014)
            C('arm', a + d * .42 + Z * .02, a + d * .74 + Z * .021, .034 * gm, .031 * gm, .014); C('arm', a + d * .24 - Z * .022 - n * .006, a + d * .62 - Z * .022, .034 * gm, .031 * gm, .016); C('arm', a + d * .42 - Z * .016 + n * .016, a + d * .7 - Z * .018 + n * .012, .024 * gm, .021 * gm, .01, 1); C('arm', e - Z * .012, e - Z * .014, .024 * r, .024 * r, .02)
            C('fore', e, h, .034 * r, .0265 * r, .03); C('fore', e + n * .014 + Z * .012 - d * .08, e + g * .5 + n * .007 + Z * .008, .029 * gm, .021 * gm, .014); C('fore', e - n * .014 + g * .1 + Z * .004, e + g * .56 - n * .007, .03 * gm, .02 * gm, .014); C('fore', e + g * .1 - Z * .014, e + g * .62 - Z * .006, .027 * gm, .018 * gm, .01, 1); C('hand', h, h + g * .2, .0265 * r, .026, .02)
            C('leg', l + [0, -.03, 0], k + [0, .04, -.004], t, .052 * s.leg * r, .045); C('leg', l + q * .16 + [.0, 0, .032], l + q * .74 + [0, 0, .03], .052 * lm, .038 * lm, .025); C('leg', l + q * .22 + [.036 * x, 0, .006], l + q * .78 + [.026 * x, 0, .016], .05 * lm, .03 * lm, .018); C('leg', l + q * .62 + [-.026 * x, 0, .018], l + q * .85 + [-.022 * x, 0, .02], .03 * lm, .026 * lm, .014); C('leg', l + q * .22 + [0, 0, -.036], l + q * .78 + [0, 0, -.026], .05 * lm, .034 * lm, .025)
            C('shin', k, f, .046 * s.leg * r, .032 * r, .045); C('shin', k + z * .12 + [.016 * x, 0, -.03], k + z * .42 + [.012 * x, 0, -.026], .036 * lm, .022 * lm, .016); C('shin', k + z * .12 + [-.018 * x, 0, -.028], k + z * .46 + [-.012 * x, 0, -.024], .036 * lm, .022 * lm, .012); C('shin', k + [0, .012, .024], k + [0, -.03, .022], .029 * r, .024 * r, .02); C('foot', f, f + [0, -.03, .02], .035, .034, .03)
            ad('neck', lambda P, x=x: rc(P, [.052 * x * s.headk, 1.575, -.02], [.012 * x, 1.462, .044 * c], .0145 * (1 - .2 * fe), .0095), .014, 1)
        n, h = A(J['neck']), A(J['head']); ad('neck', lambda P: rc(P, n + [0, -.04, -.01], h + [0, .02, -.004], .056 * (.8 + .2 * m) * (1 - .16 * fe), .051 * (.85 + .15 * m) * (1 - .14 * fe)), .035)
    def hit(s, o, d):  # how far from o along d the skin is
        t = np.linspace(0, .35, 700); v = s.sdf(A(o, float) + t[:, None] * A(d, float)); return float(t[np.argmax(v > 0)])
    def sdf(s, P, skip=(), only=None, smooth=False):
        o = None
        for b, f, k, det in s.prims:
            if b in skip or (only and b not in only) or (smooth and det): continue
            d = f(P); o = d if o is None else smin(o, d, k)
        return o
    def abs_(s, P, d):  # the line down the middle, front and back
        d = smax(d, -rc(P, [0, 1.0, .135 * s.bulk], [0, 1.42, .125 * s.chest], .012, .012), .02) if not s.belly else smax(d, -rc(P, [0, 1.27, .15 * s.chest], [0, 1.42, .125 * s.chest], .012, .01), .02); return smax(d, -rc(P, [0, 1.0, -.118 * s.bulk], [0, 1.42, -.118 * s.chest], .013, .012), .03)
    def weights(s, P, extra=None):
        D = np.full((len(P), len(BONES)), 9., np.float32)
        for b, f, _, _ in s.prims: i = BI[b]; D[:, i] = np.minimum(D[:, i], f(P))
        D[:, BI['head']] = np.minimum(D[:, BI['head']], el(P, s.hc, [.09 * s.headk, .125 * s.headk, .1 * s.headk])); return soft(D)
def soft(D, tau=.017):
    w = np.exp(-(D - D.min(1, keepdims=True)) / tau); o = np.argsort(-w, 1)[:, :4]; W = np.take_along_axis(w, o, 1); W[W < .02] = 0; return o, W / W.sum(1, keepdims=True)

# ---------------------------------------------------------------- parts
class Fighter:
    def __init__(s, id, body, scale): s.id, s.b, s.scale, s.parts, s.tail = id, body, scale, [], None
    def part(s, f, lo, hi, h, col, gloss=.1, emis=0., bone=None, hide=None, paint=None, cav=1., cls=CLOTH, mask=None, face=None):
        f = types.FunctionType(f.__code__, f.__globals__, None, f.__defaults__, tuple(types.CellType(c.cell_contents) for c in f.__closure__ or ()))  # freeze loop variables: the shape is asked again later for shading
        V, T, N = mesh(f, lo, hi, h)
        if hide is not None: gone = hide(V) < -.008; T = T[~gone[T].all(1)]
        use = np.unique(T); m = -np.ones(len(V), int); m[use] = np.arange(len(use)); V, N, T = V[use], N[use], m[T]
        C = np.tile(A(col, float), (len(V), 1)); lap = lambda r: np.mean([f(V + r * d) for d in np.concatenate([np.eye(3), -np.eye(3)])], 0) / r; c = np.clip(lap(max(h * 1.3, .012)) * 2.2, -1, 1) * cav
        C = C * (1 + np.where(c < 0, c * .75, c * .22))[:, None]  # painted creases and worn edges
        if paint: C = paint(V, N, C)
        C2, D2 = C, np.full(len(V), -1.)
        if mask: D2, c2 = mask[0](V, N), mask[1]; C2 = np.tile(A(c2, float), (len(V), 1)) * (1 + np.where(c < 0, c * .75, c * .22))[:, None]
        X = np.c_[np.full(len(V), cls / 255. * 20), np.clip(D2 / .06 + .5, 0, 1), C2, face(V) if face else np.zeros(len(V))]
        if bone is None: I, W = s.b.weights(V)
        elif callable(bone): I, W = bone(V)
        else: I = np.zeros((len(V), 4), int); I[:, 0] = BI[bone]; W = np.zeros((len(V), 4)); W[:, 0] = 1
        s.parts.append((V, N, C, np.c_[np.tile([gloss, emis], (len(V), 1)), X], I, W, T, f))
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
        B8 = lambda q: np.round(np.clip(q, 0, 1) * 255).astype('u1').tobytes(); P16 = np.round(V * 12000).astype('<i2')
        blob = b''.join([P16.tobytes(), np.pad(np.round(N * 127), ((0, 0), (0, 1))).astype('i1').tobytes(), B8(np.c_[C, ao]), B8(M[:, :4]), B8(M[:, 4:8]), I.astype('u1').tobytes(), q.astype('u1').tobytes()])
        blob += b'\0' * (-len(blob) % 4) + T.astype('<u4' if n >= 65536 else '<u2').tobytes(); blob = gzip.compress(blob, 9, mtime=0); open(f'{OUT}/{s.id}.bin', 'wb').write(blob); assert np.abs(V).max() < 2.7
        J = dict(s.b.J); t = s.tail or ('chest', [[0, 1.3, -.1], [0, 1.2, -.12], [0, 1.1, -.12], [0, 1., -.12]])
        for i, p in enumerate(t[1]): J[f't{i + 1}'] = list(map(float, p))
        print(s.id, n, 'verts', len(T), 'tris', len(blob) // 1024, 'KB', flush=True); return dict(id=s.id, n=n, t=len(T), scale=s.scale, joints=[[round(float(c), 4) for c in J[b]] for b in BONES], tailParent=t[0], eye=[round(float(v), 5) for v in (*(s.b.hc + A(EYE_AT) * s.b.headk), EYE_R * s.b.headk)], hc=[round(float(v), 5) for v in s.b.hc], hk=s.b.headk)

# ---------------------------------------------------------------- shared pieces
EYE_AT, EYE_R = [.0335, .0005, .0690], .0190
JAWF = lambda F: (lambda V: (lambda q: np.where(q[:, 2] > -.03, (1 + 99 * np.clip((-.0585 - .012 * np.clip((np.abs(q[:, 0]) - .024) / .03, 0, 1) - q[:, 1]) / (.003 + .05 * np.clip((np.abs(q[:, 0]) - .02) / .04, 0, 1)), 0, 1) * np.clip((q[:, 2] + .02) / .04, 0, 1) * np.clip((q[:, 1] + .17) / .03, 0, 1)), 0) / 255)((V - F.b.hc) / F.b.headk))
def head(F, skin, brow, iris, *, jaw=1., nose=1., fem=0., lift=0., lip=None, ears=True, hood=None, stubble=0., gloss=.3, liner=0., smile=1., wide=1.):
    """A warm, clean, heroic face: big calm eyes with the lid resting on the iris, soft cheeks, small nose, the corners of the mouth turned up."""
    k, c = F.b.headk, F.b.hc; L = lambda P: (P - c) / k; lip = lip or [skin[0] * .86, skin[1] * .66, skin[2] * .64]; m = 1 - fem; E = A(EYE_AT); my = lambda x: -.0585 + smile * 9.5 * np.minimum(np.abs(x), .027) ** 2  # the mouth line
    def f(P):
        q = L(P); d = U([el(q, [0, .034, -.014], [.079, .087, .096]), el(q, [0, .042, .028], [.063, .052, .056]), el(q, [0, -.026, .029], [.0585 * jaw * wide, .059, .0575])], .045)
        for x in (1, -1): d = smin(d, rc(q, [.050 * x * jaw, -.05, -.004], [.0165 * x * jaw, -.086, .056], .0175, .0165), .04); d = smin(d, el(q, [.041 * x, -.027, .054], [.026, .021, .024]), .03)
        d = smin(d, el(q, [0, -.0885, .0635], [.017 * jaw + .003 * m, .0135, .0145]), .024)
        for x in (1, -1): d = smax(d, -el(q, [.0345 * x, .001, .1], [.0245, .0155, .0215], rot(0, 20 * x, 0)), .012); d = smin(d, rc(q, [.014 * x, .0265, .083], [.049 * x, .029, .066], .0065 + .002 * m, .006), .018)
        d = smin(d, rc(q, [0, .012, .083], [0, -.026, .0985 + .003 * nose], .0056 * nose ** .5, .0076 * nose ** .5), .014); d = smin(d, el(q, [0, -.0295, .1005 + .0025 * nose], [.0098 * nose, .0084, .0092]), .009)
        for x in (1, -1): d = smin(d, el(q, [.0098 * x * nose, -.0325, .0945], [.0058 * nose, .0055, .0075]), .006)
        d = smin(d, el(q, [0, -.058, .0715], [.032, .021, .021]), .018)
        for x in (1, -1): d = smin(d, rc(q, [.022 * x, my(.022) + .001, .083], [.0035 * x, -.0538, .0925], .0030 + .0008 * fem, .0038 + .0014 * fem), .005); d = smin(d, rc(q, [.0165 * x, my(.0165) - .0050, .0848], [0, -.0650, .0905], .0036 + .001 * fem, .0046 + .0014 * fem), .005)
        yy = q.copy(); yy[:, 1] = yy[:, 1] - my(q[:, 0]); d = smax(d, -el(yy, [0, 0, .0965], [.0235, .0017, .02]), .002)
        if ears:
            for x in (1, -1): R = rot(0, 28 * x, 0); d = smin(d, smax(el(q, [.081 * x, -.006, -.01], [.008, .0265, .017], R), -el(q, [.0885 * x, -.003, -.004], [.008, .0155, .0095], R), .005), .009)
        for x in (1, -1): r = np.linalg.norm(q - E * [x, 1, 1], axis=1); d = smin(d, smax(r - EYE_R - .0012, q[:, 1] - E[1] + .0098 - 9 * (np.abs(q[:, 0]) - E[0]) ** 2, .0015), .006)  # lower lids, gently curved
        return smin(d * k, rc(P, F.b.J['neck'], F.b.J['head'], .045, .048), .025)
    def paint(V, N, C):
        q = L(V); G = lambda x0, y0, sx, sy, p=1: np.exp(-(((np.abs(q[:, 0]) - x0) / sx) ** 2 + ((q[:, 1] - y0) / sy) ** 2) ** p) * (q[:, 2] > .035); r = .75 * G(.047, -.03, .019, .015) + .4 * G(0, -.03, .012, .01) + .5 * G(.084, 0, .02, .03); C = C * (1 - r[:, None] * A([-.02, .15, .13]))
        C = C * (1 - (.05 + .05 * fem) * G(.034, .012, .022, .01, 2))[:, None]; b = stubble * (G(0, -.086, .05, .024, 2) + .8 * G(.045, -.068, .03, .032, 2)).clip(0, 1); C = C * (1 - .3 * b[:, None] * A([1., .85, .7])); inn = (np.abs(q[:, 0]) < .0225) & (np.abs(q[:, 1] - my(q[:, 0])) < .0024) & (q[:, 2] > .07) & (q[:, 2] < .0885 - 16 * q[:, 0] ** 2); return np.where(inn[:, None], A([.24, .06, .06]), C)
    lipd = lambda V, N: (lambda q: np.where(q[:, 2] > .07, .0050 + .0012 * fem - np.sqrt((q[:, 0] / 4.5) ** 2 + ((q[:, 1] - my(q[:, 0])) * .8) ** 2), -.03) * 4)(L(V))
    lo, hi = c - A([.115, .19, .125]) * k, c + A([.115, .135, .135]) * k; F.part(f, lo, hi, .0031, skin, gloss, bone=None, hide=hood, paint=paint, cls=SKIN, mask=(lipd, lip), face=JAWF(F), cav=.55)
    for x in (1, -1):
        e = E * [x, 1, 1]; F.part(lambda P: (np.linalg.norm(L(P) - e, axis=1) - EYE_R) * k, c + (e - .022) * k, c + (e + .022) * k, .0046, [.96, .95, .93], .9, bone='head', cav=0, cls=EYE, mask=(lambda V, N: np.full(len(V), -.03), iris))
        ax = lambda q: np.abs(q[:, 0] + e[0]) - E[0]; edge = lambda q: .0082 + lift - 11 * ax(q) ** 2 + .05 * ax(q)
        F.part(lambda P: (lambda q: smax(np.linalg.norm(q, axis=1) - EYE_R - .0016, edge(q) - q[:, 1], .001))(L(P) - e) * k, c + (e - .023) * k, c + (e + .023) * k, .0031, skin, gloss, bone='head', cls=SKIN, cav=.2, face=lambda V: np.full(len(V), 120 / 255), mask=(lambda V, N: (lambda q: (edge(q) + .0015 + .0011 * fem + .0006 * liner + .045 * np.maximum(ax(q), 0) - q[:, 1]) * 3)(L(V) - e), [.05, .03, .03]))
        if fem or liner: F.part(lambda P: rc(L(P), e + A([.013 * x, .0078, .0135]), e + A([.0225 * x, .0125, .004]), .0014, .0005) * k, c + (e + A([-.03, .002, -.004])) * k, c + (e + A([.03, .018, .02])) * k, .002, [.05, .03, .03], .1, bone='head', cls=HAIR, face=lambda V: np.full(len(V), 120 / 255))
        on = lambda px, py: A([px * x, py, (lambda z: z[np.argmax(f(c + k * np.c_[np.full(len(z), px * x), np.full(len(z), py), z]) < 0)])(np.linspace(.13, .02, 400)) + .0006]); bw = .0050 * (1 - .4 * fem); B = [on(.0135, .0362), on(.0235, .0398), on(.036, .0415), on(.0475, .0385), on(.0565, .0325)]; rr_ = [bw * .85, bw, bw * .92, bw * .66, .0012]
        F.part(lambda P: U([rc(L(P), B[i], B[i + 1], rr_[i], rr_[i + 1]) for i in range(4)], .003) * k, c + (np.min(B, 0) - .01) * k, c + (np.max(B, 0) + .01) * k, .0028, brow, .1, bone='head', cls=HAIR, face=lambda V: np.full(len(V), 160 / 255))
    F.part(lambda P: (lambda q: smax(np.abs(np.sqrt((q[:, 0] / 1.05) ** 2 + (q[:, 2] - .053) ** 2) - .0285) - .002, np.abs(q[:, 1] + .0565) - .0052, .001))(L(P)) * k, c + A([-.02, -.072, .066]) * k, c + A([.02, -.052, .086]) * k, .003, [.95, .93, .88], .6, bone='head', cls=EYE, cav=0, mask=(lambda V, N: np.full(len(V), .03), [.95, .93, .88]))
def fists(F, col, gloss=.35, wrap=None, size=1., cls=SKIN):
    J = F.b.J
    for S, x in (('L', 1), ('R', -1)):
        h, e = A(J['hand' + S]), A(J['fore' + S]); u = (h - e) / np.linalg.norm(h - e); side = A([0, 0, 1.]); up = np.cross(side, u) * x; up = up if up[1] > 0 else -up; M = np.stack([u, up, side], 1); o = h + u * .055 * size  # local: x along the arm, y back of the hand, z to the thumb
        def f(P, M=M, o=o):
            q = (P - o) @ M / size; d = box(q, [-.004, .006, 0], [.034, .026, .042], .018)
            for i in range(4): z = -.031 + i * .0205; d = U([d, rc(q, [.03, .02, z], [.046, .002, z], .0125, .0125)], .006); d = smin(d, rc(q, [.046, .002, z], [.024, -.024, z], .0122, .011), .005)
            d = smin(d, rc(q, [-.012, -.004, .04], [.022, -.022, .042], .0135, .012), .01); d = smin(d, rc(q, [.022, -.022, .042], [.036, -.027, .012], .012, .0105), .007); return smin(d, rc(q, [-.075, 0, 0], [-.02, 0, 0], .027, .026), .02) * size
        F.part(f, o - .1 * size, o + .1 * size, .0054 * size, col, gloss, bone='hand' + S, cls=cls)
def shoes(F, col, sole, size=1., boot=0., gloss=.25, lace=None, cls=LEATHER):
    for S, x in (('L', 1), ('R', -1)):
        f = A(F.b.J['foot' + S]); y = lambda P: P * 1.
        def up(P, f=f):
            q = (P - A([f[0], 0, f[2]])) / size; d = U([rc(q, [0, .052, -.028], [.004 * x, .042, .125], .043, .036), rc(q, [0, .08, -.01], [0, .1 + boot, -.004], .044, .046 + boot * .06), rc(q, [0, .07, .05], [0, .05, .11], .036, .034)], .03); return smax(d, -(q[:, 1] - .024), .008) * size
        def so(P, f=f):
            q = (P - A([f[0], 0, f[2]])) / size; d = rc(q * [1, .0, 1], [0, 0, -.032], [.004 * x, 0, .132], .05, .045); return smax(d, np.abs(q[:, 1] - .015) - .0155, .012) * size
        F.part(up, A([f[0] - .08 * size, -.01, f[2] - .1 * size]), A([f[0] + .08 * size, (.17 + boot) * size, f[2] + .19 * size]), .0085, col, gloss, cls=cls, bone=(lambda V, S=S: soft(np.stack([np.where(i == BI['foot' + S], np.maximum(V[:, 1] - .1, 0) * 1.2, np.where(i == BI['shin' + S], np.maximum(.17 - V[:, 1], 0) * 1.2, 9.)) for i in range(len(BONES))], 1))))
        F.part(so, A([f[0] - .08 * size, -.01, f[2] - .1 * size]), A([f[0] + .08 * size, .05, f[2] + .2 * size]), .0085, sole, .15, bone='foot' + S, cls=LEATHER)
        if lace: F.part(lambda P, f=f: U([rc((P - A([f[0], 0, f[2]])) / size, [-.026, .1 - i * .012, .044 + i * .02], [.026, .1 - i * .012, .044 + i * .02], .005, .005) for i in range(4)], .001) * size, A([f[0] - .05, .04, f[2] + .02]), A([f[0] + .05, .13, f[2] + .13]) + (size - 1) * .1, .005, lace, .1, bone='foot' + S)
def fold(P, a=.004, f=60, tilt=.5): return a * np.sin(P[:, 1] * f + np.sin(P[:, 0] * 23 + P[:, 2] * 17) * 1.3 + P[:, 0] * f * tilt)
def drape(P, b):  # cloth gathers: rings that pile up at the ankle and behind the knee, pulls that fan out of the crotch
    y, x = P[:, 1], np.abs(P[:, 0]); az = np.arctan2(P[:, 2], x - b.hip - .03); wob = np.sin(az * 2 + y * 9) * .5 + np.sin(az * 3 - y * 5 + 1.7) * .35
    ank = np.exp(-((y - .19) / .075) ** 2) * np.sin(y * 135 + wob * 2.2) * .0052; kn = np.exp(-((y - .5) / .075) ** 2) * np.sin(y * 95 + wob * 2.6) * .0036 * (1.2 - np.sin(az)) * .7; cr = np.exp(-((y - .8) / .11) ** 2) * np.sin((y * .8 + x * 1.1) * 85 + wob * 1.4) * .0034; return ank + kn + cr
LEGS = ('hips', 'legL', 'legR', 'shinL', 'shinR')
def pants(F, col, loose=.016, bottom=.13, top=1.01, cuff=.0, paint=None, flare=0., gloss=.06, h=.0112, mask=None):
    b = F.b
    def f(P):
        d = b.sdf(P, only=LEGS, smooth=True) - loose - drape(P, b) * np.clip((.97 - P[:, 1]) * 5, 0, 1)
        for S in 'LR':
            k, ft = A(b.J['shin' + S]), A(b.J['foot' + S]); d = smin(d, rc(P, k + [0, .02, 0], A([ft[0], bottom + .02, ft[2]]), .066 * b.leg * b.bulk + loose * .4, .05 + loose * .5 + flare), .04)
        return smax(smax(d, P[:, 1] - top, .01), bottom - P[:, 1], .012)
    w = .3 * b.bulk + b.hip * .4 + flare; F.part(f, [-w, bottom - .03, -.24 - flare], [w, top + .03, .24 + flare], h, col, gloss, paint=paint, mask=mask); return f
def tailpath(F, parent, pts): F.tail = (parent, pts); return lambda V: chainw(V, pts, parent)
def chainw(V, pts, parent):
    D = np.full((len(V), len(BONES)), 9.); p = [A(q, float) for q in pts]; p.append(p[-1] * 2 - p[-2])
    for i in range(4): D[:, BI[f't{i + 1}']] = rc(V, p[i], p[i + 1], .01, .01)
    return soft(D, .02)
def ribbon(P, pts, w, t, R=None):
    ds = []; p = [A(q, float) for q in pts]
    for a, b in zip(p, p[1:]): d = b - a; tt = np.clip(((P - a) @ d) / (d @ d), 0, 1); q = P - a - tt[:, None] * d; z = np.cross(d / np.linalg.norm(d), [1, 0, 0]); ds.append(np.linalg.norm(np.stack([np.maximum(np.abs(q[:, 0]) - w, 0), q @ (z / np.linalg.norm(z)) , (q @ d) / np.linalg.norm(d)], 1), axis=1) - t)
    return U(ds, .01)
def skin(F, col, hide=None, abs_=True, lo=None, hi=None, h=.0092, extra=None):
    b = F.b; f = (lambda P: b.abs_(P, b.sdf(P, skip=()))) if abs_ else (lambda P: b.sdf(P)); r = .78; F.part(f, lo or [-r, .02, -.24], hi or [r, 1.6, .26], h, col, .4, hide=hide, paint=extra, cls=SKIN)
def torso(F, off, y0, y1, arms=0., k=.0, tight=False, fo=1.): # an offset shell of the torso, with sleeves of a given length (0..1 upper, 1..2 fore)
    b = F.b; J = b.J
    def f(P):
        d = b.sdf(P, only=('hips', 'spine', 'chest'), smooth=not tight)
        for S in 'LR':
            a, e, h = A(J['arm' + S]), A(J['fore' + S]), A(J['hand' + S]); x = 1 if S == 'L' else -1
            if arms > 0: u = min(arms, 1); d = smin(d, U([rc(P, a, a + (e - a) * u, .066 * b.mus * b.bulk, .052 * b.mus * b.bulk)] + ([rc(P, e, e + (h - e) * (arms - 1), .05 * b.mus * b.bulk, .043 * b.bulk)] if arms > 1 else []), .03), .04)
            else: d = smax(d, -(rc(P, a + [.035 * x, -.03, 0], a + [.2 * x, .0, 0], .068 * b.mus, .12)), .012)
        y, xx = P[:, 1], P[:, 0]; wob = np.sin(xx * 19 + P[:, 2] * 13) * .9; gather = np.exp(-((y - y0 - .06) / .06) ** 2) * np.sin(y * 120 + wob) * .0038 + np.exp(-((y - 1.33) / .07) ** 2) * np.clip((np.abs(xx) - .08) / .06, 0, 1) * np.sin((y * .75 - np.abs(xx)) * 105 + wob * .7) * .003
        if arms > 0: gather = gather + np.clip((np.abs(xx) - b.sh - .05) / .05, 0, 1) * np.sin((np.abs(xx) * .74 - y * .67) * 110 + np.sin(P[:, 2] * 40) * .8) * .003
        return smax(smax(d - off - gather * fo, y0 - P[:, 1], .01), P[:, 1] - y1, .01)
    return f
def belt(F, y, col, r=.011, h=.026, gloss=.3, grow=.014, cls=LEATHER):
    b = F.b; Q = np.stack([np.r_[np.linspace(0, .4, 400), np.zeros(400)], np.full(800, y), np.r_[np.zeros(400), np.linspace(0, .4, 400)]], 1); d = b.sdf(Q, only=('hips', 'spine', 'legL', 'legR'), smooth=True); rx, rz = np.linspace(0, .4, 400)[np.argmax(d[:400] > 0)] + grow, np.linspace(0, .4, 400)[np.argmax(d[400:] > 0)] + grow
    F.part(lambda P: ring(P, [0, y, 0], rx, rz, r, h), [-rx - .05, y - h - .03, -rz - .05], [rx + .05, y + h + .03, rz + .05], .0085, col, gloss, bone='hips' if y < 1.03 else 'spine', cls=cls); return rx, rz
def bands(F, seg, t0, t1, r, col, n=5, gloss=.05, thick=.006, rough=.35, cls=CLOTH):  # wraps round a limb
    J = F.b.J
    for S in 'LR':
        a, b = A(J[seg[0] + S]), A(J[seg[1] + S]); d = b - a; L = np.linalg.norm(d); u = d / L
        def f(P, a=a, u=u, L=L):
            q = P - a; s = q @ u; rad = np.linalg.norm(q - s[:, None] * u, axis=1); t = s / L; rr = r[0] + (r[1] - r[0]) * (t - t0) / (t1 - t0); return smax(rad - rr - thick * np.abs(np.sin((t - t0) / (t1 - t0) * n * math.pi + q[:, 2] * 22 * rough)), np.abs(t - (t0 + t1) / 2) * L - (t1 - t0) / 2 * L, .006)
        p, q = a + d * t0, a + d * t1; m = max(r) + .03; F.part(f, np.minimum(p, q) - m, np.maximum(p, q) + m, .0068, col, gloss, bone=seg[0] + S, cls=cls)

# ================================================================ the cast
def stripes(v, per, duty=.5): return (duty / 2 - np.abs((v / per) % 1 - .5)) * per
def legstripe(b, half): return lambda V, N: (lambda S: np.where(np.abs(V[:, 0]) > S[0], half - np.abs(V[:, 2] - S[1]), -.03))((np.interp(V[:, 1], [.085, .5, .915], [b.hip + .04, b.hip + .025, b.hip - .01]), np.interp(V[:, 1], [.085, .5, .8, .915], [-.012, .008, .0, .0])))
def sleevestripe(b, half): return lambda V, N: np.where((N[:, 1] > .1) & (np.abs(V[:, 0]) > b.sh - .06), half - np.abs(V[:, 2] + .008), -.03)
def zein():
    F = Fighter('zein', Body(sh=.205, mus=1.08, waist=.128, chest=1.0, headk=1.12, bulk=1.02), 1.0); b = F.b; sk = [.76, .50, .35]; J = b.J
    red, dark, white = [.74, .055, .07], [.095, .10, .15], [.92, .90, .86]
    pf = pants(F, dark, .013, .125, 1.0, mask=(legstripe(b, .0115), white)); tee = torso(F, .0045, .97, 1.44, tight=True, fo=.7)
    base = torso(F, .026, .97, 1.475, .86); jk = lambda P: smax(base(P), -box(P, [0, 1.2, .2], [.062, .4, .2], .02) + np.clip((P[:, 1] - 1.2) * -.12, -.035, .02), .012); F.part(jk, [-.52, .93, -.24], [.52, 1.5, .24], .0088, red, .16, paint=lambda V, N, C: pick(1.0 - V[:, 1], dark, C, .006), mask=(sleevestripe(b, .013), white))
    F.part(tee, [-.27, .94, -.2], [.27, 1.48, .2], .0088, white, .05, hide=jk)
    F.part(lambda P: U([rc(P, [.1 * x, 1.44, .055], [.085 * x, 1.49, -.05], .02, .028) for x in (1, -1)] + [rc(P, [-.085, 1.49, -.05], [.085, 1.49, -.05], .028, .028), el(P, [0, 1.43, -.108], [.1, .08, .045])], .03) + .0025 * np.sin(P[:, 1] * 150 + P[:, 0] * 30), [-.17, 1.32, -.2], [.17, 1.56, .11], .0085, [.55, .04, .06], .1)
    for x in (1, -1): F.part(lambda P: U([rc(P, [.055 * x, 1.44, .098], [.058 * x, 1.36, .125], .0035, .0035), rc(P, [.058 * x, 1.36, .125], [.058 * x, 1.335, .127], .0055, .0055)], .001), [.055 * x - .02, 1.32, .08], [.055 * x + .02, 1.46, .145], .0036, white, .1, bone='chest')
    skin(F, sk, lambda P: np.where((P[:, 1] < 1.1) & (np.abs(P[:, 0]) < .3), -1., np.minimum(np.minimum(pf(P), tee(P)), jk(P))), abs_=False); bands(F, ('fore', 'hand'), .4, 1.02, (.042, .034), white, 7, thick=.0045); fists(F, white, .05, size=1.08, cls=CLOTH); shoes(F, white, [.66, .06, .07], 1.08, .02, lace=red); belt(F, .95, [.07, .07, .09], .008, .018)
    head(F, sk, [.15, .085, .055], [.42, .21, .07], stubble=.35); c, k = b.hc, b.headk; q = lambda P: (P - c) / k
    rs = np.random.RandomState(11); locks = []
    for r, (z, y, n, L) in enumerate([(.076, .082, 6, .050), (.052, .098, 7, .054), (.022, .108, 7, .050), (-.016, .11, 6, .045), (-.052, .098, 6, .04), (-.08, .072, 5, .034)]):
        for i in range(n): t = (i / (n - 1) - .5) * 2 + rs.randn() * .06; o = A([.063 * t, y - .03 * t * t, z]); d = A([.5 * t + .16 * rs.randn(), .95 - .1 * r, .52 - .27 * r + .1 * rs.randn()]); d = d / np.linalg.norm(d) * L * (1 + .22 * rs.randn()); m = o + d * .55 + [0, .004, .004]; locks.append((o - d * .25, m, o + d + [0, -.004, -.012]))
    for x0, x1, z, y1 in ((.034, .052, .09, .038), (.012, .03, .099, .034), (-.016, -.034, .098, .04), (-.036, -.056, .09, .046)): locks.append((A([x0, .098, .066]), A([(x0 + x1) / 2, .083, .1]), A([x1, y1, .1075])))
    F.part(lambda P: U([smax(smax(el(q(P), [0, .036, -.017], [.0835, .0935, .1015]), -q(P)[:, 1] - .020 - np.clip(q(P)[:, 2] * -1.0, -.02, .05) + np.clip(q(P)[:, 2] - .028, 0, 1) * 1.5, .008), -el(q(P), [0, .0, .13], [.066, .07, .06]), .01)] + [U([rc(q(P), a, m, .0165, .0155), rc(q(P), m, e, .0155, .003)], .008) for a, m, e in locks], .0045) * k, c - A([.12, .13, .14]) * k, c + A([.12, .2, .15]) * k, .0044, [.21, .12, .075], .4, bone='head', cls=HAIR)
    F.part(lambda P: (ring(q(P), [0, .053, -.0135], .0855, .1015, .003, .0118, rot(-10)) + .0006 * np.sin(q(P)[:, 1] * 700)) * k, c + A([-.11, .01, -.135]) * k, c + A([.11, .095, .12]) * k, .0046, red, .1, bone='head')
    pts = [c + A(v) * k for v in ([0, .035, -.112], [0, .015, -.18], [0, -.02, -.24], [0, -.06, -.3])]; end = [*pts, c + A([0, -.1, -.36]) * k]; F.part(lambda P: U([ribbon(P - [.018, 0, 0], end, .013, .0085), ribbon(P - [-.02, .01, 0], end[:-1], .013, .0085), el(P, pts[0], [.02, .017, .013])], .004), c + A([-.06, -.13, -.4]) * k, c + A([.06, .07, -.09]) * k, .006, red, .1, bone=tailpath(F, 'head', pts)); return F
def shams():
    F = Fighter('shams', Body(sh=.168, hip=.108, mus=.86, waist=.1, chest=.87, leg=1.0, fem=1., headk=1.13, cut=.5), .97); b = F.b; sk = [.60, .37, .25]; teal, yel, blk = [.0, .33, .37], [.95, .56, .05], [.075, .065, .095]
    pf = pants(F, blk, .018, .3, 1.0, flare=.024, mask=(lambda V, N: .335 - V[:, 1], yel)); base = torso(F, .006, .98, 1.47, tight=True, fo=.8); top = lambda P: smax(base(P), -rc(P, [0, 1.5, .1], [0, 1.44, .12], .06, .045), .01)
    F.part(top, [-.25, .95, -.18], [.25, 1.5, .2], .0088, teal, .3, mask=(lambda V, N: np.maximum(.017 - np.abs(V[:, 0] * .72 + (V[:, 1] - 1.215) * .69), .006 - np.abs(V[:, 0] * .72 + (V[:, 1] - 1.168) * .69)), yel)); skin(F, sk, lambda P: np.minimum(pf(P), top(P)), abs_=False)
    rx, rz = belt(F, 1.0, yel, .012, .036, .08, .016, cls=CLOTH); F.part(lambda P: U([el(P, [.085, .99, rz - .002], [.032, .028, .02]), ribbon(P, [[.085, .98, rz], [.1, .86, rz + .028], [.105, .72, rz + .035]], .023, .0085), ribbon(P, [[.08, .98, rz - .004], [.06, .88, rz + .022], [.055, .79, rz + .03]], .02, .0085)], .01), [.01, .68, .02], [.17, 1.05, rz + .08], .0075, yel, .08, bone='hips')
    bands(F, ('fore', 'hand'), .2, 1.02, (.037, .029), yel, 9, thick=.0045); fists(F, sk, size=.96); bands(F, ('shin', 'foot'), .5, 1.04, (.043, .04), yel, 7, thick=.0045); shoes(F, blk, yel, .96, 0.)
    head(F, sk, [.17, .08, .05], [.06, .46, .36], jaw=.84, nose=.8, fem=1., lift=.0006, lip=[.62, .17, .17]); c, k = b.hc, b.headk; q = lambda P: (P - c) / k; rs = np.random.RandomState(5)
    front = [((.012 + .012 * i, .118 - .004 * i, .045), (.05 + .006 * i, .085 - .012 * i, .088 - .012 * i), (.077 + .004 * i, -.01 - .03 * (i % 2), .068 - .014 * i)) for i in range(3)] + [((.004 - .014 * i, .12 - .005 * i, .045), (-.045 - .011 * i, .086 - .013 * i, .09 - .013 * i), (-.076 - .004 * i, .012 - .036 * (i % 2), .07 - .014 * i)) for i in range(3)] + [((.008, .117, .05), (.012, .098, .099), (.034, .035, .103)), ((.078, .03, .02), (.085, -.02, .035), (.075, -.085, .045)), ((-.078, .03, .02), (-.085, -.02, .035), (-.075, -.075, .045))]
    back = [((.07 * math.sin(t), .075, -.05 * math.cos(t) - .02), (.05 * math.sin(t), .11, -.09), (.012 * math.sin(t), .112, -.118)) for t in np.linspace(-1.5, 1.5, 9)]
    F.part(lambda P: U([smax(el(q(P), [0, .036, -.018], [.0845, .0935, .101]), -q(P)[:, 1] - .012 - np.clip(q(P)[:, 2] * -1.2, -.035, .075) + np.clip(q(P)[:, 2] - .03, 0, 1) * 1.05, .01), el(q(P), [0, .11, -.1], [.028, .028, .028])] + [U([rc(q(P), a, m, .0145, .0145), rc(q(P), m, e, .0145, .0026)], .008) for a, m, e in front + back], .005) * k, c - A([.12, .12, .16]) * k, c + A([.12, .17, .14]) * k, .0046, [.27, .12, .06], .5, bone='head', cls=HAIR); F.part(lambda P: el(q(P), [0, .112, -.122], [.021, .021, .012], rot(30)) * k, c + A([-.04, .07, -.15]) * k, c + A([.04, .15, -.08]) * k, .005, yel, .2, bone='head')
    pts = [c + A(v) * k for v in ([0, .115, -.125], [0, .09, -.22], [0, .0, -.275], [0, -.1, -.285])]; e = c + A([0, -.24, -.27]) * k; st = [A([.022 * math.sin(t) * w, .022 * math.cos(t) * w, 0]) for w in (.45, 1.15) for t in np.arange(6) * math.pi / 3 + w]
    F.part(lambda P: U([U([rc(P, pts[0] + o * .4, pts[1] + o, .012, .0165), rc(P, pts[1] + o, pts[2] + o * [1, 0, 1] + [0, 0, o[1] * .9], .0165, .0165), rc(P, pts[2] + o * [1, 0, 1] + [0, 0, o[1] * .9], pts[3] + o * .9 + [0, 0, o[1] * .6], .0165, .013), rc(P, pts[3] + o * .9 + [0, 0, o[1] * .6], e + o * [1.2, 1.8, 0], .013, .002)], .02) for o in st], .004), c + A([-.08, -.3, -.36]) * k, c + A([.08, .18, -.08]) * k, .0068, [.27, .12, .06], .5, bone=tailpath(F, 'head', pts), cls=HAIR); return F
def gabal():
    F = Fighter('gabal', Body(sh=.268, hip=.125, arm=1.1, leg=1.18, mus=1.36, waist=.16, belly=.42, chest=1.36, headk=1.08, bulk=1.18), 1.12); b = F.b; sk = [.56, .34, .225]; grn, lea, gold = [.10, .22, .12], [.17, .075, .04], [.92, .62, .22]
    pf = pants(F, grn, .02, .2, .99, mask=(lambda V, N: stripes(np.arctan2(V[:, 2], np.abs(V[:, 0]) - .15) * .115, .052, .34), [.72, .62, .40])); skin(F, sk, pf, abs_=True, lo=[-.92, .02, -.32], hi=[.92, 1.62, .36], h=.0108, extra=lambda V, N, C: C * (1 - .28 * (np.exp(-(V[:, 0] / .07) ** 2 - ((V[:, 1] - 1.34) / .09) ** 2) * (N[:, 2] > .3)))[:, None])
    rx, rz = belt(F, .985, lea, .016, .056, .35, .02); F.part(lambda P: smax(el(P, [0, .985, rz + .018], [.072, .062, .022]), -(np.abs(np.linalg.norm((P - A([0, .985, 0]))[:, :2], axis=1) - .038) - .005) , .003), [-.1, .9, rz - .03], [.1, 1.07, rz + .06], .006, gold, .9, bone='hips', cls=METAL)
    for t in (-1.3, -1.0, -.7, .7, 1.0, 1.3): o = [math.sin(t) * (rx + .016), .985, math.cos(t) * (rz + .016)]; F.part(lambda P: el(P, o, [.0125, .0125, .0125]), A(o) - .018, A(o) + .018, .005, gold, .9, bone='hips', cls=METAL)
    bd = lambda P: P[:, 0] * .72 + (P[:, 1] - 1.27) * .69; tz = lambda P: b.sdf(P, only=('chest', 'spine', 'hips'), smooth=True)
    F.part(lambda P: smax(np.abs(tz(P) - .013) - .009, np.abs(bd(P)) - .034, .006), [-.38, .96, -.32], [.38, 1.58, .36], .0085, lea, .35, cls=LEATHER, mask=(lambda V, N: np.abs(bd(V)) - .0275, [.42, .22, .1]))
    bands(F, ('fore', 'hand'), .3, .98, (.066, .05), lea, 3, .35, .005, 0, cls=LEATHER); fists(F, sk, size=1.42); shoes(F, lea, [.07, .04, .035], 1.3, .07)
    head(F, sk, [.12, .07, .045], [.30, .16, .06], jaw=1.12, nose=1.25, wide=1.06, smile=1.4); c, k = b.hc, b.headk; q = lambda P: (P - c) / k; rs = np.random.RandomState(2); bl = []
    for row, (y, z, n, L) in enumerate([(-.062, .0, 17, .09), (-.085, .0, 15, .1), (-.1, -.004, 11, .1)]):
        for a in np.linspace(-1.5, 1.5, n): s_, c_ = math.sin(a), math.cos(a); o = A([(.057 - .006 * row) * s_, y - .012 * c_, .018 + (.062 - .006 * row) * c_]); bl.append((o, o + A([.004 * s_, -L * .5, .012 * c_]), o + A([-.018 * s_ + .003 * rs.randn(), -L * (.75 + .35 * c_) * (1 + .1 * rs.randn()), .004 * c_ + .004 * rs.randn()])))
    F.part(lambda P: smax(U([U([rc(q(P), a, m, .0115, .0105), rc(q(P), m, e, .0105, .002)], .006) for a, m, e in bl] + [rc(q(P), [.078 * x, .012, .006], [.062 * x, -.06, .024], .007, .016) for x in (1, -1)] + [U([rc(q(P), [.003 * x, -.0475, .1015], [.026 * x, -.0535, .096], .0062, .0072), rc(q(P), [.026 * x, -.0535, .096], [.05 * x, -.078, .076], .0072, .003)], .004) for x in (1, -1)], .0055), -el(q(P), [0, -.0645, .1], [.0215, .0088, .03]), .003) * k, c + A([-.12, -.25, -.05]) * k, c + A([.12, .04, .15]) * k, .0046, [.13, .075, .05], .3, bone='head', cls=HAIR, face=JAWF(F))
    F.part(lambda P: U([ring(q(P), [.088 * x, -.04, .0], .013, .013, .003, None, rot(90, 0, 0)) for x in (1, -1)], .001) * k, c + A([-.12, -.07, -.03]) * k, c + A([.12, -.01, .03]) * k, .0038, gold, .9, bone='head', cls=METAL)
    pts = [[0, .94, rz + .01], [0, .84, rz + .035], [0, .73, rz + .035], [0, .62, rz + .03]]; F.part(lambda P: ribbon(P, [*pts, [0, .5, rz + .02]], .066, .0095) + .003 * np.sin(P[:, 0] * 130 + np.sin(P[:, 1] * 14)), [-.09, .46, rz - .04], [.09, .97, rz + .09], .0082, [.52, .06, .045], .08, bone=tailpath(F, 'hips', pts), mask=(lambda V, N: np.maximum(np.maximum(.006 - np.abs(np.abs(V[:, 0]) - .05), .53 - V[:, 1]), .006 - np.abs(V[:, 1] - .56)), gold)); return F
def shabah():
    F = Fighter('shabah', Body(sh=.19, mus=1.0, waist=.12, chest=.95, leg=1.0, headk=1.1), .99); b = F.b; ind, dk, cy, sil = [.085, .08, .21], [.045, .045, .085], [.12, .9, 1.], [.58, .62, .72]
    pf = pants(F, ind, .015, .2, 1.0, mask=(legstripe(b, .004), cy)); base = torso(F, .010, .9, 1.47, 1.35, tight=True, fo=.9); F.part(base, [-.62, .87, -.22], [.62, 1.5, .2], .0092, ind, .1, mask=(lambda V, N: np.where(N[:, 2] > -.2, .0062 - np.abs(V[:, 0] - np.interp(V[:, 1], [.95, 1.1, 1.24, 1.45], [.0, .0, .06, .1])), -.03), cy))
    skin(F, dk, lambda P: np.minimum(pf(P), base(P)), abs_=False); bands(F, ('fore', 'hand'), .25, 1.0, (.045, .035), sil, 4, .75, .004, 0, cls=METAL); bands(F, ('shin', 'foot'), .22, .98, (.056, .047), sil, 4, .75, .004, 0, cls=METAL); fists(F, dk, .3, size=1.03, cls=LEATHER); shoes(F, dk, [.1, .1, .16], .98, .03); belt(F, 1.0, sil, .008, .03, .4, cls=METAL)
    ch = lambda P: b.sdf(P, only=('chest', 'spine'), smooth=True); F.part(lambda P: smax(smax(np.abs(ch(P) - .022) - .007, np.abs(np.abs(P[:, 0]) - .085) - .062 + np.abs(P[:, 1] - 1.37) * .35, .006), smax(np.abs(P[:, 1] - 1.36) - .068, .02 - P[:, 2], .01), .006), [-.22, 1.24, -.0], [.22, 1.47, .22], .0066, sil, .8, bone='chest', cls=METAL)
    for x in (1, -1): a = A(b.J['armL' if x > 0 else 'armR']); F.part(lambda P: smax(U([np.abs(el(P, a + [(.018 + o) * x, .01 + y, 0], [r, r, r * .98])) - .0085 for o, y, r in ((0, 0, .092), (.034, -.03, .086), (.068, -.062, .079))], .001), -((P - a) @ A([.75 * x, .66, 0])) - .0, .006), a - .17, a + .17, .0072, sil, .8, bone='armL' if x > 0 else 'armR', cls=METAL)
    head(F, [.70, .47, .34], [.12, .10, .15], [.05, .55, .75], jaw=.93, nose=.92, ears=False, smile=1.2); c, k = b.hc, b.headk; q = lambda P: (P - c) / k
    F.part(lambda P: (smax(U([el(q(P), [0, .034, -.014], [.093, .103, .112]), rc(q(P), [0, .09, -.06], [0, .1, -.15], .045, .006), el(q(P), [0, -.07, -.03], [.084, .07, .088])], .04), -el(q(P), [0, -.004, .12], [.069, .082, .1]), .012) + .0022 * np.sin(q(P)[:, 1] * 95 + np.abs(q(P)[:, 0]) * 60 - q(P)[:, 2] * 50)) * k, c + A([-.14, -.17, -.19]) * k, c + A([.14, .17, .14]) * k, .0064, ind, .08, bone='head')
    fr = [((.03, .1, .055), (.045, .075, .083), (.06, .02, .078)), ((.018, .104, .06), (.024, .078, .096), (.036, .044, .098)), ((.012, .106, .06), (.0, .08, .1), (-.018, .034, .1045)), ((.004, .106, .058), (-.024, .078, .094), (-.043, .030, .096)), ((-.01, .104, .055), (-.044, .072, .083), (-.062, .012, .078))]
    F.part(lambda P: U([U([rc(q(P), a, m, .013, .0145), rc(q(P), m, e, .0145, .0024)], .008) for a, m, e in fr], .0035) * k, c + A([-.085, -.01, .03]) * k, c + A([.085, .13, .125]) * k, .0042, [.16, .15, .24], .5, bone='head', cls=HAIR); n = A(b.J['neck'])
    F.part(lambda P: U([ring(P, n + [0, .02, .0], .083, .083, .025, None, rot(8)), ring(P, n + [0, -.018, .01], .1, .095, .023, None, rot(14, 0, 6))], .01) + .0032 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 11 + P[:, 1] * 130), n - [.16, .1, .16], n + [.16, .1, .16], .0082, [.72, .05, .2], .06, bone='chest')
    pts = [n + A(v) for v in ([.03, .01, -.11], [.03, -.04, -.24], [.03, -.12, -.36], [.03, -.22, -.46])]; e = n + A([.03, -.33, -.54]); F.part(lambda P: np.minimum(ribbon(P, [*pts, e], .042, .0085), ribbon(P + [.06, .02, .0], [*pts], .034, .0085)) + .003 * np.sin(P[:, 0] * 170), n + [-.12, -.4, -.62], n + [.12, .06, -.05], .0085, [.72, .05, .2], .06, bone=tailpath(F, 'chest', pts)); return F
def hares():
    F = Fighter('hares', Body(sh=.236, hip=.11, arm=1.06, leg=1.05, mus=1.24, waist=.14, chest=1.2, headk=1.1, bulk=1.06, cut=1.2), 1.16); sk = [.50, .31, .20]; gold, lap, glow = [.95, .60, .19], [.025, .075, .36], [.2, .85, 1.]
    b = F.b; j = b.J; b0 = torso(F, .018, 1.25, 1.5, fo=0); pl = lambda P: smax(b0(P), -rc(P, [0, 1.55, .1], [0, 1.47, .16], .075, .05), .01)
    kb = lambda P: smax(smax(U([b.sdf(P, only=('hips', 'legL', 'legR'), smooth=True) - .026, el(P, [0, .74, .01], [.23, .3, .185])], .05) - .0055 * np.abs(np.sin(np.arctan2(P[:, 0], P[:, 2]) * 22)), P[:, 1] - 1.0, .01), .6 - P[:, 1], .01); sh = kb
    skin(F, sk, lambda P: np.minimum(sh(P), pl(P)), lo=[-.9, .02, -.28], hi=[.9, 1.62, .3], h=.0102)
    F.part(pl, [-.36, 1.2, -.26], [.36, 1.54, .28], .0088, gold, .95, cls=METAL, mask=(lambda V, N: stripes(np.linalg.norm(V - A([0, 1.47, 0]), axis=1) + .01, .05, .45), lap)); F.part(kb, [-.32, .56, -.27], [.32, 1.03, .29], .0088, [.86, .81, .70], .1, mask=(lambda V, N: .632 - V[:, 1], gold))
    F.part(lambda P: smax(np.abs(kb(P) - .012) - .009, smax(np.abs(P[:, 0]) - .055 - (1. - P[:, 1]) * .06, .55 - P[:, 1] + np.abs(P[:, 0]) * .7, .004), .005) if 0 else smax(smax(np.abs(kb(P) - .008) - .009, np.abs(P[:, 0]) - .05 - (1. - P[:, 1]) * .07, .005), -P[:, 2], .004), [-.13, .58, .03], [.13, 1.02, .3], .0082, gold, .95, cls=METAL, mask=(lambda V, N: np.minimum(stripes(V[:, 1] + np.abs(V[:, 0]) * .5, .052, .5), .04 + (1. - V[:, 1]) * .07 - np.abs(V[:, 0])), lap), bone=lambda V: soft(np.stack([np.where(i == BI['hips'], 0., 9.) * np.ones(len(V)) for i in range(len(BONES))], 1)))
    F.part(lambda P: U([el(P, [0, 1.33, .172], [.03, .03, .016])], .001), [-.05, 1.28, .12], [.05, 1.38, .21], .0045, glow, .9, 1., bone='chest', cls=GLOW); F.part(lambda P: ring(P, [0, 1.33, .168], .034, .034, .0065, None, rot(90)), [-.055, 1.28, .14], [.055, 1.385, .2], .0045, gold, .95, bone='chest', cls=METAL); belt(F, 1.0, gold, .012, .034, .95, cls=METAL)
    bands(F, ('fore', 'hand'), .22, 1.0, (.057, .043), gold, 4, .95, .005, 0, cls=METAL); bands(F, ('shin', 'foot'), .1, .98, (.066, .049), gold, 5, .95, .005, 0, cls=METAL); fists(F, sk, .3, size=1.28); shoes(F, gold, lap, 1.16, 0., .9, cls=METAL)
    for x in (1, -1):
        S = 'L' if x > 0 else 'R'; a = A(j['arm' + S]); F.part(lambda P: smax(U([np.abs(el(P, a + [(.016 + o) * x, .01 + y, 0], [r, r, r])) - .0095 for o, y, r in ((0, .0, .112), (.045, -.034, .104), (.09, -.072, .095))], .001), -((P - a) @ A([.72 * x, .69, 0])) - .005, .006), a - .22, a + .22, .0082, gold, .95, bone='arm' + S, cls=METAL, mask=(lambda V, N: (lambda r: .0075 - np.abs(r - .115))((V - a) @ A([.72 * x, .69, 0])), lap))
    head(F, [.50, .31, .20], [.08, .045, .035], [.62, .36, .06], jaw=1.02, nose=1.0, ears=False, liner=1., smile=.9); c, k = b.hc, b.headk; q = lambda P: (P - c) / k
    F.part(lambda P: (smax(U([el(q(P), [0, .045, -.02], [.095, .097, .11]), rc(q(P), [.09, .03, -.015], [.115, -.1, .0], .022, .032), rc(q(P), [-.09, .03, -.015], [-.115, -.1, .0], .022, .032), rc(q(P), [.112, -.1, .01], [.092, -.23, .075], .032, .024), rc(q(P), [-.112, -.1, .01], [-.092, -.23, .075], .032, .024), rc(q(P), [0, .02, -.1], [0, -.16, -.12], .05, .045)], .035), -el(q(P), [0, -.03, .11], [.071, .086, .1]), .01) - .0012 * np.cos((q(P)[:, 1] + q(P)[:, 2] * .35) / .034 * 2 * math.pi)) * k, c + A([-.18, -.3, -.2]) * k, c + A([.18, .17, .16]) * k, .0062, lap, .5, bone='head', cls=METAL, mask=(lambda V, N: stripes(q(V)[:, 1] + q(V)[:, 2] * .35, .034, .52), gold))
    F.part(lambda P: U([ring(q(P), [0, .06, -.012], .096, .11, .004, .011, rot(-8)) , rc(q(P), [0, .07, .106], [0, .115, .123], .012, .011), rc(q(P), [0, .115, .123], [0, .125, .143], .011, .005)], .006) * k, c + A([-.13, .02, -.15]) * k, c + A([.13, .16, .17]) * k, .005, gold, .95, bone='head', cls=METAL); F.part(lambda P: rc(q(P), [0, -.1, .075], [0, -.2, .1], .011, .017) * k, c + A([-.04, -.24, .04]) * k, c + A([.04, -.07, .14]) * k, .005, lap, .5, bone='head', cls=METAL, face=JAWF(F))
    pts = [[0, 1.42, -.17], [0, 1.18, -.21], [0, .92, -.235], [0, .66, -.25]]; F.part(lambda P: ribbon(P, [*pts, [0, .42, -.26]], .15, .0095) + (.012 * np.cos(P[:, 0] * 60) - .006) * .5, [-.22, .38, -.33], [.22, 1.46, -.12], .0105, [.035, .04, .19], .1, bone=tailpath(F, 'chest', pts), mask=(lambda V, N: np.maximum(np.maximum(.47 - V[:, 1], np.abs(V[:, 0]) - .13), .005 - np.abs(V[:, 1] - .5)), gold)); return F
CAST = dict(zein=zein, shams=shams, gabal=gabal, shabah=shabah, hares=hares)
def run(id): return CAST[id]().save()
if __name__ == '__main__':
    ids = sys.argv[1:] or list(CAST); os.makedirs(OUT, exist_ok=True); p = f'{OUT}/fighters.json'; old = json.load(open(p)) if os.path.exists(p) else {'bones': BONES, 'cast': {}}
    with Pool(4) as pool:
        for r in pool.imap_unordered(run, ids): old['cast'][r['id']] = r
    json.dump(old, open(p, 'w'))
