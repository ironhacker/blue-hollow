// Shared underwater lighting model. Every material goes through `applyWater` + `finish`,
// so rock, fish and ruins all sit in the same volume of lit water.
import * as THREE from 'three';
import { SUN, GRID, LIGHT_SCALE } from './world.js';

export const U = {
  uTime: { value: 0 }, uVol: { value: null }, uVolMin: { value: new THREE.Vector3(...GRID.min) }, uVolInv: { value: new THREE.Vector3() },
  uFogK: { value: new THREE.Vector3(.085, .026, .021) }, uTorchPos: { value: new THREE.Vector4(0, 0, 0, 0) }, uTorchDir: { value: new THREE.Vector3(0, 0, -1) },
  uGlow: { value: 1 }, uCaust: { value: null }, uDetail: { value: null }, uSunDir: { value: new THREE.Vector3(...SUN) }, uHead: { value: new THREE.Vector3() },
  uHandA: { value: new THREE.Vector4(0, -999, 0, 0) }, uHandB: { value: new THREE.Vector4(0, -999, 0, 0) }, uFine: { value: 1 }, uExp: { value: 1 }, uHaze: { value: 1 }, uFar: { value: 74 }, uLite: { value: 0 },
};

export const COMMON = /* glsl */`
precision highp sampler3D;
uniform float uTime, uGlow, uFine, uExp, uHaze, uFar, uLite; uniform sampler3D uVol; uniform vec3 uVolMin, uVolInv, uFogK, uTorchDir, uSunDir, uHead;
uniform vec4 uTorchPos, uHandA, uHandB; uniform sampler2D uCaust, uDetail;
vec4 vol(vec3 p) { vec4 c = texture(uVol, (p - uVolMin) * uVolInv); return vec4(c.rgb * c.rgb * ${LIGHT_SCALE.toFixed(1)}, c.a); }
vec3 openSea(vec3 d) { float t = smoothstep(-.8, .95, d.y); return mix(vec3(.004,.045,.14), vec3(.10,.55,.86), t*t); }
// what you see where nothing is close enough to draw: lit haze, or the open ocean past the cave mouth
vec3 distance_(vec3 d) {
  float tz = (104. - cameraPosition.z)/d.z, open = d.z > 0. ? smoothstep(85.,45.,tz) : 0.;
  vec3 haze = (vol(cameraPosition+d*16.).rgb*.5 + vol(cameraPosition+d*34.).rgb*.4)*vec3(.30,.76,1.)*exp(-uFogK*22.);
  if (open <= 0.) return haze;
  float a = atan(d.x, d.z), s = texture(uCaust, vec2(a*1.1 + uTime*.004, .3 + uTime*.003)).r + texture(uCaust, vec2(a*2.3 - uTime*.006, .7)).r;
  return mix(haze, openSea(d) + vec3(.16,.42,.50)*s*smoothstep(0.,.9,d.y)*.8, open);
}
vec3 applyWater(vec3 col, vec3 wp) {
  vec3 d = wp - cameraPosition; float l = length(d);
  vec3 s = vol(cameraPosition + d*(uLite > .5 ? .6 : .4)).rgb; if (uLite < .5) s = s*.55 + vol(wp).rgb*.45;
  // light scattered towards the eye picks up the colour of the water it crossed
  s *= vec3(.36,.80,1.0) * exp(-uFogK*l*.35);
  col = col*exp(-uFogK*l) + s*(1. - exp(-l*.034*uHaze));
  return l > uFar*.7 ? mix(col, distance_(d/l), smoothstep(uFar*.7, uFar*.97, l)) : col;   // melt into the haze before being culled
}
vec3 torch(vec3 wp, vec3 n) {
  if (uTorchPos.w <= 0.) return vec3(0.);
  vec3 L = uTorchPos.xyz - wp; float d = length(L); L /= d; float c = dot(-L, uTorchDir);
  float cone = smoothstep(.80,.985,c)*.85 + smoothstep(.45,.9,c)*.15;
  return vec3(1.,.90,.74) * uTorchPos.w * cone * (.25 + .75*max(dot(n,L),0.)) * exp(-uFogK*d*.8) / (1. + .022*d*d);
}
float caustic(vec3 p) {
  vec2 q = p.xz - uSunDir.xz/uSunDir.y*p.y; float t = uTime;
  float a = texture2D(uCaust, q*.105 + vec2(t*.013, t*.009)).r, b = texture2D(uCaust, q*.127 - vec2(t*.011, -t*.012) + .37).r;
  return .22 + 3.6*min(a,b);
}
vec3 sunLight(vec3 p, float vis, float ndl) { if (vis*ndl < .004) return vec3(0.); return vec3(4.9,4.9,4.2) * vis * ndl * caustic(p) * exp(p.y*.018); }
`;
const FINISH = /* glsl */`
vec3 finish(vec3 c) {
  c *= uExp; c = (c*(2.51*c + .03)) / (c*(2.43*c + .59) + .14);
  c = pow(clamp(c,0.,1.), vec3(1./2.2));
  return c + (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) - .5)/255.;
}
`;
export const INSTANCE = /* glsl */`
attribute vec3 iPos, iScl, iCol; attribute vec4 iQuat; attribute float iSeed;
vec3 qrot(vec4 q, vec3 v) { return v + 2.*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
`;
export function material({ vertex, fragment, uniforms = {}, ...rest }) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...uniforms }, vertexShader: COMMON + vertex, fragmentShader: COMMON + FINISH + fragment, ...rest });
}
