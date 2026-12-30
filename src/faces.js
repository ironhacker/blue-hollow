// Mermaids' faces: she turns her head, looks at you, blinks, smiles and sings.
// There are no bones. The neck bends in the vertex shader; the face is a flat portrait (assets/mermaid-*-face.webp) that the fragment shader bends.
// Portrait measures are in its pixels, 512 across, y downwards; its box in the model is x -.064 to .064, y .151 to .279.
import * as THREE from 'three';

// eye: middle of the iris and its radius, inner corner, outer corner, upper and lower lid above and below the iris. brow: height. mouth: left corner, right corner, height of the line between the lips.
const FACES = {
  koi:    { eyes: [[139,192,33, 189,212,  82,166, 166,219], [363,191,33, 312,212, 427,166, 164,220]], brow: 124, mouth: [180,333, 325,333, 354], white: [.80,.76,.76] },
  red:    { eyes: [[117,147,42, 180,175,  50,122,  98,184], [377,148,42, 320,177, 470,112, 100,184]], brow: 55,  mouth: [170,330, 368,325, 365], white: [.80,.80,.80] },
  silver: { eyes: [[139,155,36, 190,176,  74,119, 116,186], [374,155,36, 325,175, 432,120, 113,186]], brow: 74,  mouth: [172,315, 345,313, 349], white: [.80,.76,.80] },
  teal:   { eyes: [[128,105,29, 184,128,  68, 86,  79,129], [360,105,29, 306,128, 424, 84,  77,129]], brow: 40,  mouth: [137,268, 328,275, 310], white: [.80,.77,.72] },
};
const V3 = () => new THREE.Vector3(), V4 = () => new THREE.Vector4();
export const faceUniforms = () => ({ uFace: { value: null }, uTurn: { value: V3() }, uTrail: { value: V3() }, uIris: { value: [V4(), V4()] }, uEnds: { value: [V4(), V4()] }, uLips: { value: V4() }, uLipY: { value: 0 }, uLid: { value: V4() }, uWhite: { value: V3() },
  uGaze: { value: new THREE.Vector2() }, uMood: { value: V4() } });      // mood: eyelids down, smile, mouth open, brows up

// p is in the model's own units. Head and face turn as one; the neck shares the bend; loose hair follows late (uTrail).
export const NECK = /* glsl */`uniform vec3 uTurn, uTrail; varying vec3 vO;
  void neck(inout vec3 p, inout vec3 n) { vO = p; float back = smoothstep(.12,.40,p.z), w = smoothstep(.132,.186,p.y+.4*(p.z-.475))*back; w *= 1.-smoothstep(.05,.09,abs(p.x))*(1.-smoothstep(.17,.22,p.y)); if (w <= 0.) return;
    vec3 a = mix(uTrail,uTurn,smoothstep(.36,.45,p.z))*w, s = sin(a), c = cos(a), o = vec3(0.,.150,.465); p -= o;
    p.xy = vec2(c.z*p.x-s.z*p.y, s.z*p.x+c.z*p.y); n.xy = vec2(c.z*n.x-s.z*n.y, s.z*n.x+c.z*n.y);
    p.yz = vec2(c.x*p.y-s.x*p.z, s.x*p.y+c.x*p.z); n.yz = vec2(c.x*n.y-s.x*n.z, s.x*n.y+c.x*n.z);
    p.xz = vec2(c.y*p.x+s.y*p.z, c.y*p.z-s.y*p.x); n.xz = vec2(c.y*n.x+s.y*n.z, c.y*n.z-s.y*n.x); p += o; }`;

