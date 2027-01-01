// The great tree above the Cathedral of Stone: a clearing round its large opening, which used to be bare rock and stopped the diver at the surface.
// Nothing of it is in the baked cave files. The rock above the water is cut away where the clearing is (only the few blocks near it carry that test), and ground, tree and plants are made here when the game loads.
// To discover: touch the hanging roots and their lantern flowers open, one after another, up into the tree. With all five families open the tree wakes.
import * as THREE from 'three';
import { SUN, SHAFTS, surfacePoint, rng } from './world.js';
import { material, U } from './shaders.js';
import { rock } from './cave.js';

const TAU = Math.PI*2, clamp = (x, a = 0, b = 1) => Math.min(b,Math.max(a,x)), lerp = (a, b, t) => a+(b-a)*t, step = (a, b, x) => { x = clamp((x-a)/(b-a)); return x*x*(3-2*x); };
const [CX,, CZ] = surfacePoint(SHAFTS[1]), OUT = 16.5, CUT = -1.4;      // the middle of the clearing; how far it reaches; the rock is cut away above this height
export const TREE = { x: CX, z: CZ };
const wave = (x, z) => (Math.sin(x*.9+z*.5)+Math.sin(x*.4-z*1.1+2)+.6*Math.sin(x*1.9+z*1.6+1)+.4*Math.sin(z*2.9-x*1.7))/3;
const T = [-.5,-8.1], CROWN = 5.2;                    // the trunk, from the middle; where its branches part

// ---------- the ground ----------
// It starts at the opening's own rock wall, a step under water, rises as a beach to the shore, is nearly level, and ends in a green cliff.
export function buildLand(sdf) {
  const N = 72, wall = Array.from({ length: N }, (_,i) => { const a = i/N*TAU; let r = 1; while (r < 7 && sdf.f(CX+Math.cos(a)*r,-1.7,CZ+Math.sin(a)*r) > 0) r += .1; return r; });
  for (let k = 0; k < 3; k++) wall.splice(0,N,...wall.map((r,i) => (wall[(i+N-1)%N]+2*r+wall[(i+1)%N])/4));
  const edge = a => { const i = ((a/TAU%1+1)%1)*N, j = i|0; return lerp(wall[j%N],wall[(j+1)%N],i-j); }, rim = a => 12.3+.8*Math.sin(a*3+1)+.45*Math.sin(a*7+2);
  const local = (x, z, r = Math.hypot(x,z), a = Math.atan2(z,x)) => { const t = r-edge(a), w = rim(a); if (t < 0) return -1.55+t*5;
    const beach = -1.55+1.72*(1-(1-clamp(t/3.1))**1.6), flat = step(2.6,4.5,t); return beach+flat*(.22+.11*wave(x,z)+.02*(r-6))+(r > w ? 6.6*(1-Math.exp(-(r-w)*1.05))*(1+.16*wave(x*.6,z*.6))+.35*Math.sin((r-w)*3+a*9)*step(.2,1,r-w) : 0); };
  const height = (x, z) => local(x-CX,z-CZ), posts = [[T[0],T[1],1.75]];      // posts: what stands in the way, [x, z, radius]
  const near = p => Math.hypot(p.x-CX,p.z-CZ) < OUT-1;
  const DRY = -.12, line = Array.from({ length: N }, (_,i) => { const a = i/N*TAU; let r = edge(a); while (r < 11 && local(Math.cos(a)*r,Math.sin(a)*r) < DRY) r += .05; return r; });
  const shore = a => { const i = ((a/TAU%1+1)%1)*N, j = i|0; return lerp(line[j%N],line[(j+1)%N],i-j); };      // how far from the middle the water ends
  return { local, edge, rim, height, posts, near, DRY, shore, hangs: [],      // hangs: the hanging roots, { line(y), low, top }
    // what a hand could be reaching for: a hanging root within `room`
    reach(p, room = .55) { const x = p.x-CX, z = p.z-CZ; return this.hangs.some(h => { const l = h.line(Math.max(p.y,h.low)); return p.y < h.top && Math.hypot(x-l[0],z-l[2],Math.max(0,h.low-p.y)) < room; }); },
    // from the middle of the pool: [distance, shore there, unit vector outwards]
    bank(p) { const x = p.x-CX, z = p.z-CZ, r = Math.hypot(x,z) || .001; return [r,shore(Math.atan2(z,x)),x/r,z/r]; },
    deep(p) { const [r,,x,z] = this.bank(p), m = Math.min(r,edge(Math.atan2(z,x))-.9); p.x = CX+x*m; p.z = CZ+z*m; return p; },
    keep(p, room = .3) { let x = p.x-CX, z = p.z-CZ; for (const [a,b,r] of posts) { const d = Math.hypot(x-a,z-b), m = r+room; if (d < m && d > .001) { x = a+(x-a)*m/d; z = b+(z-b)*m/d; } } const r = Math.hypot(x,z), m = rim(Math.atan2(z,x))-room; if (r > m) { x *= m/r; z *= m/r; } p.x = CX+x; p.z = CZ+z; return p; },
    free(x, z) { const q = { x, z }; this.keep(q); return Math.hypot(q.x-x,q.z-z) < .01; },
    // the open space above the ground joins the water the diver may swim in
    open(solid) { const above = (x, y, z) => { const r = Math.hypot(x-CX,z-CZ); return y < -4 || r > OUT-1 ? -9 : Math.min((y-height(x,z))*.8,OUT-1-r); }, f = (x, y, z) => Math.max(solid.f(x,y,z),above(x,y,z));
      return { ...solid, f, at: p => f(p.x,p.y,p.z), grad(p, out) { const { x, y, z } = p; if (above(x,y,z) <= solid.f(x,y,z)) return solid.grad(p,out); const e = .15; return out.set(above(x+e,y,z)-above(x-e,y,z),above(x,y+e,z)-above(x,y-e,z),above(x,y,z+e)-above(x,y,z-e)); } }; } };
}

