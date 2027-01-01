import * as THREE from 'three';
import { SHAFTS, SUN, rng, surfacePoint } from './world.js';
import { material } from './shaders.js';
import { POINT_SCALE } from './scenery.js';

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

export function buildShafts(sdf) {                    // god rays: axis-aligned billboards along the sun direction
  const g = new THREE.Group(), r = rng(31), quad = new THREE.PlaneGeometry(1, 1, 1, 1).translate(.0,.5,0);
  const mat = material({ ...ADD, side: THREE.DoubleSide, uniforms: { uRays: g.userData.rays = { value: 1 } },
    vertex: /* glsl */`uniform float uRays; attribute vec4 iA, iB; varying vec2 vU; varying vec3 vW; varying float vS, vK, vF; void main() { vec3 ax = -uSunDir, top = iA.xyz; vec3 mid = top + ax*iA.w*position.y; vec3 V = mid - cameraPosition; vec3 s = cross(ax,V); float l = length(s); s /= max(l,.001);
      float w = iB.x*(1. + position.y*.55); vW = mid + s*position.x*w; vU = vec2(position.x*2., position.y); vS = iB.y; vK = iB.z*smoothstep(0.,.12,uRays*1.12 - iB.w); vF = iA.w; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragment: /* glsl */`varying vec2 vU; varying vec3 vW; varying float vS, vK, vF; void main() { float e = 1.-vU.x*vU.x; e *= e; float d = distance(vW,cameraPosition);
      float n = texture2D(uCaust, vec2(vU.x*.10 + vS*7., uTime*.012 + vS*3.)).r, m = texture2D(uDetail, vec2(vU.x*.05 + vS*5. + uTime*.006, uTime*.01 + vS)).b;
      float a = e*smoothstep(0.,.16,vU.y)*(.30 + 1.1*n)*smoothstep(.28,.72,m); a *= exp(-vU.y*vF*.040)*smoothstep(1.,.72,vU.y)*smoothstep(.6,5.,d)*exp(-d*.024);
      vec3 c = mix(vec3(.80,1.,.90), vec3(.22,.72,.95), clamp(vU.y*vF/26.,0.,1.)); gl_FragColor = vec4(c*a*vK*.34, 1.); }` });
  const make = (rows, c, rad) => { const geo = new THREE.InstancedBufferGeometry(); geo.index = quad.index; Object.assign(geo.attributes, quad.attributes); geo.instanceCount = rows.length;
    geo.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(q => q.slice(0,4))),4)); geo.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap((q,i) => [...q.slice(4),i < 3 ? -1 : i/rows.length])),4));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(...c), rad); const m = new THREE.Mesh(geo, mat); m.renderOrder = 15; m.userData.cull = { c: geo.boundingSphere.center, r: rad }; m.userData.full = rows.length; g.add(m); };
  for (const s of SHAFTS) { const p = surfacePoint(s), rows = []; for (let i = 0; i < s.rays; i++) { const a = r()*6.283, q = Math.sqrt(r())*s.r*.9, x = p[0]+Math.cos(a)*q, z = p[2]+Math.sin(a)*q; let L = 2; for (; L < 62; L += .5) if (sdf.f(x-SUN[0]*L, -SUN[1]*L, z-SUN[2]*L) < -.2) break; if (L < 8) continue; rows.push([x,0,z,L+4,s.w[0]+r()*(s.w[1]-s.w[0]),r(),s.power*(.5+r()*.7)]); }
    make(rows, s.at.map((v,i) => (v+p[i])/2), 34); }
  { const rows = []; for (let i = 0; i < 16; i++) { const x = 8+r()*50, z = 84+r()*34; rows.push([x,-4,z,44,1.5+r()*3.5,r(),.55+r()*.5]); } make(rows, [33,-24,98], 40); }
  return g;
}

export function buildDust() {                         // marine snow; in the dark it lights up where your hands stir it
  const n = 1500, B = 15, r = rng(9), g = new THREE.BufferGeometry(), a = new Float32Array(n*3).map(() => r()*B), s = new Float32Array(n).map(() => r());
  g.setAttribute('position', new THREE.BufferAttribute(a,3)); g.setAttribute('aS', new THREE.BufferAttribute(s,1));
  const u = { uPx: POINT_SCALE, uBio: { value: 0 }, uMany: { value: n } };
  const m = new THREE.Points(g, material({ ...ADD, uniforms: u,
    vertex: /* glsl */`uniform float uPx, uBio, uMany; attribute float aS; varying vec3 vC; void main() { float B = ${B.toFixed(1)}; vec3 p = position + vec3(sin(uTime*.13+aS*30.)*.5, -uTime*.035*(.5+aS), cos(uTime*.11+aS*20.)*.5) + uTime*vec3(.03,0.,.02);
      p = mod(p - uHead, B) - B*.5; float e = 1. - smoothstep(B*.32,B*.5,length(p)); p += uHead; vec4 v = viewMatrix*vec4(p,1.); float d = length(v.xyz); vec4 L = vol(p); vec3 t = torch(p, normalize(uTorchPos.xyz-p));
      float ha = distance(p,uHandA.xyz), hb = distance(p,uHandB.xyz), stir = uHandA.w*exp(-ha*ha*3.) + uHandB.w*exp(-hb*hb*3.);
      vC = L.rgb*.55 + sunLight(p,L.a,.35)*.22 + t*.8 + mix(vec3(.1,.8,1.),vec3(.4,1.,.5),aS)*(uBio*(.10 + .3*pow(.5+.5*sin(uTime*(.4+aS)+aS*60.),8.)) + stir*1.8)*uGlow; vC *= e*smoothstep(.15,.6,d)*step(p.y,-.03)*clamp((uMany - float(gl_VertexID))/30.,0.,1.);
      gl_Position = projectionMatrix*v; gl_PointSize = clamp(uPx*(.010+.018*aS*aS + .02*min(stir,1.))/d, 1.2, 26.); }`,
    fragment: `varying vec3 vC; void main() { float q = length(gl_PointCoord-.5)*2.; if (q > 1.) discard; gl_FragColor = vec4(vC*(1.-q)*(1.-q)*.75, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 25; m.userData.u = u; return m;
}

export function buildBubbles() {
  const N = 64, off = new Float32Array(N*4).fill(-999), q = new THREE.PlaneGeometry(1,1), g = new THREE.InstancedBufferGeometry(); g.instanceCount = N; g.index = q.index; Object.assign(g.attributes, q.attributes); const at = new THREE.InstancedBufferAttribute(off,4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', at);
  const mesh = new THREE.Mesh(g, material({ transparent: true, depthWrite: false,
    vertex: `attribute vec4 iA; varying vec2 vU; varying vec3 vW; void main() { vU = position.xy*2.; vec4 v = viewMatrix*vec4(iA.xyz,1.); v.xy += position.xy*iA.w*vec2(1.+.12*sin(uTime*9.+iA.x*9.), 1.-.12*sin(uTime*9.+iA.x*9.)); vW = iA.xyz; gl_Position = projectionMatrix*v; }`,
    fragment: `varying vec2 vU; varying vec3 vW; void main() { float r = length(vU); if (r > 1.) discard; float f = pow(r,4.); vec4 v = vol(vW); vec3 c = v.rgb*(.5+1.7*f) + sunLight(vW,v.a,.4)*.25*f + pow(max(0.,1.-length(vU-vec2(-.35,.45))*2.6),2.)*(v.rgb*5.+.15); gl_FragColor = vec4(finish(c), .10+.7*f); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 24; const P = Array.from({ length: N }, () => ({ life: 0 })); let k = 0;
  return { mesh, emit(p, n = 5, s = .05) { for (let i = 0; i < n; i++) { const b = P[k++%N]; b.life = 7; b.x = p.x+(Math.random()-.5)*.12; b.y = p.y+(Math.random()-.5)*.1; b.z = p.z+(Math.random()-.5)*.12; b.s = s*(.3+Math.random()); b.v = .5+Math.random()*.5; b.h = Math.random()*9; } },
    update(dt, t) { P.forEach((b,i) => { if (b.life <= 0) { off[i*4+3] = 0; return; } b.life -= dt; b.y += b.v*dt; if (b.y > -.1) b.life = 0; off[i*4] = b.x+Math.sin(t*4+b.h)*.04; off[i*4+1] = b.y; off[i*4+2] = b.z+Math.cos(t*3.6+b.h)*.04; off[i*4+3] = b.s*Math.min(1,b.life*2); }); at.needsUpdate = true; } };
}

export function buildPearls(list, sdf, gold) {       // gold: the five in the hidden caves
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(.13,24,16), halo = new THREE.PlaneGeometry(1.7,1.7);
  const items = list.map((p,i) => { const pos = sdf.push(new THREE.Vector3(...p), .8), u = { uK: { value: 1 }, uC: { value: pos.clone() } }, o = new THREE.Group();
    o.add(new THREE.Mesh(geo, material({ uniforms: u, vertex: `uniform vec3 uC; uniform float uK; varying vec3 vN,vW; void main() { vN = normal; vW = position*max(uK,0.) + uC; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragment: `varying vec3 vN,vW; void main() { vec3 V = normalize(cameraPosition-vW); float f = 1.-max(dot(vN,V),0.); vec3 ir = .5+.5*cos(6.28*(f*1.3+vN.y*.4+uTime*.08+vec3(0.,.33,.67))); gl_FragColor = vec4(finish(${gold ? 'vec3(2.3,1.25,.26)*(.75+.5*ir)*(.5+f)' : 'mix(vec3(1.5,1.2,.8),ir*1.4,.45)*(.55+f)'}),1.); }` })));
    const h = new THREE.Mesh(halo, material({ ...ADD, uniforms: u, vertex: `uniform vec3 uC; varying vec2 vU; void main() { vU = position.xy/.85; vec4 v = viewMatrix*vec4(uC,1.); v.xy += position.xy*(1.+.08*sin(uTime*1.7)); gl_Position = projectionMatrix*v; }`,
      fragment: `uniform float uK; uniform vec3 uC; varying vec2 vU; void main() { float r = length(vU); if (r>1.) discard; float a = atan(vU.y,vU.x); float s = pow(1.-r,3.)*(.8+.2*sin(a*6.+uTime)); gl_FragColor = vec4(${gold ? 'vec3(1.,.62,.16)*1.25' : 'vec3(1.,.78,.42)'}*s*.7*max(uK,0.)*exp(-distance(uC,cameraPosition)*.025),1.); }` })); h.renderOrder = 23; o.add(h);
    for (const m of o.children) m.frustumCulled = false; g.add(o); return { pos, home: pos.clone(), u, o, found: false, i }; });
  return { group: g, items };
}

export function buildBeam() {                         // faint cone of torchlight in the water
  const g = new THREE.CylinderGeometry(.03, 1.15, 6, 28, 1, true).translate(0,-3,0).rotateX(Math.PI/2);
  const m = new THREE.Mesh(g, material({ ...ADD, side: THREE.DoubleSide, vertex: `varying vec3 vW,vN; varying float vZ; void main() { vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vN = mat3(modelMatrix)*normal; vZ = -position.z/6.; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragment: `varying vec3 vW,vN; varying float vZ; void main() { float f = abs(dot(normalize(vN),normalize(cameraPosition-vW))); gl_FragColor = vec4(mix(vec3(.75,.9,.85),uTorchCol*vec3(.75,1.,1.15),.85)*f*f*pow(1.-vZ,2.5)*.085*step(.01,uTorchPos.w),1.); }` })); m.renderOrder = 21; m.frustumCulled = false; return m;
}
export function buildVignette() {
  const u = { uV: { value: 0 }, uBlink: { value: 0 } }, m = new THREE.Mesh(new THREE.SphereGeometry(.4,32,16), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `uniform float uV, uBlink; varying vec3 vP; void main() { float c = -normalize(vP).z; float a = smoothstep(mix(.35,.86,uV), mix(.05,.62,uV), c); a *= min(1.,uV*1.6); a = max(uV < .03 ? 0. : a,uBlink); if (a < .01) discard; gl_FragColor = vec4(0.,.02,.035,a); }` }));
  m.renderOrder = 999; m.frustumCulled = false; return { mesh: m, u: u.uV, blink: u.uBlink };
}
