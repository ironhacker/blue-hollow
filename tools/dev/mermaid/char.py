import sys,os
exec(open('/tmp/mw/common.py').read())
from mathutils.bvhtree import BVHTree
WHO=sys.argv[1]; RES=int(sys.argv[2]); WHAT=sys.argv[3].split(',')
CH=dict(
 coral=dict(jaw=.075,chin=-.001,chinw=-.10,long=-.002,nose=.30,tip=.004,lips=.34,mouth=.22,eye=.20,tilt=.04,round=.0,skin=(1.46,1.09,.99),lip=(.12,.52,.44),blush=.95,freck=.34,hue=.38,esat=.85,eval=.95,iris=.93,browh=.46,
   hair=((.062,.013,.006),(.37,.082,.026),(.82,.33,.13)),brow=(.27,.095,.04),style=os.environ.get('HAIR','wavy')),
 tide=dict(jaw=.075,chin=-.001,chinw=-.10,long=-.002,nose=.30,tip=.004,lips=.34,mouth=.22,eye=.20,tilt=.04,round=.0,skin=(1.08,.735,.555),lip=(.02,.36,.27),blush=.70,freck=.0,hue=.53,esat=.95,eval=1.12,iris=.93,browh=.46,
   hair=((.006,.004,.004),(.036,.024,.021),(.20,.135,.11)),brow=(.040,.022,.016),style='sleek'),
 sun=dict(jaw=.075,chin=-.001,chinw=-.10,long=-.002,nose=.12,tip=.004,lips=.20,mouth=.22,eye=.20,tilt=.04,round=.0,iris=.93,browh=.46,skin=(.62,.365,.255),lip=(.02,.38,.30),blush=.7,freck=.0,hue=.035,esat=.95,eval=.92,
   hair=((.016,.008,.006),(.080,.040,.026),(.29,.150,.088)),brow=(.012,.008,.008),style='curls2'),
 moon=dict(jaw=.075,chin=-.001,chinw=-.10,long=-.002,nose=.36,tip=.004,lips=.34,mouth=.22,eye=.20,tilt=.04,round=.0,iris=.93,browh=.46,skin=(1.02,.80,.66),lip=(.05,.45,.28),blush=.8,freck=.0,hue=.70,esat=.8,
   hair=((.22,.125,.050),(.60,.41,.19),(1.0,.86,.56)),brow=(.20,.12,.06),style='tail'))[WHO]
rng=np.random.default_rng(7); LITE=WHAT==['export']; TILE={}
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load('/tmp/mw/base3.blend') as (a,b): b.objects=a.objects
O={o.name:o for o in b.objects if o.type=='MESH' and not o.name.startswith(('GEO','WGT'))}
col=bpy.context.scene.collection
for o in O.values(): col.objects.link(o)
c_=CH; EYE=np.array([.0455,-.105,1.473])
def still(p):      # shape of the face, measured on the resting face, carried along by every expression
    q=p.copy(); x,y,z=p.T; ox,oy,oz=x.copy(),y.copy(),z.copy(); face=sm(.03,-.04,y); x,y,z=x.copy(),y.copy(),z.copy()
    j=sm(1.450,1.375,oz)*sm(1.325,1.36,oz); x*=1-c_['jaw']*j
    ch=np.exp(-((oz-1.352)/.022)**2)*face; z-=c_['chin']*ch; x*=1-c_.get('chinw',.05)*ch
    ro=np.exp(-((oz-1.415)/.030)**2)*face; x*=1+c_['round']*ro
    z-=c_['long']*sm(1.455,1.36,oz)*sm(1.325,1.36,oz)
    n=np.exp(-(ox/.030)**2-((oz-1.432)/.026)**2)*sm(-.112,-.138,oy); x*=1-c_['nose']*n; y+=.010*n*c_['nose']/.4; z+=c_['tip']*n
    br=np.exp(-(ox/.016)**2-((oz-1.462)/.022)**2)*face; y+=.002*br
    l=np.exp(-(ox/.040)**4-((oz-1.393)/.019)**4)*sm(-.10,-.122,oy); z-=(oz-1.393)*c_['lips']*l; y+=.0045*l*c_['lips']/.3
    m=np.exp(-(ox/.055)**4-((oz-1.393)/.030)**2)*face; x*=1-c_['mouth']*m
    k=np.exp(-((np.abs(ox)-.070)/.024)**2-((oz-1.428)/.022)**2)*face; y-=.004*k
    e=sm(.108,.135,np.abs(ox))*sm(-.07,-.02,oy); x*=1-.12*e
    return np.stack([x,y,z],1)-q
