// The diver in the mermaids' great mirror: you see yourself as a mermaid. She moves as you move, holds the brush you hold, wears what you wear, and her tail has the colour you chose. Her hair starts out tangled and lies smooth where you have brushed it.
// Who she is and what she wears is the diver's choice (src/look.js). `buildTorso` is the same figure without head and arms, for looking down at yourself.
// Only a mirror shows her: the great one, or the one that comes when it is called. Quest 2 draws her alone on plain silver (the room's reflection is too much for it); Quest 3 and computers show her in the room.
import * as THREE from 'three';
import { faceMaterial, faceUniforms } from './faces.js';
import { POSED, poseUniforms, buildPose, finer } from './pose.js';
import { reflected } from './grotto.js';
import { PEOPLE, dressed, dyes, dyeing, setDyes } from './look.js';
import { TAILS } from './crown.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x,y,z), C = THREE.MathUtils.clamp, TAU = Math.PI*2, wrap = a => Math.atan2(Math.sin(a),Math.cos(a));

// ---------- tangles ----------
// How tangled her hair is, 0 to 1, on each side in four parts from the ear down to the ends. Strokes of the brush smooth the part they pass over; swimming slowly tangles it again.
const LONG = .62, TANGLE = 1/400, STROKE = 1.7;      // metres from ear to ends; tangle for each metre swum; how much a metre of brushing takes away
export const MESSY = 'uniform vec4 uMess[2]; float messy(float left, float t) { vec4 m = uMess[left > 0. ? 1 : 0]; float q = clamp(t*4.-.5,0.,3.); return q < 1. ? mix(m.x,m.y,q) : q < 2. ? mix(m.y,m.z,q-1.) : mix(m.z,m.w,q-2.); } ';
export function buildTangles(on) {
  const mess = [new THREE.Vector4(1,1,1,1),new THREE.Vector4(1,1,1,1)], was = V(), from = V(), d = V(), smooth = [false,false], uniform = { value: mess }; let held = false, swum = false, tick = 0, busy = 0; const sum = i => mess[i].x+mess[i].y+mess[i].z+mess[i].w;      // 0 right, 1 left
  return { mess, uniform, get left() { return (sum(0)+sum(1))/8; }, get brushing() { return busy > 0; },
    reset(v = 1) { for (const i of [0,1]) { mess[i].setScalar(v); smooth[i] = v < .05; } },
    // at: where the bristles are, or null; yaw: which way the body faces
    update(dt, at, head, yaw) { busy -= dt; const go = swum ? from.distanceTo(head) : 0; from.copy(head); swum = true; if (go < 1) for (const m of mess) m.addScalar(go*TANGLE).clampScalar(0,1); for (const i of [0,1]) if (smooth[i] && sum(i) > 2) smooth[i] = false;
      if (!at) { held = false; return; } d.subVectors(at,head); const l = held ? was.distanceTo(d) : 0; was.copy(d); if (!held || l > .4) { held = true; return; }
      const x = d.x*Math.cos(yaw)-d.z*Math.sin(yaw), z = d.x*Math.sin(yaw)+d.z*Math.cos(yaw), t = (-.02-d.y)/LONG; if (Math.hypot(x,z) > .40 || t < -.35 || t > 1.25 || l < dt*.08) return;
      let did = 0; for (const i of [0,1]) { const side = C((i ? -x : x)*9+.5,0,1); for (let k = 0; k < 4; k++) { const e = (t-(k+.5)/4)/.17, now = mess[i].getComponent(k), less = Math.min(now,l*STROKE*side*Math.exp(-e*e)); did += less; mess[i].setComponent(k,now-less < .012 ? 0 : now-less); } }
      if (did > 0) { busy = .25; if ((tick += l) > .07) { tick = 0; on.stroke(); } }
      for (const i of [0,1]) if (!smooth[i] && sum(i) < .22) { smooth[i] = true; mess[i].setScalar(0); on.smooth(smooth[1-i]); } } };
}

