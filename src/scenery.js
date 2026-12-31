// Instanced scenery: plants, coral, crystals, glowing life and the temple.
import * as THREE from 'three';
import { modelGeo, modelMap, BUMP } from './models.js';
import { TEMPLE, rng } from './world.js';
import { INSTANCE, U, material } from './shaders.js';
import { block, crystalShapes, hoop, post, TIP } from './solid.js';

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
  grass() { const r = rng(1); return merge(Array.from({ length: 7 }, (_, i) => ({ g: ribbon(.13+r()*.06, .7+r()*.7, 5, .10+r()*.18).rotateY(i*2.4).translate((r()-.5)*.4,0,(r()-.5)*.4), tag: (x,y) => y }))); },
  // soft anemone: a plump column crowned with thick, rounded tentacles
  anem(lite) { const L = [{ g: new THREE.LatheGeometry([[.20,0],[.15,.08],[.15,.22],[.24,.32],[.17,.35],[0,.33]].map(p => new THREE.Vector2(...p)), lite?9:14), tag: (x,y) => y*.4 }], sides = lite?4:6, segs = lite?3:5;
    for (const [n, rad, len, lean] of lite ? [[11,.19,.46,.62],[6,.09,.50,.25]] : [[15,.20,.44,.72],[11,.13,.50,.42],[5,.05,.52,.14]]) for (let i = 0; i < n; i++) { const g = new THREE.CylinderGeometry(1,1,1,sides,segs,false), p = g.attributes.position, a = i/n*6.283+rad*9, l = len*(.85+.3*((i*7)%5)/5);
      for (let j = 0; j < p.count; j++) { const t = p.getY(j)+.5, w = .036*(1-.25*t)*(t > .99 ? .75 : 1) + .010*Math.exp(-((t-.9)**2)*60), ang = lean*(1-.55*t), out = Math.sin(ang)*l*t, up = Math.cos(ang)*l*t; p.setXYZ(j, p.getX(j)*w+rad+out, .31+up, p.getZ(j)*w); }
      g.rotateY(a); g.computeVertexNormals(); L.push({ g, tag: (x,y,z,j) => .4+Math.min(1,Math.max(0,(y-.31)/.42)) }); } return merge(L); },
  // glowing tulip-shaped cup with a ruffled lip
  cup(lite) { const n = lite?12:20, g = new THREE.LatheGeometry([[.05,0],[.045,.25],[.06,.42],[.17,.56],[.25,.74],[.29,.94],[.34,1.02]].map(p => new THREE.Vector2(...p)), n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i),p.getX(i)), k = 1+.13*Math.sin(a*6)*Math.max(0,y-.5)*2; p.setXYZ(i, p.getX(i)*k, y+.05*Math.sin(a*6+1)*Math.max(0,y-.6)*2, p.getZ(i)*k); } g.computeVertexNormals(); return merge([{ g, tag: (x,y) => y }, { g: new THREE.SphereGeometry(.075,8,6).translate(0,.62,0), tag: () => 1.3 }]); },
  plate(lite) { const L = [], n = lite?14:24; for (const [y, R, ox, oz] of [[.42,.75,0,0],[.68,.50,.12,.08],[.24,.42,-.38,.22]]) { const g = new THREE.LatheGeometry([[.07,y-.42 < 0 ? 0 : y-.36],[.10,y-.1],[R*.6,y-.03],[R,y+.05],[R*.97,y+.085],[R*.5,y+.03],[0,y]].map(p => new THREE.Vector2(...p)), n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i),p.getX(i)), q = Math.hypot(p.getX(i),p.getZ(i))/R, k = 1+q*(.09*Math.sin(a*3+y*9)+.05*Math.sin(a*8)); p.setXYZ(i,p.getX(i)*k+ox,p.getY(i)+q*q*.05*Math.sin(a*5+y*7),p.getZ(i)*k+oz); } g.computeVertexNormals(); L.push({ g, tag: (x,Y,z) => Math.min(1,Math.hypot(x-ox,z-oz)/R) }); } return merge(L); },
  brain(lite) { const g = new THREE.SphereGeometry(1,lite?14:24,lite?7:12,0,6.2832,0,1.75), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1+.06*Math.sin(p.getX(i)*4+1)*Math.sin(p.getZ(i)*4); p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k); } g.computeVertexNormals(); return merge([{ g, tag: (x,y) => y }]); },
  tubes(lite) { const r = rng(14), L = []; for (let i = 0; i < 6; i++) { const h = .45+r()*.65, w = .09+r()*.05, a = i*1.05, d = i ? .17+r()*.08 : 0, g = new THREE.LatheGeometry([[w*.6,0],[w*.9,h*.35],[w*1.05,h*.8],[w*1.15,h],[w*.92,h+.02],[w*.78,h*.93],[w*.6,h*.55]].map(p => new THREE.Vector2(...p)), lite?8:12); g.rotateZ(-.22*Math.cos(a)*(i?1:0)).rotateX(.22*Math.sin(a)*(i?1:0)).translate(Math.cos(a)*d,0,Math.sin(a)*d); g.computeVertexNormals(); L.push({ g, tag: (x,y) => y/h }); } return merge(L); },
  starfish() { const g = new THREE.CylinderGeometry(1,1,1,40,1), p = g.attributes.position, G = new THREE.CircleGeometry(1,40), q = G.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), R = Math.hypot(x,y), a = Math.atan2(y,x), arm = .36+.64*Math.pow(.5+.5*Math.cos(a*5),1.7); q.setXYZ(i, x*arm, R < .1 ? .30 : .015, y*arm); } G.index.array.reverse(); const m = G.clone(), M = m.attributes.position; for (let i = 0; i < M.count; i++) if (Math.hypot(M.getX(i),M.getZ(i)) > .01) M.setXYZ(i,M.getX(i)*.6,.19,M.getZ(i)*.6);
    const pos = [], idx = []; const ring = (geo) => { const s = pos.length/3, a = geo.attributes.position; for (let i = 1; i <= 41; i++) pos.push(a.getX(i),a.getY(i),a.getZ(i)); return s; }; pos.push(0,.27,0); const A = ring(m), B = ring(G); for (let i = 0; i < 40; i++) idx.push(0,A+i+1,A+i, A+i,A+i+1,B+i, B+i,A+i+1,B+i+1); const o = new THREE.BufferGeometry(); o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); o.setIndex(idx); o.computeVertexNormals(); return merge([{ g: o, tag: (x,y,z) => Math.hypot(x,z) }]); },
  // a plump little crab: round shell, big claws, eyes on stalks. Tags: 0 shell, 1 legs, 2 claws, 3 eyes
  crab(lite) { const L = [], put = (g, t) => { g.computeVertexNormals(); L.push({ g, tag: () => t }); }, s1 = new THREE.SphereGeometry(1,lite?12:18,lite?8:12), p = s1.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x*.44*(1+.10*z), .27+(y > 0 ? y*.20 : y*.12), z*.31*(1-.12*x*x)); } put(s1,0);
    const bar = (a, b, r0, r1) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r1,r0,A.distanceTo(B),lite?5:7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), B.clone().sub(A).normalize())).translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2); return g; };
    for (const s of [-1,1]) { for (let i = 0; i < 3; i++) { const z = .10-i*.15, k = [s*(.62-.03*i),.30,z*1.5-.03]; put(bar([s*.34,.22,z],k,.055,.045),1); put(bar(k,[s*(.74-.04*i),.0,z*1.9-.05],.045,.014),1); }
      put(bar([s*.33,.24,.20],[s*.50,.27,.40],.055,.06),2); const c = new THREE.SphereGeometry(1,lite?9:12,lite?6:9); c.scale(.125,.10,.165).rotateY(-s*.35).translate(s*.46,.29,.52); put(c,2);
      for (const [o, l] of [[.055,.25],[-.045,.20]]) { const q = new THREE.ConeGeometry(.052,l,lite?5:8); q.rotateX(Math.PI/2).rotateY(-s*(.5+o*3)).translate(s*(.40+o*s*s),.30,.70); put(q,2); }
      put(bar([s*.11,.38,.24],[s*.12,.53,.28],.022,.020),0); put(new THREE.SphereGeometry(.058,lite?8:12,lite?6:8).translate(s*.12,.56,.29),3); } return merge(L); },
  fern() { const L = []; for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(1,1,2,6), p = g.attributes.position, l = .8+.35*((i*3)%4)/4; for (let j = 0; j < p.count; j++) { const t = p.getY(j)+.5, u = p.getX(j)*2, w = .17*Math.sin(Math.PI*Math.min(1,t*.93+.06))**.8; p.setXYZ(j, u*w, Math.sin(t*1.9)*.52*l - Math.abs(u)*w*.35, t*l*.95); } g.rotateY(i*.698+(i%2)*.2); g.computeVertexNormals(); L.push({ g, tag: (x,y,z,j) => .3+.7*Math.min(1,Math.hypot(x,z)) }); } return merge(L); },
  vine() { const r = rng(8), L = []; for (let k = 0; k < 3; k++) for (let i = 0; i < 11; i++) { const y = -(i+r())/11, g = new THREE.CircleGeometry(.085+r()*.05,5); g.scale(1,.055/.085*.32,1); g.rotateX(-.5).rotateY(r()*6.28).translate((k-1)*.22+.05*Math.sin(y*20), -y, (r()-.5)*.14); g.computeVertexNormals(); L.push({ g, tag: () => .5+r()*.5 }); } return merge(L); },
  palm() { const L = [], H = 3.2, tr = new THREE.CylinderGeometry(.09,.17,H,7,5,true).translate(0,H/2,0), q = tr.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i,q.getX(i)+.35*(q.getY(i)/H)**2); tr.computeVertexNormals(); L.push({ g: tr, tag: () => -1 });
    for (let f = 0; f < 11; f++) { const pos = [], n = 9, len = 1.9+.4*((f*5)%3), dr = .9+.35*((f*7)%4)/3, P = t => [t*len*(1-.15*t), .55*Math.sin(t*2.2)-dr*t*t]; for (let i = 0; i < n; i++) for (const s of [-1,1]) { const t = (i+.6)/n, a = P(t), b = P(Math.min(1,t+.09)), w = .62*Math.sin(Math.PI*(t*.82+.14)); pos.push(a[0],a[1],0, b[0],b[1],0, b[0]+w*.35,b[1]-w*.34,s*w); } const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.rotateY(f*.571+(f%2)*.12).translate(.35,H,0); g.computeVertexNormals(); L.push({ g, tag: (x,y,z) => .45+.4*Math.hypot(x-.35,z)/2 }); } return merge(L); },
  coral(lite) { const r = rng(4), L = [], grow = (a, d, len, rad, n) => { const b = a.clone().addScaledVector(d, len); L.push({ g: tube(a,b,rad,rad*.75,lite?3:5), tag: () => b.y });
      if (!n) { const s = new THREE.SphereGeometry(rad*1.05, 5, 3); s.translate(b.x,b.y,b.z); L.push({ g: s, tag: () => 1.2 }); return; }
      const k = n > 2 ? 3 : 2; for (let i = 0; i < k; i++) grow(b, d.clone().add(V(r()-.5,(r()-.2)*.5,r()-.5).multiplyScalar(1.5)).normalize(), len*(.7+r()*.2), rad*.75, n-1); };
    grow(V(0,0,0), V(0,1,0), .22, .075, 3); return merge(L); },
  fan() { const g = new THREE.PlaneGeometry(1.5, 1.3, 12, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i)/.75, t = p.getY(i)/1.3+.5, a = u*1.15; p.setXYZ(i, Math.sin(a)*t*1.05, Math.cos(a)*t*1.15, .13*Math.sin(u*4+t*3)*t); } g.computeVertexNormals(); return merge([{ g, tag: (x,y) => y }]); },
  root() { const r = rng(6); return merge(Array.from({ length: 4 }, (_, i) => { const L = [], w = .03+r()*.04, sx = (r()-.5)*.5, sz = (r()-.5)*.5, g = new THREE.CylinderGeometry(w, w*.25, 1, 4, 9, true).translate(0,.5,0).rotateZ(Math.PI).rotateX(0), p = g.attributes.position, s = .55+r()*.45;
      for (let j = 0; j < p.count; j++) { const t = -p.getY(j); p.setXYZ(j, p.getX(j)+sx+.12*Math.sin(t*9+i), t*s, p.getZ(j)+sz+.1*Math.cos(t*7+i*2)); } g.computeVertexNormals(); return { g, tag: (x,y) => y }; })); },
  crystal() { const g = new THREE.CylinderGeometry(1, 1.05, .82, 6, 1, true).translate(0,.41,0), c = new THREE.ConeGeometry(1, .18, 6, 1, true).translate(0,.91,0); return merge([{ g: g.toNonIndexed() }, { g: c.toNonIndexed() }].map(o => { o.g.computeVertexNormals(); return { g: o.g, tag: (x,y) => y }; })); },
  strand() { const L = [ribbon(.035,1,10), ribbon(.035,1,10).rotateY(1.57)]; return merge(L.map(g => ({ g, tag: (x,y) => y }))); },
};
const VERT = (extra, unit = 1) => INSTANCE + /* glsl */`
  attribute float aTag; varying vec3 vW, vN, vC, vP; varying float vT, vS;
  void main() { vec3 p = position*iScl*${unit.toFixed(1)}; vT = aTag; vS = iSeed; vC = iCol; vP = position;
    vN = normalize(qrot(iQuat, normal/iScl) + 1e-5); vec3 w = qrot(iQuat, p); ${extra}
    vW = w + iPos; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`;
