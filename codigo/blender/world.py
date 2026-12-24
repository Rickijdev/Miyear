import sys; sys.path.insert(0,'./blender')
from lib import *
rng=np.random.default_rng(11)
# ---------- pinaculo ----------
def hull(pts,bev,name='roca',seg=3,noise=.0,seed=0):
    bm=bmesh.new(); vs=[bm.verts.new(p) for p in pts]; r=bmesh.ops.convex_hull(bm,input=vs)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    bmesh.ops.dissolve_limit(bm,angle_limit=math.radians(9),verts=bm.verts,edges=bm.edges)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    m=o.modifiers.new('b','BEVEL'); m.width=bev; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=math.radians(10); m.use_clamp_overlap=True
    t=o.modifiers.new('t','TRIANGULATE')
    apply(o); return o
def boulder(c,size,R,seed,n=15,bev=.13,e=.75):
    r=np.random.default_rng(seed); P=[]
    while len(P)<n:
        d=r.normal(size=3); d/=np.linalg.norm(d); d=np.sign(d)*np.abs(d)**e; d/=max(np.abs(d).max(),1e-6)**.55; P.append(d*r.uniform(.86,1.0))
    P=np.array(P)*np.array(size); P=P@R.T+np.array(c); return hull(P,bev*min(size))
def prof(r):
    return np.interp(r,[0,.35,.8,1.4,2.4,4,6,8,10,12,14,16,19,24],[-.12,-.16,-.42,-.66,-1.02,-1.58,-2.30,-3.15,-4.5,-6.3,-8.1,-9.4,-10.4,-11.2])
import montana
def ground(x,y): return montana.alt(np.asarray(x,float),np.asarray(y,float))
def _ground_v1(x,y):
    r=np.hypot(x,y); a=np.arctan2(y,x)
    k=1+.10*np.sin(a*3+1)+.06*np.sin(a*5+2)
    z=prof(r*k)
    n=np.array([mnoise.fractal(Vector((X*.9,Y*.9,3)),1,2,3) for X,Y in zip(np.ravel(x),np.ravel(y))]).reshape(np.shape(x))
    return z+n*.07*np.clip(r/1.2,0,1)*(1+np.clip(r-6,0,6)*.8)
# saliente volada: cuna de roca que nace en la pared de la montana
_X,_Y,_Z,_F=montana.saliente(330,360); _n,_m=_X.shape
def _malla(d):
    V=np.column_stack([_X.ravel(),-_Z.ravel(),_Y.ravel()]); F=[(i*_m+j,(i+1)*_m+j,(i+1)*_m+(j+1)%_m,i*_m+(j+1)%_m) for i in range(_n-1) for j in range(_m)]
    c0=V[:_m].mean(0); V=np.vstack([V,c0]); F+=[(j,(j+1)%_m,len(V)-1) for j in range(_m)]; return V,F
dirt=mk('Saliente',_malla(0)); _v=co(dirt); _nn=nor(dirt)
if (_nn[:,2]*(_v[:,2]-_v[:,2].mean())).mean()<0: dirt.data.flip_normals(); _nn=nor(dirt)
_z=-_v[:,1]; _t,_w,_k=montana.sal(_z); arr=np.clip((_v[:,2]-(_t-.10-.08*_w))/(.10+.05*_w),0,1)
_d=montana.talla(_v[:,0],_v[:,2],_z,_k)*(1-(.86+.08*np.clip((4-_z)/3,0,1))*arr)*np.clip((_z+2.2)/1.4,.30,1)
_u=np.arccos(np.clip(np.abs(np.append(np.cos(_F.ravel()),[1.])),0,1))/(np.pi/2) if len(_v)==_n*_m+1 else None
if _u is not None: _q=np.append((np.sin(_F.ravel())<0).astype(float),[0.])*np.clip((_u-.72)/.2,0,1); _d=_d*(1-_q*.75)+_q*.12*np.clip(_k/8,0,1)
else: print('AVISO quilla sin alisar',len(_v),_n*_m+1)
_v2=_v+_nn*_d[:,None]; _v2[:,0]+=(1-arr)*np.clip(_k/9,0,1.6)*(.85*montana.per(_v[:,2]*.13+4,_z*.16,2.3)+.38*montana.per(_v[:,2]*.42,_z*.4,7.1)); setco(dirt,_v2); G0=lambda x,y: float(ground(np.array([x]),np.array([y]))[0])
def dc(V,N):
    n=vnoise(V,1.1,2,4)[:,None]; m=vnoise(V*np.array([1,1,.5]),3.2,7,3)[:,None]; up=np.clip(N[:,2],0,1)[:,None]
    c=srgb('#a3988c')*(1+n*.16+m*.10); w=np.clip(n*1.7,0,1); c=c*(1-w*.3)+srgb('#97806a')*w*.3; return np.clip(c*(.86+.18*up),0,1)
