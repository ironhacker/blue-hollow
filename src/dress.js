// What a diver does with the mermaids' gifts: hold the hairbrush, wear the pearl necklace and the starfish clip. Shapes come from src/keepsakes.js.
// Nothing here moves the diver's view. The crown and the tail are in src/crown.js; while there is a tail, the necklace turns with it.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x,y,z), TAU = Math.PI*2, wrap = a => Math.atan2(Math.sin(a),Math.cos(a)), SIZE = .52;
const BRUSH = V(.16,-.118,0);                        // from the middle of its handle to the origin of its shape

// Pearls round the neck, seen from above: behind it they lie high, in front they hang down to where you can see them when you look down. In metres from the neck, -z is forward
const strand = (n = 44) => Array.from({ length: n },(_,i) => { const a = (i+.5)/n*TAU, f = .5+.5*Math.cos(a), big = Math.max(0,Math.cos(a))**4; return { p: [Math.sin(a)*(.085+.030*f),-.035-.215*f**1.7,.065-.215*f**.9], s: .0085+.0060*big, c: i%6 === 3 ? 0xffc2cf : 0xffffff }; });

// state: keeps (what is owned), necklace and star (worn). pieces: { brush, star, pearls } from the grotto. on: took(hand), away()
export function buildDress({ player, state, pieces, on }) {
  const group = new THREE.Group(), brush = new THREE.Group(), inner = pieces.brush(), neck = pieces.pearls(strand()), star = pieces.star(), body = new THREE.Group(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), at = V(), right = V(), x = V(), y = V(), z = V();
  inner.position.copy(BRUSH).multiplyScalar(SIZE); inner.scale.setScalar(SIZE); inner.updateMatrix(); brush.add(inner); body.add(neck,star); group.add(brush,body); star.scale.setScalar(.34); star.position.set(-.118,-.20,-.085); star.rotation.set(-.55,Math.PI+.25,.2,'YXZ');
  let hand = null, holding = false, yaw = 0, rig = 0, fresh = true; const owns = id => state.keeps.includes(id), held = [false,false];
  const tip = V(.26*SIZE,-.03,0);      // the middle of its bristles
  return { group, brush, body, neck, star, bristles: to => to.copy(tip).applyQuaternion(brush.quaternion).add(brush.position), get hand() { return hand; }, get holding() { return holding; }, get yaw() { return yaw; },
    hold(h) { holding = true; hand = h ?? player.source.right ?? player.source.left ?? null; on.took(hand); },
    putAway() { if (!holding) return; holding = false; hand = null; on.away(); },
    reset() { holding = false; hand = null; fresh = true; },
    // turned: which way the body faces, where the tail knows it; otherwise it is guessed from the head, which may glance aside or down without taking the body along
    update(dt, xr, turned = null, figure = false) { const eyes = player.quat, head = player.head; right.set(1,0,0).applyQuaternion(eyes); const look = Math.atan2(-right.z,right.x), spun = xr ? wrap(player.rig.rotation.y-rig) : 0; rig = player.rig.rotation.y; if (fresh) { yaw = look; fresh = false; } yaw += spun; const off = wrap(look-yaw), down = player.fwd.y < -.5, slack = down ? .9 : .35; yaw = turned ?? wrap(yaw+Math.sign(off)*Math.max(0,Math.abs(off)-slack)*Math.min(1,dt*5)+(down ? 0 : off*Math.min(1,dt*.6)));
      neck.visible = owns('necklace') && state.necklace; star.visible = owns('star') && state.star; body.visible = neck.visible || star.visible; body.position.set(0,-.09,.08).applyQuaternion(eyes).add(head); body.rotation.y = yaw; if (figure) { body.position.y -= .09; body.scale.set(.82,.80,.84); } else body.scale.setScalar(1);      // figure: with a body of her own below (buildTorso), they lie on it
      if (!owns('brush')) holding = false; brush.visible = holding; if (!holding) return;
      if (!xr) { hand = null; brush.position.set(.27,-.24,-.62).applyQuaternion(eyes).add(head); brush.quaternion.copy(eyes).multiply(q.setFromEuler(new THREE.Euler(.35,.75,.5))); return; }
      if (!hand?.src) { const h = player.source.right ?? player.source.left; if (h) hand = h; else { brush.visible = false; return; } }      // a hand out of sight for a moment, or hands in place of controllers
      for (const [i,h] of player.hands.entries()) { const now = !!h.src && (h.select || h.squeeze); if (now && !held[i] && h !== hand && h.world.distanceTo(brush.position) < .14) { hand = h; h.reading = h.select; on.took(h); } held[i] = now; }      // the other hand takes it over
      if (hand.carries) { brush.visible = false; return; }
      // along the fist, out at the thumb; the bristles on the palm's side
      hand.grip.updateWorldMatrix(true,false); m.copy(hand.grip.matrixWorld); m.extractBasis(x,y,z); const palm = hand.src.handedness === 'left' ? 1 : -1; x.normalize().multiplyScalar(-palm); z.normalize().negate(); at.setFromMatrixPosition(hand.grip.matrixWorld); brush.position.copy(at); m.makeBasis(z,x,y.crossVectors(z,x)); brush.quaternion.setFromRotationMatrix(m); } };
}
