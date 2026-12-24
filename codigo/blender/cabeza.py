# Cabeza compartida: rostro simple, expresiones, peinados y accesorios
H=np.array([0,.012,1.625])
def hp(x,y,z): return (H[0]+x,H[1]+y,H[2]+z)
piv=np.array([0,.0,1.505]); RC=rot(0,0,-14)@rot(9,0,0)@rot(0,-3,0)
PZ={} # nombre -> objeto
def lista(nombre,obs):
    o=join(obs,nombre); xform(o,RC,piv); PZ[nombre]=o; return o
# --- piel: cabeza lisa y redondeada, nariz de boton
sk=[mk('craneo',ellipsoid(hp(0,-.004,.012),(.102,.110,.116),None,40,28)),mk('cara',ellipsoid(hp(0,.014,-.034),(.097,.097,.084),None,40,28)),
    mk('nariz',ellipsoid(hp(0,.110,-.022),(.0115,.0125,.0105),None,20,14)),mk('cuello',tube([(0,.0,1.40),(0,.0,1.47),(0,.004,1.54)],[.054,.050,.052],n=12,seg=24))]
for s in (-1,1): sk.append(mk('oreja',ellipsoid(hp(s*.106,-.004,-.022),(.013,.022,.027),rot(0,s*10,s*-22),24,18)))
sk=fuse(sk,'piel',.0042,14)
def skc(V,N):
    c=np.tile(srgb(SKIN),(len(V),1)); bl=srgb('#ea6f5f')
    for s in (-1,1):
        w=.62*np.exp(-(np.linalg.norm((V-np.array(hp(s*.063,.085,-.034)))/np.array([.021,.05,.0155]),axis=1))**2.6)[:,None]; c=c*(1-w)+bl*w
        w=.35*np.exp(-(np.linalg.norm(V-np.array(hp(s*.112,0,-.02)),axis=1)/.022)**2)[:,None]; c=c*(1-w)+bl*w
    return c
g_=[]; P(sk,skc,.55,g_,1)
from mathutils.bvhtree import BVHTree
_bv=BVHTree.FromObject(sk,bpy.context.evaluated_depsgraph_get())
def fy(x,z): h=_bv.ray_cast(Vector((H[0]+x,1,H[2]+z)),Vector((0,-1,0))); return h[0].y-H[1]
TINTA='#3b2119'
def cinta(q,r,col,nm,z=0,k=.55): return P(mk(nm,tube([hp(x,fy(x,w)+.0004,w) for x,w in q],r,np.asarray(r)*k,smoothpath=False,seg=10,up=(0,1,0))),col,.45,[],z)
for s,L in ((-1,'I'),(1,'D')):
    ex,ez=s*.041,-.004
    arco=[(ex+.0175*math.cos(math.radians(a)),ez+.0155*math.sin(math.radians(a))) for a in np.linspace(8,172,19)]
    arc=cinta(arco,np.interp(np.linspace(0,1,19),[0,.12,.5,.88,1],[.0022,.0042,.0050,.0042,.0022]),TINTA,'arco')
    ey=fy(ex,ez+.004); R=rot(0,0,-s*14); ec=np.array(hp(ex,ey-.0012,ez+.004))
    d1=P(mk('punto',ellipsoid(ec,(.0098,.0050,.0138),R,28,20)),TINTA,.16,[],0)
    br=P(mk('br',ellipsoid(ec+R@np.array([.0030,.0046,.0052]),(.0031,.0014,.0036),R,12,8)),'#ffffff',.2,[],0)
    lista('arco'+L,[arc]); lista('punto'+L,[d1,br])
    pes=[]
    for a,l in ((22,.0095),(48,.0080)):
        a=math.radians(a); x0,z0=ex+s*.0165*math.cos(a),ez+.002+.0150*math.sin(a); x1,z1=x0+s*l*math.cos(a*.8),z0+l*math.sin(a*.9)
        pes.append(cinta([(x0+(x1-x0)*t,z0+(z1-z0)*t) for t in (0,.35,.7,1)],np.array([.0024,.0022,.0017,.0009]),TINTA,'pes'))
    lista('pestana'+L,pes)
