import bpy,math
from mathutils import Vector
def load(p='/tmp/rain/x/rain_rig.blend'):
    bpy.ops.wm.open_mainfile(filepath=p,use_scripts=False,load_ui=False)
    rig=bpy.data.objects['RIG-rain']
    if rig.animation_data: rig.animation_data.action=None
    for b in rig.pose.bones:
        b.location=(0,0,0); b.scale=(1,1,1); b.rotation_quaternion=(1,0,0,0); b.rotation_euler=(0,0,0)
    return rig
# amounts 0..1; lid: + closes; bothers both sides
def pose(rig,smile=0,wide=0,lid=0,low=0,brow=0,inner=0,cheek=0,jaw=0,corner_in=0,twist=0,look=(0,0),head=(0,0,0)):
    P=rig.pose.bones
    def L(n,x=0,y=0,z=0):
        if n in P: P[n].location=(x,y,z)
        else: print('missing',n)
    for s,g in (('L',1),('R',-1)):
        L('ACT-Lips_Corner.'+s,-g*-corner_in*.02,smile*.025,wide*.03)
        P['ACT-Lips_Corner.'+s].rotation_mode='XYZ'; P['ACT-Lips_Corner.'+s].rotation_euler=(math.radians(twist),0,0)
        L('ACT-Eyelid_Upper.'+s,0,-lid*.04,0); L('ACT-Eyelid_Lower.'+s,0,low*.04,0)
        L('MSTR-Eyebrow.'+s,-g*inner*.01,brow*.03,0)
        L('ACT-Cheek_Inner.'+s,0,cheek*.012,0)
    P['MSTR-Head_Lower'].rotation_mode='XYZ'
    P['FK-Head'].rotation_mode='XYZ'; P['FK-Head'].rotation_euler=[math.radians(a) for a in head]
    for n in ('Jaw','FK-Jaw','MSTR-Jaw','CTR-Jaw','ACT-Jaw'): 
        if n in P: P[n].rotation_mode='XYZ'; P[n].rotation_euler=(math.radians(jaw),0,0); break
    bpy.context.view_layer.update()
def studio(res=420,samples=20):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=samples; s.cycles.use_denoising=True; s.render.threads_mode='FIXED'; s.render.threads=4
    s.render.resolution_x=s.render.resolution_y=res; s.render.resolution_percentage=100; s.render.image_settings.file_format='PNG'; s.render.use_simplify=True; s.render.simplify_subdivision_render=1; s.render.film_transparent=False
    s.view_settings.view_transform='Standard'
    s.use_nodes=False if hasattr(s,'use_nodes') else None
    for o in list(bpy.data.objects):
        if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.34,.44,.48,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
    for loc,e,sz in (((-1.0,-2.0,2.5),48,1.0),((1.5,-1.5,1.5),20,1.4),((0.7,1.4,2.4),45,.8),((-.25,-2.6,1.75),7,.22)):
        l=bpy.data.lights.new('l','AREA'); l.energy=e; l.size=sz; o=bpy.data.objects.new('l',l); s.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector((0,0,1.45))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; return o
def shot(cam,path,target=(0,0,1.5),frm=(0,-3,1.5),lens=120):
    cam.location=frm; cam.rotation_euler=(Vector(target)-Vector(frm)).to_track_quat('-Z','Y').to_euler(); cam.data.lens=lens; bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
