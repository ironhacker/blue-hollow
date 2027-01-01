// The mermaids' treasures: things in the Shell Grotto that a diver may take. Reach out and touch one, and it comes to you and stands in your book (the page is in src/book.js, PAGES).
// Four lie on her table, two are hidden. All made from code, with the grotto's own shapes and colours: `kit` comes from src/grotto.js. What was taken is saved by its id, so names and order may change, ids not.
import * as THREE from 'three';
import { material } from './shaders.js';

const TAU = Math.PI*2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x,y,z), REACH = .30, HIGH = .12;      // how near a hand comes to take one; and how high above its foot the middle is

// Each stands on the origin. Returns solid parts (a Heap) and, for the necklace, its pearls.
function shapes({ Heap, LOOK, M, place, scallop, lite }) {
  const fine = lite ? 10 : 22, ball = new THREE.SphereGeometry(1,fine,lite ? 7 : 14), fan = scallop(9,lite ? 3 : 6,lite ? 4 : 8), turned = p => new THREE.LatheGeometry(p.map(([x,y]) => new THREE.Vector2(x,y)),lite ? 14 : 28), ring = (r, t) => new THREE.TorusGeometry(r,t,lite ? 5 : 8,lite ? 18 : 36), rod = (a, b, l, n = 8) => new THREE.CylinderGeometry(a,b,l,n);
  const rose = LOOK(0xff8fb0,{ b: 0xe0608f, gloss: .8, pearl: .5, noise: .06 }), silver = LOOK(0xdfe8ff,{ b: 0xa9b4e0, gloss: .9, pearl: .5, noise: .05, glow: .05 }), amber = LOOK(0xb566ee,{ b: 0x7a3cc8, gloss: 1, pearl: .25, noise: .05, glow: .05 }), jade = LOOK(0x62cfc6,{ b: 0x2f9d9c, gloss: .8, pearl: .35, noise: .1 }), coral = LOOK(0xff7a4d,{ b: 0xe84f5d, gloss: .4, pearl: .2, noise: .12 }), bristle = LOOK(0xfff0dc,{ b: 0xd9b48e, gloss: .2, noise: .1 });
  const all = {}, add = (id, make) => { const h = new Heap(), put = (g, look, ...at) => h.put(g,look,place(...at)); all[id] = { heap: h, pearls: make(put,h) ?? null }; };
  add('brush',put => {                                 // lies on its bristles, along x, a shell on its back
    put(ball,rose,.10,.115,0,[.155,.030,.095]); put(ring(1,.10),M.gold,.10,.108,0,[.152,.092,.10],Math.PI/2); put(ball,rose,-.16,.118,0,[.150,.018,.026]); put(ball,M.gold,-.045,.117,0,[.030,.026,.034]); put(ball,M.white,-.315,.118,0,.026); put(fan,M.cream,.10-.075,.142,0,[.075,.15,.05],-Math.PI/2,-Math.PI/2);
    const thin = rod(.0045,.0035,.085,lite ? 3 : 5); for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) { if (lite && (i+j)%2) continue; const x = i*.029, z = j*.030; if ((x/.14)**2+(z/.082)**2 < 1) put(thin,bristle,.10+x,.055,z); } });
  add('necklace',put => { const P = [], n = 30; for (let i = 0; i < n; i++) { const a = (i+.5)/n*TAU, s = Math.sin(a), c = Math.cos(a); P.push({ p: [c*.19*(1+.10*s),.030,s*.17-(s < 0 ? .03*s*s*(1-Math.abs(c)) : 0)], s: .0165+.0075*Math.max(0,-s), c: i%5 === 2 ? 0xffc2cf : 0xffffff }); }      // loose on the table, the largest pearls in front
    put(fan,M.gold,0,.022,.265-.44,[.055,.062,.05],-Math.PI/2+.1,0,Math.PI); return P; });
  add('perfume',put => { put(turned([[0,0],[.075,0],[.085,.012],[.118,.075],[.122,.125],[.095,.185],[.042,.222],[.034,.245]]),amber,0,0,0); put(turned([[.034,.238],[.050,.242],[.050,.262],[.030,.270],[.030,.300],[.044,.306],[.044,.318],[0,.322]]),M.gold,0,0,0); put(ball,M.white,0,.362,0,.050); put(fan,M.gold,0,.058,.116,[.045,.065,.06],.10);
    put(rod(.011,.011,.09),M.gold,.075,.285,0,1,0,0,Math.PI/2); put(ball,rose,.165,.275,0,[.062,.048,.048]); put(ball,M.gold,.228,.275,0,.014); });
  add('jar',put => { put(turned([[0,0],[.080,0],[.095,.010],[.140,.070],[.146,.105],[.128,.150],[.112,.160]]),jade,0,0,0); put(ring(.118,.010),M.gold,0,.160,0,1,Math.PI/2); put(ring(.088,.008),M.gold,0,.010,0,1,Math.PI/2); put(turned([[.120,.166],[.108,.196],[.060,.222],[0,.230]]),M.cream,0,0,0); for (let i = 0; i < 5; i++) { const a = i/5*TAU; put(fan,M.pink,Math.sin(a)*.137,.055,Math.cos(a)*.137,[.045,.058,.03],.05,a); } put(ball,M.white,0,.252,0,.030); });
  add('mirror',put => { const y = .36; put(ball,M.gold,0,y,0,[.150,.170,.022]); put(ball,silver,0,y,.010,[.126,.144,.018]); put(ring(1,.07),M.pink,0,y,.016,[.135,.153,.12]); put(rod(.020,.026,.20),M.gold,0,.10,0); put(ball,M.white,0,-.015,0,.032); for (let i = 0; i < 5; i++) { const a = (i-2)*.42; put(ball,M.white,Math.sin(a)*.158,y+Math.cos(a)*.178,.005,i === 2 ? .026 : .018); } put(fan,M.pink,0,.165,.018,[.055,.06,.05]); });
  add('star',put => { const s = new THREE.Shape(); for (let i = 0; i < 60; i++) { const a = i/60*TAU, r = .062+.075*Math.pow(.5+.5*Math.cos(a*5),1.5); s[i ? 'lineTo' : 'moveTo'](Math.sin(a)*r,Math.cos(a)*r); } s.closePath(); put(new THREE.ExtrudeGeometry(s,{ depth: .012, bevelEnabled: true, bevelSize: .014, bevelThickness: .018, bevelSegments: lite ? 1 : 3 }),coral,0,HIGH,0); put(ball,M.white,0,HIGH,.034,.030); for (let i = 0; i < 5; i++) { const a = i/5*TAU; for (const [r,k] of [[.058,.011],[.088,.008]]) put(ball,M.gold,Math.sin(a)*r,HIGH+Math.cos(a)*r,.030,k); } put(rod(.006,.006,.20),M.gold,0,HIGH,-.022,1,0,0,Math.PI/2); });
  return all; }

