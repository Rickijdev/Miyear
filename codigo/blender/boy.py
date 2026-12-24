import sys; sys.path.insert(0,'./blender')
from lib import *
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=np.random.default_rng(4)
TEAL='#3d9686';TEAL_D='#2d7d70';PACK='#2f6b4c';PACK_D='#1f4c37';PANT='#434250';SKIN='#eda883';HAIR='#6a3b25';BOOT='#a85a33';SOLE='#54382a'
body=[];arm=[];head=[]
def P(o,c,r,group): paint(o,c); rough(o,r); group.append(o); return o
# ---------- chaqueta ----------
def folds(o,amp,f,seed,mask=None,dirv=(0,.35,1)):
    V=co(o);N=nor(o); d=np.array(dirv); 
    n=vnoise(V,5,seed,2)
    w=np.sin((V@d)*f+n*5.0+V[:,0]*6); w=np.sign(w)*np.abs(w)**.8
    m=1 if mask is None else mask(V)
    setco(o,V+N*(amp*w*m)[:,None])
Z=[.812,.835,.90,1.0,1.10,1.20,1.29,1.35,1.40,1.44]
RX=[.198,.212,.211,.203,.198,.200,.198,.172,.118,.075]
RY=[.142,.155,.156,.150,.146,.146,.138,.120,.095,.075]
def torso_geo(off=0): return tube([(0.004,0,z) for z in Z],[r+off for r in RX],[r+off for r in RY],n=60,seg=72,up=(0,1,0),e=.88)
t=mk('torso',torso_geo())
AL=[(-.150,0,1.335),(-.212,-.005,1.255),(-.246,-.012,1.10),(-.252,.005,.95),(-.243,.028,.862)]
a=mk('brazoL',tube(AL,[.074,.071,.063,.057,.049],n=50,seg=32,up=(0,1,0)))
j=fuse([t,a],'chaqueta',.0075,8)
folds(j,.0032,34,1,lambda V:np.clip((np.abs(V[:,0])-.17)/.05,0,1)*np.clip((1.34-V[:,2])/.1,0,1))
folds(j,.0028,26,2,lambda V:np.exp(-((V[:,2]-.90)/.07)**2))
def jc(V,N):
    c=np.tile(srgb(TEAL),(len(V),1)); n=vnoise(V,3,5,2)[:,None]; return c*(1+n*.10)
P(j,jc,.66,body)
# banda inferior, puno
def ringtube(c,rx,ry,r,e=.88,seg=72,rz=None,tilt=None):
    b=np.linspace(0,2*np.pi,seg,endpoint=False)
    p=np.column_stack([spow(np.cos(b),e)*rx,spow(np.sin(b),e)*ry,0*b])
    if tilt is not None: p=p@tilt.T
    return tube(p+np.array(c),r,rz or r,closed=True,seg=14,up=(0,0,1))
P(mk('banda',ringtube((.004,0,.822),.199,.143,.0125,rz=.02)),TEAL_D,.7,body)
P(mk('costuraEsp',tube([(.004,-.150,.86),(.004,-.147,1.1),(.004,-.140,1.29)],.0016,n=20,seg=6)),TEAL_D,.7,body)
def cuff(p,d,r,name,g):
    p=np.array(p);d=np.array(d,float);d/=np.linalg.norm(d)
    P(mk(name,tube([p-d*.022,p-d*.012,p+d*.006,p+d*.014],[r*.98,r*1.05,r*1.04,r*.93],n=14,seg=30,up=(0,1,0))),TEAL_D,.7,g)
