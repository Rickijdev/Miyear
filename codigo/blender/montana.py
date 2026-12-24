# Una sola montana colosal. Se describe como radio alrededor de un eje vertical (permite paredes a plomo y techos),
# mas una saliente en cuna que vuela sobre el vacio: ahi esta parado el personaje.
# Ejes de Blender: +y = hacia el paisaje, z = arriba. El eje de la montana pasa por (0,-EJE).
import numpy as np, struct
rs=np.random.RandomState(7); _p=rs.permutation(256); _p=np.concatenate([_p,_p,_p]); _g=rs.normal(size=(256,3)); _g/=np.linalg.norm(_g,axis=1)[:,None]
def per(x,y,z):
    x,y,z=np.broadcast_arrays(x,y,z); i,j,k=[np.floor(v).astype(int) for v in (x,y,z)]; a,b,c=x-i,y-j,z-k; f=lambda t:t*t*t*(t*(t*6-15)+10); u,v,w=f(a),f(b),f(c); i=i&255;j=j&255;k=k&255
    def g(di,dj,dk): q=_g[_p[_p[_p[i+di]+j+dj]+k+dk]]; return q[...,0]*(a-di)+q[...,1]*(b-dj)+q[...,2]*(c-dk)
    l=lambda p,q,t:p+(q-p)*t
    return 1.6*l(l(l(g(0,0,0),g(1,0,0),u),l(g(0,1,0),g(1,1,0),u),v),l(l(g(0,0,1),g(1,0,1),u),l(g(0,1,1),g(1,1,1),u),v),w)
def fb(x,y,z,o=4,g=.5):
    s=0;a=.5
    for _ in range(o): s=s+a*per(x,y,z); x,y,z=x*2.03+3.1,y*2.03+1.7,z*2.03+5.3; a*=g
    return s
def cre(x,y,z,o=4):
    s=0;a=.55;w=1
    for _ in range(o): n=np.clip(1-np.abs(per(x,y,z))*1.35,0,1)**2; s=s+a*n*w; w=np.clip(n*1.6,0,1); x,y,z=x*2.05+3.1,y*2.05+8.2,z*2.05+1.3; a*=.48
    return s
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
EJE=78.0
def facetas(P,celda,sem,incl=.75,curv=.42):
    """maximo de caras inclinadas al azar: aristas vivas y planos, como piedra partida"""
    from scipy.spatial import cKDTree
    q=np.random.RandomState(sem); lo=P.min(0)-celda*1.5; n=np.ceil((P.max(0)-lo)/celda+1.5).astype(int); I=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).reshape(-1,3)
    C=lo+(I+q.uniform(.08,.92,I.shape))*celda; T=cKDTree(P[::7]); C=C[T.query(C,distance_upper_bound=celda*2.2)[0]<celda*2.2]; g=q.normal(size=C.shape); g/=np.linalg.norm(g,axis=1)[:,None]; g*=q.uniform(.4,1,(len(C),1)); a=q.uniform(0,.45,len(C))
    d,k=cKDTree(C).query(P,k=5); D=(P[:,None,:]-C[k])/celda; h=(a[k]+incl*(D*g[k]).sum(-1)-curv*(D*D).sum(-1)).max(1); return (h-h.mean())*celda
# ---- saliente (z = -y de Blender: 0 en los pies, crece hacia la pared)
LZ=[-1.75,-1.0,0,1.0,2.4,5,9,14,20,32]; LT=[-.92,-.62,-.42,-.60,-.93,-1.15,-1.05,-.2,1.6,6]
LW=[.30,1.15,1.62,1.95,2.45,3.5,5.1,7.4,10.5,13]; LK=[.6,1.8,2.9,4.0,5.6,8.6,13.5,20,29,46]
def sal(z): return np.interp(z,LZ,LT),np.interp(z,LZ,LW),np.interp(z,LZ,LK)
def alt(x,y):
    t,w,k=sal(-np.asarray(y,float)); u=np.clip(np.abs(x)/w,0,1.4); return np.where((u<1.02)&(-np.asarray(y)>-1.8),t-(.10+.05*w)*u**4,-60.)
