# Moves her face toward a front picture: places on the smiling mesh (metres) paired with the same places in the picture (pixels).
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
PX=.00055; MID=(510.5,354.); ROLL=np.radians(1.45); Z0=1.474
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def to_m(p):
    q=np.array(p,float)-MID; c,s=np.cos(ROLL),np.sin(ROLL); x=q[:,0]*c+q[:,1]*s; y=-q[:,0]*s+q[:,1]*c; return np.stack([x*PX,Z0-y*PX],1)
# mesh place for the +x side: (x,z), picture left (-x), picture right (+x); middle ones have x=0
P=[((.0830,1.4700),(367.6,339),(653.9,344.7)),((.0265,1.4605),(458.2,364.8),(562.2,368)),((.0530,1.4905),(405.3,323),(615.1,329.2)),((.0710,1.4845),(383.6,327.6),(635.7,333.3)),((.0350,1.4825),(434.9,332.2),(585.5,340.2)),((.0700,1.4675),(387,351.1),(633.4,357.3)),((.0550,1.4650),(410,356),(610.5,362)),((.0400,1.4622),(439.5,361.9),(580.9,365.7)),
 ((.0235,1.4200),(460.1,447),(549.8,447)),((.0145,1.4165),(481.9,455.5),(525,455.5)),((0,1.4090),(503.6,473.9),None),
 ((.0400,1.4040),(403.1,486.8),(595.8,494.6)),((0,1.3935),(500.5,508.7),None),((.0200,1.3955),(452.9,501.3),(546.1,505)),((0,1.4010),(503.4,493.6),None),((.0200,1.4030),(455,488.8),(549,491.5)),
 ((0,1.3842),(501.6,533),None),((.0200,1.3885),(452.9,520.5),(546,523.2)),((0,1.3735),(501.6,561.3),None),((.0200,1.3780),(452.9,546.4),(546,548.5)),((.0320,1.3905),(421.8,515.4),(577,520)),
 ((0,1.3400),(500.5,634.5),None),((.0300,1.3460),(445,614),(555,613)),((.0560,1.3600),(400,579),(603,578)),((.0770,1.3800),(364,540),(637,541)),((.0890,1.4000),(341,500),(662,502)),((.1000,1.4400),(326,440),(686,440))]
SRC=[];TGT=[];IMG=[]
for (x,z),l,r in P:
    if r is None: SRC.append((x,z)); TGT.append((0,to_m([l])[0,1])); IMG.append(l)
    else:
        L,R=to_m([l])[0],to_m([r])[0]; t=((R[0]-L[0])/2,(L[1]+R[1])/2)
        SRC+=[(x,z),(-x,z)]; TGT+=[t,(-t[0],t[1])]; IMG+=[r,l]
SRC,TGT,IMG=[np.array(a,float) for a in(SRC,TGT,IMG)]
FIX=np.array([(x*s,z) for s in(1,-1) for x,z in((0,1.62),(.05,1.61),(.09,1.57),(.10,1.52),(.105,1.48),(.12,1.46),(0,1.56),(.05,1.55),(0,1.53),(.13,1.40),(.13,1.32),(.06,1.29),(0,1.27),(.10,1.27))],float); FIX=np.unique(FIX,axis=0)
def rbf(a,b):
    k=lambda p,q:np.linalg.norm(p[:,None]-q[None],axis=2); K=k(a,a)+np.eye(len(a))*2e-5; Q=np.c_[np.ones(len(a)),a]; n=len(a); A=np.block([[K,Q],[Q.T,np.zeros((3,3))]]); w=np.linalg.solve(A,np.r_[b,np.zeros((3,b.shape[1]))]); return lambda p:k(p,a)@w[:n]+np.c_[np.ones(len(p)),p]@w[n:]
def field(mouth):      # mouth: how much of the mouth's own widening is used (1 for the smile, less at rest, where closed lips stay closed)
    t=TGT.copy(); m=(np.abs(SRC[:,1]-1.392)<.021)&(np.abs(SRC[:,0])<.045); t[m,0]=SRC[m,0]+(t[m,0]-SRC[m,0])*mouth; k=np.ones(len(t),bool) if mouth==1 else ~(m&(np.abs(SRC[:,0])<.035))
    f=rbf(np.r_[SRC[k],FIX],np.r_[(t-SRC)[k],FIX*0]); return f
