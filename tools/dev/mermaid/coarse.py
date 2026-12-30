# the same shapes with few corners; their colours become small pictures in the atlas
def sheet(name,fn,nu_,nv_,colf,m=None):
    kind='fin' if name.startswith(('fluke','hip')) else 'petal0' if name.startswith('pb') or (name.startswith('cuff') and name[len(name.rstrip('0123456789'))-0:][:1]=='0' and int(name.replace('cuff','').lstrip('-')[1])==0) else 'petal1'
    if name.startswith('fluke'): a_,b_=13,7
    elif name.startswith('hip'): a_,b_=9,5
    elif name.startswith('cuff'): a_,b_=4,4
    else: a_,b_=5,5
    if kind not in TILE: TILE[kind]=np.array([[colf(u,w)[:3] for u in np.linspace(0,1,96)] for w in np.linspace(0,1,96)])
    o=mesh(name,[fn(j/(a_-1),i/(b_-1)) for i in range(b_) for j in range(a_)],grid(b_,a_,False),fin,uv=[(j/(a_-1),i/(b_-1)) for i in range(b_) for j in range(a_)]); o['tile']=kind; return o
def balls(name,pts,r,m,seg=12):
    v=[];f=[];pts=[np.array(q) for q in pts]; r=np.broadcast_to(r,len(pts)); far=name.startswith(('trim','belt')); step=2 if len(pts)>30 else 1
    for q,rr in list(zip(pts,r))[::step]:
        b=len(v); rr=rr*(1.55 if step>1 else 1.); v+=[q+rr*np.array(d) for d in((0,0,1),(1,0,0),(0,1,0),(-1,0,0),(0,-1,0),(0,0,-1))]; f+=[tuple(b+i for i in g) for g in((0,1,2),(0,2,3),(0,3,4),(0,4,1),(5,2,1),(5,3,2),(5,4,3),(5,1,4))]
    return mesh(name,v,f,m)