// ---------- her ----------
// Where the pearls lie on her, in the frame of her upper body: -y is to the front, z up
const ROUND = Array.from({ length: 34 },(_,i) => { const a = (i+.5)/34*TAU, f = .5+.5*Math.cos(a), big = Math.max(0,Math.cos(a))**4; return { p: [Math.sin(a)*(.100+.03*f),.12-.315*f**.85,.525-.10*f**1.6], s: .0125+.0075*big, c: i%6 === 3 ? 0xffc2cf : 0xffffff }; });
const LIFT = [.03,.05,.02,.14];      // how much higher the crown sits on each one's hair
const ARM = .60, S0 = V(.20,.055,.40);      // how far she can reach, and from where
export function buildSelf({ shells, dress, crown, state, player, tangles, pieces, lite, called }) {
  const root = new THREE.Group(), own = { uGo: { value: V() }, uGn: { value: V() }, uGx: { value: V() }, uGy: { value: V() }, uSeen: { value: 0 }, uDeep: { value: .02 } }, tint = { uHip: { value: V() }, uLow: { value: V() }, uFin: { value: V() } }; root.matrixAutoUpdate = false; root.visible = false;
  const ref = o => { const c = new THREE.Mesh(o.geometry,reflected(o.material,own)); c.frustumCulled = false; c.matrixAutoUpdate = false; root.add(c); return c; };
  const u = { uShow: { value: 1 }, uBeat: { value: 0 }, uMap: { value: null }, uMess: { value: [new THREE.Vector4(),new THREE.Vector4()] }, ...tint, ...dyes(), ...faceUniforms(), ...poseUniforms() }, pose = buildPose(u,{ lean: .5, tail: [.55,.75,.6,0] }), skin = faceMaterial(u,POSED), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('self: '+a); return s.replace(a,b); };
  // tangled locks stand out and wriggle, and are dull; brushed ones lie close and shine. Her tail is painted in your colour
  skin.vertexShader = MESSY+swap(swap(skin.vertexShader,'varying float vA;','varying float vA; varying vec3 vM;'),'pose(p,n,',`{ float k = smoothstep(.02,.22,aTag.y), m = messy(p.x,aTag.y)*k; vM = vec3(k,m,p.z); vec3 q = position*90.; p.x += m*(sign(p.x)*.035+.045*sin(q.z*.9+q.y*1.7)+.022*sin(q.z*2.3+q.x*2.)); p.y += m*(.035*sin(q.z*1.2+q.x*1.9)+.02*cos(q.z*2.7)); p.z += m*.03*sin(q.x*2.1+q.y); n += m*.7*vec3(sin(q.z*1.9+q.x),cos(q.z*1.5+q.y),0.); } pose(p,n,`);
  skin.fragmentShader = swap(swap(swap(skin.fragmentShader,'varying float vA;','varying float vA; varying vec3 vM; uniform vec3 uHip,uLow,uFin;'),'float ao = ','{ float g = dot(alb,vec3(.3,.5,.2)); alb = mix(alb,mix(mix(uHip,uLow,smoothstep(.1,-1.1,vM.z)),uFin,vT.z)*(.35+1.9*g),vT.x*.85); alb *= 1.+vM.y*.35*sin(vM.z*70.+vUv.x*260.); } float ao = '),'vec3 C = applyWater(','S += vM.x*(1.-vM.y)*(v.rgb*.22+.02)*vec3(.75,.55,.45)*pow(max(0.,1.-abs(dot(N,V)-.72)*3.5),3.); vec3 C = applyWater(');
  dyeing(skin);
  const body = new THREE.Mesh(new THREE.BufferGeometry(),skin), image = ref(body), pearls = ref(pieces.pearls(ROUND)), star = ref(pieces.star().children[0]), brush = ref(dress.brush.children[0].children[0]), top = crown && ref(crown.crown);
  const M = new THREE.Matrix4(), inv = new THREE.Matrix4(), chest = new THREE.Matrix4(), e = new THREE.Euler(0,0,0,'YXZ'), h = new THREE.Euler(0,0,0,'YXZ'), at = V(), along = V(), q = new THREE.Quaternion(), EYES = V(0,.1,.45), NECK = V(0,.080,.367), head = new THREE.Matrix4(), tilt = new THREE.Matrix4(), eye = V(), one = V(1,1,1), pole = V(), CROWN = new THREE.Matrix4().compose(V(0,.380,.40),new THREE.Quaternion().setFromEuler(new THREE.Euler(.08,0,0)),V(.50,.50,.50)), clip = new THREE.Matrix4().compose(V(.145,-.15,.42),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2-.25,.25,.2)),V(.42,.42,.42)), handle = new THREE.Matrix4();
  let shape = '', shown = '', spin = 0, spun = 0, t = 0, blink = 3, smile = .84, stroke = 0; const rest = [0,1].map(() => ({ at: V(), on: 0 })), turn = u.uTurn.value, trail = u.uTrail.value, auto = { at: V(), along: V(), on: false };
  // on a computer or a phone nobody holds the brush: in front of the mirror she brushes by herself, three strokes on each side
  function alone(dt) { stroke += dt/1.7; const n = Math.floor(stroke), k = stroke-n, side = n%6 < 3 ? 1 : -1, down = THREE.MathUtils.smoothstep(k,0,.68), back = THREE.MathUtils.smoothstep(k,.70,1), y = dress.yaw, x = side*(.17+.05*Math.sin(k*Math.PI)+.10*Math.sin(back*Math.PI)), s = -.04-.55*(down-back), f = .11+.05*down*(1-back);
    auto.at.set(x*Math.cos(y)-f*Math.sin(y),s,-x*Math.sin(y)-f*Math.cos(y)).add(player.head); auto.along.set(-side*.45*Math.cos(y)-.2*Math.sin(y),.85,side*.45*Math.sin(y)-.2*Math.cos(y)).normalize(); auto.on = true; }
  return { root, u, body, own, tint, get shown() { return root.visible; }, get auto() { return auto.on ? auto.at : null; },
    get ready() { return !!shape; }, get spin() { return spun; },
    // called: the mirror that came when it was called, or null. `turn` shows the next side of her
    turn() { spun += Math.PI/2; }, face() { spun = Math.round(spun/TAU)*TAU; spin = spun; },
    // her mesh and colours as chosen; worked out again only when the choice changes. False while her files are still on their way
    wear() { const l = state.look, want = l.who+'-'+l.wear, [a,b] = [l.who,l.wear].map(i => shells.cast.find(p => p.name === PEOPLE[i].file)); if (!a?.u.uMap.value || !b?.u.uMap.value) return !!shape;
      if (want !== shape) { const old = body.geometry, raw = dressed(a.mesh.geometry,b.mesh.geometry); image.geometry = body.geometry = finer(raw); raw.dispose(); old.dispose(); u.uMap.value = a.u.uMap.value; u.uMapB.value = b.u.uMap.value; shape = want;
        const g = body.geometry.attributes; let n = 0; EYES.set(0,0,0); for (let i = 0; i < g.mB.count; i++) if (g.mB.getW(i) > .5) { n++; EYES.y += g.position.getY(i); EYES.z += g.position.getZ(i); } EYES.multiplyScalar(1.5/n); }
      const now = JSON.stringify(l)+state.tail; if (now !== shown) { shown = now; setDyes(u,l); const c = TAILS[state.tail] ?? TAILS[0]; tint.uHip.value.set(...c.top); tint.uLow.value.set(...c.low); tint.uFin.value.set(...c.fin); } return true; },
    update(dt, xr) { auto.on = false; const on = called?.open ? called : null, G = on ? on.glass : shells.glass; if (!on && !shells.inside) { root.visible = false; own.uSeen.value = 0; return; } for (const k of ['uGo','uGn','uGx','uGy']) own[k].value.copy(G[k].value); own.uDeep.value = on || lite ? .4 : .02; root.matrix.copy(on ? on.turned : shells.twin.matrix); if (!this.wear()) return;
      const P = player, a = eye.subVectors(P.head,G.uGo.value).dot(G.uGn.value), l = eye.length(), want = a > .15 && (on || l < (lite ? 4.5 : 7)); own.uSeen.value = C(own.uSeen.value+(want ? dt : -dt)*(on ? 2.5 : 1.2),0,1); root.visible = a > .05 && own.uSeen.value > 0; if (!root.visible) return;
      t += dt; u.uLamp.value = on || state.looking ? .11 : 0; spin += (spun-spin)*Math.min(1,dt*5); const away = Math.abs(wrap(spin)) > .2;
      const still = on && !xr, glassYaw = Math.atan2(G.uGn.value.x,G.uGn.value.z), yaw = still ? glassYaw : dress.yaw; for (const i of [0,1]) u.uMess.value[i].copy(tangles.mess[i]).multiplyScalar(on && !dress.holding ? 0 : 1);      // in the mirror that is called, hair lies as it should, unless you have come to brush it
      e.set(-Math.PI/2,yaw+Math.PI+spin,0); q.setFromEuler(e); M.makeRotationFromQuaternion(q);       // her head follows yours (the same turns as in src/faces.js), and she floats where her eyes are at yours; her eyes look into the glass, at yours
      h.setFromQuaternion(P.quat); if (still) h.set(-.03+.03*Math.sin(t*.6),yaw+.12*Math.sin(t*.45),.03*Math.sin(t*.38)); const aside = wrap(h.y-yaw); turn.set(C(1.22-h.x*.85,.3,1.9),C(aside,-1.1,1.1),C(-h.z*.8,-.5,.5)); trail.lerp(at.copy(turn).multiplyScalar(.8),1-Math.exp(-dt*3)); 
      head.makeTranslation(-NECK.x,-NECK.y,-NECK.z).premultiply(tilt.makeRotationZ(turn.z)).premultiply(tilt.makeRotationX(turn.x)).premultiply(tilt.makeRotationY(turn.y)).premultiply(tilt.makeTranslation(NECK.x,NECK.y,NECK.z)).premultiply(tilt.makeScale(1.5,1.5,1.5)).premultiply(pose.chest);
      at.copy(EYES).applyMatrix4(head).applyMatrix4(M); M.setPosition(at.subVectors(P.head,at)); image.matrix.copy(M); chest.multiplyMatrices(M,pose.chest); inv.copy(chest).invert(); head.premultiply(M); u.uBeat.value += dt*1.3;
      const to = away || still ? 0 : wrap(glassYaw-h.y); u.uGaze.value.set(C(to*1.6,-.7,.7),C(h.x*1.5-.16,-.5,.5));
      blink -= dt; if (blink < -.26) blink = 2+Math.random()*3.5; smile += ((tangles.brushing || tangles.left < .05 ? 1 : .93)-smile)*Math.min(1,dt*2); u.uMood.value.set(blink < 0 ? Math.sin(-blink/.26*Math.PI) : 0,smile,0,.3);      // looking a little down and smiling wide: from straight ahead or below, the same face looks worried
     
      // her hands: where yours are, as far as her arms reach; without any they rest
      if (!xr && dress.holding) alone(dt); const hold = !away && dress.holding && (xr ? dress.brush.visible : true); brush.visible = hold; let busy = -1;
      const held = h => h === dress.hand && xr; for (const i of [0,1]) { const mine = xr && !away ? P.hands.find(k => k.src?.handedness === (i ? 'right' : 'left')) : null, with_ = hold && (xr ? mine && held(mine) : i === (Math.floor(stroke)%6 < 3 ? 1 : 0)), r = rest[i], m = i ? -1 : 1;
        if (with_) { busy = i; at.copy(xr ? dress.brush.position : auto.at); along.set(1,0,0); if (xr) along.applyQuaternion(dress.brush.quaternion); else along.copy(auto.along); } else if (mine) at.copy(mine.world); if (with_ || mine) at.applyMatrix4(inv); else at.set(m*(.30+.01*Math.sin(t*.9+i)),-.16,-.14);
        eye.set(S0.x*m,S0.y,S0.z); at.sub(eye).clampLength(.16,ARM).add(eye); if (r.on && !with_ && !mine) r.at.lerp(at,Math.min(1,dt*5)); else r.at.copy(at); r.on = 1; pole.set(m*.75,-.05,-.75);
        if (with_) { const dir = along.clone().transformDirection(inv); pose.grip(i,r.at,dir,pole); at.copy(r.at).applyMatrix4(chest); if (xr) q.copy(dress.brush.quaternion); else { const x = along, b = V(P.head.x-at.x,0,P.head.z-at.z).normalize(), y = b.addScaledVector(x,-b.dot(x)).normalize().negate(); q.setFromRotationMatrix(handle.makeBasis(x,y,V().crossVectors(x,y))); } brush.matrix.compose(at,q,one).multiply(dress.brush.children[0].matrix); }
        else { u.uFist.value[i] = 0; u.uTw.value[i].set(0,0,0,1); u.uSw.value[i].set(0,0,0,1); pose.arm(i,r.at.clone(),pole); } }
      pearls.visible = dress.neck.visible; pearls.matrix.copy(chest); star.visible = dress.star.visible; star.matrix.multiplyMatrices(chest,clip).multiply(handle.makeTranslation(0,-.12,0)); if (top) { top.visible = crown.where === 'head'; top.matrix.multiplyMatrices(head,CROWN).multiply(handle.makeTranslation(0,LIFT[state.look.who],0)); }
      root.updateMatrixWorld(true); } };
}