def saliente(nz=230,na=260):
    q=np.linspace(0,1,nz); z=-1.75+33.7*q**1.75; f=np.linspace(0,2*np.pi,na,endpoint=False); Z,Fi=np.meshgrid(z,f,indexing='ij'); t,w,k=sal(Z); c,s=np.cos(Fi),np.sin(Fi); ar=s>=0
    u=(np.arccos(np.clip(np.abs(c),0,1))/(np.pi/2)); X=w*np.where(ar,np.sign(c)*np.abs(c)**.72,np.sign(c)*np.clip(1-u**2.4,0,1)**.62); Y=np.where(ar,t-(.10+.05*w)*(np.abs(X)/w)**4,t-(.10+.05*w)-k*(.62*u+.38*u**1.6))
    return X,Y,Z,Fi
def talla(X,Y,Z,k): # relieve de la saliente: capas de piedra y grietas a plomo, siempre hacia adentro
    a=np.clip(k/12,.10,1.25); wx=per(X*.16,Z*.16,Y*.10)*1.1; sh=np.shape(X); h=a*2.3*fb((X+wx)*.10+5,(Z+wx)*.10,Y*.07,2)
    for g,q0,sd in ((6.1,.62,1),(2.3,.20,6),(.8,.08,11)):
        q=Y/g+.35*per(X*.06+sd,Z*.06,Y*.04)+(X+Z)*.010+.10*per(X*.33+sd,Z*.33,.3); f=q-np.floor(q); fu=.35+1.1*np.clip(per(X*.09+sd,Z*.09,np.floor(q)*3.7)+.35,0,1); h=h+np.clip(a*1.1,0,1.1)*q0*fu*(S(0,.12,f)-S(.88,1,f)*.6-.7+.5*per(np.floor(q)*5.1+sd,X*.05,Z*.05))
    h=h-a*.8*np.exp(-(per(X*.12+9,Z*.17,Y*.02)/.05)**2)
    P=np.stack([X,Y*.8,Z],-1).reshape(-1,3); fa=lambda c,q: facetas(P,c,q,.80,.28).reshape(sh); h=h+np.clip(a,0,1)*(.60*fa(4.2,20)+.42*fa(1.9,21)+.30*fa(.9,22))+.26*fa(.45,23)
    return h+.05*(cre(X*1.5,Z*1.5,Y*.9,3)-.45)+.04*fb(X*3.6,Z*3.6,Y*3,3)
# ---- cuerpo: masa maciza (piramide con aristas y dos hombros que abrazan la saliente) tallada por erosion simulada
RR=np.array([0,6,16,28,41,54,61,66,70,74.5,83,99,134,194,285,420]); YR=np.array([112,95,75,55,37,20,6,-7,-22,-40,-66,-100,-145,-190,-235,-262])
NR,NC=400,960; LADO=250.0
def _base(X,F): # X lateral, F hacia el paisaje; devuelve altura
    wx=per(X*.013+3,F*.013,.7)*13+per(X*.037,F*.037,4.2)*5; wf=per(X*.013+9,F*.013,2.7)*13+per(X*.037+5,F*.037,8.2)*5; X=X+wx; F=F+wf*(1-.6*np.exp(-(X/26)**2)*(F>0))
    r=np.hypot(X,F)+1e-6; t=np.degrees(np.arctan2(X,F)); da=lambda a: np.abs((t-a+180)%360-180)
    e=1.0+0*r
    for a,k,w in ((-74,.70,30),(92,.62,28),(-36,.20,14),(44,.20,15),(0,.06,20),(178,.45,34),(136,.16,18),(-128,.18,18)): e=e+k*np.exp(-(da(a)/w)**1.25)*S(6,46,r)
    return np.interp(r/e,RR,YR)
