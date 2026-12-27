# Packs the lost ship: python3 pack-ship.py <assets folder>, in a folder where prep-ship.mjs has run for every part.
# Also builds the broken middle of the hull from planks (painted with the stern's own wood) and the ship's solid shape.
# Every part faces +z, real size in metres. Ship frame: keel at y 0, bow at +z, middle at 0. PLACE must match PARTS in src/caves.js.
# In the pictures, blue near zero means "this glows" (windows, pearl, lamps); everything else is kept above that.
import numpy as np,sys,gzip
from PIL import Image,ImageFilter
from scipy.spatial import cKDTree
A=sys.argv[1]
#        front, length m, along axis, colour px, lite px, normal px
PART={'bow':(1,8.5,2,2048,1024,1024),'stern':(-1,6.0,2,2048,1024,1024),'mast':(1,9.0,1,1024,512,512),'wheel':(1,1.75,1,1024,512,512),'lantern':(1,.62,1,1024,512,512),'octopus':(1,1.7,2,1024,512,512)}
PLACE={'bow':(0,0,6.65),'stern':(0,0,-5.9),'mast':(3.2,2.75,2.1),'wheel':(0,3.86,-4.6)}
solid=[]; rnd=np.random.default_rng(7)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def turn(P,f): return np.stack([-f*P[:,2],P[:,1],f*P[:,0]],1)
def write(name,P,U,N,T,i):                              # drops unused corners and orders them for the graphics chip
    u,i=np.unique(i,return_inverse=True); i=i.ravel(); f=np.full(len(u),1<<30); np.minimum.at(f,i,np.arange(i.size)); o=np.argsort(f); inv=np.empty_like(o); inv[o]=np.arange(len(o)); u=u[o]; i=inv[i]; m=len(u); assert m<65536
    lim=np.abs(P).max()*1.001; z=np.zeros(m)
    b=np.array([m,len(i)],'<u4').tobytes()+np.round(np.c_[P[u],z]/lim*32767).astype('<i2').tobytes()+np.round(np.clip(U[u],0,1)*65535).astype('<u2').tobytes()+np.round(np.c_[N[u],z]*127).astype('i1').tobytes()+np.round(np.clip(T[u],-1,1)*127).astype('i1').tobytes()+i.astype('<u2').tobytes()
    g=gzip.compress(b,9,mtime=0); open(f'{A}/ship-{name}.dat','wb').write(g); print(f'{name:14} unit {lim:.4f} corners {m} triangles {len(i)//3} {len(g)//1024} KB')
def sample(P,I,n):
    a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]]; s=np.linalg.norm(np.cross(b-a,c-a),axis=1); t=rnd.choice(len(I),n,p=s/s.sum()); w=rnd.dirichlet([1,1,1],n); return t,w
def texels(P,U,I,S,n=5000000):                          # where on the model each dot of the picture lies
    t,w=sample(P,I,n); q=np.einsum('ij,ijk->ik',w,P[I[t]]); v=np.einsum('ij,ijk->ik',w,U[I[t]]); M=np.full((S,S,3),9,'f4'); M[(v[:,1]%1*S).astype(int)%S,(v[:,0]%1*S).astype(int)%S]=q; return M
