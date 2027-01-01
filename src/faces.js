// The new mermaid: a face that really moves. Made in Blender from the Rain character (c) Blender Foundation, studio.blender.org, CC BY; see tools/dev/mermaid/.
// One mesh and one picture. Expressions are small offsets stored with each corner: mA blink, mB smile, mC is spare on her face (she holds her smile, her mouth never opens and closes), mD surprise; her eyeballs never move, so they can't push through her lids: their uv says where a corner lies on the ball, and the iris is painted where she looks; mC draws them back under the closing lid.
// Their fourth numbers: how open a corner is to the light, whether it is an eye, fin, gloss. aTag: arm, loose hair, tail, share in the turning of her head.
import * as THREE from 'three';
import { material } from './shaders.js';
import { track, fileGeo } from './models.js';

const SMILE = .84, REST = .10;      // 0 to 1: how much of her smile she uses near the diver, and what stays of it when she is alone
const V3 = () => new THREE.Vector3();
export const faceGeo = name => track(fileGeo(name, ['mA','mB','mC','mD']));
export const faceUniforms = () => ({ uTurn: { value: V3() }, uTrail: { value: V3() }, uGaze: { value: new THREE.Vector2() }, uMood: { value: new THREE.Vector4() }, uWink: { value: 0 } });      // mood: eyelids down, smile, spare, brows up. Wink: how far one eye is shut, -1 to 1, the sign says which
// posed: what bends her further, for the mermaids who sit (src/pose.js)
export const faceMaterial = (u, posed) => material({ side: THREE.DoubleSide, uniforms: u,
  vertex: /* glsl */`${posed ?? ''} attribute vec4 aTag,mA,mB,mC,mD; uniform float uBeat; uniform vec3 uTurn,uTrail; uniform vec4 uMood; uniform float uWink; varying vec3 vW,vN; varying vec2 vUv; varying vec4 vT; varying float vA;
    void main() { vec3 p = position*1.5, n = normal; vUv = uv; vA = mA.w; vT = vec4(aTag.z,mB.w,mC.w,mD.w);
      float wk = abs(uWink)*smoothstep(0.,.013,position.x*sign(uWink)), shut = max(uMood.x,wk); vec4 m = mB.w > .5 ? vec4(0.,0.,shut,0.) : vec4(shut, uMood.y+.16*wk, uMood.z, uMood.w*(1.-wk));      // the cheek and the corner of her mouth lift on the side that winks
      p += .06*(mA.xyz*m.x + mB.xyz*m.y + mC.xyz*m.z + mD.xyz*m.w);
      if (aTag.w > 0.) { vec3 a = mix(uTurn,uTrail,smoothstep(.10,.17,length(p-vec3(0.,.20,.40)))*.6)*aTag.w, s = sin(a), c = cos(a), o = vec3(0.,.080,.367); p -= o;      // the neck shares the bend; loose hair follows late
        p.xy = vec2(c.z*p.x-s.z*p.y, s.z*p.x+c.z*p.y); n.xy = vec2(c.z*n.x-s.z*n.y, s.z*n.x+c.z*n.y); p.yz = vec2(c.x*p.y-s.x*p.z, s.x*p.y+c.x*p.z); n.yz = vec2(c.x*n.y-s.x*n.z, s.x*n.y+c.x*n.z); p.xz = vec2(c.y*p.x+s.y*p.z, c.y*p.z-s.y*p.x); n.xz = vec2(c.y*n.x+s.y*n.z, c.y*n.z-s.y*n.x); p += o; }
      p *= 1.5; float k = smoothstep(.50,-1.75,p.z), A = ${posed ? '(.34*k*k + .010)*(1.-uSit*.82)' : '.34*k*k + .010'}, ph = uBeat + p.z*2.9;            // one wave runs down her body into the fin
      float arm = abs(aTag.x)*1.1, h = aTag.y*.55;
      p.y += arm*arm*.055*sin(uBeat*.5 + sign(aTag.x)*.5); p.x += aTag.x*arm*.045*sin(uBeat*.5 + 1.2);
      p.y += h*(.055*sin(uTime*1.7 + p.z*7. + p.x*5.) + .02); p.x += h*.05*sin(uTime*1.3 + p.z*6. + p.y*8.);
      p.y += A*sin(ph) + .16*abs(p.x)*smoothstep(-1.4,-1.75,p.z)*sin(ph - 1.2 - abs(p.x)*3.); n.z -= A*2.9*cos(ph)*n.y;
      ${posed ? 'pose(p,n,aTag.x,aTag.y > .03 ? 1. : 0.);' : ''} vN = mat3(modelMatrix)*n; vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragment: /* glsl */`uniform sampler2D uMap; uniform float uShow; uniform vec2 uGaze; varying vec3 vW,vN; varying vec2 vUv; varying vec4 vT; varying float vA;
    void main() { if (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) > uShow) discard;
      vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V) < 0.) N = normalize(N - 2.*dot(N,V)*V);
      vec4 v = vol(vW); v.rgb = mix(v.rgb, vec3(dot(v.rgb,vec3(.3,.5,.2))), .74)*vec3(1.58,1.18,1.15); vec2 uv = vUv;
      if (vT.y > .5) { vec3 e = vec3(uv*2.-1.,0.), g = vec3(sin(vec2(uGaze.x,-uGaze.y)*.42),0.); e.z = sqrt(max(0.,1.-dot(e.xy,e.xy))); g.z = sqrt(1.-dot(g.xy,g.xy)); vec3 a = normalize(vec3(g.z,0.,-g.x));      // up to 24 degrees to each side
        uv = clamp(vec2(dot(e,a),dot(e,cross(g,a)))*.527+.5,.02,.98); uv = vec2(uv.x,1.-uv.y)*.375 + vec2(0.,.625); }
      vec3 alb = texture2D(uMap,uv).rgb; alb = mix(alb,alb*alb,.10)*1.08; float ao = .60+.40*vA, f = pow(1.-abs(dot(N,V)),3.), dim = 1.-smoothstep(.02,.30,dot(v.rgb,vec3(.33))), tail = vT.x;
      vec3 emi = alb*(.02 + (.05 + .30*f)*tail*uGlow*(1.+4.*dim));                               // her tail glimmers where it is dark
      vec3 L = (v.rgb*(.95+.45*N.y) + vec3(.06,.085,.10)*(1.+2.6*dim)) + sunLight(vW,v.a,.05+.5*max(dot(N,uSunDir),0.)) + torch(vW,N)*.7 + (v.rgb*.85 + vec3(.085,.068,.056))*max(dot(N,V),0.); L *= vec3(pow(ao,.55),ao,pow(ao,1.1));      // a little light from your side, so her face is never lost
      vec3 H = normalize(V+uSunDir), S = (.05+.22*tail+.3*vT.w)*pow(max(dot(N,H),0.),28.)*(sunLight(vW,v.a,.6)*.5+v.rgb)*ao;
      if (vT.y > .5) { vec3 r = normalize(cross(V,vec3(0.,1.,0.))), l = normalize(V - r*.30 + cross(r,V)*.02); S += smoothstep(.9966,.9982,dot(N,normalize(V+l)))*(v.rgb*1.6+.12); }      // a light in each eye, always towards you
      vec3 C = applyWater(alb*L + emi + S + v.rgb*.10*f*ao, vW); if (vT.z > .01) C = mix(C, applyWater(vec3(0.), vW + normalize(vW-cameraPosition)*12.)*1.15, vT.z*.62);      // her fins are thin: the water behind shows through
      gl_FragColor = vec4(finish(C),1.); }` });

// What she does with it: she goes about her business, looking where she swims, at plants and into the distance. Once in a visit she glances at the diver and smiles, and once more if they come very close.
// `update` needs her mesh, the diver's eyes and how far along her swimming stroke she is.
// Now and then the glance comes with a wink, about one visit in five; while testing (often) in half of them, and in each mermaid's turn.
export function buildManner(u, often) {
  const q = new THREE.Quaternion(), face = V3(), d = V3(), spot = V3(), o = V3(), turn = u.uTurn.value, trail = u.uTrail.value, gaze = u.uGaze.value, mood = u.uMood.value, C = THREE.MathUtils.clamp, vel = V3();
  let t = 0, blink = 2, lid = 0, keep = 0, glance = 0, glances = 0, since = 0, smile = 0, visits = 0, willWink = false, wink = 0, side = 1;
  const local = (p, to) => to.subVectors(p,face).normalize().applyQuaternion(q);
  function choose(mesh) {      // somewhere new to look, mostly ahead of her, never at the diver
    keep = 1.8+Math.random()*3.2; blink = Math.min(blink,.08);
    for (let i = 0; i < 6; i++) { const a = Math.random() < .4 ? (Math.random()-.5)*.5 : (Math.random() < (d.x > 0 ? .7 : .3) ? -1 : 1)*(.35+Math.random()*.6), b = Math.random()*.55-.38; o.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)); if (o.dot(d) < .86) break; }
    spot.copy(o).multiplyScalar(5+Math.random()*6).applyQuaternion(mesh.quaternion).add(face); }
  return { reset() { turn.set(0,0,0); trail.set(0,0,0); vel.set(0,0,0); gaze.set(0,0); mood.set(0,REST,0,0); keep = glance = glances = smile = wink = u.uWink.value = 0; since = 99; visits++; willWink = often ? (visits+Math.floor((visits-1)/4))%2 === 0 : Math.random() < .22; }, blink() { blink = 0; }, wink() { willWink = true; }, get winking() { return wink > 0; }, get glancing() { return glance > 0; }, get glances() { return glances; },
    update(dt, mesh, head, beat) { t += dt; dt = Math.min(dt,.05); since += dt; q.copy(mesh.quaternion).invert();
      face.set(0,.31,.72).applyQuaternion(mesh.quaternion).add(mesh.position); const far = face.distanceTo(head); local(head,d);
      if (glance > 0) { if ((glance -= dt) <= 0 || d.z < -.2) { glance = 0; since = 0; choose(mesh); } }
      else if (d.z > .1 && since > 12 && (glances === 0 ? far < 5 : glances === 1 && far < 3)) { glances++; glance = 1.5+Math.random()*.6; smile = glance+.5; blink = Math.min(blink,.1); }
      else { local(spot,o); if ((keep -= dt) < 0 || o.z < .25 || o.dot(d) > .95) choose(mesh); }
      const to = glance > 0 ? d : local(spot,o), yaw = Math.atan2(to.x,to.z), pitch = -Math.asin(C(to.y,-1,1)), share = glance > 0 ? .8 : .72;      // her eyes go first, her head does most of the way
      const wy = C(yaw*share,-.8,.8) + .05*Math.sin(t*.5), wx = C(pitch*share,-.5,.34) + .035*Math.sin(beat-1.), wz = -C(yaw,-.8,.8)*.14 + .03*Math.sin(t*.37+1.);
      const pull = (k, w) => { vel[k] += ((w-turn[k])*9-vel[k]*6)*dt; turn[k] += vel[k]*dt; }; pull('x',wx); pull('y',wy); pull('z',wz); trail.lerp(turn,1-Math.exp(-dt*2.2));
      const gx = C((yaw-turn.y)*2.4,-.85,.85), gy = C((pitch-turn.x)*2.4,-.5,.6), e = 1-Math.exp(-dt*18); gaze.x += (gx-gaze.x)*e; gaze.y += (gy-gaze.y)*e;
      if ((blink -= dt) < 0) { lid += dt; if (lid > .26) { lid = 0; blink = Math.random() < .18 ? .12 : 2+Math.random()*3.5; } } mood.x = Math.max(.42*Math.max(0,gaze.y), lid ? (lid < .09 ? lid/.09 : lid < .13 ? 1 : Math.max(0,1-(lid-.13)/.13)) : 0);      // her lids follow her eyes down
      if (willWink && glance > 0 && glance < .85) { willWink = false; wink = .001; side = Math.abs(d.x) > .3 ? Math.sign(d.x) : Math.random() < .5 ? 1 : -1; }      // once she has looked at the diver for a moment, with the eye they see best
      if (wink) { wink += dt; blink = Math.max(blink,1); lid = 0; const S = THREE.MathUtils.smoothstep; u.uWink.value = side*S(wink,0,.11)*(1-S(wink,.20,.36)); if (wink > .36) wink = u.uWink.value = 0; }
      smile -= dt; const ease = (k, w, r) => { mood[k] += (w-mood[k])*(1-Math.exp(-dt*r)); };
      ease('y', smile > 0 ? SMILE : REST, smile > 0 ? 3.2 : 1.3); ease('w', glance > 0 ? .35 : .06*Math.sin(t*.6)+.06, 5);
    } };
}
