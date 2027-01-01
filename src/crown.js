// The crown from the lost ship's chest (hidden caves): whoever puts it on is a mermaid, with a tail of their own to look down at, until they take it off.
// The tail is made by code, no files: one skin from the waist to the fin, bent along a chain of points that is worked out each frame. A mermaid swims faster than a diver (SWIFT). Nothing here ever moves the view by itself.
import * as THREE from 'three';
import { material } from './shaders.js';
import { buildLegs, SCALES } from './legs.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = THREE.MathUtils.clamp, S = THREE.MathUtils.smoothstep;
// The colours of a tail: at the hips, further down, and the fins. The first is what you get; the others are picked in the creature book.
export const TAILS = [
  { name: 'Violet', dot: '#a57bf0', top: [.26,.10,.56], low: [.05,.06,.44], fin: [.40,.26,.72] },
  { name: 'Sea', dot: '#27b9b4', top: [.02,.30,.27], low: [.02,.07,.42], fin: [.06,.38,.58] },
  { name: 'Coral', dot: '#ff7d66', top: [.60,.06,.06], low: [.30,.01,.16], fin: [.74,.16,.12] },
  { name: 'Gold', dot: '#f2b845', top: [.66,.32,.04], low: [.48,.05,.06], fin: [.78,.40,.09] },
];
const SWIFT = .35;                                 // how much faster
const LEN = 1.06, N = 15, REACH = 1.62, STEP = REACH/(N-1), WAIST = .47;      // the tail without its fin; points in the chain, how far they reach, and the gap between two; how far the waist hangs below the neck

