import bpy,sys,math,re,numpy as np,os,json
from mathutils import Vector,Matrix,Euler
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from people import *
S=None
def reset():
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
# ---------- materials ----------
def mat(name,col=(.5,.5,.5),rough=.5,metal=0,emit=None,es=0,bump=None,spec=.5,sheen=0,sss=0,coat=0,var=0,vs=4,alpha=None,trans=0,coord='Object'):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    b.inputs['Specular IOR Level'].default_value=spec;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.15
    b.inputs['Transmission Weight'].default_value=trans
    if sheen: b.inputs['Sheen Weight'].default_value=sheen;b.inputs['Sheen Roughness'].default_value=.45;b.inputs['Sheen Tint'].default_value=(*[min(1,c*3+.15) for c in col],1)
    if sss: b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.35,.2);b.inputs['Subsurface Scale'].default_value=.008
    if emit: b.inputs['Emission Color'].default_value=(*emit,1);b.inputs['Emission Strength'].default_value=es
    tc=n.new('ShaderNodeTexCoord');src=tc.outputs[coord]
    if coord=='rest':pass
    if var:
        t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=vs;t.inputs['Detail'].default_value=5;l.new(src,t.inputs['Vector'])
        r=n.new('ShaderNodeMapRange');r.inputs[1].default_value=.3;r.inputs[2].default_value=.7;r.inputs[3].default_value=1-var;r.inputs[4].default_value=1+var;l.new(t.outputs['Fac'],r.inputs[0])
        x=n.new('ShaderNodeVectorMath');x.operation='SCALE';x.inputs[0].default_value=col;l.new(r.outputs[0],x.inputs['Scale']);l.new(x.outputs[0],b.inputs['Base Color'])
    if bump:
        sc,st=bump;t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=sc;t.inputs['Detail'].default_value=4;l.new(src,t.inputs['Vector'])
        u=n.new('ShaderNodeBump');u.inputs['Strength'].default_value=st;u.inputs['Distance'].default_value=.002;l.new(t.outputs['Fac'],u.inputs['Height']);l.new(u.outputs[0],b.inputs['Normal'])
    return m
def cloth(name,col,kind):
    m=mat(name,col,.88,sheen=.35,spec=.2);n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']
    a=n.new('ShaderNodeAttribute');a.attribute_name='rest'
    t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=9;t.inputs['Detail'].default_value=8;l.new(a.outputs['Vector'],t.inputs['Vector'])
    r=n.new('ShaderNodeMapRange');r.inputs[1].default_value=.3;r.inputs[2].default_value=.7;r.inputs[3].default_value=.78;r.inputs[4].default_value=1.2;l.new(t.outputs['Fac'],r.inputs[0])
    x=n.new('ShaderNodeVectorMath');x.operation='SCALE';x.inputs[0].default_value=col;l.new(r.outputs[0],x.inputs['Scale']);l.new(x.outputs[0],b.inputs['Base Color'])
    if kind=='knit':
        w=n.new('ShaderNodeTexWave');w.bands_direction='X';w.inputs['Scale'].default_value=48;w.inputs['Distortion'].default_value=.6
        w2=n.new('ShaderNodeTexWave');w2.bands_direction='Z';w2.inputs['Scale'].default_value=62;w2.inputs['Distortion'].default_value=.8
        for q in(w,w2): l.new(a.outputs['Vector'],q.inputs['Vector'])
        mx=n.new('ShaderNodeMath');mx.operation='MULTIPLY_ADD';l.new(w.outputs['Fac'],mx.inputs[0]);mx.inputs[1].default_value=1;l.new(w2.outputs['Fac'],mx.inputs[2]);h=mx.outputs[0];st=.55
    else:
        q=n.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=420;q.inputs['Detail'].default_value=2;l.new(a.outputs['Vector'],q.inputs['Vector']);h=q.outputs['Fac'];st=.5
    u=n.new('ShaderNodeBump');u.inputs['Strength'].default_value=st;u.inputs['Distance'].default_value=.0016;l.new(h,u.inputs['Height']);l.new(u.outputs[0],b.inputs['Normal'])
    if kind!='knit':
        a2=n.new('ShaderNodeAttribute');a2.attribute_name='lin';mxx=n.new('ShaderNodeMix');mxx.data_type='RGBA';l.new(a2.outputs['Fac'],mxx.inputs[0]);l.new(x.outputs[0],mxx.inputs[6]);mxx.inputs[7].default_value=(.30,.125,.035,1);l.new(mxx.outputs[2],b.inputs['Base Color'])
    return m
