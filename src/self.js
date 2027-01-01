// The diver in the mermaids' great mirror: you see yourself as a mermaid. She moves as you move, holds the brush you hold, wears what you wear, and her tail has the colour you chose. Her hair starts out tangled and lies smooth where you have brushed it.
// Only the mirror shows her. Quest 2 draws her alone on plain silver (the room's reflection is too much for it); Quest 3 and computers show her in the room.
import * as THREE from 'three';
import { faceMaterial, faceUniforms } from './faces.js';
import { POSED, poseUniforms, buildPose, finer } from './pose.js';
import { reflected } from './grotto.js';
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
const ARM = .60, S0 = V(.20,.055,.40);      // how far she can reach, and from where
export function buildSelf({ shells, dress, crown, state, player, tangles, pieces, lite }) {
  const root = new THREE.Group(), own = { ...shells.glass, uSeen: { value: 0 } }, tint = { uHip: { value: V() }, uLow: { value: V() }, uFin: { value: V() } }; root.matrixAutoUpdate = false; root.matrix.copy(shells.twin.matrix); root.visible = false;
  const ref = o => { const c = new THREE.Mesh(o.geometry,reflected(o.material,own)); c.frustumCulled = false; c.matrixAutoUpdate = false; root.add(c); return c; };
  const u = { uShow: { value: 1 }, uBeat: { value: 0 }, uMap: { value: null }, uMess: tangles.uniform, ...tint, ...faceUniforms(), ...poseUniforms() }, pose = buildPose(u,{ lean: .5, tail: [.55,.75,.6,0] }), skin = faceMaterial(u,POSED), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('self: '+a); return s.replace(a,b); };
  // tangled locks stand out and wriggle, and are dull; brushed ones lie close and shine. Her tail is painted in your colour
  skin.vertexShader = MESSY+swap(swap(skin.vertexShader,'varying float vA;','varying float vA; varying vec3 vM;'),'pose(p,n,',`{ float k = smoothstep(.02,.22,aTag.y), m = messy(p.x,aTag.y)*k; vM = vec3(k,m,p.z); vec3 q = position*90.; p.x += m*(sign(p.x)*.035+.045*sin(q.z*.9+q.y*1.7)+.022*sin(q.z*2.3+q.x*2.)); p.y += m*(.035*sin(q.z*1.2+q.x*1.9)+.02*cos(q.z*2.7)); p.z += m*.03*sin(q.x*2.1+q.y); n += m*.7*vec3(sin(q.z*1.9+q.x),cos(q.z*1.5+q.y),0.); } pose(p,n,`);
  skin.fragmentShader = swap(swap(swap(skin.fragmentShader,'varying float vA;','varying float vA; varying vec3 vM; uniform vec3 uHip,uLow,uFin;'),'float ao = ','{ float g = dot(alb,vec3(.3,.5,.2)); alb = mix(alb,mix(mix(uHip,uLow,smoothstep(.1,-1.1,vM.z)),uFin,vT.z)*(.35+1.9*g),vT.x*.85); alb *= 1.+vM.y*.35*sin(vM.z*70.+vUv.x*260.); } float ao = '),'vec3 C = applyWater(','S += vM.x*(1.-vM.y)*(v.rgb*.22+.02)*vec3(.75,.55,.45)*pow(max(0.,1.-abs(dot(N,V)-.72)*3.5),3.); vec3 C = applyWater(');
  const body = new THREE.Mesh(new THREE.BufferGeometry(),skin), image = ref(body), pearls = ref(pieces.pearls(ROUND)), star = ref(pieces.star().children[0]), brush = ref(dress.brush.children[0].children[0]), top = crown && ref(crown.crown);
  const M = new THREE.Matrix4(), inv = new THREE.Matrix4(), chest = new THREE.Matrix4(), e = new THREE.Euler(0,0,0,'YXZ'), h = new THREE.Euler(0,0,0,'YXZ'), at = V(), along = V(), q = new THREE.Quaternion(), EYES = V(0,.1,.45), NECK = V(0,.080,.367), head = new THREE.Matrix4(), tilt = new THREE.Matrix4(), eye = V(), one = V(1,1,1), pole = V(), CROWN = new THREE.Matrix4().compose(V(0,.380,.40),new THREE.Quaternion().setFromEuler(new THREE.Euler(.08,0,0)),V(.50,.50,.50)), clip = new THREE.Matrix4().compose(V(.145,-.15,.42),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2-.25,.25,.2)),V(.42,.42,.42)), handle = new THREE.Matrix4();
  let ready = false, colour = -1, t = 0, blink = 3, smile = .84, stroke = 0; const rest = [0,1].map(() => ({ at: V(), on: 0 })), turn = u.uTurn.value, trail = u.uTrail.value, auto = { at: V(), along: V(), on: false };
  // on a computer or a phone nobody holds the brush: in front of the mirror she brushes by herself, three strokes on each side
  function alone(dt) { stroke += dt/1.7; const n = Math.floor(stroke), k = stroke-n, side = n%6 < 3 ? 1 : -1, down = THREE.MathUtils.smoothstep(k,0,.68), back = THREE.MathUtils.smoothstep(k,.70,1), y = dress.yaw, x = side*(.17+.05*Math.sin(k*Math.PI)+.10*Math.sin(back*Math.PI)), s = -.04-.55*(down-back), f = .11+.05*down*(1-back);
    auto.at.set(x*Math.cos(y)-f*Math.sin(y),s,-x*Math.sin(y)-f*Math.cos(y)).add(player.head); auto.along.set(-side*.45*Math.cos(y)-.2*Math.sin(y),.85,side*.45*Math.sin(y)-.2*Math.cos(y)).normalize(); auto.on = true; }
  return { root, u, body, own, tint, get shown() { return root.visible; }, get auto() { return auto.on ? auto.at : null; },
    update(dt, xr) { auto.on = false; const from = shells.cast.find(p => p.name === 'tide'); if (!ready) { if (!from?.u.uMap.value || !from.mesh.visible) return; image.geometry = body.geometry = finer(from.mesh.geometry); u.uMap.value = from.u.uMap.value; ready = true;
        const g = body.geometry.attributes; let n = 0; EYES.set(0,0,0); for (let i = 0; i < g.mB.count; i++) if (g.mB.getW(i) > .5) { n++; EYES.y += g.position.getY(i); EYES.z += g.position.getZ(i); } EYES.multiplyScalar(1.5/n); }
      const P = player, G = shells.glass, a = eye.subVectors(P.head,G.uGo.value).dot(G.uGn.value), l = eye.length(), want = shells.inside && a > .15 && l < (lite ? 4.5 : 7); own.uSeen.value = C(own.uSeen.value+(want ? dt : -dt)*1.2,0,1); root.visible = a > .05 && own.uSeen.value > 0 && shells.inside; if (!root.visible) return;
      t += dt; if (colour !== state.tail) { colour = state.tail; const c = TAILS[colour] ?? TAILS[0]; tint.uHip.value.set(...c.top); tint.uLow.value.set(...c.low); tint.uFin.value.set(...c.fin); }
      const yaw = dress.yaw; e.set(-Math.PI/2,yaw+Math.PI,0); q.setFromEuler(e); M.makeRotationFromQuaternion(q);       // her head follows yours (the same turns as in src/faces.js), and she floats where her eyes are at yours; her eyes look into the glass, at yours
      h.setFromQuaternion(P.quat); const aside = wrap(h.y-yaw); turn.set(C(.98-h.x*.85,.2,1.7),C(aside,-1.1,1.1),C(-h.z*.8,-.5,.5)); trail.lerp(at.copy(turn).multiplyScalar(.8),1-Math.exp(-dt*3)); 
      head.makeTranslation(-NECK.x,-NECK.y,-NECK.z).premultiply(tilt.makeRotationZ(turn.z)).premultiply(tilt.makeRotationX(turn.x)).premultiply(tilt.makeRotationY(turn.y)).premultiply(tilt.makeTranslation(NECK.x,NECK.y,NECK.z)).premultiply(tilt.makeScale(1.5,1.5,1.5)).premultiply(pose.chest);
      at.copy(EYES).applyMatrix4(head).applyMatrix4(M); M.setPosition(at.subVectors(P.head,at)); image.matrix.copy(M); chest.multiplyMatrices(M,pose.chest); inv.copy(chest).invert(); head.premultiply(M); u.uBeat.value += dt*1.3;
      const to = wrap(Math.atan2(G.uGn.value.x,G.uGn.value.z)-h.y); u.uGaze.value.set(C(to*1.6,-.7,.7),C(h.x*1.5,-.5,.5));
      blink -= dt; if (blink < -.26) blink = 2+Math.random()*3.5; smile += ((tangles.brushing || tangles.left < .05 ? .95 : .8)-smile)*Math.min(1,dt*2); u.uMood.value.set(blink < 0 ? Math.sin(-blink/.26*Math.PI) : 0,smile,0,.1);
      // her hands: where yours are, as far as her arms reach; without any they rest
      if (!xr && dress.holding) alone(dt); const hold = dress.holding && (xr ? dress.brush.visible : true); brush.visible = hold; let busy = -1;
      const held = h => h === dress.hand && xr; for (const i of [0,1]) { const mine = xr ? P.hands.find(k => k.src?.handedness === (i ? 'right' : 'left')) : null, with_ = hold && (xr ? mine && held(mine) : i === (Math.floor(stroke)%6 < 3 ? 1 : 0)), r = rest[i], m = i ? -1 : 1;
        if (with_) { busy = i; at.copy(xr ? dress.brush.position : auto.at); along.set(1,0,0); if (xr) along.applyQuaternion(dress.brush.quaternion); else along.copy(auto.along); } else if (mine) at.copy(mine.world); if (with_ || mine) at.applyMatrix4(inv); else at.set(m*(.30+.01*Math.sin(t*.9+i)),-.16,-.14);
        eye.set(S0.x*m,S0.y,S0.z); at.sub(eye).clampLength(.16,ARM).add(eye); if (r.on && !with_ && !mine) r.at.lerp(at,Math.min(1,dt*5)); else r.at.copy(at); r.on = 1; pole.set(m*.75,-.05,-.75);
        if (with_) { const dir = along.clone().transformDirection(inv); pose.grip(i,r.at,dir,pole); at.copy(r.at).applyMatrix4(chest); if (xr) q.copy(dress.brush.quaternion); else { const x = along, b = V(P.head.x-at.x,0,P.head.z-at.z).normalize(), y = b.addScaledVector(x,-b.dot(x)).normalize().negate(); q.setFromRotationMatrix(handle.makeBasis(x,y,V().crossVectors(x,y))); } brush.matrix.compose(at,q,one).multiply(dress.brush.children[0].matrix); }
        else { u.uFist.value[i] = 0; u.uTw.value[i].set(0,0,0,1); u.uSw.value[i].set(0,0,0,1); pose.arm(i,r.at.clone(),pole); } }
      pearls.visible = dress.neck.visible; pearls.matrix.copy(chest); star.visible = dress.star.visible; star.matrix.multiplyMatrices(chest,clip).multiply(handle.makeTranslation(0,-.12,0)); if (top) { top.visible = crown.where === 'head'; top.matrix.multiplyMatrices(head,CROWN); }
      root.updateMatrixWorld(true); } };
}
