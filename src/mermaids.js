// Mermaids: every so often one swims through, keeping a little below the diver, then fades into the blue.
import * as THREE from 'three';
import { material } from './shaders.js';
import { merge } from './scenery.js';
import { loft, sheet } from './fauna.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PART = { skin: 0, tail: 1, hair: 2, top: 3, fin: 4, head: 5, arm: 6 }, HEAD = [0, .055, 1.03], HR = [.088, .112, .118];
function limb(pts, seg = 7, flat = 1) {              // tapered tube through [x, y, z, radius]
  const pos = [], idx = [], a = V(), b = V(), t = V(), u = V(), w = V();
  pts.forEach((p, i) => { a.set(...(pts[i-1] ?? p)); b.set(...(pts[i+1] ?? p)); t.subVectors(b,a).normalize(); u.set(0,1,0).addScaledVector(t,-t.y).normalize(); w.crossVectors(u,t);
    for (let k = 0; k <= seg; k++) { const q = k/seg*6.2832, c = Math.cos(q)*p[3], s = Math.sin(q)*p[3]*flat; pos.push([p[0]+w.x*c+u.x*s, p[1]+w.y*c+u.y*s, p[2]+w.z*c+u.z*s]); } });
  for (let r = 0; r < pts.length-1; r++) for (let i = 0; i < seg; i++) { const o = r*(seg+1)+i, q = o+seg+1; idx.push([o,o+1,q],[o+1,q+1,q]); }
  return sheet(pos, idx);
}
function fluke(s) {                                  // one wide, rippled lobe of the tail fin
  const pos = [], idx = [], n = 16, m = 5; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = i/n*1.35+.02, r = j/m, L = .30+.42*Math.sin(Math.min(1,i/n*1.15)*2.6)**.8; pos.push([s*Math.sin(a)*L*r*1.05, .022*Math.sin(i*1.07)*r, -1.12-Math.cos(a)*L*r*1.15]); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = i*(m+1)+j; idx.push([o,o+1,o+m+1],[o+1,o+m+2,o+m+1]); } return sheet(pos, idx);
}
function body() {
  const L = [], put = (g, part) => L.push({ g, tag: () => PART[part] });
  put(loft([[-1.16,.026,.020],[-1.0,.040,.034],[-.75,.064,.056],[-.45,.096,.084],[-.15,.128,.108],[.10,.142,.118],[.26,.134,.106],[.36,.118,.092],[.40,.112,.086]], 18), 'tail');
  put(loft([[.36,.106,.084],[.46,.104,.082],[.56,.114,.088],[.68,.130,.096],[.78,.142,.092],[.85,.128,.074],[.90,.072,.056],[.94,.046,.048,.012],[1.0,.043,.046,.03]], 18), 'skin');
  put(loft([[.47,.108,.086],[.49,.113,.090],[.58,.126,.099],[.68,.141,.107],[.79,.152,.101],[.825,.146,.090],[.83,.138,.082]], 20), 'top');
  const h = new THREE.SphereGeometry(1, 20, 14); { const q = h.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), k = 1-.30*Math.max(0,-y-.05)**1.3; q.setX(i,q.getX(i)*k); } h.computeVertexNormals(); } h.scale(...HR).translate(...HEAD); put(h, 'head'); put(new THREE.SphereGeometry(1,8,6).scale(.011,.016,.018).translate(0,.040,1.145), 'head');
  const cap = new THREE.SphereGeometry(1, 18, 12, 0, 6.2832, 0, 1.75); cap.rotateX(-.95).scale(.104,.130,.134).translate(0,.066,1.012); put(cap, 'hair');
  for (let i = 0; i < 13; i++) { const u = (i/12-.5)*2, l = .75+.25*Math.sin(i*2.4), x = u*.085; put(limb([[x*.8,.12-.05*u*u,1.0,.036],[x*1.15,.155-.06*u*u,.88,.044],[x*1.5,.165-.05*u*u,.72,.042],[x*1.9,.175,.72-.22*l,.036],[x*2.3,.165+.02*Math.sin(i*3),.72-.46*l,.025],[x*2.5,.17,.72-.72*l,.003]], 6, .5), 'hair'); }
  for (const s of [-1,1]) {
    // one arm reaches ahead, the other trails
    const P = s > 0 ? [[.115,.0,.80,.044],[.175,-.02,.90,.037],[.20,-.045,1.05,.031],[.175,-.05,1.20,.027],[.145,-.04,1.33,.020],[.135,-.038,1.37,.027],[.125,-.035,1.45,.018],[.12,-.033,1.50,.004]] : [[.115,.0,.80,.044],[.185,-.01,.72,.037],[.225,-.02,.58,.031],[.235,-.03,.44,.026],[.232,-.03,.32,.020],[.232,-.03,.28,.026],[.23,-.028,.20,.018],[.23,-.025,.15,.004]];
    put(limb(P.map(([x,y,z,r]) => [s*x,y,z,r]), 9), 'arm'); put(fluke(s), 'fin');
    put(sheet([[s*.12,-.01,.22],[s*.13,-.01,.06],[s*.27,-.03,-.02],[s*.31,-.04,-.14],[s*.20,-.02,-.10]], [[0,2,1],[1,2,4],[2,3,4]]), 'fin');
  }
  return merge(L);
}
const LOOKS = [ // skin, hair, tail, tail shimmer
  [[.80,.55,.42],[.42,.10,.04],[.02,.42,.40],[.25,.95,.70]], [[.36,.20,.13],[.03,.02,.03],[.30,.08,.50],[1,.45,.75]], [[.86,.64,.52],[.80,.58,.24],[.05,.20,.62],[.35,.75,1]], [[.58,.36,.23],[.10,.05,.03],[.62,.16,.10],[1,.72,.25]], [[.70,.48,.36],[.08,.36,.40],[.12,.36,.14],[.75,1,.40]],
];
export function buildMermaids(sdf, curve, onNear) {
  // Her road: the swim route, dropped below the diver wherever there is room.
  const n = Math.round(curve.getLength()/4), P = []; for (let i = 0; i < n; i++) { const p = curve.getPointAt(i/n); p.y = Math.min(p.y,-1.8); const y0 = p.y; while (y0-p.y < 2.6) { p.y -= .1; if (sdf.at(p) < 1.15) { p.y += .1; break; } } P.push(p); }
  const Y = P.map(p => p.y); P.forEach((p,i) => { p.y = (Y[(i+n-1)%n]+2*Y[i]+Y[(i+1)%n])/4; sdf.push(p,.95); p.y = Math.min(p.y,-1.5); });
  const road = new THREE.CatmullRomCurve3(P, true, 'centripetal'); road.arcLengthDivisions = 600; const len = road.getLength();
  const u = { uSkin: { value: V() }, uHair: { value: V() }, uTail: { value: V() }, uShim: { value: V() }, uShow: { value: 0 }, uBeat: { value: 0 } };
  const mesh = new THREE.Mesh(body(), material({ side: THREE.DoubleSide, uniforms: u,
    vertex: /* glsl */`attribute float aTag; uniform float uBeat; varying vec3 vW,vN,vP; varying float vT; void main() { vec3 p = position, n = normal; vT = aTag; vP = p;
      float k = smoothstep(.75,-1.6,p.z), A = .40*k*k + .012, ph = uBeat + p.z*2.3; p.y += A*sin(ph); n.z -= A*2.3*cos(ph)*n.y;
      if (aTag > 1.5 && aTag < 2.5) { float h = max(0.,.98-p.z); p.y += h*.10*sin(uTime*1.7 + p.z*7. + p.x*14.) + h*h*.10; p.x += h*.09*sin(uTime*1.3 + p.z*5. + p.x*9.); }
      if (aTag > 5.5) p.y += .035*sin(uTime*1.1 + p.x*4.)*smoothstep(.1,.24,abs(p.x));
      if (aTag > 3.5 && aTag < 4.5) p.y += .10*abs(p.x)*sin(ph - 1.2 - abs(p.x)*3.);
      vN = mat3(modelMatrix)*n; vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragment: /* glsl */`uniform vec3 uSkin,uHair,uTail,uShim; uniform float uShow; varying vec3 vW,vN,vP; varying float vT;
      void main() { if (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) > uShow) discard;
      vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V)<0.) N = -N; vec4 v = vol(vW); float f = pow(1.-abs(dot(N,V)),3.); vec3 alb = pow(uSkin,vec3(1.75)), emi = vec3(0.); float dim = 1.-smoothstep(.02,.30,dot(v.rgb,vec3(.33)));
      if (vT > .5 && vT < 1.5 || vT > 2.5 && vT < 3.5) {       // overlapping scales with a slow colour drift
        vec2 q = vec2(atan(vP.x,vP.y)*3.82, vP.z*24.); float row = floor(q.y); q.x += .5*mod(row,2.); vec2 c = vec2(fract(q.x)-.5, fract(q.y)); float e = length(vec2(c.x*1.1, c.y-.95));
        float s = smoothstep(.95,.45,e), hue = .5+.5*sin(vP.z*5. + f*5. + row*.35 + uTime*.3); alb = mix(uTail, uShim*.7, .06+.42*hue*s*s)*(.35+.65*s); if (vT > 2.5) alb = uShim*uShim*(.30+.45*s); emi = uShim*(.015 + .16*f)*s*uGlow*(1.+9.*dim);
      } else if (vT > 3.5 && vT < 4.5) { vec2 r = vec2(vP.x, vP.z+1.12); float rib = .65+.35*sin(atan(r.x,-r.y)*42.), d = smoothstep(.1,.75,length(r)); alb = mix(uTail,uShim*.7,.12+.55*d*d)*rib; emi = uShim*(.015+.05*d+.08*f)*rib*uGlow*(1.+9.*dim); }
      else if (vT > 1.5 && vT < 2.5) { float st = texture2D(uDetail, vec2(vP.x*7., vP.z*.5+vP.y)).b; alb = uHair*uHair*.7*(.45+1.1*st) + uHair*.12; emi = uHair*f*.08; }
      else if (vT > 4.5 && vT < 5.5) { vec3 h = (vP - vec3(${HEAD}))/vec3(${HR}); if (h.z > 0.) { float x = abs(h.x);
        vec2 e = vec2(x-.37, h.y-.06)*.82; float eye = length(e*vec2(1.,1.6)); alb = mix(alb, vec3(.92), smoothstep(.20,.17,eye)); alb = mix(alb, uShim*.45, smoothstep(.125,.105,length(e))*step(eye,.19)); alb = mix(alb, vec3(.01), smoothstep(.07,.055,length(e)));
        alb = mix(alb, vec3(.03,.015,.01), smoothstep(.035,.012,abs(eye-.20))*step(-.02,e.y)); alb = mix(alb, uHair*.6, smoothstep(.045,.02,abs(h.y-.38+x*x*.25-.05*x))*smoothstep(.17,.24,x)*smoothstep(.66,.58,x));
        alb = mix(alb, vec3(.42,.07,.08), smoothstep(1.,.75,length(vec2(h.x/.23,(h.y+.47-.25*h.x*h.x)/.075)))); alb = mix(alb, alb*vec3(1.15,.62,.58), .55*smoothstep(.24,.05,length(vec2(x-.52,h.y+.20)))); alb *= 1.-.22*smoothstep(.09,.0,length(vec2(h.x*.7,h.y+.20))); } }
      vec3 L = v.rgb*(1.1+.6*N.y) + sunLight(vW,v.a,.05+.5*max(dot(N,uSunDir),0.)) + torch(vW,N)*.7 + vec3(.05,.08,.10)*(1.+2.*dim);
      gl_FragColor = vec4(finish(applyWater(alb*L + emi + v.rgb*.12*f, vW)),1.); }` }));
  mesh.rotation.order = 'YXZ'; mesh.scale.setScalar(1.15); mesh.visible = false; mesh.frustumCulled = false;
  const a = V(), b = V(), c = V(), g = V(); let wait = 18+Math.random()*12, s = 0, dir = 1, gone = 0, roll = 0, rollAt = 0, sang = false, look = Math.floor(Math.random()*LOOKS.length);
  const nearest = head => { let k = 0, m = 1e9; for (let i = 0; i < n; i++) { const d = P[i].distanceToSquared(head); if (d < m) { m = d; k = i; } } return k/n*len; };
  const at = (x, o) => road.getPointAt((((x/len)%1)+1)%1, o);
  function start(head, from = 34) { dir = Math.random() < .5 ? 1 : -1; s = nearest(head)-dir*from; gone = 0; sang = false; roll = 0; rollAt = from-3+Math.random()*9; look = (look+1+Math.floor(Math.random()*(LOOKS.length-1)))%LOOKS.length;
    const [k,h,t,m] = LOOKS[look]; u.uSkin.value.set(...k); u.uHair.value.set(...h); u.uTail.value.set(...t); u.uShim.value.set(...m); u.uShow.value = 0; mesh.visible = true; }
  return { mesh, road, start, get travelled() { return gone; }, update(dt, head) {
    if (!mesh.visible) { if ((wait -= dt) < 0) start(head); return; }
    at(s,a); const d = a.distanceTo(head), v = 1.75 + .9*THREE.MathUtils.smoothstep(d,6,24); s += dir*v*dt; gone += v*dt; u.uBeat.value += dt*(1.6+v*1.1);
    at(s,a); at(s+dir*.9,b); at(s+dir*2.6,c); mesh.position.copy(a); const near = a.distanceTo(head); if (near < 2.2) { g.subVectors(a,head); if (g.lengthSq() < .01) g.set(0,-1,0); g.y -= .4; mesh.position.addScaledVector(g.normalize(), 2.2-near); sdf.push(mesh.position,.45); }   // in tight places she slips around you
     b.sub(a).normalize(); c.sub(a).normalize(); const yaw = Math.atan2(b.x,b.z); let turn = Math.atan2(c.x,c.z)-yaw; turn = Math.atan2(Math.sin(turn),Math.cos(turn));
    if (gone > rollAt && roll < 6.2832) roll = Math.min(6.2832, roll+dt*1.9);                 // one lazy barrel roll as she passes
    mesh.rotation.set(-Math.asin(b.y), yaw, -turn*.8 + roll-Math.sin(roll)*.6);
    if (!sang && d < 15) { sang = true; onNear?.(); }
    const leaving = gone > 78 || (gone > 40 && d > 34); u.uShow.value = Math.min(1, Math.max(0, u.uShow.value + (leaving ? -dt : dt)*.4)); if (leaving && u.uShow.value <= 0) { mesh.visible = false; wait = 25+Math.random()*55; }
  } };
}
