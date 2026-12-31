# the same shapes with few corners; their colours become small pictures in the atlas
def sheet(name,fn,nu_,nv_,colf,m=None):
    kind='fluke' if name=='fluke0' else 'silk' if name=='bib' else 'fin' if name.startswith(('fluke','hip')) else 'petal0' if name.startswith('pb') or (name.startswith('cuff') and name[len(name.rstrip('0123456789'))-0:][:1]=='0' and int(name.replace('cuff','').lstrip('-')[1])==0) else 'petal1'
    if name=='fluke0': a_,b_=41,8
    elif name=='bib': a_,b_=9,7
    elif name.startswith('pb') and WHO in('coral','moon'): a_,b_=5,4
    elif name.startswith('pt') and WHO=='coral': a_,b_=5,3
    elif name.startswith('pt') and WHO in('tide','sun'): a_,b_=5,17
    elif name.startswith('fluke'): a_,b_=13,7
    elif name.startswith('hip'): a_,b_=9,5
    elif name.startswith('cuff'): a_,b_=4,4
    else: a_,b_=5,5
    if kind not in TILE and kind!='silk': TILE[kind]=np.array([[colf(u,w)[:3] for u in np.linspace(0,1,384 if kind=='fluke' else 96)] for w in np.linspace(0,1,96)])
    o=mesh(name,[fn(j/(a_-1),i/(b_-1)) for i in range(b_) for j in range(a_)],grid(b_,a_,False),fin,uv=[(j/(a_-1),i/(b_-1)) for i in range(b_) for j in range(a_)]); o['tile']=kind; return o
def balls(name,pts,r,m,seg=12):
    v=[];f=[];pts=[np.array(q) for q in pts]; r=np.broadcast_to(r,len(pts)); far=name.startswith(('trim','belt')); step=2 if len(pts)>30 else 1
    if name in('belt','trim9','neck0','neck1'):      # round pearls
        g_=(1+5**.5)/2; I=np.array([(-1,g_,0),(1,g_,0),(-1,-g_,0),(1,-g_,0),(0,-1,g_),(0,1,g_),(0,-1,-g_),(0,1,-g_),(g_,0,-1),(g_,0,1),(-g_,0,-1),(-g_,0,1)])/math.hypot(1,g_); T_=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
        for q,rr in zip(pts,r): b=len(v); v+=[q+rr*d for d in I]; f+=[tuple(b+i for i in g) for g in T_]
        return mesh(name,v,f,m)
    for q,rr in list(zip(pts,r))[::step]:
        b=len(v); rr=rr*(1.55 if step>1 else 1.); v+=[q+rr*np.array(d) for d in((0,0,1),(1,0,0),(0,1,0),(-1,0,0),(0,-1,0),(0,0,-1))]; f+=[tuple(b+i for i in g) for g in((0,1,2),(0,2,3),(0,3,4),(0,4,1),(5,2,1),(5,3,2),(5,4,3),(5,1,4))]
    return mesh(name,v,f,m)
