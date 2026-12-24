import sys,time; sys.path.insert(0,'./blender')
from lib import *
bpy.ops.wm.read_factory_settings(use_empty=True)
OUT='./build/'; PV='--previa' in sys.argv
SRC='./blender/'
FEM=0; exec(open(SRC+'cuerpo.py').read()); Bm,Am=B,A_; Bm.name='cuerpo_m';Am.name='brazo_m'
exec(open(SRC+'cabeza.py').read())
FEM=1; exec(open(SRC+'cuerpo.py').read()); Bf,Af=B,A_; Bf.name='cuerpo_f';Af.name='brazo_f'
PZ.update(cuerpo_m=Bm,brazo_m=Am,cuerpo_f=Bf,brazo_f=Af)
MAXV=dict(equipo=8000,cuerpo_m=30000,cuerpo_f=30000,brazo_m=5000,brazo_f=5000,cabeza=9000,gorro=7000,bufanda=6000,flor=1500,audifonos=3500)
for n,o in PZ.items():
    nv=len(o.data.vertices); mx=MAXV.get(n,8500)
    if nv>mx: m=o.modifiers.new('d','DECIMATE'); m.ratio=mx/nv; apply(o)
allm=list(PZ.values())
def only(l):
    for o in allm: o.hide_render=o not in l
t=time.time(); g=lambda *a:[PZ[k] for k in a]
PELOS=['corto','rapado','rizos','coleta','largo','monitos','melena']; CARAS=[k for k in PZ if k[:4] in('arco','punt','pest','sonr','risa')]
only(g('cuerpo_m','brazo_m','cabeza','rapado')); bake_ao(g('cuerpo_m','brazo_m','cabeza'),56,.45)
only(g('cuerpo_f','brazo_f','cabeza')); bake_ao(g('cuerpo_f','brazo_f'),56,.45)
for k in PELOS: only(g(k,'cabeza','cuerpo_f')); bake_ao([PZ[k]],40,.35)
for k in ('gorro','lentes','audifonos','flor','bufanda','llavero','equipo'): only(g(k,'cabeza','cuerpo_m') if k!='llavero' else g(k)); bake_ao([PZ[k]],40,.3)
print('ao',round(time.time()-t))
BASE={0:'#ffffff',1:SKIN,2:HAIR,3:TEAL,4:PANT,5:PACK,6:BOOT,7:'#f3e7d3'}
ACC7={'equipo':'#c9553f','gorro':'#c9553f','bufanda':'#c9553f','audifonos':'#c9553f'}
for n,o in PZ.items(): finalize(o,.9 if n!='cabeza' else .8,.18 if n!='cabeza' else .34,'#3a2430' if n!='cabeza' else '#6a2a22',ao='ao' in o.data.attributes)
def volcar(n,o):
    C=attr(o,'Color',4,'color').copy(); z=attr(o,'zona',1,'value').round().astype(int); b=np.ones((len(z),3))
    for k,h in BASE.items(): b[z==k]=srgb(ACC7[n] if k==7 and n in ACC7 else h)
    R=C.copy(); R[:,:3]=np.clip(C[:,:3]/b/2,0,1); a=o.data.attributes['Color']; a.data.foreach_set('color',R.astype(np.float32).ravel())
    p=(.160,0,1.345) if n.startswith('brazo') else (0,0,0) if n in('cuerpo_m','cuerpo_f','bufanda','llavero','equipo') else (0,0,1.505)
    dump(o,OUT+'p_'+n+'.bin',p); d=bytearray(open(OUT+'p_'+n+'.bin','rb').read()); nv=len(z); o0=16+nv*6; o0+=(4-o0%4)%4
    for i in range(nv): d[o0+i*4+3]=int(z[i])
    open(OUT+'p_'+n+'.bin','wb').write(d); a.data.foreach_set('color',C.ravel())
for n,o in PZ.items(): volcar(n,o)
from prev import preview
def tinte(o,z,h,b): # solo para vistas previas
    C=attr(o,'Color',4,'color'); q=attr(o,'zona',1,'value').round()==z; C[q,:3]*=srgb(h)/srgb(b); o.data.attributes['Color'].data.foreach_set('color',C.astype(np.float32).ravel())
tinte(Bf,3,'#e3a83f',TEAL);tinte(Af,3,'#e3a83f',TEAL);tinte(Bf,5,'#b4534c',PACK);tinte(Bf,4,'#46527c',PANT)
if PV:
    only(g('cuerpo_m','brazo_m','cabeza','corto','equipo')); preview('/tmp/e1.png',(-.9,-3.2,1.35),(0,0,1.1),62,(600,760)); preview('/tmp/e2.png',(1.8,-2.7,1.35),(0,0,1.1),62,(600,760))
    if '--solo' in sys.argv: sys.exit()
    F1=['arcoI','arcoD','risa'];F2=['puntoI','puntoD','sonrisa']
    only(g('cuerpo_m','brazo_m','cabeza','corto',*F1)); preview('/tmp/p1.png',(.7,4.4,1.5),(0.02,0,.95),66,(420,760)); preview('/tmp/p2.png',(.35,1.5,1.66),(0,0,1.60),70,(520,520)); preview('/tmp/p0.png',(0,-5.1,1.5),(0.02,0,.93),70,(420,760))
    only(g('cuerpo_m','brazo_m','cabeza','rizos','lentes','bufanda',*F2)); preview('/tmp/p3.png',(.35,1.5,1.66),(0,0,1.60),70,(520,520))
    only(g('cuerpo_f','brazo_f','cabeza','coleta','flor','pestanaI','pestanaD',*F1)); preview('/tmp/p4.png',(.7,4.4,1.5),(0.02,0,.95),66,(420,760)); preview('/tmp/p5.png',(.35,1.5,1.66),(0,0,1.60),70,(520,520))
    only(g('cuerpo_f','brazo_f','cabeza','coleta','llavero')); preview('/tmp/p6.png',(-.5,-5.0,1.5),(0.02,0,.93),70,(420,760))
    for i,k in enumerate(('largo','monitos','melena','rapado','gorro','audifonos')):
        only(g('cuerpo_f','brazo_f','cabeza',k,*F2,*(['melena'] if k=='gorro' else ['corto'] if k=='audifonos' else []))); preview(f'/tmp/q{i}.png',(.55,1.45,1.66),(0,0,1.56),58,(360,360),16); preview(f'/tmp/q{i}b.png',(-.45,-1.7,1.7),(0,0,1.52),58,(360,360),16)
if '--guardar' in sys.argv:
    only(allm)
    for i,(n,o) in enumerate(PZ.items()): o.hide_render=False
    bpy.ops.wm.save_as_mainfile(filepath=OUT+'personajes.blend',compress=True); bpy.ops.export_scene.gltf(filepath=OUT+'personajes.glb',export_format='GLB',export_vertex_color='ACTIVE')
