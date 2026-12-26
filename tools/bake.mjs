// Offline baker: carves the cave from a density field, meshes it, path-traces its lighting,
// scatters the scenery, and packs everything into assets/cave.dat (gzip).
//   node tools/bake.mjs [cellSize=0.45] [rays=64] [file=cave.dat]
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { SUN, GRID, ZONES, ROUTE, SHAFTS, TEMPLE, LIGHT_SCALE, norm, surfacePoint, zoneWeights, rng } from '../src/world.js';

const H = +(process.argv[2] || 0.45), RAYS = +(process.argv[3] || 64);
const R = rng(20077), T0 = Date.now();
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + 's', ...a);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const sstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];

// ---------- noise ----------
const PERM = new Uint8Array(512); { const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = R() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]; }
const G = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
  const u = x*x*x*(x*(x*6-15)+10), v = y*y*y*(y*(y*6-15)+10), w = z*z*z*(z*(z*6-15)+10);
  const a = PERM[X & 255] + (Y & 255), b = PERM[(X + 1) & 255] + (Y & 255), zz = Z & 255;
  const aa = PERM[a & 511] + zz, ab = PERM[(a + 1) & 511] + zz, ba = PERM[b & 511] + zz, bb = PERM[(b + 1) & 511] + zz;
  return lerp(lerp(lerp(G(PERM[aa],x,y,z), G(PERM[ba],x-1,y,z), u), lerp(G(PERM[ab],x,y-1,z), G(PERM[bb],x-1,y-1,z), u), v),
    lerp(lerp(G(PERM[(aa+1)&511],x,y,z-1), G(PERM[(ba+1)&511],x-1,y,z-1), u), lerp(G(PERM[(ab+1)&511],x,y-1,z-1), G(PERM[(bb+1)&511],x-1,y-1,z-1), u), v), w);
}
const ridge = (x, y, z) => 1 - 2 * Math.abs(noise(x, y, z));

// ---------- density field: positive in water, negative in rock ----------
function ellipsoid(x, y, z, c, r) {
  const a = (x-c[0])/r[0], b = (y-c[1])/r[1], d = (z-c[2])/r[2], k0 = Math.hypot(a, b, d);
  if (k0 < 1e-3) return Math.min(...r);
  return -k0 * (k0 - 1) / Math.hypot(a/r[0], b/r[1], d/r[2]);
}
function capsule(x, y, z, a, b, ra, rb) {
  const dx = b[0]-a[0], dy = b[1]-a[1], dz = b[2]-a[2];
  const t = clamp(((x-a[0])*dx + (y-a[1])*dy + (z-a[2])*dz) / (dx*dx + dy*dy + dz*dz));
  return lerp(ra, rb, t) - Math.hypot(x-a[0]-dx*t, y-a[1]-dy*t, z-a[2]-dz*t);
}
const chimneys = SHAFTS.filter(s => s.zone).map(s => { const p = surfacePoint(s); return { a: s.at.map((v, i) => i === 1 ? v + 12 : v + SUN[i] * 12), b: p.map((v, i) => v + SUN[i] * 6), r: s.r }; });
function base(x, y, z) {
  let f = -1e3;
  for (const o of ZONES) if (Math.abs(x-o.c[0]) < o.r[0]+14 && Math.abs(z-o.c[2]) < o.r[2]+14)
    f = smax(f, smin(ellipsoid(x, y, z, o.c, o.r), y - o.floor + 1.1*noise(x*.09, 3, z*.09), 3), 3.5);
  for (let i = 0; i < ROUTE.length; i++) { const a = ROUTE[i], b = ROUTE[(i+1) % ROUTE.length]; f = smax(f, capsule(x, y, z, a, b, a[3]*.85, b[3]*.85), 2.5); }
  for (const c of chimneys) f = smax(f, capsule(x, y, z, c.a, c.b, c.r + .8, c.r), 1.5);
  f = smax(f, Math.min(12.5 - Math.hypot(x, z) + 1.5*noise(x*.2, 0, z*.2), y + 12), 3);                          // cenote mouth
  f = smax(f, smin(capsule(x, y, z, [33,-31,70], [27,-26,135], 15, 34) + 6.5*noise(x*.085, y*.085, z*.04) + 2.5*noise(x*.21, y*.21, z*.1), y + 46 + (z-64)*.16 + 1.5*noise(x*.08, 9, z*.08), 4), 5); // ocean window
  return f;
}
const cones = [];                                    // rock features inside the water
function rock(x, y, z) {
  const f0 = base(x, y, z);
  const wx = x + 2*noise(x*.07, y*.07, z*.07+7), wz = z + 2*noise(x*.07+5, y*.07, z*.07);
  let n = 2.3*noise(wx*.11, y*.10, wz*.11) + 1.5*ridge(wx*.19+9, y*.15, wz*.19)*.7 + .55*ridge(wx*.45, y*.4, wz*.45) + .22*noise(x*1.1, y*1.1, z*1.1);
  const s = y*.62 + 1.4*noise(x*.05, y*.05, z*.05+20), t = Math.abs((s - Math.floor(s))*2 - 1);
  n += .75*(sstep(.2, .8, t) - .5);                  // limestone strata ledges
  let fl = 99;                                       // keep sandy floors calm
  for (const o of ZONES) if (Math.hypot(x-o.c[0], z-o.c[2]) < Math.max(o.r[0], o.r[2])*1.15) fl = Math.min(fl, Math.abs(y - o.floor));
  n *= lerp(.22, 1, sstep(1, 5, fl));
  return f0 + n;
}
function density(x, y, z) {
  let f = rock(x, y, z);
  if (f > -1) for (const c of cones) {
    if (Math.abs(x-c.p[0]) > c.m || Math.abs(z-c.p[2]) > c.m || Math.abs(y-c.p[1]) > c.m) continue;
    let d;
    if (c.len) {                                     // drip-stone: tapered, rippled, slightly crooked
      const t = (y - c.p[1]) / c.len; if (t > 1.05 || t < -.3) continue;
      const q = clamp(t), bx = .25*Math.sin(y*.5 + c.s), bz = .25*Math.cos(y*.43 + c.s);
      const flare = c.col ? 1 - .62*Math.sin(Math.PI*q)**.6 : (1-q)**.8*(1 + .7*(1-q)**5);
      d = (Math.hypot(x-c.p[0]-bx, z-c.p[2]-bz) - c.r*flare*(1 + .13*Math.sin(y*3.1 + c.s))) * .9;
      if (t > 1) d = Math.max(d, (t-1)*Math.abs(c.len));
    } else d = Math.hypot((x-c.p[0])/1.25, (y-c.p[1])*1.2, z-c.p[2]) - c.r*(1 + .35*noise(x*.6, y*.6, z*.6));
    f = smin(f, d, .7);
  }
  return f;
}
const routeDist = (x, z, y) => { let m = 1e9; for (let i = 0; i < ROUTE.length; i++) { const a = ROUTE[i], b = ROUTE[(i+1)%ROUTE.length];
  const dx = b[0]-a[0], dz = b[2]-a[2], t = clamp(((x-a[0])*dx + (z-a[2])*dz)/(dx*dx+dz*dz));
  if (y !== undefined && Math.abs(y - lerp(a[1], b[1], t)) > 7) continue; m = Math.min(m, Math.hypot(x-a[0]-dx*t, z-a[2]-dz*t)); } return m; };