cuff((-.241,.031,.853),(.09,.25,-.95),.0475,'punoL',body)
# brazo derecho senalando
AR=[(.145,0,1.330),(.215,.006,1.395),(.286,.018,1.500),(.318,.034,1.625),(.323,.046,1.728)]
r=mk('brazoR',tube(AR,[.080,.082,.073,.060,.047],n=64,seg=40,up=(0,1,0)))
folds(r,.0045,46,7,lambda V:np.clip((V[:,2]-1.36)/.08,0,1)*np.clip((1.74-V[:,2])/.08,0,1),dirv=(.75,.1,.65))
P(r,jc,.66,arm)
P(mk('costuraHombro',ringtube((.171,.0015,1.352),.0795,.0795,.0022,e=1,seg=48,tilt=rot(0,45,0))),TEAL_D,.7,arm)
cuff((.323,.047,1.737),(.02,.1,1),.046,'punoR',arm)
# capucha detras del cuello
hood=[]
b=np.linspace(0,2*np.pi,64,endpoint=False)
pts=np.column_stack([np.cos(b)*.103,np.sin(b)*.092-.020,1.440+np.sin(b)*-.004+.0*b])
back=np.clip(-np.sin(b),0,1)
pts[:,2]+=.012*back; pts[:,1]-=.012*back
hood.append(mk('h1',tube(pts,.034+.020*back,.050+.024*back,closed=True,seg=24,up=(0,0,1))))
hood.append(mk('h2',ellipsoid((0,-.118,1.425),(.130,.056,.072),rot(16),40,24,.9)))
h=fuse(hood,'capucha',.006,10)
folds(h,.002,30,9)
P(h,lambda V,N:jc(V,N)*1.05,.66,body)
P(mk('costuraCap',tube([(0,-.150,1.512),(0,-.176,1.475),(0,-.181,1.42),(0,-.163,1.362)],.0015,n=20,seg=6)),TEAL_D,.7,body)
# cierre, cuello y bolsillos (de frente)
def front(z,x,off=0):
    rx=np.interp(z,Z,RX);ry=np.interp(z,Z,RY); return ry*max(1e-3,1-abs((x-.004)/rx)**2.27)**.44+off
P(mk('tapeta',tube([(.004,front(z,.004)-.001,z) for z in (.815,.9,1.0,1.1,1.2,1.3,1.37)],.016,.006,n=40,seg=16,up=(0,1,0),e=.7)),TEAL_D,.68,body)
P(mk('cierre',tube([(.004,front(z,.004)+.0045,z) for z in (.82,.9,1.0,1.1,1.2,1.3,1.365)],.0038,.003,n=40,seg=8,up=(0,1,0))),'#c9b27c',.4,body)
P(mk('tirador',ellipsoid((.004,.128,1.352),(.006,.005,.014),None,16,10)),'#d9c083',.35,body)
for s in (-1,1):
    x=.004+s*.105; o=[(x+s*.030*0+u*.042,1*w) for u,w in ((-1,.93),(1,.945),(1,.965),(-1,.95))]
    P(mk('bolsillo',tube([(.004+s*.062,front(.985,.066)+.001,.985),(.004+s*.095,front(.965,.099)+.001,.955),(.004+s*.125,front(.93,.129)+.0005,.915)],.010,.006,n=20,seg=14,up=(0,1,0))),TEAL_D,.68,body)
for s in (-1,1):
    P(mk('cordon',tube([(s*.035,.098,1.425),(s*.040,.128,1.385),(s*.041,.137,1.32),(s*.040,.1455,1.262)],.0042,n=24,seg=10)),'#e6dcc4',.6,body)
    P(mk('cordonP',ellipsoid((s*.040,.147,1.252),(.0065,.0065,.012),None,14,10)),'#c9b27c',.45,body)
# ---------- pantalon ----------
legs=[]
legs.append(mk('cadera',ellipsoid((.002,0,.80),(.178,.118,.11),None,40,24,.85)))
for s,x0,x1 in ((-1,-.092,-.112),(1,.092,.112)):
    legs.append(mk('pierna',tube([(x0,.0,.82),(x0*1.03,.0,.66),(x1*.98,.012,.46),(x1,.0,.30),(x1*1.02,-.006,.165)],[.090,.084,.073,.069,.068],[.098,.094,.080,.076,.076],n=56,seg=32,up=(0,1,0),e=.93)))