def grow(m,k=5): return np.asarray(Image.fromarray((m*255).astype('u1')).filter(ImageFilter.MaxFilter(k)))>127
stern=None
for n,(f,L,ax,cs,ls,ns) in PART.items():
    P=np.fromfile(n+'.pos','f4').reshape(-1,3).astype('f8'); N=turn(np.fromfile(n+'.nor','f4').reshape(-1,3).astype('f8'),f); U=np.fromfile(n+'.uv','f4').reshape(-1,2); R=P.copy(); F=np.fromfile(n+'.full.idx','u4')
    P=turn(P,f); P*=L/np.ptp(P[:,ax]); base=P[:,1].min(); P[:,1]-=base; N/=np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]; T=np.zeros((len(P),4))
    if n=='octopus': d=np.hypot(R[:,0]+.03,R[:,2]); x,z=P[:,0],P[:,2]-.05; q=np.maximum(np.hypot(x,z),1e-6); T=np.c_[ss(.15,.5,d)*ss(.03,-.05,R[:,1]),x/q,z/q,ss(-.12,.08,R[:,1])]   # arm reach, arm direction, head
    print(n,'box',P.min(0).round(2),P.max(0).round(2))
    for k in('full','lite'): write(n+('' if k=='full' else '-lite'),P,U,N,T,np.fromfile(f'{n}.{k}.idx','u4'))
    if n in PLACE: t,w=sample(P,F.reshape(-1,3),int(60000*max(.2,L/8.5))); solid.append(np.einsum('ij,ijk->ik',w,P[F.reshape(-1,3)[t]])+PLACE[n])
    C=np.asarray(Image.open(n+'.col.img').convert('RGB').resize((2048,2048),Image.LANCZOS)).astype('f4'); key=np.zeros(C.shape[:2],bool); r,g,b=C[...,0],C[...,1],C[...,2]
    if n in('stern','lantern'):
        M=texels(R,U,F.reshape(-1,3),2048); X,Y,Z=M[...,0],M[...,1],M[...,2]
        if n=='stern':
            pane=(X>.3)&(X<2)&(Y>.03)&(Y<.185)&np.any([abs(Z-c)<.05 for c in(.188,.065,-.065,-.188)],0); key=grow(pane&(r>125)&(b<r*.42)&(g<r*.72),3); C[key]=C[key]*[1.15,1.05,0]; print('  window dots',key.sum())
            deck=(Y>.12)&(Y<.33)&(X<.42)&(abs(r-b)<r*.38)&(r>70); deck=grow(deck,3)&~key; l=C[deck].mean(1,keepdims=True); C[deck]=l*np.array([.98,.72,.50]); print('  deck dots',deck.sum())
        else:
            pearl=(np.sqrt((X-.073)**2+(Y+.18)**2+(Z-.026)**2)<.115)&(r>185); glass=(np.hypot(X,Z)<.29)&(Y>-.3)&(Y<.07)&(b>r*.38)&(r>110)&~pearl; glass=grow(glass,3)&~grow(pearl,3); pearl=grow(pearl,3)
            C[pearl]=C[pearl]*[1.05,.93,0]; C[glass]=C[glass]*[.8,.62,0]; key=pearl|glass; print('  pearl dots',pearl.sum(),'glass dots',glass.sum())
        C=C.clip(0,255)
    o=~key; C[o,2]=np.maximum(C[o,2],C[o,0]*.24); im=Image.fromarray(C.astype('u1'))
    if n=='stern': stern=(R,U,F.reshape(-1,3),C)
    im.resize((cs,cs),Image.LANCZOS).save(f'{A}/ship-{n}.webp',quality=86,method=5); im.resize((ls,ls),Image.LANCZOS).save(f'{A}/ship-{n}-lite.webp',quality=86,method=5)
    Image.open(n+'.nrm.img').convert('RGB').resize((ns,ns),Image.LANCZOS).save(f'{A}/ship-{n}-n.webp',quality=86,method=5)

# ---- wood for the hull: flat views of the stern's inner wall (clean) and its side (mossy)
def flat(rt,fw,x0,x1,y0,y1,W,H,near):
    R,U,I,C=stern; t,w=sample(R,I,9000000); q=np.einsum('ij,ijk->ik',w,R[I[t]]); v=np.einsum('ij,ijk->ik',w,U[I[t]]); x=q@np.array(rt); k=(x>x0)&(x<x1)&(q[:,1]>y0)&(q[:,1]<y1)&near(q); q,v,x=q[k],v[k],x[k]; o=np.argsort(q@np.array(fw)); S=C.shape[0]
    im=np.zeros((H,W,3),'f4'); a=((y1-q[:,1])/(y1-y0)*H).astype(int).clip(0,H-1)[o]; b=((x-x0)/(x1-x0)*W).astype(int).clip(0,W-1)[o]; im[a,b]=C[(v[:,1]%1*S).astype(int)%S,(v[:,0]%1*S).astype(int)%S][o]
    for _ in range(12):                                  # fill the pinholes from their neighbours
        h=im.sum(2)==0
        if not h.any(): break
        s=sum(np.roll(im,d,a_) for d in(-1,1) for a_ in(0,1)); c=sum((np.roll(im,d,a_).sum(2)>0) for d in(-1,1) for a_ in(0,1)); im[h&(c>0)]=(s/np.maximum(c,1)[...,None])[h&(c>0)]
    return im