const march = (p, d, max, f = rock) => { let t = 0; while (t < max) { if (f(p[0]+d[0]*t, p[1]+d[1]*t, p[2]+d[2]*t) < 0) return t; t += .25; } return -1; };

for (const [zi, count, big] of [[0, 16, 1], [1, 135, 1.8], [2, 14, .9], [3, 34, 1], [4, 26, 1.1], [5, 20, 1]]) {
  const o = ZONES[zi];
  for (let i = 0, k = 0; i < count && k < 5000; k++) {
    const a = R()*6.283, q = Math.sqrt(R())*.97, x = o.c[0]+Math.cos(a)*o.r[0]*q, z = o.c[2]+Math.sin(a)*o.r[2]*q, rd = routeDist(x, z);
    if (rd < 3.6 || (zi === 0 && Math.hypot(x, z) < 14)) continue;
    const y0 = Math.min(o.c[1], -4); if (rock(x, y0, z) < .5) continue;
    const up = march([x, y0, z], [0,1,0], 40), dn = march([x, y0, z], [0,-1,0], 40); if (up < 0 || dn < 0 || y0+up > -2) continue;
    const gap = up + dn, r = (.35 + R()*R()*1.0)*big, s = R()*9, col = zi === 1 && R() < .16 && rd > 5;
    if (col) cones.push({ p: [x, y0+up+1, z], len: -(gap+2), r: 1.5 + R()*1.3, s, col, m: gap+3 });
    else { const l = Math.min(gap*.62, (2 + R()*R()*9)*big);
      cones.push({ p: [x, y0+up+.6, z], len: -(l+.6), r, s, m: l+2 });
      if (R() < .55 && zi !== 4) { const l2 = l*(.25 + R()*.4); cones.push({ p: [x, y0-dn-.4, z], len: l2+.4, r: r*1.25, s: s+2, m: l2+2.5 }); } }
    i++;
  }
  for (let i = 0; i < (zi === 4 ? 5 : 15); i++) { const a = R()*6.283, q = .45+R()*.5, x = o.c[0]+Math.cos(a)*o.r[0]*q, z = o.c[2]+Math.sin(a)*o.r[2]*q, r = .6+R()*R()*2.6;
    if (routeDist(x, z) > 4 && (zi !== 4 || Math.abs(x-72) > 14)) cones.push({ p: [x, o.floor+r*.15, z], r, m: r*2+2 }); }
}
log('rock features', cones.length);