p=fuse(legs,'pantalon',.0072,8)
folds(p,.0035,38,12,lambda V:np.exp(-((V[:,2]-.45)/.06)**2)+np.exp(-((V[:,2]-.21)/.045)**2)*1.1+.4*np.exp(-((V[:,2]-.68)/.05)**2),dirv=(.3,.5,1))
P(p,lambda V,N:np.tile(srgb(PANT),(len(V),1))*(1+vnoise(V,6,3,3)[:,None]*.16),.78,body)
for s in (-1,1):
    P(mk('vuelta',tube([(s*.1135,-.006,.135),(s*.1135,-.006,.146),(s*.1135,-.006,.178),(s*.1135,-.006,.190)],[.071,.077,.077,.071],[.078,.085,.085,.078],n=18,seg=36,up=(0,1,0),e=.93)),'#565565',.78,body)
    ol=[(-.040,-.055),(.040,-.055),(.042,.05),(-.042,.05)]
    oo=[];m=len(ol)
    def rr(w,h,r,k=6):
        out=[]
        for cx,cy,a0 in ((w-r,-h+r,-90),(w-r,h-r,0),(-w+r,h-r,90),(-w+r,-h+r,180)):
            for q in range(k): a=math.radians(a0+90*q/(k-1)); out.append((cx+r*math.cos(a),cy+r*math.sin(a)))
        return out
    P(mk('cargo',pillow(rr(.045,.056,.012),.016,.007,(s*.163,.0,.585),(0,1,0),(s*.09,0,1),(s,0,0))),'#4a4958',.78,body)
    P(mk('cargoT',pillow(rr(.047,.017,.008),.010,.005,(s*.176,.0,.628),(0,1,0),(s*.09,0,1),(s,0,0))),'#504f60',.78,body)
# ---------- botas ----------
for s in (-1,1):
    R=rot(0,0,-s*13); c=np.array([s*.116,0,0])
    def L(pts): return [tuple(R@np.array(q)+c) for q in pts]
    b1=mk('cana',tube(L([(0,-.022,.045),(0,-.022,.10),(0,-.018,.165)]),[.062,.060,.062],[.070,.066,.068],n=24,seg=32,up=tuple(R@np.array([0,1,0]))))
    b2=mk('empeine',ellipsoid(tuple(R@np.array([0,.045,.045])+c),(.064,.115,.050),R,36,24,.85))
    b3=mk('talon',ellipsoid(tuple(R@np.array([0,-.045,.055])+c),(.062,.060,.052),R,30,20,.85))
    bt=fuse([b1,b2,b3],'bota',.0062,7)
    V=co(bt);V[:,2]=np.maximum(V[:,2],.020);setco(bt,V)
    P(bt,lambda V,N:np.tile(srgb(BOOT),(len(V),1))*(1+vnoise(V,9,2,2)[:,None]*.18),.55,body)
    out=[]
    for q in np.linspace(0,2*np.pi,48,endpoint=False):
        y=.032+math.sin(q)*.132; w=.066+.008*math.sin(q+.4); out.append((spow(math.cos(q),.75)*w,.032+spow(math.sin(q),.85)*.134))
    P(mk('suela',pillow(out,.030,.008,tuple(c),tuple(R@np.array([1,0,0])),tuple(R@np.array([0,1,0])),(0,0,1))),SOLE,.8,body)
    P(mk('ribete',tube([tuple(R@np.array([u*1.0,v,.0335])+c) for u,v in out],.0042,closed=True,seg=8,up=(0,0,1))),'#d29a63',.6,body)
    P(mk('collarin',tube([tuple(R@np.array([math.cos(q)*.062,-.018+math.sin(q)*.068,.142])+c) for q in np.linspace(0,2*np.pi,36,endpoint=False)],.0085,.012,closed=True,seg=10,up=(0,0,1))),'#7c4227',.6,body)
    for k in range(4):
        y=.052+k*.020; z=.112-k*.0105 if k else .118
        P(mk('cordonB',tube(L([(-.030,y-.004,z-.010),(0,y+.004,z+.0015),(.030,y-.004,z-.010)]),.0042,n=14,seg=8)),'#e8cf9f',.6,body)
