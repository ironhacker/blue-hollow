import numpy as np,gzip
from PIL import Image
n='crab';O='../../../assets/crab'
P=np.fromfile(n+'.pos','f4').reshape(-1,3).astype('f8');N=np.fromfile(n+'.nor','f4').reshape(-1,3).astype('f8');U=np.fromfile(n+'.uv','f4').reshape(-1,2)
P=np.stack([-P[:,2],P[:,1],P[:,0]],1);N=np.stack([-N[:,2],N[:,1],N[:,0]],1);P[:,0]-=(P[:,0].min()+P[:,0].max())/2
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); x,y,z=P.T;ax=np.abs(x)
leg=sm(.20,.42,ax)*(y<-.045)+sm(.0,.14,np.abs(z)-.22)*(y<-.09)*(ax>.12)*0; claw=sm(.23,.33,ax)*sm(-.02,.08,z)*sm(-.07,-.02,y); eye=sm(.15,.22,y)*(z>.05)*(ax<.2)
T=np.zeros(len(P)); T=np.where(leg>.01,1+.9*leg,T); T=np.where(claw>.01,2+.9*claw,T); T=np.where(eye>.01,3+.9*eye,T); print('legs',(leg>.01).sum(),'claws',(claw>.01).sum(),'eyes',(eye>.01).sum())
S=1.5; Q=P*S; Q[:,1]-=Q[:,1].min(); print(Q.min(0).round(2),Q.max(0).round(2)); assert np.abs(Q).max()<1
for k in('full','lite','far'):
    I=np.fromfile(f'{n}.{k}.idx','u4'); u,i=np.unique(I,return_inverse=True); i=i.ravel(); m=len(u)
    b=np.array([m,len(i)],'<u4').tobytes()+np.round(np.c_[Q[u],np.zeros(m)]*32767).astype('<i2').tobytes()+np.round(np.clip(U[u],0,1)*65535).astype('<u2').tobytes()+np.round(np.c_[N[u],np.zeros(m)]*127).astype('i1').tobytes()+np.round(np.c_[T[u]/4*127,np.zeros((m,3))]).astype('i1').tobytes()+i.astype('<u2').tobytes()
    g=gzip.compress(b,9,mtime=0);open(O+('' if k=='full' else '-'+k)+'.dat','wb').write(g);print(k,m,len(i)//3,len(g)//1024,'KB')
Image.open(n+'.col.img').convert('RGB').resize((1024,1024),Image.LANCZOS).save(O+'.webp',quality=86,method=5);Image.open(n+'.nrm.img').convert('RGB').resize((1024,1024),Image.LANCZOS).save(O+'-n.webp',quality=88,method=5)
