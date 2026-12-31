# Moves her face toward a front picture: places on the smiling mesh (metres) paired with the same places in the picture (pixels).
import sys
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
# What differs from one mermaid to the next: the picture and the places marked in it.
WHO=sys.argv[1] if len(sys.argv)>1 else 'coral'; TIDE=WHO!='coral'; NEW2=WHO in('sun','moon'); PICTURE='/tmp/mw/'+({'coral':'front.png'}.get(WHO,f'front-{WHO}.png'))
if TIDE:      # the same places on the mesh, marked in her own picture
    PX=.00059; MID=(509.5,351.); ROLL=np.radians(1.8); P0=P
    Q=[((379,347),(640,355)),((464,374),(555,377)),((412,330),(604,337)),((390,335),(630,343)),((443,341),(576,349)),((391,357),(628,366)),((413,368),(605,374)),((437,371),(580,375)),
     ((467,447),(546,447)),((485,457),(528,459)),((506,470),None),((421,481),(582,489)),((504,502),None),((462,497),(546,500)),((505,487),None),((462,484),(549,488)),((504,518),None),((462,507),(546,510)),((505,545),None),((462,532),(549,532)),((438,508),(566,513)),
     ((503,609),None),((452,592),(556,591)),((415,564),(592,558)),((375,523),(632,520)),((352,482),(651,482)),((340,420),(663,430))]
    if NEW2: exec(open('/tmp/mw/marks.py').read())
    P=[(p[0],)+q for p,q in zip(P,Q)]
LIDSKIN,LIPU,LIPL,LIDC,ROOTS,GLOW=[np.array(q) for q in(TONES if NEW2 else ((118,74,52),(150,78,62),(165,86,73),(.66,.42,.30),(.085,.06,.055),.50) if TIDE else ((150,98,80),(178,88,72),(196,98,90),(.70,.47,.36),(.44,.20,.11),.60))]
SRC=[];TGT=[];IMG=[]
for (x,z),l,r in P:
    if r is None: SRC.append((x,z)); TGT.append((0,to_m([l])[0,1])); IMG.append(l)
    else:
        L,R=to_m([l])[0],to_m([r])[0]; t=((R[0]-L[0])/2,(L[1]+R[1])/2)
        SRC+=[(x,z),(-x,z)]; TGT+=[t,(-t[0],t[1])]; IMG+=[r,l]
SRC,TGT,IMG=[np.array(a,float) for a in(SRC,TGT,IMG)]
if TIDE:      # her mouth opens a little more than in the picture, corners up: seen from above, a closed smile reads as a smirk
    for (x,z),t in zip(SRC,TGT): t[1]+={1.3842:-.0036,1.3885:-.0032,1.3735:-.0030,1.3780:-.0026,1.3905:-.0010,1.4040:.0022}.get(round(z,4),0)
FIX=np.array([(x*s,z) for s in(1,-1) for x,z in((0,1.62),(.05,1.61),(.09,1.57),(.10,1.52),(.105,1.48),(.12,1.46),(0,1.56),(.05,1.55),(0,1.53),(.13,1.40),(.13,1.32),(.06,1.29),(0,1.27),(.10,1.27))],float); FIX=np.unique(FIX,axis=0)
def rbf(a,b):
    k=lambda p,q:np.linalg.norm(p[:,None]-q[None],axis=2); K=k(a,a)+np.eye(len(a))*2e-5; Q=np.c_[np.ones(len(a)),a]; n=len(a); A=np.block([[K,Q],[Q.T,np.zeros((3,3))]]); w=np.linalg.solve(A,np.r_[b,np.zeros((3,b.shape[1]))]); return lambda p:k(p,a)@w[:n]+np.c_[np.ones(len(p)),p]@w[n:]
def field(mouth):      # mouth: how much of the mouth's own widening is used (1 for the smile, less at rest, where closed lips stay closed)
    t=TGT.copy(); m=(np.abs(SRC[:,1]-1.392)<.021)&(np.abs(SRC[:,0])<.045); t[m,0]=SRC[m,0]+(t[m,0]-SRC[m,0])*mouth; k=np.ones(len(t),bool) if mouth==1 else ~(m&(np.abs(SRC[:,0])<.035))
    f=rbf(np.r_[SRC[k],FIX],np.r_[(t-SRC)[k],FIX*0]); return f