// ---------- the shape: how far down (s, metres from the waist), to the side, to the front ----------
function shape() {
  const P = [], A = [], B = [], I = [], put = (s, x, y, nx, ny, kind, a, b) => { P.push(x,y,s); A.push(nx,ny,0); B.push(kind,a,b); return P.length/3-1; };
  const grid = (n, m, f) => { const o = P.length/3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) f(i/n,j/m); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o+i*(m+1)+j, b = a+m+1; I.push(a,b,a+1,a+1,b,b+1); } };
  const wide = s => s < 0 ? .132+.05*s : .132+.040*S(s,0,.20)-.136*S(s,.16,LEN)**.86, deep = s => s < 0 ? .104+.04*s : .104+.036*S(s,.02,.26)-.105*S(s,.20,LEN)**.9;
  grid(34,26,(i,j) => { const s = -.10+i*(LEN+.12), a = j*Math.PI*2, c = Math.cos(a), d = Math.sin(a), w = wide(s), h = deep(s); put(s,c*w,d*h,c*h,d*w,0,j,s/LEN); });
  grid(5,26,(i,j) => { const a = j*Math.PI*2, e = i*Math.PI/2, r = Math.cos(e), c = Math.cos(a), d = Math.sin(a), k = put(-.10-.045*Math.sin(e),c*wide(-.1)*r,d*deep(-.1)*r,c*r,d*r,3,j,i); A[k*3+2] = -Math.sin(e); });      // rounded off above the waist
  // a fin: a soft leaf along a curved rib. kind 1; a runs along it, b across
  const leaf = (n, m, rib, w, side) => grid(n,m,(i,j) => { const [x,s,y] = rib(i), [x1,s1] = rib(Math.min(1,i+.01)), [x0,s0] = rib(Math.max(0,i-.01)), l = Math.hypot(x1-x0,s1-s0), k = (j*2-1)*w(i,j); put(s+k*(x1-x0)/l*-1,side*(x+k*(s1-s0)/l),y,0,1,1,i,j*2-1); });
  for (const side of [-1,1]) {
    leaf(16,8,u => [.012+.52*Math.sin(u*1.35)*u**.25,LEN-.03+.17*u+.36*u**2.1,0],(u,j) => .012+.140*Math.sin(Math.PI*Math.min(1,u*.97+.03)**.75)**.8*(1+.10*Math.cos(j*25)*u),side);
    leaf(9,5,u => [.135+.17*Math.sin(u*1.2),.17+.30*u,.03-.03*u],u => .010+.050*Math.sin(Math.PI*Math.min(1,u*.96+.04)**.7)**.8,side);
  }
  // a belt of pearls, a larger one in front
  for (let i = 0; i < 24; i++) { const a = (i+.5)/24*Math.PI*2+Math.PI/2, big = i === 0 || i === 23 ? 1.25 : 1, c = Math.cos(a), d = Math.sin(a), r = .0145*big, x = c*(wide(.01)+.006), y = d*(deep(.01)+.006), s = .012+.020*Math.max(0,d)**2; grid(5,7,(p,q) => { const e = p*Math.PI, f = q*Math.PI*2, X = Math.sin(e)*Math.cos(f), Y = Math.sin(e)*Math.sin(f), Z = Math.cos(e); const k = put(s+Z*r,x+X*r,y+Y*r,X,Y,2,0,0); A[k*3+2] = Z; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(A,3)); g.setAttribute('aKind',new THREE.Float32BufferAttribute(B,3)); g.setIndex(I); return g;
}

function buildTail() {
  const list = () => Array.from({ length: N },() => V()), u = { uAt: { value: list() }, uFront: { value: list() }, uGrown: { value: 0 }, uBeat: { value: 0 }, uTop: { value: V() }, uLow: { value: V() }, uFin: { value: V() } };
  const mesh = new THREE.Mesh(shape(),material({ side: THREE.DoubleSide, uniforms: u,
    vertex: /* glsl */`attribute vec3 aKind; uniform vec3 uAt[${N}], uFront[${N}]; uniform float uBeat; varying vec3 vW,vN,vK; varying float vS;
      void main() { float s = position.z, q = clamp(s/${STEP.toFixed(5)},0.,${(N-1.001).toFixed(3)}); int i = int(q); float f = q-float(i); vK = aKind; vS = s;
        vec3 a = uAt[i], b = uAt[i+1], t0 = b-(i > 0 ? uAt[i-1] : a*2.-b), t1 = (i < ${N-2} ? uAt[i+2] : b*2.-a)-a; t0 *= .5; t1 *= .5;      // a smooth curve through the chain
        float f2 = f*f, f3 = f2*f; vec3 c = a*(2.*f3-3.*f2+1.)+t0*(f3-2.*f2+f)+b*(3.*f2-2.*f3)+t1*(f3-f2), T = normalize(a*(6.*f2-6.*f)+t0*(3.*f2-4.*f+1.)+b*(6.*f-6.*f2)+t1*(3.*f2-2.*f)), F = mix(uFront[i],uFront[i+1],f); F = normalize(F-T*dot(F,T)); vec3 X = cross(T,F);
        float y = position.y; vec3 n = normal; if (aKind.x == 1.) { float e = abs(aKind.z); y += aKind.y*(.022*sin(aKind.z*5.+aKind.y*7.-uTime*1.9+position.x*4.)+.05*sin(uBeat-3.6-aKind.y*1.6)*aKind.y)+.018*(1.-e*e)*aKind.y; n.x = -.35*cos(aKind.z*5.+aKind.y*7.-uTime*1.9+position.x*4.); }      // fins ripple, and trail behind the stroke
        c += X*position.x+F*y+T*min(s,0.); vec4 w = modelMatrix*vec4(c,1.); vW = w.xyz; vN = X*n.x+F*n.y+T*n.z; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragment: /* glsl */`uniform float uGrown; uniform vec3 uTop,uLow,uFin; varying vec3 vW,vN,vK; varying float vS;
      ${SCALES}
      void main() { float grown = uGrown*1.8-.15, edge = grown-vS; if (edge < 0.) discard; vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V) < 0.) N = -N; vec4 v = vol(vW); v.rgb = mix(v.rgb,vec3(dot(v.rgb,vec3(.3,.5,.2)))*vec3(1.45,1.1,1.1),.6);      // less of the water's green, or coral and gold would both look yellow
        float face = abs(dot(N,V)), rim = pow(1.-face,3.), dim = 1.-smoothstep(.02,.30,dot(v.rgb,vec3(.33))), gloss = .3, thin = 0., glim = .05; vec3 alb;
        if (vK.x < .5 || vK.x > 2.5) { float s = max(0.,vK.z); alb = mix(uTop,uLow,smoothstep(.10,.85,s)); { float r = cos(vK.z*1.5708), a = vK.y*6.2832; vec2 m = vK.x > 2.5 ? vec2(cos(a)*6.7,sin(a)*5.6)*r : vec2(vK.y*42.,vS*58.); vec3 q = scale(m);
              float far = clamp(length(fwidth(m))*.9,0.,1.), lip = smoothstep(.72,.97,q.x), tone = .88+.24*q.y; alb *= mix(tone*(1.12-.55*lip),.95,far); N = normalize(N+(1.-far)*.22*(q.y-.5)*vec3(.6,.3,.8));
              vec3 pearl = .5+.5*cos(6.2832*(dot(N,V)*.9+q.y*.35+vec3(.0,.33,.67))); alb = mix(alb,alb*.6+pearl*dot(alb,vec3(.5)),.38*(1.-lip*.6)); gloss = .75; glim = .10+.12*(1.-lip); } }      // each leans its own way, so they catch the light one by one, with a sheen like mother of pearl
        else if (vK.x < 1.5) { float ribs = .5+.5*cos(vK.z*26.); alb = mix(uLow,uFin,smoothstep(0.,.45,vK.y))*(.78+.34*ribs)*(1.+.5*smoothstep(.55,1.,max(vK.y,abs(vK.z)))); thin = .12+.34*vK.y; gloss = .25; glim = .10; }
        else { alb = vec3(.62,.57,.52); gloss = .9; }
        vec3 L = v.rgb*(1.05+.45*N.y)+vec3(.05,.075,.09)*(1.+2.*dim)+sunLight(vW,v.a,.08+.6*max(dot(N,uSunDir),0.))+min(torch(vW,N)*.45,vec3(.9))+v.rgb*.5*face, H = normalize(V+normalize(uSunDir+vec3(.2,.3,.1)));
        vec3 col = alb*L+alb*glim*uGlow*(.35+rim)*(1.+4.*dim)+gloss*(pow(max(dot(N,H),0.),22.)*(v.rgb*.9+sunLight(vW,v.a,.3)*.4)+rim*v.rgb*.35); col = applyWater(col,vW);
        if (thin > 0.) col = mix(col,applyWater(vec3(0.),vW-V*9.)*1.1,thin);      // the fins are thin: the water behind shows through
        col += vec3(1.,.80,.42)*(exp(-edge*16.)*1.5)*step(uGrown,.999)/max(uExp,.05)*.5; gl_FragColor = vec4(finish(col),1.); }` }));      // while it grows, a band of light runs down it
  mesh.frustumCulled = false; mesh.visible = false; const paint = i => { const c = TAILS[i] ?? TAILS[0]; u.uTop.value.set(...c.top); u.uLow.value.set(...c.low); u.uFin.value.set(...c.fin); }; paint(0);
  return { mesh, u, paint };
}

// Where the body is, guessed from the head: it turns after it, but not for a glance to the side or down at the tail. Then the chain: how each point leans, later the further down it is.
function buildBody(u, mesh, sdf) {
  const neck = V(), right = V(), was = V(), vel = V(), at = V(), F = V(), X = V(), T = V(), g = V(), pitch = new Float32Array(N), bend = new Float32Array(N), wrap = a => Math.atan2(Math.sin(a),Math.cos(a)); let yaw = 0, rig = 0, fresh = true, beat = 0, swing = 0, pace = 0, lift = 0;
  return { get yaw() { return yaw; }, get beat() { return beat; }, restart() { fresh = true; }, update(dt, player) {
    const q = player.quat, head = player.head; right.set(1,0,0).applyQuaternion(q); const look = Math.atan2(-right.z,right.x), down = player.fwd.y < -.5, turned = wrap(player.rig.rotation.y-rig); rig = player.rig.rotation.y; neck.set(0,-.09,.08).applyQuaternion(q).add(head);
    if (fresh || was.distanceTo(head) > 2) { fresh = false; yaw = look; vel.set(0,0,0); pitch.fill(.3); bend.fill(0); was.copy(head); }
    yaw += turned; const off = wrap(look-yaw), slack = (down ? .9 : .35)*(player.ashore ? .75-.65*Math.min(1,vel.length()) : 1), over = Math.sign(off)*Math.max(0,Math.abs(off)-slack), before = yaw; yaw = wrap(yaw+over*Math.min(1,dt*5)+(down ? 0 : off*Math.min(1,dt*(.3+vel.length()*.8))));      // turning with the stick turns all of you at once
    if (dt > 0) { at.subVectors(head,was).divideScalar(dt).clampLength(0,4); vel.lerp(at,Math.min(1,dt*3)); } was.copy(head);
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), ahead = vel.x*fx+vel.z*fz, aside = vel.x*-fz+vel.z*fx, speed = vel.length(); swing += (C((wrap(yaw-before)+turned)/Math.max(dt,.004),-1.6,1.6)-swing)*Math.min(1,dt*3);
    pace += (Math.min(1,speed/2)-pace)*Math.min(1,dt*2.5); beat += dt*(1.25+3.6*pace);
    // the tail is what drives you, so it streams out opposite to the way you move, whichever way that is, and a little downward, where you can still see it. At rest it hangs forward
    const go = S(speed,.15,1.1), n = Math.max(speed,.01), back = -ahead/n-.9*Math.max(0,-vel.y/n), low = .42+Math.max(-.8,vel.y/n), flow = C(Math.atan2(back,low),-2.1,1.25), hang = .72+(flow-.72)*go, dive = .55*go*C(-vel.y/n,0,1), wave = .09+.25*pace, curl = .75*(1-go), side = C(-aside/n*.95*go-swing*.34,-1,1);      // straight down would mean a tail in your face: sinking sends it up behind you
    for (let i = 0; i < N; i++) { const s = i/(N-1), k = 1-Math.exp(-dt*(7-4.6*s)); pitch[i] += (hang*(hang < 0 ? .45+.65*S(s,0,.4) : 1-.35*s)+curl*S(s,.45,1)-dive*S(s,.2,.8)+lift*s*1.5*C(hang*3,-1,1)-pitch[i])*k; bend[i] += (side*(.3+1.1*s)-bend[i])*k; }
    at.copy(neck); at.y -= WAIST; const sit = -.05+.2*go*C(-flow,0,1); at.x += fx*sit; at.z += fz*sit; mesh.position.copy(at); const A = u.uAt.value, B = u.uFront.value; at.set(0,0,0);
    for (let i = 0; i < N; i++) { const s = i/(N-1), p = pitch[i]+wave*(.25+1.5*s)*Math.sin(beat-s*3.4), b = bend[i], cp = Math.cos(p), sp = Math.sin(p), cb = Math.cos(b), sb = Math.sin(b); A[i].copy(at);
      F.set(fx,0,fz); X.set(-fz,0,fx); T.copy(F).multiplyScalar(sp*cb).addScaledVector(X,sb); T.y = -cp*cb; B[i].copy(F).multiplyScalar(cp); B[i].y = sp; at.addScaledVector(T,STEP); }
    // near the floor the tail curls up in front instead of reaching into the rock
    g.copy(mesh.position).add(A[N-4]); const room = Math.min(sdf.at(g),sdf.at(F.copy(mesh.position).add(A[N>>1]))+.15); lift += (C((.45-room)*2.2,0,1.2)-lift)*Math.min(1,dt*2.5); u.uBeat.value = beat; } };
}

// The crown: waits in the open chest (or where `offer` puts it), is carried in the hand that took it, and goes on with a touch to the head. With no hands, on a computer or a phone, it goes on by itself.
// To take it off: reach up, hold the grip or the trigger, and lift. Or use the book. state (saved by the game): crown, whether it was ever taken; worn; tail, its colour.
export function buildCrown({ chest, state, player, sdf, on }) {
  const { mesh: crown, rest } = chest.crown, tail = buildTail(), body = buildBody(tail.u,tail.mesh,sdf), legs = buildLegs(tail.u), group = new THREE.Group(); group.add(tail.mesh,legs.mesh,crown); crown.rotation.order = 'YXZ';
  const top = V(), from = V(), spot = V(); let where = 'rest', hand = null, lifted = false, t = 0, fly = 0, wait = 0, hint = 0, grown = 0, stand = 0, offered = false, land = false, size = 1; const held = [false,false];
  const wear = () => { where = 'head'; hand = null; state.worn = true; on.worn(top); }, drop = () => { where = 'away'; hand = null; state.worn = false; on.off(crown.position); };
  function set() { where = !state.crown ? 'rest' : state.worn ? 'head' : 'away'; hand = null; offered = false; fly = wait = 0; grown = state.worn ? 1 : 0; stand = 0; body.restart(); tail.paint(state.tail); }
  set();
  return { group, tail: tail.mesh, legs, body, get stand() { return stand; }, crown, set, paint: () => tail.paint(state.tail), get where() { return where; }, get grown() { return grown; },
    toggle() { if (!state.crown) return; state.worn ? drop() : wear(); },
    offer(p) { spot.copy(p); offered = true; where = 'rest'; state.crown = state.worn = false; grown = 0; wait = 0; },
    update(dt, xr) {
      t += dt; top.set(0,.15,.06).applyQuaternion(player.quat).add(player.head); const hands = player.hands, any = xr && hands.some(h => h.src), put = offered ? spot : rest.at;
      if (where === 'rest') { const open = offered || chest.open, d = player.head.distanceTo(put); crown.visible = offered || chest.lifting; if (!offered) { crown.position.copy(rest.at); crown.quaternion.copy(rest.turn); size = 1; } else { crown.position.copy(spot); crown.position.y += .02*Math.sin(t*1.3); crown.rotation.set(.15,t*.5,0); size = .72; }
        if (open && d < 3) wait += dt; else wait = Math.max(0,wait-dt); if (wait > 2.5 && any && !on.hinted) { on.hinted = true; on.there(); }
        if (open) { const h = any && wait > .3 && hands.find(h => h.src && h.world.distanceTo(crown.position) < .26); if (h) { where = 'hand'; hand = h; lifted = false; hint = 1.2; state.crown = true; on.taken(crown.position,h); } else if (!any && d < 1.9 && wait > 2.2) { where = 'fly'; fly = 0; from.copy(crown.position); state.crown = true; on.taken(crown.position); } } }
      else if (where === 'fly') { fly += dt/1.3; const k = S(fly,0,1); crown.visible = true; crown.position.lerpVectors(from,top,k); crown.position.y += Math.sin(k*Math.PI)*.25; crown.rotation.set(0,t*1.5,0); size = .72-.1*k; if (fly >= 1) wear(); }
      else if (where === 'hand') { const h = hand; if (!h.src) { where = 'away'; hand = null; on.lost(); } else { h.carries = true; if (h.select) h.reading = true; crown.visible = true; crown.position.copy(h.world); crown.position.y += .045; crown.rotation.set(0,body.yaw,0); size += (.62-size)*Math.min(1,dt*6);
          const d = h.world.distanceTo(top); if (lifted) { if (!h.select && !h.squeeze) d < .27 ? wear() : drop(); } else if (d < .27) wear(); else if (hint > 0 && (hint -= dt) <= 0) on.hold(); } }
      else { crown.visible = false; if (where === 'head' && xr) hands.forEach((h,i) => { const press = h.src && (h.select || h.squeeze), now = press && !held[i]; if (now && where === 'head' && h.speed < .9 && h.world.y > player.head.y+.05 && h.world.distanceTo(top) < .22) { where = 'hand'; hand = h; lifted = true; on.lifted(h); } }); }
      hands.forEach((h,i) => { held[i] = !!h.src && (h.select || h.squeeze); if (h !== hand) h.carries = false; }); crown.scale.setScalar(size);
      // on land the legs are back, and the water brings the tail
      const swims = state.worn && !player.ashore; if (state.worn && player.ashore !== land && !player.place) { land = player.ashore; on.shore(land); } if (!state.worn) land = false;
      grown = C(grown+(swims ? dt/1.8 : -dt/.9),0,1); tail.mesh.visible = grown > .02; tail.u.uGrown.value = S(grown,0,1); player.swift = 1+SWIFT*S(grown,0,1); 
      const walks = state.worn && player.ashore && grown < .3; stand = C(stand+(walks ? dt/1.2 : -dt/.5),0,1); legs.mesh.visible = stand > .02; legs.u.uShown.value = S(stand,0,1);      // first the tail goes, then the legs come
      if (tail.mesh.visible || legs.mesh.visible) body.update(dt,player); else body.restart(); if (legs.mesh.visible) legs.update(dt,player,body.yaw); else legs.restart(); } };
}
