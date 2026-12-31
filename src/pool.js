// The secret pool: the way down to the hidden caves, under a floor like any other tide pool's, until someone touches it.
// The game never says a word about it. What gives it away: light through the cracks in its floor, stronger as you come near, a few bubbles, a low note, and crabs all round it looking in.
// The floor is a piece of the normal game's own cave, with what grew there (tools/dev/models/pool-lid.mjs).
import * as THREE from 'three';
import { SECRET } from './world.js';
import { loadCave, rock, chunk } from './cave.js';
import { material } from './shaders.js';

const [X, , Z] = SECRET.squeeze[0], AT = new THREE.Vector3(X,-.35,Z), TIME = 5;      // seconds it takes to open
export const loadPool = lite => loadCave(() => {},lite ? 'pool-lid-lite.dat' : 'pool-lid.dat');
// what grew in the pool goes in with the rest of the scenery
export function plant(cave, lid) { for (const [k,{ n, at }] of Object.entries(lid.head.inst)) cave.head.inst[k] = { n, at: lid.view(Float32Array,at,n*14) }; const view = cave.view; cave.view = (T, at, n) => typeof at === 'number' ? view(T,at,n) : at; }

export function buildPool({ lid, sdf, scenery, bubbles, audio, found }) {
  const group = new THREE.Group(), u = { uOpen: { value: 0 }, uCall: { value: .3 } }, H = `vec2(${X.toFixed(2)},${Z.toFixed(2)})`;
  const mat = rock({ uniforms: u, defs: 'uniform float uOpen, uCall;', move: `float sink = uOpen*uOpen*(1.-smoothstep(.4,1.9,distance(w.xz,${H}))); w.y -= sink*.7;`,
    cut: `float far = distance(vW.xz,${H}), edge = uOpen*5.2 - far - .9*texture2D(uDetail,vW.xz*.45).b; if (uOpen > 0. && edge > 0.) discard;`,
    shine: `{ float c = texture2D(uCaust,vW.xz*.17+.21).r, d = texture2D(uCaust,vW.zx*.31+.4).r, crack = smoothstep(.34,.66,c)+.7*smoothstep(.40,.8,d); crack *= smoothstep(1.35,.25,far); float beat = .62+.38*sin(uTime*1.1-far*1.8);
          col = mix(col,vec3(.10,1.05,1.35)*(1.+uCall),clamp(crack*uCall*beat,0.,.92)); if (uOpen > 0.) col += vec3(.25,1.3,1.6)*smoothstep(-.45,0.,edge)*1.4; }` });
  mat.polygonOffset = true; mat.polygonOffsetFactor = mat.polygonOffsetUnits = -2;      // its edge lies exactly on the rock around it
  for (const c of lid.head.chunks) { const m = chunk(c,lid.view,mat); m.userData.cull = { c: AT.clone(), r: 3 }; group.add(m); }
  // rings on the water where the bubbles come up
  const ring = { uAge: { value: 9 }, uAt: { value: new THREE.Vector2() } }, water = new THREE.Mesh(new THREE.PlaneGeometry(2.4,2.4).rotateX(-Math.PI/2),material({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: ring,
    vertex: `varying vec3 vW; void main() { vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragment: `uniform float uAge; uniform vec2 uAt; varying vec3 vW; void main() { float r = distance(vW.xz,uAt), a = 0.; for (int i = 0; i < 3; i++) { float t = uAge-float(i)*.35; if (t > 0.) a += exp(-pow((r-t*.42)*22.,2.))*exp(-t*1.5); } gl_FragColor = vec4(finish(vec3(1.6,2.2,2.4)),clamp(a*.7,0.,.8)*smoothstep(1.2,.8,distance(vW.xz,${H}))); }` }));
  water.position.set(X,.015,Z); water.renderOrder = 12; water.userData.cull = { c: AT.clone(), r: 1.5 }; group.add(water);
  // the bottom that can be felt: the rock as it was before the digging, laid over the lookup, and taken away again
  const { lo, n } = lid.head.box, solid = lid.view(Int8Array,lid.head.solid,n[0]*n[1]*n[2]), dug = new Int8Array(solid.length), each = fn => { let i = 0; for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) fn(sdf.cell(lo[0]+x,lo[1]+y,lo[2]+z),i++); };
  each((c,i) => { dug[i] = sdf.D[c]; });
  const grown = scenery.children.filter(m => m.userData.key?.endsWith(':lid')).map(m => { const b = m.geometry.attributes.iScl.data; return { m, b, was: b.array.slice(), r: m.userData.cull.r }; });
  const size = k => { for (const { b, was } of grown) { for (let i = 0; i < was.length; i += 14) for (let j = 7; j < 10; j++) b.array[i+j] = was[i+j]*k; b.needsUpdate = true; } };
  let state = null, age = 0, held = 0, wait = 3, note = 4; const p = new THREE.Vector3(), flat = (a, b) => Math.hypot(a.x-b.x,a.z-b.z), GONE = -1e9;      // GONE: a reach that keeps a thing out of sight
  function set(open) { if (state === open) return; state = open; age = 0; held = 0; u.uOpen.value = 0; each((c,i) => { sdf.D[c] = open ? dug[i] : solid[i]; }); for (const m of group.children) m.userData.cull.r = open ? GONE : 3; for (const g of grown) g.m.userData.cull.r = open ? GONE : g.r; scenery.userData.lidGone = open; size(open ? 0 : 1); }
  function update(dt, head, hands) {
    if (state) return; const d = flat(head,AT), below = head.y < -1.2 && head.y > -5 && d < 2.6;
    if (!age) {
      if (d > 14) return; const near = 1-THREE.MathUtils.smoothstep(d,1.2,7), feel = hands.some(h => flat(h,AT) < 1.05 && h.y < .2 && h.y > -.8) || (d < .95 && head.y < .75);
      u.uCall.value += (.30+.65*near+(feel ? .5 : 0)-u.uCall.value)*Math.min(1,dt*2);
      if ((wait -= dt) < 0) { wait = 3.5+Math.random()*3; const a = Math.random()*6.283, r = Math.random()*.5; p.set(X+Math.cos(a)*r,-.4,Z+Math.sin(a)*r); bubbles.emit(p,4,.05); ring.uAt.value.set(p.x,p.z); ring.uAge.value = -.5; } ring.uAge.value += dt;
      if (d < 7 && (note -= dt) < 0) { note = 9; audio.call(near); }
      held = feel ? held+dt : 0; if (held > .35 || below) { age = .001; audio.opens(); found(); } return; }
    age += dt; const k = Math.min(1,age/TIME); u.uOpen.value = k; u.uCall.value = .8+k; ring.uAge.value = 9; size(Math.max(0,1-k*2.2)); if (Math.random() < dt*14) { const a = Math.random()*6.283, r = Math.random()*(.3+k); p.set(X+Math.cos(a)*r,-.5-k*2,Z+Math.sin(a)*r); bubbles.emit(p,3,.07); }
    if (k > .55 && sdf.D[sdf.cell(14,-1,89)] !== dug[(14-lo[0])+(-1-lo[1])*n[0]+(89-lo[2])*n[0]*n[1]]) each((c,i) => { sdf.D[c] = dug[i]; }); if (k === 1) set(true);
  }
  return { group, set, update, get open() { return state; }, get k() { return u.uOpen.value; }, get opening() { return age > 0; } };
}