son=[(x,-.060+((abs(x)/.027)**2)*.0125) for x in np.linspace(-.027,.027,15)]
lista('sonrisa',[cinta(son,np.interp(np.linspace(-1,1,15),[-1,-.8,0,.8,1],[.0020,.0034,.0038,.0034,.0020]),'#7a2f2a','boca')])
# boca abierta en forma de D
ot=[(x,-.0475-.0030*(1-(x/.026)**2)) for x in np.linspace(.026,-.026,11)]+[(-.026*math.cos(a),-.0480-.0245*math.sin(a)) for a in np.linspace(.12,math.pi-.12,17)]
def parche(ol,col,off,nm):
    ol=np.array(ol); c=ol.mean(0); V=[];F=[];n=len(ol)
    for k in (1.0,.93,.7,.4):
        for x,z in c+(ol-c)*k: V.append(hp(x,fy(x,z)+off*(1 if k<1 else -1.2),z))
    for i in range(3):
        for j in range(n): F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    x,z=c; V.append(hp(x,fy(x,z)+off,z)); t=len(V)-1
    for j in range(n): F.append((3*n+j,3*n+(j+1)%n,t))
    return P(mk(nm,(np.array(V),F)),col,.5,[],0)
len_=[(.0150*math.cos(a),-.0665+.0062*math.sin(a)-.0012) for a in np.linspace(0,2*math.pi,20,endpoint=False)]
lista('risa',[parche(ot,'#74241f',.0012,'boca'),parche(len_,'#e8776f',.0021,'lengua')])
# ---------- peinados ----------
rng=np.random.default_rng(4)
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
def hc(V,N):
    d=V-Hc; az=np.arctan2(d[:,1],d[:,0]); n=vnoise(np.column_stack([az*2.4,d[:,2]*3,d[:,0]*4]),3,4,3)[:,None]
    t=np.clip((V[:,2]-1.50)/.27,0,1)[:,None]
    return (srgb('#5a3120')*(1-t)+srgb('#7f4a2e')*t)*(1+n*.30)
def base(): return [mk('cap',ellipsoid(hp(0,-.022,.022),(.1085,.108,.115),None,40,28)),mk('nuca',ellipsoid(hp(0,-.052,-.045),(.080,.056,.062),None,30,20))]
def cierra(hs,nombre,vox=.0036,sm=4,extra=()):
    o=fuse(hs,nombre,vox,sm,.45); P(o,hc,.55,[],2); return lista(nombre,[o]+list(extra))
def mechas(P_,w,th,n=26,seg=14,fuera=None): # mechon libre por puntos
    P_=np.array(P_,float); C=catmull(P_,n); c0=Hc if fuera is None else np.array(fuera); U=C-c0; U[:,2]*=.35; U/=np.linalg.norm(U,axis=1)[:,None]
    pr=np.interp(np.linspace(0,1,n),[0,.12,.6,.9,1],[.6,1,1,.62,.12]); return mk('m',tube(C,w*pr,th*pr,smoothpath=False,seg=seg,up=U))
def flequillo(hs,estilo='lado'):
    if estilo=='lado':
        for k,az in enumerate(np.linspace(28,152,10)): hs.append(lock(230-k*4,86,az+14,38+6*math.sin(k*1.7),.027,.016,.013,.013+.005*math.sin(k*2.3),-14))
        for k,az in enumerate(np.linspace(40,140,7)): hs.append(lock(az-30,72,az+10,30+5*math.cos(k*2.1),.021,.013,.010,.014,-8))
    else:
        for k,az in enumerate(np.linspace(34,146,11)): hs.append(lock(90+(az-90)*.5,82,az,(20 if estilo=='recto' else 24+10*abs(math.cos(math.radians(az)))),.021,.012,.010,.009,0))
hs=base()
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

cierra(hs,'corto')
cierra(base()+[lock(a,70,a+4,e,.03,.006) for a,e in ((90,40),(60,36),(120,36),(30,20),(150,20))],'rapado')
# rizos
hs=base(); ga=math.pi*(3-math.sqrt(5))
for i in range(150):
    z=1-2*(i+.5)/150; a=i*ga; d=np.array([math.cos(a)*math.sqrt(1-z*z),math.sin(a)*math.sqrt(1-z*z),z])
    if (d[1]>.30 and z<.52) or z<-.62 or (abs(d[0])>.80 and z<-.25 and d[1]>-.1): continue
    q=Hc+d*(Hr+rng.uniform(.006,.022)); r=rng.uniform(.021,.030); hs.append(mk('r',ellipsoid(q,(r,r,r*.95),None,14,10)))
