// A mermaid's own legs on land (src/crown.js): the pearl belt stays, the tail's fins become a skirt of sea petals, and under it are leggings with her scales and soft shoes.
// Made by code, no files. The feet are planted on the ground and step after the body, whatever moves it: the stick, real steps in the room, turning. Stepping through a blink sets them down at once.
import * as THREE from 'three';
import { material } from './shaders.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = THREE.MathUtils.clamp, S = THREE.MathUtils.smoothstep, TAU = Math.PI*2;
// rows of overlapping scales: x is how far a point is from its scale's middle (1 at the rim), y a number of its own, z how far down it lies
export const SCALES = /* glsl */`vec3 scale(vec2 p) { for (int k = 1; k >= -1; k--) { float r = floor(p.y)-float(k)+1., o = mod(r,2.)*.5, c = floor(p.x-o)+.5+o; vec2 d = vec2(p.x-c,(p.y-r+1.)*.62); float l = length(d)/.72; if (l < 1. && k < 1) return vec3(l,fract(sin(mod(c,42.)*12.99+r*78.2)*437.5),d.y); } return vec3(1.,.5,.5); }`;
const EYES = .57, HIP = .11, HALF = .43, ANKLE = .075, BALL = .115, APART = .085;      // eyes to belt; belt to hip joint; half a leg; the ankle's height; ankle to the ball of the foot; each foot from the middle

// kinds: 0 waist, 2 pearl, 3 rounded top, 4 skirt, 5 leg, 6 shoe. aKind: kind, a, b. aSide: -1 or 1
function shape() {
  const P = [], A = [], B = [], D = [], I = [], put = (x, y, z, n, kind, a, b, side = 0) => { P.push(x,y,z); A.push(...n); B.push(kind,a,b); D.push(side); return D.length-1; };
  const grid = (n, m, f) => { const o = D.length; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) f(i/n,j/m); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o+i*(m+1)+j, b = a+m+1; I.push(a,b,a+1,a+1,b,b+1); } };
  const wide = s => .132+.05*s, deep = s => .104+.04*s;
  grid(4,26,(i,j) => { const s = -.10+i*.14, a = j*TAU, c = Math.cos(a), d = Math.sin(a); put(c*wide(s),d*deep(s),s,[c,d,0],0,j,s); });
  grid(5,26,(i,j) => { const a = j*TAU, e = i*Math.PI/2, r = Math.cos(e), c = Math.cos(a), d = Math.sin(a); put(c*wide(-.1)*r,d*deep(-.1)*r,-.10-.045*Math.sin(e),[c*r,d*r,-Math.sin(e)],3,j,i); });
  const ball = (x, y, z, r, kind, side) => grid(5,7,(p,q) => { const e = p*Math.PI, f = q*TAU, n = [Math.sin(e)*Math.cos(f),Math.sin(e)*Math.sin(f),Math.cos(e)]; put(x+n[0]*r,y+n[1]*r,z+n[2]*r,n,kind,0,-1,side); });
  for (let i = 0; i < 24; i++) { const a = (i+.5)/24*TAU+Math.PI/2, c = Math.cos(a), d = Math.sin(a); ball(c*(wide(.01)+.006),d*(deep(.01)+.006),.012+.020*Math.max(0,d)**2,.0145*(i === 0 || i === 23 ? 1.25 : 1),2,0); }
  for (const layer of [0,1]) grid(8,44,(i,j) => put(0,0,0,[0,0,0],4,j,i,layer));
  for (const side of [-1,1]) {
    grid(22,12,(i,j) => put(0,0,0,[0,0,0],5,j,i,side));
    // a soft shoe: y runs from heel to toe, measured from under the ankle
    grid(14,12,(i,j) => { const y = -.062+.238*i, a = j*TAU, e = Math.sqrt(Math.max(0,1-(2*i-1)**6)), w = (.030+.016*S(y,-.02,.10))*e, top = (.072-.040*S(y,.005,.12))*e, c = Math.cos(a), d = Math.sin(a), h = top*.5; put(c*w+side*.006*S(y,.0,.12),y,-.075+h+d*h,[c*h,0,d*w],6,i,d,side); });
    ball(side*.006,.088,-.029,.011,2,side); }
  const g = new THREE.BufferGeometry(); for (const [n,a,k] of [['position',P,3],['normal',A,3],['aKind',B,3],['aSide',D,1]]) g.setAttribute(n,new THREE.Float32BufferAttribute(a,k)); g.setIndex(I); return g;
}

