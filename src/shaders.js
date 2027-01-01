// Shared underwater lighting model. Every material goes through `applyWater` + `finish`,
// so rock, fish and ruins all sit in the same volume of lit water.
import * as THREE from 'three';
import { SUN, GRID, LIGHT_SCALE } from './world.js';

export const U = {
  uTime: { value: 0 }, uVol: { value: null }, uVolMin: { value: new THREE.Vector3(...GRID.min) }, uVolInv: { value: new THREE.Vector3() },
  uFogK: { value: new THREE.Vector3(.085, .026, .021) }, uTorchPos: { value: new THREE.Vector4(0, 0, 0, 0) }, uTorchDir: { value: new THREE.Vector3(0, 0, -1) }, uTorchCol: { value: new THREE.Vector3(1, .90, .74) }, uTorchWide: { value: 0 },      // wide: 1 for the captain's lantern, which shines all round
 
  uGlow: { value: 1 }, uCaust: { value: null }, uDetail: { value: null }, uSunDir: { value: new THREE.Vector3(...SUN) }, uHead: { value: new THREE.Vector3() },
  uHandA: { value: new THREE.Vector4(0, -999, 0, 0) }, uHandB: { value: new THREE.Vector4(0, -999, 0, 0) }, uFine: { value: 1 }, uExp: { value: 1 }, uHaze: { value: 1 }, uFar: { value: 74 }, uLite: { value: 0 }, uCave: { value: 0 }, uBow: { value: 1 }, uDusk: { value: 0 },
  uTouch: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -999, 0, 0)) },   // touched anemones: where, and how far closed
};