# ---------- mochila ----------
cx=-.012
def arch(w,h,top,k=30):
    out=[]; r=.045
    for q in np.linspace(-90,0,8): out.append((w-r+r*math.cos(math.radians(q)),-h+r+r*math.sin(math.radians(q))))
    for q in np.linspace(0,180,k): out.append((spow(math.cos(math.radians(q)),.80)*w*(1-.06*math.sin(math.radians(q))),h-top+spow(math.sin(math.radians(q)),.85)*top))
    for q in np.linspace(180,270,8): out.append((-w+r+r*math.cos(math.radians(q)),-h+r+r*math.sin(math.radians(q))))
    return out
U=(1,0,0);W=(0,-.035,1);D=(0,-1,-.0)
main=arch(.142,.226,.135)
m=mk('mochila',pillow(main,.140,.045,(cx,-.118,1.128),U,W,D,dome=.018,layers=8),sub=1)
folds(m,.0022,22,21)
pc=lambda V,N:np.tile(srgb(PACK),(len(V),1))*(1+vnoise(V,4,8,3)[:,None]*.18)
P(m,pc,.68,body)
def outl(o,s,y,dz=0,sx=None): return [(cx+u*(sx or s),y-.035*(w*s+dz),1.128+w*s+dz) for u,w in o]
P(mk('vivo',tube(outl(main,.90,-.2515),.0036,closed=True,seg=8,up=(0,1,0))),PACK_D,.75,body)
P(mk('cierreM',tube(outl(main,1.004,-.196),.0048,.007,closed=True,seg=8,up=(0,1,0))),PACK_D,.75,body)
def rr(w,h,r,k=7):
    out=[]
    for ccx,cy,a0 in ((w-r,-h+r,-90),(w-r,h-r,0),(-w+r,h-r,90),(-w+r,-h+r,180)):
        for q in range(k): a=math.radians(a0+90*q/(k-1)); out.append((ccx+r*math.cos(a),cy+r*math.sin(a)))
    return out
P(mk('bols',pillow(rr(.113,.092,.028),.050,.020,(cx,-.250,1.022),U,W,D,dome=.008),sub=1),pc,.68,body)
P(mk('solapa',pillow(rr(.117,.032,.016),.026,.013,(cx,-.284,1.106),U,(0,-.06,1),D,dome=.004),sub=1),lambda V,N:pc(V,N)*1.12,.66,body)
P(mk('vivoB',tube([(cx+u,-.288-.035*w,1.076+w) for u,w in ((-.112,.001),(-.05,-.003),(0,-.004),(.05,-.003),(.112,.001))],.0030,n=24,seg=8)),PACK_D,.75,body)
for s in (-1,1):
    P(mk('lateral',ellipsoid((cx+s*.158,-.170,1.035),(.030,.048,.078),None,28,20,.72)),lambda V,N:pc(V,N)*.95,.7,body)
    P(mk('elast',tube([(cx+s*.158+math.cos(q)*.0285,-.170+math.sin(q)*.046,1.098) for q in np.linspace(0,2*np.pi,24,endpoint=False)],.0055,closed=True,seg=8,up=(0,0,1))),PACK_D,.75,body)
