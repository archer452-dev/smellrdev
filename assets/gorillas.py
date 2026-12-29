"""Draw the leaderboard's swimming gorillas: a posed 3D model, lit from above like the studio logo, on its pixel grid.

    pip install numpy pillow
    python assets/gorillas.py site/leaderboard/gorillas.webp

It takes about a minute, then prints where each stroke is in the picture. If those numbers change, copy them into STROKES
in site/leaderboard/swimmers.js. The strokes are the lists of (time, limb directions) below.
"""
import numpy as np
F = np.float32
SIZE = 1.14  # of the head
def unit(v): v = np.asarray(v, F); return v / np.linalg.norm(v)
def rot(axis, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a)
    return np.array({"x": [[1,0,0],[0,c,-s],[0,s,c]], "y": [[c,0,s],[0,1,0],[-s,0,c]], "z": [[c,-s,0],[s,c,0],[0,0,1]]}[axis], F)

def cone(p, a, b, r1, r2):  # a limb: two balls of different sizes and everything between them
    a, b = np.asarray(a, F), np.asarray(b, F); ba = b - a; l2 = ba @ ba; rr = r1 - r2; a2 = l2 - rr * rr; il2 = 1 / l2
    pa = p - a; y = pa @ ba; z = y - l2; q = pa * l2 - y[:, None] * ba; x2 = (q * q).sum(1); y2 = y * y * l2; z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    d = (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1
    d = np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il2 - r1, d)
    return np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il2 - r2, d)
def egg(p, c, r, R=None):
    q = p - np.asarray(c, F)
    if R is not None: q = q @ R
    r = np.asarray(r, F); k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25

def cycle(keys, t):  # loop smoothly through (time, value) keys
    ts = [k for k, _ in keys]; vs = [np.asarray(v, F) for _, v in keys]; n = len(ts); t %= 1
    i = max((j for j in range(n) if ts[j] <= t), default=n - 1)
    t0 = ts[i] - (1 if ts[i] > t else 0); t1 = ts[(i + 1) % n]; t1 += 1 if t1 <= t0 else 0
    u = (t - t0) / (t1 - t0); a, b, c, d = vs[i - 1], vs[i], vs[(i + 1) % n], vs[(i + 2) % n]
    m1, m2 = (c - a) * .4, (d - b) * .4; u2, u3 = u * u, u * u * u
    return (2*u3 - 3*u2 + 1) * b + (u3 - 2*u2 + u) * m1 + (3*u2 - 2*u3) * c + (u3 - u2) * m2

BREAST = dict(
    arm=[(0, [1,.12,.1, 1,.02,-.12]), (.2, [.95,.05,.3, 1,-.05,.15]), (.36, [.5,-.1,.9, .75,-.3,.45]), (.5, [-.1,-.35,.95, .45,-.85,.2]),
         (.63, [.05,-.85,.4, .7,-.1,-.6]), (.8, [.75,-.4,.2, 1,.15,-.2])],
    leg=[(0, [-1,-.02,.1, -1,.02,.0]), (.45, [-1,-.1,.12, -1,.1,0]), (.66, [-.25,-.85,.55, -.8,.55,.1]), (.78, [-.4,-.55,.8, -.75,-.35,.6]), (.9, [-.95,-.15,.35, -1,-.1,-.05])],
    pitch=[(0, -2), (.35, 2), (.6, 15), (.8, 4)], nod=[(0, 4), (.35, 8), (.6, 2), (.8, 0)])
PADDLE_ARM = [(0, [.95,.15,.12, 1,-.1,0]), (.2, [.75,-.6,.2, .75,-.75,0]), (.4, [.0,-1,.25, .35,-.95,-.1]), (.55, [-.65,-.75,.35, -.2,-1,0]), (.72, [-.35,-.45,.75, .75,-.65,.1]), (.87, [.55,-.1,.55, 1,.1,0])]
PADDLE_LEG = [(0, [-.95,-.4,.1, -1,.05,0]), (.5, [-.98,.12,.1, -1,-.35,0])]

