// Long hair over your own shoulders, while you hold the mermaids' brush: look down and brush it smooth, anywhere. How tangled it is, is the same as in the mirror (buildTangles in src/self.js).
// Each lock is a thin tube bent along a curve from behind the ear over the shoulder to the chest; the top follows the head, the rest the body.
import * as THREE from 'three';
import { material } from './shaders.js';
import { MESSY } from './self.js';
import { hairOf } from './look.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x,y,z);
export function buildHair({ tangles, dress, player, lite, state }) {
  const n = lite ? 20 : 26, R = lite ? 5 : 8, L = lite ? 26 : 32, g = new THREE.InstancedBufferGeometry(), P = [], I = [], A = []; let s = 7; const r = () => (s = s*16807%2147483647)/2147483647;
  for (let i = 0; i <= L; i++) for (let j = 0; j <= R; j++) P.push(j/R,i/L,0); for (let i = 0; i < L; i++) for (let j = 0; j < R; j++) { const a = i*(R+1)+j, b = a+R+1; I.push(a,b,a+1,a+1,b,b+1); }
  for (const side of [-1,1]) for (let i = 0; i < n; i++) A.push(side,(i+.5)/n,r(),r());
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(A),4)); g.instanceCount = n*2;
  const u = { uTop: { value: new THREE.Matrix4() }, uBody: { value: new THREE.Matrix4() }, uMess: tangles.uniform, uLong: { value: 0 }, uBrush: { value: new THREE.Vector4() }, uDark: { value: V() }, uPale: { value: V() }, uFat: { value: lite ? 1.22 : 1 } }, mesh = new THREE.Mesh(g,material({ side: THREE.DoubleSide, uniforms: u, vertex: MESSY+/* glsl */`attribute vec4 iA; uniform mat4 uTop,uBody; uniform float uLong,uFat; uniform vec4 uBrush; varying vec3 vW,vN,vT,vK;
      vec3 path(float t, float m) { float s = iA.x, k = iA.y, a = iA.z, b = iA.w, q = 1.-t; vec3 p0 = (uTop*vec4(s*(.085+.012*a),-.02+.05*k,.075-.07*k,1.)).xyz, p1 = (uBody*vec4(s*(.125+.03*b),-.02-.03*a,.07-.16*k,1.)).xyz, p2 = (uBody*vec4(s*(.085+.085*k+.02*b),-.20,-.03-.12*sin(k*2.6)-.02*a,1.)).xyz, p3 = (uBody*vec4(s*(.06+.115*k),-.47-.07*a+.05*k,-.085-.06*sin(k*3.)+.02*b,1.)).xyz;
        vec3 p = q*q*q*p0+3.*q*q*t*p1+3.*q*t*t*p2+t*t*t*p3; float w = t*t; p += w*vec3(.022*sin(uTime*.9+a*3.+t*3.),0.,.022*sin(uTime*.7+k*4.+t*2.5)); p += smoothstep(.15,.9,t)*(.007+.014*m)*vec3(sin(t*(5.+15.*m)+b*6.28),.3*sin(t*19.+a*6.)*m,cos(t*(5.+13.*m)+a*6.28));
        vec3 d = p-uBrush.xyz; p += d/max(length(d),.02)*.022*uBrush.w*exp(-dot(d,d)*260.)*smoothstep(.1,.4,t); return p; }      // the locks part round the brush
      void main() { float t = position.y*uLong, a = position.x*6.28318, m = messy(-iA.x,t); vec3 p = path(t,m), T = normalize(path(t+.02,m)-path(t-.02,m)), F = normalize((uBody*vec4(0.,.15,-1.,0.)).xyz); F = normalize(F-T*dot(F,T)); vec3 X = cross(T,F); float w = (.0115+.006*iA.z)*uFat*(1.+.25*m)*pow(max(0.,sin(3.1416*min(1.,.12+position.y*.88))),.55)*(1.-.35*t), h = w*.55, rib = 1.+.10*cos(a*5.+t*3.+iA.w*6.); vec3 o = X*cos(a)*w*rib+F*sin(a)*h*rib; vW = p+o; vN = normalize(X*cos(a)/w+F*sin(a)/h); vT = T; vK = vec3(position.x,t,m); gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragment: /* glsl */`uniform vec3 uDark,uPale; varying vec3 vW,vN,vT,vK; void main() { vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V) < 0.) N = -N; vec4 v = vol(vW); v.rgb = mix(v.rgb,vec3(dot(v.rgb,vec3(.3,.5,.2)))*vec3(1.45,1.1,1.1),.7); float fib = .5+.28*sin(vK.x*44.+sin(vK.y*5.)*2.)+.22*sin(vK.x*97.+vK.y*4.); vec3 a = mix(uDark,uPale,fib*(.55+.45*vK.y)*(1.-.35*vK.z));
      vec3 L = v.rgb*(1.05+.6*N.y)+.06+min(torch(vW,N)*.4,vec3(.8))+v.rgb*.45*max(dot(N,V),0.), H = normalize(V+normalize(vec3(.1,1.,.2))); float th = dot(normalize(vT),H), sp = pow(max(0.,sqrt(1.-th*th)),60.)*(1.-.85*vK.z); vec3 c = a*L*1.25+vec3(.20,.15,.13)*sp*(.4+.6*fib)*(v.rgb*.9+.04); gl_FragColor = vec4(finish(applyWater(c,vW)),1.); }` }));
  mesh.frustumCulled = false; mesh.visible = false; const one = V(1,1,1), at = V(); let long = 0;
  // it flows down when you take the brush, and is gone when you put it away
  return { mesh, u, update(dt, on, xr) { long = THREE.MathUtils.clamp(long+(on ? dt/1.4 : -dt/.7),0,1); mesh.visible = long > 0; if (!mesh.visible) return; { const [r,g,b] = hairOf(state.look); u.uDark.value.set(r,g,b).multiplyScalar(.6); u.uPale.value.set(r,g,b).multiplyScalar(1.7).addScalar(.022); } u.uLong.value = .1+.9*THREE.MathUtils.smoothstep(long,0,1); dress.body.updateMatrixWorld(true); u.uBody.value.copy(dress.body.matrixWorld); u.uTop.value.compose(player.head,player.quat,one);
    if (on && xr) { dress.bristles(at); u.uBrush.value.set(at.x,at.y,at.z,1); } else u.uBrush.value.w = 0; } };
}
