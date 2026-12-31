# One light mesh for the game: her pieces thinned, one picture for all colours, expressions as small offsets.
import gzip,time; from PIL import Image; T0_=time.time(); NAME={'coral':'copper','sun':'sunset','moon':'pearl'}.get(WHO,WHO); OUT='/tmp/mw/game/'; import os; os.makedirs(OUT,exist_ok=True)
lum=lambda n:[k for k in n]
# ---- full-detail pieces: resting on the calm face the owner chose
def parts(o):
    b0=get(o.data.vertices); return b0,{k.name:get(k.data)-b0 for k in o.data.shape_keys.key_blocks[1:]} if o.data.shape_keys else {}
HF=[tuple(q.vertices) for q in O['head'].data.polygons]
def expr(n_,b0,K,ex,even,HP=None):
    p=b0.copy()
    for q,v in ex.items():
        if q in K: p=p+K[q]*v
    if n_=='eyebrows' and even:
        T0=BVHTree.FromPolygons([tuple(q) for q in HP],HF); q0=p.copy(); a_=np.clip((np.abs(p[:,0])-.052)/.030,-1,1); p[:,2]+=even*(.0042*a_-.0006)
        for i in range(len(p)):
            h0,h1=[T0.ray_cast(Vector((q[0],-.4,q[2])),Vector((0,1,0)))[0] for q in(q0[i],p[i])]
            if h0 and h1: p[i,1]+=h1[1]-h0[1]
    return p
CALM=dict(calm=.58,browL=.22,blink=.07); SM=os.environ.get('SMILE','teeth'); SMILES=dict(grin1=dict(grin1=1),grin2=dict(grin2=1),grin3=dict(grin3=1),small=dict(calm=.66,happy=.32,browL=.2,blink=.05),wide=dict(calm=.25,happy=.80,browL=.1),teeth=dict(calm=.05,happy=.15,joy=.90,browL=.1))
BAND=(.040,.014,-.002,.004,.006); WIDE=dict(grin1=.06,grin2=.06,grin3=.06,wide=.20,teeth=.14); FLAT=dict(grin1=0,grin2=0,grin3=0,wide=.0025,teeth=.002)
STATES=[('blink',dict(CALM,blink=1.08),0),('smile',SMILES[SM],0 if SM.startswith('grin') else .5),('still',CALM,0),('awe',dict(awe=.9),.7)]      # her mouth never opens; 'still' is a free slot
hb0,hk=parts(O['head']); HP={'calm':expr('head',hb0,hk,CALM,0)}; HP.update({s:expr('head',hb0,hk,e,0) for s,e,_ in STATES})
w_=sm(1.412,1.440,hb0[:,2])[:,None]; HP['awe']=HP['calm']+(HP['awe']-HP['calm'])*w_      # wide eyes and lifted brows only
_z=HP['smile']; _l0=1.393-c_['long']*.68
if SM!='small':      # wide rather than deep: the corners go out more than up
    _m=np.exp(-(_z[:,0]/.062)**4-((_z[:,2]-_l0)/.026)**2)*sm(-.06,-.10,_z[:,1]); _ax=np.abs(_z[:,0]); _z[:,0]*=1+WIDE[SM]*_m; _z[:,2]-=(FLAT[SM]*_m*np.clip(_ax/.035,0,1.3)**2)
