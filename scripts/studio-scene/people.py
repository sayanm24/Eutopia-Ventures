"""SDF-sculpted founders, skinned in numpy so topology (and cloth folds) stay stable while they move."""
import numpy as np, bpy
from skimage import measure
from scipy.ndimage import map_coordinates
R=np.random.RandomState(7)
_g=R.rand(32,32,32)
def noise(p,f,o=1):
    out=0;a=1
    for i in range(o):
        out=out+a*(map_coordinates(_g,((p*f*(2**i)+i*7.3)%32).T,order=1,mode='grid-wrap')-.5); a*=.5
    return out
A=lambda *v:np.array(v,float)
def cap(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb
    ab=b-a;t=np.clip((p-a)@ab/(ab@ab),0,1)
    return np.linalg.norm(p-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t)
def ell(p,c,r):
    q=(p-c)/r;k=np.linalg.norm(q,axis=1);k2=np.linalg.norm(q/r,axis=1)+1e-9
    return k*(k-1)/k2
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def mc(f,lo,hi,h):
    lo=A(*lo);hi=A(*hi);n=np.ceil((hi-lo)/h).astype(int)
    ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]
    P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
    d=np.concatenate([f(c) for c in np.array_split(P,8)]).reshape(n)
    v,fc,nn,_=measure.marching_cubes(d,0,spacing=(h,)*3)
    v=v+lo;t=v[fc];vol=np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])).sum()
    return v,(fc if vol>0 else fc[:,::-1]).copy(),nn
def mesh(name,v,f,mat,smooth=True):
    m=bpy.data.meshes.new(name);m.from_pydata(v.tolist(),[],f.tolist());m.update()
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o);m.materials.append(mat)
    a=m.attributes.new('rest','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',v.astype(np.float32).ravel())
    return o
