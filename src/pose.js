// Mermaids who sit: the same meshes as the ones who swim by (src/faces.js), bent further in the vertex shader. The spine curves, an arm bends round at the elbow, a hand closes round a handle, and loose hair follows a comb.
// Her own frame: x to her left, y to her back, z to her head. The arms are worked out as her left one and mirrored for the right.
import * as THREE from 'three';

const T = THREE, V = (x, y, z) => new T.Vector3(x,y,z);
const S0 = V(.20,.055,.40), E0 = V(.42,.0,.14), H0 = V(.64,-.12,-.22), C0 = V(.5966,-.1269,-.1678), W0 = V(.53,-.086,-.06);      // shoulder, elbow, hand, palm, wrist, as the mesh has them
const HL = V(.67,.05,-.74).normalize(), HW = V(-.33,-.87,-.36).addScaledVector(HL,-V(-.33,-.87,-.36).dot(HL)).normalize(), HN = HL.clone().cross(HW);      // along the fingers, to the thumb's side, out of the palm
const FA = W0.clone().sub(E0).normalize(), FB = HW.clone().addScaledVector(FA,-HW.dot(FA)).normalize().applyAxisAngle(FA,-75*Math.PI/180), FK = FA.clone().cross(FB), UA = E0.clone().sub(S0).normalize(), EL = .12;      // the forearm, the way it folds, its hinge, the upper arm, and how long the bend at the elbow is
const GRIP = { l0: .012, R: .034 }, G0 = C0.clone().addScaledVector(HL,GRIP.l0).addScaledVector(HN,GRIP.R);      // a closed fist, and its middle
const v3=v=>`vec3(${v.toArray().map(x=>x.toFixed(5))})`;
export const POSED = /* glsl */`
uniform float uSit; uniform vec4 uTail; uniform vec4 uS[2], uTu[2], uTw[2], uSw[2]; uniform float uFist[2], uBend[2]; uniform vec3 uCo,uCx,uCd,uCs,uSwing; uniform float uCk; uniform vec3 uLean; uniform float uCurl;
vec3 qr(vec4 q, vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
vec4 part(vec4 q, float w){ return normalize(mix(vec4(0.,0.,0.,1.),q,w)); }
// her spine as a curve: chest and hips each bend forward; everything keeps its own distance from it
void spine(float s, out vec3 c, out float a){ float h=s/20.; c=vec3(0.); a=0.; for(int i=0;i<20;i++){ float x=(float(i)+.5)*h; a = s>0. ? uLean.x*smoothstep(.02,.46,x) : uTail.x*smoothstep(0.,.42,-x)-uTail.y*smoothstep(uTail.z,uTail.z+.55,-x); c+=h*vec3(0.,s>0.?-sin(a):sin(a),cos(a)); }
  a = s>0. ? uLean.x*smoothstep(.02,.46,s) : -(uTail.x*smoothstep(0.,.42,-s)-uTail.y*smoothstep(uTail.z,uTail.z+.55,-s)); }
float side2(vec3 p,float x,float d){ return exp(-x*x/.05)*exp(-d*d/.06); }
const float AP=.500, RC=.050, SW=.130, TW=.040;
void pose(inout vec3 p, inout vec3 n, float tag, float loose){
  if(abs(uCurl)>.001&&p.z<.2){ float a=(.2-p.z)*uCurl, c=cos(a), s=sin(a), x=p.x; p.x=(1.-c)/uCurl+x*c; p.z=.2-(s/uCurl)+x*s; n.xz=vec2(n.x*c-n.z*s,n.x*s+n.z*c); }      // swimming a curve: her tail follows the way she came
  // arms, always worked out as her left one: fist, wrist, a round bend at the elbow (each slice of the arm stays square to the curve), then the shoulder
  float g=abs(tag); if(g>.012){ int i=tag>0.?0:1; vec3 m=vec3(tag>0.?1.:-1.,1.,1.),S=${v3(S0)},E=${v3(E0)},A=${v3(FA)},B=${v3(FB)},K=${v3(W0)}; p*=m; n*=m; float d=dot(p-E,A), up=dot(p-S,${v3(UA)});
    if(uFist[i]>0.&&d>.0&&g>.25){ vec3 L=${v3(HL)},W=${v3(HW)},N=${v3(HN)},C=${v3(C0)},v=p-C; float l=dot(v,L),w=dot(v,W),h=dot(v,N), th=smoothstep(.040,.062,w)*(1.-smoothstep(.0,.03,l)), l0=${GRIP.l0.toFixed(3)}, R=${GRIP.R.toFixed(3)}; if(l>l0){ float f=min((l-l0)/R,2.6)*uFist[i],r=R/max(uFist[i],.01); vec3 o=C+L*l0+W*w+N*r; float q=r-h; p=o+L*q*sin(f)-N*q*cos(f); float nl=dot(n,L),nn=dot(n,N); n+=L*(nl*cos(f)-nn*sin(f)-nl)+N*(nl*sin(f)+nn*cos(f)-nn); }
      p+=(N*.050+L*.020-W*.022)*th*uFist[i];
      vec4 q=part(uTw[i],smoothstep(.03,.25,d)); p=K+qr(q,p-K); n=qr(q,n); q=part(uSw[i],smoothstep(.17,.30,d)); p=K+qr(q,p-K); n=qr(q,n); }
    float t=uBend[i]; if(t>.001&&g>.10){ const float l=${EL.toFixed(3)}; float s=dot(p-E,A), x=clamp(s+.5*l,0.,l), f=t*x/l, r=l/t, ca=cos(f), sa=sin(f); vec3 A2=A*ca+B*sa, B2=B*ca-A*sa, v=p-E-A*s, k=cross(A,B); float b=dot(v,B), h=dot(v,k), y=(x-.5*l)/(.28*l);
      b-=smoothstep(.0,.05,-b)*.022*exp(-y*y)*smoothstep(1.4,2.1,t);      // the point of her elbow
      p = s<-.5*l ? p : E-A*.5*l+r*(A*sa+B*(1.-ca))+A2*(s+.5*l-x)+B2*b+k*h; n=A2*dot(n,A)+B2*dot(n,B)+k*dot(n,k); }
    { vec3 U=${v3(UA)}, c=S+U*up, v=p-c; float r=length(v), w=smoothstep(.02,.07,up)*(1.-smoothstep(.17,.23,up))*min(1.,uBend[i]); if(r>RC) p=c+v*mix(1.,(RC+(r-RC)*.15)/r,w); p-=U*AP*max(0.,up-.02)*(1.-smoothstep(.07,.17,g))*min(1.,uBend[i]); }      // no corner under a raised arm
    vec4 q=part(uTu[i],smoothstep(TW,.28,up)); p=S+qr(q,p-S); n=qr(q,n); q=part(uS[i],smoothstep(.0,SW,g)); p=S+qr(q,p-S); n=qr(q,n); p*=m; n*=m; }
  if(uSit>0.){ float s=clamp(mix(p.z,.40,smoothstep(.01,.05,g)),-3.,.50); if(loose>.5) s=max(s,-.02); vec3 c; float a; spine(s,c,a); float ca=cos(a),sa=sin(a),y=p.y,z=p.z-s; p=c+vec3(p.x,y*ca-z*sa,y*sa+z*ca); n=vec3(n.x,n.y*ca-n.z*sa,n.y*sa+n.z*ca); }
  // loose hair: the comb gathers and lifts the locks under it and draws them along; the lengths below swing after it
  if(loose>.5&&uCk>0.){ vec3 r=p-uCo; float x=dot(r,uCx),d=dot(r,uCd),v=dot(r,uCs), side=exp(-x*x/.022)*exp(-(d-.05)*(d-.05)/.020); float w=side*exp(-v*v/(v>0.?.020:.008)); p+=w*uCk*(uCs*.045-uCd*.030-uCx*x*.35); p+=uSwing*side2(p,x,d)*smoothstep(-.02,.45,v); }
}`;