P(mk('asa',tube([(cx-.032,-.165,1.345),(cx-.026,-.205,1.372),(cx+.026,-.205,1.372),(cx+.032,-.165,1.345)],.006,.009,n=24,seg=10,up=(0,1,0))),PACK_D,.7,body)
P(mk('fondo',pillow(rr(.136,.028,.026),.130,.03,(cx,-.124,.925),U,W,D,dome=.012),sub=1),lambda V,N:pc(V,N)*.86,.72,body)
# correas: suben por la espalda, hombros y pecho
for s in (-1,1):
    pts=[(cx+s*.075,-.150,1.315),(s*.094,-.128,1.372),(s*.112,-.070,1.412),(s*.120,0,1.420),(s*.124,.062,1.392)]
    for z,x in ((1.31,.126),(1.22,.130),(1.12,.138),(1.04,.152)): pts.append((s*x+.004*s,front(z,s*x)+.006,z))
    pts+= [(s*.196,.045,.985),(s*.200,-.05,.972),(s*.165,-.135,.968)]
    n=90; C=catmull(np.array(pts),n)
    c0=np.array([0,0,1.15]); ups=[]
    for q in C:
        u=np.array([q[0]*1.0,q[1],0 if q[2]<1.33 else (q[2]-1.33)*2.4]); 
        ups.append(u/np.linalg.norm(u))
    w=np.interp(np.arange(n)/n,[0,.45,.72,.8,1],[.024,.025,.022,.0125,.0125]); th=np.interp(np.arange(n)/n,[0,.45,.72,.8,1],[.010,.010,.009,.005,.005])
    P(mk('correa',tube(C,w,th,smoothpath=False,seg=16,up=np.array(ups),e=.7)),lambda V,N:pc(V,N)*.92,.7,body)
    z=1.17; P(mk('hebilla',ellipsoid((s*.138,front(z,s*.134)+.016,z),(.024,.007,.014),rot(-4,0,-s*28),20,14,.5)),'#22392e',.45,body)
zc=1.225
P(mk('pectoral',tube([(x,front(zc,x)+.0135,zc) for x in np.linspace(-.115,.115,9)],.0085,.0035,n=30,seg=10,up=(0,1,0),e=.7)),PACK_D,.7,body)
P(mk('pectoralH',ellipsoid((.004,front(zc,.004)+.018,zc),(.019,.007,.013),None,20,14,.5)),'#d9b45c',.4,body)
# ---------- manos ----------
def hand(parts,name,g,vox=.0032):
    o=fuse([mk('x',q) for q in parts],name,vox,5)
    P(o,lambda V,N:np.tile(srgb(SKIN),(len(V),1))*(1+vnoise(V,14,3,1)[:,None]*.06),.55,g)
c=np.array([-.236,.043,.800]); A=lambda *q:tuple(c+np.array(q))
hand([ellipsoid(A(0,0,0),(.021,.034,.040),rot(6,0,0),24,16,.9),tube([A(.0,.0,.03),A(-.003,-.006,.075)],[.026,.027],n=6,seg=16)]+
     [tube([A(0,y,-.022),A(.002,y+.003,-.050),A(.010,y+.006,-.071),A(.021,y+.006,-.080)],[.0112,.0108,.0098,.0085],n=12,seg=12) for y in (-.024,-.008,.009,.025)]+
     [tube([A(.005,.026,.012),A(.018,.043,-.010),A(.024,.046,-.034)],[.0125,.0112,.0095],n=10,seg=12)],'manoL',body)
c=np.array([.327,.056,1.790])
hand([ellipsoid(A(0,0,0),(.033,.026,.034),rot(0,6,0),28,18,.88),tube([A(-.003,-.006,-.06),A(0,-.003,-.02)],[.026,.027],n=6,seg=16),
      tube([A(-.017,.002,.018),A(-.018,.004,.050),A(-.016,.007,.082),A(-.013,.010,.104)],[.0128,.0122,.0112,.0098],n=16,seg=14)]+
     [tube([A(x,-.004,.022),A(x+.001,.014,.038),A(x+.001,.033,.026),A(x,.032,.004),A(x,.020,-.006)],[.0125,.0125,.012,.0112,.010],n=16,seg=12) for x in (.004,.020,.033)]+
     [tube([A(-.030,.010,-.020),A(-.030,.032,-.004),A(-.012,.043,.010),A(.008,.044,.014)],[.0128,.0122,.0115,.010],n=14,seg=12)],'manoR',arm,.003)
