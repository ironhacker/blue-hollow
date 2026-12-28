// Two small tileable textures, generated at start-up.
import * as THREE from 'three';
import { rng } from './world.js';

function tileNoise(seed) {                           // periodic value noise
  const r = rng(seed), T = new Float32Array(65536).map(() => r());
  return (x, y, p) => { const X = Math.floor(x), Y = Math.floor(y); let u = x-X, v = y-Y; u = u*u*(3-2*u); v = v*v*(3-2*v);
    const g = (a, b) => T[((a%p+p)%p) + ((b%p+p)%p)*256]; return (g(X,Y)*(1-u) + g(X+1,Y)*u)*(1-v) + (g(X,Y+1)*(1-u) + g(X+1,Y+1)*u)*v; };
}
function worley(seed, p) {
  const r = rng(seed), pts = Array.from({ length: p*p }, () => [r(), r()]);
  return (x, y) => { x *= p; y *= p; const X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = pts[((X+i+p)%p) + ((Y+j+p)%p)*p], dx = X+i+q[0]-x, dy = Y+j+q[1]-y, d = Math.sqrt(dx*dx+dy*dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
    return [a, b]; };
}
const wrap = (data, s, aniso) => { const t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };

let caustics; export const causticTexture = () => caustics ??= paintCaustics();      // the store app's lobby needs it first
function paintCaustics() {
  const S = 256, d = new Uint8Array(S*S*4), w1 = worley(5, 6), w2 = worley(8, 11), n = tileNoise(3);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x/S, v = y/S, a = u + .05*(n(u*6,v*6,6)-.5), b = v + .05*(n(u*6+9,v*6,6)-.5);
    const e = q => { const [f, g] = q; return Math.exp(-(g-f)*7.5); }, c = Math.min(1, e(w1(a,b))*.85 + e(w2(b,a))*.3), o = (x+y*S)*4;
    d[o] = d[o+1] = d[o+2] = 255*c*c; d[o+3] = 255;
  }
  return wrap(d, S, 1);
}
export function detailTexture() {                    // rg = normal, b = height, a = grain
  const S = 512, h = new Float32Array(S*S), g = new Float32Array(S*S), n = tileNoise(11), w = worley(21, 9), d = new Uint8Array(S*S*4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x/S, v = y/S; let f = 0, a = .5; for (let o = 0, p = 5; o < 6; o++, p *= 2, a *= .55) { const q = n(u*p+o*17, v*p, p); f += a*(o ? 1 - Math.abs(2*q - 1) : .4 + .5*q); };
    const [p, q] = w(u + .03*n(u*8,v*8,8), v + .03*n(u*8+31,v*8,8)); h[x+y*S] = f*.75 + Math.min(.08, (q-p)*.5); g[x+y*S] = n(u*128,v*128,128);
  }
  let lo = 9, hi = -9; for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const o = x+y*S, X = (x+1)%S+y*S, Y = x+((y+1)%S)*S, nx = (h[o]-h[X])*22, ny = (h[o]-h[Y])*22, l = Math.hypot(nx,ny,1);
    d[o*4] = 127.5+127.5*nx/l; d[o*4+1] = 127.5+127.5*ny/l; d[o*4+2] = 255*(h[o]-lo)/(hi-lo); d[o*4+3] = 255*g[o];
  }
  return wrap(d, S, 4);
}