TREAD_UP = [(0, [.5,.14,.84, .2,.5,-.93]), (.5, [.4,.12,.9, .3,.5,-.9])]
TREAD_OUT = [(0, [-.35,-.05,.94, -.8,-.45,.35]), (.25, [-.2,-.35,.9, -.55,-.8,.05]), (.5, [-.5,-.4,.75, -.75,-.6,-.2]), (.75, [-.55,-.05,.83, -.85,-.3,.4])]
TREAD_LEG = [(0, [-.3,-.85,.5, -.85,.35,.25]), (.35, [-.55,-.7,.55, -.9,-.1,.1]), (.65, [-.5,-.6,.65, -.75,.6,-.1])]

class Gorilla:
    def __init__(self, anim, t):
        self.fur, self.skin = [], []; self.broad = anim == "tread"   # seen from the front, it needs the logo's bulk
        arms, legs, pitch, nod, turn = [], [], 0, 0, 38
        if anim == "breast":
            arms = [cycle(BREAST["arm"], t)] * 2; legs = [cycle(BREAST["leg"], t)] * 2
            pitch = float(cycle([(a, [b]) for a, b in BREAST["pitch"]], t)[0]); nod = float(cycle([(a, [b]) for a, b in BREAST["nod"]], t)[0])
            self.view = rot("y", -34) @ rot("x", 6) @ rot("z", pitch)
        elif anim == "paddle":
            arms = [cycle(PADDLE_ARM, t), cycle(PADDLE_ARM, t + .5)]; legs = [cycle(PADDLE_LEG, t * 2), cycle(PADDLE_LEG, t * 2 + .5)]
            pitch = 9 + 2 * np.sin(4 * np.pi * t); nod = 3; turn = 24
            self.view = rot("y", -20) @ rot("x", 7 * np.sin(2 * np.pi * t)) @ rot("z", pitch)
        elif anim == "tread":
            arms = [cycle(TREAD_OUT, t), cycle(TREAD_UP, t)]; legs = [cycle(TREAD_LEG, t * 2), cycle(TREAD_LEG, t * 2 + .5)]
            nod = -58 + 3 * np.sin(2 * np.pi * t); turn = -6
            upright = np.array([[0,0,-1],[1,0,0],[0,-1,0]], F)   # the head goes up and the chest turns to us
            self.view = rot("z", -9 + 4 * np.sin(2 * np.pi * t)) @ rot("y", 14) @ rot("x", 24) @ upright
        head_at, f = np.array([.6, .25, 0], F), self.fur
        self.body = [((.22,.04,0), (-.3,-.02,0), .37, .33), ((-.3,-.02,0), (-.62,-.03,0), .31, .22), ((.28,.12,-.2), (.28,.12,.2), .27, .27), ((.25,.16,0), tuple(head_at + [-.03,.0,0]), .28, .2)]
        for side, arm, leg in zip((1, -1), arms, legs):
            m = np.array([1, 1, side], F); s = np.array([.36, .1, .36], F) * m
            e = s + unit(arm[:3]) * m * .5; w = e + unit(arm[3:]) * m * .46
            h = w + unit(arm[3:]) * m * .12
            f += [(s, e, .175, .13), (e, w, .14, .092)]; self.skin.append(("cone", w, h, .078, .06))
            hip = np.array([-.62, -.06, .15], F) * m; k = hip + unit(leg[:3]) * m * .36; a = k + unit(leg[3:]) * m * .33
            f += [(hip, k, .19, .125), (k, a, .12, .075)]; self.skin.append(("cone", a, a + unit(unit(leg[3:]) + [0,-.25,0]) * m * .19, .062, .045))
        self.H = rot("z", -pitch * .6 - 4 + nod) @ rot("y", -turn); self.at = head_at + np.array([.06, .03, 0], F)

    def head(self, p): return (p - self.at) @ self.H / SIZE   # into the head's own axes: x is forward, y is up
    def fur_d(self, p, q):
        d = None
        for a, b, r1, r2 in self.body: c = cone(p, a, b, r1, r2); d = c if d is None else smin(d, c, .16)
        if self.broad: d = smin(d, egg(p, (.1,.02,0), (.46,.36,.54)), .12); d = smin(d, egg(p, (-.32,-.05,0), (.42,.36,.46)), .12)
        for a, b, r1, r2 in self.fur: d = smin(d, cone(p, a, b, r1, r2), .09)
        h = np.minimum(egg(q, (0,0,0), (.2,.19,.175)), 9); h = smin(h, egg(q, (-.06,.13,0), (.17,.13,.085)), .09); h = smin(h, egg(q, (.06,-.14,0), (.17,.09,.13)), .06)
        return smin(d, h * SIZE, .12)
    def skin_d(self, p, q):
        s = np.where(q[:, 2] < 0, -1, 1); m = q * np.stack([np.ones_like(q[:, 0]), np.ones_like(q[:, 0]), s], 1)
        d = cone(m, (.165,.075,.0), (.14,.07,.1), .048, .04)
        d = smin(d, egg(q, (.2,-.085,0), (.125,.095,.12)), .03); d = smin(d, egg(q, (.27,-.03,0), (.055,.045,.075)), .03); d = smin(d, egg(q, (.17,.0,0), (.08,.1,.05)), .03)
        d = np.minimum(d, egg(m, (-.01,.02,.18), (.045,.055,.025))) * SIZE
        for _, a, b, r1, r2 in self.skin: d = np.minimum(d, cone(p, a, b, r1, r2))
        return d
    def d(self, p):
        q = self.head(p); return np.minimum(self.fur_d(p, q), self.skin_d(p, q))

