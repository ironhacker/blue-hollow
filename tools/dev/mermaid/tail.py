FC=([.20,.055,.10],[.78,.27,.07],[.98,.80,.50]) if WHO=='coral' else ([.03,.09,.20],[.05,.42,.48],[.92,.94,.86])
# tail
NEW=1; n,k=90,48; t=np.linspace(0,1,n); path=bez([[0,-.012,1.035],[0,-.015,.90],[0,-.02,.74],[0,.0,.56],[0,.06,.39],[0,.16,.26],[0,.29,.19]],t)
rx=np.interp(t,[0,.06,.16,.26,.45,.7,.9,.97,1],[.102,.116,.146,.146,.112,.070,.040,.034,.002]); ry=np.interp(t,[0,.06,.16,.26,.45,.7,.9,.97,1],[.082,.090,.112,.112,.092,.058,.032,.022,.002])
if NEW:      # longer and slimmer, down to a narrow wrist before the fin
    path=bez([[0,-.012,1.035],[0,-.018,.89],[0,-.022,.70],[0,-.004,.50],[0,.040,.31],[0,.095,.14],[0,.150,-.01]],t)
    rx=np.interp(t,[0,.05,.13,.22,.40,.62,.82,.95,1],[.102,.112,.134,.138,.112,.071,.040,.027,.024]); ry=np.interp(t,[0,.05,.13,.22,.40,.62,.82,.95,1],[.082,.088,.104,.108,.092,.060,.034,.021,.016])
ke=np.exp(-((np.arange(-6,7))/3)**2); ke/=ke.sum(); rx=np.convolve(np.pad(rx,6,'edge'),ke,'valid'); ry=np.convolve(np.pad(ry,6,'edge'),ke,'valid')
d=np.gradient(path,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]; X=np.array([1.,0,0]); N=np.cross(X,d); v=[];uv=[]
for i in range(n):
    for j in range(k+1):
        a=2*math.pi*j/k; v.append(path[i]+X*math.sin(a)*rx[i]+N[i]*math.cos(a)*ry[i]); uv.append((j/k,1-t[i]))
TB=bvh(['top'])
def waist(a,z_,lift):
    dv=np.array([math.sin(a),-math.cos(a),0]); q=TB.ray_cast(Vector(np.array([0,-.02,z_])+dv*.6),Vector(-dv)); return np.array([0,-.02,z_])+dv*(np.linalg.norm(np.array(q[0])-[0,-.02,z_])+lift)
