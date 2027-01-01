// Ground to walk on round an opening in the surface: what the player (src/player.js) asks about it. The great tree (src/tree.js) and the temple courtyard (src/court.js) each describe theirs.
// x, z: the middle; out: how far it reaches; local(x,z): height of the ground, from the middle; edge(a), rim(a): where the cave's own wall is, and where walking ends, by direction; posts: what stands in the way, [x, z, radius].
const TAU = Math.PI*2, lerp = (a, b, t) => a+(b-a)*t;
export function makeLand({ x: CX, z: CZ, out: OUT, local, edge, rim, posts }) {
  const height = (x, z) => local(x-CX,z-CZ);      // posts: what stands in the way, [x, z, radius]
  const near = p => Math.hypot(p.x-CX,p.z-CZ) < OUT-1;
  const DRY = -.12, line = Array.from({ length: 72 }, (_,i) => { const a = i/72*TAU; let r = edge(a); while (r < 11 && local(Math.cos(a)*r,Math.sin(a)*r) < DRY) r += .05; return r; });
  const shore = a => { const i = ((a/TAU%1+1)%1)*72, j = i|0; return lerp(line[j%72],line[(j+1)%72],i-j); };      // how far from the middle the water ends
  return { local, edge, rim, height, posts, near, DRY, away: p => Math.hypot(p.x-CX,p.z-CZ), shore, hangs: [],      // hangs: the hanging roots, { line(y), low, top }
    // what a hand could be reaching for: a hanging root within `room`
    reach(p, room = .55) { const x = p.x-CX, z = p.z-CZ; return this.hangs.some(h => { const l = h.line(Math.max(p.y,h.low)); return p.y < h.top && Math.hypot(x-l[0],z-l[2],Math.max(0,h.low-p.y)) < room; }); },
    // from the middle of the pool: [distance, shore there, unit vector outwards]
    bank(p) { const x = p.x-CX, z = p.z-CZ, r = Math.hypot(x,z) || .001; return [r,shore(Math.atan2(z,x)),x/r,z/r]; },
    deep(p) { const [r,,x,z] = this.bank(p), m = Math.min(r,edge(Math.atan2(z,x))-.9); p.x = CX+x*m; p.z = CZ+z*m; return p; },
    keep(p, room = .3) { let x = p.x-CX, z = p.z-CZ; for (const [a,b,r] of posts) { const d = Math.hypot(x-a,z-b), m = r+room; if (d < m && d > .001) { x = a+(x-a)*m/d; z = b+(z-b)*m/d; } } const r = Math.hypot(x,z), m = rim(Math.atan2(z,x))-room; if (r > m) { x *= m/r; z *= m/r; } p.x = CX+x; p.z = CZ+z; return p; },
    free(x, z) { const q = { x, z }; this.keep(q); return Math.hypot(q.x-x,q.z-z) < .01; },
    // the open space above the ground joins the water the diver may swim in
    open(solid) { const above = (x, y, z) => { const r = Math.hypot(x-CX,z-CZ); return y < -4 || r > OUT-1 ? -9 : Math.min((y-height(x,z))*.8,OUT-1-r); }, f = (x, y, z) => Math.max(solid.f(x,y,z),above(x,y,z));
      return { ...solid, f, at: p => f(p.x,p.y,p.z), grad(p, out) { const { x, y, z } = p; if (above(x,y,z) <= solid.f(x,y,z)) return solid.grad(p,out); const e = .15; return out.set(above(x+e,y,z)-above(x-e,y,z),above(x,y+e,z)-above(x,y-e,z),above(x,y,z+e)-above(x,y,z-e)); } }; } };
}
// several places to walk, one at a time: the nearest to the diver
export const nearest = (lands, p) => lands.reduce((a,b) => b.away(p) < a.away(p) ? b : a);