export const poseUniforms = () => ({ uSit: { value: 0 }, uTail: { value: new T.Vector4(0,0,.75,0) }, uLean: { value: V(0,0,0) }, uCurl: { value: 0 }, uFist: { value: [0,0] }, uBend: { value: [0,0] }, ...Object.fromEntries(['uS','uTu','uTw','uSw'].map(k => [k,{ value: [new T.Vector4(0,0,0,1),new T.Vector4(0,0,0,1)] }])),
  uCo: { value: V(0,0,0) }, uCx: { value: V(1,0,0) }, uCd: { value: V(0,1,0) }, uCs: { value: V(0,0,1) }, uSwing: { value: V(0,0,0) }, uCk: { value: 0 } });      // tail: how far hips and fin bend, and where; the last six: the comb in her hair

// More corners round her arms, so that a bent elbow is round: every edge there is halved, its middle lifted a little onto the curve.
export function finer(g){ const tag=g.attributes.aTag,P=g.attributes.position,N=g.attributes.normal,I=g.index.array,n=P.count,on=i=>{const a=Math.abs(tag.getX(i));return a>.12&&a<.54},mid=new Map(),pairs=[],out=[],V3=(A,i)=>new T.Vector3(A.getX(i),A.getY(i),A.getZ(i));
  const m=(a,b)=>{if(!on(a)||!on(b))return -1;const k=a<b?a*65536+b:b*65536+a;if(!mid.has(k)){mid.set(k,n+pairs.length);pairs.push([a,b])}return mid.get(k)};
  for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2],x=m(a,b),y=m(b,c),z=m(c,a),k=(x>=0)+(y>=0)+(z>=0); if(k===3)out.push(a,x,z,x,b,y,z,y,c,x,y,z); else if(k===0)out.push(a,b,c); else { const [A,B,C,M]=x>=0?[a,b,c,x]:y>=0?[b,c,a,y]:[c,a,b,z]; out.push(A,M,C,M,B,C); } }
  const G=new T.BufferGeometry(); for(const k in g.attributes){const o=g.attributes[k],s=o.itemSize,A=new o.array.constructor((n+pairs.length)*s);A.set(o.array);pairs.forEach(([a,b],i)=>{for(let j=0;j<s;j++)A[(n+i)*s+j]=Math.round((o.array[a*s+j]+o.array[b*s+j])/2)});G.setAttribute(k,new T.BufferAttribute(A,s,o.normalized))}
  const Q=G.attributes.position; pairs.forEach(([a,b],i)=>{const A=V3(P,a),B=V3(P,b),M=A.clone().add(B).multiplyScalar(.5),na=V3(N,a).normalize(),nb=V3(N,b).normalize(),o=na.clone().multiplyScalar(-M.clone().sub(A).dot(na)).add(nb.clone().multiplyScalar(-M.clone().sub(B).dot(nb))).multiplyScalar(.5*.75);M.add(o);Q.setXYZ(n+i,M.x,M.y,M.z)});
  G.setIndex(new T.BufferAttribute(new Uint16Array(out),1)); return G; }