_c=np.exp(-((_z[:,0]-.024)/.012)**2-((_z[:,2]-1.392)/.012)**2)*sm(-.09,-.115,_z[:,1]); _z[:,2]+=(0 if WHO!='coral' else .0016)*_c      # one corner a touch higher
e0,ek=parts(O['eyes']); r_=.5*(e0[e0[:,0]>0][:,0].max()-e0[e0[:,0]>0][:,0].min()); s_=np.where(e0[:,0]>0)[0]; fv=s_[np.argsort(e0[s_,1])[:20]]; mL=ek['lookL'][fv].mean(0)[0]/r_; mR=ek['lookR'][fv].mean(0)[0]/r_; mU=ek['lookU'][fv].mean(0)[2]/r_; mD=ek['lookD'][fv].mean(0)[2]/r_; print('gaze',mL,mR,mU,mD)
G_=.42; LX=.5*(ek['lookL']/mL+ek['lookR']/mR)*G_; LY=.5*(ek['lookU']/mU+ek['lookD']/mD)*G_      # +1: about 25 degrees to her left (+x), or up
FIT= os.environ.get('FIT','1')=='1'
if FIT:      # toward the front picture the owner liked
    import fit; H0=HP['calm'].copy(); ey_c=[]; MX=fit.CX
    for s in(1,-1): q=e0[e0[:,0]*s>0]; ey_c.append(((q.min(0)+q.max(0))/2,(q[:,0].max()-q[:,0].min())/2))
    A=fit.Fit(HP['smile'].copy(),HP['calm'].copy(),ey_c); SMF=A.ease(A.move(HP['smile']),HF)
    if fit.NEW2:      # an even smile: each side is the mean of both
        from scipy.spatial import cKDTree
        _d,_i=cKDTree(hb0).query(hb0*[-1,1,1],4); _w=1/(_d+1e-5)**2; _w/=_w.sum(1)[:,None]; _k=(sm(1.455,1.44,hb0[:,2])*sm(-.02,-.05,hb0[:,1])*sm(.004,.002,_d[:,0]))[:,None]; even=lambda v:v+(((v-hb0)[_i]*_w[...,None]).sum(1)*[-1,1,1]-(v-hb0))*.5*_k; SMF=even(SMF); HP['calm']=even(HP['calm'])
    for s in list(HP): HP[s]=SMF if s=='smile' else A.move(HP[s],None,.9)
    CU=HP['calm'].copy(); HP['calm']=fit.ease_mouth(fit.rest(HP['calm'],SMF),SMF); HP['still']=HP['calm']; HP['awe'][:]=HP['calm']+(HP['awe']-HP['calm'])*sm(1.440,1.450,HP['calm'][:,2])[:,None]
    bw=sm(1.440,1.446,HP['calm'][:,2])[:,None]; HP['blink']=HP['calm']+(HP['blink']-HP['calm'])*bw; TRV=fit.travel(HP['blink'],CU)
    dz=(HP['calm']-CU)[:,2]; ax=np.abs(CU[:,0]); lowr=(CU[:,2]<1.468)&(CU[:,2]>1.450)&(ax>.022)&(ax<.092)&(CU[:,1]<-.05); lift=np.array([dz[lowr&(np.abs(ax-a_)<.004)].max(initial=0) for a_ in ax]); up_=sm(.0,.12,TRV)[:,None]      # only the upper lid comes down, to where the lower one rests
    HP['blink']=HP['calm']*(1-up_)+(HP['blink']+np.stack([0*lift,0*lift,(lift+.0008)*TRV],1))*up_; print('raise',lift.max()); HP['blink'][:,1]-=(.0016 if WHO in('coral','tide') else .0032)*sm(.3,.8,TRV); print('lid corners',(TRV>.5).sum())
    DS=fit.soften(HP['calm'],HF,SMF); DC,DM=fit.corners(HP['calm'],HF,SMF),fit.corners(HP['smile'],HF,SMF); HP={s:v+DS+(DM if s=='smile' else DC) for s,v in HP.items()}
# thin pieces: Blender collapses edges on the resting face, then every corner looks up its offsets on the full one
def thin(o,verts,target,weight=None):
    me=o.data.copy(); q=bpy.data.objects.new('t_'+o.name,me); col.objects.link(q)
    if me.shape_keys: q.shape_key_clear()
    put(me.vertices,verts); me.update(); n0=sum(len(p.vertices)-2 for p in me.polygons)
    if n0>target*1.02:
        md=q.modifiers.new('d','DECIMATE'); md.ratio=target/n0; md.use_collapse_triangulate=True
        if weight is not None: g=q.vertex_groups.new(name='w'); [g.add([int(i)],float(w),'REPLACE') for i,w in enumerate(weight) if w>0]; md.vertex_group='w'; md.vertex_group_factor=1.5; md.invert_vertex_group=True
    bpy.context.view_layer.update(); return bpy.data.meshes.new_from_object(q.evaluated_get(bpy.context.evaluated_depsgraph_get()))
def vnorm(me): a=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('normal',a); return a.reshape(-1,3).astype(float)
from mathutils.interpolate import poly_3d_calc
PIECES=[]    # verts, normals, faces, face uv, tile, morph 4x, tags
def carry(p,src,polys,fields):      # value of each field at the closest point of the full surface
    B_=BVHTree.FromPolygons([tuple(q) for q in src],polys); out=[np.zeros((len(p),3)) for _ in fields]
    for i,q in enumerate(p):
        h_=B_.find_nearest(Vector(q)); f=polys[h_[2]]; w=poly_3d_calc([Vector(src[j]) for j in f],h_[0])
        for o_,fl in zip(out,fields): o_[i]=sum(fl[j]*w_ for j,w_ in zip(f,w))
    return out