export const COMMON = /* glsl */`
precision highp sampler3D;
uniform float uTime, uGlow, uFine, uExp, uHaze, uFar, uLite, uCave, uBow, uDusk, uTorchWide; uniform sampler3D uVol; uniform vec3 uVolMin, uVolInv, uFogK, uTorchDir, uTorchCol, uSunDir, uHead;
uniform vec4 uTorchPos, uHandA, uHandB; uniform sampler2D uCaust, uDetail;
vec4 vol(vec3 p) { vec4 c = texture(uVol, (p - uVolMin) * uVolInv); return vec4(c.rgb * c.rgb * ${LIGHT_SCALE.toFixed(1)}, c.a); }
vec3 openSea(vec3 d) { float t = smoothstep(-.8, .95, d.y); return mix(vec3(.004,.045,.14), vec3(.10,.55,.86), t*t); }
vec3 dusky(vec3 c) { return c*mix(vec3(1.),vec3(.17,.12,.25),uDusk); }      // uDusk: evening over the temple courtyard (src/court.js), 0 everywhere else
vec3 skyCol(vec3 d) {
  float u = max(d.y, 0.); vec3 c = mix(vec3(.80,1.05,1.25), vec3(.13,.38,.95), pow(u, .55)); float s = max(dot(d,uSunDir),0.);
  vec2 q = d.xz/(u + .22); float w = texture2D(uDetail, q*.10 + uTime*.0012).b*.6 + texture2D(uDetail, q*.23 - uTime*.0016).b*.4;
  c = mix(c, vec3(1.45,1.45,1.42)*(.75+.45*w), smoothstep(.50,.78,w)*smoothstep(.02,.22,u)*.85); // a rainbow over the sea, framed for someone at the tide pools (the real sun is too high for one)
  float deg = degrees(acos(clamp(dot(d, vec3(.150,-.208,.967)),-1.,1.))), r1 = (deg-39.5)/3.2, r2 = (52.5-deg)/4.2;
  if (uBow > .01 && d.z > 0. && deg < 54.) { vec3 k1 = (vec3(r1)-vec3(.84,.52,.20))*3.4, k2 = (vec3(r2)-vec3(.84,.52,.20))*3.4; float up = uBow*smoothstep(-.01,.10,d.y)*(.85+.15*sin(uTime*.11));
    c = mix(c, c*.72, .5*up*(exp(-k1.g*k1.g*.4))) + up*(.62*exp(-k1*k1) + .13*exp(-k2*k2)) + up*.05*step(deg,39.5); }
  if (uDusk > 0.) {                                   // sunset behind the sundial, violet above, then stars
    float west = pow(max(dot(normalize(d.xz+1e-4),vec2(-.345,-.939)),0.),2.); vec3 e = mix(vec3(.62,.27,.20)+vec3(.75,.24,.02)*west,vec3(.30,.13,.34),smoothstep(0.,.34,u)); e = mix(e,vec3(.045,.045,.20),smoothstep(.22,.95,u)); e = mix(e,e*.7+vec3(.42,.15,.13)*(.35+west)*exp(-u*1.4),smoothstep(.50,.78,w)*smoothstep(.02,.22,u)*.8);
    vec2 g = d.xz/(u+.35)*15., i = floor(g); float h = fract(sin(dot(i,vec2(127.1,311.7)))*43758.5), k = fract(h*91.7); vec2 o = g-i-.5-.85*(vec2(k,fract(h*37.3))-.5); e += vec3(.95,.97,1.2)*step(.68,h)*exp(-dot(o,o)*mix(900.,260.,k*k))*(.6+.4*sin(uTime*(1.+2.*k)+h*60.))*smoothstep(.10,.45,u)*smoothstep(.55,1.,uDusk)*1.3;
    c = mix(c,e,smoothstep(0.,1.,uDusk)); s *= 1.-smoothstep(0.,.35,uDusk); }
  return (c + vec3(1.,.9,.7)*(pow(s,900.)*30. + pow(s,30.)*.35))*2.7; }
// what you see where nothing is close enough to draw: lit haze, or the open ocean past the cave mouth
vec3 distance_(vec3 d) {
  float tz = (104. - cameraPosition.z)/d.z, open = d.z > 0. ? smoothstep(85.,45.,tz) : 0.;
  vec3 haze = (vol(cameraPosition+d*16.).rgb*.5 + vol(cameraPosition+d*34.).rgb*.4)*vec3(.30,.76,1.)*exp(-uFogK*22.);
  if (open <= 0.) return haze;
  float a = atan(d.x, d.z), s = texture(uCaust, vec2(a*1.1 + uTime*.004, .3 + uTime*.003)).r + texture(uCaust, vec2(a*2.3 - uTime*.006, .7)).r;
  return mix(haze, openSea(d) + vec3(.16,.42,.50)*s*smoothstep(0.,.9,d.y)*.8, open);
}
vec3 applyWater(vec3 col, vec3 wp) {
  vec3 a = cameraPosition, d = wp - a; float l;
  if (a.y > 0.) {                                    // looking from the air: only the stretch below the surface is water
    if (wp.y >= 0.) { l = length(d); return mix(col, dusky(vec3(1.9,2.6,3.2)), (1.-exp(-l*.003))*(1.-uCave)); }
    a += d*(a.y/(a.y - wp.y)); d = wp - a; l = length(d); vec3 k = uFogK*.8; return (col*exp(-k*l) + vol(a + d*.6).rgb*vec3(.22,.80,1.)*(1.-exp(-l*.045)))*(1. + .9*smoothstep(0.,2.5,l))*mix(vec3(1.),vec3(.10,.16,.34),uDusk);
  }
  l = length(d);
  vec3 s = vol(cameraPosition + d*(uLite > .5 ? .6 : .4)).rgb; if (uLite < .5) s = s*.55 + vol(wp).rgb*.45;
  // light scattered towards the eye picks up the colour of the water it crossed
  s *= vec3(.36,.80,1.0) * exp(-uFogK*l*.35);
  col = col*exp(-uFogK*l) + s*(1. - exp(-l*.034*uHaze));
  return l > uFar*.7 ? mix(col, distance_(d/l), smoothstep(uFar*.7, uFar*.97, l)) : col;   // melt into the haze before being culled
}
vec3 torch(vec3 wp, vec3 n) {
  if (uTorchPos.w <= 0.) return vec3(0.);
  vec3 L = uTorchPos.xyz - wp; float d = length(L); L /= d; float c = dot(-L, uTorchDir);
  float cone = mix(smoothstep(.80,.985,c)*.85 + smoothstep(.45,.9,c)*.15, .5, uTorchWide);
  return uTorchCol * uTorchPos.w * cone * (.25 + .75*max(dot(n,L),0.)) * exp(-uFogK*d*.8) / (1. + .022*d*d);
}
float caustic(vec3 p) {
  vec2 q = p.xz - uSunDir.xz/uSunDir.y*p.y; float t = uTime;
  float a = texture2D(uCaust, q*.105 + vec2(t*.013, t*.009)).r, b = texture2D(uCaust, q*.127 - vec2(t*.011, -t*.012) + .37).r;
  return mix(.22 + 3.6*min(a,b), 1., smoothstep(-.05,.1,p.y));
}
vec3 sunLight(vec3 p, float vis, float ndl) { if (vis*ndl < .004) return vec3(0.); return vec3(4.9,4.9,4.2) * vis * ndl * caustic(p) * exp(min(p.y,0.)*.018); }
`;
const FINISH = /* glsl */`
vec3 finish(vec3 c) {
  c *= uExp; c = (c*(2.51*c + .03)) / (c*(2.43*c + .59) + .14);
  c = pow(clamp(c,0.,1.), vec3(1./2.2));
  return c + (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) - .5)/255.;
}
`;
export const INSTANCE = /* glsl */`
uniform vec4 uTouch[8];
// one slow swell crossing the reef, so neighbours move in turn; lag lets tips trail behind
vec2 swell(vec3 at, float lag) { float t = uTime - lag, a = at.x*.23 + at.z*.17 + at.y*.08; return vec2(.8*sin(t*.8 - a) + .25*sin(t*1.9 - a*2.3), .6*cos(t*.62 - a*.8) + .22*sin(t*1.5 - a*1.9)); }
attribute vec3 iPos, iScl, iCol; attribute vec4 iQuat; attribute float iSeed;
vec3 qrot(vec4 q, vec3 v) { return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
`;
export function material({ vertex, fragment, uniforms = {}, ...rest }) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: COMMON + vertex, fragmentShader: COMMON + FINISH + fragment, ...rest });
}
