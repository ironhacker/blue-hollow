// Treasures you can see: the glowing trail, the dolphin friend and the manta that gives rides.
import * as THREE from 'three';
import { material } from './shaders.js';
import { animal } from './models.js';
import { POINT_SCALE } from './scenery.js';

const V = () => new THREE.Vector3();
const face = (m, dir, dt, bank = 0) => { const yaw = Math.atan2(dir.x,dir.z); let d = yaw-m.rotation.y; d = Math.atan2(Math.sin(d),Math.cos(d)); const k = Math.min(1,dt*3.5); m.rotation.y += d*k; m.rotation.x += (-Math.asin(THREE.MathUtils.clamp(dir.y,-.8,.8))-m.rotation.x)*k; m.rotation.z += (THREE.MathUtils.clamp(-d*1.4,-.5,.5)*(1-bank)-m.rotation.z)*k; };

export function buildTrail() {
  const N = 220, at = new Float32Array(N*4).fill(-999), birth = new Float32Array(N).fill(-99), g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(at,4).setUsage(THREE.DynamicDrawUsage), born = new THREE.BufferAttribute(birth,1).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N*3),3)); g.setAttribute('aP',pos); g.setAttribute('aT',born);
  const mesh = new THREE.Points(g, material({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: POINT_SCALE },
    vertex: `attribute vec4 aP; attribute float aT; uniform float uPx; varying vec3 vC; void main() { float a = (uTime-aT)/2.6, s = aP.w; vec3 p = aP.xyz + a*vec3(.10*sin(s*40.+uTime),.12+.1*s,.10*cos(s*50.+uTime)); vec4 v = viewMatrix*vec4(p,1.); float e = a < 0. || a > 1. ? 0. : (1.-a)*(1.-a);
      vC = mix(vec3(.15,.9,1.),mix(vec3(.6,.4,1.),vec3(1.,.8,.45),step(.75,s)),step(.45,s))*e*.55*(.65+.35*sin(uTime*9.+s*60.)); gl_Position = e > 0. ? projectionMatrix*v : vec4(0.,0.,2.,1.); gl_PointSize = clamp(uPx*(.016+.026*s)*(.5+.5*e)/max(.15,-v.z),1.5,34.); }`,
    fragment: `varying vec3 vC; void main() { float q = length(gl_PointCoord-.5)*2.; if (q > 1.) discard; gl_FragColor = vec4(vC*(pow(1.-q,3.)*1.6+.12*(1.-q)),1.); }` })); mesh.frustumCulled = false; mesh.renderOrder = 26; mesh.visible = false;
  let k = 0; const last = [V(),V(),V()], p = V(), d = V();
  return { mesh, update(t, points) { let dirty = false; points.forEach((q,i) => { if (!q) return; const L = last[i]; const gap = L.distanceTo(q); if (gap < .045) return; if (gap < 1.2) { d.subVectors(q,L); for (let n = 0, m = Math.min(5,Math.ceil(gap/.05)); n < m; n++) { p.copy(L).addScaledVector(d,(n+Math.random())/m); const o = k++%N; at.set([p.x+(Math.random()-.5)*.05,p.y+(Math.random()-.5)*.05,p.z+(Math.random()-.5)*.05,Math.random()],o*4); birth[o] = t; dirty = true; } } L.copy(q); }); if (dirty) pos.needsUpdate = born.needsUpdate = true; } };
}

