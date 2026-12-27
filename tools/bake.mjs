// Offline baker: carves the cave from a density field, meshes it, path-traces its lighting,
// scatters the scenery, and packs everything into assets/cave.dat (gzip).
//   node tools/bake.mjs [cellSize=0.45] [rays=64] [file=cave.dat]
// With CAVES=1 it also digs the hidden caves (see SECRET in src/world.js). Everything else is planted first, on the
// undisturbed rock, so the rest of the game comes out the same.
import { writeFileSync, readFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { SUN, GRID, ZONES, ROUTE, SHAFTS, TEMPLE, COVE, LIGHT_SCALE, CAVES, SECRET, SHIP, shipPoint, shipLocal, inSecretBox, tubeDepth, norm, surfacePoint, zoneWeights, rng } from '../src/world.js';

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
const chimneys = SHAFTS.filter(s => s.zone).map(s => { const p = surfacePoint(s); return { a: s.at.map((v, i) => i === 1 ? v + 12 : v + SUN[i] * 12), b: p.map((v, i) => v + SUN[i] * 15), r: s.r }; });
const inCove = (x, z) => Math.hypot((x-COVE.x)/25, (z-88)/17);
function cove(x, y, z) {                             // deep sunlit basin, a rock shelf at the waterline, hollows for tide pools
  const n = 2*noise(x*.12, 4, z*.12) + .7*noise(x*.35, 8, z*.35), shelf = .26 + .22*noise(x*.3, 1, z*.3);
  let f = smin((1 - Math.hypot((x-COVE.x)/14, (z-91)/12.5))*12 + n, y + 20, 3);
  f = smax(f, smin((1 - inCove(x, z))*17 + n, y - shelf, 1), .8);
  for (const [px, pz, r] of COVE.pools) { const dep = .8, cy = .3 + (r*r - dep*dep)/(2*dep), R0 = cy - .3 + dep; if (y < 1.2) f = smax(f, R0 - Math.hypot(x-px, y-cy, z-pz), .35); }
  return smax(f, Math.min(z - 101 + n*1.4, y + 50), 3);
}
function base(x, y, z) {
  let f = -1e3; if (z > 55) f = cove(x, y, z);
  for (const o of ZONES) if (o.carve !== false && Math.abs(x-o.c[0]) < o.r[0]+14 && Math.abs(z-o.c[2]) < o.r[2]+14)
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
  for (const o of ZONES) if (o.carve !== false && Math.hypot(x-o.c[0], z-o.c[2]) < Math.max(o.r[0], o.r[2])*1.15) fl = Math.min(fl, Math.abs(y - o.floor));
  n *= lerp(.22, 1, sstep(1, 5, fl));
  if (z > 60 && y > -5) n *= lerp(1, lerp(.05, 1, sstep(.9, 4, Math.abs(y-.2))), sstep(1.4, 1.02, inCove(x, z)));
  return f0 + n;
}
let digging = false;                                 // on only once everything else has been planted
function secret(x, y, z) {                           // the hidden caves: smooth-walled passages, rougher rooms
  if (x < -24 || x > 26 || z < 44 || z > 98 || y > 8) return -1e3;
  const S = SECRET, p = [x,y,z], room = 1.3*noise(x*.16,y*.16,z*.16+50) + .55*ridge(x*.33,y*.3,z*.33+50) + .2*noise(x*.95,y*.95,z*.95), n = .22*noise(x*.4,y*.4,z*.4+50) + .1*noise(x*1.2,y*1.2,z*1.2);
  const calm = (h, floor) => lerp(.15, 1, sstep(.6, 3.5, Math.abs(h-floor)));
  let f = Math.max(tubeDepth(p,S.squeeze), tubeDepth(p,S.slide)) + n;
  for (const o of [S.grotto, S.cavern]) f = smax(f, smin(ellipsoid(x,y,z,o.c,o.r), y - o.floor + .7*noise(x*.13,9,z*.13), 2) + room*calm(y,o.floor)*(o === S.grotto ? .6*lerp(.25,1,sstep(.3,2,Math.abs(y))) : 1), 1.2);
  return smax(f, tubeDepth(p,S.drop) + n*1.6, 1.4);
}
const density = (x, y, z) => { const f = density0(x, y, z); return digging ? smax(f, secret(x, y, z), .5) : f; };
function density0(x, y, z) {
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
for (const [x, z, r, h] of [[7,103,3.4,27],[61,104,2.8,25],[66,101,3.6,30],[3,100,2.6,24]]) cones.push({ p: [x,-20,z], len: h, r: r*1.5, s: x, m: h+4 });   // sea stacks
log('rock features', cones.length);

// ---------- voxel grid ----------
const N = [0,1,2].map(i => Math.ceil((GRID.max[i]-GRID.min[i])/H) + 1), [NX, NY, NZ] = N, SX = 1, SY = NX, SZ = NX*NY;
const F = new Float32Array(NX*NY*NZ).fill(-2), B = 8;
function fill() { for (let bz = 0; bz < NZ; bz += B) for (let by = 0; by < NY; by += B) for (let bx = 0; bx < NX; bx += B) {
  const at = [GRID.min[0]+(bx+4)*H, GRID.min[1]+(by+4)*H, GRID.min[2]+(bz+4)*H]; if (digging ? secret(...at) < -(H*7 + 2.5) : base(...at) < -(H*7 + 4.5)) continue;   // the dig only reworks its own blocks
  for (let k = bz; k < Math.min(bz+B, NZ); k++) for (let j = by; j < Math.min(by+B, NY); j++) for (let i = bx; i < Math.min(bx+B, NX); i++)
    F[i + j*SY + k*SZ] = density(GRID.min[0]+i*H, GRID.min[1]+j*H, GRID.min[2]+k*H);
} }
fill();
log('voxels', N.join('x'));
// Rocks that hang in the water, joined to nothing: everything not reached from the biggest mass of rock is turned into water.
// Called after planting, so that removing them moves nothing else. Returns how much was removed; gone(p): was there a loose rock at p?
let loose = new Set(); const gone = p => { const q = p.map((x,i) => Math.round((x-GRID.min[i])/H)); for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (loose.has(q[0]+a + (q[1]+b)*SY + (q[2]+c)*SZ)) return true; return false; };
function clearFloating() {
  const id = new Int32Array(NX*NY*NZ), sizes = [0], where = [null], stack = new Int32Array(NX*NY*NZ); let n = 0;
  for (let o = 0; o < F.length; o++) { if (F[o] > 0 || id[o]) continue; id[o] = ++n; let top = 0, size = 0; const mid = [0,0,0]; stack[top++] = o;
    while (top) { const c = stack[--top], x = c%NX, y = (c/NX|0)%NY, z = c/SZ|0; size++; mid[0] += x; mid[1] += y; mid[2] += z;
      if (x > 0 && !id[c-1] && F[c-1] <= 0) { id[c-1] = n; stack[top++] = c-1; } if (x < NX-1 && !id[c+1] && F[c+1] <= 0) { id[c+1] = n; stack[top++] = c+1; }
      if (y > 0 && !id[c-SY] && F[c-SY] <= 0) { id[c-SY] = n; stack[top++] = c-SY; } if (y < NY-1 && !id[c+SY] && F[c+SY] <= 0) { id[c+SY] = n; stack[top++] = c+SY; }
      if (z > 0 && !id[c-SZ] && F[c-SZ] <= 0) { id[c-SZ] = n; stack[top++] = c-SZ; } if (z < NZ-1 && !id[c+SZ] && F[c+SZ] <= 0) { id[c+SZ] = n; stack[top++] = c+SZ; } }
    sizes.push(size); where.push(mid.map((m,i) => +(GRID.min[i]+m/size*H).toFixed(1))); }
  let main = 1; for (let i = 2; i <= n; i++) if (sizes[i] > sizes[main]) main = i;
  loose = new Set(); for (let o = 0; o < F.length; o++) if (id[o] && id[o] !== main) { loose.add(o); F[o] = Math.max(.05, Math.min(H, -F[o])); }
  for (const o of loose) { let m = 9; for (const d of [1,-1,SY,-SY,SZ,-SZ]) if (id[o+d] === main) m = .05; if (m > 1) F[o] = H; }
  log('floating rocks removed', n-1, where.map((w,i) => i && i !== main ? `[${w}] ${(sizes[i]*H**3).toFixed(1)}m3` : '').filter(Boolean).join(' ')); return loose.size;
}
function sample(x, y, z) {
  x = clamp((x-GRID.min[0])/H, 0, NX-1.001); y = clamp((y-GRID.min[1])/H, 0, NY-1.001); z = clamp((z-GRID.min[2])/H, 0, NZ-1.001);
  const i = x|0, j = y|0, k = z|0, o = i + j*SY + k*SZ; x -= i; y -= j; z -= k;
  return lerp(lerp(lerp(F[o],F[o+1],x), lerp(F[o+SY],F[o+SY+1],x), y), lerp(lerp(F[o+SZ],F[o+SZ+1],x), lerp(F[o+SZ+SY],F[o+SZ+SY+1],x), y), z);
}

// ---------- surface nets ----------
let P, Nrm, quads;
function mesh() { const VI = new Int32Array(NX*NY*NZ).fill(-1); P = []; Nrm = []; quads = [];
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
for (let k = 1; k < NZ-1; k++) for (let j = 1; j < NY-1; j++) for (let i = 1; i < NX-1; i++) {
  const o = i + j*SY + k*SZ, a = F[o] > 0;
  for (const [d, u, v] of [[SX,SY,SZ],[SY,SZ,SX],[SZ,SX,SY]]) if (a !== F[o+d] > 0) {
    const q = [VI[o-u-v], VI[o-v], VI[o], VI[o-u]]; if (q.some(x => x < 0)) continue; quads.push(a ? q.reverse() : q); }
}
log('mesh', P.length, 'verts', quads.length*2, 'tris'); }
mesh();

// ---------- rock colour ----------
const PAL = [[[.74,.68,.54],[.42,.40,.31]], [[.80,.66,.49],[.50,.30,.18]], [[.34,.27,.44],[.15,.12,.24]], [[.17,.24,.29],[.10,.10,.19]], [[.66,.58,.43],[.31,.35,.33]], [[.56,.47,.45],[.27,.26,.35]], [[.70,.61,.48],[.38,.34,.31]], [[.40,.42,.52],[.18,.20,.31]], [[.58,.52,.46],[.26,.29,.35]]];
let nv, Alb, Emi, Glow, Zone;
function paint() { nv = P.length; Alb = new Float32Array(nv*3); Emi = new Float32Array(nv*3); Glow = new Float32Array(nv); Zone = new Uint8Array(nv);
for (let v = 0; v < nv; v++) {
  const [x,y,z] = P[v], n = Nrm[v], w = zoneWeights(P[v], !digging); let bi = 0; w.forEach((q, i) => { if (q > w[bi]) bi = i; }); Zone[v] = bi;
  const band = .5 + .5*Math.sin(y*2.3 + 5*noise(x*.08,y*.12,z*.08)), t = clamp(.5 + 1.1*noise(x*.16,y*.22,z*.16) + .28*(band-.5) + .4*noise(x*.7,y*.7,z*.7));
  const sand = sstep(.72,.92,n[1]) * sstep(4.5,1.5,Math.abs(y - ZONES[bi].floor)), alg = Math.max(w[0], y > .8 ? .9*(w[5]+w[6]) : 0)*(y > .6 ? 1.35 : 1)*sstep(.1,.8,n[1]+.4*noise(x*.4,y*.4,z*.4))*sstep(-20,-4,y);
  const cor = (y < -.5 ? w[5]+w[6] : 0)*sstep(.15,.4,noise(x*.35,y*.35,z*.35+40)), rust = w[1]*sstep(.12,.45,noise(x*.3,y*.06,z*.3+11));
  const sc = [[.84,.78,.63],[.80,.70,.55],[.42,.35,.52],[.20,.24,.31],[.74,.67,.52],[.80,.75,.66],[.80,.71,.56],[.50,.52,.60],[.76,.70,.58]][bi], cc = noise(x*.13,5,z*.13) > 0 ? [.62,.24,.34] : [.60,.40,.20];
  for (let c = 0; c < 3; c++) { let a = 0; for (let i = 0; i < w.length; i++) a += w[i]*lerp(PAL[i][1][c], PAL[i][0][c], t);
    a = lerp(a, [.24,.38,.13][c], alg*.65); a = lerp(a, [.55,.24,.10][c], rust*.6); a = lerp(a, cc[c], cor*.7); Alb[v*3+c] = lerp(a, sc[c]*(.9+.15*t), sand*(bi === 6 ? .35 : .9)); }
  if (y > -1 && y < .24 && z > 70) for (const q of COVE.pools) { const e = Math.hypot(x-q[0],z-q[1])/q[2]; if (e < 1.15) { const k = (1-sstep(.9,1.15,e))*sstep(.24,.1,y)*(.55+.4*noise(x*2,7,z*2)), h = noise(x*1.9,3,z*1.9); for (let c = 0; c < 3; c++) Alb[v*3+c] = lerp(Alb[v*3+c], h > .1 ? [.50,.22,.30][c] : [.20,.25,.17][c], k); } }
  const vein = sstep(.80,.97,ridge(x*.17,y*.17,z*.17+60)) * sstep(-.1,.25,noise(x*.1+30,y*.1,z*.1));
  Glow[v] = clamp(w[3]*vein) * (1 - sand*.7);
  const hue = noise(x*.045,y*.045,z*.045+80), gc = bi === 2 ? [.55,.25,1] : hue > .08 ? [.75,.12,.9] : [.03,.85,.75];
  for (let c = 0; c < 3; c++) Emi[v*3+c] = gc[c]*Glow[v]*1.1;
} }
paint();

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
scatter(0, 380, .8, (p,n) => open(n) && p[1] < -6, p => add('grass', 0, p, jit([0,1,0],.12), .8+R()*1.2, [.16+R()*.14,.46+R()*.2,.14]));
scatter(5, 150, 1.0, (p,n) => open(n) && p[2] < 100, p => add('grass', 5, p, jit([0,1,0],.12), .6+R()*.9, pick([[.45,.42,.14],[.18,.46,.24]])));
scatter(4, 100, 1.2, (p,n) => open(n) && Math.abs(p[0]-72) > 10, p => add('grass', 4, p, jit([0,1,0],.12), .6+R()*.9, [.16,.38,.20]));
const CC = [[1,.42,.36],[1,.66,.28],[.95,.40,.68],[.68,.45,.95],[1,.88,.45],[.40,.80,.72]];
const patch = p => CC[Math.abs(Math.round(noise(p[0]*.16,p[1]*.16,p[2]*.16+5)*9 + R()*1.6)) % 6], reef = (p, n) => p[1] < -1.2 && p[2] < 103 && noise(p[0]*.13,p[1]*.13,p[2]*.13+33) > (RF > 1 ? .02 : -.02);
const RF = +(process.argv[2] ?? .45) > .6 ? 1.2 : 2.2;   // the Quest 2 version gets a thinner reef
// This older, evenly spread reef is no longer kept (names starting with ~ are dropped below). It still runs so the random numbers, and with them the rest of the cave, stay the same.
for (const [z, k] of [[5, RF], [6, RF*1.1]]) {
  scatter(z, 120*k|0, .7, (p,n) => n[1] > .1 && reef(p,n), (p,n) => add('~coral', z, off(p,n,-.12), [n[0]*.4,1,n[2]*.4], .7+R()*1.1, patch(p)));
  scatter(z, 75*k|0, 1.0, (p,n) => n[1] > .0 && reef(p,n), (p,n) => add('~plate', z, off(p,n,-.1), [n[0]*.3,1,n[2]*.3], .7+R()*1.3, patch(p)));
  scatter(z, 80*k|0, .8, (p,n) => n[1] > .3 && reef(p,n), (p,n) => { const s = .35+R()*R()*1.1; add('~brain', z, off(p,n,-.08), n, [s,s*(.7+R()*.25),s], patch(p)); });
  scatter(z, 60*k|0, .9, (p,n) => n[1] > .2 && reef(p,n), (p,n) => add('~tubes', z, off(p,n,-.1), [n[0]*.4,1,n[2]*.4], .6+R()*.9, patch(p)));
  scatter(z, 45*k|0, 1.1, (p,n) => n[1] > -.3 && n[1] < .7 && reef(p,n), (p,n) => add('~fan', z, off(p,n,-.1), [n[0]*.7,1,n[2]*.7], .8+R()*1.2, patch(p)));
  scatter(z, 34*k|0, 1.5, (p,n) => n[1] > .5 && reef(p,n), (p,n) => add('~anem', z, off(p,n,-.04), n, .8+R()*.7, pick([[.95,.62,.72],[.72,.88,.52],[.86,.72,.95]])));
}
{ const level = []; scatter(0, 40, 1.8, (p,n) => n[1] > .3 && p[1] < -8, (p,n) => { level.push(n[1] > .62); add('brain', 0, off(p,n,-.1), n, .3+R()*.5, pick(CC)); }); inst['brain:0'] = inst['brain:0'].filter((x,i) => level[i/14|0]); }      // brain coral only where it could sit
scatter(0, 80, .8, (p,n) => p[1] > -4.5 && p[1] < -.3 && n[1] < .4, (p,n) => add('root', 0, off(p,n,-.1), [n[0]*.15,-1,n[2]*.15], [1,2.5+R()*6,1], [.30,.20,.11]));
// tide pools: everything small and close
const inPool = (p, m) => COVE.pools.some(q => Math.hypot(p[0]-q[0],p[2]-q[1]) < q[2]*m) && p[1] < .22 && p[1] > -.9;
for (const [px,pz,r] of COVE.pools) for (let k = 0, used = []; k < 260 && used.length < r*r*7; k++) {
  const a = R()*6.283, q = r*Math.sqrt(R())*.92, x = px+Math.cos(a)*q, z = pz+Math.sin(a)*q; let y = 1; while (y > -1 && density(x,y,z) > 0) y -= .02; if (y > .2 || y < -.95) continue;
  if (used.some(u => Math.hypot(u[0]-x,u[1]-z) < .24)) continue; used.push([x,z]); const p = [x,y,z], n = norm([density(x+.1,y,z)-density(x-.1,y,z), density(x,y+.1,z)-density(x,y-.1,z), density(x,y,z+.1)-density(x,y,z-.1)]), t = R();
  if (t < .24) add('starfish', 6, off(p,n,.0), n, .15+R()*.16, pick([[1,.42,.15],[.85,.22,.25],[.60,.32,.78],[1,.70,.30]]));
  else if (t < .52) add('anem', 6, off(p,n,-.02), n, .26+R()*.24, pick([[.35,.90,.55],[.95,.50,.65],[.60,.80,.95],[.95,.75,.45]]));
  else if (t < .78) { const s = .07+R()*.13; add('brain', 6, off(p,n,-.02), n, [s,s*.8,s], pick([[.95,.45,.62],[.72,.55,.95],[.45,.75,.45],[.92,.80,.62]])); }
  else if (t < .88) add('tubes', 6, off(p,n,-.02), n, .18+R()*.14, pick(CC)); else add('grass', 6, p, jit([0,1,0],.4), .16+R()*.2, pick([[.35,.62,.18],[.60,.28,.32]])); }
for (const k in inst) if (k[0] === '~') delete inst[k];
// Coral gardens, planted the way real reefs sort themselves: by light, by how steep the rock is, and by the current.
//   sunlit shallows, gentle rock: thickets of staghorn, or terraces of table coral held level to the light
//   middle depths, ledges:        rounded brain corals, few and large, sitting squarely on solid rock with small pieces between
//   steep walls:                  sea fans side by side, all broadside to the current, with tube sponges
//   the deep:                     tube sponges and sea fans, fewer stony corals
// Each garden keeps a few colours of its own (warm ones in the deep, where blue would vanish). Stony corals never hang from walls or ceilings.
{ const Q = rng(4242), pk = a => a[Q()*a.length|0], rnd = (a, b) => a+(b-a)*Q(), thin = RF < 2, all = [], mid = [], tally = {};
  const TRIO = [[[1,.36,.55],[1,.72,.22],[.62,.38,.95]], [[1,.40,.28],[1,.85,.38],[.28,.78,.74]], [[.62,.40,1],[.95,.36,.72],[.34,.76,.92]], [[1,.56,.20],[.95,.34,.44],[.66,.84,.30]], [[.95,.42,.80],[.40,.52,1],[1,.78,.36]]];
  const ANEM = [[.95,.42,.62],[.58,.86,.40],[.72,.48,.98],[.98,.62,.30]], FOOT = { coral: .52, plate: .50, brain: .92, tubes: .46, fan: .42, anem: .62 };
  const BED = { thicket: [{ coral: 15, plate: 2, brain: 1, fan: 1 }, ['coral','coral','coral','brain']], terrace: [{ plate: 9, coral: 6, brain: 1, tubes: 1 }, ['coral','coral','tubes']], boulders: [{ brain: 4, coral: 7, plate: 2, tubes: 3, fan: 2 }, ['coral','coral','brain','tubes']],
    wall: [{ fan: 10, tubes: 8, plate: 2 }, ['tubes','tubes','coral']], deep: [{ tubes: 9, fan: 6, brain: 1, coral: 3 }, ['tubes','tubes','coral']] };
  const SIZE = { coral: [.9,1.7], plate: [.9,1.8], brain: [.55,1.05], tubes: [.8,1.5], fan: [.9,1.8], anem: [1.0,1.4] }, face = { coral: .3, plate: .2, brain: .68, tubes: .05, fan: -.3, anem: .45 };
  const LEAN = { coral: .35, plate: .12, tubes: .55, fan: .8, anem: .45 }, SINK = { brain: .16 };
  const basis = (up, f) => { const Y = norm(up), k = f[0]*Y[0]+f[1]*Y[1]+f[2]*Y[2], Z = norm(f.map((v,i) => v-Y[i]*k)), X = cross(Y,Z), t = X[0]+Y[1]+Z[2];      // the turn that stands a piece along `up` with its face towards f
    let q; if (t > 0) { const w = Math.sqrt(t+1)*2; q = [(Y[2]-Z[1])/w,(Z[0]-X[2])/w,(X[1]-Y[0])/w,w/4]; } else if (X[0] > Y[1] && X[0] > Z[2]) { const w = Math.sqrt(1+X[0]-Y[1]-Z[2])*2; q = [w/4,(Y[0]+X[1])/w,(Z[0]+X[2])/w,(Y[2]-Z[1])/w]; } else if (Y[1] > Z[2]) { const w = Math.sqrt(1+Y[1]-X[0]-Z[2])*2; q = [(Y[0]+X[1])/w,w/4,(Z[1]+Y[2])/w,(Z[0]-X[2])/w]; } else { const w = Math.sqrt(1+Z[2]-X[0]-Y[1])*2; q = [(Z[0]+X[2])/w,(Z[1]+Y[2])/w,w/4,(X[1]-Y[0])/w]; } return q; };
  const flow = n => { const k = .3*n[0]+.95*n[2], h = Math.hypot(n[0],n[2]), f = [.3-n[0]*k,0,.95-n[2]*k], l = Math.hypot(f[0],f[2]); return l > .35 || h < .1 ? f : [n[2]/h,0,-n[0]/h]; };      // the current runs in and out from the open sea, and along any wall it meets
  for (let v = 0; v < nv; v++) if ((Zone[v] === 5 || Zone[v] === 6) && P[v][1] < -1.4 && P[v][2] < 103 && Nrm[v][1] > -.3) all.push(v);
  for (let t = 0; t < 90000 && mid.length < (thin ? 52 : 100); t++) { const v = pk(all), p = P[v], n = Nrm[v]; if (n[1] < (t < 60000 && mid.length < (thin ? 36 : 70) ? .6 : -.05) || p[1] < -40 || (mid.length < (thin ? 40 : 64) && routeDist(p[0],p[2],p[1]) > 13) || (t < 45000 && sample(p[0]+n[0]*2.2,p[1]+n[1]*2.2,p[2]+n[2]*2.2) < 1.9) || mid.some(q => Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]) < 4.6)) continue; mid.push(p); }      // on open, raised rock, where water moves and light falls
  for (const c of mid) { const reach = rnd(2.3,3.6), near = all.filter(v => Math.hypot(P[v][0]-c[0],P[v][1]-c[1],P[v][2]-c[2]) < reach), trio = c[1] < -22 ? pk([TRIO[0],TRIO[1],TRIO[3]]) : pk(TRIO), list = [], used = [];
    const flat = near.filter(v => Nrm[v][1] > .62).length/near.length, bed = flat < .22 ? 'wall' : c[1] < -28 ? 'deep' : c[1] < -13 ? (Q() < .6 ? 'boulders' : 'terrace') : pk(['thicket','thicket','terrace','boulders']), [lead, small] = BED[bed]; tally[bed] = (tally[bed] ?? 0)+1;
    const wish = [['anem',1]]; for (const k in lead) wish.push([k,lead[k]]); for (const [k,n] of wish) for (let i = 0; i < n; i++) list.push([k, k === 'anem' ? rnd(...SIZE.anem) : lerp(...SIZE[k], Q()**(i ? 1.6 : .3)), 0]);
    list.sort((a,b) => b[1]*FOOT[b[0]] - a[1]*FOOT[a[0]]); for (let i = 0; i < (thin ? 4 : 11); i++) list.push([pk(small), rnd(.3,.6), 1]);
    list.forEach(([k,s,edge], i) => { const f = FOOT[k]*s, col = k === 'anem' ? pk(ANEM) : trio[k === 'coral' ? 0 : k === 'plate' ? 1 : k === 'tubes' ? 2 : Q()*3|0];
      for (let t = 0; t < 70; t++) { const v = pk(near), p = P[v], n = Nrm[v], d = Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])/reach; if (n[1] < face[k] || (!edge && d > .35+.65*i/list.length+.1) || used.some(u => Math.hypot(u[0]-p[0],u[1]-p[1],u[2]-p[2]) < (u[3]+f)*(k === 'brain' && u[4] === k ? 1.15 : .66))) continue;
        used.push([...p,f,k]); const L = LEAN[k], up = k === 'brain' ? [n[0]*.8,1,n[2]*.8] : [n[0]*L,1,n[2]*L], g = rnd(.88,1.1), sc = k === 'brain' ? [s,s*rnd(.72,.92),s] : [s,s*rnd(.9,1.12),s], w = flow(n), turn = (Q()-.5)*.5;
        const q = k === 'fan' ? basis(up, [w[0]*Math.cos(turn)+w[2]*Math.sin(turn),0,w[2]*Math.cos(turn)-w[0]*Math.sin(turn)]) : spin(quat(norm(up)), Q()*6.283);
        (inst[k+':'+Zone[v]] ??= []).push(...off(p,n,-(SINK[k] ?? .09)*s), ...q, ...sc, ...col.map(x => Math.min(1,x*g)), Q()); break; } }); }
  log('beds', JSON.stringify(tally));
  log('gardens', mid.length);
  // big anemones within easy reach of the route, on clear ground between the corals; first in the list, so clownfish choose them
  const taken = []; for (const k in inst) { const [kind, z] = k.split(':'); if (FOOT[kind] && (z === '5' || z === '6')) for (let i = 0; i < inst[k].length; i += 14) taken.push([inst[k][i],inst[k][i+1],inst[k][i+2],FOOT[kind]*inst[k][i+7],kind]); }
  const Z = rng(909), extra = { 5: [], 6: [] }, want = thin ? 11 : 18; for (let t = 0; t < 60000 && (extra[5].length < want*14 || extra[6].length < want*14); t++) { const v = all[Z()*all.length|0], p = P[v], n = Nrm[v], z = Zone[v], s = 1.05+Z()*.4, f = FOOT.anem*s, d = routeDist(p[0],p[2],p[1]);
    if (extra[z].length >= want*14 || n[1] < (z === 6 ? .1 : .35) || p[2] > 96 || d > (z === 6 ? 13 : 7.5) || taken.some(u => Math.hypot(u[0]-p[0],u[1]-p[1],u[2]-p[2]) < Math.max((u[3]+f)*.72, u[4] === 'anem' && u[3] > .4 ? 2.4 : 0))) continue;
    const c = ANEM[Z()*ANEM.length|0], g = .88+Z()*.22; taken.push([...p,f,'anem']); extra[z].push(...off(p,n,-.09*s), ...spin(quat(norm([n[0]*.45,1,n[2]*.45])), Z()*6.283), s,s*(.9+Z()*.2),s, ...c.map(x => Math.min(1,x*g)), Z()); }
  for (const z of [5,6]) inst['anem:'+z] = [...extra[z], ...(inst['anem:'+z] ?? [])]; log('reachable anemones', extra[5].length/14, extra[6].length/14); }