cierra(hs,'rizos',.0040,3)
def lateral(hs,z1,ancho=.021): # patillas y sienes
    for s,az in ((1,6),(-1,174)): hs.append(lock(az+s*14,44,az+s*4,z1,ancho,.011,.004,.002))
# coleta alta
hs=base(); T0=np.array(hp(0,-.108,.112))
for k in range(26):
    az=-28+236*k/25 if k<0 else 0
for k,az in enumerate(np.linspace(-200,20,24)):
    e=-34 if 45<abs(az+90)<0 else (-36 if abs(az+90)<48 else -10 if abs(az+90)<82 else 12)
    p0=onh(az,e,.001); p1=onh(az*.8-18,e*.4+22,.007); hs.append(mechas([p0,p1,T0*.45+onh(az*.6-36,52,.010)*.55,T0],.019,.010,n=18,seg=12))
flequillo(hs,'lado')
for sg,az in ((1,2),(-1,178)): # mechones sueltos que enmarcan la cara
    hs.append(mechas([onh(az+sg*30,58,.010),onh(az+sg*16,22,.016),onh(az+sg*14,-14,.020),[sg*.108,.050,1.545],[sg*.098,.066,1.502]],.0165,.011,n=22,seg=12))
for k in range(11):
    a=k/11*6.283; o=np.array([math.cos(a),math.sin(a)*.8,0])*.020*(.4+.6*(k%2)); f=rng.uniform(.9,1.1)
    hs.append(mechas([T0,T0+o*.8+[-.010,-.046,.034],T0+o*2.1+[-.034,-.094*f,.004],T0+o*2.6+[-.064,-.122*f,-.080],T0+o*2.1+[-.088,-.124,-.165*f],T0+o*.8+[-.128,-.112,-.250*f]],.025,.022,n=26,seg=12,fuera=T0+np.array([0,-.06,-.12])))
dn=np.array([0,-.62,.40]);dn/=np.linalg.norm(dn); u1=np.array([1,0,0]);u2=np.cross(dn,u1)
liga=mk('liga',tube([T0+dn*.016+(u1*math.cos(q)+u2*math.sin(q))*(.0275+.003*math.sin(q*9)) for q in np.linspace(0,2*np.pi,54,endpoint=False)],.0115,.0115,closed=True,seg=10,up=tuple(dn))); P(liga,'#f3e7d3',.7,[],7)
cierra(hs,'coleta',.0038,3,[liga])
# largo suelto
hs=base()
for k,az in enumerate(np.linspace(-198,18,25)):
    side=abs(az+90); q0=onh(az*.45-50,80,.004); q1=onh(az,34,.012); q2=onh(az,-14,.016)
    if side<70: x=q2[0]*1.18; e1=[x,-.150-.030*math.cos(math.radians(side)),1.505]; e2=[x*1.12,-.208*math.cos(math.radians(side*.55)),1.42]; e3=[x*1.05,-.232*math.cos(math.radians(side*.55)),1.315+.018*math.sin(k*2.3)]
    else: s=np.sign(q2[0]); e1=[s*.118,q2[1]*.7+.012,1.52]; e2=[s*.128,.052,1.45]; e3=[s*.108,.112,1.375+.02*math.sin(k)]
    hs.append(mechas([q0,q1,q2,e1,e2,e3],.0235,.0135,n=34,seg=12))
flequillo(hs,'lado'); cierra(hs,'largo',.0042,4)
# dos monitos
hs=base()
for k,az in enumerate(np.linspace(-200,20,24)):
    s=1 if az>-90 else -1; e=-36 if abs(az+90)<48 else -10 if abs(az+90)<82 else 12; M=np.array(hp(s*.074,-.030,.116))
    hs.append(mechas([onh(az,e,.001),onh(az*.85-13,e*.4+20,.007),M*.4+onh(az*.8-18,50,.008)*.6,M],.019,.010,n=18,seg=12))
