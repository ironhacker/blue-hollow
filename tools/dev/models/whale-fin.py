# The sculpted whale came with a third flipper, at the front of its right side. This takes it off and closes the skin, using the clean
# left side as the pattern for both the shape and the picture.  python3 whale-fin.py <whale.dat> <out.dat>   Needs scipy. Run once per copy.
import gzip, struct, sys
import numpy as np
from scipy.spatial import cKDTree, Delaunay
b = gzip.decompress(open(sys.argv[1], 'rb').read()); n, m = struct.unpack('<2I', b[:8]); o = 8; r = []
for t, k in (('<i2', 4), ('<u2', 2), ('i1', 4), ('i1', 4)):
    a = np.frombuffer(b, t, n*k, o).reshape(n, k); o += a.nbytes; r.append(a.astype(float))
P, U, N, T = r; I = np.frombuffer(b, '<u2', m, o).reshape(-1, 3).astype(int); X = P[:, :3]/32767*7.3435; rng = np.random.default_rng(1)
# the left side, mirrored, as a dense cloud: place, picture position, normal
L = I[(X[I][:, :, 0] > -.3).all(1)]; A = X[L]*[-1, 1, 1]; area = np.linalg.norm(np.cross(A[:, 1]-A[:, 0], A[:, 2]-A[:, 0]), axis=1)
f = rng.choice(len(L), 900000, p=area/area.sum()); w = rng.random((len(f), 2)); w[w.sum(1) > 1] = 1-w[w.sum(1) > 1]; w = np.c_[1-w.sum(1), w][:, :, None]
C, CU, CN = (A[f]*w).sum(1), (U[L[f]]*w).sum(1), (N[L[f]][:, :, :3]*[-1, 1, 1]*w).sum(1); CN /= np.linalg.norm(CN, axis=1)[:, None]; # the two sides are not quite alike: shift, turn and stretch the mirrored one until it lies on the real right side
body = X[(X[:, 0] < -.5) & (X[:, 2] > 1) & (X[:, 2] < 7)]
for _ in range(25):
    d, j = cKDTree(C).query(body); ok = d < max(.12, np.quantile(d, .5)); M = np.linalg.lstsq(np.c_[C[j[ok]], np.ones(ok.sum())], body[ok], rcond=None)[0]; C = np.c_[C, np.ones(len(C))]@M
print('mirrored side fits to', round(float(np.median(d)), 3), 'm'); tree = cKDTree(C)
far = tree.query(X)[0]; side = (X[:, 0] < -.8) & (X[:, 2] > 2.2) & (X[:, 2] < 6.4)
W = np.unique(P[:, :3], axis=0, return_inverse=True)[1].ravel(); F = W[I]; far = np.array([far[I]]).reshape(-1, 3); near = {}
for i, (a, c, d) in enumerate(F):
    for v in (a, c, d): near.setdefault(v, []).append(i)
# grow from the tip over every triangle that stands away from the mirrored skin
bad = (far.max(1) > .10) & side[I].all(1); tip = np.where(side & (X[:, 1] < -1.8) & (X[:, 2] > 4.6))[0]; todo = {W[v] for v in tip}; cut = np.zeros(len(I), bool); seen = set()
while todo:
    v = todo.pop(); seen.add(v)
    for i in near[v]:
        if bad[i] and not cut[i]: cut[i] = True; todo |= set(F[i])-seen
BELOW = float(sys.argv[4]) if len(sys.argv) > 4 else -.1
# take in loose skin caught inside the cut, then a few rings more, so the join lies on clean skin
for ring in range(int(sys.argv[3]) if len(sys.argv) > 3 else 6 if n > 9000 else 2):
    v = np.zeros(W.max()+1, bool); v[F[cut].ravel()] = True; cut |= v[F].any(1) & side[I].all(1) & ((ring < 2) | (X[I][:, :, 1].max(1) < BELOW))      # beyond that only below the eye, or the left eye would be copied in beside the right one
keep = I[~cut]; E = {}
for t in keep:
    for i in range(3): E[W[t[i]], W[t[(i+1) % 3]]] = (t[i], t[(i+1) % 3])
rim = {a: c for (a, c) in E if (c, a) not in E and side[E[a, c][0]] and cut[near[a]].any()}; loops = []
while rim:
    s = next(iter(rim)); q = [s]; c = rim.pop(s)
    while c != s and c in rim: q.append(c); c = rim.pop(c)
    loops.append(q)
print('triangles removed', cut.sum(), 'rims', [len(q) for q in loops]); pos = np.zeros((W.max()+1, 3)); pos[W] = X
newX, newT, base = [], [], n
def inside(p, q):                                    # is p inside the outline q?
    a, c = q, np.roll(q, -1, 0); hit = (a[None, :, 1] > p[:, None, 1]) != (c[None, :, 1] > p[:, None, 1]); dy = np.where(c[:, 1] == a[:, 1], 1, c[:, 1]-a[:, 1])
    return (hit & (p[:, None, 0] < (c[:, 0]-a[:, 0])*(p[:, None, 1]-a[:, 1])/dy+a[:, 0])).sum(1) % 2 == 1
