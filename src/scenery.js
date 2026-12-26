// Instanced scenery: plants, coral, crystals, glowing life and the temple.
import * as THREE from 'three';
import { TEMPLE, rng } from './world.js';
import { INSTANCE, material } from './shaders.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function merge(list) {                        // [{g, attrs:{name:[size, fn(x,y,z,i)]}}] -> one indexed geometry
  const pos = [], nor = [], tag = [], idx = []; for (const { g, tag: t = () => 0 } of list) { const o = pos.length/3, p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i),p.getY(i),p.getZ(i)); nor.push(n.getX(i),n.getY(i),n.getZ(i)); tag.push(t(p.getX(i),p.getY(i),p.getZ(i),i)); }
    if (g.index) for (const i of g.index.array) idx.push(i+o); else for (let i = 0; i < p.count; i++) idx.push(i+o); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(nor,3)); r.setAttribute('aTag', new THREE.Float32BufferAttribute(tag,1)); r.setIndex(idx); return r;
}
const ribbon = (w, h, seg, bend = 0) => { const g = new THREE.PlaneGeometry(1, 1, 1, seg), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i)+.5; p.setXYZ(i, p.getX(i)*w*(1-t*t*.93), t*h, bend*t*t); } g.computeVertexNormals(); return g; };
const tube = (a, b, r0, r1, seg = 5) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, true); g.translate(0, d.length()/2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0), d.normalize())); g.translate(a.x,a.y,a.z); return g; };

const GEO = {
  grass() { const r = rng(1); return merge(Array.from({ length: 8 }, (_, i) => ({ g: ribbon(.09+r()*.06, .6+r()*.7, 4, .15+r()*.35).rotateY(i*2.4).translate((r()-.5)*.45,0,(r()-.5)*.45), tag: (x,y) => y }))); },
  coral(lite) { const r = rng(4), L = [], grow = (a, d, len, rad, n) => { const b = a.clone().addScaledVector(d, len); L.push({ g: tube(a,b,rad,rad*.75,lite?3:5), tag: () => b.y });
      if (!n) { const s = new THREE.SphereGeometry(rad*1.05, 5, 3); s.translate(b.x,b.y,b.z); L.push({ g: s, tag: () => 1.2 }); return; }
      const k = n > 2 ? 3 : 2; for (let i = 0; i < k; i++) grow(b, d.clone().add(V(r()-.5,(r()-.2)*.5,r()-.5).multiplyScalar(1.5)).normalize(), len*(.7+r()*.2), rad*.75, n-1); };
    grow(V(0,0,0), V(0,1,0), .22, .075, 3); return merge(L); },
  fan() { const g = new THREE.PlaneGeometry(1.5, 1.3, 12, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i)/.75, t = p.getY(i)/1.3+.5, a = u*1.15; p.setXYZ(i, Math.sin(a)*t*1.05, Math.cos(a)*t*1.15, .13*Math.sin(u*4+t*3)*t); } g.computeVertexNormals(); return merge([{ g, tag: (x,y) => y }]); },
  root() { const r = rng(6); return merge(Array.from({ length: 4 }, (_, i) => { const L = [], w = .03+r()*.04, sx = (r()-.5)*.5, sz = (r()-.5)*.5, g = new THREE.CylinderGeometry(w, w*.25, 1, 4, 9, true).translate(0,.5,0).rotateZ(Math.PI).rotateX(0), p = g.attributes.position, s = .55+r()*.45;
      for (let j = 0; j < p.count; j++) { const t = -p.getY(j); p.setXYZ(j, p.getX(j)+sx+.12*Math.sin(t*9+i), t*s, p.getZ(j)+sz+.1*Math.cos(t*7+i*2)); } g.computeVertexNormals(); return { g, tag: (x,y) => y }; })); },
  crystal() { const g = new THREE.CylinderGeometry(1, 1.05, .82, 6, 1, true).translate(0,.41,0), c = new THREE.ConeGeometry(1, .18, 6, 1, true).translate(0,.91,0); return merge([{ g: g.toNonIndexed() }, { g: c.toNonIndexed() }].map(o => { o.g.computeVertexNormals(); return { g: o.g, tag: (x,y) => y }; })); },
  polyp(lite) { const L = [{ g: new THREE.CylinderGeometry(.035,.07,.8,6,3,true).translate(0,.4,0), tag: (x,y) => y*.35 }, { g: new THREE.SphereGeometry(.2,lite?8:12,lite?5:8).scale(1,.72,1).translate(0,.88,0), tag: (x,y) => 1+Math.max(0,y-.7) }];
    for (let i = 0; i < 9; i++) L.push({ g: ribbon(.035,.42,3,.2).rotateX(.5).translate(0,.92,.1).rotateY(i*.698), tag: (x,y) => .6+y*.4 }); return merge(L); },
  strand() { const L = [ribbon(.035,1,10), ribbon(.035,1,10).rotateY(1.57)]; return merge(L.map(g => ({ g, tag: (x,y) => y }))); },
};
const VERT = extra => INSTANCE + /* glsl */`
  attribute float aTag; varying vec3 vW, vN, vC, vP; varying float vT, vS;
  void main() { vec3 p = position*iScl; vT = aTag; vS = iSeed; vC = iCol; vP = position;
    vN = normalize(qrot(iQuat, normal/iScl)); vec3 w = qrot(iQuat, p); ${extra}
    vW = w + iPos; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`;