LIDS={}
def piece(name,target,tile,swatch=None,weight=None,rest=None,morph=None,gloss=0,eye=0,uvf=None):
    o=O[name]; src=rest if rest is not None else get(o.data.vertices); me=thin(o,src,target,weight); v=get(me.vertices); polys=[tuple(q.vertices) for q in o.data.polygons]; full=o.data; tmp=full.copy(); 
    if morph is not None or len(v)!=len(src):
        t2=bpy.data.meshes.new('n'); t2.from_pydata([tuple(q) for q in src],[],polys); t2.update(); N0=vnorm(t2); NB=None
        if name=='head': put(t2.vertices,HP['blink']); t2.update(); NB=vnorm(t2)
        got=carry(v,src,polys,[N0]+(morph or [])+([NB] if name=='head' else [])); nn=got[0]; M=got[1:]
        if name=='head': lid_=sm(.004,.009,np.linalg.norm(M[0],axis=1))[:,None]; nn=nn*(1-lid_)+M.pop()*lid_; LIDS['w']=lid_[:,0]      # lids are folded away until they close: shade them for the closed eye
    else: nn=vnorm(me); M=[]
    nn/=np.maximum(np.linalg.norm(nn,axis=1),1e-6)[:,None]; M=M+[np.zeros_like(v)]*(4-len(M)); me.calc_loop_triangles(); L_=np.empty(len(me.loops)*2,np.float32); 
    if me.uv_layers: me.uv_layers[0].data.foreach_get('uv',L_)
    L_=L_.reshape(-1,2); F_=[];UVF=[]
    for t in me.loop_triangles: F_.append(tuple(t.vertices)); UVF.append([L_[i] for i in t.loops])
    F_=np.array(F_); UVF=np.array(UVF); mi=np.array([t.material_index for t in me.loop_triangles])
    if name=='head':      # thinning ignores seams in the picture: give each triangle its place back from the full head, one patch at a time
        fl_=[tuple(q.loop_indices) for q in o.data.polygons]; lu=np.empty(len(o.data.loops)*2,np.float32); o.data.uv_layers[0].data.foreach_get('uv',lu); lu=lu.reshape(-1,2).astype(float); par={}
        def root(a):
            while par.setdefault(a,a)!=a: par[a]=par[par[a]]; a=par[a]
            return a
        ky=[[ (vv,)+tuple(np.round(lu[l]*4096).astype(int)) for vv,l in zip(q,L)] for q,L in zip(polys,fl_)]
        for k_ in ky:
            for a in k_[1:]: par[root(a)]=root(k_[0])
        isl=[root(k_[0]) for k_ in ky]; ids={a:i for i,a in enumerate(sorted(set(isl)))}; isl=np.array([ids[a] for a in isl]); T_all=BVHTree.FromPolygons([tuple(q) for q in src],polys); T_i=[]
        for i in range(len(ids)): w_=np.where(isl==i)[0]; T_i.append((BVHTree.FromPolygons([tuple(q) for q in src],[polys[j] for j in w_]),w_))
        for k_,f in enumerate(F_):
            i=isl[T_all.find_nearest(Vector(v[f].mean(0)))[2]]; T_,w_=T_i[i]
            for c in range(3): h_=T_.find_nearest(Vector(v[f[c]])); j=w_[h_[2]]; ww=poly_3d_calc([Vector(src[a]) for a in polys[j]],h_[0]); UVF[k_,c]=sum(lu[l]*w for l,w in zip(fl_[j],ww))
        print('patches',len(ids))
    if name=='eyes':
        for s in(1,-1): i=v[:,0]*s>0; c=(v[i].min(0)+v[i].max(0))/2; r2=((v[i].max(0)-v[i].min(0))/2)**2; nn[i]=(v[i]-c)/r2; nn[i]/=np.linalg.norm(nn[i],axis=1)[:,None]
    if uvf is not None: UVF=uvf(v)[F_]
    if name in('locks','cap') or name.startswith('flower') and name!='flowerpearl' or name=='pendant': nn=-nn      # these were wound inside out
    PIECES.append(dict(name=name,v=v,n=nn,f=F_,uv=UVF,tile=tile,M=M,gloss=gloss,eye=eye,mi=mi)); print(name,len(F_),round(time.time()-T0_,1))
R0=HP['calm']; hx,hy,hz=R0.T; fr=sm(-.02,-.08,hy); wt=np.clip(.95*np.exp(-((np.abs(hx)-.047)/.036)**4-((hz-1.475)/.036)**4)*fr+.95*np.exp(-(hx/.045)**4-((hz-1.388)/.026)**4)*fr+.30*fr+.03,0,1)
piece('head',3900,'head',weight=wt,rest=R0,morph=[HP[s]-R0 for s,_,_ in STATES])
def moved(n_,target,tile,**k):
    b0,K=parts(O[n_])
    if n_=='tongue': b0=b0+[0,.010,-.006]; K={k:v+([0,.004,-.006] if k=='sing' else [0,0,0]) for k,v in K.items()}
    if FIT and n_=='gums_upper':
        tk=np.array([1.,1,1]); r=A.move(expr(n_,b0,K,CALM,0),None,.9,clear=False)*tk; piece(n_,target,tile,rest=r,morph=[A.move(expr(n_,b0,K,e,ev,HP[s]),None,1. if s=='smile' else .9,clear=False)*tk-r if s in('smile',) else r*0 for s,e,ev in STATES],**k); return
    r=expr(n_,b0,K,CALM,0); piece(n_,target,tile,rest=r,morph=[expr(n_,b0,K,e,ev,HP[s])-r+(np.array([0,-.0055,-.0012]) if n_=='eyelashes' and s=='blink' else np.array([0,-.0028,.0004]) if n_=='eyelashes' and s=='smile' else 0) for s,e,ev in STATES],**k)
