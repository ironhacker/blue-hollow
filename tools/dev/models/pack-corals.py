import numpy as np,gzip
from PIL import Image
A='../../../assets/reef-'
def out(name,k,Q,U,N,I):
    u,i=np.unique(I,return_inverse=True); i=i.ravel(); m=len(u); q=np.round(Q[u]/2*32767); assert abs(q).max()<=32767
    b=np.array([m,len(i)],'<u4').tobytes()+np.c_[q,np.zeros(m)].astype('<i2').tobytes()+np.round(np.clip(U[u],0,1)*65535).astype('<u2').tobytes()+np.round(np.c_[N[u],np.zeros(m)]*127).astype('i1').tobytes()+np.zeros((m,4),'i1').tobytes()+i.astype('<u2').tobytes()
    g=gzip.compress(b,9,mtime=0);open(A+name+('' if k=='full' else '-'+k)+'.dat','wb').write(g);print(name,k,m,len(i)//3,len(g)//1024,'KB',Q.min(0).round(2),Q.max(0).round(2))
for n,name,S in [('staghorn','coral',1.25),('table','plate',1.75),('braincoral','brain',2.0),('sponge','tubes',1.15),('anemone','anem',1.45)]:
    P=np.fromfile(n+'.pos','f4').reshape(-1,3).astype('f8');N=np.fromfile(n+'.nor','f4').reshape(-1,3);U=np.fromfile(n+'.uv','f4').reshape(-1,2)
    lo,hi=P.min(0),P.max(0); P[:,0]-=(lo[0]+hi[0])/2;P[:,2]-=(lo[2]+hi[2])/2;P[:,1]-=lo[1]; P*=S/max(hi[0]-lo[0],hi[2]-lo[2])
    if n in('table','staghorn'): b=P[P[:,1]<.06*S]; P[:,[0,2]]-=b[:,[0,2]].mean(0)*.7
    for k in('full','mid','far'): out(name,k,P,U,N,np.fromfile(f'{n}.{k}.idx','u4'))
    Image.open(n+'.col.img').convert('RGB').resize((1024,1024),Image.LANCZOS).save(A+name+'.webp',quality=82,method=5);Image.open(n+'.nrm.img').convert('RGB').resize((512,512),Image.LANCZOS).save(A+name+'-n.webp',quality=86,method=5)
# the sea fan: a gently curved sheet with a cut-out picture
im=Image.open('../c-seafan.png').resize((1024,1024),Image.LANCZOS); a=np.asarray(im).copy(); c=a[...,:3].astype('f4'); m=a[...,3]>200
import sys; sys.path.insert(0,'../pylib'); import cv2
acc=c*m[...,None]; w=m.astype('f4'); o=c.copy(); have=m.copy()
for s in (2,6,20,80,300):
    x=cv2.GaussianBlur(acc,(0,0),s); y=cv2.GaussianBlur(w,(0,0),s); k=(y>1e-3)&~have; o[k]=(x/np.maximum(y,1e-6)[...,None])[k]; have|=k
Image.fromarray(np.dstack([o.clip(0,255),a[...,3]]).astype('u1')).save(A+'fan.webp',quality=82,method=5,exact=True); print('fan cover',(a[...,3]>110).mean())
for k,(nx,ny) in {'full':(10,8),'far':(4,3)}.items():
    P=[];U=[];N=[];I=[]
    for j in range(ny+1):
        for i in range(nx+1):
            u,v=i/nx,j/ny; x=(u-.5)*1.6; P.append([x,v*1.6-.05,.20*np.sin(u*3.6+v*1.5)*v+.25*x*x]); U.append([u,1-v]); N.append([-.5*x-.72*np.cos(u*3.6+v*1.5)*v*.6,-.1,1])
            if i and j: q=j*(nx+1)+i; I+=[q,q-1,q-nx-2,q,q-nx-2,q-nx-1]
    N=np.array(N);N/=np.linalg.norm(N,axis=1)[:,None]; out('fan',k,np.array(P),np.array(U),N,np.array(I))
