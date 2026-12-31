// Swimming with bare hands: an open palm pushes water, and you go the other way. No button and no gesture to learn.
// The hand works like a paddle. Flat against the water it pushes; edge-on, as a fist, or while pinching it slips through. So reaching out, pointing,
// waving and bringing the arms forward again do nothing, and a push needs a few centimetres before it takes hold.
// A trial, only on the test site at ?hands. Two ways to steer: 'palms' (away from the push, helped towards where you look) and 'eyes' (always where you look).
import * as THREE from 'three';

export const TRIAL = /[?&]hands\b/.test(location.search) && /(^|\.)github\.io$|^localhost$/.test(location.hostname);
export const WAYS = ['palms','eyes','off'], NAMES = { palms: 'Hands steer', eyes: 'Eyes steer', off: 'Off' };
const GAIN = 2.6, TOP = 2.6, GLIDE = 3;             // speed gained per metre pushed, by each hand; the fastest that strokes take you; how long a stroke counts as recent
const V = () => new THREE.Vector3(), ease = THREE.MathUtils.smoothstep, FINGERS = ['middle','ring','pinky'];

export class Strokes {
  constructor() { let way = null; try { way = localStorage.getItem('strokes'); } catch { /* private browsing */ } Object.assign(this, { way: WAYS.includes(way) ? way : 'palms', count: 0, since: 99, lead: 0, busy: false, cam: V(), look: V(), due: V(), hands: [0,1].map(() => ({ last: V(), v: V(), new: 3, caught: 0, idle: 0, told: false })) }); }
  next() { this.way = WAYS[(WAYS.indexOf(this.way)+1)%WAYS.length]; this.due.set(0,0,0); try { localStorage.setItem('strokes',this.way); } catch { /* not saved */ } }
  get gliding() { return this.since < GLIDE; }
  // The middle of the palm, which way it faces (both in the headset's own space) and how open the hand is, 0 to 1. False when the cameras can't see it.
  read(h, mid, palm) {
    const J = h.hand.joints, wrist = J.wrist, at = n => J[n]?.position; if (!h.hand.visible || !wrist?.visible || !J['index-finger-phalanx-proximal'] || !J['pinky-finger-tip'] || !J['thumb-tip']) return false;
    const w = wrist.position, a = V().subVectors(at('index-finger-phalanx-proximal'),w), b = V().subVectors(at('pinky-finger-phalanx-proximal'),w); palm.crossVectors(a,b).normalize(); if (h.src.handedness === 'left') palm.negate(); mid.copy(a).add(b).multiplyScalar(.35).add(w);
    let open = 0; for (const f of FINGERS) { const k = at(f+'-finger-phalanx-proximal'), m = at(f+'-finger-phalanx-intermediate'), d = at(f+'-finger-phalanx-distal'), e = at(f+'-finger-tip'); open += k.distanceTo(e)/(k.distanceTo(m)+m.distanceTo(d)+d.distanceTo(e)+1e-6)/3; }      // 1: straight fingers, about .5: a fist
    this.open = ease(open,.72,.88)*ease(at('thumb-tip').distanceTo(at('index-finger-tip')),.022,.04); return true;
  }
  // Adds this frame's push to the diver's speed. drifting: riding a current or the manta, which only a firm push ahead with both hands ends. True once a push has taken hold.
  update(dt, hands, cam, rig, fwd, vel, drifting) {
    const step = Math.max(dt,.004), mid = V(), palm = V(), v = V(), turned = V(), total = V(), look = V().set(0,0,-1).applyQuaternion(cam.quaternion), yaw = (Math.atan2(-look.x,-look.z)-Math.atan2(-this.look.x,-this.look.z)), spin = Math.atan2(Math.sin(yaw),Math.cos(yaw))/step; this.look.copy(look);
    let both = 0, any = false; this.since += dt;
    hands.forEach((h,i) => { const s = this.hands[i], drop = () => { s.caught = 0; s.told = false; };
      if (!h.src?.hand || !this.read(h,mid,palm)) { s.new = 3; drop(); return; }
      mid.sub(cam.position); v.subVectors(mid,s.last).divideScalar(step); s.last.copy(mid); if (s.new > 0 || v.length() > 5) { s.new = Math.max(0,s.new-1); s.v.set(0,0,0); drop(); return; }      // just seen again, or a jump in the tracking: no push from that
      turned.set(v.x-spin*mid.z,v.y,v.z+spin*mid.x); if (turned.lengthSq() < v.lengthSq()) v.copy(turned);      // hands carried round as you turn your body push nothing
      s.v.lerp(v,1-Math.exp(-dt*20)); const speed = s.v.length(), flat = s.v.dot(palm), under = h.world.y < 0 ? 1 : 0;
      const hold = this.way === 'off' || this.busy || h.select || h.reading ? 0 : this.open*under*ease(flat,.18,.45)*ease(flat/(speed+1e-6),.4,.75);
      if (hold > .1) { s.caught += flat*dt; s.idle = 0; } else if ((s.idle += dt) > .12) drop();
      const k = hold*ease(s.caught,.05,.16); if (s.caught > .15) both++; if (k > .2) { any = true; if (!s.told && s.caught > .15) { s.told = true; this.count++; } }
      total.addScaledVector(palm.addScaledVector(s.v,1/(speed+1e-6)).normalize(),-flat*dt*GAIN*k); });
    const size = total.applyQuaternion(rig.quaternion).length(), along = total.dot(fwd), back = along < -.3*size;
    if (both < 2 && !back) total.multiplyScalar(ease(along/(size+1e-6),.3,.7));      // one hand alone only swims ahead: raising it or lowering it is not a stroke
    if (drifting && (both < 2 || back)) { this.due.set(0,0,0); any = false; } if (total.lengthSq() < 1e-10) any = false; if (any) this.since = 0; this.lead += ((this.gliding ? 1 : 0)-this.lead)*Math.min(1,dt*3); if (drifting && !any) return false;
    if (size > 1e-6) {
      if (this.way === 'eyes' && !back) total.copy(fwd).multiplyScalar(size*(.4+.6*ease(along/size,0,.6))); else if (!back) { const side = V().copy(total).addScaledVector(fwd,-along); total.addScaledVector(side,-.65*ease(along/size,.3,.7)); }      // a stroke that mostly goes your way goes a little more your way
      else total.copy(fwd).multiplyScalar(-Math.min(-along,Math.max(0,vel.dot(fwd)+this.due.dot(fwd))));      // palms pushed ahead slow you down, and never send you backwards
      this.due.add(total); }
    const now = V().copy(this.due).multiplyScalar(1-Math.exp(-dt*9)); this.due.sub(now); const was = vel.length(); vel.add(now); if (vel.length() > Math.max(was,TOP)) vel.setLength(Math.max(was,TOP));      // spread over a moment, so a stroke starts softly
    return any;
  }
}
