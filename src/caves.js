// What stands in the hidden caves (only with ?caves): the lost ship, its lantern and its octopus. Made by tools/dev/models/pack-ship.py.
import * as THREE from 'three';
import { SHIP, shipPoint } from './world.js';
import { animal } from './models.js';

// name, unit (printed by pack-ship.py), place in the ship's frame, how far it reaches, glow
const PARTS = [['bow',6.3815,[0,0,6.65],6.5], ['stern',4.8185,[0,0,-5.9],5,1.5], ['mast',9.009,[3.2,2.75,2.1],6.5], ['wheel',1.7517,[0,3.86,-4.6],1.2], ['hull',5.3353,[0,0,0],5,1.7], ['lantern',.6206,[.5,0,-1.5],.5,1.6], ['octopus',.8744,[-.35,0,-2.5],1.4,1.6]];

export function buildHiddenCaves(sdf, lite) {
  const group = new THREE.Group(), ship = new THREE.Group(), parts = {}; ship.position.set(...SHIP.at); ship.rotation.set(...SHIP.rot,'YXZ'); ship.updateMatrixWorld(true); group.add(ship); const inv = ship.matrixWorld.clone().invert();
  for (const [n, unit, at, r, glow] of PARTS) {
    const oct = n === 'octopus', m = parts[n] = animal('ship-'+n, { unit, size: oct ? 1.7 : 8, flap: oct ? [0,1.1,0] : [0,0,0], mapLite: n !== 'hull', alb: oct ? .5 : n === 'lantern' ? .8 : 1.25, shine: n === 'lantern' ? .3 : .05, arms: oct, glow, lite }), c = shipPoint([at[0]-(n === 'mast' ? 3.2 : 0), at[1]+r*.6, at[2]]);
    m.position.set(...at); if (oct || n === 'lantern') { const [x, , z] = c; let y = SHIP.at[1]+5; while (y > -60 && sdf.f(x,y,z) > 0) y -= .02; m.position.set(x,y-.03,z); m.rotation.set(.06,Math.PI*.85,-.08); c[1] = y+.4; group.add(m); } else ship.add(m);      // these two stand on the sand inside the hull
    m.userData.cull = { c: new THREE.Vector3(...c), r };
  }
  // the ship's solid shape: distance to its nearest wood, tested together with the rock
  const q = new THREE.Vector3(), g = new THREE.Vector3(); let grid = null;
  fetch(fileURL('assets/ship-solid.dat')).then(r => { if (!r.ok) throw Error(`ship-solid: HTTP ${r.status}`); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(b => { grid = { o: new Float32Array(b,0,4), n: new Uint32Array(b,16,3), d: new Uint8Array(b,28) }; }).catch(e => console.warn(e));
  function wood(x, y, z) {
    if (!grid) return 9; const { o, n, d } = grid; q.set(x,y,z).applyMatrix4(inv); x = (q.x-o[0])/o[3]; y = (q.y-o[1])/o[3]; z = (q.z-o[2])/o[3]; if (x < 0 || y < 0 || z < 0 || x >= n[0]-1 || y >= n[1]-1 || z >= n[2]-1) return 9;
    const i = x|0, j = y|0, k = z|0, s = n[0]*n[1], a = i+j*n[0]+k*s, L = (a,b,t) => a+(b-a)*t; x -= i; y -= j; z -= k; const v = L(L(L(d[a],d[a+1],x),L(d[a+n[0]],d[a+n[0]+1],x),y),L(L(d[a+s],d[a+s+1],x),L(d[a+s+n[0]],d[a+s+n[0]+1],x),y),z)/150; return v > 1.6 ? 9 : v;
  }
  const f = (x, y, z) => Math.min(sdf.f(x,y,z), wood(x,y,z)), solid = { ...sdf, f, at: p => f(p.x,p.y,p.z), wood,
    grad(p, out) { sdf.grad(p,out); if (wood(p.x,p.y,p.z) > sdf.f(p.x,p.y,p.z)) return out; const e = .2, w = (x,y,z) => Math.min(2,wood(p.x+x,p.y+y,p.z+z)); return out.set(w(e,0,0)-w(-e,0,0), w(0,e,0)-w(0,-e,0), w(0,0,e)-w(0,0,-e)); } };
  const o = parts.octopus, home = o.position.y; let up = 0, t = 0;
  function update(dt, head) {                         // the octopus turns to look at you, and lifts its head as you come near
    t += dt; g.subVectors(head,o.position); const d = g.length(); if (d < 9) { let a = Math.atan2(g.x,g.z)-o.rotation.y; a = Math.atan2(Math.sin(a),Math.cos(a)); o.rotation.y += a*Math.min(1,dt*1.2); }
    up += ((d < 4 ? 1 : 0)-up)*Math.min(1,dt*1.5); o.position.y = home+up*(.10+.03*Math.sin(t*1.3)); o.material.uniforms.uLamp.value = 1.6+up*2.2;
  }
  Object.assign(group.userData, { ship, parts, solid, update }); return group;
}