// above the water: ferns and vines on the walls, palms on the rim
for (const z of [0, 5, 6]) {
  scatter(z, z ? 60 : 130, 1.2, (p,n) => p[1] > 1.2 && n[1] > -.2 && (z === 0 ? Math.hypot(p[0],p[2]) < 20 : p[2] > 66), (p,n) => add('fern', z, off(p,n,-.1), [n[0]*.8,.8,n[2]*.8], .7+R()*1.2, [.12+R()*.12,.40+R()*.2,.09]));
  scatter(z, z ? 25 : 60, 1.0, (p,n) => p[1] > 4 && n[1] < .4 && (z === 0 || p[2] > 66), (p,n) => add('vine', z, off(p,n,.12), [0,-1,0], [1.4,2+R()*3.5,1.4], [.14,.40,.10]));
}
for (let i = 0, k = 0; i < 4000 && k < 58; i++) { const cv = k >= 26, a = R()*6.283, q = 1.04+R()*.55, x = cv ? COVE.x+Math.cos(a)*26*q : Math.cos(a)*14*q, z = cv ? 88-Math.abs(Math.sin(a))*18*q : Math.sin(a)*14*q; if (rock(x,8.5,z) > -.3) continue; k++; add('palm', cv ? 6 : 0, [x,8.6,z], jit([0,1,0],.5), .8+R()*.8, [.13+R()*.1,.38+R()*.16,.08]); }
// crystals: clusters that light the vault, plus giant beams across it
const XC = [[1,.96,.89],[1,.92,.78],[.94,.97,1],[1,.88,.70]];
scatter(2, 105, 1.9, (p,n) => true, (p,n) => { const c = pick(XC), s = .45+R()*R()*1.9, k = 6+R()*7|0;
  for (let i = 0; i < k; i++) { const d = norm(jit(n, i ? 1.1 : .3)), l = s*(i ? .35+R()*.75 : 1.5), w = l*(.10+R()*.08); add('crystal', 2, off(p,n,-.3), d, [w,l,w*(.6+R()*.4)], c.map(x => x*(.9+R()*.1))); }
  lights.push({ p: off(p,n,.8+s*.6), c: [1.25,1.02,.74].map(x => x*s*1.1), r: 14 }); });
{ let k = 0; for (let t = 0; t < 9000 && k < 34; t++) { const v = R()*nv|0; if (Zone[v] !== 2) continue; const p = P[v], n = Nrm[v]; if (n[1] < .1 && R() < .7) continue; const d = norm(jit([n[0]*.7,n[1]+.25,n[2]*.7], 1)); let l = 8+R()*11, ok = true;
  if (d[0]*n[0]+d[1]*n[1]+d[2]*n[2] < .35) continue; const h = march(off(p,d,1), d, l+3, density); if (h > 0) l = h+2.4; if (l < 4) continue;
  for (let s = 0; s < l; s += .5) { const q = off(p,d,s); if (routeDist(q[0],q[2],q[1]) < 3) { ok = false; break; } } if (!ok) continue;
  const w = .30+l*(.022+R()*.034); add('crystal', 2, off(p,d,-1.4), d, [w,l+1.4,w*(.65+R()*.35)], pick(XC)); lights.push({ p: off(p,d,l*.5), c: [1.35,1.05,.72], r: 14 });
  for (let i = 0; i < 6; i++) { const o = [p[0]+n[0]*1.6+(R()-.5)*4, p[1]+n[1]*1.6+(R()-.5)*4, p[2]+n[2]*1.6+(R()-.5)*4], back = n.map(q => -q), h2 = density(...o) > 0 ? march(o, back, 5, density) : -1; if (h2 < 0) continue; const e = norm(jit(n,.8)), m = .6+R()*1.7, b = off(o,back,h2); add('crystal', 2, off(b,e,-.4), e, [m*.13,m+.4,m*.1], pick(XC)); } k++; } }