W=1024; wood=np.zeros((W,W,3),'f4'); wood[:480]=flat((0,0,1),(-1,0,0),-.25,.25,-.2,.2,W,480,lambda q:q[:,0]<.1)
wood[480:960]=flat((1,0,0),(0,0,1),-.04,.26,-.26,.05,W,480,lambda q:q[:,2]>.1)
wood[960:,:340]=(255,170,0); wood[960:,340:680]=(196,150,72); wood[960:,680:]=(58,52,48)      # lamp glow, gold, iron
Image.fromarray(wood.clip(0,255).astype('u1')).save(A+'/ship-hull.webp',quality=86,method=5)
h=np.asarray(Image.fromarray(wood.mean(2).clip(0,255).astype('u1')).filter(ImageFilter.GaussianBlur(1))).astype('f4')/255; h[950:]=.5; gx=(np.roll(h,-1,1)-np.roll(h,1,1))*3; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*3; nn=np.stack([-gx,gy,np.ones_like(h)],2); nn/=np.linalg.norm(nn,axis=2)[...,None]
Image.fromarray(((nn*.5+.5)*255).astype('u1')).resize((512,512)).save(A+'/ship-hull-n.webp',quality=86,method=5)

# ---- the broken middle: planks bent over ribs, from the bow's open end to the stern's
Y=np.array([0,.2,.6,1,1.4,1.8,2.2,2.6,3,3.4,3.8,4.2]); XB=np.array([.15,.8,1.34,1.68,1.88,2.06,2.12,2.1,2.05,2.03,2.0,1.9]); XS=np.array([.15,1.0,1.8,2.1,2.3,2.34,2.37,2.38,2.32,2.24,2.15,2.05])
Z0,Z1=-3.7,3.2; HP,HU,HN,HI=[],[],[],[]
def skin(z,s):                                          # s 0 at the keel to 1 at the rail: a point on the hull and its outward direction
    k=np.clip((z-Z0)/(Z1-Z0),0,1); X=XS*(1-k)+XB*k+.10*np.sin(k*np.pi); l=np.r_[0,np.cumsum(np.hypot(np.diff(X),np.diff(Y)))]; a=s*l[-1]; p=np.array([np.interp(a,l,X),np.interp(a,l,Y)]); e=np.array([np.interp(min(a+.15,l[-1]),l,X)-np.interp(max(a-.15,0),l,X),np.interp(min(a+.15,l[-1]),l,Y)-np.interp(max(a-.15,0),l,Y)]); e/=np.linalg.norm(e); return p,np.array([e[1],-e[0]]),e
def bar(C,A_,B_,ha,hb,uv,along):                        # a beam along the points C, with side vectors A_, B_ and half sizes ha, hb; uv: u0,u1,v0,v1
    m=len(C); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; d/=d[-1]; u0,u1,v0,v1=uv
    for a,b,sa,sb in((A_,B_,ha,hb),(-A_,B_,ha,hb),(B_,-A_,hb,ha),(-B_,-A_,hb,ha)):   # four long sides
        o=sum(map(len,HP)); ed=np.stack([C+a*sa[:,None]-b*sb[:,None],C+a*sa[:,None]+b*sb[:,None]],1).reshape(-1,3); HP.append(ed); HN.append(np.repeat(a,2,0)); HU.append(np.stack([np.repeat(u0+(u1-u0)*d,2),np.tile([v0,v1],m)],1))
        for j in range(m-1): q=o+j*2; HI.extend([q,q+2,q+1,q+1,q+2,q+3])
    for e,s in((0,-1),(m-1,1)):                          # the two ends
        o=sum(map(len,HP)); c=C[e]; HP.append(np.array([c-A_[e]*ha[e]-B_[e]*hb[e],c+A_[e]*ha[e]-B_[e]*hb[e],c-A_[e]*ha[e]+B_[e]*hb[e],c+A_[e]*ha[e]+B_[e]*hb[e]])); t=C[e]-C[e-1 if e else 1]; HN.append(np.tile(t/np.linalg.norm(t),(4,1))); HU.append(np.array([[u0,v0],[u0+.02,v0],[u0,v1],[u0+.02,v1]])); HI.extend([o,o+1,o+2,o+1,o+3,o+2])