export const FACE = /* glsl */`uniform sampler2D uFace; uniform vec4 uIris[2], uEnds[2], uLips, uMood; uniform float uLipY; uniform vec3 uWhite; uniform vec2 uGaze; uniform vec4 uLid; varying vec3 vO;
  float hump(vec2 d, float r) { return exp(-dot(d,d)/(r*r)); }
  vec3 face(vec3 skin, float front) {
    vec2 q = vec2(vO.x+.064, .279-vO.y)*4000., gx = dFdx(q)/512., gy = dFdy(q)/512.; float m = (1.-smoothstep(.86,1.,length((q-vec2(252.,235.))/vec2(212.,225.))))*smoothstep(.40,.46,vO.z)*smoothstep(.05,.3,front);
    if (m <= 0.) return skin;
    #define PIC(a) textureGrad(uFace,(a)/512.,gx,gy).rgb
    // smile: corners of the mouth up and out, cheeks with them
    vec2 A = uLips.xy, B = uLips.zw, s = q; float grin = uMood.y; s += grin*(vec2(7.,11.)*hump(q-A,34.) + vec2(-7.,11.)*hump(q-B,34.) + vec2(0.,5.)*(hump(q-A+vec2(20.,55.),42.)+hump(q-B+vec2(-20.,55.),42.)));
    // brows
    for (int i = 0; i < 2; i++) s.y += uMood.w*11.*hump((q-vec2(uIris[i].x,uIris[i].w))*vec2(.6,1.),30.);
    // mouth: the lower lip drops from the line between the lips
    vec2 mid = (A+B)*.5; float hw = (B.x-A.x)*.5, k = (s.x-mid.x)/hw, line = mix(A.y,B.y,k*.5+.5) + (uLipY-mid.y)*(1.-k*k), wide = max(0.,1.-k*k*2.6), gap = uMood.z*34.*sqrt(wide), y = s.y-line; float inside = 0.;
    if (gap > .5) { float up = gap*.22, low = gap-up; if (y < -up) s.y += up*exp(-(-up-y)/16.); else if (y > low) s.y -= low*(1.-smoothstep(0.,70.,y-low)); else { inside = smoothstep(0.,2.5,min(y+up,low-y)); s.y = line + (y < 0. ? -1. : 1.); } }
    vec3 c = PIC(s);
    if (inside > 0.) { float teeth = (1.-smoothstep(gap*.10,gap*.20,y))*smoothstep(-gap*.3,-gap*.1,y); c = mix(c, mix(vec3(.10,.018,.02), vec3(.55,.50,.48), teeth*.8), inside); }
    // eyes: the lids are two arcs between the corners. The upper one slides down and draws its own skin and lashes with it
    for (int i = 0; i < 2; i++) { vec4 I = uIris[i], E = uEnds[i]; float side = i == 0 ? -1. : 1., u = (s.x-E.x)/(E.z-E.x); if (u <= 0. || u >= 1.) continue;
      vec2 lid = i == 0 ? vec2(uLid.x,uLid.y) : vec2(uLid.z,uLid.w); float u0 = (I.x-E.x)/(E.z-E.x), arc = u*(1.-u)/(u0*(1.-u0)), base = mix(E.y,E.w,u), b0 = mix(E.y,E.w,u0);
      float bot0 = lid.y, top = base-(b0-lid.x)*min(arc,1.15), bot = base+(lid.y-b0)*min(arc,1.15), shut = clamp(uMood.x + max(0.,uGaze.y)*.35 - max(0.,-uGaze.y)*.04, -.04, 1.), low = bot-grin*3.5*arc*.6, edge = mix(top,low,shut), brow = top-17., y = s.y;
      if (y < brow || y > bot+14.) continue;
      if (y < edge) { float w = 6.; vec2 t = vec2(s.x, y > edge-w ? top-(edge-y) : brow+(y-brow)*(top-w-brow)/max(1.,edge-w-brow)); c = PIC(t); vec3 calm = PIC(vec2(mix(s.x,I.x,.6),bot0+20.)); c = mix(c, calm*mix(vec3(.70,.66,.66),vec3(.96,.93,.93),smoothstep(top,edge,y)), smoothstep(.10,.4,shut)*smoothstep(top-10.,top+3.,y)*smoothstep(0.,.08,min(u,1.-u))); c *= 1.-.82*smoothstep(.12,.5,shut)*smoothstep(6.5,3.,edge-y)*smoothstep(0.,.10,u)*smoothstep(0.,.03,1.-u); }      // a clear line of lashes once the lid is down
      else if (y > low) { c = PIC(vec2(s.x, bot+(y-low)*(14.)/(14.+bot-low))); }
      else { vec2 g = I.xy + uGaze*vec2(.52,.40)*I.z, d = s-g; float r = length(d), shade = smoothstep(0.,11.,y-edge)*.45+.55; vec3 ball = uWhite*uWhite*shade*(1.-.35*smoothstep(.72,1.,abs(u*2.-1.)));
        vec2 t = I.xy+d; float roof = top+7.; if (t.y < roof) t.y = 2.*I.y-t.y; t.y = min(t.y,bot-4.); vec3 iris = PIC(t)*mix(.6,1.,shade);
        vec3 eye = mix(iris,ball,smoothstep(I.z-3.,I.z+1.,r)); float rim = smoothstep(0.,2.5,min(y-edge,low-y))*smoothstep(0.,.05,min(u,1.-u)); c = mix(c,eye,rim); }
    }
    return mix(skin,c,m); }`;

