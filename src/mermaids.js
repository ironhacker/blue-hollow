// Mermaids: every so often one swims through, keeping a little below the diver, then fades into the blue.
// Each is posed for swimming: head +z, back +y, fin at -z. Their faces move: see faces.js.
import * as THREE from 'three';
import { modelMap } from './models.js';
import { faceGeo, faceMaterial, faceUniforms, buildManner } from './faces.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LOOKS = ['red', 'teal', 'silver', 'koi'], FILE = { red: 'copper', teal: 'tide', silver: 'pearl', koi: 'sunset' };      // the names in the creature book, and their files. The four older ones without moving faces (koi, red, silver, teal) are still in assets/, unused
export const TRIAL = /[?&]newmermaid\b/.test(location.search) && /(^|\.)github\.io$|^localhost$/.test(location.hostname);      // for looking at them, only on the test site: they come at once, again and again, and when called
export function buildMermaids(sdf, curve, bubble, solid = sdf) {
  // Her road: the swim route, dropped below the diver wherever there is room.
  const n = Math.round(curve.getLength()/4), P = []; for (let i = 0; i < n; i++) { const p = curve.getPointAt(i/n); p.y = Math.min(p.y,-1.8); const y0 = p.y; while (y0-p.y < 1.7) { p.y -= .1; if (sdf.at(p) < 1.15) { p.y += .1; break; } } P.push(p); }
  const Y = P.map(p => p.y); P.forEach((p,i) => { p.y = (Y[(i+n-1)%n]+2*Y[i]+Y[(i+1)%n])/4; sdf.push(p,.95); p.y = Math.min(p.y,-1.5); });
  const road = new THREE.CatmullRomCurve3(P, true, 'centripetal'); road.arcLengthDivisions = 600; const len = road.getLength();
  const u = { uShow: { value: 0 }, uBeat: { value: 0 }, uMap: { value: null }, ...faceUniforms() }, mesh = new THREE.Mesh(new THREE.BufferGeometry(), faceMaterial(u)), manner = buildManner(u, TRIAL);
  mesh.rotation.order = 'YXZ'; mesh.visible = false; mesh.frustumCulled = false;
  const a = V(), b = V(), c = V(), g = V(); let way = null, wayLen = 0, called = false, wait = TRIAL ? 8 : 180+Math.random()*120, trail = 0, s = 0, dir = 1, gone = 0, roll = 0, rollAt = 0, look = TRIAL ? 1 : Math.floor(Math.random()*LOOKS.length), ready = -1, busy = null, fresh = false, summoned = false, seen = 0, tryT = 0, tried = 0, peek = 0, turned = 0, missed = 0; const was = V(), vel = V(), ahead = V(), gazed = V();
  const nearest = head => { let k = 0, m = 1e9; for (let i = 0; i < n; i++) { const d = P[i].distanceToSquared(head); if (d < m) { m = d; k = i; } } return k/n*len; };
  const at = (x, o) => way ? way.getPointAt(Math.min(1,x/wayLen),o) : road.getPointAt((((x/len)%1)+1)%1, o);
  // Only one mermaid is in memory at a time; the next is fetched while nobody is about.
  function load(k) { return busy ??= (async () => { const id = 'mermaid-'+FILE[LOOKS[k]], [g, m] = await Promise.all([faceGeo(id), modelMap(id, true)]);
      mesh.geometry.dispose(); const old = u.uMap.value; old?.dispose(); old?.image?.close?.(); mesh.geometry = g; u.uMap.value = m; look = ready = k; fresh = true; })().catch(e => { console.warn(e); ready = -1; wait = 30; }).finally(() => { busy = null; }); }
  const next = () => load((look+1)%LOOKS.length);      // each in turn, so all can be met
  function start(head, from = 24, fwd) {     // she comes from wherever the diver is looking
    way = null; const s0 = nearest(head); dir = Math.random() < .5 ? 1 : -1; if (fwd) { at(s0+12,a).sub(head).normalize(); at(s0-12,b).sub(head).normalize(); dir = a.dot(fwd) > b.dot(fwd) ? -1 : 1; } s = s0-dir*from; gone = 0; roll = 0; rollAt = from-3+Math.random()*9; seen = 0; u.uShow.value = 0; fresh = false; manner.reset(); mesh.visible = true; }
  // Trial: called by the diver. She comes from in front, passes an arm's length or two away, and swims off to the side.
  function come(head, fwd) {
    const f0 = Math.atan2(fwd.x,fwd.z), clear = y => { let r = 1; for (; r < 9; r += .4) if (sdf.at(a.set(head.x+Math.sin(y)*r,head.y-.4,head.z+Math.cos(y)*r)) < .8) break; return r; };
    let y = f0, far = clear(f0); for (const t of [.5,-.5,1,-1,1.6,-1.6,2.3,-2.3,3.1]) { if (far > 6) break; const r = clear(f0+t); if (r > far+1) { far = r; y = f0+t; } } far = Math.max(3,Math.min(8,far-.6));
    const side = clear(y+1.9) > clear(y-1.9) ? 1 : -1, p = (z, x, h) => { const v = V(head.x+Math.sin(y)*z+Math.cos(y)*x*side, Math.min(head.y+h,-1.5), head.z+Math.cos(y)*z-Math.sin(y)*x*side); sdf.push(v,.9); return v; };
    way = new THREE.CatmullRomCurve3([p(far,-.8,-.5), p(far*.62,-.5,-.45), p(2.4,.3,-.45), p(1.4,2.6,-.5), p(-.6,5,-.7), p(-3,8.5,-1), p(-5,12,-1.4)], false, 'centripetal'); wayLen = way.getLength();
    summoned = true; begin(); }
  const begin = () => { dir = 1; s = 0; gone = 0; roll = 0; rollAt = 99; seen = 0; u.uShow.value = 0; fresh = false; manner.reset(); mesh.visible = true; };
  const open = (p, q, gap) => { g.subVectors(q,p); const L = g.length(); g.divideScalar(L || 1); for (let x = .6; x < L-gap; x += .7) if (solid.f(p.x+g.x*x,p.y+g.y*x,p.z+g.z*x) < 0) return false; return true; };
  // An ordinary visit: she comes in at the edge of the diver's view, crosses in front, a few metres off, and swims away into the blue. Only where there is room and nothing in between; says whether there was.
  const CROSS = [[10,-7.4,-.2],[7.6,-5.2,-.3],[5.4,-2.8,-.5],[4.2,0,-.6],[5,3.8,-.6],[7.5,7.4,-.8],[10.5,10.6,-1.1],[13,13.5,-1.4]];
  function cross(head, fwd) {
    const y0 = Math.atan2(fwd.x,fwd.z), flip = Math.random() < .5 ? 1 : -1; ahead.copy(vel).setY(vel.y*.5).clampLength(0,2);
    for (const turn of [0,.35,-.35,.7,-.7]) for (const side of [flip,-flip]) for (const k of vel.length() > .6 ? [.72,1] : [1,.72]) { const y = y0+turn, sn = Math.sin(y), cs = Math.cos(y); let t = 0, ok = true; const pts = [];
      CROSS.forEach(([z,x,h],i) => { if (i) t = Math.min(14, t+Math.hypot(z-CROSS[i-1][0],x-CROSS[i-1][1])*k/1.05); x *= side*k; z *= i > 1 && i < 5 ? Math.max(k,.85) : k;      // where the diver will be by then, if they swim on
        const v = V(head.x+ahead.x*t+sn*z+cs*x, Math.min(head.y+ahead.y*t+h,-1.5), head.z+ahead.z*t+cs*z-sn*x); solid.push(v,1.3); v.y = Math.min(v.y,-1.5); pts.push(v); });
      const c = new THREE.CatmullRomCurve3(pts,false,'centripetal'); for (let i = 0; i <= 28 && ok; i++) ok = solid.at(c.getPoint(i/28,a)) > 1.1; if (!ok) continue;
      b.copy(head).addScaledVector(ahead,4); if (solid.at(b) < .3) b.copy(head); for (const i of [1,2,3,4,5]) if (!open(b,pts[i],.8)) { ok = false; break; } if (!ok) continue;
      way = c; wayLen = c.getLength(); summoned = false; begin(); return true; }
    return false; }
  // A newly loaded one is drawn once, fully transparent, while nobody is about: the headset then has her before she appears. Says whether to hide her again afterwards.
  const unseen = () => { if (!fresh || mesh.visible) return false; fresh = false; u.uShow.value = 0; return mesh.visible = true; };
  return { mesh, road, manner, trial: TRIAL, face: u, start, cross, load, next, unseen, LOOKS, get ready() { return ready; }, get travelled() { return gone; }, call() { called = true; }, get called() { return called; }, get seen() { return seen; }, update(dt, head, fwd, free = true) {      // free: under water, with nothing in front of the diver's eyes
    if (dt > 0) { b.subVectors(head,was).divideScalar(dt); was.copy(head); if (b.length() < 6) vel.lerp(b,Math.min(1,dt*1.2)); else vel.set(0,0,0); if (fwd) { gazed.lerp(fwd,Math.min(1,dt*1.2)); turned = gazed.angleTo(fwd); } }
    if (called) { if (mesh.visible) { u.uShow.value -= dt*2; if (u.uShow.value > 0) dt *= .5; else { mesh.visible = false; ready = -1; } } if (!mesh.visible) { if (ready < 0) { if (!busy) next(); } else if (!busy) { called = false; come(head,fwd); } return; } }
    if (!mesh.visible) { if (ready < 0 && !busy && wait < 12) next(); if ((wait -= dt) < 0 && ready >= 0 && free) { if (!fwd) start(head); else if ((tryT -= dt) < 0) { tryT = .4; tried++; const calm = Math.min(1,tried/75); if ((vel.length() < .5+2*calm && turned < .25+calm && cross(head,fwd)) || tried > 110) { if (!mesh.visible) start(head,24,fwd); tried = 0; } } } return; }      // she waits for a calm moment, less and less strictly; after 45 s without one she comes by her road
    if (free && fwd && (peek -= dt) < 0) { peek = .2; g.subVectors(mesh.position,head); const d = g.length(); if (d < 14 && u.uShow.value > .5 && g.dot(fwd) > .8*d && open(head,mesh.position,.8)) seen += .2; }

    at(s,a); const d = a.distanceTo(head), v = .75 + .75*THREE.MathUtils.smoothstep(d,5,18); s += dir*v*dt; gone += v*dt; u.uBeat.value += dt*(.9+v*1.1);      // unhurried: slower than a drifting diver when she is close
    at(s,a); at(s+dir*.9,b); at(s+dir*2.6,c); mesh.position.copy(a); const near = a.distanceTo(head); if (near < 2.2) { g.subVectors(a,head); if (g.lengthSq() < .01) g.set(0,-1,0); g.y -= .4; mesh.position.addScaledVector(g.normalize(), 2.2-near); sdf.push(mesh.position,.45); }   // in tight places she slips around you
     b.sub(a).normalize(); c.sub(a).normalize(); const yaw = Math.atan2(b.x,b.z); let turn = Math.atan2(c.x,c.z)-yaw; turn = Math.atan2(Math.sin(turn),Math.cos(turn));
    if (gone > rollAt && roll < 6.2832) roll = Math.min(6.2832, roll+dt*1.15);                 // one lazy barrel roll as she passes
    mesh.rotation.set(-Math.asin(b.y), yaw, -turn*.8 + roll-Math.sin(roll)*.6);
    if ((trail -= dt) < 0) { trail = .35+Math.random()*.5; bubble?.(mesh.position); }
    manner.update(dt, mesh, head, u.uBeat.value);
    const leaving = way ? gone > wayLen-6.5 || (gone > 5 && sdf.at(a) < .5) : gone > 70 || (gone > 34 && d > 30); if (!called) u.uShow.value = Math.min(1, Math.max(0, u.uShow.value + (leaving ? -dt : dt)*(way && summoned && !leaving ? .9 : .4))); if (leaving && u.uShow.value <= 0) { mesh.visible = false; if (seen >= 2.5) { ready = -1; missed = 0; } else missed++; wait = TRIAL ? 15 : missed ? (45+Math.random()*45)*Math.min(4,missed) : 600+Math.random()*300;   // rare enough to be special; but if the diver never really saw her, the same one comes again soon, a little later each time
      }
  } };
}