// ---------- voxel grid ----------
const N = [0,1,2].map(i => Math.ceil((GRID.max[i]-GRID.min[i])/H) + 1), [NX, NY, NZ] = N, SX = 1, SY = NX, SZ = NX*NY;
const F = new Float32Array(NX*NY*NZ).fill(-2), B = 8;
for (let bz = 0; bz < NZ; bz += B) for (let by = 0; by < NY; by += B) for (let bx = 0; bx < NX; bx += B) {
  if (base(GRID.min[0]+(bx+4)*H, GRID.min[1]+(by+4)*H, GRID.min[2]+(bz+4)*H) < -(H*7 + 4.5)) continue;
  for (let k = bz; k < Math.min(bz+B, NZ); k++) for (let j = by; j < Math.min(by+B, NY); j++) for (let i = bx; i < Math.min(bx+B, NX); i++)
    F[i + j*SY + k*SZ] = density(GRID.min[0]+i*H, GRID.min[1]+j*H, GRID.min[2]+k*H);
}
log('voxels', N.join('x'));
function sample(x, y, z) {
  x = clamp((x-GRID.min[0])/H, 0, NX-1.001); y = clamp((y-GRID.min[1])/H, 0, NY-1.001); z = clamp((z-GRID.min[2])/H, 0, NZ-1.001);
  const i = x|0, j = y|0, k = z|0, o = i + j*SY + k*SZ; x -= i; y -= j; z -= k;
  return lerp(lerp(lerp(F[o],F[o+1],x), lerp(F[o+SY],F[o+SY+1],x), y), lerp(lerp(F[o+SZ],F[o+SZ+1],x), lerp(F[o+SZ+SY],F[o+SZ+SY+1],x), y), z);
}

// ---------- surface nets ----------
const VI = new Int32Array(NX*NY*NZ).fill(-1), P = [], Nrm = [];
for (let k = 0; k < NZ-1; k++) for (let j = 0; j < NY-1; j++) for (let i = 0; i < NX-1; i++) {
  const o = i + j*SY + k*SZ; let m = 0; const c = [];
  for (let q = 0; q < 8; q++) { const v = F[o + (q&1) + (q>>1&1)*SY + (q>>2)*SZ]; c.push(v); if (v > 0) m |= 1 << q; }
  if (m === 0 || m === 255) continue;
  let x = 0, y = 0, z = 0, n = 0;
  for (let q = 0; q < 8; q++) for (const ax of [1,2,4]) if (!(q & ax)) { const e = q | ax, a = c[q], b = c[e]; if (a > 0 === b > 0) continue;
    const t = a/(a-b); x += (q&1) + (ax === 1 ? t : 0); y += (q>>1&1) + (ax === 2 ? t : 0); z += (q>>2) + (ax === 4 ? t : 0); n++; }
  const w = [GRID.min[0]+(i+x/n)*H, GRID.min[1]+(j+y/n)*H, GRID.min[2]+(k+z/n)*H];
  VI[o] = P.length; P.push(w);
  const e = H*.7; Nrm.push(norm([sample(w[0]+e,w[1],w[2])-sample(w[0]-e,w[1],w[2]), sample(w[0],w[1]+e,w[2])-sample(w[0],w[1]-e,w[2]), sample(w[0],w[1],w[2]+e)-sample(w[0],w[1],w[2]-e)]));
}
const quads = [];
for (let k = 1; k < NZ-1; k++) for (let j = 1; j < NY-1; j++) for (let i = 1; i < NX-1; i++) {
  const o = i + j*SY + k*SZ, a = F[o] > 0;
  for (const [d, u, v] of [[SX,SY,SZ],[SY,SZ,SX],[SZ,SX,SY]]) if (a !== F[o+d] > 0) {
    const q = [VI[o-u-v], VI[o-v], VI[o], VI[o-u]]; if (q.some(x => x < 0)) continue; quads.push(a ? q.reverse() : q); }
}
log('mesh', P.length, 'verts', quads.length*2, 'tris');

// ---------- rock colour ----------
const PAL = [[[.74,.68,.54],[.42,.40,.31]], [[.80,.66,.49],[.50,.30,.18]], [[.34,.27,.44],[.15,.12,.24]], [[.17,.24,.29],[.10,.10,.19]], [[.66,.58,.43],[.31,.35,.33]], [[.56,.47,.45],[.27,.26,.35]]];
const nv = P.length, Alb = new Float32Array(nv*3), Emi = new Float32Array(nv*3), Glow = new Float32Array(nv), Zone = new Uint8Array(nv);
for (let v = 0; v < nv; v++) {
  const [x,y,z] = P[v], n = Nrm[v], w = zoneWeights(P[v]); let bi = 0; w.forEach((q, i) => { if (q > w[bi]) bi = i; }); Zone[v] = bi;
  const band = .5 + .5*Math.sin(y*2.3 + 5*noise(x*.08,y*.12,z*.08)), t = clamp(.5 + 1.1*noise(x*.16,y*.22,z*.16) + .28*(band-.5) + .4*noise(x*.7,y*.7,z*.7));
  const sand = sstep(.72,.92,n[1]) * sstep(4.5,1.5,Math.abs(y - ZONES[bi].floor)), alg = w[0]*sstep(.1,.8,n[1]+.4*noise(x*.4,y*.4,z*.4))*sstep(-20,-4,y);
  const cor = w[5]*sstep(.15,.4,noise(x*.35,y*.35,z*.35+40)), rust = w[1]*sstep(.12,.45,noise(x*.3,y*.06,z*.3+11));
  const sc = [[.84,.78,.63],[.80,.70,.55],[.42,.35,.52],[.20,.24,.31],[.74,.67,.52],[.80,.75,.66]][bi], cc = noise(x*.13,5,z*.13) > 0 ? [.62,.24,.34] : [.60,.40,.20];
  for (let c = 0; c < 3; c++) { let a = 0; for (let i = 0; i < 6; i++) a += w[i]*lerp(PAL[i][1][c], PAL[i][0][c], t);
    a = lerp(a, [.24,.38,.13][c], alg*.65); a = lerp(a, [.55,.24,.10][c], rust*.6); a = lerp(a, cc[c], cor*.7); Alb[v*3+c] = lerp(a, sc[c]*(.9+.15*t), sand*.9); }
  const vein = sstep(.80,.97,ridge(x*.17,y*.17,z*.17+60)) * sstep(-.1,.25,noise(x*.1+30,y*.1,z*.1));
  Glow[v] = clamp(w[3]*vein + .5*w[2]*sstep(.9,.99,ridge(x*.14,y*.14,z*.14+90))) * (1 - sand*.7);
  const hue = noise(x*.045,y*.045,z*.045+80), gc = bi === 2 ? [.55,.25,1] : hue > .08 ? [.75,.12,.9] : [.03,.85,.75];
  for (let c = 0; c < 3; c++) Emi[v*3+c] = gc[c]*Glow[v]*1.1;
}

