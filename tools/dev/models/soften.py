# Repairs an over-simplified coral in the packed .dat format: melts shard-like bumps into the surface around them,
# then rounds coarse edges by adding points along the curve of the surface.
#   python3 tools/dev/models/soften.py in.dat out.dat [longest edge to leave alone, metres] [rounds]
import gzip, struct, sys
import numpy as np
src, dst, LONG, ROUNDS = sys.argv[1], sys.argv[2], float(sys.argv[3]), int(sys.argv[4])
b = gzip.decompress(open(src, 'rb').read()); n, m = struct.unpack('<2I', b[:8]); o = 8
def take(t, k):
    global o; a = np.frombuffer(b, t, n*k, o).reshape(n, k).astype(float); o += a.size*np.dtype(t).itemsize; return a
P, UV, N, T = take('<i2', 4)/32767, take('<u2', 2), take('i1', 4)/127, take('i1', 4); I = np.frombuffer(b, '<u2', m, o).reshape(-1, 3).astype(int)
def weld(P): return np.unique(np.round(P[:, :3]*8000).astype(int), axis=0, return_inverse=True)[1].ravel()
def normals(Q, F):
    c = np.cross(Q[F[:, 1]]-Q[F[:, 0]], Q[F[:, 2]]-Q[F[:, 0]]); r = np.zeros_like(Q)
    for k in range(3): np.add.at(r, F[:, k], c)
    return r/(np.linalg.norm(r, axis=1)[:, None]+1e-12)
W = weld(P); nw = W.max()+1; Q = np.zeros((nw, 3)); Q[W] = P[:, :3]; F = W[I]
# melt shards: a point standing well proud of its neighbours, with its faces meeting at a sharp tip
E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1), axis=0); E = E[E[:, 0] != E[:, 1]]
near = [[] for _ in range(nw)]
for a, c in E: near[a].append(c); near[c].append(a)
melted = 0
for _ in range(3):
    for v in range(nw):
        r = near[v]
        if not 3 <= len(r) <= 7: continue
        q = Q[r]; mid = q.mean(0); size = np.linalg.norm(q-mid, axis=1).mean(); up = np.linalg.norm(Q[v]-mid)
        if size < .06 and up > .55*size: Q[v] = mid; melted += 1
P[:, :3] = Q[W]
for _ in range(ROUNDS):
    W = weld(P); nw = W.max()+1; Q = np.zeros((nw, 3)); Q[W] = P[:, :3]; F = W[I]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0]); I, F = I[ok], F[ok]; NW = normals(Q, F)
    P, UV, N, T = map(list, (P, UV, N, T)); made, out = {}, []
    def split(i, j):                                 # the midpoint lies on the curve through both ends; both sides of a seam get the same one
        a, c = W[i], W[j]
        if np.linalg.norm(Q[a]-Q[c]) < LONG or NW[a]@NW[c] > .97: return None
        if (min(i, j), max(i, j)) in made: return made[min(i, j), max(i, j)]
        d = Q[c]-Q[a]; h = (Q[a]+Q[c])/2 + np.clip(d@NW[c], -.5*LONG, .5*LONG)*NW[c]*.125 - np.clip(d@NW[a], -.5*LONG, .5*LONG)*NW[a]*.125
        P.append(np.array([*h, (P[i][3]+P[j][3])/2])); UV.append((UV[i]+UV[j])/2); T.append(T[i]); N.append((N[i]+N[j])/2); made[min(i, j), max(i, j)] = len(P)-1; return len(P)-1
    for a, c, d in I:
        x, y, z = split(a, c), split(c, d), split(d, a); k = (x is not None)+(y is not None)+(z is not None)
        if k == 0: out.append((a, c, d)); continue
        if k == 3: out += [(a, x, z), (x, c, y), (z, y, d), (x, y, z)]; continue
        while x is None or (k == 2 and z is not None): a, c, d, x, y, z = c, d, a, y, z, x      # turn it so the split edges come first
        out += [(a, x, d), (x, c, d)] if k == 1 else [(x, c, y), (a, x, y), (a, y, d)]
    P, UV, N, T = map(np.array, (P, UV, N, T)); I = np.array(out)
W = weld(P); Q = np.zeros((W.max()+1, 3)); Q[W] = P[:, :3]; NW = normals(Q, W[I])[W]; N[:, :3] = NW
used, I = np.unique(I, return_inverse=True); I = I.reshape(-1, 3); P, UV, N, T = P[used], UV[used], N[used], T[used]
raw = struct.pack('<2I', len(P), I.size)+np.round(np.clip(P, -1, 1)*32767).astype('<i2').tobytes()+np.round(UV).astype('<u2').tobytes()+np.round(N*127).astype('i1').tobytes()+T.astype('i1').tobytes()+I.astype('<u2').tobytes()
open(dst, 'wb').write(gzip.compress(raw, 9, mtime=0)); print(src, f'{m//3} -> {len(I)} triangles, {melted} shards melted')