scatter(1, 22, 4, (p,n) => n[1] < .8 && p[1] < -22, (p,n) => { for (let i = 0; i < 6; i++) { const l = .4+R()*1.1; add('crystal', 1, off(p,n,-.15), jit(n,1.4), [l*.13,l,l*.13], [1,.62,.28]); } lights.push({ p: off(p,n,1.2), c: [3.2,1.7,.6], r: 14 }); });
// the living dark
const BC = [[.05,.95,.8],[.1,.6,1],[.85,.2,.95],[.3,1,.35]];
scatter(3, 150, 1.3, (p,n) => n[1] > .35, (p,n) => { const c = BC[clamp((noise(p[0]*.08,1,p[2]*.08)*3+2)|0,0,3)], s = .8+R()*R()*1.4; add('anem', 3, off(p,n,-.05), [n[0]*.6,1,n[2]*.6], s, c); lights.push({ p: off(p,n,s*.9), c: c.map(x => x*s*1.3), r: 11 }); });
scatter(3, 260, .9, (p,n) => n[1] > .0, (p,n) => { const c = BC[clamp((noise(p[0]*.08,7,p[2]*.08)*3+2)|0,0,3)], s = .5+R()*R()*1.5; add('cup', 3, off(p,n,-.06), [n[0]*.8,1,n[2]*.8], s, c); if (s > 1) lights.push({ p: off(p,n,s), c: c.map(x => x*s), r: 10 }); });
scatter(3, 170, 1.1, (p,n) => n[1] < -.4, (p,n) => { const c = pick([BC[0],BC[1],BC[1],BC[2]]); add('strand', 3, off(p,n,-.05), [0,-1,0], [1,1.2+R()*4.2,1], c); if (R() < .3) lights.push({ p: off(p,[0,-1,0],1.6), c: c.map(x => x*.9), r: 10 }); });
scatter(3, 1900, .12, (p,n) => n[1] < -.1, (p,n) => add('star', 3, off(p,n,.12), n, .5+R()*R()*1.6, pick([[.25,.75,1],[.35,.95,.9],[.5,.6,1]])));
scatter(4, 45, 1.5, (p,n) => n[1] > .4 && Math.abs(p[0]-72) > 11, (p,n) => add('cup', 4, p, jit([0,1,0],.4), .3+R()*.6, [.2,.7,1]));
scatter(4, 80, 1, (p,n) => n[1] < -.3, (p,n) => add('root', 4, off(p,n,-.1), [0,-1,0], [1,1.5+R()*4,1], [.22,.25,.16]));
for (let i = 0; i < 6; i++) { const a = i/6*6.283; lights.push({ p: [72+Math.cos(a)*4.6, -46+Math.sin(a)*4.6, 22], c: [.5,1.7,1.9], r: 14 }); }