CX,CZ=TGT[[i for i,q in enumerate(SRC) if tuple(q)==(.0400,1.4040)][0]]      # where the corner of her smile ends up
F1,F0=field(1.),field(.9)
IMG0=np.array([q for (x,z),l,r in(P0 if TIDE else P) for q in([l] if r is None else [r,l])],float); TGT0=TGT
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
        w=(np.exp(-((ax-CX-.016)/.017)**4-((q[:,2]-CZ-.005)/.024)**4)*sm(-.03,-.06,q[:,1]))[:,None]; q=q.copy()
        for _ in range(n): a=np.zeros_like(q); np.add.at(a,E[:,0],q[E[:,1]]); np.add.at(a,E[:,1],q[E[:,0]]); q+=(a/dg-q)*w*.7
        return q
def rims(pic):      # the picture without her eyes and teeth: only the rims of lids and lips are left to paint on
    from PIL import Image,ImageDraw
    pic=pic.copy(); x_,y_=np.meshgrid(np.arange(1024),np.arange(1024))
    if WHO=='moon': pic=np.clip(pic*[1.,.965,.91],0,1)      # a warmer skin
    if WHO=='moon':      # her brows: a clearer arch, a little darker
        ax=np.abs(x_-511.); up_=(5*np.exp(-((ax-110)/36.)**2)-.5*np.exp(-((ax-42)/24.)**2))*np.exp(-((y_-284.)/26)**4); pic=np.stack([map_coordinates(pic[...,k],[y_+up_,x_],order=1,mode='nearest') for k in range(3)],-1); br=np.clip((.62-pic.mean(2))/.12,0,1)*(np.abs(y_-283)<24)*(ax>24)*(ax<158); br=gaussian_filter(br,.8)[...,None]; pic=pic*(1-br*np.array([.22,.25,.28]))
    un=lambda u,v,z:(330+u/4.384,290+v/4.384) if z==1 else (370+u/4.827,430+(v-438)/4.827)
    def area(poly,g): M=Image.new('L',(1024,1024),0); ImageDraw.Draw(M).polygon(poly,fill=255); return np.clip(gaussian_filter(np.asarray(M)/255.,g),0,1)
    up=[(160,712),(270,755),(400,782),(520,806),(630,818),(740,812),(850,800),(970,780),(1090,750)]; lo=[(1090,750),(970,840),(850,888),(740,922),(635,935),(520,915),(400,875),(270,800),(160,712)]
    U=[un(a,b-9,2) for a,b in up]; L=[un(a,b+9,2) for a,b in lo]
    eyes_=[[un(a,b,1) for a,b in e] for e in([(160,212),(235,160),(330,140),(440,165),(510,235),(562,330),(480,318),(400,300),(250,270)],[(1420,240),(1340,185),(1250,168),(1120,215),(1060,270),(1015,344),(1100,335),(1180,325),(1330,298)])]; lips_=[(395,482),(455,484),(503,489),(550,487),(603,490),(580,528),(546,552),(501,565),(452,550),(422,524)]
    lines=[[(338,300),(350,262),(480,254),(488,284),(400,284)],[(552,284),(556,262),(640,258),(690,280),(690,308),(640,286)],[(336,318),(360,305),(400,302),(440,310),(462,362),(440,366),(395,358),(362,346)],[(682,322),(660,311),(620,307),(580,316),(557,366),(580,371),(626,363),(658,352)]]; ends=((403,487,1),(596,493,-1))
    if TIDE:
        U=[(421,480),(431,485.5),(442,490.5),(455,495.5),(470,498.5),(487,500),(504,501.5),(520,500.5),(540,498.5),(560,495.5),(572,491.5),(583,488)]; L=[(583,489),(572,497.5),(560,503.5),(545,511.5),(525,516.5),(505,520),(485,516.5),(465,510.5),(450,502.5),(436,493.5),(421,481)]
        eyes_=[[(379,347),(388,337),(400,331),(420,329),(435,333),(447,343),(455,356),(463,374),(445,371),(430,370),(410,368),(395,361),(385,354)],[(641,354),(632,344),(615,337),(597,335),(580,344),(570,357),(556,377),(575,376),(595,375),(612,373),(626,367),(636,361)]]; lips_=[(421,481),(440,485),(478,482),(505,486),(525,483),(563,491),(583,489),(566,513),(540,535),(505,546),(475,540),(450,523),(435,506)]
        lines=[[(350,300),(375,285),(395,273),(440,281),(484,294),(482,309),(440,299),(395,290)],[(549,313),(552,295),(590,287),(635,280),(655,294),(664,312),(640,295),(600,299)],[(355,330),(385,319),(410,315),(440,323),(462,350),(467,376),(440,372),(395,366),(370,345)],[(667,340),(640,327),(605,321),(575,329),(552,365),(553,380),(590,377),(630,371),(650,352)]]; ends=((421,481,1),(583,489,-1))
        if NEW2: U,L,eyes_,lips_,lines,ends=RIM
        q=np.stack([x_-MID[0],y_-MID[1]]); c,s=np.cos(ROLL),np.sin(ROLL); u,v=-(q[0]*c+q[1]*s),-q[0]*s+q[1]*c; mx,my=u*c-v*s+MID[0],u*s+v*c+MID[1]      # loose hair crosses her left temple in the picture: that side is taken from the other one
        if not NEW2: w=area([(300,150),(425,150),(425,225),(398,268),(398,316),(352,319),(358,420),(330,430),(300,400)],3.)[...,None]; pic=pic*(1-w)+np.stack([map_coordinates(pic[...,k],[my,mx],order=1,mode='nearest') for k in range(3)],-1)*w
    xs=[a for a,_ in U]; mid=np.interp(np.arange(1024),xs,[(b+np.interp(a,[q[0] for q in L[::-1]],[q[1] for q in L[::-1]]))/2 for a,b in U]); w=area(U+L,.8)[...,None]
    lip=np.where((y_<mid[None])[...,None],LIPU/255.,LIPL/255.); pic=pic*(1-w)+lip*w
    if TIDE:      # smooth skin round her eyes: the lashes and the soft bags of the picture go, her lashes are made of their own
        zone=np.zeros((1024,1024))
        for q in([(345,318),(372,308),(410,308),(445,318),(470,345),(474,382),(455,398),(400,392),(365,372),(345,345)],[(676,330),(650,318),(610,314),(572,322),(547,350),(543,386),(562,402),(618,398),(658,378),(678,352)]): zone=np.maximum(zone,area(q,3.))
        good=np.clip(1-area(eyes_[0],4.)*3-area(eyes_[1],4.)*3-zone*1.2,0,1); good[:300]*=np.clip((pic.mean(2)[:300]-(DARK if NEW2 else .38))/.08,0,1); good[430:]=0; good[:,:350]=0; good[:,668:]=0; fl=np.stack([gaussian_filter(pic[...,k]*good,13) for k in range(3)],-1)/np.maximum(gaussian_filter(good,13),1e-4)[...,None]
        shade_=1-.16*np.clip(area([(372,330),(400,312),(445,320),(466,352),(440,342),(400,330)],5.)+area([(650,338),(620,317),(575,326),(552,358),(578,348),(618,337)],5.),0,1); zone=zone[...,None]; pic=pic*(1-zone)+fl*shade_[...,None]*zone
    for e in eyes_: w=area(e,1.)[...,None]; pic=pic*(1-w)+LIDSKIN/255.*w
    # the picture's soft shadows beside the nose, under the eyes and round the mouth are lightened: the game has its own light
    MR=np.zeros((1024,1024)); MR[455:605,372:634]=1; lum=pic.mean(2); F=Image.new('L',(1024,1024),0); ImageDraw.Draw(F).polygon(FACEPOLY,fill=255); F=np.asarray(F)/255.; gz=lambda s:gaussian_filter(lum*F,s)/np.maximum(gaussian_filter(F,s),1e-3); gain=np.clip(np.maximum(gz(70),GLOW)/np.maximum(gz(7),.05),1,1.6)**(.62+.33*np.clip(gaussian_filter(MR,9),0,1))
    keep=np.zeros((1024,1024))
    for q in [lips_]+(lines[:2] if TIDE else lines): keep=np.maximum(keep,area(q,4))
    pic=np.clip(pic*(1+(gain-1)*(1-keep)*gaussian_filter(F,6))[...,None],0,1)
    # the creases beside her mouth: plain cheek is painted over them, and the lip colour fades out before it reaches the corner
    lip=area(lips_,1.); near=[(np.hypot((x_-cx)/1.15,y_-cy),(x_-cx)*s) for cx,cy,s in ends]
    bad=np.clip(sum(sm(30,24,d) for d,_ in near)+(lip>.02),0,1); g=(1-bad)*F; fill=np.stack([gaussian_filter(pic[...,c]*g,17) for c in range(3)],-1)/np.maximum(gaussian_filter(g,17),1e-4)[...,None]
    for d,i in near: w=np.clip(sm(32,20,d)*(1-lip)+lip*sm(*((13,2) if TIDE else (26,7)),i)*sm(40,30,d),0,1); w=(gaussian_filter(w,1.5)*.94)[...,None]; pic=pic*(1-w)+fill*w
    if TIDE:      # her lower lip reaches right into the corners
        for q in CORNERS if NEW2 else([(424,486),(436,493),(446,503),(444,514),(434,507),(425,496)],[(580,494),(569,500),(558,508),(560,519),(571,512),(579,503)]): w=(area(q,2.)*.85)[...,None]; pic=pic*(1-w)+LIPL/255.*1.12*w
    return pic