STEP = .16 if n > 9000 else .26
for q in [q for q in loops if len(q) > 5]:           # a grid across the hole, laid on the mirrored skin and drawn to the rim all round
    R = pos[q]; mid = R.mean(0); nv = np.linalg.svd(R-mid)[2][2]; e1 = np.cross(nv, [0, 1, 0]); e1 /= np.linalg.norm(e1); e2 = np.cross(nv, e1); flat = np.c_[(R-mid)@e1, (R-mid)@e2]
    lo, hi = flat.min(0), flat.max(0); g = np.array([[x+(k % 2)*STEP/2, y] for k, y in enumerate(np.arange(lo[1], hi[1], STEP*.87)) for x in np.arange(lo[0], hi[0], STEP)]); g = g[inside(g, flat)]; g = g[cKDTree(flat).query(g)[0] > STEP*.6]
    for _ in range(6):                               # every rim edge must be used, or the join would gape: halve the ones the grid skips
        D = Delaunay(np.r_[flat, g]).simplices; have = {tuple(sorted(e)) for t in D for e in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}; k = len(R)
        miss = [i for i in range(k) if tuple(sorted((i, (i+1) % k))) not in have]
        if not miss: break
        R = np.insert(R, [i+1 for i in miss], [(R[i]+R[(i+1) % k])/2 for i in miss], 0); flat = np.c_[(R-mid)@e1, (R-mid)@e2]
    def lay(p):                                      # nearest skin to a point, looking along the hole's own direction
        c2 = np.c_[(C-mid)@e1, (C-mid)@e2]; near = np.abs((C-mid)@nv) < 1.2; return C[near][cKDTree(c2[near]).query(p, 9)[1]].mean(1)
    G = lay(g); gap = R-lay(flat); w = 1/(np.linalg.norm(g[:, None]-flat[None], axis=2)**3+1e-6); G += (w[:, :, None]*gap).sum(1)/w.sum(1)[:, None]; print('rim stands off by', np.linalg.norm(gap, axis=1).max().round(3))
    all2 = np.r_[flat, g]; D = Delaunay(all2).simplices; D = D[inside(all2[D].mean(1), flat)]; print('rim edges missed', len(miss), 'of', len(R))
    Y = np.r_[R, G]; o0 = base+len(newX); newX += list(Y); t = Y[D]; out_ = np.cross(t[:, 1]-t[:, 0], t[:, 2]-t[:, 0]); want = CN[tree.query(t.mean(1))[1]]; D[(out_*want).sum(1) < 0] = D[(out_*want).sum(1) < 0][:, [0, 2, 1]]; newT += [tuple(x+o0) for x in D]
newX = np.array(newX); j = tree.query(newX)[1]; nn = CN[j]
# picture: keep each new triangle inside one patch of the picture by giving every triangle its own corners from the same source patch
up = list(range(n))
def root(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
for a, c, d in I: up[root(a)] = root(c); up[root(c)] = root(d)
patch = np.array([root(a) for a in L[f][:, 0]]); trees = {p: (cKDTree(C[patch == p]), np.where(patch == p)[0]) for p in set(patch[tree.query(newX[np.array(newT)-base].mean(1))[1]])}
V, key = [], {}; out = []
for t in np.array(newT)-base:
    p = patch[tree.query(newX[t].mean(0))[1]]; tr, ix = trees[p]; g = []
    for i in t:
        if (i, p) not in key: key[i, p] = len(V); V.append((newX[i], CU[ix[tr.query(newX[i])[1]]], nn[i]))
        g.append(n+key[i, p])
    out.append(g)
P2 = np.r_[P, [[*(v[0]/7.3435*32767), 0] for v in V]]; U2 = np.r_[U, [v[1] for v in V]]; N2 = np.r_[N, [[*(v[2]*127), 0] for v in V]]; T2 = np.r_[T, np.zeros((len(V), 4))]; J = np.r_[keep, out]
use, J = np.unique(J, return_inverse=True); J = J.reshape(-1, 3)
z = struct.pack('<2I', len(use), J.size)+np.round(P2[use]).astype('<i2').tobytes()+np.round(U2[use]).astype('<u2').tobytes()+np.round(N2[use]).astype('i1').tobytes()+np.round(T2[use]).astype('i1').tobytes()+J.astype('<u2').tobytes()
open(sys.argv[2], 'wb').write(gzip.compress(z, 9, mtime=0)); print('corners', len(use), 'triangles', len(J), 'patches used', len(trees))