// ---------- shape builders ----------
// Everything that grows is gathered in a few long lists of triangles: position, normal, colour, and how it moves and is lit.
class Heap {
  p = []; n = []; c = []; k = []; i = [];
  v(p, n, c, sway, sun, seed = 0) { this.p.push(p[0]+CX,p[1],p[2]+CZ); this.n.push(...n); this.c.push(...c); this.k.push(sway,sun,seed); return this.p.length/3-1; }      // sun: 0 to 1, how much of it gets there; -1: ask the shadow picture
  mesh(mat) { const g = new THREE.BufferGeometry(), at = (n, a, s) => g.setAttribute(n,new THREE.Float32BufferAttribute(a,s)); at('position',this.p,3); at('normal',this.n,3); at('aCol',this.c,3); at('aK',this.k,3); g.setIndex(this.i); g.computeBoundingSphere(); this.p = this.n = this.c = this.k = this.i = null; return new THREE.Mesh(g,mat); }
}
const mix3 = (a, b, t) => a.map((v,i) => lerp(v,b[i],t)), V3 = a => new THREE.Vector3(...a);
function tube(h, pts, r0, r1, { seg = 10, sides = 7, col = [.30,.22,.15], moss = 0, sway = () => 0, lump = .1, sun = -1, seed = pts[0][0] } = {}) {
  const cu = new THREE.CatmullRomCurve3(pts.map(V3)), up = new THREE.Vector3(0,0,1), x = new THREE.Vector3(), y = new THREE.Vector3(), from = h.p.length/3;
  for (let j = 0; j <= seg; j++) { const t = j/seg, c = cu.getPoint(t), d = cu.getTangent(t); if (Math.abs(d.dot(up)) > .9) up.set(1,0,0); x.crossVectors(d,up).normalize(); y.crossVectors(x,d).normalize(); up.copy(y);
    for (let s = 0; s <= sides; s++) { const a = s/sides*TAU, w = Math.cos(a), v = Math.sin(a), k = 1+lump*(Math.sin(a*3+t*7+pts[0][0])+.5*Math.sin(a*5-t*11)), r = lerp(r0,r1,t)*k, n = [x.x*w+y.x*v,x.y*w+y.y*v,x.z*w+y.z*v], g = moss*step(-.1,.8,n[1]+.35*Math.sin(t*9+a*2)), b = .86+.2*Math.sin(a*4+t*3);
      h.v([c.x+n[0]*r,c.y+n[1]*r,c.z+n[2]*r],n,mix3(col.map(q => q*b),[.17,.27,.06],g),sway(t),sun,seed); if (j < seg && s < sides) { const o = from+j*(sides+1)+s; h.i.push(o,o+sides+1,o+1,o+1,o+sides+1,o+sides+2); } } }
  return cu;
}
function leaf(h, p, dir, side, L, W, n, c, sway, sun, seed, slim) {      // folded along the middle; slim: two triangles, otherwise four and a rounder outline
  const at = (l, w, k) => h.v([0,1,2].map(i => p[i]+dir[i]*L*l+side[i]*W*w+n[i]*W*.25*Math.abs(w)),n,c.map(v => v*k),sway,sun,seed), a = at(0,0,.7), t = at(1,0,1.12);
  if (slim) { const b = at(.45,1,1), d = at(.45,-1,1); h.i.push(a,b,t,a,t,d); return; }
  const b = at(.25,.86,.92), d = at(.66,.80,1.05), e = at(.25,-.86,.84), g = at(.66,-.80,.96); h.i.push(a,b,t,b,d,t,a,t,e,e,t,g); }