flequillo(hs,'recto'); lateral(hs,-22,.014); ligas=[]
for s in (-1,1):
    M=np.array(hp(s*.094,-.034,.152)); hs.append(mk('mo',ellipsoid(M,(.054,.054,.050),None,24,16)))
    for t in range(3): hs.append(mk('esp',tube([M+np.array([math.cos(a)*(.051-t*.013),math.sin(a)*(.051-t*.013),-.008+t*.021+a*.003]) for a in np.linspace(0,6.28,26)],.0128,smoothpath=False,seg=8,up=(0,0,1))))
    lg=mk('liga',tube([M+np.array([math.cos(q)*.040-s*.012,math.sin(q)*.040,-.040]) for q in np.linspace(0,2*np.pi,36,endpoint=False)],.0085,.0085,closed=True,seg=8,up=(0,0,1))); P(lg,'#f3e7d3',.7,[],7); ligas.append(lg)
cierra(hs,'monitos',.0038,3,ligas)
# melena corta
hs=base()
for k,az in enumerate(np.linspace(-204,24,27)):
    q0=onh(az*.45-50,82,.004); q1=onh(az,36,.014); q2=onh(az,-4,.022); q3=onh(az,-30,.022); q3[2]=1.545; q4=onh(az,-38,.004); q4[2]=1.505+.004*math.sin(k*2)
    hs.append(mechas([q0,q1,q2,q3,q4],.0235,.0150,n=28,seg=12))
flequillo(hs,'recto'); cierra(hs,'melena',.0040,4)
# ---------- accesorios de cabeza ----------
gc=Hc+np.array([0,-.004,.004]); gr=Hr+np.array([.022,.020,.020]); V,F=ellipsoid((0,0,0),(1,1,1),None,96,60)
gv=[];
V=V*gr; az=np.arctan2(V[:,1],V[:,0]); alto=np.clip((V[:,2]-.02)/.04,0,1)*np.clip((.155-V[:,2])/.05,0,1); V=V*(1+.022*alto*np.sin(az*30))[:,None]; V[:,2]=np.maximum(V[:,2],.014); V[:,2]*=1.08
go=mk('g',(V+gc,F)); Rg=rot(-9,0,0); xform(go,Rg,gc); P(go,'#c9553f',.92,[],7)
br_=mk('g2',tube([gc+Rg@np.array([math.cos(q)*(gr[0]+.004),math.sin(q)*(gr[1]+.004),.030]) for q in np.linspace(0,2*np.pi,72,endpoint=False)],.011,.024,closed=True,seg=14,up=tuple(Rg@np.array([0,0,1])))); P(br_,'#b8472f',.92,[],7)
pc_=gc+Rg@np.array([0,0,gr[2]*1.08+.022]); pom=fuse([mk('p',ellipsoid(pc_,(.036,.036,.034),None,28,20))],'pom',.004,1); V=co(pom); setco(pom,V+nor(pom)*(vnoise(V,60,3,2)*.012)[:,None]); P(pom,'#f7ecdb',.95,[],0)
lista('gorro',[go,br_,pom])
le=[]
for s in (-1,1):
    c=np.array(hp(s*.041,0,0)); le.append(mk('ar',tube([(H[0]+s*.041+.0265*math.cos(q),H[1]+max(fy(s*.041+.0265*math.cos(q)*.8,.0255*math.sin(q)*.8),.080)+.010,H[2]+.0255*math.sin(q)) for q in np.linspace(0,2*np.pi,40,endpoint=False)],.0030,closed=True,seg=8,up=(0,1,0))))
    le.append(mk('pa',tube([(s*.0670,H[1]+.093,H[2]+.004),(s*.099,H[1]+.050,H[2]+.004),(s*.114,H[1]+.002,H[2]+.002)],.0027,n=12,seg=8)))
le.append(mk('pu',tube([(-.0148,H[1]+.1175,H[2]+.004),(0,H[1]+.121,H[2]+.008),(.0148,H[1]+.1175,H[2]+.004)],.0028,n=10,seg=8)))
for o in le: P(o,'#3a2a2e',.3,[],0)
lista('lentes',le)
au=[mk('di',tube([Hc+np.array([math.cos(a)*(Hr[0]+.030),-.004,math.sin(a)*(Hr[2]+.034)-.004]) for a in np.linspace(-.12,math.pi+.12,31)],.0075,.0135,n=60,seg=14,up=(0,1,0),e=.8))]
P(au[0],'#c9553f',.6,[],7)
for s in (-1,1):
    c=Hc+np.array([s*(Hr[0]+.020),-.002,-.026]); a=mk('al',ellipsoid(c,(.019,.039,.043),None,30,22,.8)); P(a,'#f3e7d3',.8,[],0); au.append(a)
    a=mk('ta',ellipsoid(c+np.array([s*.015,0,0]),(.014,.031,.035),None,30,22,.75)); P(a,'#c9553f',.5,[],7); au.append(a)