// Small plants and animals shrink away with distance, each at a distance that suits its size: a tall one stands until the haze has it, a tiny one goes when it is only a speck.
// So nothing seems to grow as you swim up to it. HEIGHT: how tall one is for its iScl.y. REACH: how many times its own height away it can still be seen.
export const REACH = 42, HEIGHT = { brain: 1.08, plate: .94, anem: .85, tubes: .98, grass: 1.13, coral: .82, vine: .98, starfish: 1, crab: .62 };
const goes = kind => `min(uFar*.95, ${(REACH*HEIGHT[kind]).toFixed(2)}*iScl.y)`, fade = kind => `(1.-smoothstep(.84,1.,distance(iPos,cameraPosition)/${goes(kind)}))`, FADE = kind => `w *= ${fade(kind)}; `;
const PUSH = reach => `
    vec3 ha = w + iPos - uHandA.xyz, hb = w + iPos - uHandB.xyz; w += ${reach.toFixed(1)}*(normalize(ha+.001)*exp(-dot(ha,ha)*3.)*.3 + normalize(hb+.001)*exp(-dot(hb,hb)*3.)*.3);`;
const SWAY = (a, reach = 1) => `float sw = ${a.toFixed(3)}*length(w)*length(w); w.xz += sw*swell(iPos, iSeed*.6);` + PUSH(reach);
// Anemones: the swell bends them with the tips trailing, each tentacle ripples on its own, and a touched one folds shut (uTouch). Lengths are kept, so nothing stretches.
const ANEMONE = `
    float shut = 0.; for (int i = 0; i < 8; i++) if (distance(iPos,uTouch[i].xyz) < .02) shut = max(shut,uTouch[i].w);
    float hi = min(length(p)/iScl.y,1.3), soft = hi*hi, turn = atan(p.z,p.x+.0001), len = length(p);
    p.xz *= 1. - .68*shut*smoothstep(.25,.8,hi); p.y *= 1. - .22*shut*hi; len *= 1. - .22*shut*hi; soft *= 1. - .75*shut;
    vec3 side = normalize(vec3(-p.z,0.,p.x+.0001)); p += iScl.y*soft*(side*.10*sin(uTime*1.5 - hi*4.5 + turn*3. + iSeed*6.) + vec3(0.,.07,0.)*sin(uTime*1.1 - hi*4. + turn*5. + iSeed*9.));
    w = qrot(iQuat,p); w.xz += iScl.y*soft*.20*swell(iPos, hi*.9 + iSeed*.4); w *= len/max(length(w),.001);` + PUSH(.6);
