# Gives the brain coral a smooth, round outline: every point is moved onto one gently curved dome (the grooves come from its picture and
# bump map), and long edges are split along that dome.  python3 round-brain.py <assets folder>   Uses the full copy's dome for all three.
# Run once, on the copies made by coral-mid.mjs and brain-far.mjs; running it again changes little.
import gzip, struct, sys
import numpy as np
A = sys.argv[1]
def read(f):
    b = gzip.decompress(open(f, 'rb').read()); n, m = struct.unpack('<2I', b[:8]); o = 8; r = []
    for t, k in (('<i2', 4), ('<u2', 2), ('i1', 4), ('i1', 4)):
        a = np.frombuffer(b, t, n*k, o).reshape(n, k); o += a.nbytes; r.append(a.astype(float))
    return r[0][:, :3]/32767, r[1], np.frombuffer(b, '<u2', m, o).reshape(-1, 3).astype(int)
P0, _, _ = read(A+'/reef-brain.dat'); lo, hi = P0.min(0), P0.max(0); C = (lo+hi)/2; C[1] = lo[1]+(hi[1]-lo[1])*.3
D0 = P0-C; R0 = np.linalg.norm(D0, axis=1); D0 /= R0[:, None]
def dome(d):
    w = np.exp((d@D0.T-1)*14); return (w@R0)/w.sum(1)
def place(d): return C+d*dome(d)[:, None]
for name, longest in (('', .115), ('-mid', .16), ('-far', 9)):
    P, U, I = read(A+f'/reef-brain{name}.dat'); D = P-C; D /= np.linalg.norm(D, axis=1)[:, None]
    for _ in range(2):                               # split each long edge once, both sides of a seam alike
        D, U = list(D), list(U); made, out = {}, []
        def mid(i, j):
            k = (min(i, j), max(i, j))
            if np.linalg.norm(D[i]-D[j])*.5 < longest: return None
            if k not in made: h = D[i]+D[j]; D.append(h/np.linalg.norm(h)); U.append((U[i]+U[j])/2); made[k] = len(D)-1
            return made[k]
        for a, b, c in I:
            x, y, z = mid(a, b), mid(b, c), mid(c, a); s = [x is not None, y is not None, z is not None]
            for _k in range(3):                      # turn the triangle until its split edges come first
                if (sum(s) == 1 and s[0]) or (sum(s) == 2 and not s[2]) or sum(s) in (0, 3): break
                a, b, c, x, y, z = b, c, a, y, z, x; s = s[1:]+s[:1]
            out += {0: [(a, b, c)], 1: [(a, x, c), (x, b, c)], 2: [(a, x, c), (x, b, y), (x, y, c)], 3: [(a, x, z), (x, b, y), (z, y, c), (x, y, z)]}[sum(s)]
        D, U, I = np.array(D), np.array(U), np.array(out)
    Q = place(D); e = .02; t = np.cross(D, [.3, .2, .93]); t /= np.linalg.norm(t, axis=1)[:, None]; s = np.cross(D, t)
    pu = place((D+e*t)/np.linalg.norm(D+e*t, axis=1)[:, None])-Q; pv = place((D+e*s)/np.linalg.norm(D+e*s, axis=1)[:, None])-Q
    N = np.cross(pu, pv); N /= np.linalg.norm(N, axis=1)[:, None]; N *= np.sign((N*D).sum(1))[:, None]; n = len(Q); z = np.zeros((n, 1))
    b = struct.pack('<2I', n, I.size)+np.round(np.c_[Q, z]*32767).astype('<i2').tobytes()+np.round(U).astype('<u2').tobytes()+np.round(np.c_[N, z]*127).astype('i1').tobytes()+np.zeros((n, 4), 'i1').tobytes()+I.astype('<u2').tobytes()
    open(A+f'/reef-brain{name}.dat', 'wb').write(gzip.compress(b, 9, mtime=0)); print('brain'+name, n, len(I), 'height', Q[:, 1].min().round(3), Q[:, 1].max().round(3))
