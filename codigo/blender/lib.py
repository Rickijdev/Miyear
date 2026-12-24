import bpy, bmesh, numpy as np, math
from mathutils import Vector, noise as mnoise
def srgb(h):
    h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
    return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def lerp(a,b,t): return a+(b-a)*t
def rot(ax=0,ay=0,az=0):
    ax,ay,az=map(math.radians,(ax,ay,az))
    X=np.array([[1,0,0],[0,math.cos(ax),-math.sin(ax)],[0,math.sin(ax),math.cos(ax)]])
    Y=np.array([[math.cos(ay),0,math.sin(ay)],[0,1,0],[-math.sin(ay),0,math.cos(ay)]])
    Z=np.array([[math.cos(az),-math.sin(az),0],[math.sin(az),math.cos(az),0],[0,0,1]])
    return Z@Y@X
def spow(v,e): return np.sign(v)*np.abs(v)**e
def ellipsoid(c,r,R=None,seg=32,rings=20,e=1.0):
    """superelipsoide: e<1 = caja redondeada"""
    V=[];F=[]
    for i in range(rings+1):
        a=-math.pi/2+math.pi*i/rings
        for j in range(seg):
            b=2*math.pi*j/seg
            V.append([spow(math.cos(a),e)*spow(math.cos(b),e),spow(math.cos(a),e)*spow(math.sin(b),e),spow(math.sin(a),e)])
    V=np.array(V)*np.array(r)
    if R is not None: V=V@R.T
    V=V+np.array(c)
    for i in range(rings):
        for j in range(seg):
            a=i*seg+j;b=i*seg+(j+1)%seg
            F.append((a,b,b+seg,a+seg))
    return V,F
def catmull(P,n):
    P=np.asarray(P,float); m=len(P); out=[]
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]])
    for k in range(n):
        u=k/(n-1)*(m-1); i=min(int(u),m-2); t=u-i
        p0,p1,p2,p3=Q[i],Q[i+1],Q[i+2],Q[i+3]
        out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    return np.array(out)
def tube(P,ra,rb=None,n=24,seg=20,up=(0,1,0),e=1.0,cap=True,closed=False,smoothpath=True):
    """loft por un camino; ra=radio lateral, rb=radio hacia 'up'"""
    if rb is None: rb=ra
    ra=np.broadcast_to(np.asarray(ra,float),(len(P),)) if np.ndim(ra)==0 else np.asarray(ra,float)
    rb=np.broadcast_to(np.asarray(rb,float),(len(P),)) if np.ndim(rb)==0 else np.asarray(rb,float)
    if closed: C=np.asarray(P,float); n=len(C); A=ra;B=rb
    elif smoothpath:
        D=catmull(np.column_stack([P,ra,rb]),n); C=D[:,:3];A=np.maximum(D[:,3],1e-4);B=np.maximum(D[:,4],1e-4)
    else: C=np.asarray(P,float);A=ra;B=rb;n=len(C)
    V=[];F=[]
    up=np.array(up,float)
    for i in range(n):
        if closed: T=C[(i+1)%n]-C[i-1]
        else: T=C[min(i+1,n-1)]-C[max(i-1,0)]
        T/=np.linalg.norm(T)
        U=up if up.ndim==1 else up[i]
        S=np.cross(T,U); S/=np.linalg.norm(S)+1e-9; N=np.cross(S,T)
        for j in range(seg):
            b=2*math.pi*j/seg
            V.append(C[i]+S*A[i]*spow(math.cos(b),e)+N*B[i]*spow(math.sin(b),e))
    m=n if closed else n-1
    for i in range(m):
        for j in range(seg):
            a=i*seg+j;b=i*seg+(j+1)%seg; k=((i+1)%n)*seg
            F.append((a,b,k+(j+1)%seg,k+j))
    if cap and not closed:
        # tapas redondeadas
        for end in (0,n-1):
            T=C[1]-C[0] if end==0 else C[-1]-C[-2]; T=T/np.linalg.norm(T)*(-1 if end==0 else 1)
            base=[end*seg+j for j in range(seg)]
            r=min(A[end],B[end]); prev=base
            ringv=np.array([V[k] for k in base])
            for s in range(1,4):
                a=s/4*math.pi/2; st=len(V)
                for q in ringv: V.append(C[end]+(q-C[end])*math.cos(a)+T*r*math.sin(a)*.8)
                cur=list(range(st,st+seg))
                for j in range(seg): F.append((prev[j],prev[(j+1)%seg],cur[(j+1)%seg],cur[j]))
                prev=cur
            V.append(C[end]+T*r*.8); t=len(V)-1
            for j in range(seg): F.append((prev[j],prev[(j+1)%seg],t))
    return np.array(V),F