// hidden pearls: two per chamber, tucked away from the route
const pearls = []; for (let z = 0; z < 7; z++) { const cand = []; for (let k = 0; k < 20000 && cand.length < 60; k++) { const v = R()*nv|0; if (Zone[v] !== z) continue; const p = off(P[v],Nrm[v],1);
    if (p[1] > (z === 6 ? -2 : -4) || p[2] > (z === 6 ? 96 : 82) || sample(...p) < .7 || (z === 4 && Math.abs(p[0]-72) < 10)) continue; const d = routeDist(p[0],p[2]); if (d > (z > 4 ? 4 : 6)) cand.push([d + 4*(1-sample(...p.map((x,i)=>x+Nrm[v][i]))), p]); }
  cand.sort((a,b) => b[0]-a[0]); const a = cand[0][1]; pearls.push(a); pearls.push(cand.map(c => c[1]).sort((p,q) => Math.hypot(...q.map((x,i)=>x-a[i])) - Math.hypot(...p.map((x,i)=>x-a[i])))[0]); }
for (const p of pearls) lights.push({ p, c: [1.4,1.1,.6], r: 7 });
{ const r = rng(77); COVE.pools.forEach(([px,pz,pr], i) => { const used = []; for (let k = 0; k < 90 && used.length < (pr > 1.4 ? 4 : 2); k++) {       // crabs, in the pools and on their rims (own dice, so nothing else moves)
  const a = r()*6.283, q = pr*(used.length % 2 ? .2+r()*.45 : .75+r()*.4), x = px+Math.cos(a)*q, z = pz+Math.sin(a)*q; let y = 1.2; while (y > -1 && density(x,y,z) > 0) y -= .02; if (y < -.95 || y > .75 || used.some(u => Math.hypot(u[0]-x,u[1]-z) < .7)) continue;
  const n = norm([density(x+.15,y,z)-density(x-.15,y,z), density(x,y+.15,z)-density(x,y-.15,z), density(x,y,z+.15)-density(x,y,z-.15)]); if (n[1] < .75) continue; used.push([x,z]); add('crab', 6, off([x,y,z],n,.0), n, .30+r()*.16, [[1,.36,.16],[1,.52,.22],[.80,.26,.42],[.42,.46,.86]][(i+used.length)%4]); } }); }
