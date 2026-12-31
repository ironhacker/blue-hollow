// The new mermaid: a face that really moves. Made in Blender from the Rain character (c) Blender Foundation, studio.blender.org, CC BY; see tools/dev/mermaid/.
// One mesh and one picture. Expressions are small offsets stored with each corner: mA blink, mB smile, mC is spare on her face (she holds her smile, her mouth never opens and closes), mD surprise; on the eyeballs mA looks left, mB looks up and mC draws back under the closing lid.
// Their fourth numbers: how open a corner is to the light, whether it is an eye, fin, gloss. aTag: arm, loose hair, tail, share in the turning of her head.
import * as THREE from 'three';
import { material } from './shaders.js';
import { track, fileGeo } from './models.js';

// What differs between them. form: size of the stored model, where the tail ends, how far the stroke swings, where the fin begins to twist. smile: 0 to 1, how much of her smile she uses; rest: what stays of it when she is alone. The dark-haired one keeps a calm closed mouth until she has the new face too.
const HER = { copper: { form: [1.5,-1.75,.34,-1.4], smile: .84, rest: .10 }, tide: { form: [1,-1.25,.30,-.98], smile: 0, rest: 0 } };
const V3 = () => new THREE.Vector3();
export const faceGeo = name => track(fileGeo(name, ['mA','mB','mC','mD']));
export const faceUniforms = () => ({ uTurn: { value: V3() }, uTrail: { value: V3() }, uGaze: { value: new THREE.Vector2() }, uMood: { value: new THREE.Vector4() }, uForm: { value: new THREE.Vector4(...HER.copper.form) } });      // mood: eyelids down, smile, spare, brows up
export const faceMaterial = u => material({ side: THREE.DoubleSide, uniforms: u,
  vertex: /* glsl */`attribute vec4 aTag,mA,mB,mC,mD; uniform float uBeat; uniform vec3 uTurn,uTrail; uniform vec2 uGaze; uniform vec4 uMood,uForm; varying vec3 vW,vN; varying vec2 vUv; varying vec4 vT; varying float vA;
    void main() { vec3 p = position*uForm.x, n = normal; vUv = uv; vA = mA.w; vT = vec4(aTag.z,mB.w,mC.w,mD.w);
      vec4 m = mB.w > .5 ? vec4(uGaze.x,-uGaze.y,uMood.x,0.) : uMood; p += .06*(mA.xyz*m.x + mB.xyz*m.y + mC.xyz*m.z + mD.xyz*m.w);
      if (aTag.w > 0.) { vec3 a = mix(uTurn,uTrail,smoothstep(.10,.17,length(p-vec3(0.,.20,.40)))*.6)*aTag.w, s = sin(a), c = cos(a), o = vec3(0.,.080,.367); p -= o;      // the neck shares the bend; loose hair follows late
        p.xy = vec2(c.z*p.x-s.z*p.y, s.z*p.x+c.z*p.y); n.xy = vec2(c.z*n.x-s.z*n.y, s.z*n.x+c.z*n.y); p.yz = vec2(c.x*p.y-s.x*p.z, s.x*p.y+c.x*p.z); n.yz = vec2(c.x*n.y-s.x*n.z, s.x*n.y+c.x*n.z); p.xz = vec2(c.y*p.x+s.y*p.z, c.y*p.z-s.y*p.x); n.xz = vec2(c.y*n.x+s.y*n.z, c.y*n.z-s.y*n.x); p += o; }
      p *= 1.5; float k = smoothstep(.50,uForm.y,p.z), A = uForm.z*k*k + .010, ph = uBeat + p.z*2.9;            // one wave runs down her body into the fin
      float arm = abs(aTag.x)*1.1, h = aTag.y*.55;
      p.y += arm*arm*.055*sin(uBeat*.5 + sign(aTag.x)*.5); p.x += aTag.x*arm*.045*sin(uBeat*.5 + 1.2);
      p.y += h*(.055*sin(uTime*1.7 + p.z*7. + p.x*5.) + .02); p.x += h*.05*sin(uTime*1.3 + p.z*6. + p.y*8.);
      p.y += A*sin(ph) + .16*abs(p.x)*smoothstep(uForm.w,uForm.y,p.z)*sin(ph - 1.2 - abs(p.x)*3.); n.z -= A*2.9*cos(ph)*n.y;
      vN = mat3(modelMatrix)*n; vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragment: /* glsl */`uniform sampler2D uMap; uniform float uShow; uniform vec4 uForm; varying vec3 vW,vN; varying vec2 vUv; varying vec4 vT; varying float vA;
    void main() { if (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) > uShow) discard;
      vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V) < 0.) N = normalize(N - 2.*dot(N,V)*V);
      vec4 v = vol(vW); v.rgb = mix(v.rgb, vec3(dot(v.rgb,vec3(.3,.5,.2))), .74)*vec3(1.58,1.18,1.15); vec3 alb = texture2D(uMap,vUv).rgb; alb = mix(alb,alb*alb,.10)*1.08; float ao = .60+.40*vA, f = pow(1.-abs(dot(N,V)),3.), dim = 1.-smoothstep(.02,.30,dot(v.rgb,vec3(.33))), tail = vT.x;
      vec3 emi = alb*(.02 + (.05 + .30*f)*tail*uGlow*(1.+4.*dim));                               // her tail glimmers where it is dark
      vec3 L = (v.rgb*(.95+.45*N.y) + vec3(.06,.085,.10)*(1.+2.6*dim)) + sunLight(vW,v.a,.05+.5*max(dot(N,uSunDir),0.)) + torch(vW,N)*.7 + (v.rgb*.85 + vec3(.085,.068,.056))*max(dot(N,V),0.); L *= vec3(pow(ao,.55),ao,pow(ao,1.1));      // a little light from your side, so her face is never lost
      vec3 H = normalize(V+uSunDir), S = (.05+.22*tail+.3*vT.w)*pow(max(dot(N,H),0.),28.)*(sunLight(vW,v.a,.6)*.5+v.rgb)*ao;
      if (vT.y > .5) { vec3 r = normalize(cross(V,vec3(0.,1.,0.))), l = normalize(V - r*.30 + cross(r,V)*.27); S += smoothstep(.9974,.9988,dot(N,normalize(V+l)))*(v.rgb*1.6+.12); }      // a light in each eye, always towards you
      vec3 C = applyWater(alb*L + emi + S + v.rgb*.10*f*ao, vW); if (vT.z > .01 && uForm.y < -1.5) C = mix(C, applyWater(vec3(0.), vW + normalize(vW-cameraPosition)*12.)*1.15, vT.z*.62);      // her fins are thin: the water behind shows through
      gl_FragColor = vec4(finish(C),1.); }` });

// What she does with it. `update` needs her mesh, the diver's eyes and how far along her swimming stroke she is.
export function buildManner(u) {
  const q = new THREE.Quaternion(), d = V3(), turn = u.uTurn.value, trail = u.uTrail.value, gaze = u.uGaze.value, mood = u.uMood.value, C = THREE.MathUtils.clamp, vel = V3();
  let t = 0, blink = 2, lid = 0, away = 6, ax = 0, ay = 0, seen = false, brows = 0, her = HER.copper;
  return { is(name) { her = HER[name]; u.uForm.value.set(...her.form); mood.y = her.rest; }, reset() { turn.set(0,0,0); trail.set(0,0,0); vel.set(0,0,0); gaze.set(0,0); mood.set(0,her.rest,0,0); seen = false; away = 5; }, blink() { blink = 0; },
    update(dt, mesh, head, beat) { t += dt; dt = Math.min(dt,.05);
      d.set(0,.31,.72).applyQuaternion(mesh.quaternion).add(mesh.position); const far = d.distanceTo(head); d.subVectors(head,d).normalize().applyQuaternion(q.copy(mesh.quaternion).invert());
      const yaw = Math.atan2(d.x,d.z), pitch = -Math.asin(C(d.y,-1,1)), cares = far < 14 && d.z > -.55;       // no looking over her own shoulder
      if (cares && !seen && far < 10) { seen = true; brows = 1.6; blink = .5; }
      if ((away -= dt) < -1.1) { away = 4+Math.random()*5; ax = (Math.random()-.5)*1.6; ay = (Math.random()-.3)*.5; blink = Math.min(blink,.05); } const glance = away < 0;       // now and then her eyes wander
      const wy = (cares ? C(yaw,-.85,.85) : 0) + .06*Math.sin(t*.5), wx = (cares ? C(pitch,-.62,.35) : -.10) + .035*Math.sin(beat-1.), wz = (cares ? -C(yaw,-.85,.85)*.16 : 0) + .03*Math.sin(t*.37+1.);
      const pull = (k, to) => { vel[k] += ((to-turn[k])*9-vel[k]*6)*dt; turn[k] += vel[k]*dt; }; pull('x',wx); pull('y',wy); pull('z',wz); trail.lerp(turn,1-Math.exp(-dt*2.2));
      const gx = glance ? ax : cares ? C((yaw-turn.y)*2.2,-1,1) : 0, gy = glance ? ay : cares ? C((pitch-turn.x)*2.2,-1,1) : 0, e = 1-Math.exp(-dt*22); gaze.x += (gx-gaze.x)*e; gaze.y += (gy-gaze.y)*e;
      if ((blink -= dt) < 0) { lid += dt; if (lid > .26) { lid = 0; blink = Math.random() < .18 ? .12 : 2+Math.random()*3.5; } } mood.x = lid ? (lid < .09 ? lid/.09 : lid < .13 ? 1 : Math.max(0,1-(lid-.13)/.13)) : 0;
      const ease = (k, to, r) => { mood[k] += (to-mood[k])*(1-Math.exp(-dt*r)); }; brows = Math.max(0,brows-dt);
      ease('y', cares && far < 9 ? her.smile : her.rest, 1.4); ease('w', brows > 0 ? .6 : .06*Math.sin(t*.6)+.06, 7);
    } };
}