// ---------- scenery scatter ----------
const inst = {}, lights = [];
const quat = d => { const [x,y,z] = d; if (y < -.9999) return [1,0,0,0]; const q = [z, 0, -x, 1+y], l = Math.hypot(...q); return q.map(a => a/l); };
const spin = (q, a) => { const s = Math.sin(a/2), c = Math.cos(a/2), [x,y,z,w] = q; return [x*c - z*s, y*c + w*s, z*c + x*s, w*c - y*s]; };
function add(kind, zone, p, dir, scl, col) { const s = Array.isArray(scl) ? scl : [scl,scl,scl]; (inst[kind+':'+zone] ??= []).push(...p, ...spin(quat(norm(dir)), R()*6.283), ...s, ...col, R()); }
function scatter(zone, count, gap, ok, fn) {
  const got = []; for (let k = 0; k < count*300 && got.length < count; k++) { const v = R()*nv|0; if (Zone[v] !== zone) continue; const p = P[v], n = Nrm[v];
    if (!ok(p, n) || got.some(q => Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]) < gap)) continue; got.push(p); fn(p, n, v); } return got; }
const jit = (n, a) => [n[0]+(R()-.5)*a, n[1]+(R()-.5)*a, n[2]+(R()-.5)*a], off = (p, n, d) => p.map((x, i) => x+n[i]*d);
const pick = a => a[R()*a.length|0], open = n => n[1] > .6;
scatter(0, 420, .7, (p,n) => open(n) && p[1] < -6, p => add('grass', 0, p, jit([0,1,0],.3), .7+R()*1.3, [.10+R()*.14,.36+R()*.2,.10]));
scatter(5, 260, .8, (p,n) => open(n) && p[2] < 100, p => add('grass', 5, p, jit([0,1,0],.3), .6+R()*1.2, pick([[.35,.26,.08],[.12,.36,.2],[.36,.16,.28]])));
scatter(4, 110, 1.2, (p,n) => open(n) && Math.abs(p[0]-72) > 10, p => add('grass', 4, p, jit([0,1,0],.3), .5+R(), [.12,.30,.16]));
const CC = [[.95,.28,.22],[.98,.55,.16],[.85,.22,.55],[.55,.25,.75],[.95,.82,.35]];
scatter(5, 190, 1.0, (p,n) => n[1] > -.1 && p[2] < 100 && p[1] < -20, (p,n) => add('coral', 5, off(p,n,-.12), jit(n,.4), .6+R()*1.5, pick(CC)));
scatter(5, 120, 1.3, (p,n) => n[1] > -.4 && n[1] < .8 && p[2] < 100, (p,n) => add('fan', 5, off(p,n,-.1), jit(n,.3), .8+R()*1.7, pick(CC)));
scatter(0, 40, 1.8, (p,n) => n[1] > .1 && p[1] < -8, (p,n) => add('coral', 0, off(p,n,-.12), jit(n,.4), .4+R()*.7, pick(CC)));
scatter(0, 80, .8, (p,n) => p[1] > -4.5 && p[1] < -.3 && n[1] < .4, (p,n) => add('root', 0, off(p,n,-.1), [n[0]*.15,-1,n[2]*.15], [1,2.5+R()*6,1], [.30,.20,.11]));
// crystals: clusters that light the vault, plus giant beams across it
const XC = [[.35,.75,1],[.62,.35,1],[1,.38,.78],[.45,.95,.95]];
scatter(2, 135, 1.6, (p,n) => true, (p,n) => { const c = XC[(noise(p[0]*.09,p[1]*.09,p[2]*.09)*2.2+2)|0] || XC[0], s = .5+R()*R()*2.2, k = 4+R()*6|0;
  for (let i = 0; i < k; i++) { const d = norm(jit(n, i ? 1.5 : .3)), l = s*(i ? .4+R()*.8 : 1.5), w = l*(.09+R()*.07); add('crystal', 2, off(p,n,-.25), d, [w,l,w], c.map(x => x*(.85+R()*.3))); }
  lights.push({ p: off(p,n,.8+s*.6), c: c.map(x => x*s*1.9), r: 15 }); });
{ let k = 0; for (let t = 0; t < 4000 && k < 20; t++) { const v = R()*nv|0; if (Zone[v] !== 2) continue; const p = P[v], d = norm(jit(Nrm[v], 1)); let l = 7+R()*10, ok = true;
  const h = march(off(p,d,1), d, l, density); if (h > 0) l = h+2; if (l < 5) continue;
  for (let s = 0; s < l; s += .5) { const q = off(p,d,s); if (routeDist(q[0],q[2],q[1]) < 3) { ok = false; break; } } if (!ok) continue;
  const w = .32+R()*.5; add('crystal', 2, off(p,d,-.8), d, [w,l+.8,w], pick([[.30,.68,1],[.55,.34,1],[.95,.45,.85]])); lights.push({ p: off(p,d,l*.5), c: [.9,1.4,2.2], r: 14 }); k++; } }