paint(dirt,dc); rough(dirt,.9)
rocks=[]
fnoise=lambda V,k,sd: vnoise(V,k,sd%97,2)
G=lambda x,y: float(ground(np.array([x]),np.array([y]))[0])
# bloque central: losa superior plana bajo los pies + contrafuertes con caras facetadas
def slab(top,bot,bev,jit=.03,seed=0):
    r=np.random.default_rng(seed)
    return hull([np.array(p)+r.uniform(-jit,jit,3)*np.array([1,1,.0 if i<len(top) else 1]) for i,p in enumerate(list(top)+list(bot))],bev,seg=4)
T=[ # superficies superiores de cada bloque del pinaculo (x, y, z); la camara mira desde -y
 [(-.34,-.22,0),(-.36,.15,0),(-.1,.32,.01),(.25,.30,.01),(.38,.05,0),(.30,-.24,-.01),(0,-.28,-.01)],
 [(-.27,-.24,-.03),(.02,-.28,-.025),(.05,-.62,-.27),(-.02,-.95,-.62),(-.34,-.90,-.64),(-.36,-.55,-.30)],
 [(.05,-.28,-.06),(.30,-.24,-.05),(.41,-.60,-.35),(.42,-.92,-.70),(.08,-.98,-.70),(.09,-.62,-.34)],
 [(-.36,.12,.03),(-.30,-.20,.0),(-.42,-.50,-.20),(-.50,-.86,-.56),(-.68,-.72,-.62),(-.62,-.3,-.30),(-.54,.1,-.10)],
 [(.40,.12,.04),(.33,-.2,-.01),(.46,-.5,-.24),(.54,-.88,-.60),(.76,-.72,-.66),(.72,-.3,-.34),(.60,.12,-.10)],
 [(-.20,.34,.10),(.10,.34,.20),(.14,.55,.14),(-.02,.66,.02),(-.26,.56,0)],[(.14,.33,.17),(.42,.26,.12),(.52,.46,.02),(.34,.62,-.02),(.16,.56,.10)],
 [(-.50,.16,.02),(-.24,.32,.09),(-.30,.56,-.02),(-.56,.44,-.12)],
 [(-.60,.12,-.12),(-.66,-.26,-.34),(-.76,-.62,-.66),(-1.0,-.4,-.64),(-.94,.1,-.42),(-.74,.34,-.24)],
 [(.66,.14,-.10),(.76,-.26,-.34),(.86,-.64,-.68),(1.14,-.4,-.64),(1.08,.12,-.42),(.82,.36,-.22)],
 [(-.3,.6,-.06),(0,.7,-.04),(.06,1.0,-.40),(-.1,1.3,-.76),(-.44,1.2,-.74),(-.46,.85,-.38)],[(.04,.7,-.07),(.36,.62,-.08),(.56,.9,-.40),(.56,1.2,-.76),(.1,1.32,-.78),(.1,1.0,-.42)],
 [(-.5,.5,-.14),(-.76,.4,-.30),(-1.05,.6,-.60),(-.9,1.0,-.72),(-.52,.95,-.50)],[(.56,.5,-.12),(.84,.42,-.30),(1.1,.6,-.60),(.96,1.0,-.72),(.60,.95,-.50)]]
