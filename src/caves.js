// What stands in the hidden caves (only with ?caves): the lost ship, its lantern and its octopus. Made by tools/dev/models/pack-ship.py.
import * as THREE from 'three';
import { SHIP, shipPoint } from './world.js';
import { animal } from './models.js';
import { buildPearls } from './effects.js';
import { buildChest } from './chest.js';

// The golden pearls: in the squeeze, across the grotto's water, half way down the drop, in the crow's nest and behind the stern, by the captain's windows (the last two in the ship's frame)
const GOLD = [[1,-6.2,79.5],[-15.5,-1.6,74.5],[-6.6,-15.5,60.8],[[0,11.6,2.1]],[[.4,4.4,-11.2]]], V3 = () => new THREE.Vector3();

// name, unit (printed by pack-ship.py), place in the ship's frame, how far it reaches, glow
const PARTS = [['bow',6.3815,[0,0,6.65],6.5], ['stern',4.8185,[0,0,-5.9],5,1.5], ['mast',9.009,[3.2,2.75,2.1],6.5], ['wheel',1.7517,[0,3.86,-4.6],1.2], ['hull',5.3353,[0,0,0],5,1.7], ['lantern',.6206,[.5,0,-1.5],.5,1.6], ['octopus',.8744,[-.35,0,-2.5],1.4,1.6]];

// Her three ship's lamps, in her own frame (LAMPS in pack-ship.py): out, until the captain's lantern lights them
const LAMPS = [[1.7,5.08,-3.55],[-1.7,5.08,-3.55],[0,4.24,3.3]];

