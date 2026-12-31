// Things that stop the diver besides the rock: crystals and the temple's stones. Animals are left out on purpose: people like swimming through them.
// The player asks one question, "how far to something solid?", so these simply join the rock's answer (src/cave.js), as the lost ship does (src/caves.js).
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ROOM = .75, NEAR = .4, CELL = 2;      // ROOM: how far the player keeps from rock (src/player.js). NEAR: how close the eyes may come to these
// A shape: where it stands, which way it is turned, and how far a point in its own frame is from its surface (negative inside).
const shape = (at, turn, far, mid, reach) => ({ at, back: turn.clone().invert(), turn, far, mid: mid.applyQuaternion(turn).add(at), reach });
export const post = (at, turn, a, b, h, tip = 0, lean = 0) => shape(at, turn, q => {      // stands on its foot: a and b are its half widths, tip the part of its height that narrows to a point, lean the angle it points off to, as drawn
  const s = tip && q.y > h*(1-tip) ? Math.max(.05,(h-q.y)/(h*tip)) : 1, k0 = lean && 1-s, x = (q.x-Math.cos(lean)*a*.47*k0)/(a*s), z = (q.z-Math.sin(lean)*b*.47*k0)/(b*s), k = Math.hypot(x,z), side = k < .001 ? -Math.min(a,b)*s : k*(k-1)/Math.hypot(x/(a*s),z/(b*s)), end = Math.abs(q.y-h/2)-h/2;
  return side > 0 && end > 0 ? Math.hypot(side,end) : Math.max(side,end); }, V(0,h/2,0), Math.hypot(h/2,Math.max(a,b)));
export const block = (at, turn, w, h, d) => shape(at, turn, q => { const x = Math.abs(q.x)-w/2, y = Math.abs(q.y)-h/2, z = Math.abs(q.z)-d/2;
  return Math.min(0,Math.max(x,y,z))+Math.hypot(Math.max(0,x),Math.max(0,y),Math.max(0,z)); }, V(0,0,0), Math.hypot(w,h,d)/2);
export const hoop = (at, R, r) => shape(at, new THREE.Quaternion(), q => Math.hypot(Math.hypot(q.x,q.y)-R,q.z)-r, V(0,0,0), R+r);
export const TIP = 1.6;                              // a crystal's point is this many times its half width, at most .18 of its length (drawn in src/scenery.js)
export function crystalShapes({ head, view }) {      // the tiny ones lie within the room the rock already keeps
  const out = []; for (const [key, { n, at }] of Object.entries(head.inst)) if (key.startsWith('crystal:')) { const d = view(Float32Array, at, n*14);
    for (let i = 0; i < n*14; i += 14) if (d[i+8] > .7) out.push(post(V(d[i],d[i+1],d[i+2]), new THREE.Quaternion(d[i+3],d[i+4],d[i+5],d[i+6]), d[i+7]*.95, d[i+9]*.95, d[i+8], Math.min(.18,TIP*d[i+7]/d[i+8]), d[i+13]*39)); } return out;
}
export function withSolids(rock, shapes) {
  const cells = new Map(), q = V(), p = V(), key = (i, j, k) => (i+512)+(j+512)*1024+(k+512)*1048576, c = v => Math.floor(v/CELL), far = (s, x, y, z) => s.far(q.set(x,y,z).sub(s.at).applyQuaternion(s.back)), near = CELL*.87+NEAR+.1;
  for (const s of shapes) { const r = s.reach+NEAR, m = s.mid; for (let i = c(m.x-r); i <= c(m.x+r); i++) for (let j = c(m.y-r); j <= c(m.y+r); j++) for (let k = c(m.z-r); k <= c(m.z+r); k++)
    if (far(s,(i+.5)*CELL,(j+.5)*CELL,(k+.5)*CELL) < near) { const o = key(i,j,k); (cells.get(o) ?? cells.set(o,[]).get(o)).push(s); } }
  let hit = null; const things = (x, y, z) => { hit = null; let m = 9; const L = cells.get(key(c(x),c(y),c(z))); if (L) for (const s of L) { const d = far(s,x,y,z)+ROOM-NEAR; if (d < m) { m = d; hit = s; } } return m; };
  const f = (x, y, z) => Math.min(rock.f(x,y,z),things(x,y,z));
  return { ...rock, rock, shapes, things, f, at: p => f(p.x,p.y,p.z), grad(v, out) { const { x, y, z } = v; if (things(x,y,z) >= rock.f(x,y,z)) return rock.grad(v,out);
    const s = hit, e = .02; p.set(x,y,z).sub(s.at).applyQuaternion(s.back); const g = (a,b,c) => s.far(q.set(p.x+a,p.y+b,p.z+c)); return out.set(g(e,0,0)-g(-e,0,0),g(0,e,0)-g(0,-e,0),g(0,0,e)-g(0,0,-e)).applyQuaternion(s.turn); } };
}