# ---------- cabeza ----------
H=np.array([0,.012,1.625])
def hp(x,y,z): return (H[0]+x,H[1]+y,H[2]+z)
sk=[mk('craneo',ellipsoid(hp(0,-.006,.012),(.101,.110,.116),None,40,28)),
    mk('cara',ellipsoid(hp(0,.012,-.040),(.086,.092,.080),None,40,28,.95)),
    mk('mejL',ellipsoid(hp(-.045,.055,-.034),(.036,.036,.034),None,20,14)),mk('mejR',ellipsoid(hp(.045,.055,-.034),(.036,.036,.034),None,20,14)),
    mk('menton',ellipsoid(hp(0,.066,-.093),(.034,.028,.024),None,20,14)),
    mk('nariz',ellipsoid(hp(0,.108,-.016),(.0150,.017,.0140),None,20,14)),mk('nariz2',tube([hp(0,.095,.022),hp(0,.108,-.006)],[.008,.011],n=6,seg=12)),
    mk('cuello',tube([(0,.0,1.40),(0,.0,1.47),(0,.004,1.54)],[.056,.052,.054],n=12,seg=24))]
for s in (-1,1):
    sk.append(mk('oreja',ellipsoid(hp(s*.102,-.004,-.018),(.013,.024,.031),rot(0,s*10,s*-22),24,18)))
sk=fuse(sk,'piel',.0042,9)
# cuencas suaves
V=co(sk);N=nor(sk)
for s in (-1,1):
    d=np.linalg.norm((V-np.array(hp(s*.040,.098,.010)))/np.array([.026,.03,.028]),axis=1); V-=N*(.0065*np.exp(-d**2))[:,None]
    e=np.linalg.norm((V-np.array(hp(s*.112,.002,-.018)))/np.array([.012,.012,.017]),axis=1); V-=N*(.006*np.exp(-e**2))[:,None]
setco(sk,V)
def skc(V,N):
    c=np.tile(srgb(SKIN),(len(V),1)); bl=srgb('#e07b62')
    for s in (-1,1):
        for q,r,k in ((hp(s*.056,.085,-.034),.026,.55),(hp(s*.112,0,-.018),.026,.55)):
            w=k*np.exp(-(np.linalg.norm(V-np.array(q),axis=1)/r)**2)[:,None]; c=c*(1-w)+bl*w
    w=.5*np.exp(-(np.linalg.norm(V-np.array(hp(0,.132,-.018)),axis=1)/.016)**2)[:,None]; return c*(1-w)+bl*w
P(sk,skc,.52,head)
def face_y(x,z):
    # superficie de la cara por raycast
    from mathutils.bvhtree import BVHTree
    global _bvh
    if '_bvh' not in globals(): _bvh=BVHTree.FromObject(sk,bpy.context.evaluated_depsgraph_get())
    h=_bvh.ray_cast(Vector((H[0]+x,1,H[2]+z)),Vector((0,-1,0))); return h[0].y-H[1]