scatter(1, 22, 4, (p,n) => n[1] < .8 && p[1] < -22, (p,n) => { for (let i = 0; i < 6; i++) { const l = .4+R()*1.1; add('crystal', 1, off(p,n,-.15), jit(n,1.4), [l*.13,l,l*.13], [1,.62,.28]); } lights.push({ p: off(p,n,1.2), c: [3.2,1.7,.6], r: 14 }); });
// the living dark
const BC = [[.05,.95,.8],[.1,.6,1],[.85,.2,.95],[.3,1,.35]];
scatter(3, 420, .75, (p,n) => n[1] > .25, (p,n) => { const c = BC[clamp((noise(p[0]*.08,1,p[2]*.08)*3+2)|0,0,3)], s = .45+R()*R()*1.9; add('polyp', 3, off(p,n,-.05), jit([n[0]*.5,1,n[2]*.5],.5), s, c); if (s > .9) lights.push({ p: off(p,n,s*1.1), c: c.map(x => x*s*1.3), r: 11 }); });
scatter(3, 170, 1.1, (p,n) => n[1] < -.4, (p,n) => { const c = pick([BC[0],BC[1],BC[1],BC[2]]); add('strand', 3, off(p,n,-.05), [0,-1,0], [1,1.2+R()*4.2,1], c); if (R() < .3) lights.push({ p: off(p,[0,-1,0],1.6), c: c.map(x => x*.9), r: 10 }); });
scatter(3, 1900, .12, (p,n) => n[1] < -.1, (p,n) => add('star', 3, off(p,n,.12), n, .5+R()*R()*1.6, pick([[.25,.75,1],[.35,.95,.9],[.5,.6,1]])));
scatter(2, 260, .3, (p,n) => n[1] < 0, (p,n) => add('star', 2, off(p,n,.12), n, .4+R()*.8, [.8,.65,1]));
scatter(4, 45, 1.5, (p,n) => n[1] > .4 && Math.abs(p[0]-72) > 11, (p,n) => add('polyp', 4, p, jit([0,1,0],.4), .3+R()*.6, [.2,.7,1]));
scatter(4, 80, 1, (p,n) => n[1] < -.3, (p,n) => add('root', 4, off(p,n,-.1), [0,-1,0], [1,1.5+R()*4,1], [.22,.25,.16]));
for (let i = 0; i < 6; i++) { const a = i/6*6.283; lights.push({ p: [72+Math.cos(a)*4.6, -46+Math.sin(a)*4.6, 22], c: [.5,1.7,1.9], r: 14 }); }

// hidden pearls: two per chamber, tucked away from the route
const pearls = []; for (let z = 0; z < 6; z++) { const cand = []; for (let k = 0; k < 20000 && cand.length < 60; k++) { const v = R()*nv|0; if (Zone[v] !== z) continue; const p = off(P[v],Nrm[v],1);
    if (p[1] > -4 || p[2] > 82 || sample(...p) < .7 || (z === 4 && Math.abs(p[0]-72) < 10)) continue; const d = routeDist(p[0],p[2]); if (d > 6) cand.push([d + 4*(1-sample(...p.map((x,i)=>x+Nrm[v][i]))), p]); }
  cand.sort((a,b) => b[0]-a[0]); const a = cand[0][1]; pearls.push(a); pearls.push(cand.map(c => c[1]).sort((p,q) => Math.hypot(...q.map((x,i)=>x-a[i])) - Math.hypot(...p.map((x,i)=>x-a[i])))[0]); }
for (const p of pearls) lights.push({ p, c: [1.4,1.1,.6], r: 7 });
log('scenery', Object.entries(inst).map(([k,v]) => k+'='+v.length/14).join(' '), 'lights', lights.length);

