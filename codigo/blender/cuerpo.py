import sys; sys.path.insert(0,'./blender')
from lib import *
FEM=globals().get('FEM',0)
rng=np.random.default_rng(4)
TEAL='#3d9686';TEAL_D='#2d7d70';PACK='#2f6b4c';PACK_D='#1f4c37';PANT='#434250';SKIN='#eda883';HAIR='#6a3b25';BOOT='#a85a33';SOLE='#54382a'
body=[];arm=[];head=[]
ZMAP={TEAL:3,TEAL_D:3,PACK:5,PACK_D:5,PANT:4,SKIN:1,HAIR:2,BOOT:6,'#565565':4,'#e9dcc6':7,'#4a4958':4,'#504f60':4,'#7c4227':6,'#22392e':5}
def zona(o,z):
    a=o.data.attributes.get('zona') or o.data.attributes.new('zona','FLOAT','POINT'); a.data.foreach_set('value',np.full(len(o.data.vertices),z,np.float32))
def P(o,c,r,group,z=None):
    paint(o,c); rough(o,r); group.append(o)
    if z is None: z=ZMAP.get(c,0) if isinstance(c,str) else {'jc':3,'pc':5}.get(getattr(c,'__name__',''),None)
    if z is None:
        n=o.name; z=1 if n.startswith('mano') else 4 if n.startswith('pantalon') else 6 if n.startswith('bota') else 3 if n.startswith('capucha') else 5
    zona(o,z); return o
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
if FEM: RX=[.206,.224,.212,.186,.171,.176,.176,.154,.110,.072]; RY=[.146,.162,.156,.136,.130,.135,.130,.113,.090,.072]
def torso_geo(off=0): return tube([(0.004,0,z) for z in Z],[r+off for r in RX],[r+off for r in RY],n=60,seg=72,up=(0,1,0),e=.88)
t=mk('torso',torso_geo())
AL=[(-.150,0,1.335),(-.212,-.005,1.255),(-.246,-.012,1.10),(-.252,.005,.95),(-.243,.028,.862)]
if FEM: AL=[(x+(.020 if z>1.2 else .006),y,z) for x,y,z in AL]
a=mk('brazoL',tube(AL,[r*(.90 if FEM else 1) for r in [.074,.071,.063,.057,.049]],n=50,seg=32,up=(0,1,0)))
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
P(mk('banda',ringtube((.004,0,.822),RX[0]+.001,RY[0]+.001,.0125,rz=.02)),TEAL_D,.7,body)
P(mk('costuraEsp',tube([(.004,-.150,.86),(.004,-.147,1.1),(.004,-.140,1.29)],.0016,n=20,seg=6)),TEAL_D,.7,body)
def cuff(p,d,r,name,g):
    p=np.array(p);d=np.array(d,float);d/=np.linalg.norm(d)
    P(mk(name,tube([p-d*.022,p-d*.012,p+d*.006,p+d*.014],[r*.98,r*1.05,r*1.04,r*.93],n=14,seg=30,up=(0,1,0))),TEAL_D,.7,g)
cuff((-.241,.031,.853),(.09,.25,-.95),.0475,'punoL',body)
# brazo derecho senalando
AR=[(.145,0,1.330),(.215,.006,1.395),(.286,.018,1.500),(.318,.034,1.625),(.323,.046,1.728)]
r=mk('brazoR',tube(AR,[r*(.90 if FEM else 1) for r in [.080,.082,.073,.060,.047]],n=64,seg=40,up=(0,1,0)))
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
    legs.append(mk('pierna',tube([(x0,.0,.82),(x0*1.03,.0,.66),(x1*.98,.012,.46),(x1,.0,.30),(x1*1.02,-.006,.165)],[r*(.90 if FEM else 1) for r in [.090,.084,.073,.069,.068]],[r*(.93 if FEM else 1) for r in [.098,.094,.080,.076,.076]],n=56,seg=32,up=(0,1,0),e=.93)))
p=fuse(legs,'pantalon',.0072,8)
folds(p,.0035,38,12,lambda V:np.exp(-((V[:,2]-.45)/.06)**2)+np.exp(-((V[:,2]-.21)/.045)**2)*1.1+.4*np.exp(-((V[:,2]-.68)/.05)**2),dirv=(.3,.5,1))
P(p,lambda V,N:np.tile(srgb(PANT),(len(V),1))*(1+vnoise(V,6,3,3)[:,None]*.16),.78,body)
for s in (-1,1):
    P(mk('vuelta',tube([(s*.1135,-.006,.135),(s*.1135,-.006,.146),(s*.1135,-.006,.178),(s*.1135,-.006,.190)],[.071,.077,.077,.071],[.078,.085,.085,.078],n=18,seg=36,up=(0,1,0),e=.93)),'#e9dcc6' if FEM else '#565565',.78,body)
    ol=[(-.040,-.055),(.040,-.055),(.042,.05),(-.042,.05)]
    oo=[];m=len(ol)
    def rr(w,h,r,k=6):
        out=[]
        for cx,cy,a0 in ((w-r,-h+r,-90),(w-r,h-r,0),(-w+r,h-r,90),(-w+r,-h+r,180)):
            for q in range(k): a=math.radians(a0+90*q/(k-1)); out.append((cx+r*math.cos(a),cy+r*math.sin(a)))
        return out
    P(mk('cargo',pillow(rr(.045,.056,.012),.016,.007,(s*(.156 if FEM else .163),.0,.585),(0,1,0),(s*.09,0,1),(s,0,0))),'#4a4958',.78,body)
    P(mk('cargoT',pillow(rr(.047,.017,.008),.010,.005,(s*(.168 if FEM else .176),.0,.628),(0,1,0),(s*.09,0,1),(s,0,0))),'#504f60',.78,body)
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

if FEM: # toques extra: ribete peludo en la capucha y parche de estrella
    q=np.linspace(0,2*np.pi,72,endpoint=False); bk=np.clip(-np.sin(q),0,1)
    pts=np.column_stack([np.cos(q)*.106,np.sin(q)*.094-.022-.018*bk,1.478+.030*bk])
    pel=fuse([mk('pel',tube(pts,.021,.024,closed=True,seg=16,up=(0,0,1)))],'peluche',.0048,1)
    V=co(pel);N=nor(pel); setco(pel,V+N*(vnoise(V,46,4,2)*.011+vnoise(V,20,2,2)*.007)[:,None]); P(pel,'#f3e7d3',.9,body,7)
    st=[]
    for k in range(10):
        a=math.pi/2+k*math.pi/5; r=.030 if k%2==0 else .0155; st.append((r*math.cos(a),r*math.sin(a)))
    P(mk('parche',pillow(st,.010,.004,(cx,-.272,1.250),U,W,D,dome=.003),sub=1),'#f3e7d3',.6,body,7)
B=join(body,'Cuerpo');A_=join(arm,'Brazo')
