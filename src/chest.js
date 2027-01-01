// The lost ship's treasure chest and its golden key (hidden caves). All made from code: the wood is the ship's own painted planks.
// The key shows itself once the ship wakes (src/caves.js); the chest stands locked until someone brings it.
import * as THREE from 'three';
import { U, material } from './shaders.js';
import { modelMap } from './models.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), GOLD = [.66,.34,.06], DARK = [.045,.04,.04], WOOD = 0, METAL = 1, GEM = 2, W = 1.3, D = .8, H = .5, R = D/2;
// Collects simple shapes into one mesh. Wood takes its picture from the planks along the longer side of each board.
function heap() {
  const P = [], N = [], T = [], C = [], K = [], I = [];
  return { add(g, kind, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, row = 0) {
    const m = new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(1,1,1)); g.applyMatrix4(m); const { position: p, normal: n, uv } = g.attributes, o = P.length/3;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i),p.getY(i),p.getZ(i)); N.push(n.getX(i),n.getY(i),n.getZ(i)); T.push(.1+.75*uv.getX(i),(row%6+.12+.8*uv.getY(i))*.0665); C.push(...col); K.push(kind); }
    const ix = g.index ? [...g.index.array] : [...Array(p.count).keys()]; for (const i of ix) I.push(o+i); return this; },
  mesh(mat) { const g = new THREE.BufferGeometry(), f = (k,a,n) => g.setAttribute(k,new THREE.Float32BufferAttribute(a,n)); f('position',P,3); f('normal',N,3); f('uv',T,2); f('aCol',C,3); f('aKind',K,1); g.setIndex(I); return new THREE.Mesh(g,mat); } };
}
const box = (w, h, d) => new THREE.BoxGeometry(w,h,d), rod = (r, h, n = 10, q = r) => new THREE.CylinderGeometry(q,r,h,n), ring = (r, t, n = 18, a = 6.2832) => new THREE.TorusGeometry(r,t,6,n,a);

