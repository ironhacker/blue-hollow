import * as THREE from 'three';
import { rng } from './world.js';
import { material } from './shaders.js';
import { merge } from './scenery.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Bodies are lofted along +z (nose) from a profile of [z, halfWidth, halfHeight, yOffset].
function loft(profile, seg = 10) {
  const pos = [], idx = []; for (const [z,w,h,y=0] of profile) for (let i = 0; i <= seg; i++) { const a = i/seg*6.2832; pos.push(Math.cos(a)*w, Math.sin(a)*h+y, z); }
  for (let r = 0; r < profile.length-1; r++) for (let i = 0; i < seg; i++) { const a = r*(seg+1)+i, b = a+seg+1; idx.push(a,b,a+1, a+1,b,b+1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function sheet(pts, tris) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(),3)); g.setIndex(tris.flat()); g.computeVertexNormals(); return g; }

const SCHOOLS = [ // centre, count, spread, orbit, size, colour A, colour B, speed
  [[-4,-9,-3], 70, 1.5, 7, .26, [1,.62,.12], [.95,.85,.5], 1.1], [[5,-15,4], 90, 2.0, 8, .20, [.35,.6,.95], [.8,.95,1], 1.5], [[0,-5,2], 40, 1.2, 9, .32, [.75,.8,.85], [.95,.9,.6], 1.3],
  [[14,-28,-54], 50, 1.8, 10, .24, [.7,.75,.85], [1,.95,.9], .9], [[56,-37,-84], 34, 1.6, 7, .17, [.5,.3,1], [.3,.9,1], .7], [[84,-49,-30], 44, 2.2, 9, .16, [.1,.8,.8], [.5,1,.9], .6],
  [[72,-44,16], 70, 1.9, 8, .28, [.9,.85,.55], [.3,.55,.6], 1.0], [[72,-48,30], 40, 1.5, 6, .2, [1,.35,.2], [1,.8,.6], .9],
  [[34,-31,66], 130, 3.0, 11, .30, [.45,.65,.85], [.95,1,1], 1.7], [[28,-37,70], 80, 1.8, 7, .22, [1,.5,.15], [1,.9,.3], 1.0], [[42,-35,60], 60, 1.6, 6, .2, [.95,.25,.55], [1,.85,.4], .9], [[30,-27,82], 110, 3.2, 10, .42, [.4,.55,.7], [.85,.95,1], 1.9],
];
export function buildFish(sdf) {
  const body = merge([
    { g: loft([[-.5,.012,.05],[-.32,.05,.11],[-.08,.11,.21],[.16,.125,.24],[.34,.09,.17],[.46,.045,.08],[.5,.002,.004]], 8) },
    { g: sheet([[0,0,-.46],[0,.24,-.78],[0,.03,-.66],[0,-.24,-.78]], [[0,1,2],[0,2,3]]), tag: () => 1 },
    { g: sheet([[0,.2,.2],[0,.36,-.02],[0,.12,-.28]], [[0,1,2]]), tag: () => 1 }, { g: sheet([[0,-.2,.05],[0,-.32,-.12],[0,-.1,-.3]], [[0,1,2]]), tag: () => 1 },
    { g: sheet([[.1,-.03,.2],[.27,-.12,.02],[.11,-.08,.08]], [[0,1,2]]), tag: () => 1 }, { g: sheet([[-.1,-.03,.2],[-.27,-.12,.02],[-.11,-.08,.08]], [[0,1,2]]), tag: () => 1 } ]);
  const mat = material({ side: THREE.DoubleSide,
    vertex: /* glsl */`attribute float aTag; attribute vec4 iA, iB; attribute vec3 iC1, iC2; varying vec3 vW, vN, vP, vC1, vC2; varying float vT;
      // iA = centre, orbit radius; iB = phase, vertical offset, radial offset, size*sign(speed)
      uniform float uSpeed;
      vec3 path(float t) { float a = t*uSpeed/iA.w + iB.x; float r = iA.w*(.72 + .22*sin(a*2.+iA.x) ) + iB.z;
        return iA.xyz + vec3(cos(a)*r, iB.y + sin(a*1.7+iA.z)*1.3 + .15*sin(t*.9+iB.x*50.), sin(a)*r*.85); }
      void main() { vec3 p = position*iB.w; float t = uTime; vec3 c = path(t), d = normalize(path(t+.08)-c);
        vec3 away = c - uHead; float n = exp(-dot(away,away)*.22); c += normalize(away+.001)*n*1.6;            // part around the diver
        vec3 r = normalize(cross(vec3(0.,1.,0.),d)), u = cross(d,r); float w = sin(t*(7.+uSpeed*3.) + iB.x*60. + position.z*5.)*(.02+.16*pow(.5-position.z,2.))*iB.w; p.x += w;
        vN = normalize(r*normal.x + u*normal.y + d*normal.z); vW = c + r*p.x + u*p.y + d*p.z; vP = position; vT = aTag; vC1 = iC1; vC2 = iC2; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragment: /* glsl */`varying vec3 vW, vN, vP, vC1, vC2; varying float vT; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V)<0.) N = -N; vec4 v = vol(vW);
        float band = smoothstep(-.05,.10,vP.y + .03*sin(vP.z*22.)); vec3 alb = mix(vC2*.8, vC1, band); alb = mix(alb, vC1*.55, vT*.7);
        if (vT < .5) alb *= smoothstep(.028,.045,length(vP.yz-vec2(.045,.34))) + .02; alb *= alb;
        float sh = pow(max(dot(reflect(-V,N), normalize(vec3(.2,1.,.1))),0.),10.);
        vec3 L = v.rgb*(1.3+.7*N.y) + sunLight(vW,v.a,.15+.45*max(N.y,0.)) + torch(vW,N)*3.; vec3 c = alb*L + sh*(v.rgb*1.6 + torch(vW,N)*.8) + vC1*vC1*v.rgb*.35; gl_FragColor = vec4(finish(applyWater(c,vW)),1.); }`,
    uniforms: { uSpeed: { value: 1 } } });
  const g = new THREE.Group(), r = rng(77);
  for (const [c, n, spread, orbit, size, a, b, speed] of SCHOOLS) {
    const p = sdf.push(V(...c), 4), R = Math.min(orbit, Math.max(2.5, sdf.at(p)*1.05)), A = [], B = [], C = [], D = [];
    for (let i = 0; i < n; i++) { const q = () => (r()+r()+r()-1.5)*spread; A.push(p.x,p.y,p.z,R); B.push(q()*.42/spread*2.2+(i%3)*.12, q()*.55, q()*.6, size*(.7+r()*.6)); const k = .85+r()*.3; C.push(...a.map(x=>x*k)); D.push(...b.map(x=>x*k)); }
    const geo = new THREE.InstancedBufferGeometry(); geo.index = body.index; Object.assign(geo.attributes, body.attributes); geo.instanceCount = n;
    [['iA',A,4],['iB',B,4],['iC1',C,3],['iC2',D,3]].forEach(([k,v,s]) => geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), s)));
    geo.boundingSphere = new THREE.Sphere(p, R+5); const m = mat.clone(); for (const k in mat.uniforms) if (k !== 'uSpeed') m.uniforms[k] = mat.uniforms[k]; m.uniforms.uSpeed = { value: speed };
    const mesh = new THREE.Mesh(geo, m); mesh.userData.cull = { c: p, r: R+4 }; g.add(mesh);
  }
  return g;
}

export function buildJellies(sdf) {
  const bell = new THREE.SphereGeometry(.5, 28, 11, 0, 6.2832, 0, 1.75), parts = [{ g: bell, tag: () => 0 }];
  for (let i = 0; i < 14; i++) { const a = i/14*6.2832, big = i%2, g = new THREE.PlaneGeometry(big?.09:.022, 1, 1, 12), p = g.attributes.position, L = big ? 1.3 : 2.3; for (let j = 0; j < p.count; j++) { const t = .5-p.getY(j); p.setXYZ(j, p.getX(j)*(1-t*.7), -t*L-.05, big ? .16 : .44); } g.rotateY(a); g.computeVertexNormals(); parts.push({ g, tag: (x,y) => .01+Math.min(1,-y/2.4) }); }
  const body = merge(parts), r = rng(5), g = new THREE.Group();
  const mat = material({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertex: /* glsl */`attribute float aTag; attribute vec4 iA; attribute vec3 iC; attribute float iS; varying vec3 vW,vN,vC,vP; varying float vT;
      void main() { vec3 p = position; float ph = uTime*(.9+iS*.5) + iS*40., k = sin(ph), rise = sin(ph-.9);
        if (aTag <= 0.) { float e = smoothstep(.45,-.1,p.y); p.xz *= 1. + e*.22*k; p.y *= 1. - .16*k; } else { p.xz *= 1. + .2*sin(ph - aTag*5.)*(1.-aTag); p.x += aTag*aTag*.5*sin(uTime*.7 + iS*20. + aTag*4.); p.z += aTag*aTag*.5*cos(uTime*.6 + iS*30. + aTag*3.5); }
        vec3 c = iA.xyz + vec3(sin(uTime*.05+iS*30.)*1.6, sin(uTime*.09+iS*50.)*1.4 + rise*.09, cos(uTime*.043+iS*20.)*1.6);
        vW = c + p*iA.w; vN = normal; vP = position; vT = aTag; vC = iC; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragment: /* glsl */`varying vec3 vW,vN,vC,vP; varying float vT; void main() { vec3 V = normalize(cameraPosition-vW), N = normalize(vN); float f = 1.-abs(dot(N,V)), d = distance(vW,cameraPosition), a = atan(vP.x,vP.z);
      vec3 c; if (vT <= 0.) { float rib = .5+.5*cos(a*16.), org = smoothstep(.26,.12,length(vec2(length(vP.xz)-.17, (vP.y-.22)*.8))*(1.+.35*cos(a*4.))); c = vC*(.07 + .75*f*f + .16*rib*smoothstep(.45,.0,vP.y)) + mix(vC,vec3(1.,.8,.9),.5)*org*.35; c += vC*.5*smoothstep(.0,-.08,vP.y); }
      else c = vC*(1.-vT)*(.35 + .35*sin(vT*60. - uTime*3.)*step(.02,vT));
      c += c*torch(vW,V)*.7; gl_FragColor = vec4(c*uGlow*exp(-uFogK*d*.8)*1.1, 1.); }` });
  for (const [c, n, spread, cols] of [[[84,-46,-30], 26, [14,6,16], [[.15,.8,1],[.9,.3,.9],[.3,1,.8]]], [[72,-36,22], 9, [12,6,12], [[.5,.8,1],[1,.75,.6]]], [[34,-28,74], 7, [12,6,14], [[1,.55,.6],[.6,.7,1]]], [[56,-34,-84], 6, [9,5,9], [[.75,.45,1]]]]) {
    const A = [], C = [], S = []; for (let i = 0, t = 0; i < n && t < 400; t++) { const p = V(...c.map((x,k) => x+(r()*2-1)*spread[k])); if (sdf.at(p) < 2.6) continue; const s = .5+r()*r()*1.5; A.push(p.x,p.y,p.z,s); C.push(...cols[r()*cols.length|0]); S.push(r()); i++; }
    const geo = new THREE.InstancedBufferGeometry(); geo.index = body.index; Object.assign(geo.attributes, body.attributes); geo.instanceCount = S.length;
    geo.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A),4)); geo.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(C),3)); geo.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(S),1));
    const rad = Math.hypot(...spread)+4; geo.boundingSphere = new THREE.Sphere(V(...c), rad); const m = new THREE.Mesh(geo, mat); m.renderOrder = 22; m.userData.cull = { c: V(...c), r: rad }; g.add(m);
  }
  return g;
}