// Sets her down. chest: from her straight frame to where her upper body is now.
export function buildPose(u, { lean = .5, tail }) {
  u.uSit.value = 1; u.uLean.value.x = lean; u.uTail.value.set(...tail);
  // arm(): where the hand goes, and which way the elbow points
  const mir=(i,v)=>i?V(-v.x,v.y,v.z):v.clone(), ROT=t=>new T.Quaternion().setFromAxisAngle(FK,t), set4=(a,q)=>a.set(q.x,q.y,q.z,q.w), pos=q=>q.w<0?q.set(-q.x,-q.y,-q.z,-q.w):q;
  const split=(q,ax)=>{const d=ax.x*q.x+ax.y*q.y+ax.z*q.z,tw=pos(new T.Quaternion(ax.x*d,ax.y*d,ax.z*d,q.w).normalize());return[tw,pos(q.clone().multiply(tw.clone().invert()))]};
  const fore=(t,X)=>{const v=X.clone().sub(E0),a=v.dot(FA),w=v.addScaledVector(FA,-EL/2),r=EL/Math.max(t,1e-4);return E0.clone().addScaledVector(FA,-EL/2+r*Math.sin(t)).addScaledVector(FB,r*(1-Math.cos(t))).add(w.applyQuaternion(ROT(t)))};
  const arm=(i,to,pole,Hx=H0)=>{ const d=mir(i,to).sub(S0),P=mir(i,pole),L=d.length(); d.normalize(); let a=0,b=2.65; for(let k=0;k<26;k++){const t=(a+b)/2; if(fore(t,Hx).distanceTo(S0)>L)a=t; else b=t;} const t=(a+b)/2, h=fore(t,Hx), dir=h.clone().sub(S0).normalize(), apex=fore(t/2,E0.clone().addScaledVector(FA,EL/2)).clone(), e=E0.clone().sub(S0);
    const fr=(d,e)=>{const y=e.clone().addScaledVector(d,-e.dot(d)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(d,y,d.clone().cross(y)))};
    const q1=fr(d,P).multiply(fr(dir,e).invert()), [tw,sw]=split(q1,UA); set4(u.uS.value[i],sw); set4(u.uTu.value[i],tw); u.uBend.value[i]=t; const out=x=>mir(i,x.sub(S0).applyQuaternion(q1).add(S0)); return {H2:out(h),E2:out(E0.clone()),q:q1.clone().multiply(ROT(t))}; };
  // a fist round a handle: where the middle of the handle is, which way its thumb end points, and which way the elbow points (her own frame)
  const grip=(i,at,X,pole)=>{ const basis=(l,w)=>new T.Matrix4().makeBasis(l,w,l.clone().cross(w)),B=new T.Quaternion().setFromRotationMatrix(basis(HL,HW)).invert(),off=G0.clone().sub(W0),a=mir(i,at),x=mir(i,X); let F=V(0,0,1),Q,A; u.uFist.value[i]=1;
    for(let k=0;k<8;k++){ const L=F.clone().addScaledVector(x,-F.dot(x)).normalize(); Q=new T.Quaternion().setFromRotationMatrix(basis(L,x)).multiply(B); A=arm(i,mir(i,a.clone().sub(off.clone().applyQuaternion(Q))),pole,W0); F.lerp(FA.clone().applyQuaternion(A.q),.7).normalize(); }
    const [tw,sw]=split(A.q.clone().invert().multiply(Q),FA); set4(u.uTw.value[i],tw); set4(u.uSw.value[i],sw); return A; };
  const chest=(()=>{ const s=.40,A=lean,ss=x=>{const t=Math.max(0,Math.min(1,(x-.02)/.44));return t*t*(3-2*t)}; let y=0,z=0,a=0; for(let i=0;i<20;i++){a=A*ss((i+.5)*s/20);y-=Math.sin(a)*s/20;z+=Math.cos(a)*s/20} a=A*ss(s); return new T.Matrix4().makeTranslation(0,y,z).multiply(new T.Matrix4().makeRotationX(a)).multiply(new T.Matrix4().makeTranslation(0,0,-s)); })();
  return { arm, grip, chest };
}