for s in (-1,1):
    ex,ez=s*.039,.008; ey=face_y(ex,ez)
    R=rot(0,0,-s*10); ec=np.array(hp(ex,ey-.0085,ez))
    o=mk('ojo',ellipsoid(ec,(.0205,.0150,.0245),R,64,48))
    look=np.array([.10,1,.22]); 
    def ec_(V,N,ec=ec,R=R,s=s):
        L=((V-ec)@R)/np.array([.0205,.0150,.0245]); f=np.array([.10-s*.05,0,.16]); d=np.sqrt((L[:,0]-f[0])**2+((L[:,2]-f[2])*1.08)**2); fr=L[:,1]>0
        c=np.tile(srgb('#fbf6ee'),(len(V),1))
        def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return (t*t*(3-2*t))[:,None]
        ir=1-ss(.60,.66,d); c=c*(1-ir)+srgb('#4a2614')*ir
        i2=1-ss(.44,.60,d); lo=np.clip(.55-(L[:,2]-f[2]),0,1)[:,None]; c=c*(1-i2)+(srgb('#8a4f28')*lo+srgb('#4a2614')*(1-lo))*i2
        pu=1-ss(.30,.35,d); c=c*(1-pu)+srgb('#120a08')*pu
        c[~fr]=srgb('#fbf6ee'); return c
    P(o,ec_,.12,head)
    q=ec+R@np.array([(.10-s*.05+.20)*.0205,.0150*.93,(.16+.26)*.0245]); P(mk('brillo',ellipsoid(q,(.0040,.0018,.0046),R,14,10)),'#ffffff',.2,head)
    q=ec+R@np.array([(.10-s*.05-.20)*.0205,.0150*.95,(.16-.24)*.0245]); P(mk('brillo2',ellipsoid(q,(.0019,.0012,.0022),R,12,8)),'#ffffff',.2,head)
    # parpado y pestana
    lid=[];
    for k in np.linspace(18,162,17):
        a=math.radians(k); q=ec+R@np.array([math.cos(a)*.0212,.0100*(.55+.45*math.sin(a))+.0,math.sin(a)*.0238+.001]); lid.append(q)
    P(mk('pestana',tube(lid,.0026,.0030,smoothpath=False,seg=10)),'#2a1610',.6,head)
    P(mk('parpado',tube([q+np.array([0,-.002,.0040]) for q in lid],.0052,.0058,smoothpath=False,seg=12)),SKIN,.52,head)
    # ceja
    br=[]
    for k,(x,z) in enumerate(((.019,.0525),(.032,.0565),(.047,.0530),(.061,.042))): br.append(hp(s*x,face_y(s*x,z)+.0015,z+.002*(s>0)))
    P(mk('ceja',tube(br,[.0050,.0068,.0060,.0028],[.004,.005,.0045,.0025],n=24,seg=12,up=(0,1,0))),'#4f2a19',.7,head)
# sonrisa
sm=[]
for x in np.linspace(-.030,.030,13):
    z=-.058+((abs(x)/.030)**2)*.0115+x*.05; sm.append(hp(x,face_y(x,z)+.0004,z))
rr_=np.interp(np.linspace(-1,1,13),[-1,-.6,0,.6,1],[.0014,.0030,.0040,.0030,.0014])
P(mk('boca',tube(sm,rr_,rr_*.75,smoothpath=False,seg=10,up=(0,1,0))),'#7a2f28',.5,head)
low=[]
for x in np.linspace(-.014,.014,7):
    z=-.0695+((abs(x)/.03)**2)*.01; low.append(hp(x,face_y(x,z)-.0008,z))
P(mk('labio',tube(low,[.001,.0028,.0036,.0038,.0036,.0028,.001],smoothpath=False,seg=10)),'#d98468',.5,head)
# ---------- pelo ----------
hs=[]
cap=mk('cap',ellipsoid(hp(0,-.022,.022),(.1085,.108,.115),None,40,28)); hs.append(cap)
hs.append(mk('nuca',ellipsoid(hp(0,-.052,-.045),(.080,.056,.062),None,30,20)))
Hc=np.array(hp(0,-.014,.016)); Hr=np.array([.108,.116,.121])
def onh(az,el,l): 
    a,e=math.radians(az),math.radians(el); d=np.array([math.cos(e)*math.cos(a),math.cos(e)*math.sin(a),math.sin(e)]); return Hc+d*(Hr+l)