def wood(name,c1,c2,scale=1,rough=.38,axis=(1,9,9)):
    m=mat(name,c1,rough,coat=.15);n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF']
    tc=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=[a*scale for a in axis];l.new(tc.outputs['Object'],mp.inputs[0])
    t=n.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=2.2;t.inputs['Detail'].default_value=9;t.inputs['Distortion'].default_value=1.3;l.new(mp.outputs[0],t.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.32;r.color_ramp.elements[0].color=(*c2,1);r.color_ramp.elements[1].position=.68;r.color_ramp.elements[1].color=(*c1,1)
    l.new(t.outputs['Fac'],r.inputs[0]);l.new(r.outputs[0],b.inputs['Base Color'])
    u=n.new('ShaderNodeBump');u.inputs['Strength'].default_value=.18;u.inputs['Distance'].default_value=.001;l.new(t.outputs['Fac'],u.inputs['Height']);l.new(u.outputs[0],b.inputs['Normal'])
    return m
def img(name,path,es=0,rough=.8):
    m=mat(name,rough=rough);n=m.node_tree.nodes;l=m.node_tree.links;b=n['Principled BSDF'];t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.abspath(path))
    if es: l.new(t.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=es;b.inputs['Base Color'].default_value=(0,0,0,1);b.inputs['Specular IOR Level'].default_value=0
    else: l.new(t.outputs[0],b.inputs['Base Color'])
    return m
def screen(name):
    m=mat(name,(.004,.004,.005),.22,spec=.35);n=m.node_tree.nodes;o=n.new('ShaderNodeOutputAOV');o.aov_name=name;o.inputs['Value'].default_value=1
    v=S.view_layers[0].aovs.add();v.name=name;v.type='VALUE';return m
# ---------- geometry ----------
def link(o,m=None,p=None):
    if o.name not in bpy.context.collection.objects: bpy.context.collection.objects.link(o)
    if m: o.data.materials.clear();o.data.materials.append(m)
    if p: o.parent=p
    return o
def box(name,c,s,m,bev=.004,rot=(0,0,0),p=None,seg=3):
    import bmesh
    me=bpy.data.meshes.new(name);bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=s,verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(bev,min(s)*.49),segments=seg,affect='EDGES',profile=.5)
    bm.to_mesh(me);bm.free()
    for f in me.polygons:f.use_smooth=True
    o=bpy.data.objects.new(name,me);o.location=c;o.rotation_euler=rot;link(o,m,p)
    if bev: w=o.modifiers.new('w','WEIGHTED_NORMAL')
    return o
def lathe(name,prof,c,m,seg=64,p=None,rot=(0,0,0)):
    v=[];f=[];k=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg
        v+=[(r*math.cos(a),r*math.sin(a),z) for r,z in prof]
    for i in range(seg):
        j=(i+1)%seg
        for q in range(k-1): f.append((i*k+q,j*k+q,j*k+q+1,i*k+q+1))
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
    for x in me.polygons:x.use_smooth=True
    o=bpy.data.objects.new(name,me);o.location=c;o.rotation_euler=rot;link(o,m,p);return o
def tube(name,pts,r,m,p=None,cyc=False,radii=None):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=5;cu.use_fill_caps=True;s=cu.splines.new('BEZIER');s.bezier_points.add(len(pts)-1)
    for i,(b,q) in enumerate(zip(s.bezier_points,pts)):
        b.co=q;b.handle_left_type=b.handle_right_type='AUTO'
        if radii:b.radius=radii[i]
    s.use_cyclic_u=cyc;return link(bpy.data.objects.new(name,cu),m,p)