const HEADF = `varying vec3 vW, vN, vC, vP; varying float vT, vS;
  void main() { vec3 V = normalize(cameraPosition - vW), N = normalize(vN + 1e-5); vec4 v = vol(vW);`;
const lit = (body, wrap = '.35', alpha = '1.') => HEADF + /* glsl */`
    if (dot(N,V) < 0.) N = -N; vec3 alb = vC, emi = vec3(0.); ${body}
    vec3 L = v.rgb*(1.5 + 1.0*N.y) + sunLight(vW, v.a, ${wrap} + (1.-${wrap})*max(dot(N,uSunDir),0.)) + torch(vW,N)*3.2;
    gl_FragColor = vec4(finish(applyWater(alb*L + emi, vW)), ${alpha}); }`;
const two = { side: THREE.DoubleSide };
const MAT = {
  grass: () => material({ ...two, vertex: VERT(FADE('grass') + SWAY(.10)), fragment: lit(`alb *= .4 + 1.*vT; emi = alb*v.rgb*.5;`, '.6') }),
  coral: () => material({ vertex: VERT(FADE('coral')), fragment: lit(`alb = alb*alb*(.55 + .5*vT) + .3*vC*smoothstep(.75,1.2,vT); emi = alb*v.rgb*.9;`) }),
  fan: () => material({ ...two, vertex: VERT(SWAY(.05)), fragment: lit(`float a = atan(vP.x,vP.y)*24., r = length(vP.xy); float h = min(abs(fract(a + sin(r*9.)*.4)-.5), abs(fract(r*17. + sin(a)*.3)-.5)); if (h > .19 && r > .12) discard; if (r > 1.02 + .08*sin(a*1.7)) discard; alb *= alb*(1.-h*1.6)*1.3; emi = alb*v.rgb*.9;`, '.6') }),
  root: () => material({ ...two, vertex: VERT(SWAY(.006,.4)), fragment: lit(`alb *= .6 + .6*texture2D(uDetail, vW.xy*vec2(2.,.6)).b;`) }),
  crystal: () => material({
    // The point is as long as the beam is wide, not a share of its length, and leans a little to one side, each its own way.
    vertex: 'varying vec3 vL, vE, vF; varying vec4 vB;' + INSTANCE + /* glsl */`attribute float aTag; varying vec3 vW, vN, vC; varying float vT, vS;
      void main() { float tip = min(.18*iScl.y, ${TIP.toFixed(2)}*iScl.x), k = clamp((position.y-.82)/.18,0.,1.), on = step(.0001,normal.y);
        vec2 lean = vec2(cos(iSeed*39.),sin(iSeed*39.))*iScl.xz*.45; vec3 p = vec3(position.x*iScl.x, position.y < .82 ? position.y/.82*(iScl.y-tip) : iScl.y-tip+k*tip, position.z*iScl.z); p.xz += lean*k;
        vec3 n = normal/vec3(iScl.x,mix(iScl.y,tip/.18,on),iScl.z); n.y -= on*dot(n.xz,lean)/tip; n = normalize(n+1e-5); vec4 back = vec4(-iQuat.xyz,iQuat.w);
        vT = p.y/iScl.y; vS = iSeed; vC = iCol; vF = n; vN = qrot(iQuat,n); vW = qrot(iQuat,p)+iPos; vE = qrot(back,cameraPosition-vW); vL = vec3(p.xz-lean*k,p.y); vB = vec4(iScl.xz,1.-k,iScl.y);
        gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragment: 'varying vec3 vL, vE, vF; varying vec4 vB;' + HEADF + /* glsl */`
    // Selenite: clear at the thin edges, milky and lit from within where it is thick. The way through the six-sided beam is worked out exactly, so its far walls and the veils inside shift as you move.
    vec3 n = normalize(vF), R = refract(-normalize(vE), n, .72), rr = refract(-V, N, .72); vec2 size = vB.xy*max(vB.z,.06), q = vL.xy/size, r = R.xz/size;
    const vec3 mx = vec3(.5,1.,.5), mz = vec3(.866,0.,-.866); vec3 o = q.x*mx + q.y*mz, w = r.x*mx + r.y*mz, t3 = (.866 - o*sign(w))/max(abs(w),.0001); float t = min(min(t3.x,min(t3.y,t3.z)), vB.x*5.);
    vec3 out3 = abs(o + w*t), in3 = abs(o); float second = out3.x+out3.y+out3.z-max(out3.x,max(out3.y,out3.z))-min(out3.x,min(out3.y,out3.z)), wall = .866-second, edge = .866-(in3.x+in3.y+in3.z-max(in3.x,max(in3.y,in3.z))-min(in3.x,min(in3.y,in3.z)));
    float side = t3.x < min(t3.y,t3.z) ? sign(w.x) : t3.y < t3.z ? 2.*sign(w.y) : 3.*sign(w.z), facet = fract(side*.381+.5+vS);
    vec2 a = (q + r*t*.25)*vec2(.17,.13), b = (q + r*t*.7)*vec2(.27,-.33); float y1 = (vL.z + R.y*t*.25)/vB.x, y2 = (vL.z + R.y*t*.7)/vB.x;
    float veil = texture2D(uDetail, vec2(a.x+a.y+vS*3., y1*.012+vS)).b, deep = texture2D(uDetail, vec2((b.x+b.y)*.45+vS*7., y2*.030+(b.x-b.y)*.9), 1.5).b;
    float thick = 1.-exp(-t/vB.x*(.22+.9*veil*(.5+vS))), core = exp(-4.5*pow(q.x*r.y-q.y*r.x,2.)/max(dot(r,r),.0001)), sheet = smoothstep(.45,.75,deep), f = .04+.96*pow(1.-max(dot(N,V),0.),4.);
    vec3 behind = vol(vW + rr*(t+1.5)).rgb, mirror = uLite > .5 ? v.rgb : vol(vW + reflect(-V,N)*4.).rgb, light = v.rgb*.55 + behind*.75;
    float root = smoothstep(.75,0.,vT), glow = (.85+.15*sin(uTime*.4+vS*6.28))*uGlow; vec3 own = mix(vC, vec3(1.), smoothstep(.3,.6,vC.b)), milk = own*(vec3(.92,.98,1.02)*dot(light,vec3(.30,.40,.30)) + light*.35);
    vec3 c = behind*own*own*vec3(.30,.66,.90)*(1.-thick)*.8 + thick*milk*(.17+.36*veil+.40*sheet)*(.66+.6*facet)
      + own*mix(vC,vec3(1.),.5)*core*thick*(mix(vec3(.92,.96,.98), vec3(1.85,.84,.27), smoothstep(.05,.8,root))*(.30+1.05*root*root)*(.75+.5*sheet))*glow*(1.+.8*(1.-own.b));
    float fw = fwidth(wall)+.012, fe = fwidth(edge)+.010; c += light*own*(.30*smoothstep(fw*1.5,0.,wall)*(1.-.6*thick) + .55*smoothstep(fe*1.5,0.,edge));
    c += mirror*f*1.3 + vC*sunLight(vW,v.a,.5)*(.2+.5*thick*veil); vec3 T = torch(vW,N); c += T*vC*(.12+.55*thick*(.3+veil)) + T*(2.+3.*veil)*pow(max(dot(N, normalize(V + normalize(uTorchPos.xyz - vW))),0.), 110.);
    gl_FragColor = vec4(finish(applyWater(c, vW)), 1.); }` }),
  anem: () => material({ vertex: VERT(ANEMONE + FADE('anem')), fragment: lit(/* glsl */`
      float near = exp(-.6*dot(vW-uHandA.xyz,vW-uHandA.xyz)) + exp(-.6*dot(vW-uHandB.xyz,vW-uHandB.xyz)), tip = smoothstep(1.05,1.4,vT), rim = pow(1.-abs(dot(N,V)),1.5), deep = smoothstep(-38.,-46.,vW.y);
      float pulse = .65 + .35*sin(uTime*.8 + vS*6.28 + vW.x*.4); vec3 body = mix(vC*.75, vC*vec3(.95,1.,1.) + .15, smoothstep(.4,1.2,vT)); alb = mix(body*body, vC*.12, deep);
      emi = mix(alb*v.rgb*.8*(1.+rim), vC*(.05 + .22*smoothstep(.35,1.2,vT) + .45*rim*smoothstep(.3,1.,vT) + .95*tip)*pulse*(1.+2.5*near)*uGlow, deep);`, '.5') }),
  cup: () => material({ ...two, vertex: VERT(SWAY(.05)), fragment: lit(/* glsl */`
      float near = exp(-.6*dot(vW-uHandA.xyz,vW-uHandA.xyz)) + exp(-.6*dot(vW-uHandB.xyz,vW-uHandB.xyz)), a = atan(vP.x,vP.z), rib = .5+.5*cos(a*12.), lip = smoothstep(.86,1.02,vT)*step(vT,1.2);
      float pulse = .65 + .35*sin(uTime*.7 + vS*6.28 - vT*2.); alb = vC*.14; emi = (vC*(.05 + .30*smoothstep(.35,.9,vT)*(.5+.5*rib) + .75*lip) + mix(vC,vec3(1.),.45)*step(1.2,vT)*1.3)*pulse*(1.+2.*near)*uGlow;`) }),
  plate: () => material({ ...two, vertex: VERT(FADE('plate')), fragment: lit(`vec4 g = texture2D(uDetail, vP.xz*1.7); alb = mix(vC*vC*.75, vC*vC, vT)*(.55+.7*g.b) + .30*smoothstep(.86,1.,vT)*vC; emi = alb*v.rgb*.9;`, '.45') }),
  brain: () => material({ vertex: VERT(FADE('brain')), fragment: lit(`vec2 q = vP.xz*(1.7+.5*vP.y); vec2 w = texture2D(uDetail,q*.22+vS).rg*1.6; float m = sin((q.x+w.x*2.)*9.+sin((q.y+w.y)*7.)*2.2)*.5+.5; alb = mix(vC*vC*.42, vC*vC*1.05+.04, smoothstep(.25,.7,m)); emi = alb*v.rgb*.9;`, '.4') }),
  tubes: () => material({ ...two, vertex: VERT(FADE('tubes')), fragment: lit(`float g = texture2D(uDetail, vec2(atan(vP.x,vP.z)*.6, vP.y*.8)).b; alb = vC*vC*(.35+.55*vT)*(.7+.5*g) + .25*vC*smoothstep(.93,1.,vT); emi = alb*v.rgb*.9;`, '.45') }),
  starfish: () => material({ vertex: VERT(FADE('starfish')), fragment: lit(`float d = texture2D(uCaust, vP.xz*1.3+vS).r; alb = vC*vC*(.8+.3*vP.y*4.) + d*.35; emi = alb*v.rgb*.4;`, '.4') }),
  crab: () => material({ vertex: VERT(`float cu = uTime*(.16+.10*iSeed) + iSeed*17., ck = floor(cu), cf = smoothstep(0.,.22,fract(cu)), go = step(fract(cu),.22);
      float x0 = fract(sin(ck*12.99+iSeed*78.)*4375.), x1 = fract(sin((ck+1.)*12.99+iSeed*78.)*4375.), tuck = clamp(exp(-3.*dot(iPos-uHandA.xyz,iPos-uHandA.xyz)) + exp(-3.*dot(iPos-uHandB.xyz,iPos-uHandB.xyz)),0.,1.);   // scuttle sideways, pause, wave
      if (aTag > .5 && aTag < 1.5) p.y += iScl.y*.09*go*max(0.,sin(uTime*24. + position.z*16. + sign(position.x)*1.6))*smoothstep(.3,.7,abs(position.x));
      if (aTag > 1.5 && aTag < 2.5) p.y += iScl.y*(.05 + (.12*max(0.,sin(uTime*2.2+iSeed*20.+step(0.,position.x)*1.6))*(1.-go) + .22*tuck))*smoothstep(.3,.6,position.z);
      p.x += (mix(x0,x1,cf)-.5)*.42; p.y += go*iScl.y*.015*sin(uTime*48.); w = qrot(iQuat,p)*${fade('crab')};`),
    fragment: lit(`float g = texture2D(uCaust, vP.xz*1.4+vS).r; alb = vC*vC*(.85+.5*smoothstep(.2,.45,vP.y)) + .22*g*step(vT,.5); alb = mix(alb, vC*vC*1.2+vec3(.20,.12,.06), step(1.5,vT)*step(vT,2.5)*smoothstep(.62,.80,vP.z)); alb = mix(alb, vec3(1.,.86,.70)*.8, step(vT,.5)*smoothstep(.26,.18,vP.y));
      if (vT > 2.5) { alb = vec3(.012); emi = vec3(1.2)*smoothstep(.93,.97,dot(N,normalize(vec3(.25,.8,.35)+V*.7))); } else emi = alb*v.rgb*.4;`, '.45') }),
  fern: () => material({ ...two, vertex: VERT(SWAY(.012,.2)), fragment: lit(`alb *= .8; float vein = abs(fract(length(vP.xz)*9.)-.5); alb *= (.35+.9*vT)*(.8+.4*vein); emi = alb*sunLight(vW,v.a,.3)*.25*vec3(.9,1.1,.3);`, '.5') }),
  vine: () => material({ ...two, vertex: VERT(FADE('vine') + SWAY(.004,.2)), fragment: lit(`alb *= .35+1.1*vT; emi = alb*sunLight(vW,v.a,.3)*.2;`, '.5') }),
  palm: () => material({ ...two, vertex: VERT('float sw = .012*w.y; w.xz += sw*vec2(sin(uTime*.9+iSeed*6.), cos(uTime*.7+iSeed*4.));'), fragment: lit(`alb = vT < 0. ? vec3(.24,.17,.10)*(.7+.5*abs(fract(vP.y*4.)-.5)) : alb*(.4+1.*vT); emi = vT < 0. ? vec3(0.) : alb*sunLight(vW,v.a,.4)*.3*vec3(.9,1.1,.3);`, '.5') }),
  strand: () => material({ ...two, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertex: VERT(SWAY(.012)), fragment: HEADF + /* glsl */`
      float len = vT*14., k = fract(len) - .5, bead = exp(-k*k*34.), wave = .35 + .65*pow(.5 + .5*sin(uTime*1.3 - vT*5. + vS*6.28), 3.);
      float d = distance(vW,cameraPosition); gl_FragColor = vec4(vC*(bead*wave*1.1 + .07)*uGlow*exp(-d*.045), 1.); }` }),
};

// The tide pool crabs come in two designs, mixed half and half so they can be compared. For one design everywhere, set this to 'classic' or 'sculpted' (or try it with ?crabs=classic).
const CRABS = new URLSearchParams(location.search).get('crabs') ?? 'mixed';
const crabMaterial = (map, nor) => material({ uniforms: { uMap: { value: map }, uNor: { value: nor } }, defines: nor ? { BUMPY: 1 } : {},
  vertex: 'varying vec2 vUv;' + VERT(`float part = floor(aTag*4.+.02), k = clamp((aTag*4.-part)/.9,0.,1.); vUv = uv;   // 1 legs, 2 claws, 3 eyes
      float cu = uTime*(.16+.10*iSeed) + iSeed*17., ck = floor(cu), cf = smoothstep(0.,.22,fract(cu)), go = step(fract(cu),.22), side = sign(position.x);
      float x0 = fract(sin(ck*12.99+iSeed*78.)*4375.), x1 = fract(sin((ck+1.)*12.99+iSeed*78.)*4375.), tuck = clamp(exp(-3.*dot(iPos-uHandA.xyz,iPos-uHandA.xyz)) + exp(-3.*dot(iPos-uHandB.xyz,iPos-uHandB.xyz)),0.,1.);
      if (part == 1.) p.y += iScl.y*.11*go*k*max(0.,sin(uTime*24. + floor(position.z*3.+.5)*2.1 + side*1.6));
      if (part == 2.) { float wv = max(0.,sin(uTime*2.2+iSeed*20.+step(0.,position.x)*1.6))*(1.-go); p.y += iScl.y*k*(.13*wv + .20*tuck); p.x += iScl.x*side*k*.05*sin(uTime*4.4+iSeed*20.)*wv; }
      if (part == 3.) p.x += iScl.x*k*.035*sin(uTime*1.1+iSeed*31.);
      p.x += (mix(x0,x1,cf)-.5)*.42; p.y += iScl.y*(go*.02*sin(uTime*48.) + .012*(1.-go)*sin(uTime*1.9+iSeed*9.)*step(.3,position.y)); w = qrot(iQuat,p)*${fade('crab')};`),
  fragment: 'uniform sampler2D uMap,uNor; varying vec2 vUv;' + BUMP + lit(`
      #ifdef BUMPY
      N = bump(uNor,N,vW,vUv,1.);
      #endif
      vec3 px = texture2D(uMap,vUv).rgb; float hi = max(px.r,max(px.g,px.b)), sat = 1.-min(px.r,min(px.g,px.b))/max(hi,.01), lum = dot(px,vec3(.3,.6,.1));      // the painted shell takes this crab's own colour; cream and eyes stay
      alb = mix(px*.8, vC*vC*(.16+2.5*lum), smoothstep(.62,.88,sat)*smoothstep(.03,.12,hi)); alb += .12*texture2D(uCaust, vP.xz*1.4+vS).r*step(.45,vP.y)*alb;
      emi = alb*v.rgb*.4 + vec3(1.1)*(1.-smoothstep(.04,.10,hi))*step(.2,vP.z)*smoothstep(.028,.020,length(vP.xy-vec2(sign(vP.x)*.164+.026,.835)));`, '.45') });
const wear = (old, src) => { const g = new THREE.InstancedBufferGeometry(); g.index = src.index; Object.assign(g.attributes, old.attributes, src.attributes); g.instanceCount = old.instanceCount; g.boundingSphere = old.boundingSphere; return g; };
async function sculptCrabs(meshes, lite) {
  const [near, far, map, nor] = await Promise.all([modelGeo(lite ? 'crab-lite' : 'crab'), lite ? null : modelGeo('crab-far'), modelMap('crab', true), lite ? null : modelMap('crab-n')]), mat = crabMaterial(map, nor);
  for (const m of meshes) { if (m.userData.first) continue; const old = m.geometry; m.geometry = wear(old, near); if (far) m.userData.lod = [m.geometry, wear(old, far)]; m.material = mat; }
}

// Sculpted corals. The first, simpler ones stand in while these load, and stay with ?coral=classic.
const CORAL = new URLSearchParams(location.search).get('coral') ?? 'sculpted', REEF = { coral: FADE('coral'), plate: FADE('plate'), brain: FADE('brain'), tubes: FADE('tubes'), fan: SWAY(.03), anem: ANEMONE + FADE('anem') };
// Lace edges: hand partial cover to the headset's own edge smoothing. The blend settings only keep the picture itself opaque.
const LACE = { side: THREE.DoubleSide, alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const coralMaterial = (kind, map, nor) => material({ ...(kind === 'fan' && LACE), uniforms: { uMap: { value: map }, uNor: { value: nor } }, defines: { ...(nor && { BUMPY: 1 }), [kind.toUpperCase()]: 1, GLOW: '(dot(v.rgb,vec3(.33))*.5+.035)' },   // GLOW: living coral fluoresces, so warm colours survive in the deep
  vertex: 'varying vec2 vUv;' + VERT(REEF[kind] + 'vUv = uv; vP = position*2.;', 2),
  fragment: 'uniform sampler2D uMap,uNor; varying vec2 vUv;' + BUMP + lit(`
      vec4 px = texture2D(uMap,vUv);
      #ifdef FAN
      vec2 q = fwidth(vUv)*1024.; float a = px.a*(1.+.22*log2(max(1.,max(q.x,q.y)))), cover = clamp((a-.42)/max(fwidth(a),.04) + .5, 0., 1.); if (cover < .03) discard;
      #endif
      #ifdef BUMPY
      N = bump(uNor,N,vW,vUv,1.2);
      #endif
      float hi = max(px.r,max(px.g,px.b)), sat = 1.-min(px.r,min(px.g,px.b))/max(hi,.01), lum = dot(px.rgb,vec3(.3,.6,.1));     // painted orange becomes this coral's own colour; pale tips stay pale
      vec3 own = vC*vC*(.04+1.9*lum) + vC*.35*lum*lum; alb = mix(mix(px.rgb,vC*lum*1.4,.35)*.85, own, smoothstep(.55,.85,sat))*mix(.55,1.,smoothstep(0.,.35,vP.y));
      #ifdef ANEM
      emi = alb*(v.rgb*(.7+1.2*pow(1.-abs(dot(N,V)),2.)) + GLOW);
      #else
      emi = alb*(v.rgb*.45 + GLOW);
      #endif`, '.4', kind === 'fan' ? 'cover' : '1.') });
// Quest 2 draws each coral in one shape at every distance (reef-*-one.dat), so none changes as you swim past.
function sculptReef(meshes, lite) {
  for (const kind in REEF) { const n = 'reef-'+kind;
    Promise.all([modelGeo(!lite ? n : n+(kind === 'fan' ? '-far' : '-one')), lite ? null : modelGeo(n+'-far'), modelMap(n, true), lite || kind === 'fan' ? null : modelMap(n+'-n')]).then(([near, far, map, nor]) => { const mat = coralMaterial(kind, map, nor);
      for (const g of [near, far]) g?.setAttribute('aTag', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
      if (lite) { for (const m of meshes[kind] ?? []) { m.geometry = wear(m.geometry, near); m.material = mat; } return; }
      for (const m of meshes[kind] ?? []) { const old = m.geometry; m.geometry = wear(old, near); m.userData.lod = [m.geometry, wear(old, far)]; m.userData.nearTo = 2; m.userData.closer = kind === 'plate' ? 0 : 1; /* full detail only within about 4 m of the block */ m.material = mat; } }).catch(e => console.warn(e)); }
}

// Corals with many triangles go in smaller blocks, so fewer hidden ones are drawn. Much smaller than this costs more in separate draws than it saves.
const TIGHT = { coral: 12, plate: 12, brain: 12, tubes: 12 };
const WIDE = { fan: 36, grass: 27 };      // Quest 2: these have few triangles each, so larger blocks save more in separate draws than they cost
// Quest 2: between the Sunwell and Ocean's Edge the reef was the densest in the game. Only the larger corals stay there: they stand out from afar, so nothing more seems to appear on the way in.
const QUIET = { at: V(14,-26,42), r: 19, least: { coral: .95, tubes: .9, plate: 1.05, brain: .85, fan: .95 } };
function quieter(kind, d) {
  const least = QUIET.least[kind]; if (!least) return d; const h = HEIGHT[kind] ?? .77, keep = []; for (let i = 0; i < d.length; i += 14) if (d[i+8]*h >= least || Math.hypot(d[i]-QUIET.at.x,d[i+1]-QUIET.at.y,d[i+2]-QUIET.at.z) > QUIET.r) keep.push(...d.subarray(i,i+14)); return new Float32Array(keep); }
function blocks(all, n, size = 18) {                // split instances into blocks so hidden ones can be skipped
  const m = new Map(); for (let i = 0; i < n; i++) { const k = [0,1,2].map(a => Math.floor(all[i*14+a]/size)).join(); (m.get(k) || m.set(k,[]).get(k)).push(i); }
  return [...m.values()].map(ids => { const d = new Float32Array(ids.length*14); ids.forEach((i,j) => d.set(all.subarray(i*14,i*14+14), j*14)); return d; });
}
// Puts the largest first, so a block far away can draw only those still in sight. Returns how far each one is seen.
function bySize(data, k) { const n = data.length/14, old = data.slice(), ids = [...Array(n).keys()].sort((a,b) => old[b*14+8]-old[a*14+8]); ids.forEach((i,j) => data.set(old.subarray(i*14,i*14+14),j*14)); return Float32Array.from(ids,i => old[i*14+8]*k); }
// Touch an anemone and it shuts, stays shut while you are there, then slowly opens again. hands: positions; felt(i): hand i has just touched one.
function anemoneTouch(inst, view, group) {
  const all = [], slots = U.uTouch.value.map(u => ({ u, a: null, shut: 0, hold: 0 })), REST = 1.2;
  for (const [key, { n, at }] of Object.entries(inst)) if (key.startsWith('anem:')) { const d = view(Float32Array, at, n*14); for (let i = 0; i < n; i++) { const o = i*14, s = d[o+8]; all.push({ p: V(d[o],d[o+1],d[o+2]), mid: V(0,s*.5,0).applyQuaternion(new THREE.Quaternion(d[o+3],d[o+4],d[o+5],d[o+6])).add(V(d[o],d[o+1],d[o+2])), r: .12+s*.62, lid: key === 'anem:lid' }); } }
  return (dt, hands, felt) => {
    hands.forEach((h, i) => { for (const a of all) if (!(a.lid && group.userData.lidGone) && Math.abs(a.mid.x-h.x) < a.r && a.mid.distanceTo(h) < a.r) {
      let s = slots.find(q => q.a === a); if (!s) { s = slots.reduce((m, q) => q.shut < m.shut ? q : m); s.a = a; s.shut = 0; s.hold = 0; } if (s.hold <= 0) felt?.(i); s.hold = REST; } });
    for (const s of slots) if (s.a) { s.hold -= dt; s.shut = s.hold > 0 ? Math.min(1, s.shut+dt*3) : Math.max(0, s.shut-dt/4.5); s.u.set(s.a.p.x, s.a.p.y, s.a.p.z, s.shut*s.shut*(3-2*s.shut)); if (!s.shut && s.hold <= 0) s.a = null; }
  };
}
export function buildScenery({ head, view }, lite = false) {
  const group = new THREE.Group(), geo = {}, far = {}, mat = {}, crabs = [], reef = {};
  const firstCrabs = new Set(), pick = (a, odd) => { const o = []; for (let i = odd; i*14 < a.length; i += 2) o.push(...a.subarray(i*14,i*14+14)); return new Float32Array(o); };
  const halves = data => { const a = pick(data,0), b = pick(data,1); firstCrabs.add(b); return b.length ? [a,b] : [a]; };        // every other crab is the first design, so each pool has both
  for (const [key, { n: count, at }] of Object.entries(head.inst)) { const every = lite ? quieter(key.split(':')[0],view(Float32Array, at, count*14)) : view(Float32Array, at, count*14); for (const data of blocks(every, every.length/14, TIGHT[key.split(':')[0]] ?? (/^anem:[56]/.test(key) ? 12 : lite && WIDE[key.split(':')[0]] || 18)).flatMap(d => key.startsWith('crab') && CRABS === 'mixed' ? halves(d) : [d])) {
    const kind = key.split(':')[0], n = data.length/14, goes = HEIGHT[kind] && bySize(data,REACH*HEIGHT[kind]), first = kind === 'crab' && firstCrabs.has(data), box = new THREE.Box3(); for (let i = 0; i < n; i++) box.expandByPoint(V(data[i*14],data[i*14+1],data[i*14+2]));
    const ball = box.getBoundingSphere(new THREE.Sphere()); ball.radius += kind === 'palm' ? 7 : TIGHT[kind] ? 2 : 5; let m;
    if (kind === 'star') m = stars(data, n);
    else { const ib = new THREE.InstancedInterleavedBuffer(data, 14, 1), make = src => { const g = new THREE.InstancedBufferGeometry(); g.index = src.index; Object.assign(g.attributes, src.attributes); g.instanceCount = n; [['iPos',3,0],['iQuat',4,3],['iScl',3,7],['iCol',3,10],['iSeed',1,13]].forEach(([a,s,o]) => g.setAttribute(a, new THREE.InterleavedBufferAttribute(ib, s, o))); g.boundingSphere = ball; return g; };
      const g = make(geo[kind] ??= GEO[kind](lite)); m = new THREE.Mesh(g, mat[kind] ??= MAT[kind]()); if (kind === 'strand') m.renderOrder = 20;
      if (!lite && GEO[kind].length) m.userData.lod = [g, make(far[kind] ??= GEO[kind](true))]; }   // simpler shapes in the distance
    m.geometry.boundingSphere = ball; m.userData.kind = kind; m.userData.key = key; m.userData.cull = { c: ball.center.clone(), r: ball.radius, goes, sky: ['palm','fern','vine'].includes(kind) && ball.center.y > -1 }; group.add(m); if (kind === 'crab') { m.userData.first = first; crabs.push(m); } if (kind in REEF && key !== 'anem:3') (reef[kind] ??= []).push(m);
  } }
  if (CORAL !== 'classic') sculptReef(reef, lite);
  if (CRABS !== 'classic') sculptCrabs(crabs, lite).catch(e => console.warn(e));
  const ruins = temple(); group.add(ruins); group.userData.solids = [...crystalShapes({ head, view }), ...ruins.userData.solids]; group.userData.touch = anemoneTouch(head.inst, view, group); return group;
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
  const { x: X, z: Z, floor: F, ringY } = TEMPLE, r = rng(12), g = new THREE.Group(), stone = [], glow = [], solids = [];
  const put = (geo, x, y, z, tag = () => 1) => stone.push({ g: geo.translate(x,y,z), tag });
  const turned = (x, y, z, order) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,order)), slab = (w, h, d, x, y, z, turn = turned(0,0,0)) => solids.push(block(V(x,y,z),turn,w,h,d)), pole = (r, h, x, y, z, turn = turned(0,0,0)) => solids.push(post(V(x,y,z).sub(V(0,h/2,0).applyQuaternion(turn)),turn,r,r,h));      // the same stones, for stopping the diver
  const box = (w, h, d) => { const b = new THREE.BoxGeometry(w, h, d, Math.ceil(w/1.5), Math.ceil(h), Math.ceil(d/1.5)); return b; };
  const drum = (rad, h) => { const c = new THREE.CylinderGeometry(rad*.94, rad, h, 40, 2, false), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i),p.getX(i)), R = Math.hypot(p.getX(i),p.getZ(i)); if (R > .01) { const k = 1 - .075*Math.abs(Math.sin(a*10)); p.setX(i,p.getX(i)*k); p.setZ(i,p.getZ(i)*k); } } c.computeVertexNormals(); return c; };
  put(box(19,.7,34), X, F-.1, Z); put(box(16.5,.6,31.5), X, F+.5, Z); put(box(5,.12,30), X, F+.86, Z); slab(19,.7,34,X,F-.1,Z); slab(16.5,.6,31.5,X,F+.5,Z);
  const top = F+.8;
  for (const s of [-1,1]) for (let i = 0; i < 6; i++) { const x = X+s*6.3, z = Z-13+i*5.2, broken = (s > 0 && i === 1) || (s < 0 && i === 4), h = broken ? 2+r()*2.5 : 8.6;
    const drums = Math.ceil((h-.42)/1.45); slab(2.2,.45,2.2,x,top+.2,z); pole(.8,drums*1.45,x,top+.42+drums*.725,z); if (!broken) { pole(1.05,.6,x,top+9.4,z); slab(2.5,.4,2.5,x,top+9.9,z); }
    put(box(2.2,.45,2.2), x, top+.2, z); for (let k = 0, y = top+.42; y < top+h; k++, y += 1.45) put(drum(.82-.014*k,1.42).rotateY(r()*.12), x+(r()-.5)*.05, y+.71, z+(r()-.5)*.05);
    if (!broken) { put(new THREE.CylinderGeometry(1.25,.72,.6,24), x, top+9.4, z); put(box(2.5,.4,2.5), x, top+9.9, z); }
    else for (let k = 0; k < 3; k++) { const a = 1.57+(r()-.5)*.3, b = r()*3, at = [x+s*(1.6+k*1.1)*(k%2?1:.4), top+.6-(k===2?.5:0), z+(k-1)*1.8]; put(drum(.8,1.4).rotateZ(a).rotateY(b), ...at); pole(.78,1.4,...at,turned(0,b,a,'YXZ')); }
    if (i < 5 && !broken && !((s > 0 && i === 0) || (s < 0 && i === 3))) { put(box(1.7,1.1,5.2).rotateX((r()-.5)*.015), x, top+10.6, z+2.6); slab(1.7,1.1,5.2,x,top+10.6,z+2.6); } }
  put(box(1.6,1.0,5).rotateX(.42).rotateZ(.1), X+6.6, top+1.3, Z-5); slab(1.6,1,5,X+6.6,top+1.3,Z-5,turned(.42,0,.1,'ZYX'));
  // the ring gate, cut with glyphs
  const ring = new THREE.TorusGeometry(4.7,.62,8,72); put(ring, X, ringY, Z, (x,y,z) => 1); put(box(4.2,1.6,2.6), X, ringY-5.7, Z); put(box(2.6,1.2,2), X, ringY-4.9, Z); solids.push(hoop(V(X,ringY,Z),4.7,.62)); slab(4.2,1.6,2.6,X,ringY-5.7,Z); slab(2.6,1.2,2,X,ringY-4.9,Z);
  // each glyph lies on the ring, folded over its middle edge; flat ones stood off the stone and showed as loose triangles
  for (let i = 0; i < 24; i++) { const a = i/24*6.2832; for (const s of [-1,1]) { const q = new THREE.PlaneGeometry(.5,.5,4,4).toNonIndexed(), w = q.attributes.position; if (s < 0) q.rotateY(Math.PI);
    for (let j = 0; j < w.count; j++) w.setZ(j,s*(.635-.4155*Math.abs(w.getY(j)))); q.translate(0,4.7,0).rotateZ(a); q.translate(X,ringY,Z); glow.push({ g: q, tag: () => i/24 }); } }
  for (let i = 0; i < 7; i++) { const pts = [[0,0],[.22,0],[.42,.3],[.45,.6],[.3,.95],[.14,1.1],[.14,1.3],[.22,1.38]].map(p => new THREE.Vector2(...p)), a = new THREE.LatheGeometry(pts,16).scale(1.2,1.2,1.2); const b = i%2 ? r()*6 : 0; if (i%2) a.rotateZ(1.45).rotateY(b).translate(0,.4,0); const x = X+(i%2?1:-1)*(3.6+r()*1.3), y = top+.02, z = Z-11+i*3.6, turn = i%2 ? turned(0,b,1.45,'YXZ') : turned(0,0,0); put(a,x,y,z); solids.push(post(V(x,y+(i%2?.4:0),z),turn,.5,.5,1.6)); }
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
      vec3 q = vW - vec3(${X.toFixed(1)},${ringY.toFixed(1)},${Z.toFixed(1)}); float a = atan(q.y,q.x), R = length(q.xy); vec2 u = vec2((fract(a/6.2832*24.+.5)-.5)*.2618*R, R-4.7);      // metres from the middle of this glyph
      float k = floor(vT*24.+.5), m = mod(k,4.); if (mod(floor(k/4.),2.) > .5) u = -u; float d = length(u), g;      // four signs from the sea, every other set turned over
      if (m < .5) g = min(max(abs(u.y+.03-.035*sin(u.x*38.))*.75, abs(u.x)-.16), max(0.,length(u-vec2(0.,.11))-.016));      // a wave under a bubble
      else if (m < 1.5) g = max(abs(fract(d/.056-atan(u.y,u.x)/6.2832+.5)-.5)*.056, d-.155);      // a shell
      else if (m < 2.5) g = min(max(abs(d-.13), .02-u.y), min(max(abs(d-.07), .02-u.y), max(0.,length(u+vec2(0.,.05))-.018)));      // ripples
      else g = min(max(abs(abs(u.y)-.075*cos(clamp(u.x*11.,-1.7,1.7)))*.8, max(u.x-.15,-u.x-.19)), max(0.,length(u-vec2(.075,.012))-.010));      // a fish
      float line = smoothstep(.019,.008,g)*smoothstep(.225,.20,d);
      float run = .45 + .55*pow(.5+.5*sin(vT*6.2832*2. - uTime*.8), 4.); gl_FragColor = vec4(vec3(.45,1.5,1.6)*line*run*uGlow*exp(-distance(vW,cameraPosition)*.03), 1.); }` })); gl.renderOrder = 20;
  g.userData.solids = solids; return g;
}