// ---------- looking down at yourself ----------
// Her upper body in what she wears, for a diver who is a mermaid: it ends where the tail of src/crown.js begins. No head, which is yours, and no arms, which could only be guessed. Straightened once from the way she swims.
const LEAN = .62, HIP = .12, SIZE = .80;      // how far it is straightened, where the tail takes over, and its size: her waist is then as wide as the tail
export function buildTorso({ self, crown, lite }) {
  const u = { uShow: { value: 1 }, uBeat: { value: 0 }, uMap: self.u.uMap, ...Object.fromEntries(['uMapB','uSkin','uHair','uIris','uSilk','uLeaf'].map(k => [k,self.u[k]])), uLamp: { value: 0 }, ...faceUniforms() }, mesh = new THREE.Mesh(new THREE.BufferGeometry(),dyeing(faceMaterial(u))); mesh.visible = false; mesh.frustumCulled = false; let from = null;
  const bend = s => { let y = 0, z = 0, a = 0; for (let i = 0; i < 20; i++) { a = LEAN*THREE.MathUtils.smoothstep((i+.5)*s/20,.02,.46); y -= Math.sin(a)*s/20; z += Math.cos(a)*s/20; } return [y,z,s > 0 ? LEAN*THREE.MathUtils.smoothstep(s,.02,.46) : 0]; };
  function make(g) { const P = g.attributes.position, N = g.attributes.normal, T = g.attributes.aTag, I = g.index.array, keep = [], n = P.count, J = g.attributes.uv, ok = i => T.getW(i) < (J.getY(i) > .828 && J.getY(i) < .875 ? .12 : .42) && Math.abs(T.getX(i)) < .07 && T.getZ(i) < .55 && P.getZ(i)*2.25 > HIP-.05;
    for (let t = 0; t < I.length; t += 3) if (ok(I[t]) && ok(I[t+1]) && ok(I[t+2])) keep.push(I[t],I[t+1],I[t+2]); const at = new Map(); const ix = keep.map(i => { if (!at.has(i)) at.set(i,at.size); return at.get(i); }), m = at.size, out = new THREE.BufferGeometry();
    for (const k in g.attributes) { const o = g.attributes[k], s = o.itemSize, A = new o.array.constructor(m*s); for (const [i,j] of at) for (let q = 0; q < s; q++) A[j*s+q] = o.array[i*s+q]; out.setAttribute(k,new THREE.BufferAttribute(A,s,o.normalized)); }
    const Q = new Float32Array(m*3), M = new Float32Array(m*3); for (const [i,j] of at) { const z0 = P.getZ(i)*2.25, [cy,cz,a] = bend(z0), y = P.getY(i)*2.25, c = Math.cos(a), s = Math.sin(a), ny = N.getY(i), nz = N.getZ(i); Q.set([P.getX(i)*1,(cy+y*c)/2.25,(cz+y*s)/2.25],j*3); M.set([N.getX(i),ny*c-nz*s,ny*s+nz*c],j*3); }
    out.setAttribute('position',new THREE.BufferAttribute(Q,3)); out.setAttribute('normal',new THREE.BufferAttribute(M,3)); out.attributes.aTag.array.fill(0); for (const k of ['mA','mB','mC','mD']) { const A = out.attributes[k].array; for (let j = 0; j < m; j++) A[j*4] = A[j*4+1] = A[j*4+2] = 0; } 
    // where neck and arms were cut off her skin is closed again, so that nobody looks into her: every open edge runs to the middle of its ring
    const W = out.attributes.aWear, U = out.attributes.uv, key = new Map(), id = Array.from({ length: m },(_,j) => { const k = [0,1,2].map(q => Math.round(Q[j*3+q]*4000)).join(); if (!key.has(k)) key.set(k,j); return key.get(k); }), edges = new Map(), skin = j => W.getX(j) < .5; for (let t = 0; t < ix.length; t += 3) if (skin(ix[t])) for (let k = 0; k < 3; k++) { const a = id[ix[t+k]], b = id[ix[t+(k+1)%3]]; if (a === b) continue; const r = b+'-'+a; if (edges.has(r)) edges.delete(r); else edges.set(a+'-'+b,[a,b]); }
    const next = new Map([...edges.values()]), rings = []; while (next.size) { let a = next.keys().next().value; const ring = [a]; for (let b = next.get(a); b !== undefined && next.delete(a); a = b, b = next.get(a)) ring.push(b); if (ring.length > 6) rings.push(ring); }
    const more = rings.flatMap(r => r), total = m+more.length+rings.length, grown = new THREE.BufferGeometry(); for (const k in out.attributes) { const o = out.attributes[k], A = new o.array.constructor(total*o.itemSize); A.set(o.array); grown.setAttribute(k,new THREE.BufferAttribute(A,o.itemSize,o.normalized)); }
    let o = m; const at_ = grown.attributes, c = V(), d = V(), e1 = V(), e2 = V(); for (const r of rings) { c.set(0,0,0); d.set(0,0,0); for (const j of r) c.add(e1.fromArray(Q,j*3)); c.divideScalar(r.length); for (let i = 0; i < r.length; i++) d.add(e1.fromArray(Q,r[i]*3).sub(c).cross(e2.fromArray(Q,r[(i+1)%r.length]*3).sub(c))); d.normalize(); if (d.dot(e1.copy(c).sub(e2.set(0,0,.09))) < 0) d.negate(); const mid = o+r.length;
      r.forEach((j,i) => { for (const k in at_) { const q = at_[k], s = q.itemSize; for (let n = 0; n < s; n++) q.array[(o+i)*s+n] = q.array[j*s+n]; } at_.normal.setXYZ(o+i,d.x,d.y,d.z); if (i) ix.push(o+i-1,o+i,mid); }); const k0 = r[0]; for (const k in at_) { const q = at_[k], s = q.itemSize; for (let n = 0; n < s; n++) q.array[mid*s+n] = q.array[k0*s+n]; } at_.position.setXYZ(mid,c.x+d.x*.022,c.y+d.y*.022,c.z+d.z*.022); at_.normal.setXYZ(mid,d.x,d.y,d.z); ix.push(mid-1,o,mid); o = mid+1; }
    grown.setIndex(ix); return grown; }
  const e = new THREE.Euler(0,0,0,'YXZ'), q = new THREE.Quaternion(), off = V();
  return { mesh, u, update(dt) { const on = crown && crown.grown > .25 && self.wear(); mesh.visible = !!on; if (!on) return; if (from !== self.body.geometry) { from = self.body.geometry; mesh.geometry.dispose(); mesh.geometry = make(from); }
    u.uBeat.value += dt*1.1; u.uShow.value = C((crown.grown-.25)*2,0,1); e.set(-Math.PI/2,crown.body.yaw+Math.PI,0); q.setFromEuler(e); mesh.quaternion.copy(q); mesh.position.copy(crown.tail.position).sub(off.set(0,0,(HIP+.02)*SIZE).applyQuaternion(q)); mesh.scale.setScalar(SIZE); } };
}