const SWAY = (a, reach = 1) => `float sw = ${a.toFixed(2)}*length(w)*length(w); w.xz += sw*vec2(sin(uTime*.8 + iPos.x*.5 + iSeed*3.), cos(uTime*.65 + iPos.z*.5 + iSeed*2.));
    vec3 ha = w + iPos - uHandA.xyz, hb = w + iPos - uHandB.xyz; w += ${reach.toFixed(1)}*(normalize(ha+.001)*exp(-dot(ha,ha)*3.)*.3 + normalize(hb+.001)*exp(-dot(hb,hb)*3.)*.3);`;
const HEADF = `varying vec3 vW, vN, vC, vP; varying float vT, vS;
  void main() { vec3 V = normalize(cameraPosition - vW), N = normalize(vN); vec4 v = vol(vW);`;
const lit = (body, wrap = '.35') => HEADF + /* glsl */`
    if (dot(N,V) < 0.) N = -N; vec3 alb = vC, emi = vec3(0.); ${body}
    vec3 L = v.rgb*(1.5 + 1.0*N.y) + sunLight(vW, v.a, ${wrap} + (1.-${wrap})*max(dot(N,uSunDir),0.)) + torch(vW,N)*3.2;
    gl_FragColor = vec4(finish(applyWater(alb*L + emi, vW)), 1.); }`;