F1,F0=field(1.),field(.9)
topic=rbf(TGT,IMG)      # finished face -> picture
class Fit:
    def __init__(s,smile,calm,eyes):      # eyes: list of (centre, radius)
        s.S=smile; s.eyes=eyes; f=smile[:,1]<-.02; from scipy.interpolate import griddata
        gx,gz=np.meshgrid(np.linspace(-.12,.12,97),np.linspace(1.30,1.60,121)); fr=calm[(calm[:,1]<.02)&(np.abs(calm[:,0])<.115)]; g=griddata(fr[:,[0,2]],fr[:,1],(gx,gz),method='nearest'); s.Y=gaussian_filter(g,4)
    def y0(s,x,z): return map_coordinates(s.Y,[(z-1.30)/.30*120,(x+.12)/.24*96],order=1,mode='nearest')
    def move(s,p,by=None,mouth=1.,clear=True,strength=1.):      # p: where the points are; by: where they are while she smiles
        by=p if by is None else by; f=F1 if mouth==1. else F0; w_=sm(1.430,1.445,by[:,2])[:,None]; d=f(by[:,[0,2]])*(1-w_)+f(p[:,[0,2]])*w_
        d*=(sm(.035,-.045,by[:,1]))[:,None]*strength; q=p.copy(); q[:,0]+=d[:,0]; q[:,2]+=d[:,1]; q[:,1]+=.9*(s.y0(q[:,0],p[:,2])-s.y0(p[:,0],p[:,2]))*sm(.0,-.05,p[:,1])
        if clear:
            for c,r in s.eyes:
                v=q-c; l=np.linalg.norm(v,axis=1); i=(l<r+.0010)&(v[:,1]<0)&(np.abs(v[:,0])<r)&(np.abs(v[:,2])<r); q[i]=c+v[i]/l[i][:,None]*(r+.0010)
        return q
    def ease(s,q,F,n=24):      # irons out the crease beside the mouth
        E=np.array([(f[i],f[(i+1)%len(f)]) for f in F for i in range(len(f))]); dg=np.maximum(np.bincount(E.ravel(),minlength=len(q)),1)[:,None]; S=s.S; ax=np.abs(q[:,0])
        w=(np.exp(-((ax-.069)/.017)**4-((q[:,2]-1.404)/.024)**4)*sm(-.03,-.06,q[:,1]))[:,None]; q=q.copy()
        for _ in range(n): a=np.zeros_like(q); np.add.at(a,E[:,0],q[E[:,1]]); np.add.at(a,E[:,1],q[E[:,0]]); q+=(a/dg-q)*w*.7
        return q