def pillow(outline,depth,bev,origin,U,W,D,layers=6,dome=0.0):
    """silueta 2D (u,w) extruida en D con bordes redondeados y frente abombado"""
    O=np.asarray(outline,float); c=O.mean(0); n=len(O)
    # normales 2D hacia dentro
    T=np.roll(O,-1,0)-np.roll(O,1,0); N=np.column_stack([-T[:,1],T[:,0]]); N/=np.linalg.norm(N,axis=1)[:,None]
    if ((c-O)*N).sum()<0: N=-N
    U,W,D,origin=[np.array(x,float) for x in (U,W,D,origin)]
    rings=[]
    for k in range(layers+1):
        a=k/layers*math.pi/2; rings.append((O+N*bev*(1-math.sin(a)),-0+bev*(1-math.cos(a))))
    rings.append((O,depth-bev))
    for k in range(1,layers+1):
        a=k/layers*math.pi/2; rings.append((O+N*bev*(1-math.cos(a)),depth-bev+bev*math.sin(a)))
    inner=rings[-1][0]
    hw=np.abs(inner-c).max(0)
    for s in (.93,.8,.65,.5,.33,.16):
        q=(inner-c)*s; rings.append((c+q,depth+dome*np.clip((1-(q[:,0]/hw[0])**2)*(1-(q[:,1]/hw[1])**2),0,1)))
    V=[];F=[]
    for r,d in rings:
        for p,dd in zip(r,np.broadcast_to(d,(n,))): V.append(origin+U*p[0]+W*p[1]+D*dd)
    for i in range(len(rings)-1):
        for j in range(n):
            F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    V.append(origin+U*c[0]+W*c[1]+D*(depth+dome)); t=len(V)-1; b=(len(rings)-1)*n
    for j in range(n): F.append((b+j,b+(j+1)%n,t))
    V.append(origin+U*c[0]+W*c[1]); t=len(V)-1
    for j in range(n): F.append(((j+1)%n,j,t))
    return np.array(V),F
def mk(name,geo,mat=None,sub=0):
    V,F=geo
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],[tuple(f) for f in F]); me.update()
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    if sub:
        m=ob.modifiers.new('sub','SUBSURF'); m.levels=sub; m.render_levels=sub; apply(ob)
    for p in ob.data.polygons: p.use_smooth=True
    return ob
def apply(ob):
    dg=bpy.context.evaluated_depsgraph_get(); dg.update()
    me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); old=ob.data; ob.data=me
    for p in me.polygons: p.use_smooth=True
    return ob
def join(obs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]
    if len(obs)>1: bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active; o.name=name; return o
def fuse(obs,name,voxel,smooth=6,fac=.5,ratio=None):
    o=join(obs,name)
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=voxel; m.use_smooth_shade=True
    s=o.modifiers.new('s','SMOOTH'); s.factor=fac; s.iterations=smooth
    if ratio: d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio
    return apply(o)
def co(ob):
    a=np.empty(len(ob.data.vertices)*3); ob.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
def nor(ob):
    a=np.empty(len(ob.data.vertices)*3); ob.data.vertices.foreach_get('normal',a); return a.reshape(-1,3)
def setco(ob,V): ob.data.vertices.foreach_set('co',np.asarray(V).ravel()); ob.data.update()
def xform(ob,R,p=(0,0,0)): # rota alrededor de p
    p=np.array(p); setco(ob,(co(ob)-p)@R.T+p)
def paint(ob,c):
    """color lineal por vertice (constante, arreglo o funcion(V,N))"""
    if callable(c): c=c(co(ob),nor(ob))
    n=len(ob.data.vertices)
    if isinstance(c,str): c=srgb(c)
    c=np.broadcast_to(np.asarray(c,float),(n,3))
    a=ob.data.attributes.get('base') or ob.data.attributes.new('base','FLOAT_COLOR','POINT')
    a.data.foreach_set('color',np.column_stack([c,np.ones(n)]).astype(np.float32).ravel()); return ob
def rough(ob,r):
    n=len(ob.data.vertices)
    a=ob.data.attributes.get('rough') or ob.data.attributes.new('rough','FLOAT','POINT')
    a.data.foreach_set('value',np.full(n,r,np.float32)); return ob