log('scenery', Object.entries(inst).map(([k,v]) => k+'='+v.length/14).join(' '), 'lights', lights.length);

// ---------- loose rocks ----------
const dropLoose = () => { for (const k in inst) { const a = inst[k], keep = []; let n = 0; for (let i = 0; i < a.length; i += 14) if (gone([a[i],a[i+1],a[i+2]]) && sample(a[i],a[i+1],a[i+2]) > .2) n++; else keep.push(...a.slice(i,i+14)); if (n) { log('  and what grew on them', k, n); if (keep.length) inst[k] = keep; else delete inst[k]; } } };
if (process.env.LOOK) { clearFloating(); process.exit(); }
if (clearFloating()) { dropLoose(); mesh(); paint(); }

// ---------- the hidden caves ----------
if (CAVES) {
  digging = true; fill(); if (clearFloating()) dropLoose(); mesh(); paint();
  // whatever stood where the rock is now gone goes too (its own list, so the rest stays put)
  for (const k in inst) if (/:[56]$/.test(k)) { const a = inst[k], keep = []; let n = 0; for (let i = 0; i < a.length; i += 14) if (secret(a[i],a[i+1],a[i+2]) > -.35) n++; else keep.push(...a.slice(i,i+14)); if (n) { log('cleared', k, n); if (keep.length) inst[k] = keep; else delete inst[k]; } }
  const Q = rng(6161), D = (a, b) => a+(b-a)*Q(), plant = (kind, zone, p, dir, s, col) => (inst[kind+':'+zone] ??= []).push(...p, ...spin(quat(norm(dir)),Q()*6.283), ...(Array.isArray(s) ? s : [s,s,s]), ...col, Q());
  const near = []; for (let v = 0; v < nv; v++) if (Zone[v] > 6) near.push(v);
  const sow = (count, gap, ok, fn) => { const got = []; for (let t = 0; t < count*200 && got.length < count; t++) { const v = near[Q()*near.length|0], p = P[v], n = Nrm[v]; if (!ok(p,n) || got.some(q => Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]) < gap)) continue; got.push(p); fn(p,n); } return got.length; };
  const inTube = (p, t) => tubeDepth(p,t) > -.9, S = SECRET, WORM = [[.30,.72,1],[.35,.95,.95],[.45,.60,1]];
  const n1 = sow(620, .22, (p,n) => p[1] > 1 && n[1] < -.05, (p,n) => { plant('star', 7, off(p,n,.1), n, .8+Q()*Q()*2.2, WORM[Q()*3|0]); if (Q() < .07) lights.push({ p: off(p,n,.8), c: [.05,.15,.26], r: 11 }); });       // the grotto's own stars
  const n2 = sow(34, .75, (p,n) => inTube(p,S.squeeze) && p[0] < 12.5 && p[1] < -2, (p,n) => { plant('star', 7, off(p,n,.08), n, .6+Q()*.7, WORM[Q()*3|0]); if (Q() < .6) lights.push({ p: off(p,n,.6), c: [.07,.21,.28], r: 6 }); });   // light ahead, all the way
  const n3 = sow(60, .7, (p,n) => inTube(p,S.drop) && p[1] < -6 && p[1] > -23, (p,n) => { plant('star', 8, off(p,n,.08), n, .5+Q()*.6, WORM[Q()*3|0]); if (Q() < .35) lights.push({ p: off(p,n,.8), c: [.07,.18,.32], r: 8 }); });
  const n4 = sow(150, .7, (p,n) => inTube(p,S.slide) && p[0] < 12 && p[1] < -41, (p,n) => { plant('star', 8, off(p,n,.08), n, .5+Q()*.8, WORM[Q()*3|0]); if (Q() < .35) lights.push({ p: off(p,n,.8), c: [.05,.22,.28], r: 8 }); });
  const n5 = sow(260, .5, (p,n) => p[1] > -30 && p[1] < -21 && n[1] < -.2 && !inTube(p,S.drop), (p,n) => { plant('star', 8, off(p,n,.12), n, 1+Q()*Q()*2.4, WORM[Q()*3|0]); if (Q() < .12) lights.push({ p: off(p,n,1.2), c: [.22,.58,.85], r: 15 }); });
  for (const l of SHIP.lamps) lights.push({ ...l, p: shipPoint(l.p) });
  log('hidden caves', near.length, 'verts; glow-worms', n1, n2, n3, n4, n5);
}