// ---------- lighting ----------
const AB = [.075,.022,.016], SKY = [1.25,2.3,2.8], SUNC = [5.2,4.9,4.1];
const sky = (d, y) => { const w = d[1] > .62 ? 1 : .22; return [SKY[0]*w, SKY[1]*w, SKY[2]*w]; };
const sea = d => { const t = sstep(-.7,.9,d[1]); return [lerp(.01,.30,t), lerp(.12,1.15,t), lerp(.34,1.75,t)]; };
const OUT = {};                                      // trace: 0 = rock, 1 = surface, 2 = open sea
function trace(x, y, z, d, max) { let t = .35; while (t < max) { const X = x+d[0]*t, Y = y+d[1]*t, Z = z+d[2]*t;
    if (Y > 0) { OUT.t = t; return 1; } if (Z > GRID.max[2]-1) { OUT.t = t; return 2; }
    const f = sample(X,Y,Z); if (f < .03) { OUT.t = t; OUT.x = X; OUT.y = Y; OUT.z = Z; return 0; } t += clamp(f*.65,.18,4); } OUT.t = max; OUT.x = x+d[0]*max; OUT.y = y+d[1]*max; OUT.z = z+d[2]*max; return 0; }
const sunAt = (x,y,z) => { let s = 0; for (let i = 0; i < 4; i++) { const d = norm([SUN[0]+(i&1?.03:-.03), SUN[1], SUN[2]+(i&2?.03:-.03)]); if (trace(x,y,z,d,95) === 1) s += .25; } return s; };
const sunFall = y => Math.exp(y*.018);
const dirs = []; for (let i = 0; i < 512; i++) { const y = 1-2*(i+.5)/512, r = Math.sqrt(1-y*y), a = i*2.39996; dirs.push([Math.cos(a)*r, y, Math.sin(a)*r]); }
const CN = [0,1,2].map(i => Math.ceil(GRID.max[i]-GRID.min[i])+1), Rad = new Float32Array(CN[0]*CN[1]*CN[2]*3), Cnt = new Float32Array(CN[0]*CN[1]*CN[2]);
const cell = (x,y,z) => clamp(Math.round(x-GRID.min[0]),1,CN[0]-2) + clamp(Math.round(y-GRID.min[1]),1,CN[1]-2)*CN[0] + clamp(Math.round(z-GRID.min[2]),1,CN[2]-2)*CN[0]*CN[1];
const radAt = (x,y,z,o) => { let c = cell(x,y,z); if (!Cnt[c]) for (const d of [1,-1,CN[0],-CN[0],CN[0]*CN[1],-CN[0]*CN[1]]) if (Cnt[c+d]) { c += d; break; } const n = Cnt[c] || 1; o[0] = Rad[c*3]/n; o[1] = Rad[c*3+1]/n; o[2] = Rad[c*3+2]/n; };
function deposit(E) { Rad.fill(0); Cnt.fill(0); for (let v = 0; v < nv; v++) { const c = cell(...P[v]); Cnt[c]++; for (let k = 0; k < 3; k++) Rad[c*3+k] += Alb[v*3+k]*E[v*3+k]/Math.PI*1.35 + Emi[v*3+k]; } }
const Sun = new Float32Array(nv), Loc = new Float32Array(nv*3), Dir = new Float32Array(nv*3), AO = new Float32Array(nv);
for (let v = 0; v < nv; v++) { const p = P[v], n = Nrm[v], q = off(p,n,.25);
  Sun[v] = sunAt(...q); const nl = Math.max(0, n[0]*SUN[0]+n[1]*SUN[1]+n[2]*SUN[2])*Sun[v]*sunFall(p[1]);
  for (const l of lights) { const dx = l.p[0]-q[0], dy = l.p[1]-q[1], dz = l.p[2]-q[2], d2 = dx*dx+dy*dy+dz*dz; if (d2 > l.r*l.r) continue; const d = Math.sqrt(d2), c = (n[0]*dx+n[1]*dy+n[2]*dz)/d*.7+.3; if (c <= 0) continue;
    if (d > 1.5 && (trace(...q,[dx/d,dy/d,dz/d],d-.6) === 0 && OUT.t < d-.7)) continue; const w = c/(1+d2*.5)*(1-d/l.r)**2*(1); for (let k = 0; k < 3; k++) Loc[v*3+k] += l.c[k]*w; }
  let a = 0; for (const [s,w] of [[.4,.3],[1,.3],[2.2,.25],[4.5,.15]]) a += w*clamp(sample(p[0]+n[0]*s,p[1]+n[1]*s,p[2]+n[2]*s)/s*1.15); AO[v] = a;
  for (let k = 0; k < 3; k++) Dir[v*3+k] = Loc[v*3+k] + SUNC[k]*nl; }
log('direct light'); deposit(Dir);
let Ind = new Float32Array(nv*3); const o3 = [0,0,0];
function gather(x,y,z,n,rays,res) { let w = 0; res[0]=res[1]=res[2]=0; const s0 = R()*512|0, st = 512/rays*(n?.5:1); for (let i = 0; i < 512; i += st) { const d = dirs[(s0+i*1)&511|0], c = n ? n[0]*d[0]+n[1]*d[1]+n[2]*d[2] : 1; if (c <= .02) continue;
    const h = trace(x,y,z,d,60); let L; if (h === 1) L = sky(d,y); else if (h === 2) L = sea(d); else { radAt(OUT.x,OUT.y,OUT.z,o3); L = o3; }
    for (let k = 0; k < 3; k++) res[k] += L[k]*Math.exp(-AB[k]*OUT.t)*c; w += c; } for (let k = 0; k < 3; k++) res[k] = res[k]/(w||1)*(n?Math.PI:1); }