export function buildTree({ land, chunks, lite, audio, told }) {
  const R = rng(4127), rr = (a, b) => a+(b-a)*R(), group = new THREE.Group(), wet = new THREE.Group(), dry = new THREE.Group(); group.add(wet,dry); const { local, edge, rim } = land, few = lite ? .5 : 1;

  // the shadow picture: the whole canopy seen from the sun, drawn as it is made, laid over the ground
  const PIC = lite ? 512 : 1024, WIDE = 36, pic = document.createElement('canvas'); pic.width = pic.height = PIC; const ink = pic.getContext('2d'), px = PIC/WIDE; ink.fillStyle = '#fff'; ink.fillRect(0,0,PIC,PIC);
  const cast = (x, y, z) => [(x-SUN[0]/SUN[1]*y+WIDE/2)*px,(z-SUN[2]/SUN[1]*y+WIDE/2)*px];
  const wake = Array.from({ length: 5 }, () => new THREE.Vector4(0,0,0,-1));      // for each family of roots: where it was touched, and for how long it has been awake
  const dapple = new THREE.CanvasTexture(pic); dapple.flipY = false; dapple.anisotropy = 4; const own = { uDapple: { value: dapple }, uAwake: { value: 0 }, uWake: { value: wake } };
  const DAPPLE = /* glsl */`uniform sampler2D uDapple; uniform float uAwake;
    float dapple(vec3 p) { vec2 q = (p.xz - vec2(${CX.toFixed(3)},${CZ.toFixed(3)}) - uSunDir.xz/uSunDir.y*p.y)/${WIDE.toFixed(1)} + .5, w = vec2(sin(uTime*.7+p.x*.3),cos(uTime*.55+p.z*.3))*.0022; return min(1., .5*(texture2D(uDapple,q+w).r + texture2D(uDapple,q-w*1.7).r)); }`;

  // ---------- ground ----------
  { const A = lite ? 72 : 120, rings = [[.9,-2.7],[.05,-1.95]]; const P = [], Nn = [], Al = [], Li = [], I = []; const col = { sand: [.50,.42,.29], grass: [.155,.255,.055], moss: [.12,.20,.045], deep: [.10,.14,.105], stone: [.27,.25,.20], earth: [.26,.19,.12] };
    const M = lite ? 34 : 52, list = [...rings.map(r => [r]), ...Array.from({ length: M+1 }, (_,j) => j/M)];
    for (const q of list) for (let i = 0; i <= A; i++) { const a = i/A*TAU, e = edge(a), sunk = Array.isArray(q), r = sunk ? e+q[0][0] : q < .62 ? lerp(e-.28,rim(a),(q/.62)**.9) : lerp(rim(a),OUT-.2,((q-.62)/.38)**1.25), x = Math.cos(a)*r, z = Math.sin(a)*r, y = sunk ? q[0][1] : Math.max(-1.72,local(x,z)), d = .12;
      let n; if (sunk) n = [-Math.cos(a)*.9,.4,-Math.sin(a)*.9]; else { const gx = local(x+d,z)-local(x-d,z), gz = local(x,z+d)-local(x,z-d), l = Math.hypot(gx,gz,2*d); n = r < e+.15 ? [-Math.cos(a)*.6,.8,-Math.sin(a)*.6] : [-gx/l,2*d/l,-gz/l]; }
      const w = .5+.5*wave(x*1.6,z*1.6), cliff = r-rim(a), steep = step(.75,.45,n[1]), trunk = step(4.2,1.6,Math.hypot(x-T[0],z-T[1]));
      let c = mix3(col.deep,col.sand,step(-.75,.02,y)); c = mix3(c,mix3(col.grass,col.moss,w),step(.13,.40,y+.12*w)); c = mix3(c,col.earth,trunk*.75*w+.0); if (cliff > 0) c = mix3(mix3(col.grass,col.moss,w),mix3(col.stone,col.moss,.35+.4*w),steep);
      const lit = y < 0 ? .62+.1*y : lerp(.60,.46,trunk)*(cliff > 0 ? lerp(.78,1,clamp(cliff/3)) : 1);      // the light of sky and leaves, as the baked rock stores it
      P.push(x+CX,y,z+CZ,0); Nn.push(...n,cliff > -1 && cliff < .6 ? .72 : 1); Al.push(...c.map(Math.sqrt),1); Li.push(lit*.92,lit*1.04,lit*.94,1/255); }
    for (let j = 0; j+1 < list.length; j++) for (let i = 0; i < A; i++) { const o = j*(A+1)+i; I.push(o,o+1,o+A+1,o+1,o+A+2,o+A+1); }
    const g = new THREE.BufferGeometry(); for (const [n,a] of [['aPos',P],['aNrm',Nn],['aAlb',Al],['aLit',Li]]) g.setAttribute(n,new THREE.Float32BufferAttribute(a,4)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(CX,2,CZ),OUT+5);
    const m = new THREE.Mesh(g,rock({ uniforms: own, defs: DAPPLE, shine: 'col -= alb*sunLight(vW,vX.y,max(dot(N,uSunDir),0.))*(1.-dapple(vW));' })); m.material.side = THREE.DoubleSide; wet.add(m); }
  // the rock above the water is cut away here, and the tree's own ground stands in its place
  const cutter = rock({ cut: `if (vW.y > ${CUT.toFixed(2)} && distance(vW.xz,vec2(${CX.toFixed(3)},${CZ.toFixed(3)})) < ${OUT.toFixed(1)}) discard;` }), cut = chunks.filter(m => { const { c, r } = m.userData.cull, d = c.distanceTo(new THREE.Vector3(CX,2,CZ)); return d < r+OUT+2 && c.y+r > CUT; }); for (const m of cut) m.material = cutter;

  // ---------- tree ----------
  const wood = new Heap(), green = new Heap(), under = new Heap(), BARK = [.27,.20,.135], clumps = [];
  const shade = (cu, r0, r1) => { ink.strokeStyle = 'rgba(0,0,0,.9)'; ink.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = cu.getPoint(i/12), b = cu.getPoint((i+1)/12); ink.lineWidth = 2*lerp(r0,r1,i/12)*px; ink.beginPath(); ink.moveTo(...cast(a.x,a.y,a.z)); ink.lineTo(...cast(b.x,b.y,b.z)); ink.stroke(); } };
  const limb = (pts, r0, r1, o) => shade(tube(wood,pts,r0,r1,{ col: BARK, moss: .85, ...o }),r0,r1);
  // the trunk is many stems grown together, splayed at the foot; an open hollow faces the pool
  const stems = lite ? 13 : 17; for (let i = 0; i < stems; i++) { const a = i/stems*TAU, front = Math.sin(a) > .86, q = 1+.16*Math.sin(i*5), at = (r, t, y) => [T[0]+Math.cos(a+t)*r*q,y,T[1]+Math.sin(a+t)*r*q]; if (front) continue;
    limb([at(2.7,-.12,local(T[0]+Math.cos(a)*2.7,T[1]+Math.sin(a)*2.7)-.35),at(1.55,0,.75),at(1.02,.2,2.3),at(.85,.5,4),at(1.35,.75,CROWN+.6)],.42,.36,{ seg: lite ? 9 : 14, sides: lite ? 7 : 10, lump: .13 }); }
  for (const s of [-1,1]) limb([[T[0]+s*1.15,-.1,T[1]+1.9],[T[0]+s*.75,1.0,T[1]+1.25],[T[0]+s*.38,2.35,T[1]+.95],[T[0]+s*.1,3.6,T[1]+.8],[T[0]+s*.7,CROWN+.4,T[1]+.9]],.36,.34,{ seg: 12, sides: lite ? 7 : 10, lump: .13 });
  // roots running out over the ground
  for (let i = 0; i < 15; i++) { const a = i/15*TAU+rr(-.1,.1), L = rr(2.2,4.6), p = []; for (let j = 0; j < 6; j++) { const r = 1.9+L*j/5, b = a+.22*Math.sin(j*1.3+i), x = T[0]+Math.cos(b)*r, z = T[1]+Math.sin(b)*r; p.push([x,local(x,z)+lerp(.20,-.10,j/5),z]); } if (p.every(q => Math.hypot(q[0],q[2]) < 11.6)) tube(wood,p,.25,.07,{ seg: 10, sides: 6, col: BARK, moss: .5 }); }
  const SLIM = [[.12,8.9],[2.95,9.0],[1.12,10.3],[2.05,10.2]];      // roots that have reached the ground and grown into slim trunks of their own; their leaves join the rest
  for (const [a,r] of SLIM) for (const [o,h,w] of [[0,7.3,1.7],[-.14,6.9,1.3],[.14,7.0,1.3]]) clumps.push([Math.cos(a+o)*r,h,Math.sin(a+o)*r,w]);
  // branches: long ones over the pool and round it, each parting into three
  const long = [[.30,8.6],[.72,9.4],[1.08,10.4],[1.42,8.2],[1.78,10.2],[2.16,9.6],[2.62,8.8],[3.2,6.2],[3.9,4.8],[4.7,4.4],[5.5,4.9],[6.05,6.4]];
  long.forEach(([a,L],i) => { const y = 6.5+.5*Math.sin(i*2.4), at = (r, b, h) => [T[0]+Math.cos(b)*r,h,T[1]+Math.sin(b)*r], end = at(L*.72,a+.07*Math.sin(i),y+.35);
    limb([at(.5,a,CROWN-.9),at(L*.2,a,CROWN+.7),at(L*.45,a-.05,y+.15),end],.46,.20,{ seg: lite ? 8 : 12, sides: 7 });
    for (const s of [-1,0,1]) { const b = a+s*rr(.20,.34), tip = at(L*rr(.94,1.06),b,y+rr(.2,1.3)), m = [(end[0]+tip[0])/2,(end[1]+tip[1])/2+.25,(end[2]+tip[2])/2]; limb([end,m,tip],.17,.05,{ seg: 5, sides: 5 }); clumps.push([...tip,rr(1.55,2.1)],[...m,rr(1.2,1.6)]); }
    clumps.push([...at(L*.42,a+.12,y+1.3),1.7]); });
  for (let i = 0; i < 6; i++) clumps.push([T[0]+Math.cos(i*1.05)*2,8.2+.5*Math.sin(i*3),T[1]+Math.sin(i*1.05)*2,1.9]);
  // leaves: gathered in clumps, brightest on top; two holes are left for the sun
  const hole = (x, z) => Math.hypot(x-1.2,z-1.9) < 1.25 || Math.hypot(x+3.6,z+1.4) < .85, each = Math.round((lite ? 135 : 300));
  for (const [x,y,z,r] of clumps) { const warm = rr(-.03,.05); for (let i = 0; i < each; i++) { const u = rr(-.75,1), a = R()*TAU, q = Math.sqrt(1-u*u), s = Math.cbrt(rr(.25,1))*r, n = [Math.cos(a)*q,u,Math.sin(a)*q], p = [x+n[0]*s*1.15,y+n[1]*s*.55,z+n[2]*s*1.15], g = cast(...p), f = [g[0]/px-WIDE/2,g[1]/px-WIDE/2]; if (hole(...f)) continue;
      const b = R()*TAU, dir = [Math.cos(b)*.9,rr(-.55,.15),Math.sin(b)*.9], side = [-Math.sin(b),rr(-.4,.4),Math.cos(b)], L = rr(.34,.62)*(lite ? 1.35 : 1), W = L*.27, top = step(-.4,.9,u)*step(.3,1,s/r), c = mix3([.075,.175,.030],[.25,.42,.07],clamp(top*.8+rr(-.1,.35)+warm)), N = [n[0]*.6,n[1]*.6+.45,n[2]*.6], l = Math.hypot(...N);
      leaf(green,p,dir,side,L,W,N.map(v => v/l),c,.6,.12+.88*top*rr(.5,1),a);
      ink.save(); ink.translate(...g); ink.rotate(b); ink.fillStyle = 'rgba(0,0,0,.62)'; ink.beginPath(); ink.ellipse(L*.45*px,0,L*.52*px,W*1.1*px,0,0,TAU); ink.fill(); ink.restore(); } }

  // ---------- the hanging roots, in five families ----------
  const FAMILY = [[1,.62,.25],[1,.42,.60],[.55,.80,1],[1,.86,.45],[.78,.58,1]], roots = [], flowers = [], strands = lite ? 1 : 3;
  const hang = (f, x, z, low) => { const top = 6.6+rr(-.2,.4), bend = [rr(-.35,.35),rr(-.35,.35)], line = y => { const t = clamp((top-y)/(top-low)); const m = .11*Math.sin(t*9+x*3)*t, o = .09*Math.sin(t*13+z*4)*t; return [x+bend[0]*Math.sin(t*2.6)+m,y,z+bend[1]*Math.sin(t*2.6)+o]; }, heap = low < 0 ? under : wood; roots.push({ f, line, low, top }); land.hangs.push(roots.at(-1));
    for (let s = 0; s < strands; s++) { const o = s*2.1, w = .035, pts = []; for (let j = 0; j < 10; j++) { const y = lerp(top,low+s*.25,j/9), p = line(y); pts.push([p[0]+Math.cos(o+y*1.4)*w*(s ? 1 : 0),y,p[2]+Math.sin(o+y*1.4)*w*(s ? 1 : 0)]); } tube(heap,pts,s ? .026 : .048,.005,{ seg: lite ? 12 : 20, sides: s ? 4 : 5, col: [.36,.27,.17], sway: t => t*t*.7, lump: .18, seed: 100+10*f }); }
    for (let k = 0, y = Math.max(low,1.1)+rr(.5,.8); y < top-.3; k++, y += rr(1.0,1.9)) flowers.push({ f, p: line(y), y, side: R()*TAU }); if (low > 0) flowers.push({ f, p: line(low+.06), y: low, side: R()*TAU }); };      // one bud at the very tip, where a hand finds it
  const FEET = [[.55,1],[1.65,2],[2.75,3],[3.85,4],[5.2,5]];      // where each family hangs, by direction from the middle of the pool
  FEET.forEach(([a0],f) => { for (let i = 0; i < 7; i++) { const a = a0+rr(-.42,.42), e = edge(a), shore = i > 2, r = shore ? Math.max(land.shore(a)+rr(.35,1.9),e+2.3) : rr(1.3,e-.4), x = Math.cos(a)*r, z = Math.sin(a)*r; if (Math.hypot(x-T[0],z-T[1]) < 3) continue; hang(f,x,z,shore ? Math.max(.85,local(x,z)+rr(.5,.85)) : rr(-3.6,-.9)); } });
  // some have reached the ground and grown into slim trunks of their own
  for (const [a,r] of SLIM) { const x = Math.cos(a)*r, z = Math.sin(a)*r, y = local(x,z); land.posts.push([x,z,.42]); for (let i = 0; i < 5; i++) { const b = i/5*TAU, q = [Math.cos(b),Math.sin(b)]; limb([[x+q[0]*.62,y-.6,z+q[1]*.66],[x+q[0]*.2,y+.8,z+q[1]*.2],[x+q[1]*.17,3.4,z-q[0]*.17],[x+q[0]*.35,6.9,z+q[1]*.35]],.17,.14,{ seg: 9, sides: 6 }); } }

  // ---------- plants ----------
  const spot = (r0, r1) => { const a = R()*TAU, r = Math.sqrt(rr(r0*r0,r1*r1)); return [Math.cos(a)*r,Math.sin(a)*r,r,a]; };
  for (let i = 0, k = 0; i < 40000 && k < 6400*few; i++) { const [x,z,r,a] = spot(5.5,13), y = local(x,z); if (y < .2 || r > rim(a)+.05 || Math.hypot(x-T[0],z-T[1]) < 2.2 || wave(x*.8+3,z*.8) < rr(-.9,.1)) continue; k++; const h = rr(.13,.36)*(1+.6*step(-2.5,0,r-rim(a))), b = R()*TAU, w = .014*(lite ? 1.6 : 1), c = mix3([.12,.24,.04],[.30,.42,.10],R()), l = [Math.cos(b)*h*.45,Math.sin(b)*h*.45], s = [-Math.sin(b)*w,Math.cos(b)*w], n = [0,1,0], q = [green.v([x-s[0],y-.03,z-s[1]],n,c.map(v => v*.5),0,-1,b),green.v([x+s[0],y-.03,z+s[1]],n,c.map(v => v*.5),0,-1,b),green.v([x+l[0]*.35-s[0]*.8,y+h*.62,z+l[1]*.35-s[1]*.8],n,c,.25,-1,b),green.v([x+l[0]*.35+s[0]*.8,y+h*.62,z+l[1]*.35+s[1]*.8],n,c,.25,-1,b),green.v([x+l[0],y+h,z+l[1]],n,c.map(v => v*1.2),.5,-1,b)]; green.i.push(q[0],q[1],q[2],q[1],q[3],q[2],q[2],q[3],q[4]); }
  const fern = (x, y, z, s, tilt = [0,0]) => { const m = 7+R()*3|0, c0 = rr(0,1), a0 = R()*TAU; for (let i = 0; i < m; i++) { const a = a0+i/m*TAU+rr(-.2,.2), L = s*rr(.8,1.15), at = t => [x+Math.cos(a)*L*t+tilt[0]*t*s*.5,y+L*(1.55*t-1.15*t*t),z+Math.sin(a)*L*t+tilt[1]*t*s*.5], c = mix3([.08,.22,.035],[.20,.40,.07],c0); const J = lite ? 6 : 9; for (let j = 1; j < J; j++) { const t = j/J, p = at(t), w = L*.24*Math.sin(Math.min(1,t+.18)*2.9); for (const e of [-1,1]) leaf(green,p,[-Math.sin(a)*e*.9+Math.cos(a)*.45,-.12,Math.cos(a)*e*.9+Math.sin(a)*.45],[Math.cos(a),.1,Math.sin(a)],w,w*.24,[0,1,0],c,.2*t,-1,a,true); } } };
  for (let i = 0, k = 0; i < 900 && k < 54*(lite ? .7 : 1); i++) { const [x,z,r,a] = spot(7,12.8), y = local(x,z); if (y < .3 || (r < rim(a)-1.6 && Math.hypot(x-T[0],z-T[1]) > 3.6) || Math.hypot(x-T[0],z-T[1]) < 2.4) continue; k++; fern(x,y-.02,z,rr(.9,1.6)); }
  // the cliff: ferns, bushes along the top, and vines hanging down
  for (let i = 0; i < (lite ? 46 : 80); i++) { const a = R()*TAU, r = rim(a)+rr(.4,2.6), x = Math.cos(a)*r, z = Math.sin(a)*r; fern(x,local(x,z),z,rr(.9,1.5),[-Math.cos(a),-Math.sin(a)]); }
  const bushes = lite ? 40 : 60; for (let i = 0; i < bushes; i++) { const a = i/bushes*TAU+rr(-.05,.05), r = rr(14.4,15.9), x = Math.cos(a)*r, z = Math.sin(a)*r, y = local(x,z)+rr(.1,.9), s = rr(1.1,2.0), c0 = rr(0,.5); for (let j = 0; j < (lite ? 42 : 90); j++) { const u = rr(-.3,1), b = R()*TAU, q = Math.sqrt(1-u*u), n = [Math.cos(b)*q,u,Math.sin(b)*q], e = R()*TAU; leaf(green,[x+n[0]*s,y+n[1]*s*.9,z+n[2]*s],[Math.cos(e),-.3,Math.sin(e)],[-Math.sin(e),.3,Math.cos(e)],rr(.4,.7)*(lite ? 1.4 : 1),.14*(lite ? 1.4 : 1),n,mix3([.06,.15,.03],[.18,.33,.06],clamp(u*.7+c0)),.35,.15+.75*step(-.1,.9,u),b); } }
  const face = y => -Math.log(1-Math.min(.97,y/6.6))/1.05;      // how far behind its foot the cliff reaches a height
  for (let i = 0; i < (lite ? 80 : 130); i++) { let a = R()*TAU, y = rr(3.2,6.1); const low = rr(.5,2.6), turn = rr(-.03,.03), c0 = R(); for (; y > low; y -= lite ? .17 : .11) { a += turn+rr(-.02,.02); const b = a+rr(-.02,.02), r = rim(b)+face(y-.3)-.10, u = [-Math.cos(b),-Math.sin(b)], e = rr(-.9,.9), n = [u[0]*.8,.6,u[1]*.8]; if (Math.hypot(Math.cos(b)*r-T[0],Math.sin(b)*r-T[1]) < 2) continue;
    leaf(green,[Math.cos(b)*r,y,Math.sin(b)*r],[u[0]*.35-u[1]*e,-.75,u[1]*.35+u[0]*e],[-u[1],.3*e,u[0]],rr(.22,.36)*(lite ? 1.25 : 1),rr(.09,.13)*(lite ? 1.25 : 1),n,mix3([.05,.15,.03],[.17,.34,.065],clamp(c0*.5+rr(0,.5))),.2,-1,b); } }
  // small white and yellow flowers in the grass
  for (let i = 0, k = 0; i < 4000 && k < 190*few; i++) { const [x,z,r,a] = spot(6.5,12), y = local(x,z); if (y < .33 || r > rim(a)-.2 || wave(x*1.3,z*1.3+5) < .25) continue; k++; const h = rr(.14,.26), c = [[.9,.88,.8],[.95,.75,.2],[.75,.6,.95]][k%3], e = R()*TAU; for (let j = 0; j < 3; j++) { const b = e+j*TAU/3; leaf(green,[x,y+h,z],[Math.cos(b),.25,Math.sin(b)],[-Math.sin(b),0,Math.cos(b)],.055,.03,[0,1,0],c,.3,-1,e); } }
  for (let i = 0; i < 260; i++) { const [x,z] = spot(0,13), r = rr(.10,.34)*px, X = (x+WIDE/2)*px, Y = (z+WIDE/2)*px, g = ink.createRadialGradient(X,Y,0,X,Y,r), k = rr(.35,1); g.addColorStop(0,`rgba(255,255,255,${k})`); g.addColorStop(.6,`rgba(255,255,255,${k*.8})`); g.addColorStop(1,'rgba(255,255,255,0)'); ink.fillStyle = g; ink.fillRect(X-r,Y-r,2*r,2*r); }      // small gaps between the leaves: round spots of sun
  dapple.needsUpdate = true;

  // one light for all that grows: sky and leaves from above, a green glow from the grass, and the sun where the shadow picture lets it through
  const grown = (rough, extra = {}) => material({ uniforms: own, ...extra,
    vertex: /* glsl */`attribute vec3 aCol, aK; varying vec3 vW, vN, vC; varying float vS; ${rough ? 'uniform vec4 uWake[5]; varying float vG, vO; varying vec3 vF;' : ''}
      vec3 part(vec3 p, vec4 h, float k) { vec3 d = p-h.xyz; d.y *= .35; return k*vec3(d.x,0.,d.z)*exp(-dot(d,d)*9.)*.55; }
      void main() { vec3 p = position; float a = uTime*.9 + aK.z + p.x*.35 + p.z*.25; p.xz += aK.x*.11*vec2(sin(a)+.4*sin(a*2.3), cos(a*.83)); ${rough ? 'float hangs = min(1.,aK.x*2.); p += part(p,uHandA,hangs)+part(p,uHandB,hangs);' : 'p.y += aK.x*.03*sin(a*1.7);'}
        ${rough ? `vG = 0.; vO = 0.; vF = vec3(0.); if (aK.z > 50.) { int f = int((aK.z-95.)/10.); vF = ${FAMILY.slice(0,4).map((c,i) => `f == ${i} ? vec3(${c.map(v => v.toFixed(2))}) : `).join('')}vec3(${FAMILY[4].map(v => v.toFixed(2))}); vO = step(0.,uWake[f].w); vG = smoothstep(9.,2.5,distance(p.xz,uHead.xz)); vec3 a = p-uHandA.xyz, b = p-uHandB.xyz; vG += 1.5*max(exp(-dot(a,a)*5.),exp(-dot(b,b)*5.)); }` : ''}
        vW = p; vN = normal; vC = aCol; vS = aK.y; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragment: DAPPLE + /* glsl */`varying vec3 vW, vN, vC; varying float vS; ${rough ? 'varying float vG, vO; varying vec3 vF;' : ''}
      void main() { vec3 N = normalize(vN), alb = vC, v = normalize(vW-cameraPosition); float s = vS < -.01 ? dapple(vW) : vS;
        ${rough ? `vec4 t = texture2D(uDetail,vec2(atan(N.x,N.z)*.42,vW.y*.13)+vW.xz*.05), q = texture2D(uDetail,vec2(vW.x+vW.z,vW.y*.35)*.75); alb *= .35+1.1*t.b*(.5+q.b); N = normalize(N+.55*vec3(t.r-.5,0.,t.g-.5)+.5*vec3(q.g-.5,0.,q.r-.5));` : ''}
        float n = max(dot(N,uSunDir),0.); vec3 L = mix(vec3(.55,.72,.30),vec3(1.15,1.62,1.45),N.y*.5+.5)*${rough ? '.62' : '.80'} + vec3(4.9,4.6,3.7)*s*${rough ? 'n' : '(.30+.70*n)'};
        ${rough ? '' : 'L += vec3(3.6,4.2,.9)*s*pow(max(dot(v,uSunDir),0.),3.);'}      // sun shining through a leaf
        ${rough ? `float d = distance(vW,vec3(${(CX+T[0]).toFixed(2)},1.1,${(CZ+T[1]+.9).toFixed(2)})); L += vec3(3.4,1.7,.55)*exp(-d*d*.9)*(.35+uAwake*1.6);` : ''}
        L = mix(vol(vW).rgb*.38,L,smoothstep(-.4,.15,vW.y)); vec3 c = alb*L;
        ${rough ? 'float g = pow(.5+.5*sin(vW.y*2.1+uTime*2.2),3.); c += vF*vF*mix(vG*(.25+2.2*g),.7,vO);' : ''}      // asleep: light runs down a hanging root as you come near, and it glows under a hand. Awake: a steady glow
        gl_FragColor = vec4(finish(applyWater(c,vW)),1.); }` });
  const bark = grown(true), leafy = grown(false,{ side: THREE.DoubleSide }); wet.add(under.mesh(bark)); dry.add(wood.mesh(bark),green.mesh(leafy));

  // ---------- lantern flowers ----------
  const glow = own;
  { const n = flowers.length, q = new THREE.InstancedBufferGeometry(), P = [], I = [], S = 6, J = 4; for (let s = 0; s < S; s++) for (let j = 0; j <= J; j++) for (const e of [-1,0,1]) P.push(j/J,(s+e*.5)/S*TAU,e); for (let s = 0; s < S; s++) for (let j = 0; j < J; j++) for (let e = 0; e < 2; e++) { const o = s*(J+1)*3+j*3+e; I.push(o,o+1,o+3,o+1,o+4,o+3); }
    q.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); q.setIndex(I); const at = [], co = []; flowers.forEach(({ f, p, side }) => { at.push(p[0]+CX+Math.cos(side)*.05,p[1],p[2]+CZ+Math.sin(side)*.05,f); co.push(...FAMILY[f],side); }); const iAt = new THREE.InstancedBufferAttribute(new Float32Array(at),4), iTint = new THREE.InstancedBufferAttribute(new Float32Array(co),4); q.setAttribute('iAt',iAt); q.setAttribute('iTint',iTint); q.instanceCount = n;
    const OPEN = /* glsl */`uniform vec4 uWake[5]; attribute vec4 iAt, iTint; float opened() { vec4 w = uWake[int(iAt.w+.5)]; if (w.w < 0.) return 0.; float k = clamp((w.w-distance(w.xyz,iAt.xyz)*.42)/.9,0.,1.); return k*k*(3.-2.*k)*(1.+.25*sin(min(k,1.)*3.14)); }
      vec3 swung(vec3 p) { float a = uTime*.9+iTint.w; p.xz += .05*vec2(sin(a),cos(a*.8)); return p; }`;
    const bell = new THREE.Mesh(q,material({ uniforms: glow, side: THREE.DoubleSide, vertex: OPEN + /* glsl */`varying vec3 vC, vW; varying float vK, vT;
      void main() { float k = opened(), t = position.x, a = position.y+iTint.w; vK = k; vT = t; vC = iTint.rgb; float edge = 1.-abs(position.z)*.28*t, r = mix(.042*sin(t*2.7+.25), .022+.045*smoothstep(0.,.35,t)+.085*pow(t,3.), k)*edge, y = -t*mix(.19,.23,k)+k*.035*smoothstep(.75,1.,t); vec3 p = swung(iAt.xyz)+vec3(cos(a)*r,y,sin(a)*r); vW = p; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragment: /* glsl */`varying vec3 vC, vW; varying float vK, vT; void main() { vec3 shut = mix(vec3(.18,.32,.08),vC*.55,vT*.8)*1.5, on = vC*vC*mix(4.6,2.3,vT)+vec3(1.1,.8,.4)*(1.-vT)*(1.-vT); gl_FragColor = vec4(finish(applyWater(mix(shut,on,clamp(vK,0.,1.)),vW)),1.); }` })); bell.frustumCulled = false; dry.add(bell);
    const h = new THREE.InstancedBufferGeometry(); h.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); h.setIndex([0,1,2,0,2,3]); h.setAttribute('iAt',iAt); h.setAttribute('iTint',iTint); h.instanceCount = n;
    const halo = new THREE.Mesh(h,material({ uniforms: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertex: OPEN + /* glsl */`varying vec2 vQ; varying vec3 vC; void main() { float k = clamp(opened(),0.,1.); k = max(k,.55*smoothstep(8.,2.,distance(iAt.xz,uHead.xz))*pow(.5+.5*sin(iAt.y*2.1+uTime*2.2),3.)); vQ = position.xy; vC = iTint.rgb*k*(.85+.15*sin(uTime*1.7+iTint.w*3.)); vec4 c = viewMatrix*vec4(swung(iAt.xyz)-vec3(0.,.1,0.),1.); c.xyz += normalize(-c.xyz)*.12; c.xy += position.xy*.40*step(.01,k); gl_Position = projectionMatrix*c; }`,
      fragment: `varying vec2 vQ; varying vec3 vC; void main() { float d = dot(vQ,vQ), a = max(0.,1.-d); gl_FragColor = vec4(vC*a*a*a*.55,1.); }` })); halo.frustumCulled = false; halo.renderOrder = 14; dry.add(halo); }

  // ---------- small life: glowing motes, butterflies, and beams of sun ----------
  { const n = lite ? 60 : 110, q = new THREE.InstancedBufferGeometry(); q.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); q.setIndex([0,1,2,0,2,3]); const a = []; for (let i = 0; i < n; i++) { const [x,z] = spot(0,11); a.push(x+CX,rr(.7,5.2),z+CZ,R()*50); } q.setAttribute('iAt',new THREE.InstancedBufferAttribute(new Float32Array(a),4)); q.instanceCount = n;
    const m = new THREE.Mesh(q,material({ uniforms: own, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertex: `uniform float uAwake; attribute vec4 iAt; varying vec2 vQ; varying float vB; void main() { float t = uTime*.35+iAt.w; vec3 p = iAt.xyz+vec3(sin(t)*.7,sin(t*1.7)*.35+uAwake*.4*sin(t*.6),cos(t*.8)*.7); vQ = position.xy; vB = pow(.5+.5*sin(uTime*(.8+fract(iAt.w)*.9)+iAt.w*7.),3.)*(.35+.85*uAwake); vec4 c = viewMatrix*vec4(p,1.); c.xy += position.xy*(.022+.022*uAwake); gl_Position = projectionMatrix*c; }`,
      fragment: `varying vec2 vQ; varying float vB; void main() { float a = max(0.,1.-dot(vQ,vQ)); gl_FragColor = vec4(vec3(1.,.86,.45)*a*a*vB,1.); }` })); m.frustumCulled = false; m.renderOrder = 15; dry.add(m); }
  { const n = 8, q = new THREE.InstancedBufferGeometry(), P = []; for (const s of [-1,1]) P.push(0,.02,s, .5,.62,s, 1,.42,s, 0,-.05,s, 1,.42,s, .62,-.10,s, 0,-.05,s, .62,-.10,s, .42,-.52,s); q.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); const a = [], c = []; for (let i = 0; i < n; i++) { const b = i/n*TAU+.4, r = rr(5.4,9); a.push(Math.cos(b)*r+CX,rr(1.1,2.3),Math.sin(b)*r+CZ,R()*40); c.push(...[[1,.45,.10],[.25,.62,1],[1,.80,.18],[.95,.92,.85]][i%4]); } q.setAttribute('iAt',new THREE.InstancedBufferAttribute(new Float32Array(a),4)); q.setAttribute('iTint',new THREE.InstancedBufferAttribute(new Float32Array(c),3)); q.instanceCount = n;
    const m = new THREE.Mesh(q,material({ side: THREE.DoubleSide, vertex: /* glsl */`attribute vec4 iAt; attribute vec3 iTint; varying vec3 vC; varying vec2 vQ;
      vec3 way(float t) { return vec3(sin(t*.31)*1.7+sin(t*.83)*.5, sin(t*.9)*.35+.12*sin(t*3.1), cos(t*.27)*1.7+cos(t*.71)*.5); }
      void main() { float t = uTime+iAt.w; vec3 d = way(t+.1)-way(t); vec2 f = normalize(d.xz+vec2(1e-4,0.)); float w = .25+1.05*(.5+.5*sin(t*13.+iAt.w)), s = position.z; vec3 l = vec3(cos(w)*position.x*s,sin(w)*position.x,position.y)*.085; vec3 p = iAt.xyz+way(t)+vec3(f.y*l.x+f.x*l.z,l.y,-f.x*l.x+f.y*l.z); vC = iTint*(.8+.5*w); vQ = position.xy; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragment: `varying vec3 vC; varying vec2 vQ; void main() { float e = smoothstep(.62,.78,length(vQ*vec2(.8,1.))); gl_FragColor = vec4(finish(mix(vC*2.6,vec3(.12,.08,.06),e)),1.); }` })); m.frustumCulled = false; dry.add(m); }
  { const beams = lite ? [[1.2,1.9,1.1],[-3.6,-1.4,.75],[2.9,-2.6,.5]] : [[1.2,1.9,1.1],[-3.6,-1.4,.75],[2.9,-2.6,.5],[-5.6,2.2,.55],[5.4,1.2,.5],[.2,-4.0,.45]]; for (const [x,z,r] of beams) { const g = new THREE.CylinderGeometry(r*.85,r,7.5,14,1,true), m = new THREE.Mesh(g,material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertex: `varying vec3 vN, vW; varying float vY; void main() { vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = mat3(modelMatrix)*normal; vY = uv.y; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragment: `varying vec3 vN, vW; varying float vY; void main() { vec3 v = normalize(vW-cameraPosition); vec2 h = normalize(v.xz+vec2(1e-4)); float f = pow(abs(dot(normalize(vN).xz,h)),2.2), n = distance(vW,cameraPosition); gl_FragColor = vec4(vec3(1.,.93,.66)*f*smoothstep(0.,.35,vY)*smoothstep(1.,.55,vY)*.055*smoothstep(.5,2.5,n)*(.85+.15*sin(uTime*.5+vW.x)),1.); }` })), mid = 3.75; m.position.set(CX+x+SUN[0]/SUN[1]*mid,mid,CZ+z+SUN[2]/SUN[1]*mid); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...SUN)); m.renderOrder = 13; dry.add(m); } }
  // the ring that shows where a step will take you
  const aim = new THREE.Mesh(new THREE.RingGeometry(.24,.34,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: .9, depthWrite: false, toneMapped: false })), ray = new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,1,5).translate(0,.5,0).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: .5, depthWrite: false, toneMapped: false })); aim.renderOrder = ray.renderOrder = 16; aim.visible = ray.visible = false; dry.add(aim,ray);

  let awake = false, cheer = 0, met = false; const bells = [], p = new THREE.Vector3();
  let still = 0, asked = 0; const held = [], count = () => wake.filter(w => w.w >= 0).length;
  function touch(f, at, i) { still = 0; wake[f].set(at.x,at.y,at.z,0); for (let k = 0; k < 4; k++) bells.push([k*.42,f*2+k]); told.touched(i,count()); if (count() === 5) cheer = 4.2; }
  function update(dt, head, fwd, hands, player) {
    const d = Math.hypot(head.x-CX,head.z-CZ), up = head.y > 0 && d < OUT; dry.visible = up; wet.visible = d < 34; if (up) for (const m of cut) m.visible = true;
    if (!up) { met = false; still = asked = 0; }
    for (const w of wake) if (w.w >= 0) w.w += dt; for (let i = bells.length; i--;) if ((bells[i][0] -= dt) < 0) audio.chime(Math.min(11,bells.splice(i,1)[0][1]));
    if (cheer > 0 && (cheer -= dt) <= 0) { awake = true; told.awake(); } own.uAwake.value += ((awake ? 1 : 0)-own.uAwake.value)*Math.min(1,dt*.5);
    aim.visible = ray.visible = !!player.aim; if (player.aim) { const { from, to, ok } = player.aim; aim.position.set(to.x,to.y+.04,to.z); ray.position.copy(from); ray.scale.z = from.distanceTo(to); ray.lookAt(to); for (const m of [aim,ray]) m.material.color.setHex(ok ? 0xfff0b8 : 0x8a9aa0); }
    if (!up && head.y < -4) return;
    if (player.ashore && !met) { met = true; told.ashore(); }
    if (player.ashore && !awake && !(cheer > 0) && (still += dt) > (asked ? 50 : 22) && asked < 3) { still = 0; asked++; told.stuck(); }
    // A hand on a hanging root wakes its family. A hand on the trunk, its roots on the ground or a slim trunk counts too, for the nearest family still asleep: one for each touch. Without hands: walk right up to it.
    const feel = (q, reach, i) => { const x = q.x-CX, z = q.z-CZ; let best = null, far = reach; for (const r of roots) { if (wake[r.f].w >= 0 || q.y < r.low-reach || q.y > r.top) continue; const l = r.line(Math.max(q.y,r.low)), d = Math.hypot(x-l[0],z-l[2],Math.max(0,r.low-q.y)); if (d < far) { far = d; best = r.f; } }
      const wood = q.y > 0 && (land.posts.some(([a,b,r],n) => Math.hypot(x-a,z-b) < r+(n ? .15 : .10)) || (q.y < local(x,z)+.45 && Math.hypot(x-T[0],z-T[1]) < 5)); if (best === null && wood && !held[i+1]) { far = 99; for (const r of roots) { if (wake[r.f].w >= 0) continue; const l = r.line(Math.max(1.5,r.low)), d = Math.hypot(x-l[0],z-l[2]); if (d < far) { far = d; best = r.f; } } } held[i+1] = wood;
      if (best !== null) touch(best,q,i); };
    if (up && !player.hop) { if (hands) hands.forEach((h,i) => { if (h.y > -90) feel(h,.34,i); }); else feel(p.copy(head).addScaledVector(fwd,.45),.45,-1); }
  }
  update.reset = () => { for (const w of wake) w.w = -1; awake = false; cheer = 0; still = asked = 0; bells.length = 0; };
  return { group, wet, dry, cut, roots, flowers, wake, update, reset: update.reset, here: h => h.y > 0 && Math.hypot(h.x-CX,h.z-CZ) < OUT, get awake() { return awake; } };
}