export function buildLegs(colours) {
  const two = () => ({ value: [V(),V()] }), u = { uHip: { value: V() }, uX: { value: V(1,0,0) }, uF: { value: V(0,0,-1) }, uSway: { value: V() }, uJoint: two(), uKnee: two(), uAnk: two(), uBend: two(), uToe: two(), uSole: two(), uShown: { value: 0 }, uTop: colours.uTop, uLow: colours.uLow, uFin: colours.uFin };
  const mesh = new THREE.Mesh(shape(),material({ side: THREE.DoubleSide, uniforms: u,
    vertex: /* glsl */`attribute vec3 aKind; attribute float aSide; uniform vec3 uHip,uX,uF,uSway,uJoint[2],uKnee[2],uAnk[2],uBend[2],uToe[2],uSole[2]; varying vec3 vW,vN,vK; varying float vS,vE;
      vec3 X,F,U = vec3(0.,1.,0.);
      vec3 thigh(int i, float s) { return uJoint[i]+(uKnee[i]-uJoint[i])*clamp((s-${HIP})/${HALF},-.1,1.); }
      // the skirt: wide enough for both thighs at every height, so a knee pushes it out from inside
      vec3 skirt(float a, float v, float layer) { float s = .012+v*(layer < .5 ? .36 : .22)*(1.-.24*sin(a)), l = max(s-${HIP},0.); vec3 m = (thigh(0,s)+thigh(1,s))*.5, c = mix(uHip-U*s,m,smoothstep(.02,.16,s)), h = normalize(thigh(0,.5)+thigh(1,.5)-uJoint[0]-uJoint[1]), d = X*cos(a)+normalize(mix(F,cross(X,h),smoothstep(.02,.16,s)))*sin(a); float full = cos(a*9.+layer*1.7), r = mix(.128,.165+.03*(1.-layer),smoothstep(0.,.35,s))*(1.-.16*sin(a)*sin(a)); float push = max(dot(thigh(0,s)-c,d),dot(thigh(1,s)-c,d))+.092; r = mix(r,max(r,push),smoothstep(.03,.14,s));
        r += (.012+.008*layer)*smoothstep(0.,.3,v)+.011*v*full; c += uSway*v*v*.5+d*.006*v*sin(uTime*1.3+a*3.); return c+d*r+U*.0; }
      vec3 along(int i, float q) { vec3 J = uJoint[i], K = uKnee[i], A = uAnk[i]; float w = .10; if (q < .5-w) return mix(J,K,q*2.); if (q > .5+w) return mix(K,A,q*2.-1.); float t = (q-.5+w)/(2.*w); return mix(mix(mix(J,K,1.-2.*w),K,t),mix(K,mix(K,A,2.*w),t),t); }
      void main() { X = uX; F = uF; vK = aKind; vec3 w, n; float k = aKind.x; int i = aSide > 0. ? 1 : 0; vS = 0.; vE = aSide;
        if (k == 4.) { float a = aKind.y*6.28318; w = skirt(a,aKind.z,aSide); vec3 e1 = skirt(a+.05,aKind.z,aSide)-w, e2 = skirt(a,aKind.z+.04,aSide)-w; n = normalize(cross(e1,e2)); vS = .012+aKind.z*.44; }
        else if (k == 5.) { float q = aKind.z, a = aKind.y*6.28318; vec3 c = along(i,q), T = normalize(along(i,min(1.,q+.02))-along(i,max(0.,q-.02))), f = normalize(uBend[i]-T*dot(uBend[i],T)), x = cross(T,f); float calf = smoothstep(.52,.64,q)*smoothstep(.95,.68,q), r = mix(.080,.050,smoothstep(0.,.5,q)); r = mix(r,.034,smoothstep(.52,.97,q))+.011*calf; n = x*cos(a)+f*sin(a); w = c+n*r-f*.010*calf; vS = .1+q*.9; }
        else if (k == 6. || (k == 2. && aSide != 0.)) { vec3 t = uToe[i], s = uSole[i], x = cross(t,s); w = uAnk[i]+x*position.x+t*position.y+s*position.z; n = x*normal.x+t*normal.y+s*normal.z; vS = 1.; }
        else { w = uHip+X*position.x+F*position.y-U*position.z; n = X*normal.x+F*normal.y-U*normal.z; vS = max(0.,position.z); }
        vW = w; vN = n; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragment: /* glsl */`uniform float uShown; uniform vec3 uTop,uLow,uFin; varying vec3 vW,vN,vK; varying float vS,vE;
      ${SCALES}
      void main() { float edge = uShown*1.3-.1-vS; if (edge < 0.) discard; vec3 N = normalize(vN), V = normalize(cameraPosition-vW); if (dot(N,V) < 0.) N = -N; vec4 v = vol(vW); v.rgb = mix(v.rgb,vec3(dot(v.rgb,vec3(.3,.5,.2)))*vec3(1.45,1.1,1.1),.6);
        float air = smoothstep(-.1,.1,vW.y); v.rgb = mix(v.rgb,dusky(vec3(1.05,1.08,1.18)),air);      // above the water: the sky's light
        float face = abs(dot(N,V)), rim = pow(1.-face,3.), gloss = .3, glim = .05, shade = 1.; vec3 alb;
        if (vK.x < .5 || abs(vK.x-3.) < .5 || abs(vK.x-5.) < .5) { float a = vK.y*6.2832, leg = step(4.5,vK.x); vec2 m = abs(vK.x-3.) < .5 ? vec2(cos(a)*6.7,sin(a)*5.6)*cos(vK.z*1.5708) : leg > .5 ? vec2(vK.y*18.,vS*52.) : vec2(vK.y*42.,vK.z*58.); vec3 q = scale(m); float far = clamp(length(fwidth(m))*.9,0.,1.), lip = smoothstep(.72,.97,q.x), tone = .88+.24*q.y;
          alb = mix(uTop,uLow,leg*.75*smoothstep(.35,1.,vS))*(1.+.5*leg)*mix(tone*(1.12-.55*lip),.95,far); N = normalize(N+(1.-far)*.22*(q.y-.5)*vec3(.6,.3,.8)); vec3 pearl = .5+.5*cos(6.2832*(dot(N,V)*.9+q.y*.35+vec3(.0,.33,.67))); alb = mix(alb,alb*.6+pearl*dot(alb,vec3(.5)),.38*(1.-lip*.6)); gloss = .7; glim = .1; shade = mix(1.,.45+.55*smoothstep(.45,.62,vS),leg); }
        else if (abs(vK.x-4.) < .5) { float n = vE < .5 ? 9. : 11., x = vK.y*n+vE*.5, f = abs(fract(x)*2.-1.), tip = 1.-.30*pow(f,2.2); if (vK.z > tip) discard; float ribs = .5+.5*cos(x*6.2832*3.), hem = smoothstep(.10,.0,tip-vK.z); alb = mix(uTop,uFin,smoothstep(0.,.75,vK.z))*(.80+.30*ribs)*(1.-.28*pow(f,6.))*(1.+.55*hem); if (vE > .5) alb *= 1.18; gloss = .3; glim = .09; if (!gl_FrontFacing) shade = .55; }
        else if (vK.x > 5.5) { alb = mix(uTop,uFin,.45+.35*smoothstep(.3,-.9,vK.z))*(1.+.35*smoothstep(-.75,-.95,vK.z)); gloss = .35; }
        else { alb = vec3(.62,.57,.52); gloss = .9; }
        float sun = .08+.6*max(dot(N,uSunDir),0.); vec3 L = (v.rgb*(1.05+.45*N.y)+vec3(.05,.075,.09)+v.rgb*.5*face)*shade+sunLight(vW,v.a,sun)*shade*mix(1.,1.-uDusk,air)+min(torch(vW,N)*.45,vec3(.9)), H = normalize(V+normalize(uSunDir+vec3(.2,.3,.1)));
        vec3 col = alb*L+alb*glim*uGlow*(.35+rim)+gloss*(pow(max(dot(N,H),0.),22.)*(v.rgb*.9+sunLight(vW,v.a,.3)*.4*mix(1.,1.-uDusk,air))+rim*v.rgb*.35)*shade; col = applyWater(col,vW);
        col += vec3(1.,.80,.42)*(exp(-edge*16.)*1.5)*step(uShown,.999)/max(uExp,.05)*.5; gl_FragColor = vec4(finish(col),1.); }` }));      // a band of light runs down as they appear, like the tail's
  mesh.frustumCulled = false; mesh.visible = false;
  const foot = side => ({ side, at: V(), from: V(), t: 1, span: .3, yaw: 0, was: 0, pitch: 0 }), feet = [foot(-1),foot(1)], neck = V(), hip = V(), was = V(), vel = V(), to = V(), a = V(), b = V(), F = u.uF.value, X = u.uX.value, wrap = q => Math.atan2(Math.sin(q),Math.cos(q)); let fresh = true;
  return { mesh, u, feet, restart() { fresh = true; }, update(dt, player, yaw) {
    const land = player.land, head = player.head; if (!land || dt <= 0) return; F.set(-Math.sin(yaw),0,-Math.cos(yaw)); X.set(-F.z,0,F.x); neck.set(0,-.09,.08).applyQuaternion(player.quat).add(head);
    const sole = (x, z) => Math.max((land.sole ?? land.height)(x,z),head.y-1.70), floor = (x, z) => Math.max(sole(x-F.x*.05,z-F.z*.05),sole(x+F.x*.17,z+F.z*.17)), under = Math.max(land.height(head.x,head.z),head.y-1.68), tall = head.y-under, low = Math.max(0,1.55-tall);      // in deep water the feet hang
    const spot = (f, lead, y) => to.set(hip.x+X.x*APART*f.side+vel.x*lead,0,hip.z+X.z*APART*f.side+vel.z*lead).addScaledVector(F,.13+low*.22);
    if (fresh || was.distanceTo(head) > .5) { hip.copy(neck); vel.set(0,0,0); was.copy(head); for (const f of feet) { spot(f,0); f.at.copy(to).setY(floor(to.x,to.z)); f.t = 1; f.yaw = yaw; f.pitch = 0; } fresh = false; }
    a.subVectors(head,was).divideScalar(dt).setY(0).clampLength(0,2.5); vel.lerp(a,Math.min(1,dt*9)); was.copy(head); const speed = vel.length();
    // the hips follow the neck; leaning over moves them less
    a.copy(neck).addScaledVector(F,-.12-low*.16); hip.x += vel.x*dt; hip.z += vel.z*dt; hip.x += (a.x-hip.x)*Math.min(1,dt*6); hip.z += (a.z-hip.z)*Math.min(1,dt*6); hip.y = Math.max(under+.34,head.y-EYES);
    // one foot at a time: the one furthest from where it should be. Setting off in a hurry, the other follows a little sooner
    if (feet.every((f,i) => f.t >= 1 || (f.t > .5 && feet[1-i].t >= 1 && u.uAnk.value[1-i].distanceTo(u.uJoint.value[1-i]) > HALF*2.1))) { const off = feet.map(f => { spot(f,0); return Math.hypot(f.at.x-to.x,f.at.z-to.z)+Math.abs(wrap(yaw-f.yaw))*.16; }), i = feet[0].t < 1 ? 1 : feet[1].t < 1 ? 0 : off[1] > off[0] ? 1 : 0, f = feet[i]; if (off[i] > (speed > .25 ? .05 : .10)) { f.t = 0; f.from.copy(f.at); f.was = f.yaw; f.span = C(.38-.10*speed,.22,.38); } }
    feet.forEach((f,i) => { let lift = 0, tilt; if (f.t < 1) { f.t = Math.min(1,f.t+dt/f.span); const k = S(f.t,0,1); spot(f,(1-f.t)*f.span+f.span*.5); to.y = floor(to.x,to.z); f.at.lerpVectors(f.from,to,k); f.at.y = Math.max(f.at.y,floor(f.at.x,f.at.z)); f.yaw = f.was+wrap(yaw-f.was)*k; lift = Math.sin(f.t*Math.PI)*(.05+.03*Math.min(1,speed)); tilt = .55*(1-k)*Math.min(1,speed)-.22*Math.sin(k*Math.PI)*k; }
      else { const behind = (hip.x-f.at.x)*F.x+(hip.z-f.at.z)*F.z; tilt = C((behind-.06)*2.4,0,.75); } f.pitch += (tilt-f.pitch)*Math.min(1,dt*18);
      const c = Math.cos(f.pitch), s = Math.sin(f.pitch), A = u.uAnk.value[i], T = u.uToe.value[i], N = u.uSole.value[i], J = u.uJoint.value[i], K = u.uKnee.value[i], B = u.uBend.value[i], out = f.yaw-f.side*.10; a.set(-Math.sin(out),0,-Math.cos(out)); T.copy(a).multiplyScalar(c); T.y = -s; N.copy(a).multiplyScalar(s); N.y = c;      // the foot rolls over its ball
      A.copy(f.at).addScaledVector(a,BALL).addScaledVector(T,-BALL).addScaledVector(N,ANKLE); A.y += lift; J.copy(hip).addScaledVector(X,f.side*.075); J.y -= HIP; B.copy(a).add(F).addScaledVector(X,f.side*.12).normalize(); b.subVectors(A,J); const d = b.length(); b.divideScalar(d); B.addScaledVector(b,-B.dot(b)).normalize(); K.addVectors(J,A).multiplyScalar(.5).addScaledVector(B,Math.sqrt(Math.max(.0004,HALF*HALF-d*d/4))); });
    u.uHip.value.copy(hip); u.uSway.value.lerp(a.copy(vel).multiplyScalar(-.10),Math.min(1,dt*4)); } };
}