def rims(pic):      # the picture without her eyes and teeth: only the rims of lids and lips are left to paint on
    from PIL import Image,ImageDraw
    pic=pic.copy(); x_,y_=np.meshgrid(np.arange(1024),np.arange(1024)); un=lambda u,v,z:(330+u/4.384,290+v/4.384) if z==1 else (370+u/4.827,430+(v-438)/4.827)
    def area(poly,g): M=Image.new('L',(1024,1024),0); ImageDraw.Draw(M).polygon(poly,fill=255); return np.clip(gaussian_filter(np.asarray(M)/255.,g),0,1)
    up=[(160,712),(270,755),(400,782),(520,806),(630,818),(740,812),(850,800),(970,780),(1090,750)]; lo=[(1090,750),(970,840),(850,888),(740,922),(635,935),(520,915),(400,875),(270,800),(160,712)]
    U=[un(a,b-9,2) for a,b in up]; L=[un(a,b+9,2) for a,b in lo]; xs=[a for a,_ in U]; mid=np.interp(np.arange(1024),xs,[(b+np.interp(a,[q[0] for q in L[::-1]],[q[1] for q in L[::-1]]))/2 for a,b in U]); w=area(U+L,.8)[...,None]
    lip=np.where((y_<mid[None])[...,None],np.array([178,88,72])/255.,np.array([196,98,90])/255.); pic=pic*(1-w)+lip*w
    for e in([(160,212),(235,160),(330,140),(440,165),(510,235),(562,330),(480,318),(400,300),(250,270)],[(1420,240),(1340,185),(1250,168),(1120,215),(1060,270),(1015,344),(1100,335),(1180,325),(1330,298)]): w=area([un(a,b,1) for a,b in e],1.)[...,None]; pic=pic*(1-w)+np.array([150,98,80])/255.*w
    # the picture's soft shadows beside the nose, under the eyes and round the mouth are lightened: the game has its own light
    MR=np.zeros((1024,1024)); MR[455:605,372:634]=1; lum=pic.mean(2); F=Image.new('L',(1024,1024),0); ImageDraw.Draw(F).polygon(FACEPOLY,fill=255); F=np.asarray(F)/255.; gz=lambda s:gaussian_filter(lum*F,s)/np.maximum(gaussian_filter(F,s),1e-3); gain=np.clip(np.maximum(gz(70),.60)/np.maximum(gz(7),.05),1,1.6)**(.62+.33*np.clip(gaussian_filter(MR,9),0,1))
    keep=np.zeros((1024,1024))
    for q in([(395,482),(455,484),(503,489),(550,487),(603,490),(580,528),(546,552),(501,565),(452,550),(422,524)],[(338,300),(350,262),(480,254),(488,284),(400,284)],[(552,284),(556,262),(640,258),(690,280),(690,308),(640,286)],[(336,318),(360,305),(400,302),(440,310),(462,362),(440,366),(395,358),(362,346)],[(682,322),(660,311),(620,307),(580,316),(557,366),(580,371),(626,363),(658,352)]): keep=np.maximum(keep,area(q,4))
    return np.clip(pic*(1+(gain-1)*(1-keep)*gaussian_filter(F,6))[...,None],0,1)