lista('audifonos',au)
fc=onh(28,34,.020); n_=fc-Hc; n_/=np.linalg.norm(n_); t1=np.cross(n_,[0,0,1]); t1/=np.linalg.norm(t1); t2=np.cross(t1,n_); fl=[]; Rf=np.column_stack([t1,t2,n_])
for k in range(5):
    a=k/5*6.283+.3; p=fc+(t1*math.cos(a)+t2*math.sin(a))*.021; o=mk('pe',ellipsoid(p,(.0175,.0135,.0070),Rf@rot(0,0,math.degrees(a)),18,12)); P(o,'#fff4ea',.6,[],7); fl.append(o)
o=mk('ce',ellipsoid(fc+n_*.006,(.0105,.0105,.008),Rf,16,12)); P(o,'#f0b53c',.5,[],0); fl.append(o); lista('flor',fl)
# --- accesorios de cuerpo
bf=[]; q=np.linspace(0,2*np.pi,64,endpoint=False)
for k,(z,r,dy) in enumerate(((1.462,.104,-.012),(1.500,.094,-.014))): bf.append(mk('b',tube(np.column_stack([np.cos(q)*r*1.06,np.sin(q)*r+dy,z+.006*np.sin(q+k*2)]),.030,.026,closed=True,seg=16,up=(0,0,1))))
bf.append(mk('c',tube([(.030,.098,1.47),(.046,.150,1.42),(.052,.168,1.33),(.056,.172,1.20)],[.028,.034,.036,.037],[.018,.016,.014,.013],n=30,seg=16,up=(0,1,0),e=.8)))
bf.append(mk('c',tube([(.012,.098,1.47),(.000,.152,1.42),(-.012,.172,1.36),(-.020,.176,1.27)],[.028,.033,.035,.036],[.018,.016,.014,.013],n=30,seg=16,up=(0,1,0),e=.8)))
bf=fuse(bf,'bufanda',.0055,5); V=co(bf); setco(bf,V+nor(bf)*(np.sin(V[:,2]*260+V[:,0]*60)*.0011)[:,None]); P(bf,'#c9553f',.9,[],7)
fle=[]
for x0,z0 in ((.056,1.190),(-.020,1.260)):
    for k in range(6): x=x0-.030+k*.012; fle.append(mk('f',tube([(x,.172,z0+.012),(x*1.02,.174,z0-.012),(x*1.03,.172,z0-.030)],[.0045,.0040,.0030],n=8,seg=8)))
for o in fle: P(o,'#d8674f',.9,[],7)
PZ['bufanda']=join([bf]+fle,'bufanda')
ll=[]
st=[]
for k in range(10):
    a=math.pi/2+k*math.pi/5; r=.036 if k%2==0 else .0185; st.append((r*math.cos(a),r*math.sin(a)))
def alma(p): return p
es=mk('es',pillow(st,.022,.009,(.122,-.262,.968),(1,0,0),(0,-.1,1),(0,-1,0),dome=.004),sub=1); P(es,'#f6c04a',.35,[],0); ll.append(es)
co_=mk('co',tube([(.128,-.235,1.090),(.126,-.262,1.060),(.122,-.270,1.030),(.122,-.272,1.002)],.0028,n=16,seg=8)); P(co_,'#fff4ea',.6,[],0); ll.append(co_)
PZ['llavero']=join(ll,'llavero')
# equipo de montanero: colchoneta enrollada, cuerda y piolet
eq=[]
esp=[]
for q in np.linspace(0,2*np.pi*3.2,70): rr=.050-.012*q/(2*np.pi); esp.append((math.cos(q)*rr,math.sin(q)*rr))
o=mk('col',tube([(-.200,-.205,.868),(-.196,-.205,.868),(.172,-.205,.868),(.176,-.205,.868)],[.047,.053,.053,.047],n=30,seg=32,up=(0,1,0))); P(o,'#c9553f',.85,[],7); eq.append(o)
for s in (-1,1):
    x0=-.012+s*.187; o=mk('esp',tube([(x0,-.205+a,.868+b) for a,b in esp],.0042,.0042,smoothpath=False,seg=6,up=(1,0,0))); P(o,'#a8422f',.85,[],7); eq.append(o)
    x1=-.012+s*.105; o=mk('cin',tube([(x1,-.205+.056*math.cos(q),.868+.056*math.sin(q)) for q in np.linspace(0,2*np.pi,36,endpoint=False)],.006,.012,closed=True,seg=8,up=(1,0,0))); P(o,'#1f4c37',.75,[],5); eq.append(o)