def normals(f,v,e=.002):
    n=np.stack([f(v+d)-f(v-d) for d in np.eye(3)*e],1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
def rot(axis,a):
    x,y,z=axis/np.linalg.norm(axis);c,s=np.cos(a),np.sin(a);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def frame(a,b,up):
    y=(b-a)/np.linalg.norm(b-a);x=np.cross(y,up);x/=np.linalg.norm(x);return np.stack([x,y,np.cross(x,y)],1)
def arc(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);x=np.cross(a,b);n=np.linalg.norm(x)
    return np.eye(3) if n<1e-7 else rot(x,np.arctan2(n,a@b))
def ik(s,w,l1,l2,pole):
    d=w-s;L=min(np.linalg.norm(d),l1+l2-.004);u=d/np.linalg.norm(d)
    a=(l1*l1-l2*l2+L*L)/(2*L);h=np.sqrt(max(l1*l1-a*a,1e-6))
    q=pole-(pole@u)*u;q/=np.linalg.norm(q);return s+u*a+q*h

class Person:
    """local space: origin on the seat, facing +y. style: 'hoodie' | 'sweater'"""
    L1,L2=.285,.255
    def __init__(s,name,loc,yaw,style,mats,wristL,wristR):
        s.name,s.style,s.loc,s.yaw=name,style,A(*loc),yaw
        s.M=rot(A(0,0,1),yaw)
        s.w0={'L':s.tolocal(A(*wristL)),'R':s.tolocal(A(*wristR))}
        s.hy={k:-yaw for k in 'LR'}
        s.build(mats)
    def tolocal(s,p): return s.M.T@(p-s.loc)
    def joints(s,P):
        lean=P.get('lean',0);tw=P.get('twist',0);br=P.get('breath',0)
        T=rot(A(0,0,1),tw)@rot(A(1,0,0),-(.13+lean))@rot(A(0,1,0),P.get('side',0))
        J={'T':T,'br':br}
        for k,sg in (('L',-1),('R',1)):
            sh=T@(A(sg*.170,.0,.555)+A(0,0,br*.006+P.get('shrug'+k,0)))
            w=s.w0[k]+P.get('w'+k,np.zeros(3))
            J[k]=(sh,ik(sh,w,s.L1,s.L2,A(sg*.80,-.30,-.62)+P.get('pole'+k,np.zeros(3))),w)
        J['neck']=T@A(0,.0,.640);J['H']=T@rot(A(0,0,1),P.get('yaw',0))@rot(A(1,0,0),P.get('pitch',0)+.05)@rot(A(0,1,0),P.get('tilt',0))
        return J
    def sdf_body(s,p):
        return s.sdf_cloth(p,False)+(.021 if s.style=='hoodie' else .011)
    def sdf_cloth(s,p,hood=True):
        J=s.J0;T=J['T'];q=p@T  # torso local
        hd=s.style=='hoodie'
        d=ell(q,A(0,.01,.06),A(.170,.14,.16))
        d=smin(d,ell(q,A(0,.01,.22),A(.155,.118,.2)),.06)
        d=smin(d,ell(q,A(0,.012,.41),A(.180,.120,.2)),.06)
        d=smin(d,cap(q,A(-.15,-.005,.545),A(.15,-.005,.545),.064),.07)
        d=smin(d,cap(q,A(-.10,-.008,.575),A(0,-.004,.63),.05,.052),.06)
        d=smin(d,cap(q,A(.10,-.008,.575),A(0,-.004,.63),.05,.052),.06)
        # hem band
        d=smin(d,ell(q,A(0,.01,-.01),A(.182,.152,.07)),.03)
        for k in 'LR':
            a,e,w=J[k];u=(w-e)/np.linalg.norm(w-e);c=w-u*.035
            r=.058 if hd else .053
            arm=smin(cap(p,a,e,r+.004,r-.006),cap(p,e,c,r-.006,.043),.03)
            arm=smin(arm,cap(p,c-u*.022,c-u*.006,.044,.043),.008)      # bunched fabric above the cuff
            arm=smax(arm,(p-c)@u,.006)
            d=smin(d,arm,.045)
        if hd and hood:  # hood lying on the back: thick folded roll + pouch
            c=q-A(0,-.040,.612);ct,st=np.cos(.42),np.sin(.42);y=c[:,1]*ct+c[:,2]*st;z=-c[:,1]*st+c[:,2]*ct
            rr=np.sqrt((c[:,0]/.094)**2+(y/.092)**2);tor=np.sqrt(((rr-1)*.093)**2+z**2)-(.024+.010*np.clip(-y/.09,0,1))
            pou=smin(ell(q,A(0,-.108,.538),A(.112,.043,.062)),ell(q,A(0,-.112,.470),A(.066,.038,.078)),.045)
            sw=np.exp(-((q[:,2]-.50)/.07)**2)*(q[:,1]<-.05);cc=q[:,2]-7*q[:,0]**2+.25*q[:,0]
            pou=pou-.0055*np.sin(cc*2*np.pi/.052)*sw+.005*np.exp(-(q[:,0]/.005)**2)*sw
            h=smin(tor,pou,.030)
            d=smax(smin(d,h,.005),-ell(q,A(0,-.032,.668),A(.067,.088,.088)),.010)
        elif not hd and hood:   # ribbed crew collar
            th=np.sqrt(((q[:,0])/.068)**2+((q[:,1]+.002)/.066)**2)
            col=np.sqrt(((th-1)*.067)**2+(q[:,2]-.648-.25*q[:,1])**2)-.0105
            d=smin(d,col,.008)
        return d
    def drape(s,v,f,n):
        '''real cloth solve: an over-long garment settles onto the body; cached to disk'''
        import os
        fn=f'drape_{s.name}.npy'
        if os.path.exists(fn):
            r=np.load(fn)
            if len(r)==len(v): return r
        J=s.J0;sc=bpy.context.scene;hd=s.style=='hoodie'
        bv,bf,_=mc(s.sdf_body,(-.52,-.26,-.10),(.52,.62,.74),.011)
        m0=bpy.data.materials.new('tmp');B=mesh('body',bv,bf,m0);B.modifiers.new('c','COLLISION');B.collision.thickness_outer=.004;B.collision.cloth_friction=14
        v0=v+n*(.004+.002*noise(v,30)[:,None])
        C=mesh('cl',v0,f,m0);q=v@J['T']
        pin=np.clip((q[:,2]-.60)/.03,0,1)+np.clip((.005-q[:,2])/.03,0,1)*(np.abs(q[:,0])<.21)+.0
        for k in'LR':
            a,e,w=J[k];u=(w-e)/np.linalg.norm(w-e);pin+=np.clip(((v-w)@u+.065)/.012,0,1)*(np.linalg.norm(v-w,axis=1)<.09)
        if hd: pin+=np.clip((s.sdf_body(v)-.031)/.006,0,1)*(q[:,1]<-.02)*(q[:,2]>.36)*.97
        pin=np.clip(pin,0,1);g=C.vertex_groups.new(name='pin')
        for lv in np.unique(np.round(pin,1)):
            if lv>0: g.add(np.where(np.round(pin,1)==lv)[0].tolist(),float(lv),'REPLACE')
        md=C.modifiers.new('cloth','CLOTH');t=md.settings;t.quality=9;t.mass=.25;t.vertex_group_mass='pin';t.pin_stiffness=1
        t.tension_stiffness=t.compression_stiffness=40;t.shear_stiffness=20;t.bending_stiffness=7 if hd else 2.0;t.shrink_min=t.shrink_max=-.075 if hd else -.055
        t.tension_damping=t.compression_damping=6;t.air_damping=2
        md.collision_settings.distance_min=.003;md.collision_settings.collision_quality=4;md.collision_settings.use_self_collision=False
        md.point_cache.frame_start=1;md.point_cache.frame_end=60;sc.frame_start=1;sc.frame_end=60;sc.gravity=(0,0,-9.81)
        for fr in range(1,34): sc.frame_set(fr)
        ev=C.evaluated_get(bpy.context.evaluated_depsgraph_get());r=np.empty(len(v)*3,np.float32);ev.data.vertices.foreach_get('co',r);r=r.reshape(-1,3).astype(float)
        print('drape',s.name,len(v),'moved',np.linalg.norm(r-v,axis=1).mean(),np.linalg.norm(r-v,axis=1).max())
        from scipy.sparse import coo_matrix
        E_=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);E_=np.concatenate([E_,E_[:,::-1]]);Am=coo_matrix((np.ones(len(E_)),(E_[:,0],E_[:,1])),shape=(len(v),)*2).tocsr();Am.data[:]=1;dg=np.asarray(Am.sum(1))
        for _ in range(9 if hd else 3):
            for lam in(.55,-.57): r=r+lam*(Am@r/dg-r)
        for _ in range(2 if hd else 1): r=r+.5*(Am@r/dg-r)
        bpy.data.objects.remove(C);bpy.data.objects.remove(B);sc.frame_set(1);np.save(fn,r);return r
    def folds(s,v):
        """signed displacement in metres, ridged so it reads as cloth, strongest at elbows/waist/armpits"""
        J=s.J0;q=v@J['T'];amp=1.0 if s.style=='hoodie' else .7
        w=np.stack([noise(v+9,3.1),noise(v+3,3.1),noise(v+5,3.1)],1)*.16
        armd=[];out=np.zeros(len(v))
        tor=np.ones(len(v))
        for k in 'LR':
            a,e,wr=J[k]
            dd=np.minimum(cap(v,a,e,.065),cap(v,e,wr,.05));m=np.clip(1-(dd+.0)/.03,0,1);sg=-1 if k=='L' else 1
            m*=np.clip((np.abs(q[:,0])-.17)/.05,0,1)
            u=(wr-a)/np.linalg.norm(wr-a);t=(v+w*.5-a)@u
            near=np.exp(-(np.linalg.norm(v-e,axis=1)/.10)**2)+.8*np.exp(-(np.linalg.norm(v-wr,axis=1)/.10)**2)+.4*np.exp(-(np.linalg.norm(v-a,axis=1)/.10)**2)
            rid=1-np.abs(noise(np.stack([t*30,(v@np.cross(u,A(0,0,1)))*7,v[:,2]*7],1),1.0)*3.2)
            out+=m*near*np.clip(rid,-.6,1)*.016; tor*=1-m
        # torso: drapes pulled from shoulders to the waist, horizontal compression above the hem
        dia=np.stack([(q[:,0]+np.sign(q[:,0])*0+w[:,0])*13,(q[:,2]+np.abs(q[:,0])*.9+w[:,1])*6,q[:,1]*4],1)
        r1=1-np.abs(noise(dia,1.)*3.0)
        hor=np.stack([(q[:,0]+w[:,0])*5,(q[:,2]+w[:,2]*.6-np.abs(q[:,0])*.35)*24,q[:,1]*5],1)
        r2=1-np.abs(noise(hor,1.)*3.1)
        hoodm=np.exp(-((q[:,2]-.53)/.09)**2)*(q[:,1]<-.03) if s.style=='hoodie' else 0*q[:,0]
        low=np.exp(-((q[:,2]-.13)/.12)**2)
        out+=tor*(np.clip(r1,-.5,1)*.0135*(1-low*.4)*(1-.75*hoodm)+np.clip(r2,-.5,1)*.019*low)
        s.armm=np.clip(1-tor,0,1)*.75+.10*tor
        return out*amp
    def sdf_head(s,p):
        d=ell(p,A(0,.012,.135),A(.0765,.096,.103))
        d=smin(d,ell(p,A(0,.048,.075),A(.058,.062,.072)),.04)    # face/jaw
        d=smin(d,ell(p,A(0,-.03,.085),A(.062,.06,.062)),.03)      # occiput
        d=smin(d,cap(p,A(0,-.012,-.03),A(0,-.004,.07),.050,.048),.022)
        d=smin(d,cap(p,A(0,.108,.094),A(0,.122,.075),.008,.012),.016) # nose
        return d
    def ear(s,p,sg):
        c=A(sg*.081,.004,.098);q=(p-c);a=sg*.42
        q=np.stack([q[:,0]*np.cos(a)+q[:,1]*np.sin(a)*1,-q[:,0]*np.sin(a)+q[:,1]*np.cos(a),q[:,2]],1)
        q[:,1]+=q[:,2]*.18
        q=q*1.14;e=ell(q,A(0,0,0),A(.0085,.0175,.031))
        rim=np.sqrt(((np.sqrt((q[:,1]/.016)**2+(q[:,2]/.029)**2)-1)*.018)**2+q[:,0]**2)-.0042
        return smin(smax(e,-ell(q,A(sg*.007,.002,.004),A(.007,.010,.019)),.004),rim,.004)
    def sdf_hand(s,p,sg):
        # +y = fingers forward, z up, wrist at origin, palm down
        d=ell(p,A(0,.047,-.002),A(.041,.05,.0145));d=smin(d,cap(p,A(0,-.06,0),A(0,.012,0),.025,.027),.02)
        for i,(b,m,t) in enumerate(s.fing(sg)):
            r=[.0088,.0093,.009,.0078,.0105][i];d=smin(d,smin(cap(p,b,m,r+.001,r),cap(p,m,t,r,r-.0015),.004),.009)
        return d
    def fing(s,sg):
        o=[]
        for i in range(4):
            x=sg*(-.029+.0195*i);L=[.075,.083,.077,.06][i];y=[.083,.088,.084,.074][i]
            b=A(x,y,0);m=b+A(x*.10,L*.52,.010);t=m+A(x*.04,L*.36,-.027);o.append((b,m,t))
        b=A(-sg*.030,.018,-.004);m=A(-sg*.052,.052,-.010);t=A(-sg*.050,.082,-.018);o.append((b,m,t));return o
    def build(s,mt):
        s.J0=J=s.joints({})
        v,f,_=mc(s.sdf_cloth,(-.52,-.26,-.10),(.52,.62,.74),.0075)
        n=normals(s.sdf_cloth,v);v2=s.drape(v,f,n);fo=s.folds(v);print('folds',fo.std(),np.abs(fo).max());v2=v2+n*(fo*s.armm)[:,None]
        s.vc=v2;s.cloth=mesh(s.name+'_cloth',v2,f,mt['cloth'])
        qq=v@J['T'];lin=np.clip((.009-np.abs(ell(qq,A(0,-.032,.668),A(.067,.088,.088))))/.003,0,1)*(qq[:,1]<-.02) if s.style=='hoodie' else qq[:,0]*0
        at=s.cloth.data.attributes.new('lin','FLOAT','POINT');at.data.foreach_set('value',lin.astype(np.float32))
        # weights
        D=[]
        q=v@J['T'];D.append(np.clip(np.maximum(np.abs(q[:,0])-.15,0),0,1)*1.0)
        D=[np.maximum(np.maximum(np.abs(q[:,0])-.155,q[:,1]-.135),0)]
        for k in 'LR':
            a,e,w=J[k];D.append(np.maximum(cap(v,a,e,.07),0));D.append(np.maximum(cap(v,e,w,.06),0))
        W=np.exp(-np.stack(D,1)/.014)
        for j,k in ((1,-1),(3,1)): # stop arm bones grabbing the opposite/inner torso
            mk=np.clip((k*q[:,0]-.10)/.09,0,1);mk=np.maximum(mk,np.clip((q[:,1]-.115)/.05,0,1));mk=mk*mk*(3-2*mk);W[:,j]*=mk;W[:,j+1]*=mk
        s.Wc=W/W.sum(1,keepdims=True)
        # head (rigid)
        hv,hf,_=mc(s.sdf_head,(-.11,-.13,-.07),(.11,.15,.26),.0042)
        s.head=mesh(s.name+'_head',hv,hf,mt['skin'])
        for sg in(-1,1):
            ev,ef,_=mc(lambda p:s.ear(p,sg),(sg*.088-.035,-.04,.055),(sg*.088+.035,.045,.142),.0016)
            e=mesh(s.name+'_ear',ev,ef,mt['skin']);e.parent=s.head
        s.hand={}
        for k,sg in(('L',-1),('R',1)):
            v,f,_=mc(lambda p:s.sdf_hand(p,sg),(-.08,-.09,-.06),(.08,.2,.04),.0032)
            F=s.fing(sg);d=[np.maximum(ell(v,A(0,.035,0),A(.045,.048,.02)),0)]+[np.maximum(np.minimum(cap(v,b,m,.009),cap(v,m,t,.009)),0) for b,m,t in F]
            W=np.exp(-np.stack(d,1)/.003);W/=W.sum(1,keepdims=True)
            s.hand[k]=(mesh(s.name+'_hand'+k,v,f,mt['skin']),v,W,F)
        s.hairgrow(mt['hair'])
        M=np.eye(4);M[:3,:3]=s.M;M[:3,3]=s.loc
        import mathutils;s.W4=M
        s.pose({})
    def hairgrow(s,mat):
        N=26000 if s.style=='hoodie' else 24000
        r=np.random.RandomState(3 if s.style=='hoodie' else 5)
        me=s.head.data;nf=len(me.polygons);co=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)
        fi=np.empty(nf*3,int);me.loops.foreach_get('vertex_index',fi);fi=fi.reshape(-1,3)
        t=co[fi];ar=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)
        pick=r.choice(nf,N*3,p=ar/ar.sum());b=r.dirichlet((1,1,1),N*3);p=(t[pick]*b[:,:,None]).sum(1)
        long=s.style=='hoodie'
        # hairline: nape low at the back, above the ears at the sides, forehead in front
        y=p[:,1];z=p[:,2]
        line=np.interp(y,[-.12,-.06,-.03,.0,.03,.06,.085,.11],[.058,.058,.072,.128,.135,.15,.175,.2] if s.style=='hoodie' else [.066,.066,.082,.130,.137,.15,.175,.2])+noise(p,40)*.006+np.where(y<-.02,(np.abs(p[:,0])/.06)**2*.012,0)
        h=z-line;ok=h>0;p=p[ok];h=h[ok]
        dens=np.clip(h/.03,.12,1);k=r.rand(len(p))<dens;p=p[k][:N];h=h[k][:N];n=len(p)
        nr=normals(s.sdf_head,p)
        crown=A(.012,-.045,.232)
        away=p-crown;away-=(away*nr).sum(1,keepdims=True)*nr;dist=np.linalg.norm(p-crown,axis=1);away/=np.linalg.norm(away,axis=1,keepdims=True)+1e-6
        swirl=np.cross(nr,away);sw=np.exp(-dist/.045)*1.1
        g=np.tile(A(0,-.15,-1),(n,1));g-=(g*nr).sum(1,keepdims=True)*nr
        front=np.clip((p[:,1]-.0)/.05,0,1)
        base=away+swirl*sw[:,None]+g*.45
        cl=np.stack([noise(p+1,22),noise(p+2,22),noise(p+3,22)],1)
        base+=cl*(1.5 if long else .9)
        base-=(base*nr).sum(1,keepdims=True)*nr;base/=np.linalg.norm(base,axis=1,keepdims=True)
        fade=np.clip(h/(.115 if long else .10),0,1)
        if long: L=.003+.056*fade**1.5; lift=.40
        else: L=.0025+.021*fade**1.3; lift=.55
        L*=.75+.5*r.rand(n)
        K=7;pts=np.empty((n,K,3));pts[:,0]=p-nr*.001
        d=base*(1-lift*.6)+nr*lift+r.randn(n,3)*(.10 if long else .13);d/=np.linalg.norm(d,axis=1,keepdims=True)
        cur=pts[:,0]
        for i in range(1,K):
            cur=cur+d*(L/(K-1))[:,None];dd=s.sdf_head(cur);nn=nr
            cur=cur+nn*np.clip(.0025+.0012*i-dd,0,None)[:,None]
            if long:   # flattened under the headphone band
                rr_=np.sqrt((cur[:,0]/.092)**2+((cur[:,2]-.115)/.136)**2);m=np.exp(-((cur[:,1]+.004)/.022)**2)*np.clip(1-1/np.maximum(rr_,1),0,1)
                cur=cur.copy();cur[:,0]-=cur[:,0]*m;cur[:,2]-=(cur[:,2]-.115)*m
            pts[:,i]=cur
            wav=np.stack([noise(cur+4+p*.0,34),noise(cur+6,34),noise(cur+8,34)],1)*(1.5 if long else .4)
            d=d+base*.30+g*(.22 if long else .05)-nr*(.16 if long else .05)+wav*.55;d/=np.linalg.norm(d,axis=1,keepdims=True)
        hc=bpy.data.hair_curves.new(s.name+'_hair');hc.add_curves([K]*n)
        hc.attributes['position'].data.foreach_set('vector',pts.astype(np.float32).ravel())
        ra=hc.attributes.get('radius') or hc.attributes.new('radius','FLOAT','POINT')
        ra.data.foreach_set('value',np.tile(np.linspace(.00024,.00007,K),n).astype(np.float32))
        o=bpy.data.objects.new(s.name+'_hair',hc);bpy.context.collection.objects.link(o);hc.materials.append(mat);o.parent=s.head
    def put(s,o,v):
        w=v@s.M.T+s.loc;o.data.vertices.foreach_set('co',w.astype(np.float32).ravel());o.data.update()
    def pose(s,P):
        import mathutils
        J=s.joints(P);J0=s.J0;B=[]
        B.append((J['T']@J0['T'].T,np.zeros(3),np.zeros(3)))
        for k in 'LR':
            for i in (0,1):
                B.append((arc(J0[k][i+1]-J0[k][i],J[k][i+1]-J[k][i]),J0[k][i],J[k][i]))
        v=s.vc;out=np.zeros_like(v)
        for j,(Rm,o0,o1) in enumerate(B):
            out+=s.Wc[:,j:j+1]*((v-o0)@Rm.T+o1)
        q=v@J0['T'];bk=np.exp(-((q[:,2]-.42)/.16)**2)*np.clip(1-np.abs(q[:,0])/.24,0,1)
        out+=(out-(J['T']@A(0,0,.4)))*(bk*.022*J['br'])[:,None]
        s.put(s.cloth,out)
        M=np.eye(4);M[:3,:3]=s.M@J['H'];M[:3,3]=s.M@J['neck']+s.loc
        s.head.matrix_world=mathutils.Matrix(M.tolist())
        for k,sg in(('L',-1),('R',1)):
            o,v,W,F=s.hand[k];a,e,w=J[k]
            fl=P.get('f'+k,[0]*5);out=W[:,0:1]*v
            for i,(b,m,t) in enumerate(F):
                f2=(fl[i]*1.15 if fl[i]>.6 else (fl[i]*9 if fl[i]<0 else 0));dm=(t-m)/np.linalg.norm(t-m);w2=np.clip(((v-m)@dm)/.010+.5,0,1)[:,None]
                vv=v*(1-w2)+w2*((v-m)@rot(A(1,0,0),-f2).T+m)
                Rm=rot(A(1,0,0),-fl[i]);out=out+W[:,i+1:i+2]*((vv-b)@Rm.T+b)
            # hand heading: blend forearm direction with straight-at-keyboard
            fd=(w-e)/np.linalg.norm(w-e);want=rot(A(0,0,1),s.hy[k]+P.get('hy'+k,0))@A(0,1,0)
            y=fd*A(1,1,.35)*.45+want*.7;pt=P.get('pt'+k);y=y if pt is None else (1-pt[0])*y/np.linalg.norm(y)+pt[0]*(lambda d:d/np.linalg.norm(d))(s.tolocal(pt[1])-w);y/=np.linalg.norm(y);x=np.cross(y,A(0,0,1));x/=np.linalg.norm(x);Rm=np.stack([x,y,np.cross(x,y)],1)
            s.put(o,out@Rm.T+w)