def lids(uvT,T3,C3,H,W):      # C3: per corner, how far it travels in a blink, 0..1 of the way at that place
    lw=np.zeros((H,W)); lr=np.zeros((H,W))
    for k in np.where(C3[T3].max(1)>.02)[0]:
        X=uvT[k,:,0]*W-.5; Y=(1-uvT[k,:,1])*H-.5; d=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0])
        if abs(d)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(int(X.min())-1,int(X.max())+3),np.arange(int(Y.min())-1,int(Y.max())+3)); w1=((gx-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(gy-Y[0]))/d; w2=((X[1]-X[0])*(gy-Y[0])-(gx-X[0])*(Y[1]-Y[0]))/d; w0=1-w1-w2; m=(w0>-.3)&(w1>-.3)&(w2>-.3)&(gx>=0)&(gx<W)&(gy>=0)&(gy<H)
        r=np.clip(w0*C3[T3[k,0]]+w1*C3[T3[k,1]]+w2*C3[T3[k,2]],0,1)[m]; j,i=gy[m],gx[m]; new=r>lr[j,i]; j,i,r=j[new],i[new],r[new]; lr[j,i]=r; lw[j,i]=sm(.14,.30,r)
    if NEW2:      # no jagged edges between the lid's own skin and the skin round it
        from scipy.ndimage import grey_closing; lr=gaussian_filter(grey_closing(lr,(9,9)),2.5); lw=np.maximum(gaussian_filter(grey_closing(lw,(15,15)),3.),0)
    return lw,lr
def travel(blink,calm):
    d=np.linalg.norm(blink-calm,axis=1)*(blink[:,2]<calm[:,2])*(calm[:,2]>1.447); q=np.zeros(len(d)); 
    for s in(1,-1):
        i=np.where((calm[:,0]*s>0)&(d>.0008))[0]; x=np.abs(calm[i,0]); top=np.array([d[i][np.abs(x-c)<.0035].max(initial=.0) for c in x]); q[i]=np.where(top>.004,d[i]/np.maximum(top,1e-6),0)
    return q
def hairline(sm_,C):
    def h(p):
        if NEW2: XE,YE=dict(sun=([0,20,45,70,90,110,180],[43,45,60,84,97,108,118]),moon=([0,20,45,70,90,110,180],[48,50,62,84,96,106,118]))[WHO]; EDGE=lambda bk:90-np.interp(np.degrees(np.arccos(np.clip(1-2*bk,-1,1))),XE,YE)
        else: EDGE=lambda bk:90-((41+73*sm(.05,.62,bk)) if TIDE else (48+66*sm(.05,.62,bk)))
        d=p-C; d=d/np.linalg.norm(d,axis=1)[:,None]; el=np.degrees(np.arcsin(d[:,2])); bk=.5+.5*np.sin(np.arctan2(d[:,1],d[:,0])); ed=EDGE(bk); wob=0; return sm(-9,2.5,el-ed+wob)*.8*sm(.42,.25,bk)*sm(.100,.092,np.abs(p[:,0]))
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
    M=Image.new('L',(1024,1024),0); ImageDraw.Draw(M).polygon(FACEPOLY,fill=255); M=gaussian_filter(np.asarray(M)/255.,13 if TIDE else 7); M=np.clip(M*2-1,0,1); w=map_coordinates(M,[ip[:,1],ip[:,0]],order=1)*sm(.12,.45,-n[:,1])*sm(-.045,-.075,p[:,1])
    # elsewhere: the skin tone of the nearest painted skin, very soft
    ref=np.array([[430,215],[560,215],[610,240],[400,235],[455,470],[555,470],[420,585],[585,585],[500,600],[460,600],[545,600],[495,650],[440,650],[560,650]],float); ref=topic(rbf(IMG0,TGT0)(ref)) if TIDE else ref; rc=np.array([np.median(pic[int(y)-6:int(y)+7,int(x)-6:int(x)+7].reshape(-1,3),0) for x,y in ref]); tone=np.median(rc[:11],0)
    out=np.tile(tone,(H,W,1)); mix=col*w[:,None]+tone*(1-w[:,None])
    if C3 is not None:      # the part of the upper lid that comes down in a blink: plain lid skin with a dark lash line along its edge
        lw,lr=lids(uvT,T3,C3,H,W); lw,lr=lw[ok],lr[ok]; lc=LIDC*(1-.16*lr[:,None]); dk=(sm(.82,.94,lr)*sm(*((.040,.052) if NEW2 else (.020,.032)),np.abs(p[:,0]))*.8 if TIDE else sm(.60,.74,lr)*sm(.044,.058,np.abs(p[:,0])))[:,None]; lc=lc*(1-dk)+np.array([.13,.075,.06])*dk; mix=mix*(1-lw[:,None])+lc*lw[:,None]
    if HL is not None: hw=HL(p)[:,None]; mix=mix*(1-hw)+ROOTS*hw      # her hair grows out softly at the hairline
    out[ok]=mix; g=lambda q:np.clip(q*.96+.048,0,1); return g(out),g(tone)      # a little lighter: the water darkens her
FACEPOLY=[(470,182),(500,172),(560,172),(596,184),(640,212),(660,255),(672,300),(678,440),(668,500),(648,535),(612,575),(560,618),(500,642),(445,622),(398,583),(356,528),(340,490),(332,440),(334,380),(340,320),(362,285),(396,262),(432,218)]
if TIDE: FACEPOLY=[(480,215),(512,208),(545,210),(572,226),(596,252),(618,266),(655,283),(662,300),(664,330),(658,400),(652,440),(640,482),(622,514),(588,550),(552,580),(503,598),(456,582),(420,555),(386,518),(366,482),(357,430),(355,390),(353,335),(354,304),(372,274),(402,262),(425,246),(450,224)]
if NEW2: FACEPOLY=FACE2
    
def rest(v,S): return v+(S-v)*(.85*sm(1.445,1.452,v[:,2])*sm(1.52,1.50,v[:,2]))[:,None]
def ease_mouth(v,S,wide=.55):      # her calm mouth: wide and relaxed instead of drawn together, cheeks as full as when she smiles, corners barely up
    x,z=np.abs(S[:,0]),S[:,2]; w=sm(1.335,1.360,z)*sm(1.448,1.425,z)*sm(.100,.080,x)*sm(-.03,-.06,S[:,1]); at=lambda px,pz:v[np.argmin(np.where(S[:,1]<-.08,np.hypot(S[:,0]-px,S[:,2]-pz),9)),2]
    up,lo=[at(0,TGT[np.argmin(np.hypot(SRC[:,0],SRC[:,1]-q))][1]) for q in(1.3935,1.3842)]; c=(up+lo)/2; print('calm lips',up,lo); q=v.copy(); q[:,:2]+=(S-v)[:,:2]*(wide*w)[:,None]
    lip=np.exp(-((v[:,2]-c)/.017)**4)*sm(.062,.040,x)*w; q[:,2]-=(v[:,2]-c)*lip*.26; q[:,2]+=.0035*sm(.022,.052,x)*np.exp(-((v[:,2]-c)/.02)**2)*w; return q
PUP=.54      # a little wider than the hole in her eye, so its edge is round
def iris(n,green=IRIS if NEW2 else ((.03,.08,.20),(.13,.38,.66),(.36,.66,.86)) if TIDE else ((.10,.19,.11),(.38,.47,.29),(.50,.46,.24))):      # her green iris, golden round the pupil: n pixels across
    y,x=np.mgrid[0:n,0:n]/(n-1.)*2-1; r=np.hypot(x,y); a=np.arctan2(y,x); f=.5+.5*np.sin(a*37+3*np.sin(a*5)+r*4); g=.5+.5*np.sin(a*83+2*np.sin(a*7)); dk,md,au=[np.array(q) for q in green]
    c=md*(.78+.34*(f*.6+g*.4))[...,None]; w=sm(.74,.50,r)[...,None]*.75; c=c*(1-w)+au*(.8+.4*f)[...,None]*w; w=sm(.72,.97,r)[...,None]; c=c*(1-w)+dk*w; w=sm(PUP+.025,PUP-.015,r)[...,None]; c=c*(1-w)+np.array([.012,.012,.014])*w; return c,sm(1.,.95,r)

def soften(v,F,S):      # rounds her chin and jaw and shortens the tip of her nose, so she looks as young from the side as from the front
    E=np.array([(f[i],f[(i+1)%len(f)]) for f in F for i in range(len(f))]); dg=np.maximum(np.bincount(E.ravel(),minlength=len(v)),1)[:,None]; q=v.copy(); x,y,z=v.T; ax=np.abs(x); fr=sm(-.03,-.06,y)
    chin=np.exp(-((z-1.352)/.020)**2)*fr; jaw=np.exp(-((z-1.368)/.024)**2)*sm(.015,.04,ax)*fr; q[:,0]*=1+.16*chin+.05*jaw; b=v[(ax<.012)&(z<1.375)&(z>1.335)&(y<-.05)]; print('chin tip y,z',b[b[:,1].argmin()].round(4)); q[:,1]+=.0045*np.exp(-(ax/.022)**2-((z-1.352)/.016)**2)*fr; q[:,2]+=.0035*np.exp(-(ax/.03)**2)*sm(1.360,1.338,z)*fr
    n=v[(ax<.008)&(z>1.41)&(z<1.44)]; t=n[n[:,1].argmin()]; base=t[1]+.030; print('nose tip',t.round(4)); w=np.exp(-(ax/.024)**4-((z-t[2]-.004)/.026)**4)*sm(base,base-.012,y); q[:,1]+=(base-q[:,1])*.17*w
    W=(np.clip(.7*np.exp(-(ax/.05)**4-((z-1.350)/.020)**4)*fr+.35*np.exp(-(ax/.016)**4-((z-t[2]-.012)/.016)**4)*sm(base,base-.01,y),0,1))[:,None]
    for _ in range(10): a=np.zeros_like(q); np.add.at(a,E[:,0],q[E[:,1]]); np.add.at(a,E[:,1],q[E[:,0]]); q+=(a/dg-q)*W*.6
    return q-v

def corners(v,F,S,n=10):      # irons the skin just outside the corners of her mouth, in this expression
    E=np.array([(f[i],f[(i+1)%len(f)]) for f in F for i in range(len(f))]); dg=np.maximum(np.bincount(E.ravel(),minlength=len(v)),1)[:,None]; q=v.copy()
    W=(.75*np.exp(-((np.abs(S[:,0])-CX-.024)/.012)**4-((S[:,2]-CZ-.001)/.020)**4)*sm(-.03,-.06,S[:,1]))[:,None]
    for _ in range(n): a=np.zeros_like(q); np.add.at(a,E[:,0],q[E[:,1]]); np.add.at(a,E[:,1],q[E[:,0]]); q+=(a/dg-q)*W
    return q-v