for i_,q_ in enumerate(v):      # the top edge hugs her waist, then widens into the tail
    w_=1-sm(.015,.13,t[i_//(k+1)])
    if w_>0: hw=waist(math.atan2(q_[0],-(q_[1]+.02)),1.03,.003); v[i_]=q_*(1-w_)+np.array([hw[0],hw[1],q_[2]])*w_
W,H=1024,2048; yy,xx=np.mgrid[0:H,0:W]; nu,nv=(20,46) if NEW else (26,64); gu=xx/W*nu; gv=yy/H*nv; best=np.zeros((H,W)); hh=np.zeros((H,W))
hgt=np.full((H,W),-1.); edge=np.zeros((H,W)); idn=np.zeros((H,W))
for dr in(2,1,0):            # overlapping round scales, each row over the next
    r=np.floor(gv)-dr; cu=gu-.5*(r%2); ci=np.floor(cu)+.5; du=(cu-ci)*1.0; dv=gv-r-.35; rad=np.sqrt((du/.60)**2+(dv/1.05)**2); inn=(rad<1)&(dv>-.6); val=1-.0*rad
    if dr==2: hgt[:]=0
    sel=inn; hgt[sel]=(.35+.65*np.clip(dv,0,1.05)/1.05)[sel]*np.sqrt(np.clip(1-rad**4,0,1))[sel]; edge[sel]=sm(.72,.98,rad)[sel]; idn[sel]=(np.sin(ci*12.9898+r*78.233)*43758.5453%1)[sel]
vv=yy/H; stops=[0,.15,.42,.66,.86] if NEW else [0,.12,.38,.68,1]; cols=np.array([[.022,.040,.13],[.020,.048,.17],[.030,.055,.19],[.16,.075,.16],[.80,.34,.10]]) if False else np.array([[.030,.045,.17],[.040,.062,.24],[.075,.070,.27],[.42,.13,.20],[.74,.21,.13]]) if WHO=='coral' else np.array([[.52,.36,.74],[.42,.32,.74],[.27,.30,.74],[.16,.30,.72],[.24,.46,.82]]) if WHO=='moon' else np.array([[.98,.42,.06],[.94,.30,.05],[.80,.12,.06],[.52,.035,.10],[.34,.020,.13]]) if WHO=='sun' else np.array([[.62,.68,.52],[.20,.56,.50],[.035,.33,.50],[.025,.13,.46],[.028,.075,.38]]) if NEW else np.array([[.03,.34,.38],[.02,.28,.36],[.015,.17,.29],[.02,.10,.22],[.05,.10,.20]])
base=np.stack([np.interp(vv+(.012 if NEW else .05)*(idn-.5),stops,cols[:,c]) for c in range(3)],-1); belly=np.exp(-(((xx/W+.5)%1-.5)/.10)**2)[...,None]*0
tex=base*((.22+1.02*hgt[...,None]**1.3) if WHO=='coral' else (.46+.68*hgt[...,None]) if NEW else (.45+.75*hgt[...,None]))*((.94+.12*idn[...,None]) if NEW else (.85+.3*idn[...,None]))+edge[...,None]*(np.array([.17,.13,.24])*(1-sm(.3,.7,vv))[...,None]+np.array([.34,.16,.10])*sm(.3,.7,vv)[...,None] if WHO=='coral' else np.array([.26,.24,.30]) if WHO=='moon' else np.array([.34,.17,.05])*(1-.6*vv[...,None]) if WHO=='sun' else np.array([.10,.22,.26]) if NEW else np.array([.16,.085,.045]))*(.4+hgt[...,None]*.6)
tm=mat('tail',rough=.26,coat=.5,img=image('tailcol',np.clip(srgb(tex),0,1)),bump=image('tailbump',hgt),metal=.15)
fc=[(i*(k+1)+j,i*(k+1)+j+1,(i+1)*(k+1)+j+1,(i+1)*(k+1)+j) for i in range(n-1) for j in range(k)]
mesh('tail',v,fc,tm,uv=uv)

mixc=lambda a,b,t:np.array(a)*(1-t)+np.array(b)*t
end=path[-3]; dr=d[-1]; up=np.cross(X,dr)
if NEW:      # one wide thin fan, open like a veil, with a soft torn edge
    IND,COR,LIL,PAL=[np.array(q) for q in((.050,.055,.22),(.80,.23,.16),(.42,.30,.52),(.98,.50,.38))]
    if WHO=='tide': IND,COR,LIL,PAL=[np.array(q) for q in((.025,.075,.38),(.06,.38,.62),(.16,.58,.68),(.60,.88,.86))]
    if WHO=='moon': IND,COR,LIL,PAL=[np.array(q) for q in((.24,.44,.80),(.46,.55,.90),(.66,.58,.92),(.86,.88,1.))]
    if WHO=='sun': IND,COR,LIL,PAL=[np.array(q) for q in((.30,.010,.09),(.95,.22,.012),(.80,.070,.030),(.46,.010,.15))]
    def fan(u,w):
        j=u*40; tri=abs((j%4)/2-1); c=2*u-1; L=.60*(.86+.20*abs(c)**1.5-.16*math.exp(-(c/.16)**2))*(1-.15*(1-tri)*w**2)
        if WHO=='tide': ac=abs(c); L=.62*(.30+.70*math.sin(math.pi*min(1,.12+ac*.86))**.8)*(1-.05*(1-tri)*w**2)+.46*math.exp(-((ac-.76)/.070)**2)*w*w      # two broad lobes that end in long trailing tips
        if WHO=='moon': ac=abs(c); L=.60*(.34+.66*math.sin(math.pi*min(1,.10+ac*.80))**.7)*(1-.07*(1-tri)*w**2)      # two broad round lobes
        if WHO=='sun': ac=abs(c); L=.70*(.30+.70*math.exp(-((ac-.66)/.30)**2))*(1-.13*(1-tri)*w**2)+.16*math.exp(-((ac-.80)/.09)**2)*w*w      # two pointed lobes with a ragged edge
        an=math.radians(80)*c*(.50+.50*w**.8); r=w*L
        return end-dr*.02+X*(math.sin(an)*r+c*.018)+dr*math.cos(an)*r+up*(.012*math.sin(u*31)*w+.035*math.sin(w*2.4+c*2)*w)
    def fanc(u,w):
        ray=abs(math.sin(u*math.pi*20))**14; st_=.5+.5*math.sin(u*23+1.3*math.sin(u*9)); c=mixc(COR,LIL,st_*.85*min(1,w*2.2)*(1-.55*w)); c=mixc(c,PAL,max(0,w-.45)*1.1); c=mixc(IND,c,float(sm(.02,.30,np.array(w)))); edge=max(0,1-abs(c.sum()*0+min(u,1-u))/.02)
        return (*np.clip(c*(.86+.10*math.sin(u*160))+ray*.22*(1-.3*w)+edge*.18,0,1),1)
    sheet('fluke0',fan,64,26,fanc)
    for g in(1,-1):
        def hip(u,w,g=g):
            ang=math.radians(-34+52*u); L=.25*(1-.35*(2*u-1)**2)*(1-.12*w*w*(1-abs((u*8%2)-1))); st=np.array([g*.128,.0+.055*(u-.5),.865-.05*u]); dir=np.array([g*math.cos(ang)*.62,.38+.3*u,-math.sin(ang)-.62]); dir/=np.linalg.norm(dir); return st+dir*L*w+np.array([0,.010*math.sin(u*22)*w,.012*math.sin(w*5+u*3)*w])
        sheet(f'hip{g}',hip,40,16,fanc)
else:
  for g in(1,-1):
      def fl(u,w,g=g):          # u across the lobe, w from root to tip
          ang=math.radians(8+72*u); L=.56*(.42+.58*math.sin(math.pi*min(1,.16+.80*u))**1.1)*(1-.06*abs(math.sin(u*9))); r=w*L; dir=X*g*math.sin(ang)+dr*math.cos(ang); rip=.016*math.sin(u*30)*w**1.2+.05*math.sin(w*2.6+u*2)*w; bend=-.10*w*w*u
          return end-dr*.05+X*g*.004*w+dir*r+up*rip+dr*bend
      def fcol(u,w): r=.5+.5*math.cos(u*60); c=mixc(mixc(*FC[:2],min(1,w*1.5)),FC[2],max(0,w-.55)*2.1); return (*np.clip(c*(.72+.34*r),0,1),1-.45*w)
      sheet(f'fluke{g}',fl,64,26,fcol)
      def hip(u,w,g=g):         # veil fins at the hips
          ang=math.radians(-20+70*u); L=.30*(1-.40*(2*u-1)**2); st=np.array([g*.140,.0+.05*(u-.5),.875-.06*u]); dir=np.array([g*math.cos(ang)*.75,.35+.3*u,-math.sin(ang)-.45]); dir/=np.linalg.norm(dir); return st+dir*L*w+np.array([0,.012*math.sin(u*26)*w,.012*math.sin(w*5+u*3)*w])
      sheet(f'hip{g}',hip,40,16,fcol)
T=np.linspace(0,2*math.pi,60,endpoint=False); balls('belt',[waist(a,1.030,.007) for a in T[::2 if WHO=='coral' else 3 if NEW else 1]],.0095 if NEW else .0056,pearl if WHO in('coral','moon') else gold)
o=O['top']; p=get(o.data.vertices); w_=1-sm(1.018,1.034,p[:,2]); p[:,0]*=1-.09*w_; p[:,1]=-.02+(p[:,1]+.02)*(1-.09*w_); put(o.data.vertices,p)      # her top tucks into the tail