def eyes(p):
    p=p.copy(); x,y,z=p.T; x,y,z=x.copy(),y.copy(),z.copy()
    for s in(1,-1):
        c=EYE*[s,1,1]; dx,dz=x-c[0],z-c[2]; g=np.exp(-(dx/.060)**2-(dz/.056)**2)*sm(-.03,-.07,y); x=x+dx*g*c_['eye']-s*.0015*g; z=z+dz*g*c_['eye']*1.12+dx*s*g*c_['tilt']
    return np.stack([x,y,z],1)
FACE=['head','eyes','eyebrows','eyelashes','gums_upper','tongue']
for n in('eye_cornea','gums_lower','hair_main','hair_strand'): bpy.data.objects.remove(O.pop(n))
for n in FACE:
    o=O[n]; me=o.data; base=get(me.vertices); ks=me.shape_keys.key_blocks if me.shape_keys else []; D=still(base) if n not in('eyes','eyelashes') else 0
    def f(p,name=''):
        p=p.copy()
        if n=='eyebrows':   # a finer brow that tapers at both ends and arches
            for s in(1,-1):
                i=base[:,0]*s>0; ax=np.abs(base[i,0]); c=np.polyfit(ax,base[i,2],2); r=(ax-.0245)/(ax.max()-.0245); r=np.clip(r,0,1); pr=c_.get('browh',.80)*np.clip(r/.22,0.05,1)**.6*np.clip((1-r)/.75,.03,1)**.7; off=base[i,2]-np.polyval(c,ax); q=p[i]; q[:,1]-=.0012; q[:,2]+=-off*(1-pr)+.004*np.sin(math.pi*np.clip(r*.85,0,1))+c_.get('browup',.003); p[i]=q
        if n=='eyelashes' and name=='blink':
            for s in(1,-1):
                i=base[:,0]*s>0; q=p[i]; ax=np.abs(q[:,0]); c=np.polyfit(ax,q[:,2],3); m=np.polyval(c,ax); q[:,2]=m+(q[:,2]-m)*.4-.002; q[:,1]-=.005; p[i]=q
        p=eyes(p+D)
        if n in('gums_upper','tongue'): p[:,0]*=.90 if not name.startswith('grin') else 1.; p[:,1]+=.003; p[:,2]+=(.0010 if name in('joy','laugh') else -.001)*(n=='gums_upper')
        return p
    K={k.name:f(get(k.data),k.name) for k in ks}; B0=f(base)
    if n=='head':     # smooth the pouch under the eye in every expression
        ed=np.empty(len(me.edges)*2,int); me.edges.foreach_get('vertices',ed); ed=ed.reshape(-1,2); dg=np.bincount(ed.ravel(),minlength=len(base))[:,None]
        w=(np.exp(-((np.abs(base[:,0])-.045)/.030)**4-((base[:,2]-1.431)/.015)**4)*sm(-.05,-.08,base[:,1]))[:,None]
        for q in [B0]+list(K.values()):
            for _ in range(34): a=np.zeros_like(q); np.add.at(a,ed[:,0],q[ed[:,1]]); np.add.at(a,ed[:,1],q[ed[:,0]]); q+=(a/dg-q)*w*.6
    for k in ks: put(k.data,K[k.name]); k.value=0
    put(me.vertices,B0); o['n']=n
keep(O['eyebrows'],lambda c:abs(c.x)>.0235)
l=O['eyes'].data.uv_layers[0].data; q=np.empty(len(l)*2,np.float32); l.foreach_get('uv',q); q=q.reshape(-1,2); ic=np.array([.4535,.4570]); dd=np.linalg.norm(q-ic,axis=1)[:,None]; q=np.where(dd<.3,ic+(q-ic)/c_.get('iris',1.20),q); l.foreach_set('uv',q.astype(np.float32).ravel())
# skin
SK=np.array(c_['skin']); h=O['head']; p=get(h.data.vertices); x,y,z=p.T; t=np.ones((len(p),3)); fr=sm(-.03,-.07,y); Lz=c_['long']*.68
bl=np.exp(-((np.abs(x)-.066)/.026)**2-((z-1.424)/.021)**2)*fr*c_['blush']; t*=1-bl[:,None]*np.array([-.06,.20,.14])
no=np.exp(-(x/.020)**2-((z-1.432)/.016)**2)*fr*c_['blush']; t*=1-no[:,None]*np.array([-.03,.10,.07])
b0=get(b.objects[0].data.vertices) if 0 else None
zl=1.393-Lz; li=np.exp(-(x/(.034*(1-c_['mouth']*.6)))**8-((z-zl)/np.where(z>zl,.0088*(1-c_['lips']*.6),.0122*(1-c_['lips']*.5)))**8)*sm(-.110,-.122,y); t*=1-li[:,None]*np.array(c_['lip'])
sh=np.exp(-((np.abs(x)-.046)/.034)**2-((z-1.503)/.017)**2)*fr; t*=1+sh[:,None]*np.array([.16,.24,.26])
color(h,'tint',t*SK,alpha=1-np.clip(np.exp(-((np.abs(x)-.048)/.034)**2-((z-1.432)/.018)**2)+no*.8,0,1)*fr*(c_['freck']>0)); color(O['body_nomask'],'tint',np.ones((len(O['body_nomask'].data.vertices),3))*SK)
for n in('head','body_nomask'):
    for i,m in enumerate(O[n].data.materials): O[n].data.materials[i]=skinmat(m,n=='head')