const two = { side: THREE.DoubleSide };
const MAT = {
  grass: () => material({ ...two, vertex: VERT(SWAY(.10)), fragment: lit(`alb *= .35 + 1.3*vT; emi = alb*v.rgb*.4;`, '.6') }),
  coral: () => material({ vertex: VERT(''), fragment: lit(`alb = alb*alb*(.45 + .55*vT) + .22*smoothstep(1.,1.2,vT); emi = alb*v.rgb*.5;`) }),
  fan: () => material({ ...two, vertex: VERT(SWAY(.05)), fragment: lit(`float a = atan(vP.x,vP.y)*24., r = length(vP.xy); float h = min(abs(fract(a + sin(r*9.)*.4)-.5), abs(fract(r*17. + sin(a)*.3)-.5)); if (h > .19 && r > .12) discard; if (r > 1.02 + .08*sin(a*1.7)) discard; alb *= alb*(1.-h*2.); emi = alb*v.rgb*.7;`, '.6') }),
  root: () => material({ ...two, vertex: VERT(SWAY(.006,.4)), fragment: lit(`alb *= .6 + .6*texture2D(uDetail, vW.xy*vec2(2.,.6)).b;`) }),
  crystal: () => material({ vertex: VERT(''), fragment: HEADF + /* glsl */`
    float f = pow(1. - abs(dot(N,V)), 2.); vec3 r = refract(-V, N, .68), q = vW*.55 + r*.9;
    vec4 a = texture2D(uDetail, q.xy + q.z*.4), b = texture2D(uDetail, q.zy*1.6 - q.x*.3);
    float inner = smoothstep(.25,1.05, a.b*.6 + b.b*.6), pulse = .82 + .18*sin(uTime*.5 + vS*6.28 + vW.y*.3);
    vec3 env = vol(vW + r*3.5).rgb*1.5 + vol(vW + reflect(-V,N)*4.).rgb*f*2.;
    vec3 core = mix(vC*vC, vC, .35), c = core*(.10 + .45*f + .75*pow(1.-vT,2.) + .35*pow(abs(dot(N,V)),4.))*(.6 + .8*inner)*pulse*uGlow + env*mix(vC,vec3(1.),.12)*(.14 + .10*inner + .4*f);
    float ea = abs(fract(atan(vP.x,vP.z)/1.0472)-.5)*2., edge = max(smoothstep(.90,1.,ea), smoothstep(.022,.0,abs(vT-.82))*.7); edge = vP.y > .985 ? 0. : edge; c += mix(vC,vec3(1.),.45)*edge*.40*pulse*uGlow;
    c += vC*sunLight(vW,v.a,.35)*.4; vec3 t = torch(vW,N); c += t*mix(vC,vec3(1.),.4)*(.5 + inner*1.5);
    c += t*8.*pow(max(dot(N, normalize(V + normalize(uTorchPos.xyz - vW))),0.), 60.);
    c /= max(1., uExp*.95); vec3 e = normalize(reflect(-V,N)); c += vec3(.9,.95,1.)*pow(max(e.y,0.),24.)*.35*pulse;
    gl_FragColor = vec4(finish(applyWater(c, vW)), 1.); }` }),
  polyp: () => material({ ...two, vertex: VERT(SWAY(.09)), fragment: lit(/* glsl */`
      float near = exp(-.35*dot(vW-uHandA.xyz,vW-uHandA.xyz)) + exp(-.35*dot(vW-uHandB.xyz,vW-uHandB.xyz)); // brightens at your touch
      float pulse = .6 + .4*sin(uTime*.9 + vS*6.28 + vW.x*.4), rim = pow(1.-abs(dot(N,V)), 1.5);
      alb = vC*.12; emi = (vC*(.10 + smoothstep(.2,1.3,vT)*(.35 + 1.1*rim)) + smoothstep(1.05,1.35,vT)*.25*vC)*pulse*(1. + 2.5*near)*uGlow;`) }),
  strand: () => material({ ...two, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertex: VERT(SWAY(.012)), fragment: HEADF + /* glsl */`
      float len = vT*14., k = fract(len) - .5, bead = exp(-k*k*34.), wave = .35 + .65*pow(.5 + .5*sin(uTime*1.3 - vT*5. + vS*6.28), 3.);
      float d = distance(vW,cameraPosition); gl_FragColor = vec4(vC*(bead*wave*1.1 + .07)*uGlow*exp(-d*.045), 1.); }` }),
};

function blocks(all, n, size = 18) {                // split instances into blocks so hidden ones can be skipped
  const m = new Map(); for (let i = 0; i < n; i++) { const k = [0,1,2].map(a => Math.floor(all[i*14+a]/size)).join(); (m.get(k) || m.set(k,[]).get(k)).push(i); }
  return [...m.values()].map(ids => { const d = new Float32Array(ids.length*14); ids.forEach((i,j) => d.set(all.subarray(i*14,i*14+14), j*14)); return d; });
}
export function buildScenery({ head, view }, lite = false) {
  const group = new THREE.Group(), geo = {}, mat = {};
  for (const [key, { n: total, at }] of Object.entries(head.inst)) for (const data of blocks(view(Float32Array, at, total*14), total)) {
    const kind = key.split(':')[0], n = data.length/14, box = new THREE.Box3(); for (let i = 0; i < n; i++) box.expandByPoint(V(data[i*14],data[i*14+1],data[i*14+2]));
    const ball = box.getBoundingSphere(new THREE.Sphere()); ball.radius += 6; let m;
    if (kind === 'star') m = stars(data, n);
    else { const src = geo[kind] ??= GEO[kind](lite), g = new THREE.InstancedBufferGeometry(); g.index = src.index; Object.assign(g.attributes, src.attributes); g.instanceCount = n;
      const ib = new THREE.InstancedInterleavedBuffer(data, 14, 1); [['iPos',3,0],['iQuat',4,3],['iScl',3,7],['iCol',3,10],['iSeed',1,13]].forEach(([a,s,o]) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(ib, s, o)));
      m = new THREE.Mesh(g, mat[kind] ??= MAT[kind]()); if (kind === 'strand') m.renderOrder = 20; }
    m.geometry.boundingSphere = ball; m.userData.cull = { c: ball.center.clone(), r: ball.radius }; group.add(m);
  }
  group.add(temple()); return group;
}