export function buildChest(at, turn, keyAt) {
  const group = new THREE.Group(), u = { uMap: { value: null }, uOpen: { value: 0 }, uMid: { value: V() }, uTouch: { value: 0 } };
  modelMap('ship-hull',true).then(t => { u.uMap.value = t; }).catch(e => console.warn(e));
  const mat = material({ side: THREE.DoubleSide, uniforms: u, vertex: `attribute vec3 aCol; attribute float aKind; varying vec3 vW,vN,vC,vL; varying vec2 vUv; varying float vK; void main() { vUv = uv; vC = aCol; vK = aKind; vL = position; vN = mat3(modelMatrix)*normal; vec4 o = modelMatrix*vec4(position,1.); vW = o.xyz; gl_Position = projectionMatrix*viewMatrix*o; }`,
    fragment: `uniform sampler2D uMap; uniform vec3 uMid; uniform float uOpen,uTouch; varying vec3 vW,vN,vC,vL; varying vec2 vUv; varying float vK; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V) < 0.) N = -N; vec4 v = vol(vW);
      float metal = step(.5,vK)*step(vK,1.5), gem = step(1.5,vK), worn = texture2D(uDetail,vL.xy*1.7+vL.z).r; vec3 wood = pow(texture2D(uMap,vUv).rgb,vec3(1.1))*1.15, alb = vK < .5 ? wood : vC*(metal > .5 ? .45+.65*worn : 1.);
      vec3 S = sunLight(vW,v.a,.06+.7*max(dot(N,uSunDir),0.)), T = torch(vW,N), L = v.rgb*(1.15+.75*N.y) + S + T*2.2; vec3 m = uMid-vW; float near = exp(-dot(m,m)*2.6)*uOpen; L += vec3(1.35,.85,.36)*near;
      float sheen = pow(1.-abs(dot(N,V)),3.), spark = pow(max(dot(reflect(-V,N),normalize(vec3(.3,.9,.25))),0.),18.); vec3 c = alb*L + (metal*vC*1.3+gem*.45)*spark*(v.rgb*1.6+T+near) + sheen*v.rgb*(.2+.5*gem);
      c += gem*vC*(.10+uOpen*(.10+uTouch*.9+.07*sin(uTime*1.7+vL.x*23.))); gl_FragColor = vec4(finish(applyWater(c,vW)),1.); }` });
  // ---------- the chest ----------
  const body = heap(), cap = heap(), gold = heap(); let n = 0; const plank = (h, w, t, d, ...at) => h.add(box(w,t,d),WOOD,[1,1,1],...at,n++);
  for (let i = 0; i < 3; i++) for (const s of [-1,1]) { plank(body,W,H/3-.008,.05,0,H*(i+.5)/3,s*(R-.025),0,0,0); body.add(box(D-.1,H/3-.008,.05),WOOD,[1,1,1],s*(W/2-.025),H*(i+.5)/3,0,0,Math.PI/2,0,n++); }
  plank(body,W,.05,D,0,.02,0,0,0,0); const SEG = 7; for (let i = 0; i < SEG; i++) { const a = Math.PI*(i+.5)/SEG; plank(cap,W,.045,2*R*Math.sin(Math.PI/SEG/2)+.006,0,Math.sin(a)*(R-.03)*.86,R-Math.cos(a)*(R-.03),-(Math.PI/2-a)*-1,0,0); }
  for (const s of [-1,1]) { const e = new THREE.CircleGeometry(R-.02,18,0,Math.PI); e.scale(1,.86,1); cap.add(e,WOOD,[1,1,1],s*(W/2-.03),0,R,0,Math.PI/2,0,n++); }
  const band = (x, w) => { for (const s of [-1,1]) body.add(box(w,H+.01,.02),METAL,GOLD,x,H/2,s*(R+.006)); const b = new THREE.CylinderGeometry(R+.038,R+.038,w,20,1,true,0,Math.PI); b.scale(.86,1,1); b.rotateZ(Math.PI/2); cap.add(b,METAL,GOLD,x,0,R); for (const s of [-1,1]) for (const y of [.1,.4]) body.add(new THREE.SphereGeometry(.017,6,4),METAL,GOLD,x,y,s*(R+.018)); };
  band(-W/2+.05,.1); band(W/2-.05,.1); band(-.3,.075); band(.3,.075);
  for (const s of [-1,1]) { body.add(box(W+.02,.05,.025),METAL,GOLD,0,.03,s*(R+.008)); body.add(box(W+.02,.045,.025),METAL,GOLD,0,H-.02,s*(R+.008)); body.add(box(.025,.045,D),METAL,GOLD,s*(W/2+.006),H-.02,0); cap.add(box(W+.02,.045,.03),METAL,GOLD,0,.024,R+s*(R-.004)); body.add(ring(.085,.014),METAL,GOLD,s*(W/2+.03),H*.5,0,0,Math.PI/2,0); body.add(box(.03,.05,.07),METAL,GOLD,s*(W/2+.01),H*.5+.085,0); }
  body.add(box(.2,.2,.03),METAL,GOLD,0,H-.14,R+.02); body.add(rod(.026,.012,12),METAL,DARK,0,H-.125,R+.037,Math.PI/2); body.add(box(.02,.06,.012),METAL,DARK,0,H-.16,R+.037); cap.add(box(.11,.12,.03),METAL,GOLD,0,.02,D+.022);
  // ---------- what is in it: coins, pearls, jewels and a crown ----------
  let s = 11; const rnd = () => (s = s*16807%2147483647)/2147483647, top = (x, z) => .34+.19*Math.max(0,1-(x/.62)**2)*Math.max(0,1-(z/.36)**2), GEMS = [[1,.10,.22],[.10,.85,.42],[.16,.42,1],[.72,.25,1],[1,.5,.12],[.2,.9,1]];
  { const g = new THREE.PlaneGeometry(W-.1,D-.1,14,9).rotateX(-Math.PI/2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i,top(p.getX(i),p.getZ(i))-.02); g.computeVertexNormals(); gold.add(g,METAL,[.5,.26,.05]); }
  for (let i = 0; i < 150; i++) { const x = (rnd()-.5)*(W-.16), z = (rnd()-.5)*(D-.16); gold.add(rod(.042,.010,9),METAL,[.72,.38+.08*rnd(),.07+.06*rnd()],x,top(x,z)+rnd()*.015,z,(rnd()-.5)*1.1,rnd()*6,(rnd()-.5)*1.1); }
  for (let i = 0; i < 14; i++) { const x = (rnd()-.5)*(W-.3), z = (rnd()-.35)*(D-.3); gold.add(new THREE.OctahedronGeometry(.045+.025*rnd()),GEM,GEMS[i%6],x,top(x,z)+.03,z,rnd()*3,rnd()*3); }
  for (let i = 0; i < 16; i++) { const a = i/15, x = -.48+a*.42, z = .19+.08*Math.sin(a*7); gold.add(new THREE.SphereGeometry(.022,10,7),GEM,[.95,.9,.82],x,top(x,z)+.03,z); }
  const jewel = heap().add(new THREE.CylinderGeometry(.155,.14,.09,24,1,true),METAL,GOLD); for (let i = 0; i < 8; i++) { const a = i/8*6.2832, x = Math.sin(a)*.155, z = Math.cos(a)*.155; jewel.add(new THREE.ConeGeometry(.035,.11,4),METAL,GOLD,x,.095,z,0,a).add(new THREE.SphereGeometry(.016,8,6),GEM,[.95,.9,.82],x,.16,z).add(new THREE.OctahedronGeometry(.02),GEM,GEMS[i%3],x*1.04,0,z*1.04); }      // the crown is a thing of its own, to be taken and worn (src/crown.js)
  const base = body.mesh(mat), lid = cap.mesh(mat), hoard = gold.mesh(mat), chest = new THREE.Group(); lid.position.set(0,H,-R); chest.add(base,lid,hoard); hoard.visible = false; chest.position.copy(at); chest.quaternion.copy(turn); chest.updateMatrixWorld(true); group.add(chest);
  const crown = { mesh: jewel.mesh(mat.clone()), rest: { at: V(.12,top(.12,0)+.08,0).applyMatrix4(chest.matrixWorld), turn: turn.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),.12)) } }; Object.assign(crown.mesh.material.uniforms,U,u,{ uOpen: { value: .9 }, uMid: { value: crown.mesh.position } }); crown.mesh.visible = false;
  const mid = u.uMid.value.set(0,H+.12,0).applyMatrix4(chest.matrixWorld).clone(), lock = V(0,H-.125,R+.05).applyMatrix4(chest.matrixWorld), back = chest.matrixWorld.clone().invert(), q = V();
  // ---------- the key: its bit points down, its ring is a shell's fan ----------
  const key = heap().add(ring(.062,.014),METAL,GOLD,0,.17,0).add(rod(.013,.25),METAL,GOLD,0,-.015,0).add(rod(.022,.02),METAL,GOLD,0,.095,0).add(rod(.02,.015),METAL,GOLD,0,.055,0).add(box(.075,.022,.014),METAL,GOLD,.04,-.10,0).add(box(.055,.022,.014),METAL,GOLD,.032,-.062,0).add(box(.018,.05,.014),METAL,GOLD,.07,-.088,0).add(new THREE.OctahedronGeometry(.03),GEM,[.2,.9,1],0,.17,0).mesh(mat.clone());
  Object.assign(key.material.uniforms,u,{ uOpen: { value: .9 }, uMid: { value: key.position } }); key.visible = false; group.add(key);
  // a soft star of light, for the key where it hangs and for the chest as it opens
  const gu = { uA: { value: 0 } }, star = new THREE.Mesh(new THREE.PlaneGeometry(2,2),material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: gu, vertex: `varying vec2 vU; void main() { vU = position.xy; vec4 v = viewMatrix*vec4(modelMatrix[3].xyz,1.); v.xy += position.xy*length(modelMatrix[0].xyz); gl_Position = projectionMatrix*v; }`,
    fragment: `uniform float uA; varying vec2 vU; void main() { float r = length(vU), a = atan(vU.y,vU.x), e = smoothstep(1.,.2,r), k = exp(-r*6.)*1.1 + (.5+.5*sin(a*6.+uTime*.5))*(.5+.5*sin(a*10.-uTime*.35))*exp(-r*2.6)*.55; gl_FragColor = vec4(vec3(1.,.68,.25)*k*e*uA,1.); }` })); star.renderOrder = 26; star.frustumCulled = false; star.visible = false; group.add(star);

  let t = 0, has = false, open = false, going = -1, shown = 0, quiet = 0, wait = 0; const from = V(), ease = x => x*x*(3-2*x), turnQ = new THREE.Quaternion();
  function set(k, o) { has = k || o; open = o; going = -1; shown = 0; lid.rotation.x = o ? -1.9 : 0; u.uOpen.value = o ? 1 : 0; hoard.visible = o; key.visible = false; key.scale.setScalar(1); }
  // woken: the ship's glow has reached the bow. hold: where the lantern hangs, if it is carried
  function update(dt, head, hands, woken, hold, on) {
    t += dt; quiet -= dt; group.visible = true; u.uTouch.value *= Math.exp(-dt*1.2); gu.uA.value *= Math.exp(-dt*.8); const d = head.distanceTo(mid), touch = r => hands.some(h => h.distanceTo(mid) < r) || (!hands.length && d < 1.9);
    if (!has) { shown += ((woken ? 1 : 0)-shown)*Math.min(1,dt*.9); key.visible = shown > .02; if (key.visible) { key.position.copy(keyAt); key.position.y += Math.sin(t*.9)*.05; key.rotation.set(0,t*.7,.25*Math.sin(t*.6)); key.scale.setScalar(1.5*shown); star.position.copy(key.position); star.scale.setScalar(.75); gu.uA.value = shown*(.8+.25*Math.sin(t*1.9));
        if (shown > .6 && (head.distanceTo(keyAt) < 1.3 || hands.some(h => h.distanceTo(keyAt) < .4))) { has = true; on.key(keyAt); } } }
    else if (!open && going < 0) { key.visible = !!hold; if (hold) { key.position.copy(hold); key.position.x += .1; key.position.y -= .02; key.rotation.set(0,.6,.15*Math.sin(t*2)); key.scale.setScalar(.55); } }
    if (!open && going < 0 && touch(.8)) { if (has) { going = 0; from.copy(hold ?? hands[0] ?? head); on.turns(); } else if (quiet < 0) { quiet = 9; wait = .6; on.locked(woken); } }
    if (wait > 0) { wait -= dt; lid.rotation.x = -.05*Math.max(0,Math.sin(wait*21))*Math.max(0,wait); }
    if (going >= 0) { going += dt; const a = ease(Math.min(1,going/1.1)), b = ease(Math.min(1,Math.max(0,(going-1.2)/.7))), c = ease(Math.min(1,Math.max(0,(going-2)/3))); key.visible = going < 5; key.scale.setScalar(.55+.15*a); key.position.lerpVectors(from,lock,a).addScaledVector(q.set(0,0,1).applyQuaternion(turn),.10*a);
      turnQ.setFromAxisAngle(q.set(1,0,0),Math.PI/2); key.quaternion.copy(turn).multiply(new THREE.Quaternion().setFromAxisAngle(q.set(0,0,1),b*Math.PI/2)).multiply(turnQ); hoard.visible = c > 0; lid.rotation.x = -1.9*c; u.uOpen.value = c;
      if (c > 0) { star.position.copy(mid); star.scale.setScalar(2.2); gu.uA.value = Math.sin(Math.min(1,c)*Math.PI)*1.3+.25*c; } if (going > 2 && going-dt <= 2) on.opens(mid); if (going > 5.2) { going = -1; open = true; on.open(); } }
    if (open) { key.visible = false; star.position.copy(mid); star.scale.setScalar(1.6); gu.uA.value = Math.max(gu.uA.value,.16+.05*Math.sin(t)); if (quiet < 0 && touch(.6)) { quiet = 2.5; u.uTouch.value = 1; gu.uA.value = .7; on.jewels(mid); } }
    star.visible = gu.uA.value > .02; const far = d > 45; chest.visible = !far;
  }
  // how far from its wood, for the diver: the eyes may come close enough to look in
  const far = (x, y, z) => { if (Math.abs(x-at.x) > 3 || Math.abs(z-at.z) > 3) return 9; q.set(x,y,z).applyMatrix4(back); return Math.hypot(Math.max(0,Math.abs(q.x)-W/2),Math.max(0,Math.abs(q.y-.4)-.42),Math.max(0,Math.abs(q.z)-R))+.25; };
  return { group, set, update, far, mid, key, keyAt, crown, get lifting() { return hoard.visible && chest.visible; }, get open() { return open; }, get has() { return has; } };
}