// ---------- the big swimmers ----------
const FLAP = [];
function swimmer(geo, { top, belly, spots = 0, amp, freq, bend = 0, size }) {
  const u = { uFlap: { value: V(amp, freq, bend) }, uTop: { value: V(...top) }, uBelly: { value: V(...belly) }, uSpots: { value: spots }, uSize: { value: size }, uPh: { value: FLAP.length*1.7 } };
  const m = new THREE.Mesh(geo, material({ side: THREE.DoubleSide, uniforms: u,
    vertex: /* glsl */`attribute float aTag; uniform vec3 uFlap; uniform float uPh, uSize; varying vec3 vW,vN,vP; void main() { vec3 p = position; float t = uTime*uFlap.y + uPh, x = abs(p.x);
      p.y += aTag*uFlap.x*x*sin(t - x*.9 + p.z*.25) + (1.-aTag)*0.; p.y += uFlap.z*sin(t - p.z*.35)*pow(max(0.,.35 - p.z/uSize),2.)*uSize*.4;
      vec3 n = normal; n.x -= aTag*uFlap.x*sin(t - x*.9)*sign(p.x)*n.y; vP = position; vN = mat3(modelMatrix)*n; vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragment: /* glsl */`uniform vec3 uTop,uBelly; uniform float uSpots,uSize; varying vec3 vW,vN,vP; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V)<0.) N = -N; vec4 v = vol(vW); vec4 t = texture2D(uDetail, vP.xz*.9/sqrt(uSize) + vP.y*.2), w = texture2D(uDetail, vP.xz*.23+.3);
      float b = smoothstep(-.12,.22,N.y + (w.b-.5)*.5); vec3 alb = mix(uBelly,uTop,b)*(.65+.6*t.b); alb = mix(alb, uBelly*.9, uSpots*smoothstep(.64,.72,w.b)*b);
      vec3 L = v.rgb*(1.3+.9*N.y) + sunLight(vW,v.a,.06+.74*max(dot(N,uSunDir),0.)) + torch(vW,N)*3.2 ; gl_FragColor = vec4(finish(applyWater(alb*L + v.rgb*.35*pow(1.-abs(dot(N,V)),4.),vW)),1.); }` }));
  m.rotation.order = 'YXZ'; FLAP.push(m); m.frustumCulled = false; return m;
}
function mantaGeo() {
  const g = new THREE.PlaneGeometry(2, 1, 28, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i)*2, a = Math.abs(u), front = .62*(1-a**1.6)+.02-.25*a, back = -.62*(1-a)**.75-.28*a-.05, z = v > 0 ? front*v : -back*v; p.setXYZ(i, u*2.1, .0, z*1.45); }
  const mk = s => { const h = g.clone(), q = h.attributes.position; for (let i = 0; i < q.count; i++) { const a = Math.abs(q.getX(i))/2.1, r = i%29/28*2-1, v = Math.abs((i/29|0)/5-1); q.setY(i, s*.24*Math.max(0,1-a*1.6)**1.2*(1-v*v) + s*.03*(1-a)*(1-v*v)); } if (s < 0) h.index.array.reverse(); h.computeVertexNormals(); return h; };
  const horn = s => ({ g: loft([[0,.09,.05],[.22,.07,.05],[.42,.03,.04],[.5,.004,.01]],6).translate(s*.36,-.02,.75), tag: () => 0 });
  return merge([{ g: mk(1), tag: () => 1 }, { g: mk(-1), tag: () => 1 }, horn(1), horn(-1), { g: loft([[-2.6,.004,.004],[-1.4,.018,.018],[-.7,.05,.04]],5) }]);
}
function whaleGeo() {
  const fluke = sheet([[0,0,-6.4],[.5,.05,-6.1],[2.5,.1,-7.5],[1.2,.05,-7.3],[0,0,-7.0],[-.5,.05,-6.1],[-2.5,.1,-7.5],[-1.2,.05,-7.3]], [[0,4,3],[0,3,1],[1,3,2],[0,7,4],[0,5,7],[5,6,7]]);
  const fin = s => ({ g: sheet([[s*1.15,-.5,2.7],[s*1.2,-.55,1.8],[s*2.6,-1.0,1.3],[s*3.9,-1.35,.2],[s*3.7,-1.35,.05],[s*2.4,-1.0,.7]], [[0,2,1],[1,2,5],[2,3,5],[3,4,5]]), tag: () => .35 });
  return merge([{ g: loft([[-6.6,.05,.16],[-5.5,.17,.36],[-4,.42,.62],[-2,.95,1.05,-.05],[0,1.3,1.38,-.1],[2,1.42,1.45,-.15],[3.6,1.3,1.28,-.2],[5,1.02,.95,-.28],[6.2,.62,.55,-.32],[6.9,.25,.24,-.34],[7.05,.01,.01,-.34]],22) }, { g: fluke }, fin(1), fin(-1), { g: sheet([[0,1.0,-2],[0,1.55,-3.1],[0,.82,-3.3]], [[0,1,2]]) }]);
}
function turtleGeo() {
  const shell = new THREE.SphereGeometry(.5,18,10), p = shell.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); p.setXYZ(i, p.getX(i)*(.86-.25*Math.max(0,-z)), y > 0 ? y*.52 : y*.26, z*1.12); } shell.computeVertexNormals();
  const fl = s => ({ g: sheet([[s*.3,0,.36],[s*.38,0,.16],[s*.8,.02,.18],[s*1.12,.03,-.16],[s*1.02,.03,-.2],[s*.7,.02,.0]], [[0,2,1],[1,2,5],[2,3,5],[3,4,5]]), tag: () => 1 });
  const bk = s => ({ g: sheet([[s*.22,0,-.4],[s*.32,0,-.3],[s*.52,0,-.62],[s*.4,0,-.7]], [[0,1,2],[0,2,3]]), tag: () => .5 });
  return merge([{ g: shell }, { g: loft([[.45,.09,.08],[.6,.10,.09,.02],[.75,.12,.11,.03],[.88,.08,.07,.03],[.95,.01,.01,.02]],10) }, fl(1), fl(-1), bk(1), bk(-1)]);
}
export function buildSwimmers(sdf) {
  const g = new THREE.Group(), list = [], manta = mantaGeo(), turtle = turtleGeo(), q = V();
  const add = (m, fn, s, spd) => { m.scale.setScalar(s); g.add(m); list.push({ m, fn, spd, r: 8*s }); };
  const ring = (c, R, h, ph, dir = 1) => (t, o) => o.set(c[0]+Math.cos(dir*t+ph)*R[0], c[1]+Math.sin(t*1.3+ph)*h, c[2]+Math.sin(dir*t+ph)*R[1]);
  for (let i = 0; i < 5; i++) add(swimmer(manta, { top: [.035,.05,.08], belly: [.75,.8,.82], spots: .5, amp: .30, freq: 1.1+i*.07, size: 3 }), ring([33,-28-(i%3)*2.2,74+i*1.5], [9+i*.8,10+i*.7], 1.2, i*1.35), .9+(i%2)*.35, .075);
  add(swimmer(manta, { top: [.035,.05,.08], belly: [.75,.8,.82], spots: .5, amp: .3, freq: 1, size: 3 }), ring([72,-40,22],[9,8],1,0,-1), .9, .07);
  for (const [c, R, ph] of [[[0,-8,0],[7,6],0],[[-2,-13,2],[8,8],3],[[70,-43,20],[8,9],1]]) add(swimmer(turtle, { top: [.20,.17,.07], belly: [.42,.36,.20], spots: .35, amp: .45, freq: 1.5, size: 1.2 }), ring(c,R,1.1,ph), 1, .06);
  const whale = swimmer(whaleGeo(), { top: [.05,.075,.11], belly: [.5,.56,.6], spots: .25, amp: .10, freq: .55, bend: .12, size: 14 });
  add(whale, (t, o) => o.set(30+Math.cos(t)*34, -27+Math.sin(t*2)*3, 108+Math.sin(t)*17), 1.15, .035);
  const a = V(), b = V();
  return { group: g, whale, update(t, head, range) { for (const s of list) { s.fn(t*s.spd, a); s.m.visible = a.distanceTo(head)-s.r < range; if (!s.m.visible) continue; s.fn(t*s.spd+.02, b); s.m.position.copy(a); q.subVectors(b,a).normalize();
      const yaw = Math.atan2(q.x,q.z); s.fn(t*s.spd+.1, b).sub(a).normalize(); let turn = Math.atan2(b.x,b.z)-yaw; turn = Math.atan2(Math.sin(turn),Math.cos(turn)); s.m.rotation.set(-Math.asin(q.y), yaw, -turn*3.5); } } };
}
