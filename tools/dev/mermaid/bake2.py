import sys;sys.path.insert(0,'/tmp/mw')
from lib import *
import numpy as np
rig=load(); s=bpy.context.scene; s.render.use_simplify=False
P=rig.pose.bones
print([b.name for b in P if ('arm' in b.name.lower() or 'wrist' in b.name.lower() or 'hand' in b.name.lower()) and b.name.startswith('FK')], [ (b.name,list(b.keys())[:20]) for b in P if 'rop' in b.name][:4])
prop=[b for b in P if b.name.lower().startswith('properties')]
for b in prop: print(b.name,{k:b[k] for k in b.keys() if isinstance(b[k],(int,float))})
FACE=['GEO-rain_head','GEO-rain_eyes','GEO-rain_eye_cornea','GEO-rain_eyebrows','GEO-rain_eyelashes','GEO-rain_gums_lower','GEO-rain_gums_upper','GEO-rain_tongue','GEO-rain_hair_main','GEO-rain_hair_strand']
BODY=['GEO-rain_body_nomask','GEO-rain_top']
for n in FACE+BODY:
    o=bpy.data.objects[n]; o.hide_viewport=False; o.hide_set(False) if o.name in bpy.context.view_layer.objects else print('notinlayer',n)
    for m in o.modifiers:
        if m.type=='SUBSURF': m.levels=1 if n in('GEO-rain_head','GEO-rain_eyebrows','GEO-rain_eyelashes','GEO-rain_body_nomask','GEO-rain_top') else 0
        if m.type=='NODES': print(n,'nodes',m.node_group.name); 
        if m.type=='MASK': m.show_viewport=False
def look(x,y):
    P['TGT-Eyes'].location=(0,y,x)
E={'neutral':{}, 'calm':dict(smile=.38,wide=.22,cheek=.35,low=.05,brow=.22,lid=-.10),'happy':dict(smile=.85,wide=.55,cheek=1.15,low=.21,brow=.20,lid=-.05),'joy':dict(jaw=7.5,smile=.92,wide=.55,cheek=1.0,low=.14,brow=.55,lid=-.08),'laugh':dict(jaw=11,smile=.85,wide=.5,cheek=1.2,low=.28,brow=.30,lid=.03),'sing':dict(jaw=9,smile=.25,corner_in=.30,brow=.28,lid=.0),'awe':dict(jaw=6,corner_in=.45,brow=.70,lid=-.14),'open':dict(lid=-.25),'browL':{},'browR':{},'blink':dict(lid=1),
 'lookL':dict(),'lookR':{},'lookU':{},'lookD':{}}
out={}
from mathutils import Matrix
P['Properties_IKFK']['ik_arm_left']=0.0; P['Properties_IKFK']['ik_arm_right']=0.0
def arms(down,bend,fwd):
    for n,g in (('L',1),('R',-1)):
        for b,ax,a in (('FK-Upperarm.'+n,'Y',down*g),('FK-Upperarm.'+n,'Z',-fwd*g),('FK-Forearm.'+n,'Z',-bend*g)):
            pb=P[b]; h=pb.matrix.translation.copy(); pb.matrix=Matrix.Translation(h)@Matrix.Rotation(math.radians(a),4,ax)@Matrix.Translation(-h)@pb.matrix; bpy.context.view_layer.update()
def grab(names):
    dg=bpy.context.evaluated_depsgraph_get(); r={}
    for n in names:
        o=bpy.data.objects[n]; e=o.evaluated_get(dg); m=e.to_mesh(); a=np.empty(len(m.vertices)*3,np.float32); m.vertices.foreach_get('co',a); a=a.reshape(-1,3); M=np.array(o.matrix_world); r[n]=a@M[:3,:3].T+M[:3,3]; e.to_mesh_clear()
    return r
print('TGT',P['TGT-Eyes'].bone.head_local, P['TGT-Eyes'].bone.matrix_local.to_3x3())
for k,v in E.items():
    pose(rig,**v); P['MSTR-Eyebrow.L'].location.y+=.03*(k=='browL'); P['MSTR-Eyebrow.R'].location.y+=.03*(k=='browR'); L={'lookL':(.5,0),'lookR':(-.5,0),'lookU':(0,.35),'lookD':(0,-.35)}.get(k,(0,0)); look(*L); bpy.context.view_layer.update(); out[k]=grab(FACE)
pose(rig); look(0,0); bpy.context.view_layer.update()
arms(48,28,-6); print([ (n,P[n].matrix.translation[:]) for n in('FK-Hand.L','DEF-Hand.L','FK-Hand.R') if n in P])
# new file objects with shape keys
dg=bpy.context.evaluated_depsgraph_get(); new=[]
for n in FACE+BODY:
    o=bpy.data.objects[n]; m=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); m.name=n[9:]; q=bpy.data.objects.new(n[9:],m); q.matrix_world.identity(); new.append(q)
    base=out['neutral'][n] if n in FACE else grab([n])[n]; m.vertices.foreach_set('co',base.ravel())
    if n in FACE:
        q.shape_key_add(name='Basis')
        for k in list(E)[1:]:
            if out[k][n].shape!=base.shape: print('COUNT',n,k); continue
            if np.abs(out[k][n]-base).max()>2e-4: kb=q.shape_key_add(name=k); kb.data.foreach_set('co',out[k][n].ravel())
    print(n,len(m.vertices),len(m.polygons),[a.name for a in m.uv_layers],[mm.name if mm else None for mm in m.materials],[k.name for k in q.data.shape_keys.key_blocks] if q.data.shape_keys else '', base.min(0).round(3),base.max(0).round(3))
bpy.data.libraries.write('/tmp/mw/base2.blend',set(new),fake_user=True)
for q in new:      # the coarse cage, lying on the smooth surface, for the version in the game
    n='GEO-rain_'+q.data.name.split('.')[0]; o=bpy.data.objects.get(n); m0=o.data; n0=len(m0.vertices)
    if not (q.name in('head','eyebrows','eyelashes','body_nomask') and len(q.data.vertices)>n0): continue
    # subdivided corners come first
    m=m0.copy(); s_=None
    if m.shape_keys: tmp=bpy.data.objects.new('t',m); tmp.shape_key_clear()
    for md in list(m.vertex_colors): pass
    m.vertices.foreach_set('co',np.array([v.co[:] for v in q.data.vertices[:n0]],np.float32).ravel()); ks={k.name:np.array([v.co[:] for v in k.data[:n0]],np.float32) for k in q.data.shape_keys.key_blocks} if q.data.shape_keys else {}
    q2=bpy.data.objects.new(q.name,m); print('LITE',q.name,n0,sum(len(p.vertices)-2 for p in m.polygons), 'cage gap',float(np.abs(np.array([v.co[:] for v in q.data.vertices[:n0]])-np.array([v.co[:] for v in o.data.vertices])).max()))
    for k in ks: b=q2.shape_key_add(name=k); b.data.foreach_set('co',ks[k].ravel())
    q.name='X'+q.name; q2.name=q.data.name.split('.')[0]; new[new.index(q)]=q2
bpy.data.libraries.write('/tmp/mw/base2lite.blend',set(new),fake_user=True)