def plane(name,c,w,h,m,rot=(math.pi/2,0,0),p=None):
    me=bpy.data.meshes.new(name);me.from_pydata([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[],[(0,1,2,3)])
    u=me.uv_layers.new();[setattr(u.data[i],'uv',x) for i,x in enumerate(((0,0),(1,0),(1,1),(0,1)))]
    o=bpy.data.objects.new(name,me);o.location=c;o.rotation_euler=rot;return link(o,m,p)
def text(s,c,size,font,m,ext=.004,space=1,rot=(math.pi/2,0,0)):
    cu=bpy.data.curves.new(s,'FONT');cu.body=s;cu.font=bpy.data.fonts.load(os.path.abspath(font));cu.size=size;cu.extrude=ext;cu.bevel_depth=ext*.25;cu.align_x='CENTER';cu.space_character=space
    o=bpy.data.objects.new(s,cu);o.location=c;o.rotation_euler=rot;return link(o,m)
def path2d(d):
    tk=re.findall(r'[A-Z]|-?[\d.]+',d);i=0;P=[];c=None;x=y=0
    def nx():
        nonlocal i;v=float(tk[i]);i+=1;return v
    while i<len(tk):
        if tk[i].isalpha(): c=tk[i];i+=1
        if c=='Z':break
        if c in'ML': x,y=nx(),nx();P.append((x,y))
        elif c=='H': x=nx();P.append((x,y))
        elif c=='V': y=nx();P.append((x,y))
        elif c=='Q':
            a,b,e,f=nx(),nx(),nx(),nx()
            for t in np.linspace(0,1,18)[1:]: P.append(((1-t)**2*x+2*t*(1-t)*a+t*t*e,(1-t)**2*y+2*t*(1-t)*b+t*t*f))
            x,y=e,f
        elif c=='A': # semicircles only
            r,_,_,_,sw,e,f=[nx() for _ in range(7)];cx=(x+e)/2;cy=(y+f)/2;a0=math.atan2(y-cy,x-cx);q=math.pi if sw else -math.pi
            for t in np.linspace(0,1,40)[1:]: P.append((cx+r*math.cos(a0+q*t),cy+r*math.sin(a0+q*t)))
            x,y=e,f
    return P
def shape(name,P,c,sc,m,ext=.006):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=ext;cu.bevel_depth=.0012
    s=cu.splines.new('POLY');s.points.add(len(P)-1)
    for q,(x,y) in zip(s.points,P): q.co=((x-120)*sc,-(y-70)*sc,0,1)
    s.use_cyclic_u=True;o=bpy.data.objects.new(name,cu);o.location=c;o.rotation_euler=(math.pi/2,0,0);return link(o,m)
LG={'room':[],'mon':[]}
def light(kind,c,e,col,size=.1,rot=(0,0,0),g='room',sy=None,spot=None,blend=.6):
    d=bpy.data.lights.new('l','AREA' if kind=='AREA' else kind);d.energy=e;d.color=col
    if kind=='AREA': d.size=size;d.shape='RECTANGLE' if sy else 'DISK'
    if sy:d.size_y=sy
    if kind=='POINT':d.shadow_soft_size=size
    if kind=='SPOT':d.shadow_soft_size=size;d.spot_size=spot;d.spot_blend=blend
    o=bpy.data.objects.new('l',d);o.location=c;o.rotation_euler=rot;bpy.context.collection.objects.link(o);LG[g].append(o);return o
def aim(o,t): o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
E_PATH="M0 0H118V28H36V56H104V84H36V92Q36 112 56 112H118A0.1 0.1 0 0 0 118 112V140H48Q0 140 0 92Z"
DZ=.74
SAY=dict(loc=(-.70,-.42,.52),yaw=-.30);DEB=dict(loc=(.745,-.41,.51),yaw=.44)
KB=(-.545,.07,-.22);LP=(.525,.10,.36)  # keyboard / laptop: x,y,yaw
def loc2(k,dx,dy,z=0):
    c,s=math.cos(k[2]),math.sin(k[2]);return (k[0]+dx*c-dy*s,k[1]+dx*s+dy*c,DZ+z)
def build(people=True):
    reset()
    gold=mat('gold',(.83,.56,.2),.24,1,bump=(60,.05));brass=mat('brass',(.62,.43,.18),.32,1);blk=mat('blk',(.012,.012,.013),.42);blk2=mat('blk2',(.03,.03,.033),.5)
    alu=mat('alu',(.30,.30,.32),.34,1);dark=mat('darkmetal',(.035,.032,.03),.4,.7)
    wall=mat('wall',(.085,.066,.055),.82,bump=(35,.25),var=.14,vs=2.2)
    wd=wood('desk',(.24,.125,.062),(.10,.047,.022),1.0);wd2=wood('slat',(.135,.072,.04),(.06,.03,.016),1,.5,(9,9,1))
    # room
    Y=1.0
    # wall with a window hole
    wx0,wx1,wz0,wz1=-1.76,-.95,1.0,2.12
    for n,x0,x1,z0,z1 in(('wl',-4,wx0,0,3.2),('wr',wx1,4,0,3.2),('wb',wx0,wx1,0,wz0),('wt',wx0,wx1,wz1,3.2)):
        box(n,((x0+x1)/2,Y+.06,(z0+z1)/2),(x1-x0,.12,z1-z0),wall,0)
    # vertical slat panelling behind the desk
    for i in range(47):
        x=-.86+i*.062
        if x<.86+.02: box('slat',(x,Y-.012,1.6),(.040,.024,3.2),wd2,.003)
    box('slatback',(0,Y-.001,1.6),(1.8,.004,3.2),mat('sb',(.018,.013,.011),.9),0)
    plane('floor',(0,-1,0),8,6,wood('floor',(.09,.05,.03),(.05,.025,.014)),(0,0,0))
    box('lw',(-3.2,-1,1.6),(.1,5,3.2),wall,0);box('rw',(3.2,-1,1.6),(.1,5,3.2),wall,0)
    plane('ceil',(0,-1,3.2),8,6,mat('ceil',(.06,.05,.045),.9),(math.pi,0,0))
    plane('city',(-1.66,Y+.9,1.62),2.1,1.65,img('city','city.hdr',1.5))
    fr=wood('frame',(.10,.056,.034),(.05,.026,.016),2)
    cx=(wx0+wx1)/2;cz=(wz0+wz1)/2;ww=wx1-wx0;wh=wz1-wz0
    for x in(wx0,wx1,cx): box('f',(x,Y+.03,cz),(.045 if x!=cx else .028,.11,wh+.04),fr,.005)
    for z in(wz0,wz1,cz+.12): box('f',(cx,Y+.03,z),(ww+.04,.11 if z!=cz+.12 else .05,.045 if z!=cz+.12 else .028),fr,.005)
    box('sill',(cx,Y-.03,wz0-.03),(ww+.2,.16,.035),fr,.008)
    # curtains: pleated sheets
    cm=cloth('curtain',(.24,.072,.036),'weave')
    tube('rod',[(wx0-.22,Y-.10,wz1+.13),(wx1+.18,Y-.10,wz1+.13)],.011,brass)
    for x in(wx0-.24,wx1+.2): lathe('fin',[(0,-.022),(.016,-.016),(.022,0),(.016,.016),(0,.022)],(x,Y-.10,wz1+.13),brass)
    for x0,w,sd in((wx0-.17,.30,1),(wx1-.14,.28,2)):
        nu,nv=150,60;u=np.linspace(0,1,nu);vv=np.linspace(0,1,nv);U,V=np.meshgrid(u,vv)
        Z=wz1+.12-V*1.42;ph=U*2*np.pi*6.5+.5*np.sin(U*7+sd)+V*.5*np.sin(U*11+sd);am=.022+.016*V
        X=x0+w*(U+(.5-U)*.22*np.sin(V*np.pi)**2)+.006*np.sin(ph*2);Yy=Y-.10+am*np.sin(ph)+.008*np.sin(U*23+V*4)
        v=np.stack([X,Yy,Z],-1).reshape(-1,3);i=np.arange(nu*(nv-1)).reshape(nv-1,nu)[:,:-1].ravel();f=np.stack([i,i+1,i+nu+1,i+nu],1);mesh('curtain',v,f,cm)
    # desk
    box('desk',(0,.36,DZ-.02),(3.7,.92,.04),wd,.006)
    for x in(-1.6,1.6): box('leg',(x,.36,.35),(.06,.8,.7),dark,.004)
    box('drawers',(1.32,.42,.40),(.5,.72,.62),wd,.006)
    for i in range(3):
        box('dr',(1.32,.055,.60-i*.2),(.47,.02,.185),wd,.005);box('h',(1.32,.035,.60-i*.2),(.14,.014,.012),brass,.004)
    tape=mat('led',(0,0,0),emit=(1,.55,.2),es=6)
    box('led',(0,.80,DZ-.045),(3.4,.01,.008),tape,0)
    light('AREA',(0,.86,DZ+.02),5,(1,.58,.25),1.7,(math.radians(160),0,0),sy=.03)
    # logo frame
    lx,lz=-.03,1.94
    box('lf',(lx,Y-.045,lz),(.80,.03,.52),gold,.006);box('lb',(lx,Y-.056,lz),(.775,.022,.495),mat('lbk',(.008,.0075,.007),.35,bump=(90,.1)),.003)
    q=.00116
    Yf=Y-.072
    U_PATH="M124 0H158V82A24 24 0 0 0 206 82Q206 24 240 0V82A58 58 0 0 1 124 82Z"
    halo=Yf+.002
    shape('E',path2d("M0 0H118V28H36V56H104V84H36V92Q36 112 56 112H126Q136 128 150 140H48Q0 140 0 92Z"),(lx,Yf,lz+.085),q,gold)
    shape('U',path2d(U_PATH),(lx,Yf-.0015,lz+.085),q,gold,.007)
    text('EUTOPIA',(lx,Yf,lz-.098),.092,'fonts/clash.ttf',gold,.005,1.04);text('VENTURES',(lx+.006,Yf,lz-.16),.034,'fonts/satoshi.ttf',gold,.002,1.75)
    tube('pl',[(lx,Y-.04,lz+.27),(lx,Y-.12,lz+.335),(lx,Y-.2,lz+.315)],.006,brass);tube('plh',[(lx-.17,Y-.2,lz+.31),(lx+.17,Y-.2,lz+.31)],.014,brass)
    o=light('AREA',(lx,-.15,2.2),.16,(1,.8,.55),.6);aim(o,(lx,Y,lz));o.data.spread=math.radians(28)
    o=light('AREA',(lx,Y-.2,lz+.293),2.6,(1,.74,.42),.32,sy=.015);aim(o,(lx,Y-.02,lz-.10))
    # shelf
    shz=1.58;box('shelf',(1.30,Y-.11,shz),(.84,.22,.028),wd,.005)
    for x in(1.0,1.6): box('br',(x,Y-.08,shz-.04),(.014,.15,.05),brass,.003)
    rr=np.random.RandomState(2);x=.90;cols=[(.05,.13,.09),(.22,.06,.035),(.36,.23,.07),(.04,.06,.14),(.16,.11,.08),(.05,.15,.10),(.30,.27,.22),(.14,.03,.03),(.03,.035,.05)]
    for i in range(13):
        w=rr.uniform(.020,.038);h=rr.uniform(.17,.245);d=rr.uniform(.13,.16);c=cols[i%9];ti=0 if i<12 else .22
        b=box('book',(x+w/2+(.028 if ti else 0),Y-.12,shz+.014+h/2),(w,d,h),mat('bk',c,.6,bump=(200,.1)),.003,(0,-ti,0))
        if i%2==0:
            for zz in(.3,-.36): box('band',(x+w/2,Y-.12-d/2,shz+.014+h/2+h*zz),(w*.9,.002,.004),gold,0)
        x+=w+.002
    # globe + small plant
    lathe('gb',[(0,0),(.04,0),(.04,.008),(.006,.014),(.006,.04)],(1.44,Y-.12,shz+.014),brass);lathe('gl',[(.055*math.sin(a),-.055*math.cos(a)) for a in np.linspace(0,math.pi,24)],(1.44,Y-.12,shz+.108),mat('globe',(.03,.07,.16),.25,var=.8,vs=14,coat=.5))
    terr=mat('terra',(.36,.13,.065),.7,bump=(60,.3),var=.15,vs=12);soil=mat('soil',(.02,.013,.01),.95,bump=(80,1));leaf=mat('leaf',(.045,.16,.065),.36,sss=.15,var=.35,vs=14);
    def pot(c,s): 
        lathe('pot',[(0,0),(.042*s,0),(.055*s,.085*s),(.062*s,.085*s),(.062*s,.105*s),(.052*s,.105*s),(.050*s,.09*s)],c,terr);lathe('so',[(0,.092*s),(.051*s,.092*s)],c,soil)
    def blade(c,h,lean,az,w,m=leaf,curl=.5):
        n=22;t=np.linspace(0,1,n);out=lean*h*(t**1.6);zz=h*t*(1-curl*lean*t*.55);wd_=w*np.sin(np.pi*np.clip(t*.93+.05,0,1))**.65
        a=np.array([math.cos(az),math.sin(az),0]);b=np.array([-math.sin(az),math.cos(az),0]);v=[]
        for i in range(n):
            o=np.array(c)+a*out[i]+np.array([0,0,zz[i]])
            for k in(-1,-.5,0,.5,1): v.append(o+b*wd_[i]*k+a*(abs(k)*-.18*wd_[i])*-1)
        f=[(i*5+j,i*5+j+1,i*5+j+6,i*5+j+5) for i in range(n-1) for j in range(4)]
        ob=mesh('leaf',np.array(v),np.array(f),m);ob.modifiers.new('s','SOLIDIFY').thickness=.0012;return ob
    pot((1.60,Y-.12,shz+.014),.85)
    for i in range(11): blade((1.60,Y-.12,shz+.09),.10+.07*rr.rand(),.5+.6*rr.rand(),i*2.4,.010)
    # poster and notes
    plane('poster',(1.12,Y-.004,2.07),.27,.36,img('poster','poster.png'),(math.pi/2,math.radians(-2.5),0));lathe('pin',[(0,-.008),(.008,-.004),(.008,.004),(0,.008)],(1.12,Y-.012,2.235),mat('pin',(.5,.04,.03),.3))
    for x,z,c,a in((1.38,2.14,(.62,.42,.10),5),(1.51,2.04,(.55,.22,.10),-6),(1.38,1.97,(.12,.26,.19),-3)): box('note',(x,Y-.006,z),(.095,.0015,.095),mat('nt',c,.85),0,(math.radians(5),math.radians(a),0))
    # PC tower with glass side, 3 fans
    pc=bpy.data.objects.new('pc',None);link(pc);pc.location=(-1.33,.42,DZ);pc.rotation_euler=(0,0,math.radians(24))
    box('foot',(0,0,.008),(.20,.40,.016),blk,.003,p=pc)
    for z in(.018,.465): box('pcp',(0,0,z),(.22,.43,.012),blk2,.004,p=pc)
    box('pcb',(0,.209,.24),(.22,.012,.45),blk2,.003,p=pc);box('pcl',(-.106,0,.24),(.008,.43,.45),blk2,.002,p=pc)
    box('pci',(-.07,.02,.24),(.01,.36,.43),mat('pcb',(.015,.016,.018),.5,bump=(120,.4)),.002,p=pc)
    glass=mat('glass',(.8,.8,.8),.03,trans=1,spec=.5)
    for dx in(-.103,.103): box('pcpost',(dx,-.208,.24),(.012,.012,.45),blk2,.002,p=pc)
    ring=mat('ring',(0,0,0),emit=(1,.50,.13),es=3.2);fan=mat('fan',(.05,.045,.04),.35)
    fans=[]
    for i in range(3):
        z=.095+i*.145;h=bpy.data.objects.new('fan%d'%i,None);link(h,p=pc);h.location=(0,-.196,z);h.rotation_euler=(math.pi/2,0,0);fans.append(h)
        tor=[(.061+.0035*math.cos(a),.0035*math.sin(a)) for a in np.linspace(0,2*math.pi,13)];lathe('ring',tor,(0,0,0),ring,72,h);lathe('hub',[(0,.008),(.018,.008),(.020,0),(.020,-.008)],(0,0,0),fan,32,h)
        for k in range(9):
            a=k*2*math.pi/9;v=[];n=8
            for t in np.linspace(0,1,n):
                r=.018+.039*t;aa=a+t*.55
                for s_,zz in((-.5,-.005),(.5,.005)): v.append((r*math.cos(aa+s_*(.42-.08*t)),r*math.sin(aa+s_*(.42-.08*t)),zz))
            mesh('bl',np.array(v),np.array([(j*2,j*2+1,j*2+3,j*2+2) for j in range(n-1)]),fan).parent=h
        box('fs',(0,-.196,z),(.142,.004,.142),blk,.002,p=pc).location.y=-.186
    gpu=box('gpu',(-.0,.02,.20),(.12,.27,.045),blk2,.006,p=pc);box('gl',(.063,.02,.20),(.002,.2,.008),ring,0,p=pc)
    light('POINT',(-1.30,.36,DZ+.36),1.0,(1,.6,.25),.05);light('POINT',(-1.24,.12,DZ+.2),.45,(1,.6,.25),.08)
    # lamp (left)
    L0=(-1.07,.50,DZ);lathe('lb',[(0,0),(.085,0),(.085,.012),(.07,.02),(.012,.024)],L0,dark)
    el=(-1.17,.52,DZ+.40);hd=(-.985,.34,DZ+.60)
    tube('a1',[(L0[0],L0[1],DZ+.02),el],.0075,brass);tube('a2',[el,hd],.0075,brass)
    for c in(el,hd): lathe('jn',[(0,-.016),(.015,-.014),(.017,0),(.015,.014),(0,.016)],c,dark)
    sh=mat('shade',(.26,.075,.035),.35,coat=.4);si=mat('shadein',(.9,.8,.6),.5)
    dr=Vector((.20,-.28,-1)).normalized();e=dr.to_track_quat('-Z','Y').to_euler()
    lathe('shade',[(.02,.02),(.03,.015),(.045,-.02),(.088,-.095),(.0865,-.096),(.042,-.02),(.026,.010)],hd,sh,64,rot=e)
    bp=Vector(hd)+dr*.055;lathe('bulb',[(.026*math.sin(a),-.026*math.cos(a)) for a in np.linspace(0,math.pi,20)],bp,mat('bulb',(0,0,0),emit=(1,.66,.3),es=26))
    o=light('SPOT',Vector(hd)+dr*.085,26,(1,.66,.34),.035,e,spot=math.radians(118),blend=.5)
    # monitor (ultrawide, gently emissive handled by the 'mon' pass)
    mx,my,mz,mw,mh=-.255,.60,1.235,.96,.415;ry=math.radians(0)
    box('mback',(mx,my+.014,mz),(mw+.022,.026,mh+.024),blk,.008);scr=plane('SCR_M',(mx,my-.0005,mz),mw,mh,screen('scrM'))
    box('chin',(mx,my-.001,mz-mh/2-.006),(mw+.02,.004,.010),blk2,.001)
    box('mled',(mx,my-.004,mz-mh/2-.006),(.016,.001,.002),ring,0)
    tube('marm',[(mx,my+.03,mz-.05),(mx,my+.13,mz-.1),(mx+.0,my+.12,DZ+.2),(mx,my+.12,DZ)],.017,alu);lathe('mfoot',[(0,0),(.12,0),(.12,.008),(.02,.014)],(mx,my+.1,DZ),alu)
    box('cam',(mx,my+.0,mz+mh/2+.024),(.07,.022,.022),blk,.009);box('lbar',(mx,my-.02,mz+mh/2+.018),(.0,.0,.0),blk,0) if 0 else None
    o=light('AREA',(mx,my-.006,mz),5.5,(1,1,1),mw,(math.radians(90),0,0),'mon',mh);aim(o,(mx,-5,mz))
    # keyboard
    kb=bpy.data.objects.new('kb',None);link(kb);kb.location=(KB[0],KB[1],DZ);kb.rotation_euler=(0,0,KB[2])
    box('mat',(.10,.02,.0015),(.82,.34,.003),mat('deskmat',(.012,.013,.014),.85,bump=(500,.3)),.001,p=kb)
    box('kbb',(0,0,.014),(.37,.135,.018),blk2,.004,(math.radians(3),0,0),kb);kc=mat('key',(.055,.052,.05),.55);ka=mat('keyg',(.55,.36,.12),.5)
    for r_ in range(5):
        xk=-.177
        while xk<.17:
            w=.0185
            if r_==0 and abs(xk)<.07: w=.0185
            box('k',(xk+w/2,-.052+r_*.026,.0285+r_*.0012),(w-.0025,.0225,.010),ka if (r_==4 and xk<-.17) or(r_==2 and xk>.14) else kc,.0025,p=kb,seg=2);xk+=.0193
    ms=mesh('mouse',*mc(lambda p:smax(ell(p,A(0,0,0),A(.032,.058,.036)),-p[:,2],.004),(-.05,-.08,-.01),(.05,.08,.05),.003)[:2],mat('mouse',(.02,.02,.022),.35));ms.location=loc2(KB,.285,.0,.004)
    # laptop
    lp=bpy.data.objects.new('lp',None);link(lp);lp.location=(LP[0],LP[1],DZ);lp.rotation_euler=(0,0,LP[2]);lw,lh=.36,.235
    sil=mat('sil',(.36,.355,.35),.33,1)
    box('lpb',(0,0,.009),(lw,.245,.013),sil,.005,p=lp);box('lpk',(0,.035,.0158),(.30,.11,.0008),blk,0,p=lp);box('lpt',(0,-.075,.0158),(.13,.075,.0006),mat('tp',(.28,.28,.28),.4,1),0,p=lp)
    for r_ in range(6):
        for k in range(14): box('lk',(-.139+k*.0214,-.012+r_*.0186,.0166),(.0185,.0158,.0018),blk2,.0012,p=lp,seg=1)
    hinge=bpy.data.objects.new('hinge',None);link(hinge,p=lp);hinge.location=(0,.122,.016);hinge.rotation_euler=(math.radians(-17),0,0)
    box('lid',(0,.004,lh/2+.004),(lw,.006,lh+.008),sil,.003,p=hinge);box('lbz',(0,.0006,lh/2+.004),(lw-.006,.001,lh+.002),blk,0,p=hinge)
    plane('SCR_L',(0,-.0004,lh/2+.006),lw-.016,lh-.016,screen('scrL'),p=hinge)
    o=light('AREA',(0,-.003,lh/2+.006),1.5,(.80,.90,1),lw-.02,(math.radians(90),0,0),'room',lh-.02);o.parent=hinge;o.rotation_euler=(math.radians(-90),0,0);o.rotation_euler=(math.radians(90),0,math.pi) ;o.rotation_euler=(math.radians(-90),math.pi,0)
    # props: mug, phone, notebook, pen
    cer=mat('ceramic',(.62,.55,.43),.25,coat=.5);MG=(1.08,.12,DZ)
    lathe('mug',[(0,0),(.036,0),(.040,.006),(.041,.092),(.0385,.095),(.036,.092),(.035,.012),(0,.010)],MG,cer);lathe('mb',[(.0413,.03),(.0413,.042)],MG,gold);lathe('cof',[(0,.078),(.036,.078)],MG,mat('coffee',(.03,.013,.006),.1))
    tube('mh',[(MG[0]+.038,MG[1],DZ+.075),(MG[0]+.068,MG[1],DZ+.068),(MG[0]+.066,MG[1],DZ+.032),(MG[0]+.038,MG[1],DZ+.022)],.0055,cer)
    box('nb',(.98,.36,DZ+.009),(.15,.21,.016),mat('nb',(.03,.045,.04),.6,bump=(300,.2)),.003,(0,0,-.25));box('nbb',(1.03,.345,DZ+.0175),(.006,.21,.001),gold,0,(0,0,-.25));tube('pen',[(.91,.30,DZ+.022),(1.01,.40,DZ+.022)],.004,gold)
    box('phone',(.245,.06,DZ+.005),(.072,.15,.008),blk,.006,(0,0,-.2));box('phs',(.245,.06,DZ+.0093),(.066,.144,.0004),mat('phs',(.005,.005,.006),.08),0,(0,0,-.2))
    # plant (right)
    PC_=(1.36,.50,DZ);pot(PC_,1.5)
    for i in range(19):
        a=i*2.399;blade((PC_[0]+.02*math.cos(a),PC_[1]+.02*math.sin(a),DZ+.12),.28+.26*rr.rand(),.12+.40*rr.rand(),a,.022+.008*rr.rand(),curl=.35)
    if people:
        skS=mat('skinS',(.40,.205,.115),.48,sss=.25,bump=(260,.18),var=.10,vs=30);skD=mat('skinD',(.33,.165,.092),.48,sss=.25,bump=(260,.18),var=.10,vs=30)
        def hair(n,mel,red):
            m=bpy.data.materials.new(n);m.use_nodes=True;nn=m.node_tree.nodes;nn.clear();b=nn.new('ShaderNodeBsdfHairPrincipled');o=nn.new('ShaderNodeOutputMaterial');b.parametrization='MELANIN'
            b.inputs['Melanin'].default_value=mel;b.inputs['Melanin Redness'].default_value=red;b.inputs['Roughness'].default_value=.32;b.inputs['Radial Roughness'].default_value=.4;b.inputs['Random Roughness'].default_value=.2
            if 'Random Color' in b.inputs:b.inputs['Random Color'].default_value=.2
            m.node_tree.links.new(b.outputs[0],o.inputs[0]);return m
        P={}
        P['S']=Person('S',SAY['loc'],SAY['yaw'],'hoodie',dict(cloth=cloth('hoodie',(.045,.135,.088),'weave'),skin=skS,hair=hair('hS',.84,.5)),loc2(KB,-.095,-.13,.048),loc2(KB,.095,-.13,.048))
        P['D']=Person('D',DEB['loc'],DEB['yaw'],'sweater',dict(cloth=cloth('sweater',(.29,.078,.042),'knit'),skin=skD,hair=hair('hD',.88,.45)),loc2(LP,-.085,-.115,.042),loc2(LP,.085,-.115,.042))
        P['S'].hy={k:KB[2]-SAY['yaw'] for k in'LR'};P['D'].hy={k:LP[2]-DEB['yaw'] for k in'LR'}
        hp=P['S'].head;hm=mat('hp',(.02,.02,.021),.42);bd=[(.101*math.sin(a),-.004,.115+.145*math.cos(a)) for a in np.linspace(-1.62,1.62,15)]
        tube('band',bd,.0085,hm,hp);tube('band2',[(x*1.06,y,.115+(z-.115)*1.05) for x,y,z in bd[3:-3]],.005,mat('hp2',(.05,.045,.04),.6),hp)
        for sg in(-1,1):
            lathe('cup',[(0,.026),(.030,.026),(.037,.018),(.038,-.004),(.034,-.016),(.0,-.016)],(sg*.101,.004,.098),hm,48,hp,(0,sg*math.pi/2,0));lathe('cr',[(.025,.0268),(.0275,.0275),(.030,.0268)],(sg*.101,.004,.098),gold,48,hp,(0,sg*math.pi/2,0))
        lea=mat('leather',(.028,.022,.019),.42,bump=(140,.35),coat=.1)
        for k,d in(('S',SAY),('D',DEB)):
            h=bpy.data.objects.new('chair',None);link(h);h.location=(d['loc'][0],d['loc'][1],0);h.rotation_euler=(0,0,d['yaw']);P[k].chair=h
            def back(p):
                q=p.copy();q[:,1]=q[:,1]+.0-(q[:,0]**2)*1.1-.10*(q[:,2]-.2)
                b=np.abs(q-A(0,0,.20))-A(.195,.016,.145);b=np.linalg.norm(np.maximum(b,0),axis=1)+np.minimum(b.max(1),0)-.028
                return b+.006*np.exp(-((np.abs(q[:,0])-.0)/.006)**2)*0
            v,f,_=mc(back,(-.26,-.09,-.02),(.26,.16,.42),.008)
            c=mesh('cb',v,f,lea);c.parent=h;c.location=(0,-.235,.50)
            pts=[]
            for a in np.linspace(0,2*np.pi,60,endpoint=False):
                cx_=np.sign(np.cos(a))*abs(np.cos(a))**.35*.214;cz_=.20+np.sign(np.sin(a))*abs(np.sin(a))**.35*.164;pts.append((cx_,-.235+cx_**2*1.1+.10*(cz_-.2)-.030,.50+cz_))
            tube('pipe',pts,.0032,brass,h,True);box('seat',(0,.02,.45),(.46,.46,.08),lea,.035,p=h)
            tube('post',[(0,-.27,.60),(0,-.30,.45),(0,-.1,.40)],.018,dark,h);lathe('col',[(.028,0),(.028,.4)],(0,0,.03),dark,24,h)
            for sg in(-1,1): tube('arm',[(sg*.25,-.08,.46),(sg*.285,-.08,.58),(sg*.285,-.06,.665)],.011,dark,h);box('pad',(sg*.285,.02,.675),(.065,.23,.024),blk2,.011,p=h)
    # global fill: moon through window, dim warm room light from behind camera
    o=light('AREA',(-1.5,Y+.5,2.0),16,(.45,.6,1),1.0);aim(o,(-.6,-.5,.9))
    for c,e,col,z,t in(((1.9,-2.6,2.6),3.5,(1,.74,.5),1.2,(.2,.2,1)),((-2.1,-.75,1.75),7,(.42,.58,1),.55,(-.6,-.4,.95)),((2.1,-.55,1.85),7.5,(1,.62,.34),.5,(.7,-.4,.95)),((.25,.25,2.55),5,(1,.70,.42),.5,(0,-.5,1.1)),((-.1,-1.0,1.5),1.1,(1,.66,.40),.25,(-.7,-.4,.95))):
        o=light('AREA',c,e,col,z);aim(o,t)
    W=bpy.data.worlds.new('w');S.world=W;W.use_nodes=True;W.node_tree.nodes['Background'].inputs[0].default_value=(.012,.013,.018,1)
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);link(co);S.camera=co;co.location=(0,-2.75,1.66);co.rotation_euler=(math.pi/2,0,0);cam.sensor_width=36;cam.lens=36;cam.shift_y=-.098
    cam.dof.use_dof=True;cam.dof.focus_distance=2.75;cam.dof.aperture_fstop=5
    return dict(people=P if people else {},fans=fans,kb=kb)