export function buildHiddenCaves(sdf, lite) {
  const group = new THREE.Group(), ship = new THREE.Group(), parts = {}; ship.position.set(...SHIP.at); ship.rotation.set(...SHIP.rot,'YXZ'); ship.updateMatrixWorld(true); group.add(ship); const keel = new THREE.Vector3(0,0,1).applyQuaternion(ship.quaternion), lamps = LAMPS.map(a => new THREE.Vector4(...shipPoint(a),0)), wake = { at: -9, k: 0 }, wood3 = own => ({ uLamps: { value: lamps }, uWake: { value: new THREE.Vector4(-9,0,own,0) }, uKeel: { value: new THREE.Vector4(...keel.toArray(),11-keel.dot(ship.position)) } }), inv = ship.matrixWorld.clone().invert();
  for (const [n, unit, at, r, glow] of PARTS) {
    const oct = n === 'octopus', m = parts[n] = animal('ship-'+n, { unit, size: oct ? 1.7 : 8, flap: oct ? [0,1.1,0] : [0,0,0], mapLite: n !== 'hull', alb: oct ? .5 : n === 'lantern' ? .8 : 1.25, shine: n === 'lantern' ? .3 : .05, arms: oct, glow, lite, ship: oct || n === 'lantern' ? null : wood3(n === 'hull' ? 1 : 0) }), c = shipPoint([at[0]-(n === 'mast' ? 3.2 : 0), at[1]+r*.6, at[2]]);
    m.position.set(...at); if (oct || n === 'lantern') { const [x, , z] = c; let y = SHIP.at[1]+5; while (y > -60 && sdf.f(x,y,z) > 0) y -= .02; m.position.set(x,y-.03,z); m.rotation.set(.06,Math.PI*.85,-.08); c[1] = y+.4; group.add(m); } else ship.add(m);      // these two stand on the sand inside the hull
    m.userData.cull = { c: new THREE.Vector3(...c), r };
  }
  // the ship's solid shape: distance to its nearest wood, tested together with the rock
  const q = new THREE.Vector3(), g = new THREE.Vector3(); let grid = null;
  fetch(fileURL('assets/ship-solid.dat')).then(r => { if (!r.ok) throw Error(`ship-solid: HTTP ${r.status}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(b => { grid = { o: new Float32Array(b,0,4), n: new Uint32Array(b,16,3), d: new Uint8Array(b,28) }; }).catch(e => console.warn(e));
  // the treasure chest stands on the sand beside her, on the side you arrive from; its key hangs before the figurehead once she wakes
  const spot = shipPoint([-4.6,1,-1.5]); { let y = -40; while (y > -60 && sdf.f(spot[0],y,spot[2]) > 0) y -= .02; spot[1] = y-.06; } const chest = buildChest(new THREE.Vector3(...spot),new THREE.Quaternion().setFromEuler(new THREE.Euler(-.05,.95,.07,'YXZ')),new THREE.Vector3(...shipPoint([0,3.3,11.7])));
  const wood = (x, y, z) => Math.min(hull(x,y,z),chest.far(x,y,z));
  function hull(x, y, z) {
    if (!grid) return 9; const { o, n, d } = grid; q.set(x,y,z).applyMatrix4(inv); x = (q.x-o[0])/o[3]; y = (q.y-o[1])/o[3]; z = (q.z-o[2])/o[3]; if (x < 0 || y < 0 || z < 0 || x >= n[0]-1 || y >= n[1]-1 || z >= n[2]-1) return 9;
    const i = x|0, j = y|0, k = z|0, s = n[0]*n[1], a = i+j*n[0]+k*s, L = (a,b,t) => a+(b-a)*t; x -= i; y -= j; z -= k; const v = L(L(L(d[a],d[a+1],x),L(d[a+n[0]],d[a+n[0]+1],x),y),L(L(d[a+s],d[a+s+1],x),L(d[a+s+n[0]],d[a+s+n[0]+1],x),y),z)/150; return v > 1.6 ? 9 : v;
  }
  const f = (x, y, z) => Math.min(sdf.f(x,y,z), wood(x,y,z)), solid = { ...sdf, f, at: p => f(p.x,p.y,p.z), wood,
    grad(p, out) { sdf.grad(p,out); if (wood(p.x,p.y,p.z) > sdf.f(p.x,p.y,p.z)) return out; const e = .2, w = (x,y,z) => Math.min(2,wood(p.x+x,p.y+y,p.z+z)); return out.set(w(e,0,0)-w(-e,0,0), w(0,e,0)-w(0,-e,0), w(0,0,e)-w(0,0,-e)); } };
  // ---------- the octopus: turns to look at you, lifts its head as you come near, and changes colour when touched ----------
  const o = parts.octopus, home = o.position.y, BLUSH = [[1,.30,.42],[.25,.85,1],[1,.66,.18],[.70,.42,1],[.35,1,.55]], ou = o.material.uniforms; let up = 0, t = 0, tint = 0, fade = 0, rest = 0;
  function octopus(dt, head, hands, felt) {
    g.subVectors(head,o.position); const d = g.length(); if (d < 9) { let a = Math.atan2(g.x,g.z)-o.rotation.y; a = Math.atan2(Math.sin(a),Math.cos(a)); o.rotation.y += a*Math.min(1,dt*1.2); }
    up += ((d < 4 ? 1 : 0)-up)*Math.min(1,dt*1.5); o.position.y = home+up*(.10+.03*Math.sin(t*1.3)); ou.uLamp.value = 1.6+up*2.2; rest -= dt; fade = Math.max(0,fade-dt); ou.uWave.value += dt*1.5; ou.uBlush.value.w = Math.min(1,fade/1.5);
    const i = hands.findIndex(h => Math.hypot(h.x-o.position.x,h.z-o.position.z) < .75 && Math.abs(h.y-o.position.y-.45) < .65); if (i < 0 && !(d < 1.15 && !hands.length)) return; if (rest > 0) return;
    const c = BLUSH[tint++%BLUSH.length]; ou.uBlush.value.set(...c,1); ou.uWave.value = 0; fade = 7; rest = 2.2; felt(i);
  }

  // ---------- golden pearls, and the captain's lantern that they light ----------
  const gold = buildPearls(GOLD.map(a => a.length === 3 ? a : shipPoint(a[0])),{ push: p => p },true), still = parts.lantern, carried = animal('ship-lantern',{ unit: .6206, size: 8, flap: [0,0,0], mapLite: true, alb: .8, shine: .3, glow: 1.6, lite }); gold.group.add(chest.group); group.add(gold.group,carried); carried.visible = false; carried.scale.setScalar(.36);
  const held = V3(), last = V3(), sway = V3(), swing = V3(); let shine = 0, asked = false, taken = false, lit = 1;
  const count = () => gold.items.filter(p => p.found).length;
  function set({ gold: got = [], lantern = false, lamps: burning = [], key = false, chest: opened = false }) { chest.set(key,opened); lamps.forEach((l,i) => { alight[i] = burning.includes(i); l.w = alight[i] ? 1 : 0; }); woken = alight.every(Boolean); wake.k = 0; wake.at = -9; for (const p of gold.items) { p.found = got.includes(p.i); p.u.uK.value = p.found ? 0 : 1; p.o.visible = !p.found; } taken = lantern; still.userData.cull.gone = taken; }
  const near = (p, head, hands, r) => head.distanceTo(p) < r || hands.some(h => h.distanceTo(p) < .4);
  function treasure(dt, head, hands, on) {
    for (const p of gold.items) { const k = p.u.uK; if (p.found) { if (k.value > 0) { k.value -= dt*.9; p.u.uC.value.lerp(head,dt*2.5); } else p.o.visible = false; continue; }
      p.pos.y = p.home.y+Math.sin(t*.8+p.i)*.10; p.u.uC.value.copy(p.pos); p.o.visible = p.pos.distanceTo(head) < 40; if (near(p.pos,head,hands,1.2)) { p.found = true; on.gold(p,count()); } }
    if (taken) return; const n = count(); shine += (n-shine)*Math.min(1,dt*1.2); still.material.uniforms.uLamp.value = .25+shine*(n === GOLD.length ? .62+.12*Math.sin(t*2) : .28); const at = V3().copy(still.position); at.y += .3; const d = at.distanceTo(head);
    if (n < GOLD.length) { if (d < 1.7 && !asked) { asked = true; on.asks(n); } else if (d > 4) asked = false; return; }
    if (near(at,head,hands,1.25)) { taken = true; still.userData.cull.gone = true; on.lantern(); }
  }
  // ---------- her lamps: hold the lantern to each. With all three the ship wakes: a warm glow runs along her from the stern to the bow, her windows brighten, and now and then it comes again ----------
  const alight = [false,false,false], L3 = V3(), flame = V3(), deck = [parts.bow,parts.stern,parts.mast,parts.wheel,parts.hull]; let woken = false, told = false, calls = false, again = 0, carrying = false;
  const run = k => { wake.at = -3; wake.k = k; again = 22; };
  function wakeUp(dt, head, hands, on) {
    let close = 1e9; calls = false; lamps.forEach((l,i) => { L3.set(l.x,l.y,l.z); const d = L3.distanceTo(head), f = carrying ? L3.distanceTo(flame) : 1e9, touch = f < .8 || hands.some(h => h.distanceTo(L3) < .4) || (!hands.length && d < 1.9); close = Math.min(close,d);
      if (carrying && !alight[i] && d < 6) calls = true; l.w += ((alight[i] ? 1+.06*Math.sin(t*2.1+i*2) : carrying && d < 9 ? .13+.10*Math.sin(t*2.6) : 0)-l.w)*Math.min(1,dt*(alight[i] ? 1.6 : 3)); if (!touch || alight[i]) return;      // one that is out glows a little when the lantern comes near
      if (!carrying) { if (!told) { told = true; on.dark(taken); } return; }
      alight[i] = true; const n = alight.filter(Boolean).length; if (n === 3) { woken = true; run(1); } on.lamp(i,n,L3); });
    if (close > 5) told = false; if (wake.at < 26) wake.at += dt*3.2; else if (woken && (again -= dt) < 0 && close < 25) run(.3);
    for (const m of deck) { const w = m.material.uniforms.uWake.value; w.x = wake.at; w.y = wake.k; } const g = parts.stern.material.uniforms.uLamp; g.value += ((woken ? 2.7 : 1.5)-g.value)*Math.min(1,dt*.5);
  }
  // Hangs from the hand, upright, and swings a little behind it. Returns where its flame is, or null while it isn't carried.
  function carry(dt, hand, burning) {
    carrying = carried.visible = !!hand; if (!hand) { last.set(0,-999,0); return null; } if (last.distanceTo(hand) > 2) { last.copy(hand); sway.set(0,0,0); swing.set(0,0,0); }
    held.subVectors(hand,last).divideScalar(Math.max(dt,.004)).clampLength(0,3); last.copy(hand); held.multiplyScalar(-.16).sub(swing); sway.addScaledVector(held,dt*26).multiplyScalar(Math.exp(-dt*2.6)); swing.addScaledVector(sway,dt); swing.clampLength(0,.6);
    carried.rotation.set(swing.z,0,-swing.x); carried.position.copy(hand); carried.position.y -= .235; carried.position.x += swing.x*.2; carried.position.z += swing.z*.2; lit += ((burning ? 1 : 0)-lit)*Math.min(1,dt*6); carried.material.uniforms.uLamp.value = .1+2*lit*(calls ? 1.25+.4*Math.sin(t*2.6) : 1); return flame.copy(carried.position).setY(carried.position.y+.12);
  }
  // The slide's way out at Ocean's Edge: a stream of bubbles rolls out of it. Its current is stronger than any diver, so nobody gets in that way.
  let puff = 0; const mouth = V3(); function exit(dt, head, bubbles) { mouth.set(16,-38,65); if (mouth.distanceTo(head) > 32 || (puff -= dt) > 0) return; puff = .5+Math.random()*1.1; mouth.x += Math.random()-.5; mouth.y += Math.random()*.8; bubbles.emit(mouth,3,.06); }
  function update(dt, head, hands, on) { t += dt; octopus(dt,head,hands,on.octopus); treasure(dt,head,hands,on); wakeUp(dt,head,hands,on); chest.update(dt,head,hands,woken && (wake.at > 19 || chest.seen),carrying ? carried.position : null,on); if (woken && wake.at > 19) chest.seen = true; }
  Object.assign(group.userData, { ship, parts, solid, update, exit, set, carry, gold, count, of: GOLD.length, octopus: o, lamps, woken: () => woken, chest, get carried() { return carried; } }); return group;
}