def bloque(t,seed):
    r=np.random.default_rng(seed); t=np.array(t); c=t.mean(0); P=[p+r.uniform(-.018,.018,3)*(seed>0) for p in t]
    for p in t: # hombro facetado y base
        d=p[:2]-c[:2]; P.append(np.array([*(c[:2]+d*r.uniform(1.06,1.16)),p[2]-r.uniform(.07,.16)])); P.append(np.array([*(c[:2]+d*r.uniform(1.14,1.34)),p[2]-.55]))
    return hull(P,.020,seg=2)
rocks+=[bloque(t,i) for i,t in enumerate(T)]
def pulir(o,seed,k=1.0):
    V=co(o);N=nor(o); a=vnoise(V*np.array([1,1,.6]),5.5,seed,2); b=vnoise(V,15,seed+4,2); g=1-np.minimum(1,np.abs(vnoise(V*np.array([1,.7,.7]),2.4,seed+9,2))*9)
    top=np.clip((V[:,2]+.06)/.06,0,1)*.7; setco(o,V+N*(k*(a*.014+b*.004-g**2*.017*(1-top)))[:,None]); return o
nucleo=pulir(fuse(rocks,'nucleo',.0155,5,.5),3); rocks=[nucleo]
# rocas sueltas: posicion y ancho leidos de la foto (x, y, ancho, alto en px)
def al_suelo(sx,sy):
    f=1042.96;p=math.radians(-3.292);x=(sx-768)/f;y=-(sy-432)/f; d=np.array([x,y*math.sin(p)*-1+math.cos(p),y*math.cos(p)+math.sin(p)]); t=3.0
    while t<14:
        q=np.array([0,-5.1,1.5])+d*t
        if q[2]<G(q[0],q[1]): return q,t
        t+=.01
    return None,None
FR=[(545,742,135,62),(478,776,95,52),(402,794,85,32),(322,836,150,92),(572,846,132,100),(390,846,55,30),(445,808,90,50),(640,738,60,40),
 (710,836,62,60),(757,818,32,26),(836,788,50,45),(826,820,30,22),(876,828,65,38),(790,856,70,50),(646,856,50,34),(935,740,36,28),(926,762,30,18),(970,785,28,18),(994,782,40,25),
 (1026,762,95,45),(985,722,72,38),(1104,774,115,52),(1062,840,125,56),(1184,806,100,60),(1218,842,130,70),(1160,842,50,30),(912,820,26,16),(1000,832,30,18),(500,850,60,36),(945,856,44,26)]
for i,(sx,sy,w,h) in enumerate(FR):
    q,t=al_suelo(sx,min(sy,1100))
    if q is None: continue
    W_=w*t/1043/2*1.08; H_=h*t/1043/2; a=math.degrees(math.atan2(q[1],q[0]))
    rocks.append(boulder((q[0],q[1],q[2]+H_*.12),(W_,max(W_*.72,H_),H_*.98),rot(rng.uniform(4,20),(11 if sx>768 else -11)+rng.uniform(-8,8),rng.uniform(-22,22)),700+i,13,.13,.55))
for i in range(120): # piedras sobre la saliente, detras del personaje
    z=1.15+13*rng.random()**1.2; _t,_w,_k=montana.sal(z); x=rng.uniform(-.70,.70)*_w; s=(.05+.05*z**.75)*(.35+1.5*rng.random()**2.4)
    if z<9 and abs(x)<.9: s=min(s,.07) # no estorbar a la camara
    y=-z; rocks.append(boulder((x,y,G(x,y)+s*.04),(s*rng.uniform(.9,1.4),s*rng.uniform(.8,1.2),s*rng.uniform(.5,.9)),rot(rng.uniform(-16,16),rng.uniform(-16,16),rng.uniform(0,360)),500+i,14,.12,.60))
sueltas=pulir(fuse(rocks[1:],'sueltas',.022,3,.5),8,.8)
rk=join([nucleo,sueltas],'Rocas')
N_CERCA=len(rk.data.vertices)
dm=rk.modifiers.new('d','DECIMATE'); dm.ratio=min(1,58000/len(rk.data.vertices)); apply(rk)
# matas de pasto: posiciones exactas sobre la saliente
from mathutils.bvhtree import BVHTree
_bv=BVHTree.FromObject(dirt,bpy.context.evaluated_depsgraph_get()); MT=[]
while len(MT)<1700:
    z=1.3+20*rng.random()**1.15; _t,_w,_k=montana.sal(z); x=rng.uniform(-.93,.93)*_w
    if mnoise.fractal(Vector((x*.55,z*.55,4)),1,2,3)<-.05+.25*(abs(x)<.8)*(z<9): continue
    h=_bv.ray_cast(Vector((x,-z,12)),Vector((0,0,-1)))
    if h[0] and h[1].z>.55: MT.append([round(x,3),round(h[0].z-.02,3),round(z,3)])