function stars(data, n) {                            // glow-worm constellations on the ceilings
  const g = new THREE.BufferGeometry(), ib = new THREE.InterleavedBuffer(data, 14); [['position',3,0],['iScl',3,7],['iCol',3,10],['iSeed',1,13]].forEach(([a,s,o]) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(ib, s, o)));
  const m = new THREE.Points(g, material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: POINT_SCALE },
    vertex: `uniform float uPx; attribute vec3 iScl, iCol; attribute float iSeed; varying vec3 vC; void main() { vec4 p = viewMatrix*vec4(position,1.); float d = length(p.xyz);
      float tw = .45 + .55*pow(.5+.5*sin(uTime*(.5+iSeed) + iSeed*40.), 2.); vC = iCol*tw*exp(-d*.028)*uGlow; gl_Position = projectionMatrix*p; gl_PointSize = clamp(uPx*.17*iScl.x/d, 2., 60.); }`,
    fragment: `varying vec3 vC; void main() { float r = length(gl_PointCoord-.5)*2.; float a = exp(-r*r*5.) - .0067; if (a < 0.) discard; gl_FragColor = vec4(vC*a*1.2 + pow(max(1.-r*2.2,0.),2.)*vC, 1.); }` })); m.renderOrder = 20; return m;
}
export const POINT_SCALE = { value: 900 };