// A small star of light that comes and goes at each one, now here, now there: this one is for you
const glints = list => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('iAt',new THREE.InstancedBufferAttribute(new Float32Array(list.flat()),4)); g.instanceCount = list.length;
  const m = new THREE.Mesh(g,material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertex: `attribute vec4 iAt; varying vec2 vQ; varying float vF; void main() { float n = uTime/2.6+iAt.x*3.7+iAt.z*5.3, k = fract(n), i = floor(n); vQ = position.xy; vF = sin(min(1.,k*2.2)*3.1416); vF *= vF; vec4 c = viewMatrix*vec4(iAt.xyz+vec3(sin(i*2.4),.6+.5*sin(i*4.1),sin(i*5.7))*.09,1.); float d = length(c.xyz); vF *= exp(-d*.03)*smoothstep(.15,.5,d); c.xyz += normalize(-c.xyz)*min(.12,d*.3); c.xy += position.xy*iAt.w*(.5+.5*vF)*(1.+d*.06); gl_Position = projectionMatrix*c; }`,
    fragment: `varying vec2 vQ; varying float vF; void main() { vec2 q = abs(vQ); float r = length(vQ), a = max(0.,1.-r); float s = exp(-q.x*q.y*90.)*a*a+exp(-r*r*60.)*.9; gl_FragColor = vec4(vec3(1.,.90,.74)*s*vF*1.1,1.); }` })); m.frustumCulled = false; m.renderOrder = 14; return m; };