K=12; dv=480/W/7.2
def plank(side,s,z0,z1,jag=(1,1)):
    m=max(3,int((z1-z0)/.7)+2); zs=np.linspace(z0,z1,m); c,a,b=[],[],[]; lift=rnd.normal(0,.012); tw=rnd.normal(0,.05)
    for z in zs: p,o,e=skin(z,s); p=p+o*(.03+lift+tw*(z-(z0+z1)/2)*.12); c.append([p[0]*side,p[1],z]); a.append([o[0]*side,o[1],0]); b.append([e[0]*side,e[1],0])
    hb=np.full(m,.5*4.9/K*.94); 
    if jag[0]: hb[0]*=rnd.uniform(.12,.5)
    if jag[1]: hb[-1]*=rnd.uniform(.12,.5)
    moss=s<.36+rnd.normal(0,.07); row=rnd.integers(0,7); v0=(480/W if moss else 0)+row*dv+.004; u0=rnd.uniform(0,max(.01,1-(z1-z0)/3.6)); u1=min(1,u0+(z1-z0)/3.6)
    bar(np.array(c),np.array(a),np.array(b),np.full(m,.05),hb,(u0,u1,v0,v0+dv*.92),0)
for side in(1,-1):
    for j in range(K):
        s=(j+.5)/K; near=(rnd.uniform(-2.9,-1.6),rnd.uniform(1.2,2.6))
        if side==1:                                       # port: mostly whole, a few gaps
            cut=rnd.uniform(-1.2,1.2)
            if j in(8,): plank(1,s,Z0+.2,cut-1.0,(0,1)); plank(1,s,cut+.6,Z1,(1,0))
            elif j==K-1: plank(1,s,Z0+.2,-1.4,(0,1)); plank(1,s,1.5,Z1,(1,0))
            else: plank(1,s,Z0+.2,cut-.015,(0,0)); plank(1,s,cut+.015,Z1,(0,0))
        elif j<4: cut=rnd.uniform(-1,1); plank(-1,s,Z0+.2,cut-.02,(0,0)); plank(-1,s,cut+.02,Z1,(0,0))
        else: e=1.55*np.sin((j-3)/(K-3)*2.2)+.35; plank(-1,s,Z0+.2,-e+rnd.uniform(-.35,.35)-.3,(0,1)); plank(-1,s,e+rnd.uniform(-.35,.35)-.1,Z1,(1,0))   # starboard: the great hole you swim in by
    for i,z in enumerate(np.linspace(Z0+.7,Z1-.7,5)):     # ribs
        top=.97 if side==1 else(.97,.80,.36,.62,.97)[i]; S=np.linspace(.0,top,11); c,a,b=[],[],[]
        for s in S: p,o,e=skin(z,s); p=p-o*.12; c.append([p[0]*side,p[1],z]); a.append([o[0]*side,o[1],0]); b.append([0,0,1])
        ha=np.full(11,.10); hb=np.full(11,.11)
        if top<.95: ha[-1]*=.3; hb[-1]*=.4
        v=rnd.integers(0,7)*dv; bar(np.array(c),np.array(a),np.array(b),ha,hb,(0,1,v+.004,v+dv*.9),0)
Xa=np.tile([1.,0,0],(6,1)); Ya=np.tile([0,1.,0],(6,1)); Za=np.tile([0,0,1.],(6,1))
zz=np.linspace(Z0-.3,Z1+.5,6); bar(np.c_[0*zz,0*zz+.12,zz],Xa,Ya,np.full(6,.2),np.full(6,.2),(0,1,480/W+dv,480/W+dv*1.9),0)      # keel
for z,k in((Z0+.75,1),(Z0+1.9,.0),(Z1-.6,1)):             # deck beams
    x=np.linspace(-2.05,2.05,6) if k else np.linspace(2.1,.55,6); bar(np.c_[x,0*x+3.62,0*x+z],Ya,Za,np.full(6,.09),np.r_[np.full(5,.11),.11 if k else .03],(0,1,dv*3,dv*3.9),0)
