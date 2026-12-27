// What stands in the hidden caves (only with ?caves). So far: the bow of the lost ship, to judge whether the whole ship is worth making.
import * as THREE from 'three';
import { SECRET } from './world.js';
import { animal } from './models.js';

export function buildHiddenCaves(sdf, lite) {
  const group = new THREE.Group(), [x, , z] = SECRET.cavern.c;
  const bow = animal('ship-bow', { unit: 6.3815, size: 8.5, flap: [0,0,0], mapLite: true, alb: .95, shine: .05, lite });       // stands still: no fins, no wave
  let y = SECRET.cavern.floor+4; const at = [x, z-9]; while (y > -60 && sdf.f(at[0],y,at[1]) > 0) y -= .05;
  bow.position.set(at[0], y-1.9, at[1]); bow.rotation.set(-.05, Math.PI+.12, .13);                           // settled in the sand, leaning a little, facing north
  bow.userData.cull = { c: new THREE.Vector3(at[0],y+3,at[1]), r: 7 }; group.add(bow); group.userData.bow = bow; return group;
}