// ---------- combing ----------
// One slow stroke after another. The hand and the comb repeat exactly, so they are worked out once, as a list of moments; the head, the eyes and the ends of her hair drift on their own.
const E=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*x*(x*(6*x-15)+10)}, LOOP=5;
const at=t=>{const q=((t%LOOP)+LOOP)%LOOP, down=E(.2,2.8,q), lift=E(2.65,3.25,q), back=E(2.95,4.5,q), set=E(4.2,4.9,q);return{z:.70-.66*down+.66*back,out:.16*lift*(1-set)+.04*Math.sin(Math.PI*back),tip:-.10*down+.10*back,bite:E(0,.45,q)*(1-E(2.55,3.1,q)),y:.18*lift*(1-set)}};

const O3 = V(-.70,.70,.10).normalize(), STEPS = 90, KEYS = 48;      // O3: her hair there is a wall, facing back and to her right
export function buildCombing(u, { grip, chest }, comb) {
  const list = new Float32Array(STEPS*KEYS), H = new T.Matrix4(), dir = (v, a, o) => v.clone().transformDirection(chest).toArray(a,o);
  const quats = ['uS','uTu','uTw','uSw'].map(k => u[k].value[1]);
  for (let i = 0; i < STEPS; i++) { const { z, out, tip, bite, y } = at(i/STEPS*LOOP), o = i*KEYS;
    const X = V(.70,.70,0).applyAxisAngle(V(0,0,1),-.25+y).addScaledVector(V(0,0,1),tip).normalize(), D = O3.clone().negate().addScaledVector(X,O3.dot(X)).normalize(), Z = X.clone().cross(D).normalize();
    const head = O3.clone().multiplyScalar(.475+out).add(V(.07,.07,0)); head.z = z; const mid = head.clone().addScaledVector(X,-.20); grip(1,mid,X,V(-.75,-.35,-.75));
    H.makeBasis(X,D.clone().negate(),Z.clone().negate()).setPosition(mid).premultiply(chest); list.set(H.elements,o); quats.forEach((q,k) => { q.toArray(list,o+16+k*4); if (i) { let d = 0; for (let j = 0; j < 4; j++) d += list[o+16+k*4+j]*list[o-KEYS+16+k*4+j]; if (d < 0) for (let j = 0; j < 4; j++) list[o+16+k*4+j] *= -1; } });
    list[o+32] = u.uBend.value[1]; list[o+33] = bite; head.clone().addScaledVector(D,.03).applyMatrix4(chest).toArray(list,o+34); dir(X,list,o+37); dir(D,list,o+40); dir(V(0,0,-1),list,o+43); }
  const k = new Float32Array(KEYS), blink = (t, x) => { const d = Math.abs(t-x); return d < .15 ? Math.cos(d/.15*1.5708) : 0; };
  return t => { const q = ((t/LOOP%1)+1)%1*STEPS, i = Math.floor(q)%STEPS, f = q-Math.floor(q), a = i*KEYS, b = (i+1)%STEPS*KEYS; for (let j = 0; j < KEYS; j++) k[j] = list[a+j]+(list[b+j]-list[a+j])*f;
    comb.matrix.fromArray(k); comb.matrixWorldNeedsUpdate = true; quats.forEach((v,n) => v.fromArray(k,16+n*4).normalize()); u.uBend.value[1] = k[32]; u.uCk.value = k[33]; u.uCo.value.fromArray(k,34); u.uCx.value.fromArray(k,37); u.uCd.value.fromArray(k,40); u.uCs.value.fromArray(k,43);
    const A = at(t-.22).bite, B = at(t-.5).bite, w = B*Math.sin(t*3.1)*.012; u.uSwing.value.set(-.02*A-w,.05*A+w,-.02*A).transformDirection(chest).multiplyScalar(.05*A+.018*Math.sin((t-.3)*2.7)*(1-A));
    const g = at(t-.1).bite, h = at(t-.35).bite; u.uTurn.value.set(.75-.05*g+.02*Math.sin(t*.7),-.17+.05*Math.sin(t*.55)+.04*g,.05-.04*g+.015*Math.sin(t*.9)); u.uTrail.value.set(.75-.05*h,-.17+.05*Math.sin((t-.3)*.55)+.04*h,.05-.04*h).multiplyScalar(.8);
    const m = t%13; u.uMood.value.set(Math.max(.03*g,blink(m,1.2),blink(m,3.6),blink(m,6.4),blink(m,9),blink(m,11.7)),.84,0,.04); u.uGaze.value.set(.10+.12*Math.sin(t*.55),.05*Math.sin(t*.8)); u.uBeat.value = t*.9; };
}