// ---------- lighting ----------
const AB = [.075,.022,.016], SKY = [1.25,2.3,2.8], SUNC = [5.2,4.9,4.1];
const sky = (d, y) => { if (y >= -.05) return [.85,1.0,1.2]; const w = d[1] > .62 ? 1 : .22; return [SKY[0]*w, SKY[1]*w, SKY[2]*w]; };
const sea = d => { const t = sstep(-.7,.9,d[1]); return [lerp(.01,.30,t), lerp(.12,1.15,t), lerp(.34,1.75,t)]; };
const OUT = {};                                      // trace: 0 = rock, 1 = surface, 2 = open sea
const TOP = GRID.max[1]-.8;
function trace(x, y, z, d, max) { let t = .35; const low = y < -.05; while (t < max) { const X = x+d[0]*t, Y = y+d[1]*t, Z = z+d[2]*t;
    if (Y > TOP || (low && Y > 0 && !inSecretBox(X,Z))) { OUT.t = t; return 1; } if (Z > GRID.max[2]-1) { OUT.t = t; return Y > 0 ? 1 : 2; }
    const f = sample(X,Y,Z); if (f < .03) { OUT.t = t; OUT.x = X; OUT.y = Y; OUT.z = Z; return 0; } t += clamp(f*.65,.18,4); } OUT.t = max; OUT.x = x+d[0]*max; OUT.y = y+d[1]*max; OUT.z = z+d[2]*max; return 0; }
