import sys; sys.path.insert(0,'../pylib')
import numpy as np,cv2,gzip
from shapely.geometry import Polygon,box
from shapely import constrained_delaunay_triangles as cdt
K=2048/500
F={'butterfly':dict(W=.30,n=(488,183),t=[(460,165),(440,135),(420,105),(390,72),(350,53),(300,47),(250,55),(200,78),(160,110),(130,140),(105,150)],b=[(460,200),(440,215),(420,235),(390,252),(350,265),(300,271),(250,268),(200,245),(160,215),(130,195),(105,190)],p=[(310,168),(340,172),(370,195),(370,215),(335,215)]),
'tang':dict(W=.36,n=(490,182),t=[(470,155),(440,120),(400,88),(360,76),(300,76),(250,84),(200,102),(150,137),(120,155)],b=[(470,198),(440,222),(400,242),(360,250),(300,252),(250,242),(200,220),(150,190),(120,175)],p=[(320,137),(345,143),(370,165),(383,190),(352,205),(325,180)]),
'parrot':dict(W=.55,n=(495,165),t=[(470,120),(430,92),(390,78),(350,74),(300,73),(250,79),(200,93),(150,111),(110,123),(85,128)],b=[(470,204),(440,214),(400,232),(350,244),(300,246),(250,240),(200,228),(150,205),(110,190),(85,180)],p=[(275,138),(320,142),(365,170),(375,190),(345,215),(310,210),(285,175)]),
'idol':dict(W=.27,n=(480,177),t=[(440,166),(420,142),(400,112),(370,78),(330,55),(280,60),(230,84),(200,115),(175,138),(155,145)],b=[(440,183),(410,200),(390,225),(360,248),(320,260),(280,260),(240,248),(200,213),(175,185),(155,165)],p=[(285,145),(320,152),(352,180),(350,198),(325,203),(298,185)]),
'clown':dict(W=.60,n=(490,165),t=[(470,130),(440,110),(400,94),(350,84),(300,84),(250,89),(200,97),(150,115),(125,127),(105,130)],b=[(470,190),(440,212),(400,227),(350,232),(300,234),(250,231),(200,220),(150,197),(125,192),(105,190)],p=[(300,175),(330,142),(365,150),(380,200),(370,222),(340,222),(305,205)])}
for name,f in F.items():
    im=cv2.imread(f'../c-{name}.png').astype('f4'); H,Wd=im.shape[:2]; e=np.concatenate([im[:20].reshape(-1,3),im[-20:].reshape(-1,3)]); bg=np.median(e,0)
    d=np.abs(im-bg).max(2); m=(d>20).astype('u1'); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),'u1')); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),'u1')); cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); C=max(cs,key=cv2.contourArea)
    if name=='clown':
        bp=np.zeros_like(m); cv2.fillPoly(bp,[(np.array([f['n']]+f['t']+f['b'][::-1])*K).astype(int)],1); m=cv2.morphologyEx(((np.ptp(im,axis=2)>45)|(im.max(2)<120)).astype('u1'),cv2.MORPH_CLOSE,np.ones((9,9),'u1'))|bp; m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9),'u1')); C=max(cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea)
    mm=np.zeros_like(m); cv2.drawContours(mm,[C],-1,1,-1); x0,x1=C[:,0,0].min(),C[:,0,0].max(); xt=x0 if name!='idol' else 72*K; L=1.26/(f['n'][0]*K-xt); yc=f['n'][1]*K if name=='idol' else (np.array(f['t'])[:,1].min()+np.array(f['b'])[:,1].max())/2*K
    core=cv2.erode(mm,np.ones((7,7),'u1')); wgt=cv2.GaussianBlur(core.astype('f4'),(0,0),1)
    # spread the fish's own colours outside its outline
    acc=im*core[...,None]; w=core.astype('f4'); out=im*core[...,None]; have=core>0
    for s in (3,8,24,80,250):
        a=cv2.GaussianBlur(acc,(0,0),s); ww=cv2.GaussianBlur(w,(0,0),s); ok=(ww>1e-3)&~have; out[ok]=(a/np.maximum(ww,1e-6)[...,None])[ok]; have|=ok
    cv2.imwrite(f'f-{name}.png',np.where(mm[...,None]>0,out,0)); ims=cv2.resize(out,(1024,680),interpolation=cv2.INTER_AREA).clip(0,255); from PIL import Image; Image.fromarray(ims[...,::-1].astype('u1')).save(f'../../../assets/fish-{name}.webp',quality=86,method=5)
    top=np.array([f['n']]+f['t'],'f8')*K; bot=np.array([f['n']]+f['b'],'f8')*K
    for lite in (0,1):
        V=[];U=[];N=[];T=[];I=[]
        def add(px,py,x,n,t): V.append([x,(yc-py)*L,.5-(f['n'][0]*K-px)*L]); U.append([px/Wd,py/H]); N.append(n); T.append(t); return len(V)-1
        xe=max(top[-1,0],bot[-1,0]); xn=f['n'][0]*K; R,S=(7,7) if lite else (11,10); u=np.linspace(0,1,R+1)**1.35; xs=xn-(xn-xe)*u; ty=np.interp(-xs,-top[:,0],top[:,1]); by=np.interp(-xs,-bot[:,0],bot[:,1]); hh=(by-ty)/2; cy=(by+ty)/2; hw=f['W']*hh.max()*(hh/hh.max())**.75*(1-.45*u**2); ids=[]
        for r in range(R+1):
            row=[]
            for s in range(S):
                a=2*np.pi*s/S; c,sn=np.cos(a),np.sin(a); row.append(add(xs[r],cy[r]-hh[r]*.985*sn,hw[r]*L*c,[c/max(hw[r],1),sn/max(hh[r],1),0],0))
            ids.append(row)
        for r in range(R):
            for s in range(S): a,b,c,d2=ids[r][s],ids[r][(s+1)%S],ids[r+1][s],ids[r+1][(s+1)%S]; I+=[[a,b,c],[b,d2,c]] if r else [[a,d2,c]]
        poly=Polygon(cv2.approxPolyDP(C,11 if lite else 7,True)[:,0]).buffer(-2.5); poly=max(poly.geoms,key=lambda g:g.area) if hasattr(poly,'geoms') else poly
        inner=Polygon(np.r_[np.c_[xs,cy-hh*.72],np.c_[xs,cy+hh*.72][::-1]]).buffer(0); fins=poly.difference(inner); n0=len(I); cuts=np.linspace(x0-1,xn+1,(4 if lite else 7)+1); key={}
        for q in range(len(cuts)-1):
            g=fins.intersection(box(cuts[q],-9,cuts[q+1],9999))
            for t in cdt(g).geoms if not g.is_empty else []:
                if t.area<3: continue
                tri=[]
                for p in list(t.exterior.coords)[:3]:
                    k=(round(p[0]),round(p[1])); 
                    if k not in key: key[k]=add(p[0],p[1],0,[1,.25,0],1)
                    tri.append(key[k])
                I.append(tri)
        P=np.array(f['p'])*K; base=P[P[:,0].argmax()]
        for sgn in (1,-1):
            i0=np.argmin(abs(xs-base[0])); yy=np.clip((cy[i0]-base[1])/hh[i0],-1,1); bx=hw[i0]*np.sqrt(1-yy*yy)*.95; o=[]
            for p in P: r=base[0]-p[0]; o.append(add(p[0],p[1],sgn*(bx+r*.62)*L,[sgn*.8,.4,.3],2))
            for j in range(len(P)): V[o[j]][2]+=r*0; 
            for j in range(1,len(P)-1): I.append([o[0],o[j],o[j+1]])
        V=np.array(V);N=np.array(N,'f8');N/=np.linalg.norm(N,axis=1)[:,None]; lim=1.0; assert abs(V).max()<lim,abs(V).max(); I=np.array(I)
        b=np.array([len(V),I.size],'<u4').tobytes()+np.round(np.c_[V,V[:,0]*0]*32767).astype('<i2').tobytes()+np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()+np.round(np.c_[N,V[:,0]*0]*127).astype('i1').tobytes()+np.round(np.c_[np.array(T)*63,np.zeros((len(V),3))]).astype('i1').tobytes()+I.astype('<u2').tobytes()
        open(f"../../../assets/fish-{name}{'-lite' if lite else ''}.dat",'wb').write(gzip.compress(b,9,mtime=0)); print(name,lite,len(V),len(I),'fins',len(I)-n0,V.min(0).round(2),V.max(0).round(2))
