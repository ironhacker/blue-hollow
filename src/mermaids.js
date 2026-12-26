// Mermaids: every so often one swims through, keeping a little below the diver, then fades into the blue.
import * as THREE from 'three';
import { material } from './shaders.js';
import { merge } from './scenery.js';
import { loft, sheet } from './fauna.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PART = { skin: 0, tail: 1, hair: 2, top: 3, fin: 4, head: 5, arm: 6 };
// Head: centre and half height. The painted faces (assets/mermaid-faces.jpg) are projected on from the front.
const HC = [0, .054, 1.030], HS = .112, FACE = [208, 638, 1068];
const WIDTH = [[-1,0],[-.97,.12],[-.9,.21],[-.75,.37],[-.6,.47],[-.4,.55],[-.2,.60],[0,.64],[.25,.68],[.5,.655],[.75,.54],[.9,.36],[.97,.20],[1,0]];
const widthAt = y => { for (let i = 1; i < WIDTH.length; i++) if (y <= WIDTH[i][0]) { const [a,p] = WIDTH[i-1], [b,q] = WIDTH[i]; return p+(q-p)*(y-a)/(b-a); } return 0; };
const bump = (x, y, cx, cy, sx, sy) => Math.exp(-(((x-cx)/sx)**2) - ((y-cy)/sy)**2);
const hairline = (x, y, z) => { const e = z < 0 ? (y > -.1 ? 1 : -z*5) : Math.max((y-(.70-.85*x*x))*7, (Math.abs(x)-.615)*16*Math.max(0,Math.min(1,(y+.12)*5))); return Math.max(0,Math.min(1,e)); };
function skull(y, a, grow = 0) {                     // y: chin -1 .. crown 1; a: angle round from the nose. Head units
  const w = widthAt(y), s = Math.sin(a), c = Math.cos(a), x = w*s, r = w/.68, top = Math.sqrt(Math.max(0,1-y*y*.98)); let z;
  if (c > 0) { z = Math.pow(c,.80)*(y > -.2 ? .80*Math.pow(top,.7) : .80*Math.pow(Math.max(0,r),.42)); const q = Math.min(1,c*1.6);
    z += q*(.17*bump(x,y,0,-.34,.10,.10) + .085*bump(x,y,0,-.14,.075,.20) - .075*(bump(x,y,.31,.02,.15,.10)+bump(x,y,-.31,.02,.15,.10)) + .035*(bump(x,y,.31,.02,.10,.055)+bump(x,y,-.31,.02,.10,.055))
      + .03*(bump(x,y,.30,.25,.22,.09)+bump(x,y,-.30,.25,.22,.09)) + .05*bump(x,y,0,-.60,.19,.055) + .045*bump(x,y,0,-.70,.15,.05) - .02*bump(x,y,0,-.645,.2,.02) + .06*bump(x,y,0,-.90,.16,.10) + .03*(bump(x,y,.36,-.30,.17,.16)+bump(x,y,-.36,-.30,.17,.16))); }
  else z = c*(y > 0 ? .98*top : .98*Math.sqrt(Math.max(0,1-(y/.95)**2*.98))*(1+.25*y));
  const o = grow ? grow*(hairline(x,y,z)*1.6-.6)*Math.min(1,(1-Math.abs(y))*5+.4) : 0, l = Math.hypot(x,y*.8,z)||1; return [HC[0]+(x+o*x/l)*HS, HC[1]+(y+o*y*.8/l)*HS, HC[2]+(z+o*z/l)*HS];
}
function headGeo(ny, na, grow) { const pos = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= na; i++) { const t = i/na*2-1; pos.push(skull(-Math.cos(j/ny*Math.PI)*.9995, Math.PI*Math.sign(t)*Math.abs(t)**1.35, grow)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const o = j*(na+1)+i, q = o+na+1; idx.push([o,o+1,q],[o+1,q+1,q]); } return sheet(pos, idx); }
function limb(pts, seg = 7, flat = 1) {              // tapered tube through [x, y, z, radius]
  const pos = [], idx = [], a = V(), b = V(), t = V(), u = V(), w = V();
  pts.forEach((p, i) => { a.set(...(pts[i-1] ?? p)); b.set(...(pts[i+1] ?? p)); t.subVectors(b,a).normalize(); u.set(0,1,0).addScaledVector(t,-t.y).normalize(); w.crossVectors(u,t);
    for (let k = 0; k <= seg; k++) { const q = k/seg*6.2832, c = Math.cos(q)*p[3], s = Math.sin(q)*p[3]*flat; pos.push([p[0]+w.x*c+u.x*s, p[1]+w.y*c+u.y*s, p[2]+w.z*c+u.z*s]); } });
  for (let r = 0; r < pts.length-1; r++) for (let i = 0; i < seg; i++) { const o = r*(seg+1)+i, q = o+seg+1; idx.push([o,o+1,q],[o+1,q+1,q]); }
  return sheet(pos, idx);
}
const bez = (P, t) => { const q = P.map(p => [...p]); for (let k = q.length-1; k > 0; k--) for (let i = 0; i < k; i++) for (let c = 0; c < 2; c++) q[i][c] += (q[i+1][c]-q[i][c])*t; return q[0]; };
function fluke(s) {                                  // one long, swept lobe of the tail fin
  const O = [[.02,-1.04],[.10,-1.22],[.52,-1.18],[.74,-1.86]], I = [[0,-1.12],[.02,-1.40],[.22,-1.76],[.74,-1.86]], pos = [], idx = [], n = 16, m = 8;
  for (let i = 0; i <= n; i++) { const a = bez(O,i/n), b = bez(I,i/n); for (let j = 0; j <= m; j++) { const k = j/m; pos.push([s*(a[0]+(b[0]-a[0])*k), .020*Math.sin(k*15)*Math.sin(i/n*Math.PI), a[1]+(b[1]-a[1])*k]); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = i*(m+1)+j; idx.push([o,o+1,o+m+1],[o+1,o+m+2,o+m+1]); } return sheet(pos, idx);
}
function body() {
  const L = [], put = (g, part) => L.push({ g, tag: () => PART[part] });
  put(loft([[-1.16,.026,.020],[-1.0,.038,.032],[-.75,.062,.054],[-.45,.096,.084],[-.15,.130,.110],[.06,.144,.120],[.22,.136,.108],[.33,.114,.092],[.40,.100,.082]], 22), 'tail');
  put(loft([[.30,.121,.097],[.36,.110,.090],[.44,.103,.085],[.54,.110,.090],[.66,.128,.104],[.74,.138,.104],[.81,.138,.090],[.86,.112,.070,.004],[.895,.070,.058,.010],[.915,.053,.053,.016],[.925,.049,.050,.018]], 24), 'top');
  put(loft([[.86,.050,.048,.008],[.92,.046,.047,.016],[.97,.044,.046,.020],[1.03,.046,.044,.012]], 16), 'skin');
  put(headGeo(44, 48, 0), 'head'); put(headGeo(34, 48, .042), 'hair');
  // locks: from the hairline, back over the crown, then out along the current
  const N = 34, d = V(), e = V(); for (let i = 0; i < N; i++) { const u = (i+.5)/N*2-1, row = i%3, side = Math.abs(u), len = .62+.30*Math.sin(i*2.4)**2-.12*side, pts = [];
    d.set(Math.sin(u*1.9)*(.62-.10*row), Math.cos(u*1.9)*.80+.04, .52-.42*side-.28*row).normalize(); e.set(Math.sin(u*1.5)*.55, .40+.35*Math.cos(u*1.5)-.10*row, -.95).normalize();
    for (let k = 0; k <= 4; k++) { const t = k/4, q = d.clone().lerp(e,t).normalize(), o = .985+.05*t; pts.push([HC[0]+q.x*.70*HS*o, HC[1]+q.y*1.0*HS*o, HC[2]+q.z*(q.z > 0 ? .84 : .98)*HS*o, .007+.013*Math.min(1,t*1.6)]); }
    const [x0,y0,z0] = pts[4]; for (let k = 1; k <= 8; k++) { const t = k/8, w = .020*Math.sin(t*9+i*1.7)*t**.6; pts.push([x0*(1+t*.9)+w, Math.max(.115+.03*Math.cos(u*1.5)-.05*side*side, y0-t*.02)+.03*t+w*.6, z0-len*t, .024*(1-t**2.2)+.0015]); }
    put(limb(pts, 6, .62), 'hair'); }
  for (const s of [-1,1]) {
    // one arm reaches ahead, the other trails. The tag's fraction runs shoulder to fingertip, for the sleeve
    const P = s > 0 ? [[.085,.0,.785,.050],[.128,-.004,.815,.043],[.165,-.018,.88,.036],[.186,-.032,.97,.031],[.186,-.040,1.05,.030],[.172,-.042,1.14,.025],[.155,-.040,1.24,.0185],[.152,-.041,1.275,.010]] : [[.085,.0,.785,.050],[.132,-.002,.765,.043],[.170,-.010,.70,.036],[.200,-.020,.61,.031],[.210,-.026,.53,.030],[.214,-.028,.44,.025],[.212,-.028,.35,.0185],[.211,-.028,.315,.010]], n = P.length;
    const g = limb(P.map(([x,y,z,r]) => [s*x,y,z,r]), 12), row = 13; L.push({ g, tag: (x,y,z,i) => PART.arm+Math.floor(i/row)/(n-1)*.8 });
    const [wx,wy,wz] = P[n-2], f = s > 0 ? 1 : -1, hand = (pts, seg = 6, flat = 1) => L.push({ g: limb(pts.map(([a,b,c,r]) => [s*(wx+a),wy+b,wz+f*c,r]), seg, flat), tag: () => PART.arm+.9 });
    hand([[0,0,-.022,.012],[0,0,-.006,.0195],[-.002,.0,.02,.026],[-.004,-.001,.05,.031],[-.005,-.003,.078,.029],[-.005,-.004,.088,.018]], 10, .48);
    [[-.027,.052],[-.0125,.064],[.003,.060],[.0175,.046]].forEach(([x,l],k) => hand([[x,-.002,.074,.0082],[x*1.12,-.005,.080+l*.45,.0074],[x*1.18,-.012-.003*k,.080+l*.85,.0062],[x*1.18,-.015-.003*k,.080+l,.002]])); hand([[-.022,-.002,.022,.011],[-.043,-.008,.046,.0088],[-.050,-.012,.070,.007],[-.051,-.013,.080,.002]]);
    put(fluke(s), 'fin'); put(sheet([[s*.12,-.01,.20],[s*.13,-.01,.02],[s*.24,-.03,.03],[s*.33,-.05,-.12],[s*.30,-.05,-.26],[s*.18,-.02,-.12]], [[0,2,1],[1,2,5],[2,3,5],[3,4,5]]), 'fin');
  }
  return merge(L);
}
const SKIN = [[0.820,0.476,0.325], [0.334,0.139,0.074], [0.652,0.339,0.201]];
const LOOKS = [ // face, hair, tail, tail shimmer
  [0,[.62,.56,.78],[.16,.05,.42],[.95,.50,.90]], [1,[.030,.018,.030],[.22,.035,.24],[1,.66,.20]], [2,[.012,.060,.085],[.010,.10,.36],[.20,.85,1]], [0,[.50,.22,.26],[.03,.16,.40],[.72,.70,1]], [1,[.10,.035,.02],[.01,.20,.17],[.95,.80,.35]], [2,[.040,.022,.015],[.42,.09,.07],[1,.72,.45]],
];
export function buildMermaids(sdf, curve, onNear, bubble) {
  // Her road: the swim route, dropped below the diver wherever there is room.
  const n = Math.round(curve.getLength()/4), P = []; for (let i = 0; i < n; i++) { const p = curve.getPointAt(i/n); p.y = Math.min(p.y,-1.8); const y0 = p.y; while (y0-p.y < 1.7) { p.y -= .1; if (sdf.at(p) < 1.15) { p.y += .1; break; } } P.push(p); }
  const Y = P.map(p => p.y); P.forEach((p,i) => { p.y = (Y[(i+n-1)%n]+2*Y[i]+Y[(i+1)%n])/4; sdf.push(p,.95); p.y = Math.min(p.y,-1.5); });
  const road = new THREE.CatmullRomCurve3(P, true, 'centripetal'); road.arcLengthDivisions = 600; const len = road.getLength();
  const u = { uSkin: { value: V() }, uHair: { value: V() }, uTail: { value: V() }, uShim: { value: V() }, uShow: { value: 0 }, uBeat: { value: 0 }, uFace: { value: new THREE.TextureLoader().load(fileURL('assets/mermaid-faces.jpg')) }, uFaceX: { value: 0 } }; u.uFace.value.anisotropy = 4;
  const mesh = new THREE.Mesh(body(), material({ side: THREE.DoubleSide, uniforms: u,
    vertex: /* glsl */`attribute float aTag; uniform float uBeat; varying vec3 vW,vN,vP; varying float vT; void main() { vec3 p = position, n = normal; vT = aTag; vP = p;
      float k = smoothstep(.75,-1.6,p.z), A = .40*k*k + .012, ph = uBeat + p.z*2.3; p.y += A*sin(ph); n.z -= A*2.3*cos(ph)*n.y;
      if (aTag > 1.5 && aTag < 2.5) { float h = max(0.,.90-p.z); p.y += h*.10*sin(uTime*1.7 + p.z*7. + p.x*14.) + h*h*.10; p.x += h*.09*sin(uTime*1.3 + p.z*5. + p.x*9.); }
      if (aTag > 5.5) p.y += .035*sin(uTime*1.1 + p.x*4.)*smoothstep(.1,.24,abs(p.x))*step(5.5,aTag);
      if (aTag > 3.5 && aTag < 4.5) p.y += .10*abs(p.x)*sin(ph - 1.2 - abs(p.x)*3.);
      vN = mat3(modelMatrix)*n; vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragment: /* glsl */`uniform vec3 uSkin,uHair,uTail,uShim; uniform sampler2D uFace; uniform float uShow, uFaceX; varying vec3 vW,vN,vP; varying float vT;
      void main() { if (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) > uShow) discard;
      vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V)<0.) N = -N; vec4 v = vol(vW); float f = pow(1.-abs(dot(N,V)),3.); vec3 alb = uSkin*uSkin*.62 + uSkin*.12, emi = vec3(0.); float dim = 1.-smoothstep(.02,.30,dot(v.rgb,vec3(.33)));
      bool sleeve = vT > 5.7 && vT < 6.70; float gloss = 0.;
      if (vT > .5 && vT < 1.5 || vT > 2.5 && vT < 3.5 || sleeve) {       // overlapping scales with a slow colour drift
        vec2 q = sleeve ? vec2(vP.y*46., vP.z*34.) : vec2(atan(vP.x,vP.y)*2.8648*(vT > 2.5 ? 1.33333 : 1.), vP.z*(vT > 2.5 ? 25. : 18.)); q.y *= 1.15; float e = 1., row = 0.; for (int j = 0; j < 3; j++) { row = floor((q.y+.74)*2.) - float(j); vec2 c = vec2(fract(q.x + .5*mod(row,2.))-.5, q.y - row*.5); e = length(c)/.74; if (e < 1.) break; }   // the scale nearer her head lies on top
        float far = (.25+.75*smoothstep(1.2,6.,distance(vW,cameraPosition))), s = mix(smoothstep(1.06,.84,e)*(.34+.66*min(e,.9)), .60, far), hue = .5+.5*sin(vP.z*5. + f*5. + uTime*.3);
        alb = mix(uTail, uShim*.75, .03+.42*hue*s*s)*(.16+.80*s); emi = uShim*(.012 + .14*f)*s*uGlow*(1.+9.*dim); gloss = s*.6; if (vT > 2.5) { float pearl = sleeve ? .35 : smoothstep(.42,.86,vP.z); alb = mix(alb*1.1, mix(vec3(.40,.39,.43), uShim*.5, .55)*(.12+1.0*s), .12+.58*pearl); if (!sleeve) alb = mix(alb, vec3(.80,.76,.72)*(.6+.4*sin(atan(vP.x,vP.y-.012)*26.)), smoothstep(.895,.902,vP.z)); } emi = uShim*(.015 + .16*f)*s*uGlow*(1.+9.*dim);
      } else if (vT > 3.5 && vT < 4.5) { vec2 r = vec2(vP.x, vP.z+1.12); float rib = .65+.35*sin(atan(r.x,-r.y)*42.), d = smoothstep(.1,.75,length(r)); alb = mix(uTail,uShim*.5,.03+.45*d*d)*rib*.85; emi = uShim*(.015+.05*d+.08*f)*rib*uGlow*(1.+9.*dim); }
      else if (vT > 1.5 && vT < 2.5) { float st = texture2D(uDetail, vec2(vP.x*5.+vP.y*3., vP.z*.45)).b; st = smoothstep(.2,.8,st); alb = uHair*(.22+.95*st); gloss = .25*st; emi = uHair*f*.06; }
      else if (vT > 4.5 && vT < 5.5) { vec3 h = (vP - vec3(${HC}))/${HS}; float hair = max(smoothstep(-.01,.05,h.y-(.70-.85*h.x*h.x)), smoothstep(.60,.65,abs(h.x))*smoothstep(-.14,.04,h.y));
        vec2 uv = vec2(uFaceX + h.x*.955*261., 301. - h.y*.985*261.); vec3 t = texture2D(uFace, vec2(uv.x/1280., 1.-uv.y/720.)).rgb; t = pow(t,vec3(2.2)); float side = smoothstep(.02,.22,h.z);
        alb = mix(uSkin*.9, t, side); alb = mix(alb, uHair*(.5+2.*dot(t,vec3(.33))), hair*step(0.,h.z)); emi = alb*.03; }
      vec3 L = v.rgb*(.85+.55*N.y) + sunLight(vW,v.a,.05+.5*max(dot(N,uSunDir),0.)) + torch(vW,N)*.7 + vec3(.05,.08,.10)*(1.+2.*dim);
      vec3 H = normalize(V+uSunDir); L += gloss*pow(max(dot(N,H),0.),24.)*(sunLight(vW,v.a,.6)*.5+v.rgb*2.) / max(alb,vec3(.10))*.09;
      gl_FragColor = vec4(finish(applyWater(alb*L + emi + v.rgb*.12*f, vW)),1.); }` }));
  mesh.rotation.order = 'YXZ'; mesh.scale.setScalar(1.15); mesh.visible = false; mesh.frustumCulled = false;
  const a = V(), b = V(), c = V(), g = V(); let wait = 9, trail = 0, s = 0, dir = 1, gone = 0, roll = 0, rollAt = 0, sang = false, look = Math.floor(Math.random()*LOOKS.length);
  const nearest = head => { let k = 0, m = 1e9; for (let i = 0; i < n; i++) { const d = P[i].distanceToSquared(head); if (d < m) { m = d; k = i; } } return k/n*len; };
  const at = (x, o) => road.getPointAt((((x/len)%1)+1)%1, o);
  function start(head, from = 24, pick, fwd) {     // she comes from wherever the diver is looking
    const s0 = nearest(head); dir = Math.random() < .5 ? 1 : -1; if (fwd) { at(s0+12,a).sub(head).normalize(); at(s0-12,b).sub(head).normalize(); dir = a.dot(fwd) > b.dot(fwd) ? -1 : 1; } s = s0-dir*from; gone = 0; sang = false; roll = 0; rollAt = from-3+Math.random()*9; look = (look+1+Math.floor(Math.random()*(LOOKS.length-1)))%LOOKS.length; look = pick ?? look;
    const [k,h,t,m] = LOOKS[look]; u.uSkin.value.set(...SKIN[k]); u.uFaceX.value = FACE[k]; u.uHair.value.set(...h); u.uTail.value.set(...t); u.uShim.value.set(...m); u.uShow.value = 0; mesh.visible = true; }
  return { mesh, road, start, get travelled() { return gone; }, update(dt, head, fwd) {
    if (!mesh.visible) { if ((wait -= dt) < 0) start(head, 24, undefined, fwd); return; }
    at(s,a); const d = a.distanceTo(head), v = 1.25 + 1.3*THREE.MathUtils.smoothstep(d,5,18); s += dir*v*dt; gone += v*dt; u.uBeat.value += dt*(1.6+v*1.1);
    at(s,a); at(s+dir*.9,b); at(s+dir*2.6,c); mesh.position.copy(a); const near = a.distanceTo(head); if (near < 2.2) { g.subVectors(a,head); if (g.lengthSq() < .01) g.set(0,-1,0); g.y -= .4; mesh.position.addScaledVector(g.normalize(), 2.2-near); sdf.push(mesh.position,.45); }   // in tight places she slips around you
     b.sub(a).normalize(); c.sub(a).normalize(); const yaw = Math.atan2(b.x,b.z); let turn = Math.atan2(c.x,c.z)-yaw; turn = Math.atan2(Math.sin(turn),Math.cos(turn));
    if (gone > rollAt && roll < 6.2832) roll = Math.min(6.2832, roll+dt*1.9);                 // one lazy barrel roll as she passes
    mesh.rotation.set(-Math.asin(b.y), yaw, -turn*.8 + roll-Math.sin(roll)*.6);
    if ((trail -= dt) < 0) { trail = .35+Math.random()*.5; bubble?.(mesh.position); }
    if (!sang && d < 22) { sang = true; onNear?.(); }
    const leaving = gone > 70 || (gone > 34 && d > 30); u.uShow.value = Math.min(1, Math.max(0, u.uShow.value + (leaving ? -dt : dt)*.4)); if (leaving && u.uShow.value <= 0) { mesh.visible = false; wait = 25+Math.random()*55; }
  } };
}
