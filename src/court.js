// The courtyard above the Drowned Temple: the part of the temple that never sank. Steps lead up out of the pool to a ring of columns under the open sky. Its opening used to stop the diver at the surface.
// Made when the game loads, like the great tree (src/tree.js), from which it borrows the builders; the ground to walk on is in src/land.js. Nothing of it is in the baked cave files.
// To discover: touch the sundial and the day turns to evening, with stars, and lanterns rising from the water. Then touch the five coloured lanterns on their stands, and each flies. With all five up, stars fall. Touching the sundial again brings the day back.
import * as THREE from 'three';
import { SUN, SHAFTS, surfacePoint, rng } from './world.js';
import { material, U } from './shaders.js';
import { rock } from './cave.js';
import { makeLand } from './land.js';
import { Heap, leaf, tube, mix3 } from './tree.js';

const TAU = Math.PI*2, clamp = (x, a = 0, b = 1) => Math.min(b,Math.max(a,x)), lerp = (a, b, t) => a+(b-a)*t, step = (a, b, x) => { x = clamp((x-a)/(b-a)); return x*x*(3-2*x); };
const [CX,, CZ] = surfacePoint(SHAFTS[4]), OUT = 16.5, CUT = -1.4, FLOOR = .3, LEDGE = -1.3, FOOT = 5, TOP = 8.2, RIM = 12.4;      // the ledge under water, then eight steps from FOOT to TOP, then paving out to the garden wall
export const COURT = { x: CX, z: CZ };
const DIAL = { a: -Math.PI/2, r: 9.35, h: 1.02 }; DIAL.x = Math.cos(DIAL.a)*DIAL.r; DIAL.z = Math.sin(DIAL.a)*DIAL.r;
const STANDS = [.62,-.62,1.55,-1.55,Math.PI-.18].map(d => [Math.cos(DIAL.a+d)*8.95,Math.sin(DIAL.a+d)*8.95]), COLUMNS = 20, RING = 10.95, BROKEN = { 2: 1.5, 7: 2.5, 13: 1.1 };
const TINT = [[1,.42,.50],[.45,.80,1],[1,.80,.30],[.62,1,.55],[.80,.55,1]];
const column = i => { const a = DIAL.a+(i+.5)/COLUMNS*TAU; return [Math.cos(a)*RING,Math.sin(a)*RING,a]; };

export function buildCourtLand(sdf) {
  const N = 72, wall = Array.from({ length: N }, (_,i) => { const a = i/N*TAU; let r = 1; while (r < 7 && sdf.f(CX+Math.cos(a)*r,-1.7,CZ+Math.sin(a)*r) > 0) r += .1; return Math.min(4.75,r); });
  for (let k = 0; k < 3; k++) wall.splice(0,N,...wall.map((r,i) => (wall[(i+N-1)%N]+2*r+wall[(i+1)%N])/4));
  const edge = a => { const i = ((a/TAU%1+1)%1)*N, j = i|0; return lerp(wall[j%N],wall[(j+1)%N],i-j); };
  const local = (x, z, r = Math.hypot(x,z)) => { const t = r-edge(Math.atan2(z,x)); return t < 0 ? LEDGE+t*5 : LEDGE+(FLOOR-LEDGE)*clamp((r-FOOT)/(TOP-FOOT)); };      // a slope for the eyes, where the picture has steps: smoother to walk
  const land = makeLand({ x: CX, z: CZ, out: OUT, local, edge, rim: () => RIM, posts: [[DIAL.x,DIAL.z,.60],...STANDS.map(([x,z]) => [x,z,.26]),...Array.from({ length: COLUMNS }, (_,i) => [...column(i).slice(0,2),.55])] });
  land.sole = (x, z) => { const r = Math.hypot(x-CX,z-CZ), h = land.height(x,z); return r > FOOT && r < TOP && h > LEDGE-.01 ? LEDGE+(FLOOR-LEDGE)*Math.ceil((r-FOOT)/(TOP-FOOT)*8)/8 : h; };      // where a foot stands: on the steps themselves (a mermaid's legs, src/legs.js)
  land.reach = p => { const x = p.x-CX, z = p.z-CZ; return p.y < 2.4 && (Math.hypot(x-DIAL.x,z-DIAL.z) < 1 || STANDS.some(([a,b]) => Math.hypot(x-a,z-b) < .6)); };
  return land;
}

// ---------- light ----------
// uDusk: 0 by day, 1 in the evening. The low sun goes down behind the sundial.
const LIGHT = /* glsl */`uniform sampler2D uShade; uniform float uEve;
  const vec3 C = vec3(${CX.toFixed(3)},0.,${CZ.toFixed(3)}), WEST = vec3(-.34,.17,-.925);
  float shade(vec3 p) { vec2 q = (p.xz-C.xz-uSunDir.xz/uSunDir.y*p.y)/36.+.5; return texture2D(uShade,q).r; }
  vec3 courtLight(vec3 p, vec3 N, float open, float s) {
    float set = smoothstep(0.,.55,uDusk), down = smoothstep(.35,.85,uDusk), r = distance(p.xz,C.xz);
    vec3 day = mix(vec3(.86,.78,.62),vec3(1.12,1.42,1.62),N.y*.5+.5)*.80 + vec3(4.9,4.6,3.8)*mix(vec3(1.),vec3(.75,.38,.18),set)*s*max(dot(N,uSunDir),0.);
    vec3 eve = mix(vec3(.13,.09,.20),vec3(.25,.23,.58),N.y*.5+.5) + vec3(1.9,.66,.34)*max(dot(N,WEST),0.)*(1.-.45*down);
    float lamp = smoothstep(0.,9.,uEve)*exp(-max(0.,r-4.5)*.30)*exp(-max(0.,p.y-.8)*.32); vec3 in_ = normalize(vec3(C.x,.7,C.z)-p); eve += vec3(3.1,1.35,.42)*lamp*(.30+.70*max(0.,dot(N,in_)));
    return mix(day,eve,smoothstep(.05,.8,uDusk))*open; }
`;

