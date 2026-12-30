import sys;sys.path.insert(0,'/tmp/mw')
from lib import *
import numpy as np, math, random
rng=np.random.default_rng(4)
sm=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def get(d): a=np.empty(len(d)*3,np.float32); d.foreach_get('co',a); return a.reshape(-1,3).astype(float)
def put(d,a): d.foreach_set('co',a.astype(np.float32).ravel())
import bmesh
def keep(o,fn):
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[q for q in bm.verts if not fn(q.co)],context='VERTS'); bm.to_mesh(o.data); bm.free()
def mat(name,color=(1,1,1),rough=.5,sss=0,metal=0,coat=0,alpha=1,sheen=0,img=None,bump=None,emit=0,attr=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; I=b.inputs; I['Base Color'].default_value=(*color,1); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['Coat Weight'].default_value=coat; I['Alpha'].default_value=alpha; I['Sheen Weight'].default_value=sheen
    I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.012,.005,.003); I['Subsurface Scale'].default_value=1
    if attr: a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name=attr; t.links.new(a.outputs[0],I['Base Color']); 
    if attr and alpha<1: t.links.new(a.outputs[1],I['Alpha'])
    if img is not None:
        a=t.nodes.new('ShaderNodeTexImage'); a.image=img; t.links.new(a.outputs[0],I['Base Color'])
    if bump is not None:
        a=t.nodes.new('ShaderNodeTexImage'); a.image=bump; bump.colorspace_settings.name='Non-Color'; q=t.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value=.5; q.inputs['Distance'].default_value=.004; t.links.new(a.outputs[0],q.inputs['Height']); t.links.new(q.outputs[0],I['Normal'])
    return m
def image(name,a,data=False):
    h,w=a.shape[:2]; im=bpy.data.images.new(name,w,h); q=np.ones((h,w,4),np.float32); q[...,:3]=a if a.ndim==3 else a[...,None]; im.pixels.foreach_set(q[::-1].ravel()); im.pack(); return im
# skin: Rain's own painted skin, lighter and rosier; freckles, blush and lips are painted on by place
def skinmat(m,head):
    m=m.copy(); t=m.node_tree; b=[n for n in t.nodes if n.type=='BSDF_PRINCIPLED'][0]; tex=[n for n in t.nodes if n.type=='TEX_IMAGE' and 'diffuse' in n.image.name][0]
    for l in list(b.inputs['Base Color'].links): t.links.remove(l)
    c=t.nodes.new('ShaderNodeMix'); c.data_type='RGBA'; c.blend_type='MULTIPLY'; c.inputs[0].default_value=1; g=t.nodes.new('ShaderNodeGamma'); g.inputs[1].default_value=.55; h=t.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=1.0; h.inputs['Value'].default_value=1.12
    a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name='tint'; t.links.new(tex.outputs[0],g.inputs[0]); t.links.new(g.outputs[0],h.inputs['Color']); t.links.new(h.outputs[0],c.inputs[6]); t.links.new(a.outputs[0],c.inputs[7]); t.links.new(c.outputs[2],b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Radius'].default_value=(.02,.008,.005); b.inputs['Subsurface Scale'].default_value=.6
    for l in list(b.inputs['Roughness'].links): t.links.remove(l)
    if head:
        co=t.nodes.new('ShaderNodeTexCoord'); vo=t.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=150; vo.inputs['Randomness'].default_value=1; rp=t.nodes.new('ShaderNodeMapRange'); rp.inputs[1].default_value=.16; rp.inputs[2].default_value=.27; rp.inputs[3].default_value=1; rp.inputs[4].default_value=0; iv=t.nodes.new('ShaderNodeMath'); iv.operation='SUBTRACT'; iv.inputs[0].default_value=1; mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu2=t.nodes.new('ShaderNodeMath'); mu2.operation='MULTIPLY'; mu2.inputs[1].default_value=CH['freck'] or .42; fx=t.nodes.new('ShaderNodeMix'); fx.data_type='RGBA'; fx.inputs[7].default_value=(.36,.13,.055,1)
        t.links.new(co.outputs['Object'],vo.inputs['Vector']); t.links.new(vo.outputs['Distance'],rp.inputs[0]); t.links.new(a.outputs[1],iv.inputs[1]); t.links.new(iv.outputs[0],mu.inputs[0]); t.links.new(rp.outputs[0],mu.inputs[1]); t.links.new(mu.outputs[0],mu2.inputs[0]); t.links.new(mu2.outputs[0],fx.inputs[0]); t.links.new(c.outputs[2],fx.inputs[6]); t.links.new(fx.outputs[2],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.46
    return m
def color(o,name,c,alpha=None):
    at=o.data.color_attributes.new(name,'FLOAT_COLOR','POINT'); q=np.ones((len(o.data.vertices),4),np.float32); q[:,:3]=c
    if alpha is not None: q[:,3]=alpha
    at.data.foreach_set('color',q.ravel())
def mesh(name,v,f,m,uv=None,colr=None,alpha=None):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(q) for q in v],[],[tuple(int(i) for i in q) for q in f]); o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(m)
    for q in me.polygons: q.use_smooth=True
    if uv is not None:
        l=me.uv_layers.new(name='UVMap'); idx=np.empty(len(me.loops),int); me.loops.foreach_get('vertex_index',idx); l.data.foreach_set('uv',np.asarray(uv)[idx].astype(np.float32).ravel())
    if colr is not None: color(o,'c',colr,alpha)
    O[name]=o; return o
def grid(n,k,wrap): return [(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(n-1) for j in range(k if wrap else k-1)]
def bez(P,t):
    P=np.array(P,float); n=len(P); T=t*(n-1); i=np.clip(T.astype(int),0,n-2); f=(T-i)[:,None]; g=lambda j:P[np.clip(j,0,n-1)]
    a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); return .5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f**2+(-a+3*b-3*c+d)*f**3)