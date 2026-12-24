import sys,time; argv=sys.argv
exec(open('./blender/boy.py').read())
exec(open('./blender/world.py').read().replace('B=[ #','BB=[ #').replace('enumerate(B)','enumerate(BB)'))
Bd,Ar,He=[bpy.data.objects[n] for n in ('Chico_Cuerpo','Chico_Brazo','Chico_Cabeza')]
fauna=[fox,rab,deer]
from prev import preview
OUT='./build/'
def deci(o,r):
    m=o.modifiers.new('d','DECIMATE'); m.ratio=r; return apply(o)
deci(Bd,.42);deci(Ar,.6);deci(He,.5);deci(fox,.4);deci(rab,.4);deci(deer,.45)
print('verts',{o.name:len(o.data.vertices) for o in bpy.data.objects if o.type=='MESH'})
allm=[o for o in bpy.data.objects if o.type=='MESH']
def only(l):
    for o in allm: o.hide_render=o not in l; o.hide_viewport=False
t=time.time()
S=[Bd,Ar,He,dirt,rk]; only(S); bake_ao(S,64,.55); print('ao1',time.time()-t)
for o in trees+fauna: only([o]); bake_ao([o],32,.9 if o in trees else .3)
print('ao',time.time()-t)
for o in (Bd,Ar): finalize(o,1.0,.16)
finalize(He,.8,.25,'#5a2a20')
for o in (dirt,rk): finalize(o,1.15,.10,'#3a2a30')
for o in trees: finalize(o,.9,.22,'#101808')
for o in fauna: finalize(o,.8,.25)
piv=(.160,.0,1.345); hpv=(0,0,1.505)
dump(Bd,OUT+'cuerpo.bin');dump(Ar,OUT+'brazo.bin',piv);dump(He,OUT+'cabeza.bin',hpv);dump(rk,OUT+'rocas.bin');dump(dirt,OUT+'saliente.bin');
_mo,_T,_cu=luz_montana(); _tr=[o for o in bpy.data.objects if o.type=='MESH' and o not in (_mo,dirt)]
for o in bpy.data.objects:
    if o.type=='MESH': o.hide_render=o not in (_mo,dirt)
bake_ao([_mo],40,22.0); _ao=attr(_mo,'ao',4,'color')[:,0]
from mathutils.bvhtree import BVHTree as _B
_dg=bpy.context.evaluated_depsgraph_get(); _t1=_B.FromObject(_mo,_dg); _t2=_B.FromObject(dirt,_dg); _V=co(_mo); _N=nor(_mo); _so=np.zeros(len(_V)); _L=np.array([.662,.715,.225])
_ds=[Vector((_L+np.array(q)*.045)/np.linalg.norm(_L+np.array(q)*.045)) for q in ((0,0,0),(1,0,.6),(-1,.4,-.6),(.3,-1,1),(-.4,1,-1))]
for i,(v,n) in enumerate(zip(_V,_N)):
    if n@_L<-.25 or v[2]<-190: _so[i]=1 if v[2]<-190 else 0; continue
    p=Vector(v+n*.35+_L*.25); _so[i]=sum(1 for d in _ds if _t1.ray_cast(p,d,160)[0] is None and _t2.ray_cast(p,d,60)[0] is None)/len(_ds)
_so=smooth_attr(_mo,_so,1); montana.exportar(OUT+'montana.bin',_V,_T,_cu,np.clip(_ao,0,1),np.clip(_so,0,1))
bpy.data.objects.remove(_mo)
for o,n in zip(trees,('ta','tb','tc','pa','pb','tm','tn','pm','tl','pl')): dump(o,OUT+n+'.bin')
for o,n in zip(fauna,('zorro','conejo','venado')): dump(o,OUT+n+'.bin')
for o,h in zip(trees,('#4fa866','#7fa33f','#86b545','#23674a','#2c6f4d','#5d9a2f','#5d9a2f','#23674a','#4c8a3a','#1f5a45')): # tinte para el .blend y el .glb (en la web se tine por instancia)
    a=attr(o,'Color',4,'color'); g=np.abs(a[:,0]-a[:,2])<.12*np.maximum(a[:,0],.02)+.02; a[g,:3]*=srgb(h); o.data.attributes['Color'].data.foreach_set('color',a.astype(np.float32).ravel())
only(S)
preview('/tmp/r1.png',(0,-5.1,1.5),(0,0,1.207),41.7,(1100,620),24)
only(S); preview('/tmp/r2.png',(1.0,4.4,1.6),(0.02,0,.8),50,(620,620),24)
for i,o in enumerate(trees+fauna):
    o.location=((i%6)*2.6-6.5,20+(i//6)*2.5,0) if o in trees else ((i-9)*.7-.5,18.2,0)
only(trees+fauna); preview('/tmp/r3.png',(0,8,3.4),(0,20,1.2),38,(1100,620),24,'#8090a0')
# escena guardada y GLB
only(allm); fox.location=(-.42,1.95,-.80); rab.location=(.52,2.0,-.85)
bpy.ops.wm.save_as_mainfile(filepath='./build/escena.blend',compress=True)
bpy.ops.export_scene.gltf(filepath='./build/modelos.glb',export_format='GLB',export_vertex_color='ACTIVE')