export function setFace(u, name) { const f = FACES[name]; f.eyes.forEach((e,i) => { u.uIris.value[i].set(e[0],e[1],e[2],f.brow); u.uEnds.value[i].set(e[3],e[4],e[5],e[6]); }); u.uLid.value.set(f.eyes[0][7],f.eyes[0][8],f.eyes[1][7],f.eyes[1][8]);
  u.uLips.value.set(...f.mouth.slice(0,4)); u.uLipY.value = f.mouth[4]; u.uWhite.value.set(...f.white); }

// What she does with it. `sing` starts a phrase; `update` needs her mesh, the diver's eyes and how far along her swimming stroke she is.
export function buildManner(u) {
  const q = new THREE.Quaternion(), d = V3(), turn = u.uTurn.value, trail = u.uTrail.value, gaze = u.uGaze.value, mood = u.uMood.value, C = THREE.MathUtils.clamp, vel = V3();
  let t = 0, blink = 2, lid = 0, song = 0, away = 6, ax = 0, ay = 0, seen = false, brows = 0;
  return { reset() { turn.set(0,0,0); trail.set(0,0,0); vel.set(0,0,0); gaze.set(0,0); mood.set(0,0,0,0); seen = false; song = 0; away = 5; }, sing() { song = 7; }, blink() { blink = 0; },
    update(dt, mesh, head, beat) { t += dt; dt = Math.min(dt,.05);
      d.set(0,.34,.78).applyQuaternion(mesh.quaternion).add(mesh.position); const far = d.distanceTo(head); d.subVectors(head,d).normalize().applyQuaternion(q.copy(mesh.quaternion).invert());
      const yaw = Math.atan2(d.x,d.z), pitch = -Math.asin(C(d.y,-1,1)), cares = far < 14 && d.z > -.55;       // no looking over her own shoulder
      if (cares && !seen && far < 10) { seen = true; brows = 1.6; blink = .5; }
      if ((away -= dt) < -1.1) { away = 4+Math.random()*5; ax = (Math.random()-.5)*1.6; ay = (Math.random()-.3)*.5; blink = Math.min(blink,.05); } const glance = away < 0;       // now and then her eyes wander
      const wy = (cares ? C(yaw,-.85,.85) : 0) + .06*Math.sin(t*.5), wx = (cares ? C(pitch,-.62,.35) : -.10) + .035*Math.sin(beat-1.), wz = (cares ? -C(yaw,-.85,.85)*.16 : 0) + .03*Math.sin(t*.37+1.);
      const pull = (k, to) => { vel[k] += ((to-turn[k])*9-vel[k]*6)*dt; turn[k] += vel[k]*dt; }; pull('x',wx); pull('y',wy); pull('z',wz); trail.lerp(turn,1-Math.exp(-dt*2.2));
      const gx = glance ? ax : cares ? C((yaw-turn.y)*2.2,-1,1) : 0, gy = glance ? ay : cares ? C((pitch-turn.x)*2.2,-1,1) : 0, e = 1-Math.exp(-dt*22); gaze.x += (gx-gaze.x)*e; gaze.y += (gy-gaze.y)*e;
      if ((blink -= dt) < 0) { lid += dt; if (lid > .26) { lid = 0; blink = Math.random() < .18 ? .12 : 2+Math.random()*3.5; } } mood.x = lid ? (lid < .09 ? lid/.09 : lid < .13 ? 1 : Math.max(0,1-(lid-.13)/.13)) : 0;
      const ease = (k, to, r) => { mood[k] += (to-mood[k])*(1-Math.exp(-dt*r)); }; brows = Math.max(0,brows-dt); song = Math.max(0,song-dt);
      ease('y', cares && far < 9 && !song ? .9 : .15, 2.5); ease('w', brows > 0 ? 1 : song ? .5 : .1*Math.sin(t*.6)+.1, 7); ease('z', song > .5 ? .5+.32*Math.sin(t*2.3)+.18*Math.sin(t*5.1) : 0, 9);
    } };
}