def _remuestrea(h,m):
    from scipy.ndimage import map_coordinates
    q=np.linspace(0,h.shape[0]-1,m); a,b=np.meshgrid(q,q,indexing='ij'); return map_coordinates(h,[a,b],order=3,mode='nearest')
def _erosion():
    import ctypes,subprocess,os; d=os.path.dirname(os.path.abspath(__file__)) if '__file__' in globals() else './blender'; so='/tmp/erosion.so'
    subprocess.run(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC','-o',so,d+'/erosion.c','-lm'],check=True); L=ctypes.CDLL(so); f=ctypes.c_float; P=lambda a:a.ctypes.data_as(ctypes.c_void_p)
    def malla(n): q=np.linspace(-LADO,LADO,n); F,X=np.meshgrid(q,q,indexing='ij'); return X,F,2*LADO/(n-1)
    h=None
    for n,pasos,K,u in ((257,110,.034,.024),(513,44,.028,.020),(1025,16,.018,.013)):
        X,F,dx=malla(n); B=_base(X,F); 
        if h is None: h=B+13*fb(X*.022,F*.022,1.3,4)
        else: h=_remuestrea(h,n)+dx*.9*fb(X*.35/dx,F*.35/dx,2.1,3)
        du=np.clip(1+.8*fb(X*.02+2,F*.02,h*.03,3),.35,1.8); h,B,du=[np.ascontiguousarray(a,dtype=np.float32) for a in (h,B,du)]
        L.rios(P(h),P(B),P(du),n,f(dx),pasos,f(K),f(.50),f(u),f(3.4))
    n=1537; h=_remuestrea(h.astype(float),n); X,F,dx=malla(n)
    # estratos: bandas duras que quedan como paredes, con repisas entre ellas; apenas inclinados
    inc=X*.055-F*.03+3.2*per(X*.012,F*.012,5.5)
    pe=S(-.1,.35,fb(X*.016+7,F*.016,2.2,2)+.12)
    for g,k,sd in ((21.,.50,0),(8.3,1.05,3),(3.1,.85,7)):
        q=(h+inc)/g+.55*per(X*.022+sd,F*.022,h*.008)+.16*per(X*.09+sd,F*.09,h*.02); i=np.floor(q); t=q-i; a=.55+.22*per(i*3.3+sd,1.5,2.5); s=np.where(t<a,.22*t/a,.22+.78*(t-a)/(1-a))
        m=k*np.clip(.55+1.5*per(X*.030+sd,F*.030,i*2.1),0,1)*(.50+.50*pe); h=h+g*(s-t)*m
    du=np.clip(1+.7*fb(X*.05,F*.05,h*.05,3),.3,1.7); h,du=[np.ascontiguousarray(a,dtype=np.float32) for a in (h,du)]
    L.rios(P(h),P(h.copy()),P(du),n,f(dx),2,f(.008),f(.50),f(0),f(4.)); L.talud(P(h),n,f(dx),6,f(3.6),f(.12)); h=h.astype(float)
    # raiz de la saliente: contrafuerte ancho y limpio, sin agujas al lado del personaje
    from scipy.ndimage import gaussian_filter
    r=np.hypot(X,F); k=np.exp(-(X/21)**4)*S(30,46,F)*S(130,85,F); k*=.35+.45*S(25,5,h); h=h*(1-k)+k*gaussian_filter(_base(X,F)+3*fb(X*.05,F*.05,4.4,3),2); z=EJE-F; tope=sal(np.clip(z,0,32))[0]-3.5+2.7*np.maximum(0,z-22)-2.4*np.maximum(0,20-z)+2.2*np.maximum(0,np.abs(X)-15)+2.5*fb(X*.12,F*.12,3.3,3); h=np.minimum(h,tope); base=sal(np.clip(z,0,32))[0]-1.5+2.3*(np.clip(z,0,33)-25.5)-2.6*np.maximum(0,25.5-z)-4.5*np.maximum(0,np.abs(X)-13+1.5*per(F*.2,X*.1,1.5))+1.5*fb(X*.15,F*.15,8.3,3); h=np.where((z>12)&(z<44),np.maximum(h,base),h)
    b=S(200,245,np.maximum(np.abs(X),np.abs(F))); return gaussian_filter(h,.7)*(1-b)+np.minimum(np.interp(r/1.1,RR,YR),h)*b
def densa():
    """malla fina de la cara que se puede ver: vertices (ejes de Blender), caras y curvatura (+ arista, - hueco)"""
    from scipy.ndimage import gaussian_filter as gf
    h=_erosion(); n=h.shape[0]; q=np.linspace(-LADO,LADO,n); dx=q[1]-q[0]; m0=int((LADO-95)/dx); q2=q[m0:]; F,X=np.meshgrid(q2,q,indexing='ij'); Y=h[m0:]
    np.savez_compressed('/tmp/altura.npz',h=h)
    def nor_(P): a=np.gradient(P,axis=1); b=np.gradient(P,axis=0); N=np.cross(a,b); return N/np.linalg.norm(N,axis=-1)[...,None]
    P=np.stack([X,F-EJE,Y],-1); P0=P.copy(); Ns=nor_(np.stack([X,F-EJE,gf(Y,3)],-1)); em=S(.80,.45,Ns[...,2]); am=S(-165,-70,Y)
    # la roca se parte en caras planas: cada vertice se apoya en el plano de su bloque (agrupados por posicion y orientacion)
    from scipy.spatial import cKDTree
    rg=np.random.RandomState(5); sh=Y.shape; amf=am.reshape(-1)
    for celda,mez,sv in ((11.,.72,2.2),(4.6,.62,1.3),(1.9,.45,.7)):
        N=nor_(np.stack([gf(P[...,k],sv) for k in range(3)],-1)).reshape(-1,3); p=P.reshape(-1,3); w=np.stack([per(p[:,0]*1.3/celda+c0,p[:,1]*1.3/celda,p[:,2]*1.3/celda) for c0 in (0,17,41)],-1)*.22; f6=np.concatenate([p/celda+w,N*1.15],1).astype(np.float32)
        ar=np.minimum(1/np.maximum(N[:,2],.12),8)*dx*dx; pr=ar/ar.sum(); ns=int(ar.sum()/(celda*celda*.55)); C6=f6[rg.choice(len(p),ns,p=pr)]
        for it in range(3): id_=cKDTree(C6).query(f6,workers=-1)[1]; m=np.bincount(id_,ar,ns)+1e-9; C6=np.stack([np.bincount(id_,f6[:,k]*ar,ns)/m for k in range(6)],1).astype(np.float32)
        c3=np.stack([np.bincount(id_,p[:,k]*ar,ns)/m for k in range(3)],1); n3=np.stack([np.bincount(id_,N[:,k]*ar,ns)/m for k in range(3)],1); n3/=np.linalg.norm(n3,axis=1)[:,None]+1e-9
        dd=((p-c3[id_])*n3[id_]).sum(1); of=rg.uniform(-.10,.10,ns)[id_]*celda*min(1,celda/9+.25); P=(p-n3[id_]*((np.clip(dd,-celda*.35,celda*.35)*mez-of)*amf)[:,None]).reshape(P.shape)
    d=0
    for g,q0,sd in ((6.3,1.25,1),(2.2,.60,6),(.9,.22,9)): # capas
        q=(Y+X*.055-F*.03)/g+.5*per(X*.03+sd,F*.03,Y*.02)+.12*per(X*.2+sd,F*.2,Y*.2); i=np.floor(q); f=q-i; d=d+q0*em*np.clip(.3+1.3*per(X*.04+sd,F*.04,i*3.7),0,1)*(S(0,.12,f)-S(.88,1,f)*.7-.6+.9*per(i*5.1+sd,X*.03,F*.03))
    d=d+.14*fb(X*1.1,F*1.1,Y*1.1,2)
    z=EJE-F; lim=S(27,21,z)*S(24,17,np.abs(X))*S(-14,-6,Y); d=np.where(d>0,d*(1-lim),d); P=P+Ns*(d*am)[...,None]
    from scipy.ndimage import binary_dilation as bd,binary_closing as bc
    for it in range(4): # en las crestas finas los bloques se cruzan y asoman astillas: ahi se vuelve a la ladera original
        mal=nor_(P)[...,2]<-.03; print('astillas',int(mal.sum())); k=np.clip(gf(bd(mal,iterations=2+it).astype(float),1.3)*1.5,0,1)[...,None]; P=P*(1-k)+P0*k
    N=nor_(P); cu=0
    for q,w in ((1.5,.3),(4,.35),(10,.35)): cu=cu+w*((P-np.stack([gf(P[...,k],q) for k in range(3)],-1))*N).sum(-1)/(.16*q+.12)
    cu=np.clip(cu*S(-165,-85,Y),-1,1); a,b=P.shape[:2]; I=np.arange(a*b).reshape(a,b); C=np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4)
    V=P.reshape(-1,3); N=nor_(np.stack([gf(P[...,k],5) for k in range(3)],-1)).reshape(-1,3); vis=np.zeros(len(V),bool) # lo que ninguna camara posible ve de frente se descarta
    for c in ((0,0,0),(30,10,12),(-30,10,12),(45,-20,30),(-45,-20,30),(0,40,30),(0,30,-30),(40,10,-25),(-40,10,-25),(45,-35,5),(-45,-35,5),(60,5,5),(-60,5,5)): e=np.array(c)-V; vis|=(e*N).sum(-1)> -.25*np.linalg.norm(e,axis=1)
    from scipy.ndimage import binary_dilation as bd,binary_closing as bc
    vis=bd(bc(vis.reshape(a,b),iterations=12),iterations=14).reshape(-1); vis|=(V[:,1]+EJE>-30)&(V[:,2]>-120); vis&=V[:,2]>-228; C=C[vis[C].any(1)]; u=np.unique(C); k=np.full(len(V),-1); k[u]=np.arange(len(u)); return V[u],k[C],cu.reshape(-1)[u]