def vnoise(V,s,seed=0,oct=3):
    out=np.empty(len(V))
    for i,v in enumerate(V): out[i]=mnoise.fractal(Vector((v[0]*s+seed*7.3,v[1]*s-seed*3.1,v[2]*s+seed*1.7)),1.0,2.0,oct)
    return out
def attr(ob,name,k,prop):
    a=ob.data.attributes[name]; out=np.empty(len(ob.data.vertices)*k,np.float32); a.data.foreach_get(prop,out); return out.reshape(-1,k) if k>1 else out
def bake_ao(obs,samples=48,dist=.6):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=samples; sc.cycles.device='CPU'
    if not sc.world: sc.world=bpy.data.worlds.new('w')
    sc.world.light_settings.distance=dist
    sc.render.bake.target='VERTEX_COLORS'
    mat=bpy.data.materials.get('clay') or bpy.data.materials.new('clay')
    mat.use_nodes=True
    for o in obs:
        if not o.data.materials: o.data.materials.append(mat)
        a=o.data.attributes.get('ao') or o.data.color_attributes.new('ao','FLOAT_COLOR','POINT')
        o.data.color_attributes.active_color=o.data.color_attributes['ao']
    for o in obs:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
        bpy.ops.object.bake(type='AO')
def smooth_attr(ob,vals,it=2):
    n=len(ob.data.vertices); e=np.empty(len(ob.data.edges)*2,int); ob.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2)
    for _ in range(it):
        s=vals.copy();w=np.ones(n)
        np.add.at(s,e[:,0],vals[e[:,1]]);np.add.at(s,e[:,1],vals[e[:,0]]);np.add.at(w,e[:,0],1);np.add.at(w,e[:,1],1)
        vals=s/w
    return vals
def finalize(ob,ao_pow=1.0,ao_min=.12,tint='#3a2430',ao=True):
    base=attr(ob,'base',4,'color')[:,:3]
    if ao:
        a=smooth_attr(ob,attr(ob,'ao',4,'color')[:,0].astype(float),2)
        a=np.clip(a,0,1)**ao_pow; a=ao_min+(1-ao_min)*a
        # sombra tenida: los huecos tiran al color saturado, no al gris
        sat=base**1.12
        col=base*a[:,None]*.85+sat*a[:,None]*.15+srgb(tint)*(1-a[:,None])*.06
    else: col=base
    n=len(col)
    c=ob.data.attributes.get('Color') or ob.data.color_attributes.new('Color','FLOAT_COLOR','POINT')
    c.data.foreach_set('color',np.column_stack([np.clip(col,0,1),np.ones(n)]).astype(np.float32).ravel())
    ob.data.color_attributes.active_color=ob.data.color_attributes['Color']
    ob.data.color_attributes.render_color_index=ob.data.color_attributes.find('Color')
    m=bpy.data.materials.get('plastico')
    if not m:
        m=bpy.data.materials.new('plastico'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value=.62
        at=nt.nodes.new('ShaderNodeVertexColor'); at.layer_name='Color'; nt.links.new(at.outputs[0],b.inputs['Base Color'])
    ob.data.materials.clear(); ob.data.materials.append(m)
def dump(ob,path,pivot=(0,0,0)):
    """binario compacto propio: pos int16, normal int8, color uint8 (sRGB), rugosidad uint8, indices"""
    import json,struct
    me=ob.data; me.calc_loop_triangles()
    V=co(ob)-np.array(pivot);N=nor(ob)
    V=np.column_stack([V[:,0],V[:,2],-V[:,1]]);N=np.column_stack([N[:,0],N[:,2],-N[:,1]])
    C=attr(ob,'Color',4,'color')[:,:3]; C=np.where(C<=.0031308,C*12.92,1.055*np.maximum(C,1e-9)**(1/2.4)-.055)
    R=attr(ob,'rough',1,'value') if 'rough' in ob.data.attributes else np.full(len(V),.7)
    I=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',I)
    s=np.abs(V).max()
    hdr=struct.pack('<IIfI',len(V),len(I),s,0)
    b=hdr+(V/s*32767).round().astype('<i2').tobytes()
    b+=b'\0'*((4-len(b)%4)%4)
    b+=np.column_stack([(N*127).round(),np.zeros(len(N))]).astype('i1').tobytes()
    b+=np.column_stack([np.clip(C,0,1)*255,np.clip(R,0,1)*255]).round().astype('u1').tobytes()
    b+=I.astype('<u4' if len(V)>65535 else '<u2').tobytes()
    open(path,'wb').write(b); print(path,len(V),len(I)//3,len(b)//1024,'KB')