cc=np.array([.196,-.178,1.150])
for k in range(6): # cuerda recogida
    w=.052+.004*math.sin(k*2.1); h=.098+.006*math.cos(k*1.7); o=mk('cu',tube([cc+np.array([-.012+k*.0062+.004*math.sin(3*q+k),math.cos(q)*w,math.sin(q)*h]) for q in np.linspace(0,2*np.pi,48,endpoint=False)],.0066,closed=True,seg=8,up=(1,0,0))); V=co(o); setco(o,V+nor(o)*(np.sin(np.arctan2(V[:,2]-cc[2],V[:,1]-cc[1])*46+k)*.0011)[:,None]); P(o,'#e8c46a',.8,[],0); eq.append(o)
for a in (-.004,.010): o=mk('nu',tube([cc+np.array([-.022,0,.070+a]),cc+np.array([-.022,0,.070+a])+np.array([.001,.030,0]),cc+np.array([.030,.026,.072+a]),cc+np.array([.036,0,.070+a]),cc+np.array([.030,-.026,.072+a]),cc+np.array([-.022,-.026,.070+a])],.0066,n=30,seg=8,up=(0,0,1))); P(o,'#e8c46a',.8,[],0); eq.append(o)
pa=np.array([-.196,-.262,.905]);pb=np.array([-.172,-.268,1.402]); pd=(pb-pa)/np.linalg.norm(pb-pa)
o=mk('mango',tube([pa,pa+(pb-pa)*.33,pa+(pb-pa)*.66,pb],.0098,.0125,n=20,seg=12,up=(1,0,0))); P(o,'#c98f4a',.6,[],0); eq.append(o)
o=mk('punta',tube([pa-pd*.045,pa-pd*.02,pa+pd*.012],[.0015,.006,.0105],n=10,seg=10,up=(1,0,0))); P(o,'#c3cad3',.3,[],0); eq.append(o)
o=mk('banda',tube([pa+pd*.05,pa+pd*.13],[.0118,.0118],[.0142,.0142],n=8,seg=12,up=(1,0,0))); P(o,'#c9553f',.7,[],7); eq.append(o)
o=mk('pico',tube([pb+np.array([.088,-.002,.004]),pb+np.array([.050,-.001,.010]),pb+np.array([0,0,.010]),pb+np.array([-.060,.001,.000]),pb+np.array([-.125,.002,-.040])],[.004,.007,.009,.0075,.0018],[.020,.014,.013,.011,.003],n=34,seg=12,up=(0,0,1))); P(o,'#c3cad3',.3,[],0); eq.append(o)
for z in (.30,.74):
    q=pa+(pb-pa)*z; o=mk('suj',tube([q+np.array([math.cos(t)*.0155,math.sin(t)*.019,0]) for t in np.linspace(0,2*np.pi,20,endpoint=False)],.0045,.008,closed=True,seg=8,up=tuple(pd))); P(o,'#1f4c37',.75,[],5); eq.append(o); o=mk('su2',tube([q+np.array([.012,.004,0]),q+np.array([.045,.030,0]),q+np.array([.060,.050,0])],.004,.009,n=8,seg=8,up=(0,0,1))); P(o,'#1f4c37',.75,[],5); eq.append(o)
PZ['equipo']=join(eq,'equipo')
CAB=lista('cabeza',[sk]) if False else sk
w=np.clip((co(sk)[:,2]-1.47)/.06,0,1)[:,None]; w=w*w*(3-2*w); V=co(sk); setco(sk,V*(1-w)+((V-piv)@RC.T+piv)*w); sk.name='cabeza'; PZ['cabeza']=sk

import json
_M=RC@Rg; _c=RC@(gc-piv); tr=lambda v:[float(v[0]),float(v[2]),float(-v[1])]
json.dump(dict(c=tr(_c),x=tr(_M[:,0]),y=tr(_M[:,1]),z=tr(_M[:,2]),r=[float(q) for q in gr]),open('./build/gorro.json','w'))