import json; json.dump(MT,open('./build/matas.json','w'))
m=dirt.modifiers.new('d','DECIMATE'); m.ratio=min(1,88000/len(dirt.data.vertices)); apply(dirt); print('rocas',len(rk.data.vertices),'saliente',len(dirt.data.vertices))
def rc(V,N):
    n=vnoise(V*np.array([1,1,.55]),4.5,3,4)[:,None]; m=vnoise(V,16,6,3)[:,None]; g=vnoise(V,1.5,9,2)[:,None]
    c=srgb('#a89d91')*(1+n*.20+m*.10); warm=np.clip(g*2.0,0,1); c=c*(1-warm*.35)+srgb('#97806a')*(1+n*.2)*warm*.35
    up=np.clip(N[:,2],0,1)[:,None]; return np.clip(c*(.80+.30*up),0,1)
paint(rk,rc); rough(rk,.86)
# ---------- arboles ----------
def ico(c,r,sub,squash=1):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=r); me=bpy.data.meshes.new('i'); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('i',me); bpy.context.scene.collection.objects.link(o); setco(o,co(o)*np.array([1,1,squash])+np.array(c))
    for p in me.polygons:p.use_smooth=True
    return o
def round_tree(name,seed,n,sub,w=1.0,h=.85,trunk=True,rb=(.30,.40)):
    r=np.random.default_rng(seed); cen=[]; k=0; ga=math.pi*(3-math.sqrt(5))
    for i in range(n):
        z=1-2*(i+.5)/n; z=z*.92+.06; q=math.sqrt(max(0,1-z*z)); a=i*ga+r.uniform(-.25,.25)
        cen.append(np.array([q*math.cos(a)*w*.72,q*math.sin(a)*w*.72,z*h*.66+1.42]))
    rad=[r.uniform(*rb)*w for _ in cen]; cen.append(np.array([0,0,1.42]));rad.append(.74*w*.95)
    obs=[]
    for i,(c,q) in enumerate(zip(cen,rad)):
        o=ico(c,q,sub if i<n else 2,.95); V=co(o)
        ins=np.zeros(len(V),bool)
        for j,(c2,q2) in enumerate(zip(cen,rad)):
            if j!=i: ins|=np.linalg.norm((V-c2)/np.array([1,1,.95]),axis=1)<q2*.90
        bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if all(ins[v.index] for v in f.verts)],context='FACES'); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(o.data); bm.free()
        if len(o.data.vertices)==0: bpy.data.objects.remove(o); continue
        tone=1+r.uniform(-.10,.10)
        paint(o,lambda V,N,t=tone:np.tile(np.array([1,1,1])*t,(len(V),1))*(.44+.60*np.clip((V[:,2:3]-.7)/1.3,0,1))); rough(o,.55); obs.append(o)
    if trunk:
        t=mk('t',tube([(0,0,-.5),(0,0,.2),(.02,0,.9)],[.17,.13,.11],n=5,seg=9)); paint(t,(.30,.155,.075)); rough(t,.8); obs.append(t)
        a=t.data.attributes['base']
    o=join(obs,name); return o