def noise(p, f):
    a = p * f; return (np.sin(a[:,0]*1.7+a[:,1]*2.3+1.3) * np.sin(a[:,1]*1.9-a[:,2]*2.1+.4) + np.sin(a[:,2]*2.7+a[:,0]*1.1) * np.sin(a[:,0]*2.9-a[:,1]*.7+2.1)) * .5

LUM = np.array([0, .08, .2, .34, .48, .62, .78, 1]); RAMP = np.array([[0,13,20],[1,18,27],[0,33,50],[1,60,87],[6,92,130],[30,134,176],[92,190,222],[178,240,250]], float)

def render(anim, t, w, h, cell, centre=(0, 0), ss=4):
    g = Gorilla(anim, t); V = g.view; W, H = w * ss, h * ss; s = cell / ss
    x = (np.arange(W) - W / 2 + .5) * s + centre[0]; y = -(np.arange(H) - H / 2 + .5) * s + centre[1]
    X, Y = np.meshgrid(x, y); o = np.stack([X.ravel(), Y.ravel(), np.full(W * H, 2.2)], 1).astype(F)
    cam = lambda p: p @ V                      # camera space -> model space (V is orthonormal)
    zdir = np.array([0, 0, -1], F); T = np.zeros(W * H, F); live = np.arange(W * H); hit = np.zeros(W * H, bool)
    for _ in range(70):
        d = g.d(cam(o[live] + T[live, None] * zdir)); done = d < .004; hit[live[done]] = True
        T[live] += d * .9; live = live[(~done) & (T[live] < 4.4)]
        if not len(live): break
    idx = np.flatnonzero(hit); P = cam(o[idx] + T[idx, None] * zdir); e = .006
    ks = np.array([[1,-1,-1],[-1,-1,1],[-1,1,-1],[1,1,1]], F); n = sum(k * g.d(P + k * e)[:, None] for k in ks); n /= np.linalg.norm(n, axis=1, keepdims=True)
    n = n @ V.T                                # normals back in camera space
    q = g.head(P); skin = g.skin_d(P, q) < g.fur_d(P, q)
    rough = noise(P, 13); n2 = n + (np.stack([noise(P + 1, 17), rough, noise(P + 5, 15)], 1) * .22) * (~skin)[:, None]; n2 /= np.linalg.norm(n2, axis=1, keepdims=True)
    ao = np.clip(g.d(P + (n @ V) * .12) / .12, 0, 1)
    up, facing = n2[:, 1], np.clip(n2[:, 2], 0, 1)
    rim = np.clip((1 - facing - .42) / .5, 0, 1) ** 1.6 * np.clip(up + .1, 0, 1)
    top = np.clip(n2 @ unit([.1, 1, -.1]), 0, 1); key = np.clip(n2 @ unit([.35, .62, .7]), 0, 1)
    fur = .03 + .78 * rim * (.55 + .45 * ao) + .15 * top ** 3 * ao + .17 * key ** 2.4 * ao ** 2 + .05 * rough * top
    face = q[:, 0] > .02; fs = (.1 + .82 * key ** 1.6 * (.35 + .65 * ao)) * np.where(q[:, 1] > .045, .5, 1) + .12 * rim
    limb = .05 + .3 * key ** 2 * ao + .5 * rim
    lum = np.where(skin, np.where((np.linalg.norm(q, axis=1) < .42) & face, fs, limb), fur)
    for c, r, dark in (((.18,.02,.066), .062, .95), ((.18,.02,-.066), .062, .95), ((.225,.028,0), .042, .8), ((.325,-.04,.034), .025, .9), ((.325,-.04,-.034), .025, .9)):
        lum *= 1 - dark * np.clip(1.5 - np.linalg.norm(q - np.array(c, F), axis=1) / r, 0, 1)
    img = np.zeros(W * H); a = np.zeros(W * H); img[idx] = np.clip(lum, 0, 1); a[idx] = 1
    fold = lambda v: v.reshape(h, ss, w, ss).mean((1, 3)); A = fold(a); L = fold(img) / np.maximum(A, 1e-6)
    L = np.round(L * 26) / 26; A = np.where(A < .3, 0, np.where(A < .7, .55, 1))
    rgb = np.stack([np.interp(L, LUM, RAMP[:, i]) for i in range(3)], 2)
    return np.dstack([rgb, A * 255]).round().astype(np.uint8)