// spots: id -> { p, yaw, pitch }: where each one waits. copy(mesh): its twin in the mirror, if there is one
export function buildKeepsakes(kit, spots) {
  const { lit, pearls } = kit, made = shapes(kit), group = new THREE.Group(), items = Object.entries(spots).map(([id,{ p, yaw = 0, pitch = 0 }],i) => {
    const o = new THREE.Group(), { heap, pearls: list } = made[id]; o.add(new THREE.Mesh(heap.geo(),lit)); if (list) o.add(pearls(list)); o.position.copy(p); o.rotation.order = 'YXZ'; o.rotation.set(pitch,yaw,0); o.updateMatrix(); group.add(o); o.updateMatrixWorld(true);
    return { id, i, o, list, home: p.clone(), yaw, mid: V(0,id === 'mirror' ? .3 : HIGH,0).applyMatrix4(o.matrix), fly: 0, taken: false, twins: [] }; });
  const shine = glints(items.map(e => [...e.mid.toArray(),.16])), at = shine.geometry.attributes.iAt; group.add(shine);
  let spare = false; const show = e => { e.o.visible = !e.taken || e.fly > 0 || (spare && e.id === 'brush'); for (const m of e.twins) m.visible = !e.taken || (spare && e.id === 'brush'); at.setW(e.i,e.taken && !(spare && e.id === 'brush') ? 0 : .16); at.needsUpdate = true; };
  let rest = 0, held = null, heldT = 0; const d = V();
  function take(e, on, h) { e.taken = true; e.fly = h && e.id === 'brush' ? 0 : 1.5; rest = .7; show(e); on(e,items.filter(k => k.taken).length,items.length,h); }      // h: the hand that took it; the brush stays in it
  // one more of its shape, for a diver to hold or wear (src/dress.js); and whether the brush lies on the table again, for who owns it and has put it away
  const another = id => { const o = new THREE.Group(), g = items.find(e => e.id === id).o.children[0].geometry, k = new THREE.Mesh(g,lit); if (id === 'star') k.position.y = -HIGH; o.add(k); return o; }, brush = items.find(e => e.id === 'brush');
  return { group, items, pieces: { brush: () => another('brush'), star: () => another('star'), pearls: list => { const k = pearls(list); return k; } },
    waits(on) { on = on && brush.taken && brush.fly <= 0; if (on === spare) return; spare = on; brush.o.position.copy(brush.home); brush.o.rotation.y = brush.yaw; brush.o.scale.setScalar(1); rest = Math.max(rest,1); show(brush); },
    set(ids) { for (const e of items) { e.taken = ids.includes(e.id); e.fly = 0; e.o.position.copy(e.home); e.o.rotation.y = e.yaw; e.o.scale.setScalar(1); show(e); } },
    twin(copy) { for (const e of items) for (const m of e.o.children) { const c = copy(m); c.matrix.copy(e.o.matrix); c.visible = !e.taken; e.twins.push(c); } },
    // hands: those in sight, in VR; null where there are none: then looking at it from close by is enough
    update(dt, head, fwd, hands, on) { rest -= dt;
      for (const e of items) { if (e.fly <= 0) continue; e.fly -= dt; const k = 1-Math.max(0,e.fly)/1.5, go = Math.max(0,(k-.45)/.55)**2; e.o.position.copy(e.home); e.o.position.y += .28*Math.sin(Math.min(1,k/.45)*Math.PI/2); d.copy(head); d.y -= .35; e.o.position.lerp(d,go); e.o.rotation.y = e.yaw+k*k*7; e.o.scale.setScalar(Math.max(.001,1-go)); if (e.fly <= 0) show(e); }
      if (rest > 0) return; let best = null, l = hands ? REACH : 1.7; let by = null; for (const e of items) { if (e.taken && !(spare && e === brush && hands)) continue; if (hands) { for (const h of hands) { const q = h.world.distanceTo(e.mid); if (q < l) { l = q; best = e; by = h; } } } else { const q = d.subVectors(e.mid,head).length(); if (q < l && d.dot(fwd) > q*.93) { l = q; best = e; } } }
      heldT = best && best === held ? heldT+dt : 0; held = best; if (best && (hands || heldT > .35)) { if (best.taken) { rest = .7; on(best,0,0,by); } else take(best,on,by); } } };
}