for x in np.arange(-1.75,1.9,.44):                       # the last boards of the deck, at both ends
    for a,b in((Z0-.1,Z0+rnd.uniform(.9,2.1)),(Z1-rnd.uniform(.8,1.7),Z1+.3)):
        if rnd.random()<.12: continue
        z=np.linspace(a,b,6); w=np.full(6,.205); w[-1 if a<0 else 0]*=.35; v=rnd.integers(0,7)*dv; bar(np.c_[0*z+x,0*z+3.75,z],Ya,Xa,np.full(6,.035),w,(.1,.5,v+.004,v+dv*.9),0)
nh=sum(map(len,HP))
def turned(c,prof,uv,k=10,up=False):                              # a lathe shape: prof is [(radius, height)]
    o=sum(map(len,HP)); t=np.arange(k+1)/k*2*np.pi; p=np.array([[c[0]+r*np.cos(a),c[1]+y,c[2]+r*np.sin(a)] for r,y in prof for a in t]); g=np.gradient(np.array(prof,float),axis=0); q=np.array([[np.cos(a)*d[1],-d[0],np.sin(a)*d[1]] for d in g for a in t]); q/=np.maximum(1e-6,np.linalg.norm(q,axis=1))[:,None]; HP.append(p); HN.append(q); u0,u1,v0,v1=uv; ys=np.array([y for _,y in prof]); ys=(ys-ys[0])/max(1e-6,ys[-1]-ys[0]); HU.append(np.array([[u0+(u1-u0)*ys[j],v0+(v1-v0)*i/k] if up else [u0+(u1-u0)*i/k,v0+(v1-v0)*j/(len(prof)-1)] for j in range(len(prof)) for i in range(k+1)]))      # up: the grain runs upwards
    for j in range(len(prof)-1):
        for i in range(k): a=o+j*(k+1)+i; HI.extend([a,a+k+1,a+1,a+1,a+k+1,a+k+2])
turned((0,0,2.1),[(.62,.1),(.55,.5),(.5,1.2),(.47,3.3)],(.1,.9,480/W+.02,.93),14,True)                  # the foot of the mast, up into the hollow sculpted part
GLOWUV=(.05,.28,.955,.985); GOLD=(.38,.62,.955,.985)
LAMPS=[(0,4.02,3.3),(1.7,4.86,-3.55),(-1.7,4.86,-3.55)]
for x,y,z in LAMPS:                                       # plain ship's lamps, still lit
    if x: turned((x,3.5,z),[(.075,0),(.06,.7),(.085,1.36),(0,1.37)],(.1,.5,dv*2+.004,dv*2.9),8,True)
    turned((x,y,z),[(.0,.0),(.13,.0),(.14,.05),(.10,.07)],GOLD); turned((x,y,z),[(.085,.06),(.115,.14),(.115,.22),(.075,.30)],GLOWUV); turned((x,y,z),[(.12,.29),(.14,.31),(.09,.38),(.03,.41),(.03,.46),(.0,.47)],GOLD)
P,N,U,I=np.concatenate(HP),np.concatenate(HN),np.concatenate(HU),np.array(HI); 
for k in('hull','hull-lite'): write(k,P,U,N,np.zeros((len(P),4)),I)
t,w=sample(P,I.reshape(-1,3),60000); solid.append(np.einsum('ij,ijk->ik',w,P[I.reshape(-1,3)[t]]))

# ---- solid shape: distance to the nearest wood, on a grid the diver is tested against
S=np.concatenate(solid); h=.4; lo=np.floor((S.min(0)-1.4)/h)*h; n=np.ceil((S.max(0)+1.4-lo)/h).astype(int)+1; g=np.stack(np.meshgrid(*[lo[a]+np.arange(n[a])*h for a in(2,1,0)],indexing='ij'),-1).reshape(-1,3)[:,::-1]
d=cKDTree(S).query(g,distance_upper_bound=1.7)[0]; d=np.minimum(d,1.7); b=np.r_[lo,h].astype('<f4').tobytes()+n.astype('<u4').tobytes()+np.round(d*150).astype('u1').tobytes(); z=gzip.compress(b,9,mtime=0); open(A+'/ship-solid.dat','wb').write(z); print('solid',n,lo,len(z)//1024,'KB')
