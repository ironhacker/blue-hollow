def skull(dv,lift):
    dv=np.array(dv,float); dv/=np.linalg.norm(dv); q=hb.ray_cast(Vector(C+dv*.5),Vector(-dv)); k=np.linalg.norm(np.array(q[0])-C) if q[0] else .12; k=min(k,.150 if abs(dv[0])<.8 else .136); return C+dv*(k+lift)
# soft hair: broad gentle strands, a band of shine, darker at the roots; no hard grooves
HW,HH=256,1024; xx=np.linspace(0,1,HW); yy=np.linspace(0,1,HH)[:,None]; st=np.zeros((HH,HW)); fine=np.zeros((HH,HW))
for i in range(14): f=rng.integers(2,13); st+=np.sin(2*math.pi*f*xx[None]+1.1*np.sin(yy*rng.uniform(1,4)+i)+rng.uniform(0,6.28))/(1+f/6)
for i in range(16): f=rng.integers(25,90); fine+=np.sin(2*math.pi*f*xx[None]+rng.uniform(0,6.28)+1.5*np.sin(yy*rng.uniform(1,3)+i))
nz=lambda a:(a-a.min())/(a.max()-a.min()); st=nz(st); fine=nz(fine); srgb=lambda a:np.where(a<.0031,a*12.92,1.055*np.clip(a,1e-6,1)**(1/2.4)-.055)
ed=sm(0,.16,np.minimum(xx,1-xx))[None]; g=(.30+.30*st+.10*(fine-.5))*(.62+.38*ed)*(.78+.42*yy); g=np.clip(g*1.12,0,1)[...,None]; dk,md,lt=[np.array(q) for q in c_['hair']]
ht=np.where(g<.5,dk+(md-dk)*g*2,md+(lt-md)*(g*2-1))
if WHO=='coral': tp=(sm(.60,1,yy)*.10)[...,None]; ht=ht*(1-tp)+np.array([1.,.66,.34])*(.45+.6*g)*tp      # sun-bleached ends
hm=mat('hair',rough=.40,img=image('hairc',np.clip(srgb(ht),0,1)),bump=image('hairb',st*.6+fine*.4)); [setattr(q.inputs['Strength'],'default_value',.10) for q in hm.node_tree.nodes if q.type=='BUMP']; hm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.38
V=[];F=[];UV=[];LK=[]; cnt=0
def lock(P,w,th,seed,n=40,k=12,wave=0,turns=2.4,curl=0,cturn=6,start=.42,cs=.25,axis=None,ws=(.30,.75)):
    global cnt
    if LITE: n,k=max(12,int(n*.34)),(6 if c_['style']=='wavy' else 5 if c_['style'] in('tail','curls2') else 4)
    t=np.linspace(0,1,n); c=bez(P,t); d=np.gradient(c,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; o=c-(C+[0,.03,0]); o[:,2]*=np.clip(1-t*1.6,0,1)
    s_=np.cross(d,o); s_/=np.linalg.norm(s_,axis=1)[:,None]; u=np.cross(s_,d)
    if wave: am=wave*sm(*ws,t); ph=t*turns*6.283+seed; c=c+s_*(am*np.sin(ph))[:,None]+u*(am*.7*np.sin(ph+1.3))[:,None]
    if curl: am=curl*sm(cs*.3,cs+.15,t)*(1-.35*t); ph=t*cturn*6.283+seed; c=c+s_*(am*np.cos(ph))[:,None]+u*(am*np.sin(ph))[:,None]
    if wave or curl: d=np.gradient(c,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; s_=s_-d*(s_*d).sum(1)[:,None]; s_/=np.linalg.norm(s_,axis=1)[:,None]; u=np.cross(s_,d)
    pr=np.interp(t,[0,.10,.35,.62,.85,1],[start,.80,1,.94,.60,.03]); q=[]; uo=.27*(1+math.sin(seed*7))
    for i in range(n):
        for j in range(k+1): a=2*math.pi*j/k; ca,sa=math.cos(a),math.sin(a); q.append(c[i]+s_[i]*ca*w*pr[i]+u[i]*sa*th*pr[i]); UV.append(((.5+.5*ca)*.46+uo,.02+.96*(1-t[i])))
    LK.append(np.repeat(t,k+1)); V.append(np.array(q)); F.extend([tuple(cnt+i for i in g) for g in grid(n,k+1,False)]); cnt+=len(q)
HE=dict(sun=([0,20,45,70,90,110,180],[43,45,60,84,97,108,118]),moon=([0,20,45,70,90,110,180],[48,50,62,84,96,106,118])).get(WHO)      # how far down from the top of her head the hairline lies, by degrees round from the front
def cap(front=26):     # scalp colour under the locks, down to the hairline
    v=[]
    for i in range(19):
        for j in range(61):
            a=math.radians(j*6-90); bk_=.5+.5*math.sin(a); emax=(front+(118-front)*sm(.05,.62,np.array(bk_))) if front else 38+80*sm(0,.45,np.array(bk_)); emax=emax if HE is None else np.interp(abs((j*6+180)%360-180),*HE); e=math.radians(90-emax*i/18); v.append(skull([math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)],.0035))
    mesh('cap',v,grid(19,61,False),mat('cap',tuple(np.array(c_['hair'][0])*.6+np.array(c_['hair'][1])*.4),.6))
sph=lambda az,el:np.array([math.cos(math.radians(az))*math.cos(math.radians(el)),math.sin(math.radians(az))*math.cos(math.radians(el)),math.sin(math.radians(el))])
slerp=lambda a,b,f:(a*(1-f)+b*f)/np.linalg.norm(a*(1-f)+b*f)
U=rng.uniform
if c_['style']=='waves':      # loose waves, parted at the side, swept off the face, to just past the shoulders
    cap(34); px=.30
    for s in(1,-1):
        for layer,(nl,lift,w,L) in enumerate(((13,.004,.026,.27),(13,.012,.022,.25),(11,.020,.017,.21))):
            for i in range(nl):
                f=(i+.5*(layer%2)+.3)/nl; el0=48+42*math.sin(math.pi*min(1,.08+f*.9)); az0=-90+180*f; top=slerp(sph(az0,el0),np.array([px,0,.95]),.30)+[px*.25,0,0]; az=-34+118*f; az=az if s>0 else 180-az
                P=[skull(slerp(top/np.linalg.norm(top),sph(az,-14),q),lift+.012*math.sin(math.pi*min(q,.7))+.006) for q in(0,.3,.62,1)]; a=P[-1]; o=np.array([math.cos(math.radians(az)),math.sin(math.radians(az)),0])
                fwd=np.array([0,-.030*(1-f)**2,0]); l_=L*U(.88,1.12); P+=[a+o*.022+fwd*.4+[0,.012,-l_*.33],a+o*(.040+U(-.012,.012))+fwd+[0,.012,-l_*.68],a+o*(.034+U(-.015,.02))+fwd*1.4+[U(-.015,.015),.01,-l_]]
                lock(P,w*U(.85,1.2),.010,U(0,6.28),n=56,wave=.013+.004*layer,turns=2.2)
    for a0,w in((0,.020),(1,.016),(2,.012)):        # a swept fringe that lifts off the forehead
        P=[skull([px,-.60+.06*a0,.86],.012),skull([.10-.03*a0,-.88,.86],.026),skull([-.30-.03*a0,-.88,.66],.026),skull([-.68,-.66,.40-.04*a0],.021),skull([-.93,-.34,.05-.05*a0],.018),[-.142,-.030,1.425-.01*a0],[-.150,-.036,1.350-.03*a0]]; lock(P,w,.010,1+a0,n=50,wave=.007,turns=1.6)
    lock([skull([px+.02,-.62,.84],.010),skull([.62,-.70,.55],.018),skull([.90,-.42,.20],.018),[.146,-.045,1.43],[.142,-.066,1.36],[.150,-.060,1.29]],.013,.008,2.,n=50,wave=.009,turns=1.8)
if c_['style']=='flow':      # one smooth mane, swept off her face from a side parting and streaming out behind her in the water
    cap(48); px=.30
    def edge(b): bk_=.5+.5*math.sin(math.radians(b-90)); return 90-(48+66*float(sm(.05,.62,np.array(bk_))))      # the hairline, b degrees round from the front
    def path(s,f,lift,L):      # f: 0 at the front of the parting, 1 below the ear
        b=2+118*f; r0=sph(-90+s*b,min(86,edge(b)+2)); ex=sph(90-s*(8+72*f),52-70*f); P=[skull(r0,.003)]+[skull(slerp(r0,ex,q),lift+.030*math.sin(math.pi*min(1,.16+q*.8))) for q in(.18,.45,.75,1)]; a=P[-1]; x_=ex[0]
        return P+[a+[x_*.060,L*.24,.004-.040*f],a+[x_*.15+.005,L*.60,-.020-.055*f],a+[x_*.19+.015,L,-.035-.035*f+.012*math.cos(f*7)]]
    def mane(lift,L,nb,nt,tuft,f1,sd):
        global cnt
        t=np.linspace(0,1,nt); q=[]; uv=[]; tt=[]
        for j in range(nb):
            g=-1+2*j/(nb-1); f=abs(g)*f1; s=1 if g>=0 else -1; tu=.5+.5*math.cos(2*math.pi*(j/(tuft))+sd); c=bez(path(s,f,lift,L*(.70+.30*tu)*(1-.10*f)*(.90+.16*math.sin(round((j/tuft*2*math.pi+sd)/(2*math.pi))*2.4+sd))),t)
            o=c-(C+[0,.03,0]); o[:,1]*=.25; o/=np.linalg.norm(o,axis=1)[:,None]; am=sm(.45,1,t); c=c+o*(am*.020*np.sin(t*11+f*2.2*s+sd))[:,None]+np.array([1.,0,0])*(am*.034*np.sin(t*9+1.2+g*1.5+sd))[:,None]+o*((.0035+.010*am)*(tu-.5)*sm(.0,.25,t))[:,None]
            q.append(c); tri=abs((j/tuft*1.0)%2-1); uv.append(np.stack([np.full(nt,.06+.88*tri),.02+.96*(1-t)],1)); tt.append(t)
        q=np.array(q)      # tufts draw together toward their tips
        k=np.arange(nb); mid=(np.round((k/tuft*2*math.pi+sd)/(2*math.pi))*2*math.pi-sd)/(2*math.pi)*tuft; mid=np.clip(mid,0,nb-1); i0=np.floor(mid).astype(int); i1=np.minimum(i0+1,nb-1); w_=(mid-i0)[:,None,None]; cen=q[i0]*(1-w_)+q[i1]*w_; pull=(.96*sm(.70,1.,t)**1.6)[None,:,None]; q=q*(1-pull)+cen*pull
        V.append(q.reshape(-1,3)); UV.extend(map(tuple,np.array(uv).reshape(-1,2))); LK.append(np.array(tt).ravel()); tf=np.round((k/tuft*2*math.pi+sd)/(2*math.pi)); F.extend([tuple(cnt+i for i in g) for g in grid(nb,nt,False) if not(tf[g[0]//nt]!=tf[g[2]//nt] and t[max(i%nt for i in g)]>.60+.10*math.sin(g[0]//nt*1.7))]); cnt+=nb*nt
    mane(.010,.44,61,22,6,1.,0.); mane(.002,.52,41,16,5,.96,2.)
    for i in(0,1,5,6):      # a few loose locks, so the outline is not one solid shape
        g=-1+2*(i+.5)/7; P=path(1 if g>0 else -1,abs(g)*.95,.018,.46*U(.9,1.15)); P=[p_+np.array([0,0,U(-.01,.02)]) if k_>5 else p_ for k_,p_ in enumerate(P)]; lock(P[3:],.020,.008,1.+g*1.5,n=60,wave=.010,turns=1.5,start=.2)
    for s in(1,-1):      # hair that frames her cheeks, then slips back behind her
        for k_,w in((0,.032),(1,.026)):
            if s>0: A0=[skull([px+.02,-.52+.1*k_,.86],.010),skull([.62,-.66+.1*k_,.62],.022),skull([.90,-.36+.1*k_,.34],.026)]
            else: A0=[skull([px,-.52+.06*k_,.88],.014),skull([.04-.03*k_,-.86+.10*k_,.80+.12*k_],.026-.004*k_),skull([-.42-.03*k_,-.82+.12*k_,.60+.12*k_],.027-.004*k_),skull([-.80,-.50+.16*k_,.40],.026-.004*k_)]
            A0+=[[s*(.134-.004*k_),-.020+.03*k_,1.475],[s*(.138-.006*k_),.004+.03*k_,1.425],[s*(.136-.008*k_),.070+.03*k_,1.392+.01*k_],[s*(.132-.01*k_),.17+.03*k_,1.395+.02*k_],[s*(.145-.01*k_),.29+.05*k_,1.42+.02*k_]]; lock(A0,w,.010,1.+k_,n=70,wave=.006,turns=1.4)
if c_['style']=='wavy':      # the same mane in full waves, swept off her face from a side parting and streaming out behind her in the water
    cap(48); px=.30
    def edge(b): bk_=.5+.5*math.sin(math.radians(b-90)); return 90-(48+66*float(sm(.05,.62,np.array(bk_))))      # the hairline, b degrees round from the front
    def path(s,f,lift,L):      # f: 0 at the front of the parting, 1 below the ear
        b=2+118*f; r0=sph(-90+s*b,min(86,edge(b)+2)); ex=sph(90-s*(8+72*f),52-70*f); P=[skull(r0,.003)]+[skull(slerp(r0,ex,q),lift+.040*math.sin(math.pi*min(1,.16+q*.8))) for q in(.18,.45,.75,1)]; a=P[-1]; x_=ex[0]
        return P+[a+[x_*.085,L*.24,.010-.040*f],a+[x_*.20+.005,L*.60,-.010-.055*f],a+[x_*.26+.015,L,-.035-.035*f+.012*math.cos(f*7)]]
    def mane(lift,L,nb,nt,tuft,f1,sd):
        global cnt
        t=np.linspace(0,1,nt); q=[]; uv=[]; tt=[]
        for j in range(nb):
            g=-1+2*j/(nb-1); f=abs(g)*f1; s=1 if g>=0 else -1; tu=.5+.5*math.cos(2*math.pi*(j/(tuft))+sd); c=bez(path(s,f,lift,L*(.70+.30*tu)*(1-.10*f)*(.90+.16*math.sin(round((j/tuft*2*math.pi+sd)/(2*math.pi))*2.4+sd))),t)
            o=c-(C+[0,.03,0]); o[:,1]*=.25; o/=np.linalg.norm(o,axis=1)[:,None]; am=sm(.30,.72,t); c=c+o*(am*.017*np.sin(t*19+f*3.0*s+sd))[:,None]+np.array([1.,0,0])*(am*.024*np.sin(t*17+1.2+g*2.6+sd))[:,None]+o*((.0035+.010*am)*(tu-.5)*sm(.0,.25,t))[:,None]
            q.append(c); tri=abs((j/tuft*1.0)%2-1); uv.append(np.stack([np.full(nt,.06+.88*tri),.02+.96*(1-t)],1)); tt.append(t)
        q=np.array(q)      # tufts draw together toward their tips
        k=np.arange(nb); mid=(np.round((k/tuft*2*math.pi+sd)/(2*math.pi))*2*math.pi-sd)/(2*math.pi)*tuft; mid=np.clip(mid,0,nb-1); i0=np.floor(mid).astype(int); i1=np.minimum(i0+1,nb-1); w_=(mid-i0)[:,None,None]; cen=q[i0]*(1-w_)+q[i1]*w_; pull=(.96*sm(.70,1.,t)**1.6)[None,:,None]; q=q*(1-pull)+cen*pull
        V.append(q.reshape(-1,3)); UV.extend(map(tuple,np.array(uv).reshape(-1,2))); LK.append(np.array(tt).ravel()); tf=np.round((k/tuft*2*math.pi+sd)/(2*math.pi)); F.extend([tuple(cnt+i for i in g) for g in grid(nb,nt,False) if not(tf[g[0]//nt]!=tf[g[2]//nt] and t[max(i%nt for i in g)]>.60+.10*math.sin(g[0]//nt*1.7))]); cnt+=nb*nt
    mane(.012,.46,57,28,8,1.,0.); mane(.002,.54,37,22,6,.96,2.)
    for i in(0,1,5,6):      # a few loose locks, so the outline is not one solid shape
        g=-1+2*(i+.5)/7; P=path(1 if g>0 else -1,abs(g)*.95,.018,.46*U(.9,1.15)); P=[p_+np.array([0,0,U(-.01,.02)]) if k_>5 else p_ for k_,p_ in enumerate(P)]; lock(P[3:],.020,.008,1.+g*1.5,n=60,wave=.018,turns=2.6,start=.2,ws=(.1,.5))
    for s in(1,-1):      # the front sweeps up from the parting and over her temple, then waves back beside her neck
        for k_ in range(4):
            u=k_/3
            if s>0: P=[skull([px+.02,-.52+.16*u,.86],.004),skull([.60+.03*u,-.70+.30*u,.55+.10*u],.026),skull([.87+.04*u,-.44+.28*u,.32+.06*u],.028),skull([.98,-.12+.22*u,.10],.022)]
            else: P=[skull([px,-.56+.18*u,.82],.006),skull([-.04-.05*u,-.86+.28*u,.70+.12*u],.027),skull([-.50-.05*u,-.76+.30*u,.55+.10*u],.031),skull([-.86,-.46+.28*u,.32+.06*u],.029),skull([-.99,-.12+.22*u,.08],.022)]
            P+=[[s*(.146+.004*u),.045+.030*u,1.425-.010*u],[s*(.155+.004*u),.135+.03*u,1.392],[s*(.165+.008*u),.245+.03*u,1.400+.012*u],[s*(.172+.014*u),.36+.04*u*(1-u),1.395+.018*u]]
            lock(P,.024-.002*u,.0075,2.1*k_+s,n=74,k=12,wave=.013,turns=3.2,start=.45,ws=(.40,.66))
        for k_ in range(2):      # and a lock that falls over her ear
            P=[skull([s*.80,-.46+.12*k_,.46],.020),skull([s*.93,-.46+.16*k_,.16],.017),[s*(.126+.004*k_),-.052+.022*k_,1.462],[s*(.129+.004*k_),-.034+.022*k_,1.418],[s*(.131+.004*k_),.010+.02*k_,1.378],[s*(.142+.004*k_),.090+.02*k_,1.372],[s*(.155+.01*k_),.20,1.385],[s*(.165+.01*k_),.30,1.39]]
            lock(P,.021,.0075,1.3*k_+s*2,n=74,k=12,wave=.009,turns=2.6,start=.7,ws=(.25,.6))
if c_['style']=='sleek':      # the same mane, long and straight from a middle parting
    cap(41); px=.02
    def edge(b): bk_=.5+.5*math.sin(math.radians(b-90)); return 90-(41+73*float(sm(.05,.62,np.array(bk_))))      # the hairline, b degrees round from the front
    def path(s,f,lift,L):      # f: 0 at the front of the parting, 1 below the ear
        b=2+118*f; r0=sph(-90+s*b,min(86,edge(b)+2)); ex=sph(90-s*(8+72*f),52-70*f); P=[skull(r0,.003)]+[skull(slerp(r0,ex,q),lift+.030*math.sin(math.pi*min(1,.16+q*.8))) for q in(.18,.45,.75,1)]; a=P[-1]; x_=ex[0]
        return P+[a+[x_*.060,L*.24,.004-.040*f],a+[x_*.15+.005,L*.60,-.020-.055*f],a+[x_*.19+.015,L,-.035-.035*f+.012*math.cos(f*7)]]
    def mane(lift,L,nb,nt,tuft,f1,sd):
        global cnt
        t=np.linspace(0,1,nt); q=[]; uv=[]; tt=[]
        for j in range(nb):
            g=-1+2*j/(nb-1); f=abs(g)*f1; s=1 if g>=0 else -1; tu=.5+.5*math.cos(2*math.pi*(j/(tuft))+sd); c=bez(path(s,f,lift,L*(.70+.30*tu)*(1-.10*f)*(.90+.16*math.sin(round((j/tuft*2*math.pi+sd)/(2*math.pi))*2.4+sd))),t)
            o=c-(C+[0,.03,0]); o[:,1]*=.25; o/=np.linalg.norm(o,axis=1)[:,None]; am=sm(.45,1,t); c=c+o*(am*.007*np.sin(t*7+f*2.2*s+sd))[:,None]+np.array([1.,0,0])*(am*.006*np.sin(t*6+1.2+g*1.5+sd))[:,None]+o*((.0035+.010*am)*(tu-.5)*sm(.0,.25,t))[:,None]
            q.append(c); tri=abs((j/tuft*1.0)%2-1); uv.append(np.stack([np.full(nt,.06+.88*tri),.02+.96*(1-t)],1)); tt.append(t)
        q=np.array(q)      # tufts draw together toward their tips
        k=np.arange(nb); mid=(np.round((k/tuft*2*math.pi+sd)/(2*math.pi))*2*math.pi-sd)/(2*math.pi)*tuft; mid=np.clip(mid,0,nb-1); i0=np.floor(mid).astype(int); i1=np.minimum(i0+1,nb-1); w_=(mid-i0)[:,None,None]; cen=q[i0]*(1-w_)+q[i1]*w_; pull=(.96*sm(.80,1.,t)**1.6)[None,:,None]; q=q*(1-pull)+cen*pull
        V.append(q.reshape(-1,3)); UV.extend(map(tuple,np.array(uv).reshape(-1,2))); LK.append(np.array(tt).ravel()); tf=np.round((k/tuft*2*math.pi+sd)/(2*math.pi)); F.extend([tuple(cnt+i for i in g) for g in grid(nb,nt,False) if not(tf[g[0]//nt]!=tf[g[2]//nt] and t[max(i%nt for i in g)]>.74+.10*math.sin(g[0]//nt*1.7))]); cnt+=nb*nt
    mane(.010,.56,65,22,8,1.,0.); mane(.002,.62,41,16,6,.96,2.); mane(.024,.50,49,14,8,.92,1.1)
    for i in(0,1,5,6):      # a few loose locks, so the outline is not one solid shape
        g=-1+2*(i+.5)/7; P=path(1 if g>0 else -1,abs(g)*.95,.018,.56*U(.9,1.1)); P=[p_+np.array([0,0,U(-.01,.02)]) if k_>5 else p_ for k_,p_ in enumerate(P)]; lock(P[3:],.020,.008,1.+g*1.5,n=60,wave=.003,turns=1.5,start=.2)
    for s in(1,-1):      # hair that frames her cheeks, then slips back behind her
        for k_,w in((0,.024),(1,.017)):
            if s>0: A0=[skull([px+.02,-.52+.1*k_,.86],.010),skull([.58,-.66+.1*k_,.62],.022),skull([.90,-.36+.1*k_,.34],.026)]
            else: A0=[skull([px-.02,-.52+.1*k_,.86],.010),skull([-.58,-.66+.1*k_,.62],.022),skull([-.90,-.36+.1*k_,.34],.026)]
            A0+=[[s*(.134-.004*k_),-.020+.03*k_,1.475],[s*(.138-.006*k_),.004+.03*k_,1.425],[s*(.136-.008*k_),.070+.03*k_,1.392+.01*k_],[s*(.132-.01*k_),.17+.03*k_,1.395+.02*k_],[s*(.145-.01*k_),.29+.05*k_,1.42+.02*k_]]; lock(A0,w,.0065,1.+k_,n=70,wave=.002,turns=1.0)
        for k_ in range(2):      # and a lock that falls over her ear
            P=[skull([s*.80,-.46+.12*k_,.46],.020),skull([s*.93,-.46+.16*k_,.16],.017),[s*(.126+.004*k_),-.052+.022*k_,1.462],[s*(.129+.004*k_),-.034+.022*k_,1.418],[s*(.131+.004*k_),.010+.02*k_,1.378],[s*(.142+.004*k_),.090+.02*k_,1.372],[s*(.150+.01*k_),.20,1.385],[s*(.155+.01*k_),.32,1.40]]
            lock(P,.014,.006,1.3*k_+s*2,n=74,k=12,wave=.002,turns=1.,start=.7)
if c_['style']=='straight':      # long and sleek from a middle parting, to her waist
    cap(34)
    for s in(1,-1):
        for layer,(nl,lift,w,L) in enumerate(((15,.004,.026,.50),(15,.010,.022,.47),(13,.016,.017,.43))):
            for i in range(nl):
                f=(i+.5*(layer%2)+.3)/nl; el0=52+38*math.sin(math.pi*min(1,.10+f*.9)); az0=-90+180*f; top=slerp(sph(az0,el0),np.array([.02,0,1.]),.30); az=-30+116*f; az=az if s>0 else 180-az; top=top*[.35,1,1]+[s*.035,0,0]
                P=[skull(slerp(top/np.linalg.norm(top),sph(az,-14),q),lift+.009*math.sin(math.pi*min(q,.7))+.004) for q in(0,.3,.62,1)]; a=P[-1]; o=np.array([math.cos(math.radians(az)),math.sin(math.radians(az)),0]); fwd=np.array([0,-.020*(1-f)**2,0]); l_=L*U(.94,1.05)
                P+=[a+o*.014+fwd*.4+[0,.014,-l_*.30],a+o*.022+fwd+[0,.024,-l_*.64],a+o*.020+fwd*1.2+[U(-.008,.008),.026,-l_]]; lock(P,w*U(.9,1.15),.0085,U(0,6.28),n=50,wave=.0025,turns=1.0)
        for a0,w in((0,.017),(1,.013)):      # two long strands that frame her face
            lock([skull([s*.03,-.55+.05*a0,.88],.012),skull([s*.36,-.84,.66],.019),skull([s*.74,-.66,.30],.017),skull([s*.95,-.34,-.06],.016),[s*(.128+.006*a0),-.060,1.36],[s*(.124+.010*a0),-.104,1.24],[s*(.112+.012*a0),-.134,1.10],[s*(.118+.012*a0),-.126,.99-.03*a0]],w,.0085,s+a0,n=56,wave=.002,turns=1)
if c_['style']=='curls2':      # big loose curls, off her face, streaming out behind her
    cap(35)
    def edge(b): return 90-np.interp(b,*HE)
    rows=((21,.0,.021),(20,.24,.024),(18,.48,.025),(15,.72,.025),(9,.94,.024))
    for r_,(m_,q0,w) in enumerate(rows):
        for i in range(m_):
            f=(i+.5+.25*(r_%2))/m_; b=-150+300*f; s=1 if b>=0 else -1; ab=abs(b); top=np.array([0,.35,.94]); d_=slerp(sph(-90+b,min(86,edge(ab)+3)),top/np.linalg.norm(top),q0*.86); d_/=np.linalg.norm(d_); a=skull(d_,.002); o=d_*[1,.55,.85]; o/=np.linalg.norm(o)
            side=np.sign(d_[0])*min(1,abs(d_[0])*2.2); L=U(.88,1.12)*(.46-.05*(ab/150)); dn=-.10*(1-max(0,d_[2]))-.02; puff=.055+.018*(r_>0)
            P=[a-o*.004,a+o*puff*.75+[0,.004,.006],a+o*puff*1.15+[side*.020,.050,-.004],a+o*puff*1.1+[side*.052,.125,dn*.35],a+o*puff*.95+[side*.072,.225,dn*.75],a+o*puff*.8+[side*.070,L*.75,dn],a+o*puff*.6+[side*.050+U(-.02,.02),L,dn*1.05]]
            lock(P,w*U(.85,1.15),.0135,U(0,6.28),n=78,k=12,curl=U(.017,.025),cturn=U(3.6,5.0),start=.55,cs=.12)
if c_['style']=='curls':     # a full halo of ringlets
    cap(33); g_=2.39996; N=250
    for i in range(N):
        zz=1-(i+.5)/N*1.42; r=math.sqrt(max(0,1-zz*zz)); a=i*g_; v=np.array([r*math.cos(a),r*math.sin(a),zz]); el=math.degrees(math.asin(zz)); fr_=v[1]<-.30
        if fr_ and (zz<.62 and abs(v[0])<.80) : continue
        if v[1]<-.05 and zz<-.05: continue
        q=skull(v,.004); o=v*[1,1,.55]; o/=np.linalg.norm(o); side=np.array([np.sign(v[0])*.5 if fr_ else 0,.25 if fr_ else 0,0]); L=U(.15,.21)*(0.62 if fr_ else 1)+.05*(zz<.3)
        h_=np.array([o[0],o[1],0]); h_/=np.linalg.norm(h_)+1e-6; P=[q-o*.004,q+o*.040+side*.02,q+o*.066+h_*.012+side*.05+[0,0,-L*.28],q+o*.072+h_*.024+side*.06+[0,0,-L*.62],q+o*.066+h_*.022+side*.06+[0,0,-L]]
        lock(P,U(.0072,.0108),.0062,U(0,6.28),n=60,k=7,curl=U(.009,.0135),cturn=U(3.4,5.2)*(L/.18),start=.3,cs=.18)
if c_['style']=='tail':      # combed up into a high tail that streams out behind her, pearls round the knot, soft wisps at her temples
    cap(None); K=np.array([0,.60,.80]); K/=np.linalg.norm(K); kn=skull(K,.030); nb,nt=97,8; t=np.linspace(0,1,nt); v=[]; j_=np.arange(nb)
    for j in range(nb):
        a=360*j/(nb-1)-90; bk_=.5+.5*math.sin(math.radians(a)); st0=sph(a,90-np.interp(abs((a+90+180)%360-180),*HE)-1); tu=.5+.5*math.cos(2*math.pi*j/8); ring=kn+np.array([.020*math.cos(math.radians(a)),.0,.020*math.sin(math.radians(a))*-1])
        for q in t: b=skull(slerp(st0,K,min(q,.90)),.003+(.012+.009*tu)*math.sin(math.pi*min(1,.12+q*.88))**.8); v.append(b if q<.95 else ring)
        UV.extend([(.06+.88*abs((j/8)%2-1),.02+.96*(1-.4*q)) for q in t])
    V.append(np.array(v)); LK.append(np.zeros(nb*nt)); F.extend([tuple(cnt+i for i in g) for g in grid(nb,nt,False)]); cnt+=nb*nt
    for i in range(24):
        a=i*2.4; r=.030*math.sqrt((i+.5)/24); d0=np.array([math.cos(a),0,math.sin(a)]); L=U(.44,.60); sp=1.7+.7*(i%3)/2
        P=[kn+d0*r*.4,kn+d0*r*.9+[0,.040,.022],kn+d0*r*1.5+[0,.100,.022],kn+d0*r*sp+[0,.20,-.016],kn+d0*r*(sp+.5)+[.010,.31,-.050],kn+d0*r*(sp+.4)+[.022,.42,-.060],kn+d0*r*(sp-.3)+[.016+U(-.02,.02),L+.02,-.045]]; lock(P,U(.020,.027),.012,U(0,6.28),n=62,k=12,wave=.017,turns=2.3,ws=(.2,.6))
    for s in(1,-1):      # soft wisps that lift away from her temples and slip back past her ears
        for a0,w in((0,.0085),(1,.0070),(2,.0055)): lock([skull([s*(.50+.12*a0),-.60,.62],.004),skull([s*(.72+.06*a0),-.62,.42],.017),skull([s*(.90+.02*a0),-.44,.16],.015),[s*(.127+.002*a0),-.055+.012*a0,1.470],[s*(.132+.003*a0),-.020+.015*a0,1.432+.006*a0],[s*(.136+.004*a0),.045+.015*a0,1.408+.010*a0],[s*(.141+.005*a0),.125,1.402+.012*a0],[s*(.140+.008*a0),.205+.02*a0,1.412+.014*a0]],w,.005,s+1.5+a0,n=68,k=12,wave=.006,turns=1.6,start=.5,ws=(.45,.85))
    ring_=[kn+np.array([.033*math.cos(a),.012,.031*math.sin(a)]) for a in np.linspace(0,2*math.pi,16,endpoint=False)]; PEARLS=[(q,.0075) for q in ring_]
if c_['style']=='pony':      # combed up into a high tail, soft fringe to one side, a loose wisp at each temple
    cap(None); K=np.array([0,.60,.80]); K/=np.linalg.norm(K); kn=skull(K,.030)
    for layer,(nl,lift,w) in enumerate(((44,.004,.0150),(36,.009,.0125))):
        for i in range(nl):
            a=360*(i+.5*layer)/nl-90; bk_=.5+.5*math.sin(math.radians(a)); e=50-76*float(sm(0,.45,np.array(bk_))); st0=sph(a,e); P=[skull(slerp(st0,K,q),(lift+.010*math.sin(math.pi*q)+.004) if q>.1 else -.004) for q in(0,.25,.5,.75)]+[kn+np.array([.010*math.cos(i),.0,.010*math.sin(i)])]; lock(P,w*U(.9,1.15),.007,U(0,6.28),n=30,start=.75)
    for i in range(34):
        a=i*2.4; r=.026*math.sqrt((i+.5)/34); d0=np.array([math.cos(a),0,math.sin(a)]); s=d0[0]; L=U(.34,.46); P=[kn+d0*r*.5,kn+d0*r+[0,.045,.030],kn+d0*r*2.0+[0,.095,-.010],kn+d0*r*2.6+[.03,.115,-L*.38],kn+d0*r*2.8+[.055+U(-.02,.02),.105,-L*.7],kn+d0*r*1.6+[.085+U(-.03,.03),.080,-L]]; lock(P,U(.013,.018),.010,U(0,6.28),n=56,wave=.011,turns=1.9)
    for a0,w in((0,.017),(1,.015),(2,.012),(3,.010)):
        P=[skull([.16-.05*a0,-.42,.90],.013),skull([-.02-.06*a0,-.84,.80],.025),skull([-.30-.08*a0,-.92,.52-.02*a0],.022),skull([-.62-.05*a0,-.78,.24+.02*a0],.018),skull([-.86-.02*a0,-.50,.02+.03*a0],.016)]; lock(P,w,.008,1.+a0,n=44,wave=.003)
    for a0,w in((0,.015),(1,.012)):
        P=[skull([.16+.04*a0,-.42,.90],.013),skull([.36+.06*a0,-.80,.74],.022),skull([.64+.05*a0,-.72,.40],.018),skull([.86,-.50,.10+.05*a0],.016)]; lock(P,w,.008,2.+a0,n=44,wave=.003)
    for s in(1,-1): lock([skull([s*.80,-.52,.34],.010),skull([s*.92,-.44,.02],.014),[s*.124,-.068,1.415],[s*.120,-.078,1.35],[s*.132,-.070,1.29]],.0085,.006,s+1.5,n=50,wave=.008,turns=2)
mesh('locks',np.concatenate(V),F,hm,uv=UV)
