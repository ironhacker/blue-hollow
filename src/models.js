// Sculpted models: compact meshes and pictures made outside the game. Head +z, back +y.
import * as THREE from 'three';
import { material } from './shaders.js';

// every sculpted file on its way, so the store app can wait for the animals before it begins
export const loads = { asked: 0, done: 0 }; export const track = p => { loads.asked++; const f = () => { loads.done++; }; p.then(f,f); return p; };
export const modelGeo = name => track(readGeo(name)), modelMap = (name, color) => track(readMap(name,color));
export const fileGeo = readGeo;
async function readGeo(name, extra = []) {               // quantised: positions, uvs, normals, tags, indices
  const res = await fetch(fileURL(`assets/${name}.dat`)); if (!res.ok) throw Error(`${name}: HTTP ${res.status}`);
  const b = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), [n, m] = new Uint32Array(b, 0, 2), g = new THREE.BufferGeometry(); let o = 8;
  const put = (key, T, size) => { g.setAttribute(key, new THREE.BufferAttribute(new T(b, o, n*size), size, true)); o += n*size*T.BYTES_PER_ELEMENT; };
  put('position', Int16Array, 4); put('uv', Uint16Array, 2); put('normal', Int8Array, 4); put('aTag', Int8Array, 4); for (const k of extra) put(k, Int8Array, 4); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o, m), 1)); return g;
}
// Quest 2: the same corners with far fewer triangles, for things a long way off (made by tools/dev/models/far-shapes.mjs). One list per piece.
export const farShapes = name => track(fetch(fileURL(`assets/${name}-far.dat`)).then(res => { if (!res.ok) throw Error(`${name}-far: HTTP ${res.status}`); return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(b => {
  const n = new Uint32Array(b,0,1)[0], len = new Uint32Array(b,4,n); let o = 4+n*4; return [...len].map(k => { const a = new Uint16Array(b,o,k); o += k*2; return a; }); }));
export const simpler = (g, list) => { const f = new THREE.BufferGeometry(); Object.assign(f.attributes,g.attributes); f.setIndex(new THREE.BufferAttribute(list,1)); f.boundingSphere = g.boundingSphere; return f; };
async function readMap(name, color) { const img = await new THREE.ImageBitmapLoader().loadAsync(fileURL(`assets/${name}.webp`)); const t = new THREE.Texture(img); t.flipY = false; t.generateMipmaps = true; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
// Turns N by the normal map, without stored tangents.
export const BUMP = /* glsl */`vec3 bump(sampler2D m, vec3 N, vec3 w, vec2 uv, float k) { vec3 dx = dFdx(w), dy = dFdy(w); vec2 a = dFdx(uv), b = dFdy(uv); vec3 px = cross(dy,N), py = cross(N,dx), T = px*a.x + py*b.x, B = px*a.y + py*b.y;
  float s = inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)); vec3 t = texture2D(m,uv).xyz*2.-1.; t.xy *= k; return normalize(T*s*t.x - B*s*t.y + N*max(t.z,.05)); }`;

// The whale, turtles and dolphins. flap: [fin reach, beats, body wave]; unit: metres per 1.0 of stored position.
const FAR = ['manta','turtle','whale','whaleshark'], cache = {}; let phase = 0;
export function animal(name, { unit, size, flap, alb = .75, shine = .1, lite, mapLite, fishlike, arms, glow, ship }) {
  const u = { uMap: { value: null }, uNor: { value: null }, uFlap: { value: new THREE.Vector3(...flap) }, uDim: { value: new THREE.Vector4(unit, size, phase++*1.7, alb) }, uShine: { value: shine }, uLamp: { value: glow || 0 }, ...(arms && { uBlush: { value: new THREE.Vector4(1,.4,.5,0) }, uWave: { value: 9 } }), ...ship };
  const m = new THREE.Mesh(new THREE.BufferGeometry(), material({ side: THREE.DoubleSide, uniforms: u, defines: { ...(!lite && { BUMPY: 1 }), ...(fishlike && { FISHLIKE: 1 }), ...(arms && { ARMS: 1 }), ...(ship && { SHIP: 1 }), ...(glow && { GLOWS: 1 }) },
    vertex: /* glsl */`attribute vec4 aTag; uniform vec3 uFlap; uniform vec4 uDim; varying vec3 vW,vN;
      #ifdef ARMS
      varying vec3 modelTop;
      #endif
      #ifdef SHIP
      uniform vec4 uLamps[3], uWake, uKeel; varying vec3 vLamp;      // her three lamps and how brightly each burns; the glow that runs along her: how far it is, how strong; the line it runs along
      #endif
      varying vec2 vUv; void main() { vec3 p = position*uDim.x, n = normal; vUv = uv;
      #ifdef ARMS
      modelTop = (modelMatrix*vec4(0.,.55*uDim.y,0.,1.)).xyz;
      #endif
      float t = uTime*uFlap.y + uDim.z, q = p.z/uDim.y, k = max(0.,.35-q);
      #ifdef ARMS
      // the octopus: each arm curls in its own time, tips trailing; the head breathes. aTag: reach along the arm, its direction, head
      float f = aTag.x, a = aTag.y*2.7 + aTag.z*4.1, h = aTag.w*sin(t*.8); p.y += uDim.y*(f*f*(.09+.09*sin(t - f*2.6 + a)) + .012*h); p.xz += vec2(-aTag.z,aTag.y)*uDim.y*f*f*.11*sin(t*.63 - f*3. + a*1.7); p.xz *= 1.+.025*h;
      #else
      float f = aTag.x; p.y += f*uDim.y*.4*uFlap.x*sin(t - f*1.6 + q*3.); p.z -= abs(f)*uDim.y*.08*uFlap.x*cos(t - f*1.6); n.x -= sign(p.x)*step(.02,f)*uFlap.x*sin(t - f*1.6)*n.y;      // fins
      float w = uFlap.z*k*k*uDim.y*.4; // the wave down the body
      float bend = w*5./uDim.y*cos(t - q*5.) + uFlap.z*k*.8*sin(t - q*5.);
      #ifdef FISHLIKE
      p.x += w*sin(t - q*5.); n.z += bend*n.x;      // sharks sweep the tail from side to side; whales and dolphins beat it up and down
      #else
      p.y += w*sin(t - q*5.); n.z += bend*n.y;
      #endif
      #endif
      vN = mat3(modelMatrix)*n; vec4 o = modelMatrix*vec4(p,1.); vW = o.xyz;
      #ifdef SHIP
      vLamp = vec3(0.); float close = 1e9; vec3 m = normalize(vN); for (int i = 0; i < 3; i++) { vec3 to = uLamps[i].xyz-vW; float r = length(to); vLamp.x += uLamps[i].w/(1.+.7*r*r)*(.3+.7*max(dot(m,to/r),0.)); if (r < close) { close = r; vLamp.y = uLamps[i].w; } }
      vLamp.y = mix(1.,.03+1.25*vLamp.y,uWake.z); float s = (dot(vW,uKeel.xyz)+uKeel.w-uWake.x)/2.2; vLamp.z = exp(-s*s)*uWake.y;
      #endif
      gl_Position = projectionMatrix*viewMatrix*o; }`,
    fragment: BUMP + /* glsl */`uniform sampler2D uMap,uNor; uniform vec4 uDim; uniform float uShine,uLamp;
      #ifdef ARMS
      varying vec3 modelTop; uniform vec4 uBlush; uniform float uWave;      // a colour that washes over the octopus from the head down when it is touched
      #endif
      #ifdef SHIP
      varying vec3 vLamp; uniform vec4 uWake;
      #endif
      varying vec3 vW,vN; varying vec2 vUv; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition-vW);
      #ifdef BUMPY
      N = bump(uNor,N,vW,vUv,1.);
      #endif
      if (dot(N,V) < 0.) N = normalize(N - 2.*dot(N,V)*V);
      vec4 v = vol(vW); vec3 alb = texture2D(uMap,vUv).rgb; vec3 lamp = vec3(0.);
      #ifdef GLOWS
      // blue near zero marks lamp light (see pack-ship.py); turquoise spots shine too
      lamp = vec3(1.,.36,.075)*max(alb.r,.2)*smoothstep(.030,.008,alb.b/max(alb.r,.02))*smoothstep(.05,.3,alb.r)*uLamp*(1.+.07*sin(uTime*2.3+uDim.z)+.05*sin(uTime*5.1)) + alb*smoothstep(.06,.25,min(alb.g,alb.b)-alb.r)*uLamp*.5;
      #endif
      #ifdef ARMS
      { float w = uWave - distance(vW,modelTop), on = uBlush.w*smoothstep(0.,.35,w)*(.75+.25*sin(w*14.)); alb = mix(alb,(dot(alb,vec3(.35))+.10)*2.2*uBlush.rgb,on); lamp += uBlush.rgb*on*.16; }
      #endif
      alb = mix(alb,alb*alb,.2)*uDim.w; vec3 S = sunLight(vW,v.a,.06+.70*max(dot(N,uSunDir),0.)), L = v.rgb*(1.15+.75*N.y) + S + torch(vW,N)*2.2;
      #ifdef SHIP
      float own = smoothstep(.05,.02,alb.b/max(alb.r,.02))*smoothstep(.1,.3,alb.r); alb *= mix(1.,min(1.,.16+vLamp.y),own*uWake.z); lamp *= vLamp.y; L += vec3(6.,3.2,1.2)*vLamp.x + vec3(5.5,3.1,1.1)*vLamp.z;
      #endif
      vec3 H = normalize(V+uSunDir); gl_FragColor = vec4(finish(applyWater(alb*L + uShine*pow(max(dot(N,H),0.),24.)*(S+v.rgb) + v.rgb*.25*pow(1.-abs(dot(N,V)),4.) + lamp,vW)),1.); }` }));
  m.rotation.order = 'YXZ'; m.frustumCulled = false; m.userData.model = name; const id = name+(lite ? '-lite' : '');
  cache[id] ??= Promise.all([modelGeo(id), modelMap(lite && mapLite ? id : name, true), lite ? null : modelMap(name+'-n'), lite && FAR.includes(name) ? farShapes(id).catch(e => console.warn(e)) : null]).then(([g,a,b,f]) => [g,a,b,f && simpler(g,f[0])]);
  m.userData.ready = cache[id].then(([g, a, b, f]) => { m.geometry = g; if (f) { m.userData.lod = [g,f]; m.userData.farAt = Math.max(28,Math.min(36,unit*12)); } u.uMap.value = a; u.uNor.value = b; return true; }).catch(e => { console.warn(e); return false; });
  return m;
}