const g = [0,0,0];
for (let b = 0; b < 2; b++) { const E = new Float32Array(nv*3); for (let v = 0; v < nv; v++) { const q = off(P[v],Nrm[v],.2); gather(...q,Nrm[v],b ? RAYS : RAYS>>1,g); for (let k = 0; k < 3; k++) E[v*3+k] = g[k]; }
  Ind = E; const S = Ind.map((x,i) => x+Dir[i]); deposit(S); log('bounce', b+1); }
const fillAt = p => { const w = zoneWeights(p); return [0,1,2].map(k => ZONES.reduce((s,z,i) => s+w[i]*z.fill[k],0)); };
for (let v = 0; v < nv; v++) { const f = fillAt(P[v]), u = .55+.45*Nrm[v][1]; for (let k = 0; k < 3; k++) Ind[v*3+k] += f[k]*(.6+u)*(.3+.7*AO[v])*2.2; }
// denoise along mesh edges
const Lgt = Ind.map((x,i) => x+Loc[i]); for (let it = 0; it < 2; it++) { const s = Lgt.slice(), c = new Float32Array(nv).fill(1); for (const q of quads) for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e+1)&3]; for (let k = 0; k < 3; k++) { s[a*3+k] += Lgt[b*3+k]; s[b*3+k] += Lgt[a*3+k]; } c[a]++; c[b]++; } for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) Lgt[v*3+k] = s[v*3+k]/c[v]; }

// ---------- light volume: what the water itself glows with ----------
const VH = 3, VN = [0,1,2].map(i => Math.ceil((GRID.max[i]-GRID.min[i])/VH)+1), VT = VN[0]*VN[1]*VN[2], Vol = new Float32Array(VT*4), Has = new Uint8Array(VT);
for (let k = 0; k < VN[2]; k++) for (let j = 0; j < VN[1]; j++) for (let i = 0; i < VN[0]; i++) { const o = i+j*VN[0]+k*VN[0]*VN[1], c = [GRID.min[0]+i*VH, Math.min(GRID.min[1]+j*VH,-.6), GRID.min[2]+k*VH]; const acc = [0,0,0,0]; let n = 0;
  for (let s = 0; s < 6; s++) { const p = s ? c.map(x => x+(R()-.5)*VH*.9) : c; p[1] = Math.min(p[1],-.4); if (sample(...p) < .3) continue; n++; gather(...p,null,64,g); const sv = sunAt(...p); acc[3] += sv; const fl = fillAt(p);
    for (const l of lights) { const d = Math.hypot(l.p[0]-p[0],l.p[1]-p[1],l.p[2]-p[2]); if (d < l.r) for (let q = 0; q < 3; q++) g[q] += l.c[q]*.13/(1+d*d*.35)*(1-d/l.r)**2; }
    for (let q = 0; q < 3; q++) acc[q] += g[q] + fl[q]*.8 + SUNC[q]*sv*sunFall(p[1])*[.03,.055,.06][q]; }
  if (n) { Has[o] = 1; for (let q = 0; q < 4; q++) Vol[o*4+q] = acc[q]/n; } }
for (let it = 0; it < 4; it++) { const h = Has.slice(); for (let o = 0; o < VT; o++) if (!Has[o]) { let n = 0; const a = [0,0,0,0]; for (const d of [1,-1,VN[0],-VN[0],VN[0]*VN[1],-VN[0]*VN[1]]) if (Has[o+d]) { n++; for (let q = 0; q < 4; q++) a[q] += Vol[(o+d)*4+q]; } if (n) { h[o] = 1; for (let q = 0; q < 4; q++) Vol[o*4+q] = a[q]/n; } } Has.set(h); }
log('light volume', VN.join('x'));