const sunAt = (x,y,z) => { let s = 0; for (let i = 0; i < 4; i++) { const d = norm([SUN[0]+(i&1?.03:-.03), SUN[1], SUN[2]+(i&2?.03:-.03)]); if (trace(x,y,z,d,95) === 1) s += .25; } return s; };
const sunFall = y => Math.exp(Math.min(y,0)*.018);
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
    for (let k = 0; k < 3; k++) res[k] += L[k]*(y >= -.05 ? 1 : Math.exp(-AB[k]*OUT.t))*c; w += c; } for (let k = 0; k < 3; k++) res[k] = res[k]/(w||1)*(n?Math.PI:1); }
const g = [0,0,0];
for (let b = 0; b < 2; b++) { const E = new Float32Array(nv*3); for (let v = 0; v < nv; v++) { const q = off(P[v],Nrm[v],.2); gather(...q,Nrm[v],b ? RAYS : RAYS>>1,g); for (let k = 0; k < 3; k++) E[v*3+k] = g[k]; }
  Ind = E; const S = Ind.map((x,i) => x+Dir[i]); deposit(S); log('bounce', b+1); }
const fillAt = p => { const w = zoneWeights(p); return [0,1,2].map(k => ZONES.reduce((s,z,i) => s+w[i]*z.fill[k],0)); };
for (let v = 0; v < nv; v++) { const f = fillAt(P[v]), u = .55+.45*Nrm[v][1]; for (let k = 0; k < 3; k++) Ind[v*3+k] += f[k]*(.6+u)*(.3+.7*AO[v])*2.2; }
// denoise along mesh edges
const Lgt = Ind.map((x,i) => x+Loc[i]); for (let it = 0; it < 2; it++) { const s = Lgt.slice(), c = new Float32Array(nv).fill(1); for (const q of quads) for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e+1)&3]; for (let k = 0; k < 3; k++) { s[a*3+k] += Lgt[b*3+k]; s[b*3+k] += Lgt[a*3+k]; } c[a]++; c[b]++; } for (let v = 0; v < nv; v++) for (let k = 0; k < 3; k++) Lgt[v*3+k] = s[v*3+k]/c[v]; }

