import numpy as np,sys,gzip
from PIL import Image,ImageFilter
n=sys.argv[1]; O='../../../assets/'+n
P=np.fromfile(n+'.pos','f4').reshape(-1,3).astype('f8');N=np.fromfile(n+'.nor','f4').reshape(-1,3).astype('f8');U=np.fromfile(n+'.uv','f4').reshape(-1,2).copy()
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
if n not in('whale','whaleshark'): P=np.stack([-P[:,2],P[:,1],P[:,0]],1); N=np.stack([-N[:,2],N[:,1],N[:,0]],1)     # head +x -> +z
P-=(P.min(0)+P.max(0))/2*np.array([1,0,1])
def pitch(P,N,a,w=1.,py=0.,pz=0.):   # a>0 lifts the nose
    a=a*w; c,s=np.cos(a),np.sin(a); y,z=P[:,1]-py,P[:,2]-pz; Q=P.copy(); Q[:,1]=py+y*c+z*s; Q[:,2]=pz+z*c-y*s; M=N.copy(); M[:,1]=N[:,1]*c+N[:,2]*s; M[:,2]=N[:,2]*c-N[:,1]*s; return Q,M
idx={k:np.fromfile(f'{n}.{k}.idx','u4').reshape(-1,3) for k in('full','lite')}
import os
if os.path.exists(n+'.far.idx'): idx['far']=np.fromfile(n+'.far.idx','u4').reshape(-1,3)
col=Image.open(n+'.col.img').convert('RGB'); nrm=Image.open(n+'.nrm.img').convert('RGB')
if n=='whale': S=14.; P,N=pitch(P,N,.13)
if n=='whaleshark': S=9.5
if n=='manta': S=4.2; P,N=pitch(P,N,.02)
if n=='gull': S=1.7; P,N=pitch(P,N,-.16)
if n=='turtle':
    S=2.0; P,N=pitch(P,N,.20)
    g=P[(np.abs(P[:,0])<.1)&(P[:,2]>.25)]; print('neck',np.c_[np.linspace(.2,.5,7),[np.median(g[np.abs(g[:,2]-v)<.03][:,1]) for v in np.linspace(.2,.5,7)]].round(2).tolist())
    P,N=pitch(P,N,-.55,sm(.14,.32,P[:,2])*sm(.17,.11,np.abs(P[:,0])),.0,.20)
    r=(np.abs(P[:,0])<.05)&(P[:,2]<-.14)&(P[:,1]<.03)&(N[:,2]<-.3); print('hole candidates',r.sum(),P[r].min(0).round(3),P[r].max(0).round(3)); np.save('turtle_r.npy',np.c_[P[r],U[r]])
if n=='dolphin':
    S=2.9
    key=np.unique(np.round(P*50000).astype(int),axis=0,return_inverse=True)[1].ravel()
    for k,I in idx.items():
        lab=np.arange(key.max()+1); E=np.concatenate([key[I[:,[0,1]]],key[I[:,[1,2]]]])
        while True:
            m=np.minimum(lab[E[:,0]],lab[E[:,1]]); a=lab.copy(); np.minimum.at(a,E[:,0],m); np.minimum.at(a,E[:,1],m); a=a[a]
            if (a==lab).all(): break
            lab=a
        l=lab[key[I[:,0]]]; u,c=np.unique(l,return_counts=True); print(k,'pieces',[(int(q),P[I[l==v]].reshape(-1,3).min(0).round(2).tolist(),P[I[l==v]].reshape(-1,3).max(0).round(2).tolist()) for v,q in zip(u,c)][:6])
        q=P[I]; bar=((np.abs(q[:,:,0])>.058)&(q[:,:,2]>-.37)&(q[:,:,2]<-.2)&(q[:,:,1]>.02)).any(1); idx[k]=I[(l==u[np.argmax(c)])&~bar]; print('removed',len(I)-len(idx[k]),'by box',bar.sum())
    P,N=pitch(P,N,.05)
N/=np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]; x,y,z=P.T; ax=np.abs(x)
fin={'whaleshark':sm(.10,.16,ax)*(ax-.1)*sm(-.05,.05,z)*.6,'manta':sm(.07,.2,ax)*(ax-.07),'gull':sm(.05,.12,ax)*(ax-.05)*sm(-.24,-.12,z),'whale':sm(.12,.2,ax)*(ax-.12)*sm(-.12,-.02,z),'turtle':sm(.17,.24,ax)*(ax-.17)*np.where(z>-.1,1,.45),'dolphin':sm(.075,.11,ax)*(ax-.075)*sm(-.2,-.1,z)}[n]/.4
Q=P*S; print(n,'box m',Q.min(0).round(2),Q.max(0).round(2),'fin',(fin>.05).sum(),fin.max().round(2)); lim=np.abs(Q).max()*1.001
for k,I in idx.items():
    u,i=np.unique(I,return_inverse=True); f=np.full(len(u),1<<30); np.minimum.at(f,i.ravel(),np.arange(i.size)); o=np.argsort(f); inv=np.empty_like(o); inv[o]=np.arange(len(o)); u=u[o]; i=inv[i.ravel()]
    b=np.array([len(u),len(i)],'<u4').tobytes()+np.round(np.c_[Q[u],np.zeros(len(u))]/lim*32767).astype('<i2').tobytes()+np.round(np.clip(U[u],0,1)*65535).astype('<u2').tobytes()+np.round(np.c_[N[u],np.zeros(len(u))]*127).astype('i1').tobytes()+np.round(np.clip(np.c_[fin[u],np.zeros((len(u),3))],-1,1)*127).astype('i1').tobytes()+i.astype('<u2').tobytes()
    g=gzip.compress(b,9,mtime=0); open(O+('' if k=='full' else '-'+k)+'.dat','wb').write(g); print(' ',k,len(u),len(i)//3,len(g)//1024,'KB','unit',round(float(lim),4))
r=2048 if n in('whale','whaleshark') else 1024
col.resize((r,r),Image.LANCZOS).save(O+'.webp',quality=86,method=5)
if n in('whale','whaleshark'): col.resize((1024,1024),Image.LANCZOS).save(O+'-lite.webp',quality=86,method=5)
nrm.resize((1024,1024),Image.LANCZOS).save(O+'-n.webp',quality=88,method=5)