// ---------- pack ----------
const enc = x => Math.round(255*Math.sqrt(clamp(x/LIGHT_SCALE))), sn = x => Math.round(clamp(x,-1,1)*127), parts = [], head = { chunks: [], inst: {}, pearls, vol: { n: VN, h: VH }, sdf: { n: CN } }; let at = 0;
const put = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4-b.length%4)%4, o = at; parts.push(b, Buffer.alloc(pad)); at += b.length+pad; return o; };
const CH = 18, groups = new Map(); for (const q of quads) { const p = P[q[0]], key = [0,1,2].map(i => (p[i]-GRID.min[i])/CH|0).join(); (groups.get(key) || groups.set(key,[]).get(key)).push(q); }
for (const qs of groups.values()) { const map = new Map(), idx = new Uint16Array(qs.length*6), vs = []; let n = 0; const id = v => { let i = map.get(v); if (i === undefined) { map.set(v, i = vs.length); vs.push(v); } return i; };
  for (const q of qs) { const [a,b,c,d] = q, l = (i,j) => Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1],P[i][2]-P[j][2]); for (const v of l(a,c) < l(b,d) ? [a,b,c,a,c,d] : [a,b,d,b,c,d]) idx[n++] = id(v); }
  if (vs.length > 65535) throw Error('chunk too big'); const lo = [1e9,1e9,1e9], hi = [-1e9,-1e9,-1e9]; for (const v of vs) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i],P[v][i]); hi[i] = Math.max(hi[i],P[v][i]); }
  const pos = new Uint16Array(vs.length*4), nr = new Int8Array(vs.length*4), al = new Uint8Array(vs.length*4), li = new Uint8Array(vs.length*4), sz = Math.max(...hi.map((h,i) => h-lo[i]));
  vs.forEach((v,i) => { for (let k = 0; k < 3; k++) { pos[i*4+k] = Math.round((P[v][k]-lo[k])/sz*65535); nr[i*4+k] = sn(Nrm[v][k]); al[i*4+k] = Math.round(255*clamp(Alb[v*3+k])); li[i*4+k] = enc(Lgt[v*3+k]); } pos[i*4+3] = Math.round(65535*Glow[v]); nr[i*4+3] = sn(AO[v]); al[i*4+3] = Math.round(255*Sun[v]); li[i*4+3] = Zone[v]; });
  head.chunks.push({ lo, sz, hi, nv: vs.length, ni: n, pos: put(pos), nrm: put(nr), alb: put(al), lit: put(li), idx: put(idx) }); }
for (const [k,v] of Object.entries(inst)) head.inst[k] = { n: v.length/14, at: put(new Float32Array(v)) };
{ const a = new Uint8Array(VT*4); for (let i = 0; i < VT*4; i++) a[i] = i%4 === 3 ? Math.round(255*clamp(Vol[i])) : enc(Vol[i]); head.vol.at = put(a); }
{ const a = new Int8Array(CN[0]*CN[1]*CN[2]); let i = 0; for (let z = 0; z < CN[2]; z++) for (let y = 0; y < CN[1]; y++) for (let x = 0; x < CN[0]; x++) a[i++] = clamp(Math.round(sample(GRID.min[0]+x,GRID.min[1]+y,GRID.min[2]+z)*12),-127,127); head.sdf.at = put(a); }
// visibility: which chunks can be seen from each 8 m block of water (widened by one block so nothing pops)
{ const VC = 8, C = [0,1,2].map(i => Math.ceil((GRID.max[i]-GRID.min[i])/VC)), nc = head.chunks.length, S = Math.ceil(nc/8), raw = new Uint8Array(C[0]*C[1]*C[2]*S), wet = new Uint8Array(C[0]*C[1]*C[2]), ids = new Map([...groups.keys()].map((k,i) => [k,i]));
  const at3 = (i,j,k) => i+j*C[0]+k*C[0]*C[1];
  for (let k = 0; k < C[2]; k++) for (let j = 0; j < C[1]; j++) for (let i = 0; i < C[0]; i++) { const o = at3(i,j,k); for (let s = 0, n = 0; s < 60 && n < 10; s++) { const p = [GRID.min[0]+(i+R())*VC, Math.min(-.4,GRID.min[1]+(j+R())*VC), GRID.min[2]+(k+R())*VC]; if (sample(...p) < .4) continue; n++; wet[o] = 1;
    for (const d of dirs) { const e = norm(jit(d,.09)), h = trace(...p,e,100), X = p[0]+e[0]*OUT.t, Y = p[1]+e[1]*OUT.t, Z = p[2]+e[2]*OUT.t; if (h === 0 && OUT.t >= 100) continue; for (let q = 0; q < 8; q++) { const c = ids.get([X+(q&1?.8:-.8)-GRID.min[0], Y+(q&2?.8:-.8)-GRID.min[1], Z+(q&4?.8:-.8)-GRID.min[2]].map(v => v/CH|0).join()); if (c !== undefined) raw[o*S+(c>>3)] |= 1<<(c&7); } } } }
  const out = new Uint8Array(raw.length); for (let k = 0; k < C[2]; k++) for (let j = 0; j < C[1]; j++) for (let i = 0; i < C[0]; i++) { const o = at3(i,j,k); for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const I = i+a, J = j+b, K = k+c; if (I < 0 || J < 0 || K < 0 || I >= C[0] || J >= C[1] || K >= C[2]) continue; const q = at3(I,J,K); for (let s = 0; s < S; s++) out[o*S+s] |= raw[q*S+s]; } }
  head.pvs = { n: C, c: VC, s: S, at: put(out) }; log('visibility'); }
let j = JSON.stringify(head); while (Buffer.byteLength(j)%4) j += ' '; const len = Buffer.alloc(4); len.writeUInt32LE(Buffer.byteLength(j));
const out = gzipSync(Buffer.concat([len, Buffer.from(j), ...parts]), { level: 9 }); writeFileSync(new URL('../assets/' + (process.argv[4] || 'cave.dat'), import.meta.url), out);
log('wrote assets/' + (process.argv[4] || 'cave.dat'), (out.length/1e6).toFixed(1)+' MB', head.chunks.length, 'chunks');