for o in O.values():
    for q in o.data.polygons: q.use_smooth=True
def setmat(o,m): o.data.materials.clear(); o.data.materials.append(m)
em=mat('eye',rough=.7,img=bpy.data.images.load('/tmp/mw/maps/TEX-rain_eyes_diffuse.png')); q=em.node_tree; bs=q.nodes['Principled BSDF']; im=[n for n in q.nodes if n.type=='TEX_IMAGE'][0]; hs=q.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Hue'].default_value=c_['hue']; hs.inputs['Saturation'].default_value=c_['esat']; hs.inputs['Value'].default_value=c_.get('eval',1.12); q.links.new(im.outputs[0],hs.inputs['Color']); ml=q.nodes.new('ShaderNodeMix'); ml.data_type='RGBA'; ml.blend_type='DARKEN'; ml.inputs[0].default_value=1; ml.inputs[7].default_value=(.80,.79,.78,1); q.links.new(hs.outputs[0],ml.inputs[6]); q.links.new(ml.outputs[2],bs.inputs['Base Color']); q.links.new(ml.outputs[2],bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value=.20
setmat(O['eyes'],em); setmat(O['eyebrows'],mat('brow',c_['brow'],.7)); setmat(O['eyelashes'],mat('lash',(.014,.008,.009),.6))
ms=O['gums_upper'].data.materials; ms[0]=mat('gum',(.62,.22,.20),.35); ms[1]=mat('teeth',(.93,.90,.85),.2); bs=ms[1].node_tree.nodes['Principled BSDF']; bs.inputs['Emission Color'].default_value=(1,.97,.92,1); bs.inputs['Emission Strength'].default_value=.38
if LITE:      # her own separate teeth, without the gums
    bm=bmesh.new(); bm.from_mesh(O['gums_upper'].data); bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==0],context='FACES'); bm.verts.ensure_lookup_table(); lay=bm.verts.layers.int.new('tooth'); seen=set(); nt=0
    for v0 in bm.verts:
        if v0.index in seen: continue
        st_=[v0]; seen.add(v0.index); nt+=1
        while st_:
            q=st_.pop(); q[lay]=nt
            for e in q.link_edges:
                w=e.other_vert(q)
                if w.index not in seen: seen.add(w.index); st_.append(w)
    bm.to_mesh(O['gums_upper'].data); bm.free(); print('TEETH',nt,len(O['gums_upper'].data.vertices),sum(len(q.vertices)-2 for q in O['gums_upper'].data.polygons))
else: keep(O['gums_upper'],lambda c:c.y<-.108)
# neck join
hb=BVHTree.FromPolygons([tuple(q) for q in get(h.data.vertices)],[tuple(q.vertices) for q in h.data.polygons]); C=np.array([0,-.012,1.50])
keep(O['body_nomask'],lambda c:c.z>.99 or abs(c.x)>.19)
bm=bmesh.new(); bm.from_mesh(O['body_nomask'].data); ed_=[e for e in bm.edges if e.is_boundary and all(q.co.z>1.24 and abs(q.co.x)<.09 for q in e.verts)]
for q in [q for q in bmesh.ops.extrude_edge_only(bm,edges=ed_)['geom'] if isinstance(q,bmesh.types.BMVert)]: q.co=q.co+Vector((0,0,.034 if LITE else .010)); n_=hb.find_nearest(q.co); q.co=n_[0]-n_[1]*(.011 if LITE else .0005)
bm.normal_update(); bm.to_mesh(O['body_nomask'].data); bm.free()
exec(open('/tmp/mw/hair.py').read()); exec(open('/tmp/mw/outfit.py').read().replace('NA=241','NA=241\nif LITE: exec(open("/tmp/mw/coarse.py").read())'))
if 1: exec(open('/tmp/mw/tail.py').read().replace('n,k=90,48','n,k=(24,14) if LITE else (90,48)'))
bpy.context.view_layer.update()
print({n_:sum(len(q.vertices)-2 for q in o.data.polygons) for n_,o in O.items()})
exec(open('/tmp/mw/export.py' if LITE else '/tmp/mw/act.py').read())