def lids(uvT,T3,C3,H,W):      # C3: per corner, how far it travels in a blink, 0..1 of the way at that place
    lw=np.zeros((H,W)); lr=np.zeros((H,W))
    for k in np.where(C3[T3].max(1)>.02)[0]:
        X=uvT[k,:,0]*W-.5; Y=(1-uvT[k,:,1])*H-.5; d=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
        if abs(d)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(int(X.min())-1,int(X.max())+3),np.arange(int(Y.min())-1,int(Y.max())+3)); w1=((gx-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(gy-Y[0]))/d; w2=((X[1]-X[0])*(gy-Y[0])-(gx-X[0])*(Y[1]-Y[0]))/d; w0=1-w1-w2; m=(w0>-.3)&(w1>-.3)&(w2>-.3)&(gx>=0)&(gx<W)&(gy>=0)&(gy<H)
        r=np.clip(w0*C3[T3[k,0]]+w1*C3[T3[k,1]]+w2*C3[T3[k,2]],0,1)[m]; j,i=gy[m],gx[m]; new=r>lr[j,i]; j,i,r=j[new],i[new],r[new]; lr[j,i]=r; lw[j,i]=sm(.14,.30,r)
    return lw,lr
def travel(blink,calm):
    d=np.linalg.norm(blink-calm,axis=1)*(blink[:,2]<calm[:,2])*(calm[:,2]>1.447); q=np.zeros(len(d)); 
    for s in(1,-1):
        i=np.where((calm[:,0]*s>0)&(d>.0008))[0]; x=np.abs(calm[i,0]); top=np.array([d[i][np.abs(x-c)<.0035].max(initial=.0) for c in x]); q[i]=np.where(top>.004,d[i]/np.maximum(top,1e-6),0)
    return q
def hairline(sm_,C):
    def h(p):
        d=p-C; d=d/np.linalg.norm(d,axis=1)[:,None]; el=np.degrees(np.arcsin(d[:,2])); bk=.5+.5*np.sin(np.arctan2(d[:,1],d[:,0])); ed=90-(48+66*sm(.05,.62,bk)); wob=0; return sm(-9,2.5,el-ed+wob)*.8*sm(.42,.25,bk)*sm(.100,.092,np.abs(p[:,0]))
    return h
def shade(uvT,S3,T3,N3,size,pic,C3=None,HL=None):      # her skin picture: every spot of the head's own picture looks up the front picture through the smiling face
    """uvT: (t,3,2) places in the tile 0..1 (v up); S3 smiling verts; T3 tris; N3 vertex normals"""
    H=W=size; pos=np.zeros((H,W,3)); nor=np.zeros((H,W,3)); ok=np.zeros((H,W),bool)
    for k in range(len(T3)):
        X=uvT[k,:,0]*W-.5; Y=(1-uvT[k,:,1])*H-.5; d=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
        if abs(d)<1e-9: continue
        i0,i1=max(0,int(X.min())-1),min(W-1,int(X.max())+2); j0,j1=max(0,int(Y.min())-1),min(H-1,int(Y.max())+2); gx,gy=np.meshgrid(np.arange(i0,i1+1),np.arange(j0,j1+1))
        w1=((gx-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(gy-Y[0]))/d; w2=((X[1]-X[0])*(gy-Y[0])-(gx-X[0])*(Y[1]-Y[0]))/d; w0=1-w1-w2; e=-.02-1.2/max(abs(d)**.5,1); m=(w0>=e)&(w1>=e)&(w2>=e)&~(ok[j0:j1+1,i0:i1+1]&~((w0>=0)&(w1>=0)&(w2>=0)))
        if not m.any(): continue
        w=np.stack([w0,w1,w2],-1)[m]; pos[j0:j1+1,i0:i1+1][m]=w@S3[T3[k]]; nor[j0:j1+1,i0:i1+1][m]=w@N3[T3[k]]; ok[j0:j1+1,i0:i1+1][m]=True
    p=pos[ok]; n=nor[ok]; n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]; ip=topic(p[:,[0,2]]); col=np.stack([map_coordinates(pic[...,c],[ip[:,1],ip[:,0]],order=1,mode='nearest') for c in range(3)],1)
    from PIL import Image,ImageDraw
    M=Image.new('L',(1024,1024),0); ImageDraw.Draw(M).polygon(FACEPOLY,fill=255); M=gaussian_filter(np.asarray(M)/255.,7); M=np.clip(M*2-1,0,1); w=map_coordinates(M,[ip[:,1],ip[:,0]],order=1)*sm(.12,.45,-n[:,1])*sm(-.045,-.075,p[:,1])
    # elsewhere: the skin tone of the nearest painted skin, very soft
    ref=np.array([[430,215],[560,215],[610,240],[400,235],[455,470],[555,470],[420,585],[585,585],[500,600],[460,600],[545,600],[495,650],[440,650],[560,650]],float); rc=np.array([np.median(pic[int(y)-6:int(y)+7,int(x)-6:int(x)+7].reshape(-1,3),0) for x,y in ref]); tone=np.median(rc[:11],0)
    out=np.tile(tone,(H,W,1)); mix=col*w[:,None]+tone*(1-w[:,None])
    if C3 is not None:      # the part of the upper lid that comes down in a blink: plain lid skin with a dark lash line along its edge
        lw,lr=lids(uvT,T3,C3,H,W); lw,lr=lw[ok],lr[ok]; lc=np.array([.70,.47,.36])*(1-.16*lr[:,None]); dk=(sm(.60,.74,lr)*sm(.044,.058,np.abs(p[:,0])))[:,None]; lc=lc*(1-dk)+np.array([.13,.075,.06])*dk; mix=mix*(1-lw[:,None])+lc*lw[:,None]
    if HL is not None: hw=HL(p)[:,None]; mix=mix*(1-hw)+np.array([.44,.20,.11])*hw      # her hair grows out softly at the hairline
    out[ok]=mix; g=lambda q:np.clip(q*.96+.048,0,1); return g(out),g(tone)      # a little lighter: the water darkens her
FACEPOLY=[(470,182),(500,172),(560,172),(596,184),(640,212),(660,255),(672,300),(678,440),(668,500),(648,535),(612,575),(560,618),(500,642),(445,622),(398,583),(356,528),(340,490),(332,440),(334,380),(340,320),(362,285),(396,262),(432,218)]
    
def rest(v,S): return v+(S-v)*(.85*sm(1.445,1.452,v[:,2])*sm(1.52,1.50,v[:,2]))[:,None]
def ease_mouth(v,S,wide=.55):      # her calm mouth: wide and relaxed instead of drawn together, cheeks as full as when she smiles, corners barely up
    x,z=np.abs(S[:,0]),S[:,2]; w=sm(1.335,1.360,z)*sm(1.448,1.425,z)*sm(.100,.080,x)*sm(-.03,-.06,S[:,1]); at=lambda px,pz:v[np.argmin(np.where(S[:,1]<-.08,np.hypot(S[:,0]-px,S[:,2]-pz),9)),2]
    up,lo=[at(0,TGT[np.argmin(np.hypot(SRC[:,0],SRC[:,1]-q))][1]) for q in(1.3935,1.3842)]; c=(up+lo)/2; print('calm lips',up,lo); q=v.copy(); q[:,:2]+=(S-v)[:,:2]*(wide*w)[:,None]
    lip=np.exp(-((v[:,2]-c)/.017)**4)*sm(.062,.040,x)*w; q[:,2]-=(v[:,2]-c)*lip*.26; q[:,2]+=.0035*sm(.022,.052,x)*np.exp(-((v[:,2]-c)/.02)**2)*w; return q
def iris(n,green=((.10,.19,.11),(.38,.47,.29),(.50,.46,.24))):      # her green iris, golden round the pupil: n pixels across
    y,x=np.mgrid[0:n,0:n]/(n-1.)*2-1; r=np.hypot(x,y); a=np.arctan2(y,x); f=.5+.5*np.sin(a*37+3*np.sin(a*5)+r*4); g=.5+.5*np.sin(a*83+2*np.sin(a*7)); dk,md,au=[np.array(q) for q in green]
    c=md*(.78+.34*(f*.6+g*.4))[...,None]; w=sm(.62,.40,r)[...,None]*.75; c=c*(1-w)+au*(.8+.4*f)[...,None]*w; w=sm(.72,.97,r)[...,None]; c=c*(1-w)+dk*w; w=sm(.33,.28,r)[...,None]; c=c*(1-w)+np.array([.012,.012,.014])*w; return c,sm(1.,.95,r)

def soften(v,F,S):      # rounds her chin and jaw and shortens the tip of her nose, so she looks as young from the side as from the front
    E=np.array([(f[i],f[(i+1)%len(f)]) for f in F for i in range(len(f))]); dg=np.maximum(np.bincount(E.ravel(),minlength=len(v)),1)[:,None]; q=v.copy(); x,y,z=v.T; ax=np.abs(x); fr=sm(-.03,-.06,y)
    chin=np.exp(-((z-1.352)/.020)**2)*fr; jaw=np.exp(-((z-1.368)/.024)**2)*sm(.015,.04,ax)*fr; q[:,0]*=1+.16*chin+.05*jaw; b=v[(ax<.012)&(z<1.375)&(z>1.335)&(y<-.05)]; print('chin tip y,z',b[b[:,1].argmin()].round(4)); q[:,1]+=.0045*np.exp(-(ax/.022)**2-((z-1.352)/.016)**2)*fr; q[:,2]+=.0035*np.exp(-(ax/.03)**2)*sm(1.360,1.338,z)*fr
    n=v[(ax<.008)&(z>1.41)&(z<1.44)]; t=n[n[:,1].argmin()]; base=t[1]+.030; print('nose tip',t.round(4)); w=np.exp(-(ax/.024)**4-((z-t[2]-.004)/.026)**4)*sm(base,base-.012,y); q[:,1]+=(base-q[:,1])*.17*w
    W=(np.clip(.7*np.exp(-(ax/.05)**4-((z-1.350)/.020)**4)*fr+.35*np.exp(-(ax/.016)**4-((z-t[2]-.012)/.016)**4)*sm(base,base-.01,y),0,1))[:,None]
    for _ in range(10): a=np.zeros_like(q); np.add.at(a,E[:,0],q[E[:,1]]); np.add.at(a,E[:,1],q[E[:,0]]); q+=(a/dg-q)*W*.6
    return q-v