def cone_tree(name,tiers,seg,seed,scal=.10,HK=.95):
    r=np.random.default_rng(seed); obs=[]
    for i in range(tiers):
        t=i/(tiers-1); R=.92*(1-t)**.85+.17; z0=.42+2.35*t**.93; H=HK*(1-t*.35); ph=r.uniform(0,6.28); lob=7
        V=[];F=[]; prof_=[(0,1.0),(.16,.86),(.42,.55),(.74,.24),(.95,.05),(1.0,-.02),(.90,-.05),(.45,.10)]
        if seg<16: prof_=[(0,1.0),(.45,.5),(1.0,0),(.5,.08)]
        for q,(a,b) in enumerate(prof_):
            for j in range(seg):
                th=2*math.pi*j/seg; s=1+(scal*math.cos(lob*th+ph))*a**2; dz=-.10*a*a*(math.cos(lob*th+ph)*.5+.5)
                V.append((a*R*s*math.cos(th),a*R*s*math.sin(th),z0+b*H*.86+dz))
        for q in range(len(prof_)-1):
            for j in range(seg): F.append((q*seg+j,(q+1)*seg+j,(q+1)*seg+(j+1)%seg,q*seg+(j+1)%seg))
        o=mk('c',(V,F)); Vv=co(o); rad=np.hypot(Vv[:,0],Vv[:,1])/R; hh=.60+.45*np.clip(rad,0,1)**1.5; hh*=(.72+.28*t); under=nor(o)[:,2]<-.2; hh[under]*=.5
        paint(o,np.repeat(hh[:,None],3,1)); rough(o,.6); obs.append(o)
    t=mk('t',tube([(0,0,-.5),(0,0,.2),(0,0,.8)],[.14,.12,.10],n=4,seg=8)); paint(t,(.30,.155,.075)); rough(t,.8); obs.append(t)
    return join(obs,name)
trees=[round_tree('Arbol_A',1,20,3),round_tree('Arbol_B',2,28,3,1.02,.95,rb=(.24,.33)),round_tree('Arbol_C',5,15,3,.95,.72,rb=(.33,.44)),cone_tree('Pino_A',6,28,3),cone_tree('Pino_B',5,24,8,.07),
       round_tree('Arbol_medio',3,9,1,.98,.85,trunk=False,rb=(.42,.54)),round_tree('Arbol_medio2',6,13,2,.98,.85,trunk=False,rb=(.36,.46)),cone_tree('Pino_medio',4,9,4,0,1.35)]
# lejanos: una sola masa bulbosa
def blob():
    o=ico((0,0,1.25),1,2,.95);V=co(o)-np.array([0,0,1.25]); d=V/np.linalg.norm(V,axis=1)[:,None]
    r=np.random.default_rng(3); L=r.normal(size=(9,3)); L/=np.linalg.norm(L,axis=1)[:,None]; b=(d@L.T).max(1); V=V*(.70+.36*np.clip((b-.6)/.4,0,1))[:,None]
    setco(o,V+np.array([0,0,1.25])); paint(o,lambda V,N:np.tile([1.,1,1],(len(V),1))*(.26+.80*np.clip((V[:,2:3]-.55)/1.35,0,1))); rough(o,.7); o.name='Arbol_lejano'; return o
def farcone():
    o=mk('Pino_lejano',tube([(0,0,.1),(0,0,.5),(0,0,1.7),(0,0,3.0)],[.85,.8,.42,.02],n=4,seg=8,cap=False,smoothpath=False)); paint(o,lambda V,N:np.tile([1.,1,1],(len(V),1))*(.5+.45*np.clip(V[:,2:3]/3,0,1))); rough(o,.7); return o
trees+=[blob(),farcone()]
# ---------- fauna ----------
def animal(name,parts,vox,sm=5):
    g=fuse([mk('x',p) for p in parts],name,vox,sm); return g
def merge(o,extra): return join([o]+extra,o.name)
def eye(c,r,col='#1a100c'):
    e=mk('e',ellipsoid(c,(r,r,r),None,14,10)); paint(e,col); rough(e,.15); w=mk('w',ellipsoid((c[0]+(r*.45 if c[0]>0 else -r*.0),c[1]+r*.72,c[2]+r*.45),(r*.32,)*3,None,8,6)); paint(w,'#ffffff'); rough(w,.2); return [e,w]
