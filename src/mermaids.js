// Mermaids: every so often one swims through, keeping a little below the diver, then fades into the blue.
// Each is a sculpted model posed for swimming: head +z, back +y, fin at -z.
import * as THREE from 'three';
import { material } from './shaders.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LOOKS = ['silver', 'teal', 'koi', 'red'];
async function mermaidGeo(name) {                    // quantised: positions, uvs, normals, tags, indices
  const res = await fetch(fileURL(`assets/mermaid-${name}.dat`)); if (!res.ok) throw Error(`mermaid ${name}: HTTP ${res.status}`);
  const b = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), [n, m] = new Uint32Array(b, 0, 2), g = new THREE.BufferGeometry(); let o = 8;
  const put = (key, T, size) => { g.setAttribute(key, new THREE.BufferAttribute(new T(b, o, n*size), size, true)); o += n*size*T.BYTES_PER_ELEMENT; };
  put('position', Int16Array, 4); put('uv', Uint16Array, 2); put('normal', Int8Array, 4); put('aTag', Int8Array, 4); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, m), 1)); return g;
}
async function mermaidMap(name, color) { const img = await new THREE.ImageBitmapLoader().loadAsync(fileURL(`assets/mermaid-${name}.webp`)); const t = new THREE.Texture(img); t.flipY = false; t.generateMipmaps = true; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
export function buildMermaids(sdf, curve, onNear, bubble, lite) {
  // Her road: the swim route, dropped below the diver wherever there is room.
  const n = Math.round(curve.getLength()/4), P = []; for (let i = 0; i < n; i++) { const p = curve.getPointAt(i/n); p.y = Math.min(p.y,-1.8); const y0 = p.y; while (y0-p.y < 1.7) { p.y -= .1; if (sdf.at(p) < 1.15) { p.y += .1; break; } } P.push(p); }
  const Y = P.map(p => p.y); P.forEach((p,i) => { p.y = (Y[(i+n-1)%n]+2*Y[i]+Y[(i+1)%n])/4; sdf.push(p,.95); p.y = Math.min(p.y,-1.5); });
  const road = new THREE.CatmullRomCurve3(P, true, 'centripetal'); road.arcLengthDivisions = 600; const len = road.getLength();
  const u = { uShow: { value: 0 }, uBeat: { value: 0 }, uMap: { value: null }, uNor: { value: null }, uBump: { value: lite ? 0 : 1 } };
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material({ side: THREE.DoubleSide, uniforms: u,
    vertex: /* glsl */`attribute vec4 aTag; uniform float uBeat; varying vec3 vW,vN; varying vec2 vUv; varying vec2 vT; void main() { vec3 p = position*1.6, n = normal; vUv = uv; vT = aTag.zw;
      float k = smoothstep(.55,-1.25,p.z), A = .30*k*k + .010, ph = uBeat + p.z*2.9;            // one wave runs down her body into the fin
      float arm = abs(aTag.x)*1.1, h = max(0.,.75-p.z)*aTag.y;
      p.y += arm*arm*.055*sin(uBeat*.5 + sign(aTag.x)*.5); p.x += aTag.x*arm*.045*sin(uBeat*.5 + 1.2);
      p.y += h*(.055*sin(uTime*1.7 + p.z*7. + p.x*9.) + .05); p.x += h*.05*sin(uTime*1.3 + p.z*6. + p.y*8.);
      p.y += A*sin(ph) + .16*abs(p.x)*smoothstep(-.78,-1.0,p.z)*sin(ph - 1.2 - abs(p.x)*3.); n.z -= A*2.9*cos(ph)*n.y;
      vN = mat3(modelMatrix)*n; vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragment: /* glsl */`uniform sampler2D uMap,uNor; uniform float uShow,uBump; varying vec3 vW,vN; varying vec2 vUv; varying vec2 vT;
      void main() { if (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) > uShow) discard;
      vec3 N = normalize(vN), V = normalize(cameraPosition-vW);
      if (uBump > .5) { vec3 dx = dFdx(vW), dy = dFdy(vW); vec2 a = dFdx(vUv), b = dFdy(vUv); vec3 px = cross(dy,N), py = cross(N,dx), T = px*a.x + py*b.x, B = px*a.y + py*b.y; float m = inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
        vec3 t = texture2D(uNor,vUv).xyz*2.-1.; t.xy *= mix(.9,.35,vT.y); N = normalize(T*m*t.x - B*m*t.y + N*t.z); }
      if (dot(N,V) < 0.) N = normalize(N - 2.*dot(N,V)*V);
      vec4 v = vol(vW); vec3 alb = texture2D(uMap,vUv).rgb; alb = mix(alb,alb*alb,.25)*.60; float f = pow(1.-abs(dot(N,V)),3.), dim = 1.-smoothstep(.02,.30,dot(v.rgb,vec3(.33))), tail = vT.x;
      vec3 emi = alb*(.02 + (.05 + .30*f)*tail*uGlow*(1.+4.*dim));                               // her tail glimmers where it is dark
      vec3 L = v.rgb*(.85+.55*N.y) + sunLight(vW,v.a,.05+.5*max(dot(N,uSunDir),0.)) + torch(vW,N)*.7 + vec3(.06,.085,.10)*(1.+2.6*dim);
      vec3 H = normalize(V+uSunDir), S = (.05+.22*tail)*pow(max(dot(N,H),0.),28.)*(sunLight(vW,v.a,.6)*.5+v.rgb);
      gl_FragColor = vec4(finish(applyWater(alb*L + emi + S + v.rgb*.10*f, vW)),1.); }` }));
  mesh.rotation.order = 'YXZ'; mesh.visible = false; mesh.frustumCulled = false;
  const a = V(), b = V(), c = V(), g = V(); let wait = 9, trail = 0, s = 0, dir = 1, gone = 0, roll = 0, rollAt = 0, sang = false, look = Math.floor(Math.random()*LOOKS.length), ready = -1, busy = null;
  const nearest = head => { let k = 0, m = 1e9; for (let i = 0; i < n; i++) { const d = P[i].distanceToSquared(head); if (d < m) { m = d; k = i; } } return k/n*len; };
  const at = (x, o) => road.getPointAt((((x/len)%1)+1)%1, o);
  // Only one mermaid is in memory at a time; the next is fetched while nobody is about.
  function load(k) { return busy ??= (async () => { const id = LOOKS[k]+(lite ? '-lite' : ''); const [g, m, r] = await Promise.all([mermaidGeo(id), mermaidMap(id, true), lite ? null : mermaidMap(LOOKS[k]+'-n')]);
      mesh.geometry.dispose(); for (const t of [u.uMap.value, u.uNor.value]) { t?.dispose(); t?.image?.close?.(); } mesh.geometry = g; u.uMap.value = m; u.uNor.value = r; look = ready = k; })().catch(e => { console.warn(e); ready = -1; wait = 30; }).finally(() => { busy = null; }); }
  const next = () => load((look+1+Math.floor(Math.random()*(LOOKS.length-1)))%LOOKS.length);
  function start(head, from = 24, fwd) {     // she comes from wherever the diver is looking
    const s0 = nearest(head); dir = Math.random() < .5 ? 1 : -1; if (fwd) { at(s0+12,a).sub(head).normalize(); at(s0-12,b).sub(head).normalize(); dir = a.dot(fwd) > b.dot(fwd) ? -1 : 1; } s = s0-dir*from; gone = 0; sang = false; roll = 0; rollAt = from-3+Math.random()*9; u.uShow.value = 0; mesh.visible = true; }
  return { mesh, road, start, load, LOOKS, get ready() { return ready; }, get travelled() { return gone; }, update(dt, head, fwd) {
    if (!mesh.visible) { if (ready < 0 && !busy && wait < 12) next(); if ((wait -= dt) < 0 && ready >= 0) start(head, 24, fwd); return; }
    at(s,a); const d = a.distanceTo(head), v = 1.25 + 1.3*THREE.MathUtils.smoothstep(d,5,18); s += dir*v*dt; gone += v*dt; u.uBeat.value += dt*(1.6+v*1.1);
    at(s,a); at(s+dir*.9,b); at(s+dir*2.6,c); mesh.position.copy(a); const near = a.distanceTo(head); if (near < 2.2) { g.subVectors(a,head); if (g.lengthSq() < .01) g.set(0,-1,0); g.y -= .4; mesh.position.addScaledVector(g.normalize(), 2.2-near); sdf.push(mesh.position,.45); }   // in tight places she slips around you
     b.sub(a).normalize(); c.sub(a).normalize(); const yaw = Math.atan2(b.x,b.z); let turn = Math.atan2(c.x,c.z)-yaw; turn = Math.atan2(Math.sin(turn),Math.cos(turn));
    if (gone > rollAt && roll < 6.2832) roll = Math.min(6.2832, roll+dt*1.9);                 // one lazy barrel roll as she passes
    mesh.rotation.set(-Math.asin(b.y), yaw, -turn*.8 + roll-Math.sin(roll)*.6);
    if ((trail -= dt) < 0) { trail = .35+Math.random()*.5; bubble?.(mesh.position); }
    if (!sang && d < 22) { sang = true; onNear?.(); }
    const leaving = gone > 70 || (gone > 34 && d > 30); u.uShow.value = Math.min(1, Math.max(0, u.uShow.value + (leaving ? -dt : dt)*.4)); if (leaving && u.uShow.value <= 0) { mesh.visible = false; ready = -1; wait = 25+Math.random()*55; }
  } };
}