if (CAVES) {                                         // the ship stands in soft shadow: darker the nearer the wood, and under her
  const b = gunzipSync(readFileSync(new URL('../assets/ship-solid.dat', import.meta.url))), o = [0,4,8,12].map(i => b.readFloatLE(i)), n = [16,20,24].map(i => b.readUInt32LE(i));
  for (let v = 0; v < nv; v++) { const q = shipLocal(P[v]).map((x,i) => Math.round((x-o[i])/o[3])); if (q.some((x,i) => x < 0 || x >= n[i])) continue; let s = 0, m = 0; for (const u of [0,1,2,3]) if (q[1]+u < n[1]) { s += Math.min(1,b[28+q[0]+(q[1]+u)*n[0]+q[2]*n[0]*n[1]]/150/1.5); m++; } const k = .30+.70*(s/m)**1.3; for (let c = 0; c < 3; c++) Lgt[v*3+c] *= k; }
}

// ---------- light volume: what the water itself glows with ----------
const VH = 3, VN = [0,1,2].map(i => Math.ceil((GRID.max[i]-GRID.min[i])/VH)+1), VT = VN[0]*VN[1]*VN[2], Vol = new Float32Array(VT*4), Has = new Uint8Array(VT);
for (let k = 0; k < VN[2]; k++) for (let j = 0; j < VN[1]; j++) for (let i = 0; i < VN[0]; i++) { const o = i+j*VN[0]+k*VN[0]*VN[1], c = [GRID.min[0]+i*VH, GRID.min[1]+j*VH, GRID.min[2]+k*VH]; const acc = [0,0,0,0]; let n = 0;
  for (let s = 0; s < 6; s++) { const p = s ? c.map(x => x+(R()-.5)*VH*.9) : c; if (c[1] < 0) p[1] = Math.min(p[1],-.4); if (sample(...p) < .3) continue; n++; gather(...p,null,64,g); const sv = sunAt(...p); acc[3] += sv; const fl = fillAt(p);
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
  for (let k = 0; k < C[2]; k++) for (let j = 0; j < C[1]; j++) for (let i = 0; i < C[0]; i++) { const o = at3(i,j,k); for (let s = 0, n = 0; s < 60 && n < 10; s++) { const p = [GRID.min[0]+(i+R())*VC, GRID.min[1]+(j+R())*VC, GRID.min[2]+(k+R())*VC]; if (sample(...p) < .4) continue; n++; wet[o] = 1;
    for (const d of dirs) { const e = norm(jit(d,.09)), h = trace(...p,e,100), X = p[0]+e[0]*OUT.t, Y = p[1]+e[1]*OUT.t, Z = p[2]+e[2]*OUT.t; if (h === 0 && OUT.t >= 100) continue; for (let q = 0; q < 8; q++) { const c = ids.get([X+(q&1?.8:-.8)-GRID.min[0], Y+(q&2?.8:-.8)-GRID.min[1], Z+(q&4?.8:-.8)-GRID.min[2]].map(v => v/CH|0).join()); if (c !== undefined) raw[o*S+(c>>3)] |= 1<<(c&7); } } } }
  const out = new Uint8Array(raw.length); for (let k = 0; k < C[2]; k++) for (let j = 0; j < C[1]; j++) for (let i = 0; i < C[0]; i++) { const o = at3(i,j,k); for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const I = i+a, J = j+b, K = k+c; if (I < 0 || J < 0 || K < 0 || I >= C[0] || J >= C[1] || K >= C[2]) continue; const q = at3(I,J,K); for (let s = 0; s < S; s++) out[o*S+s] |= raw[q*S+s]; } }
  head.pvs = { n: C, c: VC, s: S, at: put(out) }; log('visibility'); }
let j = JSON.stringify(head); while (Buffer.byteLength(j)%4) j += ' '; const len = Buffer.alloc(4); len.writeUInt32LE(Buffer.byteLength(j));
const out = gzipSync(Buffer.concat([len, Buffer.from(j), ...parts]), { level: 9 }); writeFileSync(new URL('../assets/' + (process.argv[4] || 'cave.dat'), import.meta.url), out);
log('wrote assets/' + (process.argv[4] || 'cave.dat'), (out.length/1e6).toFixed(1)+' MB', head.chunks.length, 'chunks');