# ---- One picture with every frame, and where each one is ----

STROKES = {"breast": 16, "paddle": 16, "tread": 12}   # frames in each
SIZES = {"near": .0265, "mid": .038, "far": .058}     # how much of the gorilla one square covers

def frame(job):
    anim, i, size = job; cell = SIZES[size]
    return render(anim, i / STROKES[anim], int(3.6 / cell), int(3 / cell), cell, (.05, -.1))

if __name__ == "__main__":
    import json, sys
    from multiprocessing import Pool
    from PIL import Image
    jobs = [(a, i, s) for a in STROKES for s in SIZES for i in range(STROKES[a])]
    with Pool() as pool: frames = dict(zip(jobs, pool.map(frame, jobs)))
    rows, where, y = [], {}, 0
    for a in STROKES:
        for s in SIZES:
            strip = [frames[a, i, s] for i in range(STROKES[a])]; seen = np.max([f[..., 3] for f in strip], 0) > 0
            ys, xs = np.flatnonzero(seen.any(1)), np.flatnonzero(seen.any(0)); assert ys[0] and xs[0] and ys[-1] < seen.shape[0] - 1 and xs[-1] < seen.shape[1] - 1, "cut off"
            strip = np.concatenate([f[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1] for f in strip], 1); rows.append(strip)
            where.setdefault(a, {})[s] = [y, int(xs[-1] - xs[0] + 1), int(ys[-1] - ys[0] + 1)]; y += strip.shape[0]
    sheet = np.zeros((y, max(r.shape[1] for r in rows), 4), np.uint8); y = 0
    for r in rows: sheet[y:y + r.shape[0], :r.shape[1]] = r; y += r.shape[0]
    sheet[sheet[..., 3] == 0] = 0
    Image.fromarray(sheet).save(sys.argv[1], lossless=True, quality=100, method=6)
    print(sheet.shape, json.dumps(where))
