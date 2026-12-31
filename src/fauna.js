import { animal, modelGeo, modelMap } from './models.js';
import * as THREE from 'three';
import { rng, CAVES } from './world.js';
import { material } from './shaders.js';
import { merge } from './scenery.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Bodies are lofted along +z (nose) from a profile of [z, halfWidth, halfHeight, yOffset].
export function loft(profile, seg = 10) {
  const pos = [], idx = []; for (const [z,w,h,y=0] of profile) for (let i = 0; i <= seg; i++) { const a = i/seg*6.2832; pos.push(Math.cos(a)*w, Math.sin(a)*h+y, z); }
  for (let r = 0; r < profile.length-1; r++) for (let i = 0; i < seg; i++) { const a = r*(seg+1)+i, b = a+seg+1; idx.push(a,b,a+1, a+1,b,b+1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function sheet(pts, tris) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(),3)); g.setIndex(tris.flat()); g.computeVertexNormals(); return g; }

// Species: body height and width, fin height, tail fork, dorsal streamer, colour pattern (see the shader).
const KINDS = {
  silver: { h: .72, w: .8, fin: .10, fork: .55, pat: 0 }, reef: { h: 1.05, w: 1, fin: .13, fork: .2, pat: 0 }, idol: { h: 1.75, w: .75, fin: .20, fork: .1, streamer: 1, pat: 1 },
  clown: { h: 1.0, w: 1.15, fin: .12, fork: -.2, pat: 2 }, tang: { h: 1.38, w: .75, fin: .13, fork: .25, pat: 3 }, parrot: { h: 1.12, w: 1.15, fin: .11, fork: .1, pat: 4 }, butterfly: { h: 1.6, w: .7, fin: .15, fork: .05, pat: 5 },
};
const SCHOOLS = [ // centre, count, spread, orbit, size, colour A, colour B, speed, species
  [[-4,-9,-3], 46, 1.5, 7, .30, [1,.80,.12], [1,.97,.85], 1.0, 'butterfly'], [[5,-15,4], 90, 2.0, 8, .20, [.35,.6,.95], [.8,.95,1], 1.5, 'silver'], [[0,-5,2], 26, 1.4, 9, .42, [.15,.75,.72], [.98,.50,.60], .9, 'parrot'],
  [[14,-28,-54], 50, 1.8, 10, .24, [.7,.75,.85], [1,.95,.9], .9, 'silver'], [[56,-37,-84], 34, 1.6, 7, .17, [.55,.75,1], [.9,1,1], .7, 'silver'], [[84,-49,-30], 44, 2.2, 9, .16, [.1,.8,.8], [.5,1,.9], .6, 'silver'],
  [[72,-44,16], 34, 1.5, 5, .40, [1,.86,.25], [1,1,.96], .8, 'idol'], [[72,-48,30], 40, 1.5, 5.5, .2, [1,.45,.25], [1,.85,.65], .9, 'reef'],
  [[34,-31,66], 130, 3.0, 11, .30, [.45,.65,.85], [.95,1,1], 1.7, 'silver'], [[26,-36,74], 40, 1.8, 7, .34, [.08,.26,.95], [1,.86,.12], 1.0, 'tang'], [[42,-35,62], 26, 1.6, 6, .40, [1,.86,.25], [1,1,.96], .8, 'idol'], [[30,-27,82], 90, 3.2, 10, .34, [.4,.55,.7], [.85,.95,1], 1.9, 'silver'],
  [[33,-9,90], 44, 1.6, 7, .32, [1,.82,.15], [1,.98,.88], .9, 'butterfly'], [[36,-5,92], 34, 1.5, 7, .32, [.08,.28,1], [1,.86,.12], 1.0, 'tang'], [[29,-12,89], 24, 1.6, 7, .46, [.12,.78,.74], [1,.52,.66], .8, 'parrot'], [[32,-3.5,89], 90, 1.8, 8, .16, [.45,.75,.95], [.95,1,1], 1.3, 'silver'],
  // the hidden caves: a silver cloud round the lost ship's mast, and two small families over her decks
  ...(CAVES ? [[[-8,-33,67], 80, 2.0, 8.5, .22, [.5,.75,1], [1,.95,.8], 1.1, 'silver'], [[-9,-35,76], 14, 1.0, 4, .40, [1,.86,.25], [1,1,.96], .7, 'idol'], [[-8,-36,59], 16, 1.1, 4, .32, [1,.82,.15], [1,.98,.88], .7, 'butterfly']] : []),
];
function fishBody({ h, w, fin, fork, streamer }, sides) {
  const P = [[-.5,.012,.045],[-.40,.03,.07],[-.27,.062,.125],[-.12,.10,.19],[.04,.122,.222],[.18,.122,.215],[.30,.10,.17],[.40,.066,.108],[.47,.03,.05],[.5,.002,.004]].map(([z,a,b]) => [z, a*w, b*(z < -.38 ? 1+(h-1)*.3 : z > .42 ? 1+(h-1)*.35 : h)]);
  const top = z => { for (let i = 1; i < P.length; i++) if (z <= P[i][0]) { const t = (z-P[i-1][0])/(P[i][0]-P[i-1][0]); return P[i-1][2]+(P[i][2]-P[i-1][2])*t; } return 0; };
  const strip = (z0, z1, sgn, H, sweep, tall = 0) => { const p = [], t = [], n = 8; for (let i = 0; i <= n; i++) { const u = i/n, z = z0+(z1-z0)*u, b = top(z)*.93, k = H*Math.sin(Math.PI*Math.min(1,u*.86+.12))**.7 + tall*Math.exp(-((u-.28)**2)*50); p.push([0,sgn*b,z],[0,sgn*(b+k),z-sweep*k/H*.12-tall*Math.exp(-((u-.28)**2)*50)*.75]); if (i) { const a = i*2; t.push([a-2,a-1,a],[a-1,a+1,a]); } } return { g: sheet(p,t), tag: () => 1 }; };
  const tp = [[0,0,-.44]], tt = []; for (let i = 0; i <= 10; i++) { const a = (i/10-.5)*2, L = .30*(1-fork*(1-Math.abs(a))**1.0)*(1-.12*a**4); tp.push([0,Math.sin(a*.88)*L*1.05,-.46-Math.cos(a*.88)*L]); if (i) tt.push([0,i,i+1]); }
  const pec = s => { const p = [[s*.105*w,-.035,.17]], t = []; for (let i = 0; i <= 5; i++) { const a = -.9+i*.36; p.push([s*(.11*w+.13*Math.cos(a*.6)),-.05-.10*Math.sin(a+.5),.13-.17*Math.cos(a*.7)]); if (i) t.push([0,i,i+1]); } return { g: sheet(p,t), tag: () => 1 }; };
  return merge([{ g: loft(P, sides) }, { g: sheet(tp,tt), tag: () => 1 }, strip(.22,-.38,1,fin,1,streamer?.55:0), strip(.02,-.38,-1,fin*.85,1), pec(1), pec(-1)]);
}
const PAINTED = ['butterfly','tang','parrot','idol','clown'];      // these wear pictures wrapped round shaped bodies; the plain bodies stand in until those have loaded
export function buildFish(sdf, data, older) {
  const painted = {};
  const bodies = {};
  const mat = material({ side: THREE.DoubleSide,
    vertex: /* glsl */`attribute float aTag; attribute vec4 iA, iB; attribute vec3 iC1, iC2; varying vec3 vW, vN, vP, vC1, vC2; varying vec2 vUv; varying float vT;
      // iA = centre, orbit radius; iB = phase, vertical offset, radial offset, size*sign(speed)
      uniform float uSpeed, uTight, uMany;       // uMany: how many fish show; the last ones shrink away, never vanish at once
      vec3 path(float t) { float a = t*uSpeed/iA.w + iB.x; float r = iA.w*(.72 + .22*sin(a*2.+iA.x) ) + iB.z;
        return iA.xyz + vec3(cos(a)*r, iB.y + sin(a*1.7+iA.z)*1.3*uTight + .15*sin(t*.9+iB.x*50.), sin(a)*r*.85); }
      void main() { vec3 p = position*iB.w*clamp((uMany - float(gl_InstanceID))/uMany*4.,0.,1.); float t = uTime; vec3 c = path(t), d = normalize(path(t+.08)-c);
        vec3 away = c - uHead; float n = exp(-dot(away,away)*.22); c += normalize(away+.001)*n*1.6;            // part around the diver
        vec3 r = normalize(cross(vec3(0.,1.,0.),d)), u = cross(d,r); float w = sin(t*(7.+uSpeed*3.) + iB.x*60. + position.z*5.)*(.02+.16*pow(.5-position.z,2.))*iB.w;
        #ifdef PICTURE
        p.x *= 1. + step(.8,aTag)*.45*sin(t*8. + iB.x*40.);                       // side fins flutter
        #endif
        p.x += w;
        vN = normalize(r*normal.x + u*normal.y + d*normal.z); vW = c + r*p.x + u*p.y + d*p.z; vP = position; vT = aTag; vC1 = iC1;
        #ifdef PICTURE
        vUv = uv; vC1 = vec3(.86+.28*fract(iB.x*7.31));
        #endif
        vC2 = iC2; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragment: /* glsl */`uniform float uPat; uniform sampler2D uMap; varying vec3 vW, vN, vP, vC1, vC2; varying vec2 vUv; varying float vT; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V)<0.) N = -N; vec4 v = vol(vW);
        float z = vP.z, y = vP.y, band = smoothstep(-.05,.10,y + .03*sin(z*22.)); vec3 alb;
        #ifdef PICTURE
        alb = texture2D(uMap,vUv).rgb; alb = mix(alb,alb*alb,.1)*vC1.x*(uPat > 2.5 && uPat < 3.5 ? 1.25 : .9);
        #else
        #define BAR(c,w) smoothstep(w,(w)*.72,abs(z + .10*y*y*8. - (c)))
        if (uPat < .5) { alb = mix(vC2*.8, vC1, band); alb = mix(alb, vC1*.65, vT*.6); }
        else if (uPat < 1.5) { alb = mix(vC2, vC1, smoothstep(.02,-.30,z)); alb = mix(alb, vec3(.03), max(BAR(.25,.085), max(BAR(-.20,.085), step(z,-.52)*step(-.60,z)))); if (vT > .5 && y > .5) alb = vC2; }
        else if (uPat < 2.5) { alb = vC1; float w = max(BAR(.25,.055), max(BAR(-.02,.065), BAR(-.36,.04))), e = max(BAR(.25,.08), max(BAR(-.02,.09), BAR(-.36,.06))); alb = mix(alb, vec3(.03), e); alb = mix(alb, vec3(1.), w); alb = mix(alb, vec3(.03), vT*smoothstep(-.66,-.72,z)); }
        else if (uPat < 3.5) { alb = vC1; float q = y - .07 - .07*sin(z*6.+1.); alb = mix(alb, vec3(.012,.015,.08), smoothstep(.055,.035,abs(q))*step(-.40,z)*step(z,.30)*(1.-vT)); alb = mix(alb, vC2, vT*step(z,-.46)); }
        else if (uPat < 4.5) { float sc = .8+.35*texture2D(uDetail, vP.zy*3.).b; alb = mix(vC2, vC1, smoothstep(-.12,.12,y+.05*sin(z*14.)))*sc; alb = mix(alb, vec3(1.,.72,.25), smoothstep(.36,.42,z)*.8); alb = mix(alb, mix(vC2,vC1,.5+.5*sin(y*40.)), vT*.8); }
        else { alb = mix(vC1, vC2, smoothstep(.05,-.22,y)*.7); alb = mix(alb, vC2, smoothstep(.10,.30,z)*.75); alb = mix(alb, vec3(.03), max(BAR(.34,.045), BAR(-.40,.035))); alb *= 1. - .25*smoothstep(.35,.5,abs(fract((y+z*.6)*16.)-.5))*(1.-vT); }
        if (vT < .5) { float eye = length((vP.yz-vec2(.035,.36))*vec2(1.,1.)); alb = mix(alb, vec3(.95,.9,.7), smoothstep(.040,.034,eye)); alb = mix(alb, vec3(.01), smoothstep(.028,.022,eye)); } else alb *= .8+.35*abs(sin(atan(y,z+.42)*26.));
        alb *= alb;
        #endif
        float sh = pow(max(dot(reflect(-V,N), normalize(vec3(.2,1.,.1))),0.),10.);
        vec3 L = v.rgb*(1.3+.7*N.y) + sunLight(vW,v.a,.15+.45*max(N.y,0.)) + torch(vW,N)*3.; vec3 c = alb*L + sh*(v.rgb*1.6 + torch(vW,N)*.8) + alb*v.rgb*.8; gl_FragColor = vec4(finish(applyWater(c,vW)),1.); }`,
    uniforms: { uSpeed: { value: 1 }, uTight: { value: 1 }, uMany: { value: 1e6 }, uPat: { value: 0 }, uMap: { value: null } } });
  const g = new THREE.Group(), r = rng(77);
  // a clownfish family for some of the reef anemones
  const homes = []; for (const k of ['anem:5','anem:6']) { const o = data.head.inst[k]; if (!o) continue; const d = data.view(Float32Array, o.at, o.n*14); let got = 0; for (let i = 0; i < o.n && got < 12; i++) { const o = i*14, s = d[o+7]; if (s <= .7) continue; const at = V(0,.8*s,0).applyQuaternion(new THREE.Quaternion(d[o+3],d[o+4],d[o+5],d[o+6])).add(V(d[o],d[o+1],d[o+2])); if (sdf.at(at) < .8) continue; got++;      /* out along the anemone, clear of the rock it grows on */ homes.push([at.toArray(), 4, .35, .5, .15, [1,.36,.04], [1,1,1], .35, 'clown']); } }
  for (const [c, all, spread, orbit, size, a, b, speed, kind] of [...SCHOOLS, ...homes]) {
    const n = older && all > 10 ? Math.round(all*.65) : all, K = KINDS[kind], body = bodies[kind] ??= fishBody(K, older ? 7 : 9), home = kind === 'clown', p = home ? V(...c) : sdf.push(V(...c), 4), R = home ? orbit : Math.min(orbit, Math.max(2.5, sdf.at(p)*.95)), A = [], B = [], C = [], D = [];
    for (let i = 0; i < n; i++) { const q = () => (r()+r()+r()-1.5)*spread; A.push(p.x,p.y,p.z,R); B.push(home ? i*1.7 : q()*.42/spread*2.2+(i%3)*.12, q()*.55, q()*.6, size*(.7+r()*.6)); const k = .85+r()*.3; C.push(...a.map(x=>x*k)); D.push(...b.map(x=>x*k)); }
    const geo = new THREE.InstancedBufferGeometry(); geo.index = body.index; Object.assign(geo.attributes, body.attributes); geo.instanceCount = n;
    [['iA',A,4],['iB',B,4],['iC1',C,3],['iC2',D,3]].forEach(([k,v,s]) => geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), s)));
    geo.boundingSphere = new THREE.Sphere(p, R+5); const m = mat.clone(); for (const k in mat.uniforms) if (!['uSpeed','uTight','uMany','uPat','uMap'].includes(k)) m.uniforms[k] = mat.uniforms[k]; m.uniforms.uSpeed = { value: speed }; m.uniforms.uTight = { value: home ? .12 : 1 }; m.uniforms.uMany = { value: 1e6 }; m.uniforms.uPat = { value: K.pat }; m.uniforms.uMap = { value: null };
    const mesh = new THREE.Mesh(geo, m); mesh.userData.school = kind; mesh.userData.cull = { c: p, r: R+4 }; g.add(mesh);
    if (PAINTED.includes(kind)) (painted[kind] ??= Promise.all([older ? null : modelGeo('fish-'+kind), modelGeo(`fish-${kind}-lite`), modelMap('fish-'+kind, true)])).then(([near, far, map]) => {
      const wear = src => { const q = new THREE.InstancedBufferGeometry(); q.index = src.index; Object.assign(q.attributes, geo.attributes, src.attributes); q.instanceCount = n; q.boundingSphere = geo.boundingSphere; return q; };
      mesh.geometry = wear(near ?? far); if (near) mesh.userData.lod = [mesh.geometry, wear(far)]; m.uniforms.uMap.value = map; m.defines = { ...m.defines, PICTURE: 1 }; m.needsUpdate = true; }).catch(e => console.warn(e));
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
  for (const [c, n, spread, cols] of [[[84,-46,-30], 26, [14,6,16], [[.15,.8,1],[.9,.3,.9],[.3,1,.8]]], [[72,-36,22], 9, [12,6,12], [[.5,.8,1],[1,.75,.6]]], [[34,-28,74], 7, [12,6,14], [[1,.55,.6],[.6,.7,1]]], [[56,-34,-84], 6, [9,5,9], [[.75,.45,1]]], ...(CAVES ? [[[-8,-29,68], 7, [8,3.5,12], [[.35,.75,1],[1,.72,.35]]]] : [])]) {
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
export function buildSwimmers(sdf, lite) {
  const g = new THREE.Group(), list = [], manta = freq => animal('manta', { unit: 2.1032, size: 4.2, flap: [.42,freq,.10], alb: .85, lite }), q = V();
  const add = (m, fn, s, spd) => { m.scale.setScalar(s); g.add(m); list.push({ m, fn, spd, r: 8*s }); };
  const ring = (c, R, h, ph, dir = 1) => (t, o) => o.set(c[0]+Math.cos(dir*t+ph)*R[0], c[1]+Math.sin(t*1.3+ph)*h, c[2]+Math.sin(dir*t+ph)*R[1]);
  for (let i = 0; i < 5; i++) add(manta(1.1+i*.07), ring([33,-28-(i%3)*2.2,74+i*1.5], [9+i*.8,10+i*.7], 1.2, i*1.35), .9+(i%2)*.35, .075);
  add(manta(1), ring([72,-34.4,22],[7,9],.7,0,-1), .9, .07);       // over the temple; these loops are checked against rock and stone by tools/dev/animals.cjs
  for (const [c, R, ph] of [[[0,-8,0],[7,6],0],[[-2,-13,2],[8,8],3],[[72,-37.5,22],[10,15],1]]) add(animal('turtle', { unit: 1.001, size: 2, flap: [.62,1.5,0], alb: .8, lite }), ring(c,R,1.1,ph), 1, .06);
  const whale = animal('whale', { unit: 7.3435, size: 14, flap: [.16,.55,.42], alb: .85, lite, mapLite: true });
  add(whale, (t, o) => o.set(35+Math.cos(t)*13, -27+Math.sin(t*2)*.4, 112+Math.sin(t)*18), 1, .06);
  // one whale shark, cruising the open blue above the whale; this loop keeps its nose, fins and tail at least 1.5 m from rock
  add(animal('whaleshark', { unit: 4.7547, size: 9.5, flap: [.10,.5,.5], alb: .95, lite, mapLite: true, fishlike: true }), (t, o) => o.set(31.7+Math.cos(t)*12.3, -18.2+Math.sin(t*2)*.6, 92.4+Math.sin(t)*12), 1, .075);
  // three dolphins come in from the open sea, leap past the Tide Garden and are gone again: about 20 seconds in every two and a half minutes
  for (let i = 0; i < 3; i++) add(animal('dolphin', { unit: 1.4603, size: 2.9, flap: [.2,3.4+i*.2,.62], alb: .52, shine: .22, lite }), (t, o) => { const q = t-6.2-i*.13, lap = Math.floor((q+Math.PI)/6.2832); return o.set(34+Math.sin(q)*14, -2.1+3.1*Math.sin(q*9)-(lap%3 ? 900 : 0), 147+(i%2)*1.6-45*Math.cos(q)); }, 1, .13);
  for (const [c, R, ph] of [[[33,7,94],[13,9],0],[[33,8.5,98],[17,8],2],[[31,6,92],[9,7],4],[[0,8.6,0],[8,8],1]]) add(animal('gull', { unit: .8508, size: 1.7, flap: [.46,3.2+ph*.2,0], alb: .8, shine: .03, lite }), ring(c,R,.7,ph), .75, .22);
  const a = V(), b = V();
  return { group: g, list, whale, update(t, head, range) { for (const s of list) { s.fn(t*s.spd, a); s.m.visible = a.distanceTo(head)-s.r < range; if (!s.m.visible) continue; const lod = s.m.userData.lod; if (lod) { const away = a.distanceTo(head)-s.r*.5; const { farAt = 16 } = s.m.userData; if (s.m.geometry === lod[0] ? away > farAt : away < farAt-2) s.m.geometry = lod[s.m.geometry === lod[0] ? 1 : 0]; } s.fn(t*s.spd+.02, b); s.m.position.copy(a); q.subVectors(b,a).normalize();
      const yaw = Math.atan2(q.x,q.z); s.fn(t*s.spd+.1, b).sub(a).normalize(); let turn = Math.atan2(b.x,b.z)-yaw; turn = Math.atan2(Math.sin(turn),Math.cos(turn)); s.m.rotation.set(-Math.asin(q.y), yaw, -turn*3.5); } } };
}
