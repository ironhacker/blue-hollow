def balls(name,pts,r,m,seg=12):
    v=[];f=[]; 
    for q,rr in zip(pts,np.broadcast_to(r,len(pts))):
        b=len(v)
        for i in range(seg//2+1):
            for j in range(seg): e=math.pi*i/(seg//2); a=2*math.pi*j/seg; v.append(np.array(q)+rr*np.array([math.sin(e)*math.cos(a),math.sin(e)*math.sin(a),math.cos(e)]))
        f+=[tuple(b+i for i in g) for g in grid(seg//2+1,seg,True)]
    return mesh(name,v,f,m)
def bvh(names):
    v=[];f=[]
    for n_ in names: 
        b_=len(v); v+=[tuple(q) for q in get(O[n_].data.vertices)]; f+=[tuple(b_+i for i in q.vertices) for q in O[n_].data.polygons]
    return BVHTree.FromPolygons(v,f)
def onto(x_,z_,lift=.004):
    q=B.ray_cast(Vector((x_,-.6,z_)),Vector((0,1,0))); return np.array(q[0])+np.array(q[1])*lift if q[0] else None
def star(c,nrm,r,m,name,rot=0):
    nrm=np.array(nrm,float)/np.linalg.norm(nrm); s=np.cross([0,0,1],nrm); s/=np.linalg.norm(s); u=np.cross(nrm,s); v=[np.array(c)+nrm*r*.32]; 
    for i in range(20): a=2*math.pi*i/20+rot; rr=r*(.42+.58*(.5+.5*math.cos(5*(a-rot)))**1.5); v.append(np.array(c)+(s*math.sin(a)+u*math.cos(a))*rr+nrm*r*.05)
    mesh(name,v,[(0,1+i,1+(i+1)%20) for i in range(20)],m)
def around(a,z_,lift):
    dv=np.array([math.sin(a),-math.cos(a),0]); q=B.ray_cast(Vector(np.array([0,-.02,z_])+dv*.6),Vector(-dv)); return np.array([0,-.02,z_])+dv*(min(np.linalg.norm(np.array(q[0])-[0,-.02,z_]),.205)+lift)
NA=241
def frill(name,z0,L,flare,phase,cols_):
    ring=np.array([around(a,z0,.004) for a in np.linspace(0,2*math.pi,NA)]); ke=np.hanning(15); ke/=ke.sum(); ring=np.stack([np.convolve(np.pad(ring[:-1,c],7,'wrap'),ke,'valid') for c in range(3)],1); ring=np.vstack([ring,ring[:1]])
    def fn(u,w): 
        i=int(round(u*(NA-1))); q=ring[i].copy(); dv=q-[0,-.02,q[2]]; dv/=np.linalg.norm(dv); a=u*2*math.pi; sc=1-.16*abs(math.sin(a*8+phase)); q[2]=z0+.010*math.cos(2*a)-L*w*sc; return q+dv*(flare*w*(1.1-.5*w)+.011*w*math.sin(a*24+phase)+.004)
    def cf(u,w): r_=.5+.5*math.cos(u*2*math.pi*48+phase); return (*np.clip(mixc(cols_[0],cols_[1],w**1.3)*(.70+.36*r_),0,1),1-.30*w)
    sheet(name,fn,NA,12,cf)
def petal(name,a0,wd,z0,L,flare,tw,cols_,lift=.006):
    def fn(u,w):
        k_=(2*u-1)*math.sin(math.pi*min(1,.30+.70*w)*1.0)**.75 if w<1 else 0; a=a0+k_*wd+tw*w*w; zz=z0+.010*math.cos(2*a0)-L*w; q=around(a,max(zz,1.0),lift+flare*w**1.6+.006*(1-k_*k_)*w); q[2]=zz; return q
    def cf(u,w): r_=.5+.5*math.cos((2*u-1)*math.pi*7); e_=abs(2*u-1)**6; return (*np.clip(mixc(cols_[0],cols_[1],w**1.2)*(.74+.30*r_)+e_*.16,0,1),1-.22*w)
    sheet(name,fn,17,16,cf)
