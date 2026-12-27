# Packs a part of the lost ship for the game: python3 pack-ship.py bow <assets folder>. Front +z, keel at y 0, real size in metres.
import numpy as np,sys,gzip
from PIL import Image
n,A=sys.argv[1:3]; LEN={'bow':8.5}[n]; O=A+'/ship-'+n
P=np.fromfile(n+'.pos','f4').reshape(-1,3).astype('f8');N=np.fromfile(n+'.nor','f4').reshape(-1,3).astype('f8');U=np.fromfile(n+'.uv','f4').reshape(-1,2)
P=np.stack([-P[:,2],P[:,1],P[:,0]],1); N=np.stack([-N[:,2],N[:,1],N[:,0]],1)     # front +x -> +z
P*=LEN/(P[:,2].max()-P[:,2].min()); P[:,1]-=P[:,1].min(); N/=np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]; lim=np.abs(P).max()*1.001
print(n,'box m',P.min(0).round(2),P.max(0).round(2),'unit',round(float(lim),4))
for k in('full','lite','far'):
    u,i=np.unique(np.fromfile(f'{n}.{k}.idx','u4'),return_inverse=True); i=i.ravel(); f=np.full(len(u),1<<30); np.minimum.at(f,i,np.arange(i.size)); o=np.argsort(f); inv=np.empty_like(o); inv[o]=np.arange(len(o)); u=u[o]; i=inv[i]; m=len(u); assert m<65536
    b=np.array([m,len(i)],'<u4').tobytes()+np.round(np.c_[P[u],np.zeros(m)]/lim*32767).astype('<i2').tobytes()+np.round(np.clip(U[u],0,1)*65535).astype('<u2').tobytes()+np.round(np.c_[N[u],np.zeros(m)]*127).astype('i1').tobytes()+np.zeros((m,4),'i1').tobytes()+i.astype('<u2').tobytes()
    g=gzip.compress(b,9,mtime=0); open(O+('' if k=='full' else '-'+k)+'.dat','wb').write(g); print(' ',k,m,len(i)//3,len(g)//1024,'KB')
c=Image.open(n+'.col.img').convert('RGB'); c.resize((2048,2048),Image.LANCZOS).save(O+'.webp',quality=86,method=5); c.resize((1024,1024),Image.LANCZOS).save(O+'-lite.webp',quality=86,method=5)
Image.open(n+'.nrm.img').convert('RGB').resize((1024,1024),Image.LANCZOS).save(O+'-n.webp',quality=88,method=5)
