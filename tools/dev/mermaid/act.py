# pose by numbers: mix the expression, turn and tilt the head, aim the eyes at the viewer, set the highlights
G={}
for n_,o in O.items():
    b0=get(o.data.vertices); G[n_]=(b0,{k.name:get(k.data)-b0 for k in o.data.shape_keys.key_blocks[1:]} if o.data.shape_keys else {})
    if o.data.shape_keys: o.shape_key_clear()
e0,ek=G['eyes']; HF=[tuple(q.vertices) for q in O['head'].data.polygons]
from mathutils import Matrix
cam=studio(RES,14); S_=bpy.context.scene; S_.render.film_transparent=True; S_.render.image_settings.color_mode='RGBA'
if WHO in('sun',):
    for q in bpy.data.lights: q.energy*=1.35
spk=mat('spark',(1,1,1),.2); q=spk.node_tree.nodes['Principled BSDF'].inputs; q['Emission Color'].default_value=(1,1,1,1); q['Emission Strength'].default_value=1.
def act(path,ex,yaw,roll,nod,frm,target,lens,aim=None):
    R=np.array((Matrix.Rotation(math.radians(yaw),3,'Z')@Matrix.Rotation(math.radians(roll),3,'Y')@Matrix.Rotation(math.radians(nod),3,'X'))); pv=np.array([0,.005,1.345]); inv=R.T
    def turn(p): w=sm(1.27,1.375,p[:,2])[:,None]; return p+((p-pv)@R.T+pv-p)*w
    ex=dict(ex); even=ex.pop('even',0)
    aim=np.array(aim if aim is not None else frm); ex=dict(ex)
    ctr=np.array([0,-.105,1.473]); g=inv@((aim-pv))+pv-ctr; g/=np.linalg.norm(g); want=np.array([g[0],g[2]]); r=.5*(e0[e0[:,0]>0][:,0].max()-e0[e0[:,0]>0][:,0].min())
    s_=np.where(e0[:,0]>0)[0]; fv=s_[np.argsort(e0[s_,1])[:20]]; m=np.array([(ek[k][fv].mean(0))[[0,2]]/r for k in('lookL','lookR','lookU','lookD')])
    ex['lookL' if m[0,0]*want[0]>0 else 'lookR']=want[0]/(m[0,0] if m[0,0]*want[0]>0 else m[1,0]); ex['lookU' if want[1]>0 else 'lookD']=want[1]/(m[2,1] if want[1]>0 else m[3,1]); print(path,{k:round(float(v),2) for k,v in ex.items()})
    now={}; out_=.055*r
    for n_,o in O.items():
        b0,k=G[n_]; p=b0.copy()
        for q,v in ex.items():
            if q in k: p=p+k[q]*v
        if n_=='eyes':       # each eye a touch outward, so she never looks cross-eyed
            for s in(1,-1): i=b0[:,0]*s>0; kk='lookL' if m[0,0]*s>0 else 'lookR'; p[i]+=k[kk][i]*abs(.034/m[0 if kk=='lookL' else 1,0])
        if n_=='head': HP=p
        if n_=='eyebrows' and even:     # settle the inner end, lift the outer one, and keep the brow lying on the skin
            T0=BVHTree.FromPolygons([tuple(q) for q in HP],HF); q0=p.copy(); a_=np.clip((np.abs(p[:,0])-.052)/.030,-1,1); p[:,2]+=even*(.0042*a_-.0006)
            for i in range(len(p)):
                h0,h1=[T0.ray_cast(Vector((q[0],-.4,q[2])),Vector((0,1,0)))[0] for q in(q0[i],p[i])]
                if h0 and h1: p[i,1]+=h1[1]-h0[1]
        now[n_]=turn(p); put(o.data.vertices,now[n_]); o.data.update()
    for o in [o for o in bpy.data.objects if o.name.startswith('spark')]: bpy.data.objects.remove(o)
    T_=BVHTree.FromPolygons([tuple(q) for q in now['eyes']],[tuple(q.vertices) for q in O['eyes'].data.polygons]); f_=np.array(frm,float)
    for s in(1,-1):
        v_=np.where(e0[:,0]*s>0)[0]; fv=v_[np.argsort(e0[v_,1])[:20]]; c=now['eyes'][fv].mean(0); d=c-f_; d/=np.linalg.norm(d); rt=np.cross(d,[0,0,1]); rt/=np.linalg.norm(rt); up=np.cross(rt,d)
        for dx,dz,rr in((-.0062,.0060,.0036),(.0058,-.0062,.0017)):
            t_=c+rt*dx+up*dz; q=T_.ray_cast(Vector(f_),Vector(t_-f_)); o=balls(f'spark{s}{dx}',[np.array(q[0])-d*.0006],rr,spk,12); O.pop(o.name,None); O.pop(f'spark{s}{dx}',None)
    shot(cam,path,target,frm,lens)
D='/tmp/mw/out/'; import os; os.makedirs(D,exist_ok=True)
X={'tide':(0,0),'coral':(dict(calm=1,browL=.30),dict(joy=.95,browL=.15)),'sun':(dict(calm=1.05,browR=.12),dict(joy=1.,browR=.15,browL=.15)),'moon':(dict(calm=.95,browR=.38),dict(happy=1.05,browR=.22))}[WHO]
A_={'tide':((0,0,0),(0,0,0)),'coral':((-7,5,1),(-10,-4,-2)),'sun':((-13,-5,0),(-7,4,-3)),'moon':((-5,-4,1),(-12,4,-1))}[WHO]
f_=(-.22,-1.45,1.50); t_=(0,-.03,1.425); fc=(-.16,-1.30,1.50); tc=(0,-.04,1.462)
if 'calm' in WHAT: act(D+WHO+'0.png',X[0],*A_[0],f_,t_,98)
if 'smile' in WHAT: act(D+WHO+'1.png',X[1],*A_[1],f_,t_,98)
SET=[('calm',dict(calm=1,browL=.30),(-7,5,1),None),('smile',dict(happy=1,even=1),(-9,-2,-1),None),('laugh',dict(laugh=.95,even=1),(-7,4,-5),None),('closed',dict(blink=1,happy=.6,even=.8),(-7,-4,3),None),
 ('surprise',dict(awe=.9,even=.7),(-8,0,-3),None),('sing',dict(sing=1,even=.8),(-12,-4,-5),(-.5,-1.6,1.68)),('glance',dict(calm=.5,happy=.5,even=.6,browR=.15),(-1,3,0),(-.62,-1.3,1.50)),('shy',dict(happy=.8,even=.9),(-5,-4,8),None)]
for i,(n0,ex,h_,aim) in enumerate(SET):
    if f'e{i}' in WHAT: act(f'{D}e{i}.png' if WHO=='coral' else f'{D}{WHO}-e{i}.png',ex,*h_,fc,tc,118,aim)
BOD=[((-1.5,-3.6,1.15),(0,.10,.90),84,(-10,4,0)),((-.75,-1.75,1.42),(0,-.02,1.33),92,(-14,-4,0)),((2.2,2.9,1.3),(0,.12,.88),80,(0,0,0))]
for i,(f1,t1,l1,h_) in enumerate(BOD):
    if f'b{i}' in WHAT: act(f'{D}b{i}.png' if WHO=='coral' else f'{D}{WHO}-b{i}.png',dict(happy=.95,even=1),*h_,f1,t1,l1,None if i<2 else (0,-3,1.5))