if FIT and WHO!='coral':      # her own lashes, each held by the skin of the upper lid next to it
    b0,K=parts(O['eyelashes']); q=expr('eyelashes',b0,K,CALM,0); from scipy.spatial import cKDTree; front=np.where((H0[:,1]<-.05)&(H0[:,2]>1.44))[0]; dd,ii=cKDTree(H0[front]).query(q,8); ii=front[ii]; w=1/(dd+.0005)**2; w/=w.sum(1)[:,None]; hold=lambda D:(D[ii]*w[...,None]).sum(1)
    r=q+hold(HP['calm']-H0)+[0,-.0004,0]; e_=HP['blink'][TRV>.80]; ex=np.abs(e_[:,0]); cz,cy=np.polyfit(ex,e_[:,2],3),np.polyfit(ex,e_[:,1],3); rx=np.abs(r[:,0]).clip(ex.min(),ex.max()+.004); o_=(q-hold(H0))[:,2]; shut=np.stack([r[:,0],np.polyval(cy,rx)-(.0066 if WHO=='tide' else .0088),np.polyval(cz,rx)+.0020+.75*(o_-o_.mean()).clip(-.004,.006)],1); print('shut',ex.min(),ex.max(),np.ptp(o_)); piece('eyelashes',230,'lash',rest=r,morph=[shut-r if s=='blink' else hold(HP[s]-HP['calm']) for s,_,_ in STATES])
if not FIT: moved('eyebrows',190,'brow'); moved('eyelashes',230,'lash')
if SM.startswith('grin'):      # her own teeth, one by one: shaded at their sides and darker toward the corners of the mouth
    moved('gums_upper',620,'teeth'); q=PIECES[-1]; src,_=parts(O['gums_upper']); tid=np.empty(len(src),int); O['gums_upper'].data.attributes['tooth'].data.foreach_get('value',tid); from mathutils.kdtree import KDTree
    kd=KDTree(len(src)); [kd.insert(c,i) for i,c in enumerate(src)]; kd.balance(); rs=expr('gums_upper',src,_,CALM,0); kd=KDTree(len(src)); [kd.insert(c,i) for i,c in enumerate(rs)]; kd.balance(); ids=np.array([tid[kd.find(c)[1]] for c in q['v']]); uvv=np.zeros((len(ids),2)); xm=np.abs(rs[:,0]).max()
    for k in set(ids):
        i=ids==k; c=q['v'][i]; h=c[:,:2]-c[:,:2].mean(0); tan=np.array([-c[:,1].mean()-.085,c[:,0].mean()]); tan/=np.linalg.norm(tan); r_t=h@tan; uvv[i,0]=np.abs(r_t)/np.abs(r_t).max(); uvv[i,1]=np.abs(c[:,0].mean())/xm
    q['uv']=uvv[q['f']]
re=e0.copy()
for s in(1,-1): i=e0[:,0]*s>0; kk,mm=('lookL',mL) if mL*s>0 else('lookR',mR); re[i]+=ek[kk][i]*abs((.080 if FIT else .034)/mm)
keep_=lambda c:c.y<-.095
piece('eyes',620,'eyes',rest=re,morph=[np.tile([0,.0045 if fit.NEW2 else 0,0],(len(re),1)),LY*0,np.tile([0,.0075,0],(len(re),1))],eye=1,gloss=1)
if FIT: bp_=get(O['body_nomask'].data.vertices); i_=(bp_[:,2]>1.24)&(np.abs(bp_[:,0])<.09); bp_[i_]=A.move(bp_[i_],None,.9,clear=False); put(O['body_nomask'].data.vertices,bp_)      # her neck follows her jaw
piece('body_nomask',2700,'skin'); 
def topuv(v): return np.stack([np.abs(np.arctan2(v[:,0],-v[:,1]))/math.pi,np.clip((v[:,2]-.98)/.27,0,1)],1)
piece('top',420 if WHO=='coral' else 700,'silk',uvf=topuv)
if WHO not in('coral','moon'): _p=PIECES[-1]; _r=_p['v']*[1,1,0]-[0,-.02,0]; _p['v']=_p['v']+_r/np.maximum(np.linalg.norm(_r,axis=1),1e-6)[:,None]*.0055; _p['n']=.8*_r/np.maximum(np.linalg.norm(_r,axis=1),1e-6)[:,None]+.2*_p['n']; _p['n']/=np.linalg.norm(_p['n'],axis=1)[:,None]      # clear of the thinned body beneath
piece('cap',420,'cap'); piece('locks',9e9,'hair'); PIECES[-1]['t']=np.concatenate(LK); piece('tail',9e9,'tail')
for n_,o in O.items():
    if o.get('tile'): piece(n_,9e9,o['tile'])
    elif n_.startswith(('trim','belt','cufftrim','neck','flowerpearl')): piece(n_,9e9,'gold' if WHO in('tide','sun') and n_!='neck0' else 'pearl',gloss=.5)
    elif n_=='pendant': piece(n_,9e9,'gold',gloss=.5)
    elif n_.startswith('flower'): piece(n_,9e9,n_)
