import * as THREE from 'three';
import { ROUTE, GRID, CAVES, SECRET, openAir } from './world.js';

const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0,1,0), dz = v => Math.abs(v) < .15 ? 0 : v;
// The water slide: a current that only runs inside its own tunnel, easing in at the top and out at the end.
const SLIDE = { speed: 3.6, ease: 5 };
function slideFlow(head, out) {
  out.set(0,0,0); const S = SECRET.slide; let best = 1e9, run = 0, total = 0, at = 0, r = 0, k = 0; const c = V(), a = V(), b = V(), d = V();
  for (let i = 0; i+1 < S.length; i++) { a.set(...S[i]); b.set(...S[i+1]); d.subVectors(b,a); const l = d.length(), t = THREE.MathUtils.clamp(head.clone().sub(a).dot(d)/(l*l),0,1), q = a.addScaledVector(d,t), m = q.distanceTo(head); if (m < best) { best = m; c.copy(q); at = run+t*l; r = S[i][3]; k = i+t; } run += l; } total = run;
  if (best > r+.4) return out; const p = j => { const i = Math.min(S.length-2,Math.floor(j)), f = Math.min(1,j-i); return V().set(...S[i]).lerp(b.set(...S[i+1]),f); };
  const power = THREE.MathUtils.smoothstep(at,.5,SLIDE.ease+.5)*THREE.MathUtils.smoothstep(total-at,0,SLIDE.ease);
  out.subVectors(p(Math.min(S.length-1,k+.35)),p(Math.max(0,k-.15))).normalize().multiplyScalar(SLIDE.speed*power).addScaledVector(c.sub(head),.9*power); return out;      // looks a little ahead, so bends are smooth, and keeps you off the walls
}
export class Player {
  constructor(renderer, scene, camera, sdf) {
    Object.assign(this, { renderer, camera, sdf, vel: V(), flow: V(), head: new THREE.Vector3(0,-7,11), yaw: 0, pitch: -.05, keys: {}, stick: { x: 0, y: 0 }, drift: false, torch: true, artificial: 0, on: {}, snapReady: true, buttons: {}, turnRate: 0, settle: 0, turnMax: 1.22, ashore: false, land: null, aim: null, hop: null, blink: 0, stood: 0, wading: false, leaning: 0, warned: false, snap: localStorage.getItem('turn') === 'snap' });
    this.swift = 1;                                   // a mermaid swims faster (src/crown.js)
    this.strokes = 0;                                 // pulls through the water with the grip held, this visit
    this.rig = new THREE.Group(); this.rig.add(camera); scene.add(this.rig); camera.rotation.order = this.rig.rotation.order = 'YXZ';   // so rotation.y is the whole turn, not just up to 90 degrees either way
   
    this.curve = new THREE.CatmullRomCurve3(ROUTE.map(p => new THREE.Vector3(p[0],p[1],p[2])), true, 'centripetal'); this.curve.arcLengthDivisions = 600; this.len = this.curve.getLength(); this.u = 0;
    this.hands = [0,1].map(i => { const c = renderer.xr.getController(i), g = renderer.xr.getControllerGrip(i), h = renderer.xr.getHand(i), s = { ray: c, grip: g, hand: h, select: false, squeeze: false, last: V(), vel: V(), src: null, world: V(), speed: 0 }; this.rig.add(c, g, h);
      c.addEventListener('connected', e => { s.src = e.data; s.fresh = true; this.on.connected?.(s); }); c.addEventListener('disconnected', () => { s.src = null; s.select = s.squeeze = false; });
      for (const k of ['select','squeeze']) { c.addEventListener(k+'start', () => { s[k] = true; }); c.addEventListener(k+'end', () => { s[k] = false; }); } return s; });
    renderer.xr.addEventListener('sessionstart', () => { this.place = true; this.rig.rotation.y = this.yaw; this.watchRecentre(); }); renderer.xr.addEventListener('sessionend', () => { this.yaw = this.rig.rotation.y; this.rig.rotation.y = 0; this.pitch = 0; });
    const el = renderer.domElement; let drag = null, finger = null;
    addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey) return; this.keys[e.code] = true; const f = { KeyF: 'torch', KeyT: 'drift', KeyM: 'mute', KeyB: 'book', KeyN: 'summon', KeyL: 'look' }[e.code]; if (f) this.on[f]?.(); if (/^(Space|Arrow)/.test(e.code) && this.active) e.preventDefault(); });
    addEventListener('keyup', e => { this.keys[e.code] = false; }); addEventListener('blur', () => { this.keys = {}; });
    el.addEventListener('pointerdown', e => { if (drag) return; finger = e.pointerId; drag = [e.clientX,e.clientY]; el.setPointerCapture(e.pointerId); this.looking = true; }); for (const n of ['pointerup','pointercancel']) el.addEventListener(n, e => { if (e.pointerId !== finger) return; drag = null; this.looking = false; });
    el.addEventListener('pointermove', e => { if (!drag || e.pointerId !== finger) return; this.yaw += (e.clientX-drag[0])*.0035; this.pitch = THREE.MathUtils.clamp(this.pitch+(e.clientY-drag[1])*.0035,-1.5,1.5); drag = [e.clientX,e.clientY]; });
  }
  setDrift(on, ride = false) { this.drift = on; this.ride = on && ride; if (!on) return; let b = 1e9; for (let i = 0; i < 400; i++) { const d = this.curve.getPointAt(i/400).distanceTo(this.head); if (d < b) { b = d; this.u = i/400; } } }
  watchRecentre() { this.renderer.xr.getReferenceSpace()?.addEventListener('reset', () => { this.place = this.recentred = true; this.settle = 3; }); }   // recentring the headset turns the view but never moves the diver (the camera hears of it a frame late, so hold on for three)
  adopt() {                                           // join a VR session that began before the diver was built: pick up the controllers already in hand
    this.rig.rotation.y = this.yaw = 0; this.watchRecentre(); for (const h of this.hands) { const src = h.ray.userData.src; if (src && !h.src) { h.src = src; h.fresh = true; this.on.connected?.(h); } } }
  // On land (src/tree.js): the eyes keep their height above the ground, so kneeling and standing up still work. A trigger or a pinch shows a ring on the ground, and letting go steps there.
  aimAt(h) {
    const from = h.world, d = V().set(0,0,-1).applyQuaternion(h.ray.getWorldQuaternion(new THREE.Quaternion())), to = from.clone(); let hit = false; for (let i = 0; i < 90 && !hit; i++) { to.addScaledVector(d,.1); hit = to.y < Math.max(0,this.land.height(to.x,to.z)); }
    const ground = this.land.height(to.x,to.z), wet = ground < this.land.DRY, ok = hit && this.land.near(to) && this.land.free(to.x,to.z); if (wet && ok) this.land.deep(to); to.y = Math.max(0,ground); return { from: from.clone(), to, ok, wet };
  }
  // true while walking: keeps the eyes above the ground, out of the trunk and inside the clearing
  // At the water's edge you stop, so that reaching for something can't tip you in, and leaning out keeps your height. Walk on towards the water for a moment, and you wade in.
  onLand(dt, xr, want) {
    const L = this.land, p = this.head, was = this.ashore; this.ashore = !!L && (was || p.y > 0) && L.near(p) && L.height(p.x,p.z) > (was ? this.wading ? -1.34 : -9 : -1.2); if (!this.ashore) return false;
    if (!was) { this.wading = true; this.stood = this.camera.position.y; if (this.drift) { this.drift = this.ride = false; this.on.driftEnd?.(); } }
    let [r,edge,ox,oz] = L.bank(p); if (r > edge+.25) { this.wading = false; } const into = -(want.x*ox+want.z*oz);
    if (this.wading) this.leaning = 0; else { if (r < edge+.04 && into > .6) { this.leaning += dt; if (this.leaning > .35 && !this.warned) { this.warned = true; this.on.edge?.(); } if (this.leaning > 1.6) { this.wading = true; this.leaning = 0; } } else this.leaning = Math.max(0,this.leaning-dt*3);
      if (!this.wading && r < edge) { const back = this.vel.x*ox+this.vel.z*oz; if (back < 0) { p.x -= ox*back*dt; p.z -= oz*back*dt; this.vel.x -= ox*back; this.vel.z -= oz*back; } r = L.bank(p)[0]; if (r < edge-.6) { p.x += ox*(edge-.6-r); p.z += oz*(edge-.6-r); } } }
    L.keep(p); const to = Math.max(.36,Math.max(this.wading ? -9 : L.DRY,L.height(p.x,p.z))+1.6)+(xr ? this.camera.position.y-this.stood : 0); p.y += THREE.MathUtils.clamp((to-p.y)*Math.min(1,dt*6),-dt*1.6,dt*1.6); return true;
  }
  get source() { return Object.fromEntries(this.hands.filter(h => h.src).map(h => [h.src.handedness, h])); }
  update(dt, t) {
    const xr = this.renderer.xr.isPresenting, cam = this.camera, rig = this.rig, want = V(), q = new THREE.Quaternion(), fwd = V(), right = V();
    rig.updateMatrixWorld(true);
    if (xr) {
      const local = cam.position.clone().applyQuaternion(rig.quaternion);
      if (this.place) { rig.position.copy(this.head).sub(local); if (cam.position.lengthSq() > 1e-6 && --this.settle < 0) this.place = false; }
      this.head.copy(rig.position).add(local); q.copy(rig.quaternion).multiply(cam.quaternion);
    } else { cam.position.set(0,0,0); cam.rotation.set(this.pitch, this.yaw, 0); q.setFromEuler(cam.rotation); }
    fwd.set(0,0,-1).applyQuaternion(q); right.set(1,0,0).applyQuaternion(q); const before = this.head.clone(), walk = [0,0], dry = this.ashore; let turn = 0, steer = 0, input = false, aiming = null; if (this.place) { this.stood = cam.position.y; this.hop = null; this.blink = 0; if (this.head.y < 0) this.ashore = false; }
    if (xr) for (const h of this.hands) if (h.src) {
      const lp = h.ray.position; if (h.fresh) { h.last.copy(lp); h.fresh = false; } h.vel.subVectors(lp,h.last).divideScalar(Math.max(dt,.004)); h.last.copy(lp); if (h.vel.length() > 6) h.vel.set(0,0,0); h.speed += (h.vel.length()-h.speed)*Math.min(1,dt*6); h.ray.getWorldPosition(h.world);
      const gp = h.src.gamepad, ax = gp?.axes || [], x = dz(ax[2] || 0), y = dz(ax[3] || 0), left = h.src.handedness === 'left';
      if (!h.src.hand) {
        if (left) { want.addScaledVector(fwd,-y*2.4).addScaledVector(right,x*1.8); walk[0] -= y; walk[1] += x; }
        else { want.y -= y*1.6; if (!this.snap) steer = -Math.sign(x)*Math.max(0,(Math.abs(x)-.15)/.85)**1.9; else if (Math.abs(x) > .65 && this.snapReady) { turn = -Math.sign(x)*Math.PI/6; this.snapReady = false; } else if (Math.abs(x) < .3) this.snapReady = true; }
        for (const [b,name] of [[4, left?'mute':'drift'],[5, left?'recentre':'torch'],[3, left?'book':'turnStyle'],[7, left && 'menu']]) { const k = (left?'l':'r')+b, p = !!gp?.buttons[b]?.pressed; if (p && !this.buttons[k]) this.on[name]?.(name === 'menu' ? 'the menu button' : undefined); this.buttons[k] = p; }
      } else {                                       // Meta's thumb gestures, the same on both hands: a swipe along the index finger turns a step, a tap is up to the game. Not while pinching or just after, when the thumb is on its way
        h.pinched = h.select ? .35 : Math.max(0,(h.pinched ?? 0)-dt);
        for (const [b,name] of [[5,'left'],[6,'right'],[9,'tap']]) { const k = h.src.handedness+name, p = !!gp?.buttons[b]?.pressed; if (p && !this.buttons[k] && !h.pinched) { if (name === 'tap') this.on.tap?.(); else { turn = name === 'left' ? Math.PI/6 : -Math.PI/6; this.on.swipe?.(name); } } this.buttons[k] = p; } }
      if (h.src.hand && left) { const p = !!gp?.buttons[4]?.pressed; if (p && !this.buttons.palm) this.on.menu?.('a palm pinch'); this.buttons.palm = p; }   // the palm-up pinch, which the Quest browser reports as the hand's menu button
      if (dry) { if (h.select && !this.aim && this.land.reach(h.world)) h.held = true; if (h.select && !h.reading && !h.held) aiming = h; if (!h.select) { if (this.aim?.by === h && this.aim.ok && !this.hop) this.hop = { to: this.aim.to, t: 0, wet: this.aim.wet }; h.held = false; } } else h.held = h.select;      // one already pressed on the way out of the water doesn't count
      if (h.select && !h.reading && !dry) want.add(V().set(0,0,-1).applyQuaternion(h.ray.getWorldQuaternion(new THREE.Quaternion())).multiplyScalar(2.9));      // glide where you point
      if (h.squeeze && !dry && !h.carries) { const pull = h.vel.clone().applyQuaternion(rig.quaternion); this.vel.addScaledVector(pull,-Math.min(1,dt*3.4)*.85*this.swift); input = true;      // swim stroke
        const s = h.vel.length(); if (s < .25) h.pulled = 0; else { const was = h.pulled ?? 0; h.pulled = was+s*dt; if (was < .08 && h.pulled >= .08) { this.strokes++; gp?.hapticActuators?.[0]?.pulse?.(Math.min(.45,.12+s*.15),70); } } }      // a small buzz as the hand catches the water, stronger for a quick pull
      else h.pulled = 0;
    } else { h.world.set(0,-999,0); h.speed = 0; }
    else { const k = this.keys, a = (p,n) => (k[p]?1:0)-(k[n]?1:0), s = k.ShiftLeft ? 5.5 : 2.8; if (this.active) { want.addScaledVector(fwd,(a('KeyW','KeyS')||a('ArrowUp','ArrowDown'))*s).addScaledVector(right,(a('KeyD','KeyA')||a('ArrowRight','ArrowLeft'))*s); want.y += a('Space','KeyC')*s*.7 || a('KeyE','KeyQ')*s*.7; want.addScaledVector(fwd,-this.stick.y*2.8).addScaledVector(right,this.stick.x*2); walk[0] += (a('KeyW','KeyS')||a('ArrowUp','ArrowDown'))*(s > 3 ? 1.8 : 1)-this.stick.y; walk[1] += a('KeyD','KeyA')||a('ArrowRight','ArrowLeft')||this.stick.x; } }      // the stick: the thumb pad on a phone (src/touch.js)
    if (this.swift > 1 && !dry) { const l = want.length(); want.multiplyScalar(this.swift).clampLength(0,Math.max(l,4.2)); }      // never beyond 4.2 m/s on that account
    if (aiming) { const was = this.aim?.by === aiming ? this.aim : null, now = { ...this.aimAt(aiming), by: aiming }; now.held = now.wet && was?.wet ? was.held+dt : 0; if (now.wet && now.held < .8) now.ok = false; this.aim = now; } else this.aim = null;      // into the water only after holding the ring there for a moment
    if (dry) { want.set(0,0,0); const l = Math.hypot(fwd.x,fwd.z), f = l > .15 ? [fwd.x/l,fwd.z/l] : [-Math.sin(rig.rotation.y+cam.rotation.y),-Math.cos(rig.rotation.y+cam.rotation.y)], m = Math.max(1,Math.hypot(...walk)/1.8); want.set((f[0]*walk[0]-f[1]*walk[1])*1.5/m,0,(f[1]*walk[0]+f[0]*walk[1])*1.5/m); }
    if (want.lengthSq() > .02 || input) { if (this.drift) { this.drift = this.ride = false; this.on.driftEnd?.(); } }
    if (this.drift) { const tgt = this.curve.getPointAt(this.u), gap = tgt.distanceTo(this.head); if (gap < (this.ride ? 3.5 : 2.5) || this.vel.lengthSq() < .06) this.u = (this.u + dt*(this.ride ? 2.2 : 1.25)/this.len) % 1; want.subVectors(this.curve.getPointAt((this.u+(this.ride ? 3 : 2.2)/this.len)%1), this.head).clampLength(0,this.ride ? 2.3 : 1.35);      // held up against a crystal on the way back to the route: the goal moves on, which leads round it
      if (!xr && !this.looking) { const a = this.curve.getPointAt((this.u+7/this.len)%1).sub(this.head), y = Math.atan2(-a.x,-a.z)+.22*Math.sin(t*.13), p = Math.atan2(a.y,Math.hypot(a.x,a.z))*.6+.10*Math.sin(t*.17)+.03; let d = y-this.yaw; d = Math.atan2(Math.sin(d),Math.cos(d)); this.yaw += d*Math.min(1,dt*.7); this.pitch += (p-this.pitch)*Math.min(1,dt*.7); } }
    // steer like a small sub: the turn eases in, holds, and settles (top speed set per headset)
    this.turnRate += (steer*this.turnMax-this.turnRate)*Math.min(1,dt*(steer ? 4 : 6)); if (Math.abs(this.turnRate) < .002) this.turnRate = 0; if (xr) turn += this.turnRate*dt;
    if (turn) { rig.rotateOnWorldAxis(UP,turn); rig.position.copy(this.head).sub(cam.position.clone().applyQuaternion(rig.quaternion)); }
    if (dry) this.vel.lerp(want,Math.min(1,dt*7)).setY(0); else this.vel.lerp(want, want.lengthSq() > .02 ? Math.min(1,dt*2.2) : Math.min(1,dt*.75)); this.vel.clampLength(0,6);
    this.head.addScaledVector(this.vel,dt);
    if (CAVES) { this.flow.lerp(slideFlow(this.head,V()),Math.min(1,dt*2.5)); this.head.addScaledVector(this.flow,dt); }
    // rock, surface and the edge of the open sea
    if (this.hop) { const p = this.hop; p.t += dt; this.blink = THREE.MathUtils.clamp(Math.min(p.t,.34-p.t)/.12,0,1); if (p.to && p.t > .15) { this.head.x = p.to.x; this.head.z = p.to.z; this.head.y = Math.max(.36,this.land.height(p.to.x,p.to.z)+1.6+(xr ? cam.position.y-this.stood : 0)); this.vel.set(0,0,0); p.to = null; this.wading = !!p.wet; if (p.wet) { this.ashore = false; this.head.y = .36; } } if (p.t > .34) { this.hop = null; this.blink = 0; } }
    const R = .75, g = V(), swims = !this.onLand(dt,xr,want); if (swims) for (let i = 0; i < 4; i++) { const d = this.sdf.at(this.head); if (d >= R) break; this.sdf.grad(this.head,g); if (g.lengthSq() < 1e-6) break; g.normalize(); this.head.addScaledVector(g,Math.min(.4,R-d)); const vn = this.vel.dot(g); if (vn < 0) this.vel.addScaledVector(g,-vn); }
    this.limit?.(this.head,this.vel);                 // the free preview's way out, if there is one (src/preview.js)
    const cap = openAir(this.head.x, this.head.z) ? 1.6 : this.land?.near(this.head) ? .36 : -.45; if (swims && this.head.y > cap) { this.head.y = Math.max(cap, this.head.y-dt*2.5); this.vel.y = Math.min(0,this.vel.y); }
    if (swims && Math.abs(this.head.y) < .32) this.head.y += (Math.abs(this.vel.y) > .08 ? Math.sign(this.vel.y) : Math.sign(this.head.y || 1))*dt*1.1;   // never linger with the waterline across the eyes
    if (this.head.z > 93) this.vel.z -= (this.head.z-93)*dt*3; this.head.z = Math.min(this.head.z, 98);
    if (xr) rig.position.add(this.head.clone().sub(before)); else rig.position.copy(this.head);
    this.artificial += (Math.min(1,this.head.distanceTo(before)/Math.max(dt,.004)/3 + Math.abs(this.turnRate)*.7)-this.artificial)*Math.min(1,dt*4); this.fwd = fwd; this.quat = q; rig.updateMatrixWorld(true);
  }
}