export function buildDolphinFriend(sdf, lite) {
  // It lives in the open sea: it comes in to meet you at Ocean's Edge and the Tide Garden, and heads back out when you go into the caves.
  // spot: while you are in a side room too small for it (the Shell Grotto), it swims its rounds there, outside, and comes to you again when you are out.
  const SIZE = .6, SEA = new THREE.Vector3(33,-14,125); let mesh = null; const group = new THREE.Group(), vel = V(), want = V(), g = V(), q = V(); let a = 0, there = false, petted = 0, leaving = 0; group.visible = false;
  return { group, get mesh() { return mesh; }, by: p => there && mesh.position.distanceTo(p) < 16, update(dt, on, diver, hands, felt, spot) {
    const head = spot && on ? spot : diver;
    if (!on) { if (!there) return; leaving += dt; const p = mesh.position; if (leaving > 7 || p.distanceTo(head) > 30) { group.visible = there = false; return; } g.subVectors(SEA,p).setLength(4.5); vel.lerp(g,Math.min(1,dt*1.5)); p.addScaledVector(vel,dt); sdf.push(p,.8); p.y = Math.min(p.y,-.7); mesh.scale.setScalar(SIZE*Math.min(1,Math.max(.001,7-leaving))); face(mesh, g.copy(vel).normalize(), dt); return; } if (!mesh) { mesh = animal('dolphin', { unit: 1.4603, size: 2.9, flap: [.2,3.2,.62], alb: .6, shine: .22, lite }); group.add(mesh); }
    leaving = 0; mesh.scale.setScalar(SIZE); group.visible = true; const p = mesh.position; if (!there || p.distanceTo(head) > 34) { g.subVectors(SEA,head).normalize(); p.copy(head); for (let k = 0; k < 16; k++) { want.copy(p).add(g); if (want.y > -1) want.y = -1; if (sdf.at(want) < 1) break; p.copy(want); } p.y = Math.min(p.y,-1); sdf.push(p,.8); vel.set(0,0,.5); there = true; }
    a += dt*.42; want.set(head.x+Math.cos(a)*2.7, Math.min(-.75,head.y-.25+Math.sin(a*1.7)*.7), head.z+Math.sin(a)*2.7); sdf.push(want,.8); want.y = Math.min(want.y,-.7);      // loops round you, always moving
    g.subVectors(want,p).multiplyScalar(1.3).clampLength(0,5.5); vel.lerp(g,Math.min(1,dt*1.8)); p.addScaledVector(vel,dt); sdf.push(p,.55); p.y = Math.min(p.y,-.5);
    q.subVectors(p,diver); const near = q.length(); if (near < 1.35) p.addScaledVector(near > .01 ? q.divideScalar(near) : q.set(1,0,0), Math.min(1.35-near,dt*3));
    if (vel.lengthSq() > .01) face(mesh, g.copy(vel).normalize(), dt);
    petted -= dt; hands.forEach((h,i) => { if (petted < 0 && h.distanceTo(p) < .6) { petted = 2.5; felt?.(i); } });
  } };
}

export function buildRide(lite) {                    // one manta, waiting out of sight until called; it slides in beneath you, and swims off when you let go
  const SIZE = .56; let mesh = null; const group = new THREE.Group(), dir = V(), was = V(), to = V(); let k = 0, off = 0; group.visible = false;
  return { group, update(dt, on, head) {
    if (on && !mesh) { mesh = animal('manta', { unit: 2.1032, size: 4.2, flap: [.34,1.5,.10], alb: .9, lite }); group.add(mesh); }
    if (on) { if (!k) { was.copy(head); dir.set(0,0,1); } off = 0; k = Math.min(1,k+dt/2.5); to.subVectors(head,was); was.copy(head); if (to.length() > dt*.3 && to.length() < 1) dir.lerp(to.normalize(),Math.min(1,dt*2)).normalize(); const e = 1-k*k*(3-2*k);
      mesh.position.copy(head).addScaledVector(dir,.35-e*5); mesh.position.y = Math.min(head.y-1.15-e*1.2,-.55); mesh.scale.setScalar(SIZE*Math.min(1,k*2)); face(mesh,dir,dt); group.visible = true; }
    else if (k) { off += dt; mesh.position.addScaledVector(dir,dt*2.6); mesh.position.y -= dt*.5; mesh.scale.setScalar(SIZE*Math.max(.001,Math.min(1,(4-off)))); if (off > 4) { k = 0; group.visible = false; } }
  } };
}
