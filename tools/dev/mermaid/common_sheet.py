def sheet(name,fn,nu_,nv_,colf,m=fin):
    a=[];c=[];al=[]
    for i in range(nv_):
        for j in range(nu_):
            u,w=j/(nu_-1),i/(nv_-1); a.append(fn(u,w)); q=colf(u,w); c.append(q[:3]); al.append(q[3])
    return mesh(name,a,grid(nv_,nu_,False),m,colr=np.array(c),alpha=np.array(al))
mixc=lambda a,b,t:np.array(a)*(1-t)+np.array(b)*t