# ---- the picture
S_=bpy.context.scene; S_.render.engine='CYCLES'; S_.cycles.device='CPU'; S_.cycles.samples=4; S_.render.bake.use_pass_direct=S_.render.bake.use_pass_indirect=False; S_.render.bake.use_pass_color=True
def bake(o,size,shift=0):
    me=o.data
    if shift:      # a second set of places to paint into; her own skin picture is still read from the first
        l=me.uv_layers[0].data; q=np.empty(len(l)*2,np.float32); l.foreach_get('uv',q); q[::2]-=shift; l2=me.uv_layers.new(name='bk'); l2.data.foreach_set('uv',q); me.uv_layers[0].active_render=True; me.uv_layers.active=l2
    im=bpy.data.images.new('bake',size,size,float_buffer=True); im.colorspace_settings.name='Non-Color'
    for m in me.materials: t=m.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im; m.node_tree.nodes.active=t; b=[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0].inputs; b['Subsurface Weight'].default_value=0; b['Coat Weight'].default_value=0; b['Metallic'].default_value=0
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.bake(type='DIFFUSE',margin=12); a=np.empty(size*size*4,np.float32); im.pixels.foreach_get(a); return a.reshape(size,size,4)[::-1,:,:3]
hs_=PIECES[0]['uv'][...,0].min()//1; hd_=bake(O['head'],1024,hs_); ey_=bake(O['eyes'],512)
lin_=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
if FIT:
    pic=fit.rims(np.asarray(Image.open(fit.PICTURE).convert('RGB'))/255.); me=O['head'].data; lu=np.empty(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',lu); lu=lu.reshape(-1,2).astype(float); lu[:,0]-=hs_; t3=[];u3=[]
    for q in me.polygons:
        l_=list(q.loop_indices); v_=list(q.vertices)
        for k in range(1,len(v_)-1): t3.append((v_[0],v_[k],v_[k+1])); u3.append((lu[l_[0]],lu[l_[k]],lu[l_[k+1]]))
    t3=np.array(t3); vn=np.zeros_like(SMF); fn=np.cross(SMF[t3[:,1]]-SMF[t3[:,0]],SMF[t3[:,2]]-SMF[t3[:,0]]); [np.add.at(vn,t3[:,k],fn) for k in range(3)]; vn/=np.maximum(np.linalg.norm(vn,axis=1),1e-12)[:,None]
    hd_,tone=fit.shade(np.array(u3),SMF,t3,vn,1024,pic,TRV,fit.hairline(sm,C)); hd_=lin_(hd_)
    g=ey_.sum(2)<1.5; yy_,xx_=np.where(g&(np.hypot(*(np.mgrid[0:512,0:512]-np.array([[[278]],[[232]]])))<90)); cy,cx=(yy_.min()+yy_.max())/2,(xx_.min()+xx_.max())/2; n_i=int(max(np.ptp(yy_),np.ptp(xx_)))+2; ic_,ia_=fit.iris(n_i); y0_,x0_=int(round(cy-n_i/2)),int(round(cx-n_i/2)); q=ey_[y0_:y0_+n_i,x0_:x0_+n_i]; q[:]=q*(1-ia_[...,None])+lin_(ic_)*ia_[...,None]; EC,ER=((cx+.5)/512,1-(cy+.5)/512),n_i*1.1/512; EYE0=ey_.copy(); q=np.tile(np.median(ey_[(ey_.sum(2)>1.5)],0),(384,384,1)); ic_,ia_=fit.iris(175); q[105:280,105:280]=q[105:280,105:280]*(1-ia_[...,None])+lin_(ic_)*ia_[...,None]; ey_=q; print('iris',cx,cy,n_i,'tone',tone); print('baked',round(time.time()-T0_,1))
W_=1024; A_=np.zeros((W_,W_,3)); BOX={}
def fit(a,w,h): a=np.clip(srgb(np.clip(a,0,1)),0,1); return np.asarray(Image.fromarray((a*255).astype('uint8')).resize((w,h),Image.LANCZOS))/255.
def putt(name,a,x,y,w,h,pad=3): A_[y:y+h,x:x+w]=fit(np.pad(a,((0,0),(0,0),(0,0))),w,h); BOX[name]=(x+pad,y+pad,w-2*pad,h-2*pad)
putt('head',hd_,0,0,640,640,0); lin=ht[::-1] if 0 else ht; putt('hair',lin_(np.asarray(Image.open('/tmp/mw/hairpic.png'))/255.) if WHO=='coral' else lin,640,0,128,640); putt('tail',tex,768,0,256,640); putt('eyes',ey_,0,640,384,384,0)
TILE.setdefault('petal1',TILE['petal0'])
if 'fluke' in TILE: TILE.setdefault('fin',TILE['fluke'][:,::3]); putt('fluke',TILE['fluke'],384,896,384,128)
for i,k in enumerate(('petal0','petal1','fin')): putt(k,TILE[k],384+128*i,640,128,128)
aa,zz_=np.meshgrid(np.linspace(0,math.pi,64),np.linspace(1.25,.98,64)); fo=np.sin(zz_*95+aa*7+.6*np.sin(aa*3))*.5+.5; tn=sm(1.05,1.25,zz_)[...,None]; putt('silk',(C0*(1-tn)+C1*tn)*(.72+.38*fo[...,None]),768,640,128,128)
hv=PIECES[0]; nk_=hv['uv'].reshape(-1,2)[(hv['v'][hv['f'].ravel()][:,2]<1.36)]; px=((nk_-[hs_,0])*1024).astype(int).clip(0,1023); sk_=hd_[1023-px[:,1],px[:,0]]; sk_=sk_[sk_.sum(1)>.2]; skin=np.median(sk_,0); skin=lin_(tone) if FIT else skin; print('skin',skin,'spread',hd_[1023-px[:,1],px[:,0]].std(0))
SW=dict(skin=skin,mouth=(.30,.085,.07) if FIT else (.10,.018,.02),brow=c_['brow'],lash=(.014,.008,.009),cap=np.array(c_['hair'][0])*.5+np.array(c_['hair'][1])*.5,gum=(.62,.22,.20),tongue=(.55,.16,.15),pearl=(.88,.84,.78),gold=gold_,flower0=(.93,.70,.50),flower1=(.98,.90,.78))
for i,(k,c) in enumerate(SW.items()): putt(k,np.ones((4,4,3))*np.array(c),384+48*(i%6),800+48*(i//6),48,48,20)
tu,tv=np.meshgrid(np.linspace(0,1,96),np.linspace(1,0,96)); putt('teeth',((np.array([.80,.72,.62]) if FIT else np.array([.95,.90,.83]))*(1-(.12 if WHO in('sun','moon') else .38)*sm(.72,1.,tu)-.45*sm(.35,1.,tv)*(1-.38*sm(.72,1.,tu)))[...,None]),896,640,128,128)
Image.fromarray((A_*255+.5).astype('uint8')).save(OUT+'atlas.png'); Image.fromarray((A_*255+.5).astype('uint8')).save(OUT+f'mermaid-{NAME}.webp',quality=88,method=5)
# ---- join, shade the hollows, bend into her swimming pose
V_=[];N_=[];U_=[];M_=[[],[],[],[]];RNG=[];TG=[];EX=[];I_=[]; base=0
for p in PIECES:
    f=p['f'].ravel(); uv=p['uv'].reshape(-1,2).copy()
    if p['name']=='head': uv[:,0]-=hs_
    tile=np.array([p['tile']]*len(f),object)
    if p['name']=='head':      # the inside of her mouth, closed at rest, is dark
        hv_=p['v']; TB_=BVHTree.FromPolygons([tuple(q) for q in hv_],[tuple(int(i) for i in q) for q in p['f']]); inn=np.zeros(len(hv_),bool)
        for i in np.where((np.abs(hv_[:,0])<.045)&(np.abs(hv_[:,2]-1.392)<.024)&(hv_[:,1]<0))[0]: h_=TB_.ray_cast(Vector(hv_[i]+[0,-.0025,0]),Vector((0,-1,0)),.15); inn[i]=SM.startswith('grin') and h_[0] is not None and hv_[i,1]>-.130 and hv_[i,1]<-.075 and abs(hv_[i,0])<.040
        
        if FIT:
            M1=p['M'][1]; sv=hv_+M1; TS=BVHTree.FromPolygons([tuple(q) for q in sv],[tuple(int(i) for i in q) for q in p['f']]); n2=np.zeros_like(sv); fa=np.cross(sv[p['f'][:,1]]-sv[p['f'][:,0]],sv[p['f'][:,2]]-sv[p['f'][:,0]]); fc_=sv[p['f']].mean(1); fa/=np.maximum(np.linalg.norm(fa,axis=1),1e-12)[:,None]; box_=(np.abs(fc_[:,0])<MX+(.003 if WHO!='coral' else -.002))&(np.abs(fc_[:,2]-1.379)<.0265)&(fc_[:,1]<-.03); fd=np.zeros(len(fc_),bool); sgn=np.sign(np.median(fa[(np.abs(fc_[:,0])<.03)&(fc_[:,2]>1.52)&(fc_[:,1]<-.05)][:,1]))
            for i in np.where(box_)[0]: h_=TS.ray_cast(Vector(fc_[i]+[0,-.0006,0]),Vector((0,-1,0)),.2); fd[i]=h_[0] is not None or fa[i,1]*sgn<.05
            ff=np.where(fd)[0]
        dark_=(inn[p['f']].sum(1)>=2) if not FIT else fd; tile=np.where(np.repeat(dark_,3),'mouth',tile); uv[np.repeat(dark_,3)]=.5; print('mouth triangles',dark_.sum(),'front y',hv_[np.abs(hv_[:,2]-1.392)<.01][:,1].min())
    if p['tile'] in SW: uv[:]=.5
    if p['tile']=='eyes' and FIT:
        d_=np.hypot(*((uv-EC)/ER).T); far=(d_>1.5)&(EYE0[((1-uv[:,1])*512).astype(int).clip(0,511),(uv[:,0]*512).astype(int).clip(0,511)].sum(1)<.3); print('pupil corners',far.sum(),'edge',np.sort(d_)[:5].round(2)); far|=d_<.2      # her eyeballs never move, so they can't push through her lids: each corner stores where it lies on the ball, and the game paints the iris where she looks
        ev=p['v'][f]; EU=np.zeros_like(uv)
        for s in(1,-1):
            i_=ev[:,0]*s>0; q=ev[i_]; k_=np.linalg.lstsq(np.c_[2*q,np.ones(len(q))],(q**2).sum(1),rcond=None)[0]; cc=k_[:3]; dn=q-cc; R_=np.linalg.norm(dn,axis=1); dn/=R_[:,None]; ring=(~far[i_])&(d_[i_]<1.0); ax_=dn[ring].mean(0); ax_/=np.linalg.norm(ax_); an=np.arccos(np.clip(dn@ax_,-1,1)); print('eye',s,'centre',cc.round(4),'radius',R_.min().round(4),R_.max().round(4),'axis',ax_.round(3),'iris angle',np.median(an[ring]/d_[i_][ring])*.456)
            rt=np.cross([0,0,1.],ax_)*1.; rt/=np.linalg.norm(rt); rt*=np.sign(rt[0]); up=np.cross(ax_,rt); up*=np.sign(up[2]); EU[i_]=np.c_[dn@rt,dn@up]*.5+.5
    raw=uv.copy()
    if p['tile'] in TILE: uv[:,1]=1-uv[:,1]
    bx=np.array([BOX[k] for k in tile],float); U2=np.stack([(bx[:,0]+uv[:,0]*bx[:,2])/W_,(bx[:,1]+(1-uv[:,1])*bx[:,3])/W_],1)
    if p['tile']=='eyes' and FIT: U2=EU
    key=np.c_[f,np.round(U2*8192)].astype(int); u,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); vi=f[first]; v=p['v'][vi]; nm=p['name']
    tg=np.zeros((len(vi),4)); ax=np.abs(v[:,0])
    if nm=='body_nomask' or nm.startswith('cuff'): tg[:,0]=np.sign(v[:,0])*np.clip((ax-.13)/.45,0,1)
    if nm=='head': HV=vi
    if nm=='locks': LV=vi; tg[:,1]=sm(.40,1.,p['t'][vi])
    if nm=='tail': tg[:,2]=sm(1.03,.80,v[:,2])
    if nm.startswith(('fluke','hip')): tg[:,2]=1
    RNG.append((nm,base,base+len(vi))); V_.append(v);N_.append(p['n'][vi]);U_.append(U2[first]);TG.append(tg);EX.append(np.tile([0,p['eye'],0.,p['gloss']],(len(vi),1)).astype(float)); EX[-1][:,2]=(.25+.55*raw[first,1]) if nm.startswith(('fluke','hip')) else 0; I_.append(inv.ravel()+base); base+=len(vi)
    for a,m in zip(M_,p['M']): a.append(m[vi])
V_,N_,U_,TG,EX,I_=[np.concatenate(a) for a in(V_,N_,U_,TG,EX,I_)]; M_=[np.concatenate(a) for a in M_]
al=BVHTree.FromPolygons([tuple(q) for q in V_],[tuple(int(i) for i in q) for q in I_.reshape(-1,3)]); dirs=[]; 
for i in range(28): z_=1-2*(i+.5)/28; a=i*2.39996; dirs.append((math.sqrt(1-z_*z_)*math.cos(a),math.sqrt(1-z_*z_)*math.sin(a),z_))
D_=np.array(dirs); ao=np.ones(len(V_))
for i in range(len(V_)):
    c=D_@N_[i]; o_=Vector(V_[i]+N_[i]*.0035); hit=tot=0.
    for d,w in zip(D_,c):
        if w<=.05: continue
        tot+=w; q=al.ray_cast(o_,Vector(d),.13); hit+=w*(1-q[3]/.13)**1.4 if q[0] else 0
    ao[i]=1-hit/max(tot,1e-6)
ao=np.where(EX[:,1]>0,.95,ao)
for nm_,a_,b_ in RNG:
    if nm_=='head': L__=LIDS['w'][HV]; ao[a_:b_]=np.maximum(ao[a_:b_],.72*L__)
    if nm_=='head' and FIT: q=V_[a_:b_]; ao[a_:b_]=np.maximum(ao[a_:b_],.86*np.exp(-((np.abs(q[:,0])-MX-.007)/.022)**4-((q[:,2]-1.402)/.022)**4)*(q[:,1]<-.06))      # no dark fold beside her mouth
    if nm_=='band': ao[a_:b_]=1.
    if nm_=='gums_upper': ao[a_:b_]=.80 if FIT else .95
    if nm_=='tongue': ao[a_:b_]=.45; EX[:,0]=ao; [print('ao',nm_,round(float(ao[a_:b_].mean()),2)) for nm_,a_,b_ in RNG]; print('hollows',round(time.time()-T0_,1),ao.min(),ao.mean())
def bend(p,vecs,ang,wgt,pv):
    a=-math.radians(ang)*wgt; c,s=np.cos(a),np.sin(a); rot=lambda q:np.stack([q[:,0],q[:,1]*c-q[:,2]*s,q[:,1]*s+q[:,2]*c],1); return rot(p-pv)+pv,[rot(q) for q in vecs]
wn=sm(1.295,1.390,V_[:,2]-.55*V_[:,1]); wt_=sm(1.0,1.26,V_[:,2]); TG[:,3]=wn
for nm_,a_,b_ in RNG:
    if nm_=='locks': tl=PIECES[[p['name'] for p in PIECES].index('locks')]['t'][LV]; wn[a_:b_]=1; wt_[a_:b_]=1; TG[a_:b_,3]=1-.8*sm(.40,1,tl)
if not os.environ.get('STAND'):
    V_,(N_,*M_)=bend(V_,[N_]+M_,62,wn,np.array([0,.0,1.335])); V_,(N_,*M_)=bend(V_,[N_]+M_,20,wt_,np.array([0,-.01,1.10]))
for nm_,a_,b_ in RNG:
    if nm_=='locks' and c_['style']not in('flow','sleek','tail','curls2'): s_=sm(.30,1,PIECES[[p['name'] for p in PIECES].index('locks')]['t'][LV]); q=V_[a_:b_]; q[:,2]-=.17*s_; q[:,1]-=(q[:,1]-.13)*.45*s_*(q[:,1]>.13); q[:,0]*=1-.12*s_      # in the water her hair streams back along her
V_=V_-np.array([0,0,.95]); print('EYES',V_[np.array([len(PIECES)]) if 0 else np.where(EX[:,1]>0)[0]].mean(0).round(3)); LIM=1.5; print('box',V_.min(0).round(3),V_.max(0).round(3),'offsets',[float(np.abs(m).max().round(4)) for m in M_])
# order for the headset's vertex cache is left to the order of the pieces
i8=lambda a:np.round(np.clip(a,-1,1)*127).astype('i1').tobytes(); MS=.06; n_=len(V_); assert n_<65536
b=np.array([n_,len(I_)],'<u4').tobytes()+np.round(np.clip(np.c_[V_,np.zeros(n_)]/LIM,-1,1)*32767).astype('<i2').tobytes()+np.round(np.clip(U_,0,1)*65535).astype('<u2').tobytes()+i8(np.c_[N_,np.zeros(n_)])+i8(TG)
for k in range(4): b+=i8(np.c_[M_[k]/MS,EX[:,k]])
b+=I_.astype('<u2').tobytes(); g=gzip.compress(b,9,mtime=0); open(OUT+f'mermaid-{NAME}.dat','wb').write(g); print('GAME corners',n_,'triangles',len(I_)//3,'KB',len(g)//1024,os.path.getsize(OUT+f'mermaid-{NAME}.webp')//1024)