# zorro sentado mirando el cielo (mira hacia +Y)
fox=animal('Zorro',[ellipsoid((0,-.02,.13),(.085,.10,.13),rot(-12),28,20),ellipsoid((0,.035,.19),(.062,.065,.10),rot(-8),24,16),ellipsoid((0,-.05,.07),(.105,.10,.075),None,24,16),
  tube([(-.035,.075,.18),(-.036,.085,.08),(-.036,.10,.015)],[.030,.022,.024],n=10,seg=12),tube([(.035,.075,.18),(.036,.085,.08),(.036,.10,.015)],[.030,.022,.024],n=10,seg=12),
  ellipsoid((-.085,.03,.022),(.028,.055,.022)),ellipsoid((.085,.03,.022),(.028,.055,.022)),
  ellipsoid((0,.065,.325),(.078,.072,.068),rot(14),28,20),tube([(0,.10,.322),(0,.145,.335),(0,.175,.345)],[.046,.028,.014],n=10,seg=14),
  tube([(-.045,.045,.365),(-.058,.035,.420),(-.066,.028,.462)],[.034,.024,.006],[.018,.013,.005],n=10,seg=12),tube([(.045,.045,.365),(.058,.035,.420),(.066,.028,.462)],[.034,.024,.006],[.018,.013,.005],n=10,seg=12),
  tube([(.02,-.12,.05),(.10,-.17,.055),(.19,-.12,.065),(.225,-.02,.075),(.20,.06,.085)],[.030,.052,.066,.052,.012],n=24,seg=18)],.0065,6)
def fxc(V,N):
    c=np.tile(srgb('#d9763a'),(len(V),1)); w=srgb('#fbeedd'); 
    def bl(c,col,m): m=np.clip(m,0,1)[:,None]; return c*(1-m)+col*m
    c=bl(c,w,(1-np.linalg.norm((V-[0,.115,.19])/[.045,.05,.085],axis=1))*4); c=bl(c,w,(1-np.linalg.norm((V-[0,.13,.297])/[.055,.075,.030],axis=1))*4)
    c=bl(c,w,(1-np.linalg.norm((V-[.20,.06,.085])/[.07,.055,.06],axis=1))*4); c=bl(c,srgb('#4a2a1e'),(.055-V[:,2])/.02*(V[:,1]>.055)*(np.abs(V[:,0])<.06)); c=bl(c,srgb('#4a2a1e'),(V[:,2]-.435)/.01); return c
paint(fox,fxc); rough(fox,.7)
nose=mk('n',ellipsoid((0,.186,.350),(.011,.009,.009),None,12,8)); paint(nose,'#241512'); rough(nose,.2)
fox=merge(fox,eye((-.036,.126,.345),.0098)+eye((.036,.126,.345),.0098)+[nose])
rab=animal('Conejo',[ellipsoid((0,-.02,.075),(.060,.085,.070),None,24,16),ellipsoid((0,.065,.135),(.045,.050,.043),None,24,16),ellipsoid((0,-.105,.06),(.026,.024,.026)),
  tube([(-.018,.050,.165),(-.028,.030,.220),(-.034,.012,.270)],[.017,.019,.008],[.010,.010,.006],n=10,seg=12),tube([(.018,.050,.165),(.026,.036,.225),(.030,.026,.280)],[.017,.019,.008],[.010,.010,.006],n=10,seg=12),
  ellipsoid((-.030,.065,.014),(.017,.035,.014)),ellipsoid((.030,.065,.014),(.017,.035,.014)),ellipsoid((-.052,-.01,.03),(.022,.055,.03)),ellipsoid((.052,-.01,.03),(.022,.055,.03))],.005,5)
def rbc(V,N):
    c=np.tile(srgb('#cbb196'),(len(V),1)); m=np.clip((1-np.linalg.norm((V-[0,-.115,.06])/[.03,.03,.03],axis=1))*4,0,1)[:,None]; c=c*(1-m)+srgb('#fffaf0')*m
    m=np.clip((N[:,1]-.4)*2,0,1)[:,None]*(V[:,2:3]>.185); return c*(1-m)+srgb('#e9a79b')*m