export function buildCourt({ land, chunks, scenery, lite, audio, told }) {
  const R = rng(611), rr = (a, b) => a+(b-a)*R(), group = new THREE.Group(), wet = new THREE.Group(), dry = new THREE.Group(); group.add(wet,dry); const { edge } = land;
  const PIC = lite ? 512 : 1024, WIDE = 36, pic = document.createElement('canvas'), px = PIC/WIDE; pic.width = pic.height = PIC; const ink = pic.getContext('2d'); ink.fillStyle = '#fff'; ink.fillRect(0,0,PIC,PIC);
  const cast = (x, y, z) => [(x-SUN[0]/SUN[1]*y+WIDE/2)*px,(z-SUN[2]/SUN[1]*y+WIDE/2)*px], shadow = (a, b, w) => { ink.strokeStyle = '#000'; ink.lineCap = 'butt'; ink.lineWidth = w*px; ink.beginPath(); ink.moveTo(...cast(...a)); ink.lineTo(...cast(...b)); ink.stroke(); };
  const shadeTex = new THREE.CanvasTexture(pic); shadeTex.flipY = false; shadeTex.anisotropy = 4;
  const own = { uShade: { value: shadeTex }, uEve: { value: -1 }, uLift: { value: [-1,-1,-1,-1,-1] }, uAsk: { value: 1 } };      // uEve: seconds of evening; uLift: seconds since each coloured lantern was let go; uAsk: the dial shines until it has been touched

  // ---------- stone ----------
  const P = [], Nn = [], Co = [], K = [], I = [];      // K: how open to the sky, which pattern (0 plain, 1 paving, 2 tiles)
  const add = (p, n, c, open = 1, kind = 0) => { P.push(p[0]+CX,p[1],p[2]+CZ); Nn.push(...n); Co.push(...c); K.push(open,kind); return P.length/3-1; };
  const PALE = [.50,.43,.32], WARM = [.45,.36,.25], TILE = [.10,.34,.38];
  const ringOf = (f, c, kind = 0, n = lite ? 72 : 120) => { const rows = f(0).length; let o = P.length/3; for (let i = 0; i <= n; i++) { const a = i/n*TAU; for (const [r,y,nr,ny,open] of f(a)) add([Math.cos(a)*r,y,Math.sin(a)*r],[Math.cos(a)*nr,ny,Math.sin(a)*nr],c,open ?? 1,kind); } for (let i = 0; i < n; i++) for (let j = 0; j+1 < rows; j += 2) { const q = o+i*rows+j; I.push(q,q+rows+1,q+rows,q,q+1,q+rows+1); } };
  // the ledge, with a lip that closes the gap to the cave's own rock, and the steps
  ringOf(a => { const e = edge(a); return [[e+1.3,-3.1,-.9,-.3,.5],[e,-1.62,-.9,-.3,.8],[e,-1.62,-1,0,.9],[e,LEDGE,-1,0,1]]; },WARM);
  ringOf(a => [[edge(a),LEDGE,0,1,1],[FOOT+.02,LEDGE,0,1,.85]],TILE,2);
  const STEPS = 8, rise = (FLOOR-LEDGE)/STEPS, tread = (TOP-FOOT)/STEPS; for (let k = 0; k < STEPS; k++) { const r = FOOT+k*tread, y = LEDGE+k*rise; ringOf(() => [[r,y,-1,0,.72],[r,y+rise-.025,-1,0,1],[r,y+rise-.025,-.7,.7,1.15],[r+.025,y+rise,-.7,.7,1.15],[r+.025,y+rise,0,1,1],[r+tread+.02,y+rise,0,1,.80]],k%2 ? PALE : mix3(PALE,WARM,.5)); }
  ringOf(() => [[TOP,FLOOR,0,1,1],[9.6,FLOOR,0,1,1],[9.6,FLOOR,0,1,1],[RIM+.5,FLOOR,0,1,.8]],PALE,1);
  // the low garden wall
  ringOf(() => [[RIM+.35,FLOOR-.05,-1,0,.6],[RIM+.35,FLOOR+.95,-1,0,1],[RIM+.22,FLOOR+.95,-1,0,1],[RIM+.22,FLOOR+1.13,-1,0,1],[RIM+.22,FLOOR+1.13,0,1,1],[RIM+.95,FLOOR+1.13,0,1,1]],WARM);
  const solid = (g, x, y, z, c, { turn = 0, open = () => 1 } = {}) => { const p = g.attributes.position, n = g.attributes.normal, o = P.length/3, cs = Math.cos(turn), sn = Math.sin(turn); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i), u = n.getX(i), v = n.getZ(i), yy = p.getY(i); add([x+a*cs+b*sn,y+yy,z-a*sn+b*cs],[u*cs+v*sn,n.getY(i),v*cs-u*sn],c,open(yy,a,b)); } for (let i = 0; i < g.index.count; i++) I.push(o+g.index.getX(i)); g.dispose(); };
  const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)),n), box = (w, h, d) => new THREE.BoxGeometry(w,h,d);
  // columns: fluted shafts, a little wider in the middle, and the beams they still carry
  const SHAFT = 4.1, flutes = lite ? 10 : 14, shaft = (h, top) => { const n = flutes*2, ys = top ? [0,.10,.5,1] : [0,.3,.7,1], g = new THREE.CylinderGeometry(1,1,h,n,3,true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i)+h/2, k = Math.round(Math.atan2(p.getX(i),p.getZ(i))/TAU*n), j = Math.round(y/h*3), yy = ys[j]*h, r = lerp(.43,.35,yy/SHAFT)*(k&1 ? .90 : 1)*(1+.03*Math.sin(yy/SHAFT*Math.PI)), a = k/n*TAU; p.setXYZ(i,Math.sin(a)*r,yy+(top || j < 3 ? 0 : .22*Math.sin(a*2+h)),Math.cos(a)*r); } g.computeVertexNormals(); return g; };
  const tops = []; for (let i = 0; i < COLUMNS; i++) { const [x,z,a] = column(i), turn = -a, h = BROKEN[i] ?? SHAFT, whole = !BROKEN[i], c = mix3(PALE,WARM,R()*.6).map(v => v*rr(.92,1.08));
    solid(box(1.12,.20,1.12),x,FLOOR+.10,z,c,{ turn, open: y => y < 0 ? .6 : 1 }); solid(lathe([[.56,0],[.57,.08],[.50,.15],[.45,.17]],lite ? 12 : 20),x,FLOOR+.20,z,c); solid(shaft(h,whole),x,FLOOR+.36,z,c,{ open: (y,a,b) => (.72+.28*step(0,1,y))*(Math.round(Math.atan2(a,b)/TAU*flutes*2)&1 ? .62 : 1.12) }); shadow([x,FLOOR,z],[x,FLOOR+.4+h,z],.8);
    if (whole) { const y = FLOOR+.36+SHAFT; solid(lathe([[.35,-.02],[.40,.05],[.58,.24],[.60,.27]],lite ? 12 : 20),x,y,z,c); solid(box(1.22,.18,1.22),x,y+.36,z,c,{ turn }); shadow([x-.6,y+.36,z],[x+.6,y+.36,z],1.2); } else solid(new THREE.CircleGeometry(.36,12).rotateX(-Math.PI/2),x,FLOOR+.36+h-.06,z,c);
    tops.push({ x, z, a, whole, h }); }
  const beamY = FLOOR+.36+SHAFT+.45; for (let i = 0; i < COLUMNS; i++) { const p = tops[i], q = tops[(i+1)%COLUMNS]; if (!p.whole || !q.whole || i === 16) continue; const x = (p.x+q.x)/2, z = (p.z+q.z)/2, L = Math.hypot(q.x-p.x,q.z-p.z), turn = -Math.atan2(q.z-p.z,q.x-p.x), c = mix3(PALE,WARM,R()*.5); solid(box(L+.16,.46,.86),x,beamY+.23,z,c,{ turn, open: y => y < 0 ? .72 : 1 }); solid(box(L+.24,.17,1.08),x,beamY+.545,z,c,{ turn }); shadow([p.x,beamY+.3,p.z],[q.x,beamY+.3,q.z],1); }
  // what fell: two drums and a beam end, against the wall behind the broken columns
  for (const i of [2,7,13]) { const [x,z,a] = column(i), b = a+.13, X = Math.cos(b)*(RING+.85), Z = Math.sin(b)*(RING+.85), g = new THREE.CylinderGeometry(.38,.40,.95,lite ? 12 : 20).rotateZ(Math.PI/2); solid(g,X,FLOOR+.38,Z,PALE,{ turn: -b+1.35, open: y => .7+.3*step(-.3,.3,y) }); land.posts.push([X,Z,.5]); }
  // the sundial's foot, and the stands for the lanterns
  solid(lathe([[.60,0],[.60,.14],[.50,.16],[.46,.24],[.27,.34],[.23,.62],[.30,.86],[.44,.95],[.44,1.0]],lite ? 16 : 28),DIAL.x,FLOOR,DIAL.z,PALE,{ open: y => .7+.3*step(0,.5,y) }); shadow([DIAL.x,FLOOR,DIAL.z],[DIAL.x,FLOOR+1,DIAL.z],.9);
  for (const [x,z] of STANDS) { solid(lathe([[.26,0],[.26,.10],[.17,.16],[.13,.5],[.17,.70],[.25,.76],[.25,.82],[0,.82]],lite ? 10 : 16),x,FLOOR,z,PALE,{ open: y => .7+.3*step(0,.4,y) }); shadow([x,FLOOR,z],[x,FLOOR+.8,z],.34); }
  // tall jars with plants
  const JARS = [[3,1.35],[9,1.2],[16,1.35]].map(([i,k]) => { const a = column(i)[2]+TAU/COLUMNS/2; return [Math.cos(a)*11.5,Math.sin(a)*11.5,k]; }); for (const [x,z,k] of JARS) { solid(lathe([[.20,0],[.38,.25],[.44,.5],[.34,.8],[.24,.92],[.32,1.0],[.25,1.0],[.22,.9]].map(q => q.map(v => v*k)),lite ? 12 : 20),x,FLOOR,z,[.46,.25,.15]); land.posts.push([x,z,.44*k]); }

  shadeTex.needsUpdate = true;
  const g = new THREE.BufferGeometry(); for (const [n,a,s] of [['position',P,3],['normal',Nn,3],['aCol',Co,3],['aK',K,2]]) g.setAttribute(n,new THREE.Float32BufferAttribute(a,s)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(CX,1,CZ),OUT);
  const stone = material({ uniforms: own, side: THREE.DoubleSide, vertex: /* glsl */`attribute vec3 aCol; attribute vec2 aK; varying vec3 vW, vN, vC; varying vec2 vK; void main() { vW = position; vN = normal; vC = aCol; vK = aK; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragment: LIGHT + /* glsl */`varying vec3 vW, vN, vC; varying vec2 vK;
      float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main() { vec3 N = normalize(vN), b = abs(N), p = vW*.45; b /= b.x+b.y+b.z; vec4 t = texture2D(uDetail,p.zy)*b.x+texture2D(uDetail,p.xz)*b.y+texture2D(uDetail,p.xy)*b.z; vec4 m = texture2D(uDetail,vW.xz*.06+vW.y*.05);
        vec3 alb = vC*(.55+.75*t.b)*(.86+.28*m.r); vec2 q = vW.xz-C.xz; float r = length(q), a = atan(q.y,q.x), moss = smoothstep(.52,.80,m.b*.75+t.g*.35)*smoothstep(-.2,.6,N.y)*.55;
        if (vK.y > .5 && vK.y < 1.5) {                   // paving: rings of slabs, no two alike, moss in the joints
          float k = (r-9.1)/.82, i = floor(k), n = floor(TAU_*(9.1+(i+.5)*.82)/1.02), s = a/TAU_*n+hash(vec2(i,3.))*7., j = floor(s), w = min(.05,fwidth(r)*1.5); vec2 f = vec2(fract(k)*.82,fract(s)*1.02); float e = min(min(f.x,.82-f.x),min(f.y,1.02-f.y)), h = hash(vec2(i,mod(j,n)));
          if (r > 9.1) { alb *= .78+.38*h; alb = mix(alb,alb*vec3(1.06,.95,.84),hash(vec2(j,i))); float joint = 1.-smoothstep(.018,.040+w,e); alb = mix(alb,vec3(.07,.10,.035),joint*mix(.85,.25,smoothstep(.01,.06,w))); moss *= smoothstep(.35,0.,e)*.9; }
          else {                                           // the mosaic round the pool: a running wave in blue and white between gold lines
            float y = (r-8.34)/.62; vec2 c = vec2(a*8.65/.052,r/.052), g = abs(fract(c)-.5); float fine = smoothstep(.9,.35,fwidth(c.y)), tone = .80+.40*hash(floor(c)), u = fract(a/TAU_*44.); float wave_ = .5+.30*sin((u+.20*y)*TAU_);
            vec3 o = y < wave_ ? vec3(.035,.20,.42) : vec3(.66,.63,.52); if (y < .0 || y > 1.) o = abs(y-.5) < .62 ? vec3(.72,.46,.10) : vC*.9; else if (abs(y-wave_) < .09) o = vec3(.08,.44,.52);
            alb = o*mix(1.,tone*(1.-.45*smoothstep(.36,.48,max(g.x,g.y))),fine); moss *= .25; } }
        else if (vK.y > 1.5) { vec2 c = vec2(a*4.9/.11,r/.11), g = abs(fract(c)-.5); alb = mix(vec3(.05,.26,.34),vec3(.16,.46,.44),hash(floor(c)))*(1.-.4*smoothstep(.38,.48,max(g.x,g.y))*smoothstep(.9,.3,fwidth(c.y))); }
        alb = mix(alb,vec3(.10,.16,.045)*(.6+.8*t.b),moss); N = normalize(N+.5*vec3(t.r-.5,0.,t.g-.5));
        vec3 L = courtLight(vW,N,clamp(vK.x,0.,1.3),shade(vW)); if (vW.y < 0.) { L *= mix(1.,caustic(vW)*.55+.45,smoothstep(0.,-.15,vW.y)*(1.-uDusk)); if (cameraPosition.y <= 0.) L = vol(vW-vec3(q.x/r,0.,q.y/r)*.8).rgb*1.1+.25*L*(1.-uDusk*.8); }
        L += torch(vW,N)*.6; gl_FragColor = vec4(finish(applyWater(alb*L,vW)),1.); }`.replaceAll('TAU_','6.28318') });
  wet.add(new THREE.Mesh(g,stone));
  const cutter = rock({ cut: `if (vW.y > ${CUT.toFixed(2)} && distance(vW.xz,vec2(${CX.toFixed(3)},${CZ.toFixed(3)})) < ${OUT.toFixed(1)}) discard;` }), cut = chunks.filter(m => { const { c, r } = m.userData.cull, d = c.distanceTo(new THREE.Vector3(CX,2,CZ)); return d < r+OUT+2 && c.y+r > CUT; }); for (const m of cut) m.material = cutter;

  // what the baked cave had planted on the rock that is gone
  scenery.traverse(m => { const g = m.geometry?.attributes; if (!g?.iPos || !g.iScl) return; let n = 0; for (let i = 0; i < g.iPos.count; i++) if (g.iPos.getY(i) > CUT-.8 && Math.hypot(g.iPos.getX(i)-CX,g.iPos.getZ(i)-CZ) < OUT+1) { g.iScl.setXYZ(i,0,0,0); n++; } if (n) g.iScl.needsUpdate = true; });

  // ---------- plants ----------
  const green = new Heap(CX,CZ), leafAt = (p, n, L, W, c, sway = .3, slim = lite) => { const b = R()*TAU, d = [Math.cos(b)*.8,rr(-.7,.1),Math.sin(b)*.8]; leaf(green,p,d,[-Math.sin(b),rr(-.3,.3),Math.cos(b)],L,W,n,c,sway,1,b,slim); };
  const vine = (x, z, h, turns, flower) => { const a0 = R()*TAU, n = Math.round(h*(lite ? 24 : 34)); for (let i = 0; i < n; i++) { const t = i/n, a = a0+t*turns*TAU+rr(-.45,.45), y = FLOOR+.3+t*h, r = .44+rr(0,.05), q = [Math.cos(a),.35,Math.sin(a)], bloom = flower && R() < .34; leafAt([x+q[0]*r,y+rr(-.12,.12),z+q[2]*r],q,bloom ? .13 : rr(.17,.28)*(lite ? 1.25 : 1),bloom ? .06 : rr(.06,.09)*(lite ? 1.25 : 1),bloom ? [.72,.10,.34] : mix3([.05,.14,.03],[.18,.32,.07],R()),.15); } };
  tops.forEach(({ x, z, h, whole },i) => { if (i%3 !== 1 || !whole) vine(x,z,whole ? rr(2.4,4.1) : h,rr(.8,1.6)*(i%2 ? 1 : -1),i%4 === 0); });
  const bush = (x, y, z, s, c0, c1, n, flower) => { for (let j = 0; j < n; j++) { const u = rr(-.35,1), b = R()*TAU, q = Math.sqrt(1-u*u), N = [Math.cos(b)*q,u,Math.sin(b)*q], bloom = flower && R() < .2; leafAt([x+N[0]*s,y+N[1]*s*.85,z+N[2]*s],N,bloom ? .2 : rr(.30,.55)*(lite ? 1.35 : 1),bloom ? .1 : .13*(lite ? 1.35 : 1),bloom ? flower : mix3(c0,c1,clamp(u*.6+rr(0,.5))),.3); } };
  for (const [x,z,k] of JARS) bush(x,FLOOR+1.05*k,z,.42*k,[.06,.16,.03],[.22,.38,.08],lite ? 40 : 90,[.85,.42,.12]);
  const bushes = lite ? 44 : 64; for (let i = 0; i < bushes; i++) { const a = i/bushes*TAU+rr(-.05,.05), r = rr(14,14.9); bush(Math.cos(a)*r,rr(1.5,2.1)+(r-14)*.5,Math.sin(a)*r,rr(.95,1.5),[.035,.10,.028],[.14,.26,.06],lite ? 84 : 130,i%7 === 0 && [.72,.12,.36]); }
  // cypresses, dark and slender, behind the wall: a solid heart with leaves over it
  for (let i = 0; i < 13; i++) { const a = DIAL.a+(i+.5)/13*TAU+rr(-.09,.09), r = rr(14.9,15.9), x = Math.cos(a)*r, z = Math.sin(a)*r, H = rr(5.2,8.2), w = H*.115, wide = t => w*(.35+1.1*Math.sin(Math.min(1,t*1.15+.12)*Math.PI)**.8*(1-t*.35))*(1-t**5); tube(green,[0,.25,.5,.75,1].map(t => [x,1+t*H,z]),w,.04,{ seg: 6, sides: 8, col: [.028,.065,.026], sun: .6, lump: 0 }); for (let j = 0, n = lite ? 150 : 260; j < n; j++) { const t = (j+.5)/n, b = j*2.4, q = wide(t), N = [Math.cos(b)*.9,.3,Math.sin(b)*.9]; leaf(green,[x+Math.cos(b)*q,1+t*H,z+Math.sin(b)*q],[Math.cos(b)*.25,1,Math.sin(b)*.25],[-Math.sin(b),0,Math.cos(b)],rr(.5,.85),rr(.10,.16)*(lite ? 1.4 : 1),N,mix3([.03,.085,.03],[.085,.17,.05],R()),.12,1,b,true); } }
  // the ground beyond the wall
  { const o = green, n = 90, at = [], rows = [[RIM+.92,1.0],[13.45,1.75],[14.1,2.35],[15,2.75],[OUT+.3,2.8]]; for (let i = 0; i <= n; i++) { const a = i/n*TAU, w = .5+.3*Math.sin(a*7+1)+.25*Math.sin(a*17); at.push(rows.map(([r,y],k) => o.v([Math.cos(a)*r,y+(k ? w*.5 : 0),Math.sin(a)*r],k < 3 ? [-Math.cos(a)*.7,.6,-Math.sin(a)*.7] : [0,1,0],mix3([.018,.05,.014],[.055,.12,.028],k/4),0,1,0))); } for (let i = 0; i < n; i++) for (let j = 0; j+1 < rows.length; j++) o.i.push(at[i][j],at[i+1][j+1],at[i+1][j],at[i][j],at[i][j+1],at[i+1][j+1]); }
  dry.add(green.mesh(material({ uniforms: own, side: THREE.DoubleSide, vertex: /* glsl */`attribute vec3 aCol, aK; varying vec3 vW, vN, vC; void main() { vec3 p = position; float a = uTime*.9+aK.z+p.x*.35+p.z*.25; p.xz += aK.x*.09*vec2(sin(a)+.4*sin(a*2.3),cos(a*.83)); p.y += aK.x*.03*sin(a*1.7); vW = p; vN = normal; vC = aCol; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragment: LIGHT + /* glsl */`varying vec3 vW, vN, vC; void main() { vec3 N = normalize(vN), v = normalize(vW-cameraPosition); vec3 L = courtLight(vW,normalize(N+vec3(0.,.35,0.)),1.,.85); L += vec3(2.6,3.,.7)*pow(max(dot(v,uSunDir),0.),3.)*(1.-uDusk) + vec3(1.6,.5,.2)*pow(max(dot(v,WEST),0.),6.)*uDusk; vec3 tone = vC*(.45+1.1*texture2D(uDetail,vec2(vW.x+vW.z*.6,vW.y*1.3+vW.z)*.55).b); gl_FragColor = vec4(finish(applyWater(tone*L,vW)),1.); }` })));

  // ---------- the sundial ----------
  const dial = new THREE.Group(); dial.position.set(CX+DIAL.x,FLOOR+DIAL.h+.10,CZ+DIAL.z); dial.rotation.y = Math.atan2(-DIAL.x,-DIAL.z); { const lean = new THREE.Group(); lean.rotation.x = .30; dial.add(lean);
    const gold = (face) => material({ uniforms: own, side: THREE.DoubleSide, vertex: /* glsl */`varying vec3 vW, vN, vP; void main() { vP = position; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = mat3(modelMatrix)*normal; gl_Position = projectionMatrix*viewMatrix*w; }`,
      fragment: LIGHT + /* glsl */`varying vec3 vW, vN, vP; void main() { vec3 N = normalize(vN), v = normalize(vW-cameraPosition); if (dot(N,v) > 0.) N = -N; vec3 alb = vec3(.80,.50,.14); float mark = 0., glow = 0.;
        ${face ? `vec2 q = vP.xz; float r = length(q), a = atan(q.x,-q.y)+uDusk*2.6, w = fwidth(r)*1.2;
        float h = abs(fract(a/6.28318*24.)-.5)*6.28318/24.*r, big = abs(fract(a/6.28318*8.)-.5)*6.28318/8.*r;      // the hours turn with the day
        mark = max(smoothstep(.012+w,.004,abs(r-.56)),smoothstep(.012+w,.004,abs(r-.40))); mark = max(mark,smoothstep(.010+w,.003,abs(h-.0))*step(.40,r)*step(r,.56)); mark = max(mark,smoothstep(.026+w,.012,big)*step(.20,r)*step(r,.38)); mark = max(mark,smoothstep(.014+w,.006,abs(r-.17)));
        float s = mix(-.9,1.5,uDusk), d = abs(q.x*cos(s)+q.y*sin(s)), along = q.x*sin(s)-q.y*cos(s); float dark = smoothstep(.035+w,.018,d)*step(0.,along)*step(along,.50)*(1.-smoothstep(.4,.8,uDusk)); alb *= 1.-.65*dark;      // the shadow goes round as it does
        glow = smoothstep(.17,.10,r);` : ''}
        alb = mix(alb,vec3(.16,.07,.02),mark*.85); vec3 h_ = reflect(v,N); h_.y = abs(h_.y); vec3 c = alb*courtLight(vW,N,1.,shade(vW)*.9) + vec3(.9,.58,.20)*skyCol(h_)*mix(.16,.5,uDusk)*(1.-mark);
        c += vec3(2.6,1.5,.45)*(uAsk_*(.18+.34*pow(.5+.5*sin(uTime*2.4),2.)) + glow*uDusk*1.4 + mark*uDusk*.9); gl_FragColor = vec4(finish(applyWater(c,vW)),1.); }`.replace('varying vec3 vW, vN, vP;','varying vec3 vW, vN, vP; uniform float uAsk;').replace('uAsk_','uAsk') });
    lean.add(new THREE.Mesh(new THREE.RingGeometry(0,.62,lite ? 40 : 64,3).rotateX(-Math.PI/2),gold(true))); const rim = new THREE.Mesh(new THREE.CylinderGeometry(.62,.60,.07,lite ? 40 : 64,1,true).translate(0,-.035,0),gold(false)); lean.add(rim);
    const fin = new THREE.Shape([[0,0],[.34,0],[.03,.36],[0,.36]].map(q => new THREE.Vector2(...q))); const shine = new THREE.Mesh(new THREE.PlaneGeometry(2,2),material({ uniforms: own, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertex: `varying vec2 vQ; void main() { vQ = position.xy; vec4 c = viewMatrix*modelMatrix*vec4(0.,.1,0.,1.); c.xyz += normalize(-c.xyz)*.75; c.xy += position.xy*1.25; gl_Position = projectionMatrix*c; }`,
      fragment: `uniform float uAsk; varying vec2 vQ; void main() { float a = max(0.,1.-dot(vQ,vQ)); if (uAsk < .01) discard; gl_FragColor = vec4(vec3(1.,.72,.26)*a*a*a*uAsk*(.16+.26*pow(.5+.5*sin(uTime*2.4),2.)),1.); }` })); shine.renderOrder = 14; dial.add(shine);      // it glints until someone touches it
    lean.add(new THREE.Mesh(new THREE.ExtrudeGeometry(fin,{ depth: .03, bevelEnabled: false }).translate(-.02,0,-.015).rotateY(Math.PI/2),gold(false))); dry.add(dial); }

  // ---------- lanterns ----------
  // kind: 0 to 4, a coloured one on its stand; 5, one that stays on the water; 6, one that rises from it, again and again
  { const rise_ = lite ? 30 : 46, rest = lite ? 9 : 14, at = [], tint = []; STANDS.forEach(([x,z],i) => { at.push(x+CX,z+CZ,i*1.7,i); tint.push(...TINT[i],1.55); });
    for (let i = 0; i < rest+rise_; i++) { const a = i*2.39996, r = Math.sqrt((i%rest+.5)/rest)*4.3; at.push(Math.cos(a)*r+CX,Math.sin(a)*r+CZ,i < rest ? i*.61 : (i-rest)*1.15,i < rest ? 5 : 6); tint.push(...[[1,.60,.22],[1,.70,.32],[1,.50,.20]][i%3],rr(.85,1.15)); }
    const n = at.length/4, iAt = new THREE.InstancedBufferAttribute(new Float32Array(at),4), iTint = new THREE.InstancedBufferAttribute(new Float32Array(tint),4);
    const WHERE = /* glsl */`uniform float uEve, uLift[5]; attribute vec4 iAt, iTint; varying vec3 vC; varying float vLit;
      vec4 where() { float t = uTime, e = uEve, k = iAt.w, s = iTint.w, seed = iAt.z; vec3 p = vec3(iAt.x,0.,iAt.y); vC = iTint.rgb; vLit = 1.; float age = -1.;
        if (k < 4.5) { age = uLift[int(k+.5)]; p.y = ${(FLOOR+.82+.265).toFixed(3)}; vLit = mix(.10,.55+.45*sin(t*2.2+seed),smoothstep(.45,.8,uDusk)); if (age >= 0.) { vLit = 1.1; s *= 1.-smoothstep(70.,80.,age); } else if (age < -1.5) s = 0.; }
        else if (k < 5.5) { s *= smoothstep(0.,2.5,e-1.-seed*.8); p.xz += .35*vec2(sin(t*.13+seed*5.),cos(t*.11+seed*3.)); p.y = .17+.02*sin(t*1.1+seed*4.); }
        else { float w = e-5.-seed; if (w < 0.) s = 0.; else { float c = mod(w,58.); s *= smoothstep(0.,2.5,c)*(1.-smoothstep(48.,57.,c)); age = c-4.; p.y = .17; } }
        if (age > 0.) { float u = age*age/(age+5.); p.y += u*.62; p.xz += .10*u*vec2(sin(seed*9.),cos(seed*7.)-.35)+min(1.,u*.2)*.5*vec2(sin(t*.37+seed*4.),cos(t*.29+seed*6.)); }
        if (k > 4.5) s *= smoothstep(.25,.55,uDusk); return vec4(p,s); }`;
    const body = new THREE.InstancedBufferGeometry(), b0 = new THREE.CylinderGeometry(.15,.115,.34,lite ? 8 : 12,1,true), c0 = new THREE.CylinderGeometry(.07,.16,.05,lite ? 8 : 12,1,true).translate(0,.195,0), m0 = [b0,c0], pos = [], top = [], idx = []; m0.forEach((g,k) => { const o = pos.length/3, p = g.attributes.position; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i),p.getY(i),p.getZ(i)); top.push(k); } for (let i = 0; i < g.index.count; i++) idx.push(o+g.index.getX(i)); });
    body.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); body.setAttribute('aTop',new THREE.Float32BufferAttribute(top,1)); body.setIndex(idx); body.setAttribute('iAt',iAt); body.setAttribute('iTint',iTint); body.instanceCount = n;
    const lamps = new THREE.Mesh(body,material({ uniforms: own, side: THREE.DoubleSide, vertex: WHERE + /* glsl */`attribute float aTop; varying vec3 vW, vP; varying float vTop; void main() { vec4 w = where(); float a = .12*sin(uTime*.8+iAt.z*3.); vP = position; vTop = aTop; vec3 q = position*w.w; q.xy = mat2(cos(a),sin(a),-sin(a),cos(a))*q.xy; vW = w.xyz+q; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragment: LIGHT + /* glsl */`varying vec3 vW, vP, vC; varying float vLit, vTop; void main() { vec3 N = normalize(vec3(vP.x,.2,vP.z)); float rib = smoothstep(.93,.99,abs(sin(atan(vP.x,vP.z)*4.))), y = vP.y/.34+.5; vec3 paper = mix(vC,vec3(.9,.85,.75),.25)*.75; vec3 c = paper*courtLight(vW,N,1.,.8)*(1.-.5*rib) + vC*vC*vLit*mix(4.6,1.5,y)*(1.-.45*rib) + vec3(1.2,.8,.35)*vLit*exp(-y*3.)*.9; if (vTop > .5) c = vec3(.10,.055,.03)*courtLight(vW,N,1.,.8)+vC*.12*vLit; gl_FragColor = vec4(finish(c),1.); }` })); lamps.frustumCulled = false; dry.add(lamps);
    const quad = () => { const h = new THREE.InstancedBufferGeometry(); h.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); h.setIndex([0,1,2,0,2,3]); h.setAttribute('iAt',iAt); h.setAttribute('iTint',iTint); h.instanceCount = n; return h; }, soft = `varying vec2 vQ; varying vec3 vC; varying float vLit; void main() { float a = max(0.,1.-dot(vQ,vQ)); if (a < .01) discard; gl_FragColor = vec4(vC*a*a*a*vLit,1.); }`, light = { uniforms: own, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const halo = new THREE.Mesh(quad(),material({ ...light, vertex: WHERE + `varying vec2 vQ; void main() { vec4 w = where(); vQ = position.xy; vLit *= .42*smoothstep(.3,.7,uDusk); vec4 c = viewMatrix*vec4(w.xyz,1.); c.xyz += normalize(-c.xyz)*.2; c.xy += position.xy*.62*w.w; gl_Position = projectionMatrix*c; }`, fragment: soft })); halo.frustumCulled = false; halo.renderOrder = 14; dry.add(halo);
    // their light lying on the water, drawn out towards you
    const pool = new THREE.Mesh(quad(),material({ ...light, vertex: WHERE + `varying vec2 vQ; void main() { vec4 w = where(); vQ = position.xy; float h = w.y, near = iAt.w > 4.5 ? 1. : 0.; vLit *= .55*near*smoothstep(7.,0.,h)*smoothstep(.3,.7,uDusk)*w.w; vec2 to = normalize(cameraPosition.xz-w.xz+1e-4), side = vec2(-to.y,to.x); w.xz += to*(h*.9+.35); w.xz += side*position.x*(.26+h*.05+.03*sin(uTime*2.+iAt.z))+to*position.y*(.85+h*.25); if (distance(w.xz,C2) > 7.3) vLit = 0.; gl_Position = projectionMatrix*viewMatrix*vec4(w.x,.015,w.z,1.); }`.replace('C2',`vec2(${CX.toFixed(2)},${CZ.toFixed(2)})`), fragment: soft, side: THREE.DoubleSide })); pool.frustumCulled = false; pool.renderOrder = 13; dry.add(pool); }

  // ---------- falling stars, once all five lanterns fly ----------
  const fall = { uFall: { value: -1 } }, N_ = 26; { const h = new THREE.InstancedBufferGeometry(), a = []; h.setAttribute('position',new THREE.Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3)); h.setIndex([0,1,2,0,2,3]); for (let i = 0; i < N_; i++) a.push(DIAL.a+rr(-1.25,1.25),rr(.42,.95),i*.55+rr(0,.5),rr(.7,1.3)); h.setAttribute('iAt',new THREE.InstancedBufferAttribute(new Float32Array(a),4)); h.instanceCount = N_;
    const m = new THREE.Mesh(h,material({ uniforms: fall, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertex: /* glsl */`uniform float uFall; attribute vec4 iAt; varying vec2 vQ; varying float vB; void main() { float t = (uFall-iAt.z)/1.3; vQ = position.xy; vB = uFall < 0. || t < 0. || t > 1. ? 0. : sin(t*3.14159); float a = iAt.x+(t-.5)*.30*iAt.w, e = iAt.y-(t-.5)*.26*iAt.w, k = position.x*.13*iAt.w; a -= .75*k; e += .65*k; vec3 d = vec3(cos(a)*cos(e),sin(e)+position.y*.0028*(1.-position.x),sin(a)*cos(e)); gl_Position = projectionMatrix*viewMatrix*vec4(cameraPosition+d*(vB > 0. ? 120. : 0.),1.); }`,
      fragment: `varying vec2 vQ; varying float vB; void main() { float a = (1.-vQ.x)*(1.-vQ.x)*(1.-vQ.y*vQ.y)*vB; gl_FragColor = vec4(vec3(.95,.97,1.)*a,1.); }` })); m.frustumCulled = false; m.renderOrder = 6; dry.add(m); }

  // the ring that shows where a step will take you
  const aim = new THREE.Mesh(new THREE.RingGeometry(.24,.34,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: .9, depthWrite: false, toneMapped: false })), ray = new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,1,5).translate(0,.5,0).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: .5, depthWrite: false, toneMapped: false })); for (const m of [aim,ray]) { m.renderOrder = 16; m.frustumCulled = false; m.visible = false; } dry.add(aim,ray);

  let goal = 0, dusk = 0, met = false, still = 0, asked = 0, told_ = false; const held = [], bells = [], p = new THREE.Vector3(), lift = own.uLift.value, flown = () => lift.filter(v => v >= 0).length;
  const turn = i => { goal = goal ? 0 : 1; still = asked = 0; told_ = false; own.uAsk.value = 0; for (let k = 0; k < 5; k++) bells.push([k*.5,goal ? 7-k : 3+k]); told.turned(goal,i); };
  const here = h => h.y > 0 && Math.hypot(h.x-CX,h.z-CZ) < OUT;
  function update(dt, head, fwd, hands, player) {
    const d = Math.hypot(head.x-CX,head.z-CZ), up = here(head); dry.visible = up; wet.visible = d < 34 && head.y > -30; if (up) for (const m of cut) m.visible = true;
    dusk += clamp(goal-dusk,-dt/6,dt/9); U.uDusk.value = d < 30 ? dusk : 0;      // nine seconds to evening, six back
    if (dusk > .55) own.uEve.value = Math.max(0,own.uEve.value)+dt; else if (dusk < .2) { own.uEve.value = -1; fall.uFall.value = -1; lift.fill(-1); }
    for (let i = 0; i < 5; i++) if (lift[i] >= 0) lift[i] += dt; if (fall.uFall.value >= 0) fall.uFall.value += dt;
    for (let i = bells.length; i--;) if ((bells[i][0] -= dt) < 0) audio.chime(bells.splice(i,1)[0][1]);
    if (!up) { met = false; still = asked = 0; aim.visible = ray.visible = false; if (d > 60) { goal = 0; own.uAsk.value = 1; } return; }
    aim.visible = ray.visible = !!player.aim; if (player.aim) { const { from, to, ok } = player.aim; aim.position.set(to.x,to.y+.04,to.z); ray.position.copy(from); ray.scale.z = from.distanceTo(to); ray.lookAt(to); for (const m of [aim,ray]) m.material.color.setHex(ok ? 0xfff0b8 : 0x8a9aa0); }
    if (player.ashore && !met) { met = true; if (!goal) told.ashore(); }
    if (goal && dusk > .97 && !told_) { told_ = true; told.evening(); }
    if (player.ashore && (own.uAsk.value || (goal && dusk > .97 && flown() < 5)) && (still += dt) > (asked ? 50 : 24) && asked < 3) { still = 0; asked++; told.stuck(!!goal); }
    // a hand on the sundial, or on its foot, turns the day; one turn for each touch. A hand on a coloured lantern lets it go. Without hands: walk up to it
    const feel = (q, more, i) => { const x = q.x-CX, z = q.z-CZ, on = Math.hypot(x-DIAL.x,z-DIAL.z) < .74+more && q.y < 2.1, moving = Math.abs(goal-dusk) > .02; if (on && !held[i+1] && !moving) turn(i); held[i+1] = on;
      if (!goal || dusk < .7) return; STANDS.forEach(([a,b],k) => { if (lift[k] < 0 && Math.hypot(x-a,z-b) < .36+more && q.y < 2.1) { lift[k] = 0; still = 0; const n = flown(); for (let j = 0; j < 3; j++) bells.push([j*.3,k*2+j]); told.let(n,i); if (n === 5) { fall.uFall.value = -.001; fall.uFall.value = 0; } } }); };
    if (!player.hop) { if (hands) hands.forEach((h,i) => { if (h.y > -90) feel(h,0,i); else held[i+1] = false; }); else feel(p.copy(head).addScaledVector(fwd,.45),.12,-1); }
  }
  return { group, wet, dry, cut, update, here, own, turn, get dusk() { return dusk; }, set dusk(v) { dusk = goal = v; if (v) own.uEve.value = 20; }, get flown() { return flown(); }, lift, reset() { goal = dusk = 0; own.uAsk.value = 1; own.uEve.value = -1; fall.uFall.value = -1; lift.fill(-1); bells.length = 0; told_ = false; still = asked = 0; }, STANDS, DIAL };
}