def lock(az0,el0,az1,el1,w,th,lift=0,tip=0.0,bend=0,drop=0):
    n=7;P_=[];ups=[]
    for k in range(n):
        t=k/(n-1); az=az0+(az1-az0)*t+bend*math.sin(t*math.pi); el=el0+(el1-el0)*t
        q=onh(az,el,lift*math.sin(t*math.pi*.8)+tip*t**3); q[2]-=drop*t**3; P_.append(q); u=q-Hc; ups.append(u/np.linalg.norm(u))
    prof=np.array([.55,.9,1,1,.88,.62,.14])
    n2=22; C=catmull(np.array(P_),n2); UU=catmull(np.array(ups),n2); pr=catmull(np.column_stack([prof,prof,prof]),n2)[:,0].clip(.08)
    return mk('l',tube(C,w*pr,th*pr,smoothpath=False,seg=12,up=UU))
# coronilla hacia afuera (atras y lados)
for ring,(e0,e1,cnt,w,th,tip) in enumerate(((74,18,13,.026,.013,.004),(50,-14,15,.024,.012,.006),(22,-40,13,.022,.011,.005))):
    for k in range(cnt):
        az=150+240*(k+.5*(ring%2))/(cnt-1)+rng.uniform(-6,6)
        side=abs(((az-270+180)%360)-180)
        end=e1 if side<62 else max(e1,-6)
        if ring==2 and side>75: continue
        hs.append(lock(az-26,e0+rng.uniform(-4,4),az+8,end+rng.uniform(-7,5),w*rng.uniform(.9,1.15),th*rng.uniform(.9,1.2),.004,tip+rng.uniform(0,.006),rng.uniform(-6,6)))
# copete al frente, peinado de lado
for k,az in enumerate(np.linspace(28,152,10)):
    hs.append(lock(230-k*4,86,az+14,38+6*math.sin(k*1.7),.027,.016,.013,.013+.005*math.sin(k*2.3),-14))
for k,az in enumerate(np.linspace(40,140,7)):
    hs.append(lock(az-30,72,az+10,30+5*math.cos(k*2.1),.021,.013,.010,.014,-8))
for s,az in ((1,6),(-1,174)):
    hs.append(lock(az+s*12,42,az+s*3,-14,.020,.010,.002,-.004)); hs.append(lock(az-s*10,40,az-s*12,-6,.021,.010,.003,.001))
# puntas arriba
for az,el,l in ((60,66,.026),(100,72,.022),(20,58,.026),(140,62,.020),(330,56,.016),(200,56,.015),(-5,34,.014)):
    hs.append(lock(az+150 if el>60 else az+20,84 if el>60 else el+24,az,el-18,.018,.013,.012,l))
hair=fuse(hs,'pelo',.0036,4,.45)
def hc(V,N):
    d=V-Hc; az=np.arctan2(d[:,1],d[:,0]); n=vnoise(np.column_stack([az*2.4,d[:,2]*3,d[:,0]*4]),3,4,3)[:,None]
    t=np.clip((V[:,2]-1.55)/.22,0,1)[:,None]
    return (srgb('#5a3120')*(1-t)+srgb('#7f4a2e')*t)*(1+n*.30)
P(hair,hc,.55,head)
# posar cabeza: mira arriba y hacia el dedo
piv=np.array([0,.0,1.505])
R=rot(0,0,-14)@rot(9,0,0)@rot(0,-3,0)
for o in head:
    if o.name.startswith('piel'):
        V=co(o); w=np.clip((V[:,2]-1.47)/.06,0,1)[:,None]; w=w*w*(3-2*w); setco(o,V*(1-w)+((V-piv)@R.T+piv)*w)
    else: xform(o,R,piv)
B=join(body,'Chico_Cuerpo');A_=join(arm,'Chico_Brazo');C_=join(head,'Chico_Cabeza')
if __name__=='__main__' and '--prev' in sys.argv:
    pass