paint(rab,rbc); rough(rab,.75)
nose=mk('n',ellipsoid((0,.113,.137),(.006,.005,.005),None,10,8)); paint(nose,'#c46f6a'); rough(nose,.4); rab=merge(rab,eye((-.033,.093,.147),.0075)+eye((.033,.093,.147),.0075)+[nose])
# venado
leg=lambda x,y:tube([(x,y,.62),(x*1.02,y+.01,.34),(x,y-.01,.16),(x,y,.0)],[.075,.034,.026,.030],n=12,seg=12)
deer=animal('Venado',[ellipsoid((0,-.05,.76),(.150,.36,.175),None,28,20),leg(-.09,.19),leg(.09,.19),leg(-.09,-.28),leg(.09,-.28),tube([(0,.22,.82),(0,.34,1.0),(0,.40,1.17)],[.12,.078,.066],n=12,seg=16),
  ellipsoid((0,.44,1.23),(.078,.10,.082),None,24,16),tube([(0,.48,1.21),(0,.58,1.185),(0,.635,1.175)],[.058,.044,.032],n=8,seg=14),tube([(-.06,.40,1.28),(-.15,.38,1.33),(-.20,.37,1.34)],[.030,.034,.008],[.014,.014,.006],n=8,seg=10,up=(0,1,.2)),tube([(.06,.40,1.28),(.15,.38,1.33),(.20,.37,1.34)],[.030,.034,.008],[.014,.014,.006],n=8,seg=10,up=(0,1,.2)),
  ellipsoid((0,-.42,.80),(.035,.05,.065),rot(-30))],.017,5)
def drc(V,N):
    c=np.tile(srgb('#b0713f'),(len(V),1)); m=np.clip((.66-V[:,2])*6,0,1)*(V[:,2]>.5); c=c*(1-m[:,None]*.6)+srgb('#ecd3b0')*m[:,None]*.6
    m=np.clip((.07-V[:,2])/.02,0,1)[:,None]; return c*(1-m)+srgb('#3a241a')*m
paint(deer,drc); rough(deer,.75)
ex=eye((-.060,.50,1.255),.014)+eye((.060,.50,1.255),.014); nn=mk('n',ellipsoid((0,.662,1.185),(.020,.014,.014),None,12,8)); paint(nn,'#241512'); rough(nn,.2); ex.append(nn)
for s in (-1,1):
    for p,rad in (([(s*.035,.41,1.30),(s*.10,.36,1.44),(s*.15,.37,1.58),(s*.12,.43,1.70)],[.017,.015,.012,.006]),([(s*.105,.365,1.46),(s*.11,.43,1.53),(s*.10,.48,1.60)],[.011,.009,.005]),([(s*.148,.37,1.57),(s*.20,.40,1.64),(s*.215,.42,1.70)],[.010,.008,.004])):
        o=mk('asta',tube(p,rad,n=12,seg=8)); paint(o,'#e2cda6'); rough(o,.6); ex.append(o)
for i in range(16):
    s=-1 if i%2 else 1; x=s*.11; y=-.33+.042*i*.8; z=.84+.03*math.sin(i*2.1); o=mk('m',ellipsoid((x,y,z),(.03,.018,.016),None,8,6)); paint(o,'#f1dcbc'); rough(o,.7); ex.append(o)
deer=merge(deer,ex)

# ---------- luz horneada de la montana ----------
def luz_montana(tris=470000):
    V,F,cu=montana.densa(); me=bpy.data.meshes.new('Montana'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32)); me.update(calc_edges=True); me.validate()
    o=bpy.data.objects.new('Montana',me); bpy.context.scene.collection.objects.link(o)
    d=np.linalg.norm(V-np.array([0,-6,0]),axis=1); q=np.clip((d-30)/150,0,1); g=o.vertex_groups.new(name='lejos'); lv=(q*20).round().astype(int)
    for k in range(1,21): i=np.where(lv==k)[0]; (len(i) and g.add(i.tolist(),k/20,'REPLACE'))
    m=o.modifiers.new('d','DECIMATE'); m.ratio=tris/(2*len(F)); m.vertex_group='lejos'; m.vertex_group_factor=.6; m.use_collapse_triangulate=True; o=apply(o); me=o.data
    from scipy.spatial import cKDTree
    c=co(o); cu=cu[cKDTree(V).query(c)[1]]; me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool)); T=np.empty(len(me.polygons)*3,np.int32); me.loops.foreach_get('vertex_index',T); print('montana',len(c),len(T)//3); return o,T.reshape(-1,3),cu