def exportar(path,V,T,cu,ao,so):
    """trozos con indices de 16 bits + rejilla de alturas para choques"""
    c=V[T].mean(1); an=np.degrees(np.arctan2(c[:,0],c[:,1]+EJE)); g=(np.clip((an+180)//18,0,19)*10+np.clip((c[:,2]+230)//33,0,9)).astype(int); b=[]; ks=np.unique(g)
    for k in ks:
        t=T[g==k]; u,inv=np.unique(t,return_inverse=True); assert len(u)<65535; inv=inv.reshape(-1,3)
        p=np.stack([V[u,0],V[u,2],-V[u,1]],-1); q=(p/420*32767).round().astype('<i2'); at=np.stack([np.clip(cu[u],-1,1)*127+128,ao[u]*255,so[u]*255],-1).round().astype('u1')
        b.append(struct.pack('<II',len(u),len(inv)*3)+q.tobytes()+at.tobytes()+(b'\0'*((4-(len(u)*9)%4)%4))+inv.astype('<u2').tobytes()+(b'\0'*((4-(len(inv)*6)%4)%4)))
    h=np.load('/tmp/altura.npz')['h'][::6,::6]; n=h.shape[0]; o=struct.pack('<IIff',n,len(ks),EJE,LADO)+(np.clip(h,-298,298)/300*32767).round().astype('<i2').tobytes(); o+=b'\0'*((4-len(o)%4)%4)+b''.join(b); open(path,'wb').write(o); print('montana',len(V),len(T),len(o)//1024,'KB')