function temple() {
  const { x: X, z: Z, floor: F, ringY } = TEMPLE, r = rng(12), g = new THREE.Group(), stone = [], glow = [];
  const put = (geo, x, y, z, tag = () => 1) => stone.push({ g: geo.translate(x,y,z), tag });
  const box = (w, h, d) => { const b = new THREE.BoxGeometry(w, h, d, Math.ceil(w/1.5), Math.ceil(h), Math.ceil(d/1.5)); return b; };
  const drum = (rad, h) => { const c = new THREE.CylinderGeometry(rad*.94, rad, h, 40, 2, false), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i),p.getX(i)), R = Math.hypot(p.getX(i),p.getZ(i)); if (R > .01) { const k = 1 - .075*Math.abs(Math.sin(a*10)); p.setX(i,p.getX(i)*k); p.setZ(i,p.getZ(i)*k); } } c.computeVertexNormals(); return c; };
  put(box(19,.7,34), X, F-.1, Z); put(box(16.5,.6,31.5), X, F+.5, Z); put(box(5,.12,30), X, F+.86, Z);
  const top = F+.8;
  for (const s of [-1,1]) for (let i = 0; i < 6; i++) { const x = X+s*6.3, z = Z-13+i*5.2, broken = (s > 0 && i === 1) || (s < 0 && i === 4), h = broken ? 2+r()*2.5 : 8.6;
    put(box(2.2,.45,2.2), x, top+.2, z); for (let k = 0, y = top+.42; y < top+h; k++, y += 1.45) put(drum(.82-.014*k,1.42).rotateY(r()*.12), x+(r()-.5)*.05, y+.71, z+(r()-.5)*.05);
    if (!broken) { put(new THREE.CylinderGeometry(1.25,.72,.6,24), x, top+9.4, z); put(box(2.5,.4,2.5), x, top+9.9, z); }
    else for (let k = 0; k < 3; k++) put(drum(.8,1.4).rotateZ(1.57+(r()-.5)*.3).rotateY(r()*3), x+s*(1.6+k*1.1)*(k%2?1:.4), top+.6-(k===2?.5:0), z+(k-1)*1.8);
    if (i < 5 && !broken && !((s > 0 && i === 0) || (s < 0 && i === 3))) put(box(1.7,1.1,5.2).rotateX((r()-.5)*.015), x, top+10.6, z+2.6); }
  put(box(1.6,1.0,5).rotateX(.42).rotateZ(.1), X+6.6, top+1.3, Z-5);
  // the ring gate, cut with glyphs
  const ring = new THREE.TorusGeometry(4.7,.62,8,72); put(ring, X, ringY, Z, (x,y,z) => 1); put(box(4.2,1.6,2.6), X, ringY-5.7, Z); put(box(2.6,1.2,2), X, ringY-4.9, Z);
  for (let i = 0; i < 24; i++) { const a = i/24*6.283; for (const s of [-1,1]) { const q = new THREE.PlaneGeometry(.34,.5+.25*(i%3)).toNonIndexed(); if (s < 0) q.rotateY(Math.PI); q.translate(0,4.7,s*.64).rotateZ(a); q.translate(X,ringY,Z); glow.push({ g: q, tag: () => i/24 }); } }
  for (let i = 0; i < 7; i++) { const pts = [[0,0],[.22,0],[.42,.3],[.45,.6],[.3,.95],[.14,1.1],[.14,1.3],[.22,1.38]].map(p => new THREE.Vector2(...p)), a = new THREE.LatheGeometry(pts,16).scale(1.2,1.2,1.2); if (i%2) a.rotateZ(1.45).rotateY(r()*6).translate(0,.4,0); put(a, X+(i%2?1:-1)*(3.6+r()*1.3), top+.02, Z-11+i*3.6); }
  const M = (list, mat) => { const geo = merge(list), m = new THREE.Mesh(geo, mat); geo.computeBoundingSphere(); m.userData.cull = { c: geo.boundingSphere.center.clone(), r: geo.boundingSphere.radius }; g.add(m); return m; };
  const vert = `attribute float aTag; varying vec3 vW, vN; varying float vT; void main() { vW = position; vN = normal; vT = aTag; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }`;
  M(stone, material({ vertex: vert, fragment: /* glsl */`varying vec3 vW, vN; varying float vT; void main() { vec3 N = normalize(vN), b = abs(N); b /= b.x+b.y+b.z; vec3 p = vW*.37;
      vec4 t = texture2D(uDetail,p.zy)*b.x + texture2D(uDetail,p.xz)*b.y + texture2D(uDetail,p.xy)*b.z, m = texture2D(uDetail, vW.xz*.05 + vW.y*.03);
      N = normalize(N + vec3(t.r-.5,0.,t.g-.5)*.9); vec4 v = vol(vW + N*.8);
      vec3 alb = mix(vec3(.50,.44,.31), vec3(.33,.32,.25), m.b)*(.45 + .8*t.b); float moss = smoothstep(.35,.75, N.y*.6 + m.b*.7 + t.b*.25 - .25); alb = mix(alb, vec3(.09,.19,.08)*(.5+t.b), moss*.8);
      vec3 rv = vec3(${X.toFixed(1)},${ringY.toFixed(1)},${Z.toFixed(1)}) - vW; float rd = length(rv);
      vec3 L = v.rgb*(1.5 + N.y) + sunLight(vW, v.a, max(dot(N,uSunDir),0.)) + torch(vW,N)*3.2 + vec3(.3,1.2,1.4)*(.5+.5*dot(N,rv/rd))*6./(4.+rd*rd)*uGlow;
      gl_FragColor = vec4(finish(applyWater(alb*L*(.55+.45*smoothstep(.1,.5,t.b)), vW)),1.); }` }));
  const gl = M(glow, material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertex: vert, fragment: /* glsl */`varying vec3 vW, vN; varying float vT; void main() {
      vec3 q = vW - vec3(${X.toFixed(1)},${ringY.toFixed(1)},${Z.toFixed(1)}); float a = atan(q.y,q.x), R = length(q.xy); vec2 u = vec2(fract(a/6.2832*24.*1.)-.5, (R-4.7)*2.);
      float k = floor(vT*24.+.5), g = min(abs(length(u*vec2(1.6,1.)) - .28 - .1*sin(k*2.)), abs(u.x*sin(k) + u.y*cos(k))); float line = smoothstep(.09,.02,g);
      float run = .45 + .55*pow(.5+.5*sin(vT*6.2832*2. - uTime*.8), 4.); gl_FragColor = vec4(vec3(.45,1.5,1.6)*line*run*uGlow*exp(-distance(vW,cameraPosition)*.03), 1.); }` })); gl.renderOrder = 20;
  return g;
}