def setup(w,h,spp,denoise=True,group='room'):
    S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.use_denoising=denoise;c.denoiser='OPENIMAGEDENOISE'
    c.max_bounces=6;c.diffuse_bounces=3;c.glossy_bounces=3;c.transmission_bounces=4;c.sample_clamp_indirect=4;c.caustics_reflective=c.caustics_refractive=False
    S.render.resolution_x=w;S.render.resolution_y=h;S.render.threads_mode='AUTO';S.view_settings.view_transform='Raw';S.render.use_persistent_data=True
    S.render.image_settings.media_type='IMAGE';S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='16'
    setgroup(group)
EMI={}
def setgroup(g):
    for k,v in LG.items():
        for o in v:o.hide_render=(k!=g)
    for m in bpy.data.materials:
        if not m.use_nodes or 'Principled BSDF' not in m.node_tree.nodes: continue
        b=m.node_tree.nodes['Principled BSDF'];i=b.inputs['Emission Strength']
        if m.name not in EMI:EMI[m.name]=i.default_value
        i.default_value=EMI[m.name] if g=='room' else 0
    S.world.node_tree.nodes['Background'].inputs[1].default_value=1 if g=='room' else 0
def corners(name,w,h):
    from bpy_extras.object_utils import world_to_camera_view as wc
    bpy.context.view_layer.update();o=bpy.data.objects[name];r=[]
    for i in(3,2,1,0): p=wc(S,S.camera,o.matrix_world@o.data.vertices[i].co);r.append((p.x,1-p.y))
    return r
