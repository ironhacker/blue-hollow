FC=([.20,.055,.10],[.78,.27,.07],[.98,.80,.50]) if WHO=='coral' else ([.03,.09,.20],[.05,.42,.48],[.92,.94,.86])
# tail
n,k=90,48; t=np.linspace(0,1,n); path=bez([[0,-.012,1.035],[0,-.015,.90],[0,-.02,.74],[0,.0,.56],[0,.06,.39],[0,.16,.26],[0,.29,.19]],t)
rx=np.interp(t,[0,.06,.16,.26,.45,.7,.9,.97,1],[.102,.116,.146,.146,.112,.070,.040,.034,.002]); ry=np.interp(t,[0,.06,.16,.26,.45,.7,.9,.97,1],[.082,.090,.112,.112,.092,.058,.032,.022,.002])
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
W,H=1024,2048; yy,xx=np.mgrid[0:H,0:W]; nu=26; nv=64; gu=xx/W*nu; gv=yy/H*nv; best=np.zeros((H,W)); hh=np.zeros((H,W))
hgt=np.full((H,W),-1.); edge=np.zeros((H,W)); idn=np.zeros((H,W))
for dr in(2,1,0):            # overlapping round scales, each row over the next
    r=np.floor(gv)-dr; cu=gu-.5*(r%2); ci=np.floor(cu)+.5; du=(cu-ci)*1.0; dv=gv-r-.35; rad=np.sqrt((du/.60)**2+(dv/1.05)**2); inn=(rad<1)&(dv>-.6); val=1-.0*rad
    if dr==2: hgt[:]=0
    sel=inn; hgt[sel]=(.35+.65*np.clip(dv,0,1.05)/1.05)[sel]*np.sqrt(np.clip(1-rad**4,0,1))[sel]; edge[sel]=sm(.72,.98,rad)[sel]; idn[sel]=(np.sin(ci*12.9898+r*78.233)*43758.5453%1)[sel]
vv=yy/H; stops=[0,.12,.38,.68,1]; cols=np.array([[.022,.040,.13],[.020,.048,.17],[.030,.055,.19],[.16,.075,.16],[.80,.34,.10]]) if WHO=='coral' else np.array([[.03,.34,.38],[.02,.28,.36],[.015,.17,.29],[.02,.10,.22],[.05,.10,.20]])
base=np.stack([np.interp(vv+.05*(idn-.5),stops,cols[:,c]) for c in range(3)],-1); belly=np.exp(-(((xx/W+.5)%1-.5)/.10)**2)[...,None]*0
tex=base*(.45+.75*hgt[...,None])*(.85+.3*idn[...,None])+edge[...,None]*np.array([.16,.085,.045])*(.4+hgt[...,None]*.6)
tm=mat('tail',rough=.26,coat=.5,img=image('tailcol',np.clip(srgb(tex),0,1)),bump=image('tailbump',hgt),metal=.15)
fc=[(i*(k+1)+j,i*(k+1)+j+1,(i+1)*(k+1)+j+1,(i+1)*(k+1)+j) for i in range(n-1) for j in range(k)]
mesh('tail',v,fc,tm,uv=uv)

mixc=lambda a,b,t:np.array(a)*(1-t)+np.array(b)*t
end=path[-3]; dr=d[-1]; up=np.cross(X,dr)
for g in(1,-1):
    def fl(u,w,g=g):          # u across the lobe, w from root to tip
        ang=math.radians(8+72*u); L=.56*(.42+.58*math.sin(math.pi*min(1,.16+.80*u))**1.1)*(1-.06*abs(math.sin(u*9))); r=w*L; dir=X*g*math.sin(ang)+dr*math.cos(ang); rip=.016*math.sin(u*30)*w**1.2+.05*math.sin(w*2.6+u*2)*w; bend=-.10*w*w*u
        return end-dr*.05+X*g*.004*w+dir*r+up*rip+dr*bend
    def fcol(u,w): r=.5+.5*math.cos(u*60); c=mixc(mixc(*FC[:2],min(1,w*1.5)),FC[2],max(0,w-.55)*2.1); return (*np.clip(c*(.72+.34*r),0,1),1-.45*w)
    sheet(f'fluke{g}',fl,64,26,fcol)
    def hip(u,w,g=g):         # veil fins at the hips
        ang=math.radians(-20+70*u); L=.30*(1-.40*(2*u-1)**2); st=np.array([g*.140,.0+.05*(u-.5),.875-.06*u]); dir=np.array([g*math.cos(ang)*.75,.35+.3*u,-math.sin(ang)-.45]); dir/=np.linalg.norm(dir); return st+dir*L*w+np.array([0,.012*math.sin(u*26)*w,.012*math.sin(w*5+u*3)*w])
    sheet(f'hip{g}',hip,40,16,fcol)
T=np.linspace(0,2*math.pi,60,endpoint=False); balls('belt',[waist(a,1.030,.007) for a in T],.0056,pearl if WHO=='coral' else gold)
o=O['top']; p=get(o.data.vertices); w_=1-sm(1.018,1.034,p[:,2]); p[:,0]*=1-.09*w_; p[:,1]=-.02+(p[:,1]+.02)*(1-.09*w_); put(o.data.vertices,p)      # her top tucks into the tail
