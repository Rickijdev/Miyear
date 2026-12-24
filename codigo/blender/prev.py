import sys; sys.path.insert(0,'./blender')
from lib import *
def preview(path,cam,look,lens=60,res=(500,900),samples=24,bg='#5a607a'):
    sc=bpy.context.scene
    c=bpy.data.objects.get('cam')
    if not c:
        c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(c)
        for n,e,col,rt in (('k',3.0,'#ffd9ae',(50,0,60)),('f',1.0,'#9fb4ff',(55,0,-70)),('b',1.0,'#fff0e0',(40,0,200))):
            l=bpy.data.lights.new(n,'SUN'); l.energy=e; l.color=srgb(col); l.angle=.4; o=bpy.data.objects.new(n,l); o.rotation_euler=[math.radians(a) for a in rt]; sc.collection.objects.link(o)
    if not sc.world: sc.world=bpy.data.worlds.new('w')
    sc.world.use_nodes=True; sc.world.node_tree.nodes['Background'].inputs[0].default_value=(*srgb(bg),1); sc.world.node_tree.nodes['Background'].inputs[1].default_value=1.2
    c.location=cam; c.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); c.data.lens=lens; c.data.clip_start=.01
    sc.camera=c; sc.render.engine='CYCLES'; sc.cycles.samples=samples; sc.cycles.use_denoising=False; sc.render.resolution_x,sc.render.resolution_y=res; sc.render.filepath=path; sc.view_settings.view_transform='Standard'
    bpy.ops.render.render(write_still=True)
