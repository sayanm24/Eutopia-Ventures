import OpenEXR,numpy as np,cv2,sys,json,os,subprocess
W,H=1920,1152;N=96;FPS=24;LOOP=192;TOT=768
cv2.setNumThreads(2)
r=lambda p:np.ascontiguousarray(OpenEXR.File(p).channels()['ViewLayer.Combined'].pixels[...,:3].astype(np.float32))
REG={'S':(.07,.445,0,.585),'D':(.555,.885,0,.575)}
def box(b,w,h): return int(b[0]*w+1e-6),h-int(b[3]*h+1e-6),int(b[1]*w+1e-6),h-int(b[2]*h+1e-6)
def up43(a,b):
    '''place a 1440-wide crop into 1920 space with exact sub-pixel alignment'''
    x0,y0,x1,y1=box(b,1440,864);X0,Y0,X1,Y1=-(-x0*4//3),-(-y0*4//3),x1*4//3,y1*4//3
    xx,yy=np.meshgrid((np.arange(X0,X1)+.5)*.75-.5-x0,(np.arange(Y0,Y1)+.5)*.75-.5-y0);return cv2.remap(a,xx.astype(np.float32),yy.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0),(X0,Y0,X1,Y1)
enc=lambda x:np.log1p(x*8)          # flow / blending in a perceptual space
g8=lambda x:(np.clip(enc(x).mean(-1)/2.2,0,1)*255).astype(np.uint8)
base={g:r(f'fr/base_{g}.exr') for g in('room','mon')}
from pb import patch
patch(base['room'],r,box)
class Crop:
    def __init__(s,who):
        _,s.b=up43(r(f'fr/{who}_room_000.exr'),REG[who]);s.w=s.b[2]-s.b[0];s.h=s.b[3]-s.b[1];up=lambda a:up43(a,REG[who])[0]
        s.room=[up(r(f'fr/{who}_room_{k:03d}.exr')).astype(np.float16) for k in range(N)]
        s.mon=[up(r(f'fr/{who}_mon_{k:03d}.exr')).astype(np.float16) for k in range(0,N,2)]
        import glob,re;s.x={g:{int(re.search(r'_f(\d+)',p)[1]):up(r(p)).astype(np.float16) for p in glob.glob(f'fr/{who}_{g}_f*.exr')} for g in('room','mon')}
        d0=enc(s.room[0].astype(np.float32));m=np.zeros((s.h,s.w),np.float32)
        for k in range(N): m=np.maximum(m,np.abs(cv2.GaussianBlur(enc(s.room[k].astype(np.float32))-d0,(0,0),2.5)).max(-1))
        m=cv2.dilate((m>.035).astype(np.float32),np.ones((15,15)));m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((25,25)));m=cv2.GaussianBlur(cv2.dilate(m,np.ones((11,11))),(0,0),6)
        e=np.ones_like(m);q=26;rx=np.clip(np.arange(s.w)/8,0,1)*np.clip((s.w-1-np.arange(s.w))/8,0,1);ry=np.clip(np.arange(s.h)/q,0,1);s.m=(m*rx[None]*ry[:,None])[...,None]
        s.dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);s.c={}
        yy,xx=np.mgrid[0:s.h,0:s.w].astype(np.float32);s.g=np.stack([xx,yy],-1)
    def mid(s,L,i,j):
        a,b=L[i].astype(np.float32),L[j].astype(np.float32);ga,gb=g8(a),g8(b);f=s.dis.calc(ga,gb,None);bk=s.dis.calc(gb,ga,None)
        A=cv2.remap(a,s.g-f*.5,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);B=cv2.remap(b,s.g-bk*.5,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);return .5*(A+B)
    def get(s,f):
        f%=LOOP;k=f//2;a=s.x['room'][f].astype(np.float32) if f in s.x['room'] else s.room[k].astype(np.float32) if f%2==0 else s.mid(s.room,k,(k+1)%N)
        q=f//4;u=(f%4)/4;m0=s.mon[q].astype(np.float32)
        if f in s.x['mon']: return a,s.x['mon'][f].astype(np.float32)
        if u: # warp along room-flow free approach: blend around mid
            md=s.mid(s.mon,q,(q+1)%(N//2));m0=md if u==.5 else .5*(m0+md) if u==.25 else .5*(md+s.mon[(q+1)%(N//2)].astype(np.float32))
        return a,m0
def wb(n): return cv2.imread(n)[...,::-1].astype(np.float32)/255
C=json.load(open('corners.json'))
def quad(n,z=1): return np.float32([[x*W,y*H] for x,y in C[n]])
LB=None
def tone(x):
    x=x*1.42;x=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1);return x
rs=np.random.RandomState(5)
# dust in the lamp cone + room
DU=[(rs.uniform(.10,.36),rs.uniform(.50,.74),rs.uniform(.6,1.7),rs.choice([1,2,3]),rs.rand(),rs.uniform(-.03,.03),1.0) for _ in range(34)]+[(rs.rand(),rs.rand(),rs.uniform(.6,1.4),rs.choice([1,2]),rs.rand(),rs.uniform(-.04,.04),.35) for _ in range(40)]
def city(img,t):  # twinkling city lights, a plane crossing
    x0,y0,x1,y1=int(.03*W),int(.36*H),int(.155*W),int(.60*H);R_=img[y0:y1,x0:x1];lum=R_.mean(-1);m=np.clip((lum-.35)/.5,0,1)
    n=city.n[:y1-y0,:x1-x0];R_*=(1+m*.45*np.sin(2*np.pi*(t/8*np.round(1+n*5)+n*9)))[...,None]
city.n=cv2.resize(rs.rand(60,60).astype(np.float32),(600,600),interpolation=cv2.INTER_NEAREST)
NB=np.float32(rs.rand(64,64));NB=cv2.GaussianBlur(np.tile(NB,(3,3)),(0,0),2.2)[64:128,64:128];NB=(NB-NB.min())/(NB.max()-NB.min())
MUG=((.5+1.08/2.87)*W,None)
def steam(img,t,cx,cy):
    w,h=100,190;yy,xx=np.mgrid[0:h,0:w].astype(np.float32);v=1-yy/h;d=0;T_=2*np.pi*t/8
    for i,(o,a,k,n) in enumerate(((-7,15,6.5,2),(3,-17,5.2,2),(9,12,7.8,3))):
        c=w/2+o*(1-v*.5)+a*v*np.sin(v*k-T_*n+i*2)+6*v*np.sin(v*13-T_*(n+1)+i);puff=.55+.45*np.sin(v*7-T_*n+i*2.1)
        d=d+puff*np.exp(-((xx-c)/(2.2+8*v))**2)/(1+2.2*v)
    d=d*np.clip(v*7,0,1)*np.clip((1-v)*1.25,0,1)**1.5;x,y=int(cx-w/2),int(cy-h);img[y:y+h,x:x+w]+=d[...,None]*np.float32([.15,.118,.088])
def sway(img,t,b,amp,ph,top=True): # cloth / leaf sway: shear-like displacement, pinned at one end
    x0,y0,x1,y1=b;p=img[y0:y1,x0:x1];h,w=p.shape[:2];yy,xx=np.mgrid[0:h,0:w].astype(np.float32);v=yy/h if top else 1-yy/h
    e=np.clip(xx/(w*.14),0,1)*np.clip((w-xx)/(w*.14),0,1);e*=np.clip(yy/(h*.1),0,1)*np.clip((h-yy)/(h*.06),0,1)
    dx=amp*e*v**1.4*(np.sin(2*np.pi*t/8+ph+v*2)+.4*np.sin(2*np.pi*t*3/8+ph*2+xx/w*3));img[y0:y1,x0:x1]=cv2.remap(p,xx+dx.astype(np.float32),yy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
B_=lambda a,b,c,d:(int(a*W),int(b*H),int(c*W),int(d*H))
fans=[r(f'fr/fan_{k}.exr') for k in range(6)];FB=box((.03,.16,.15,.46),W,H)
fm=cv2.GaussianBlur((sum(np.abs(f-fans[0]).max(-1) for f in fans)>.02).astype(np.float32),(0,0),3)[...,None].clip(0,1)
cr={w:Crop(w) for w in'SD'}
masks=[]
for k in range(N): m,LB=up43(r(f'fr/mask_D_{k:03d}.exr')[...,1].copy(),(.58,.74,.11,.32));masks.append(np.clip((cv2.GaussianBlur(m,(0,0),.8)-.2)/.65,0,1))
import glob,re
MX={int(re.search(r'_f(\d+)',p)[1]):np.clip((cv2.GaussianBlur(up43(r(p)[...,1].copy(),(.58,.74,.11,.32))[0],(0,0),.8)-.2)/.65,0,1) for p in glob.glob('fr/mask_D_f*.exr')}
def zoom(t):
    u=t%8;s=lambda a,b:(lambda q:q*q*q*(q*(6*q-15)+10))(np.clip((u-a)/(b-a),0,1));return 1+.115*s(.2,4.6)*(1-s(6.4,8))
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);VG=(1-.42*np.clip(((xx/W-.48)/.62)**2+((yy/H-.56)/.72)**2-.25,0,1))[...,None]
LX0,LY0,LX1,LY1=850,140,1060,340;_l=base['room'][LY0:LY1,LX0:LX1];LM=np.clip((_l.mean(-1)-.22)/.2,0,1)*np.clip((_l[...,0]/(_l[...,2]+1e-3)-1.6)/.5,0,1)
SX0,SY0,SX1,SY1=100,172,405,470;_s=base['room'][SY0:SY1,SX0:SX1];SM=cv2.GaussianBlur(((_s[...,2]>_s[...,0]*1.25)&(_s[...,2]<.55)&(_s[...,2]>.06)).astype(np.float32),(0,0),1.2)
def deco(img,t):
    yy_,xx_=np.mgrid[0:LY1-LY0,0:LX1-LX0];u=((t+3)%8)/2.2;img[LY0:LY1,LX0:LX1]*=(1-.45*LM+LM*.9*np.exp(-((xx_+yy_*.45-(-60+u*420))/24)**2))[...,None].astype(np.float32)
    yy_,xx_=np.mgrid[0:SY1-SY0,0:SX1-SX0].astype(np.float32);f_=lambda a,b,n,o:cv2.remap(NB,(xx_*a+t/32*64*n+o)%64,(yy_*b+o)%64,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    c=np.clip(f_(.05,.15,1,5)*.65+f_(.11,.3,2,30)*.35-.42,0,1)*SM;img[SY0:SY1,SX0:SX1]+=c[...,None]*np.float32([.10,.105,.15])
def frame(f,z=None):
    t=f/FPS;room=base['room'].copy();mon=base['mon'].copy()
    sm=wb(f'scr/m_{f%TOT:04d}.png')**2.2;sl=wb(f'scr/l_{f%TOT:04d}.png')**2.2
    for c in cr.values():
        a,m=c.get(f);x0,y0,x1,y1=c.b;room[y0:y1,x0:x1]+=(a-room[y0:y1,x0:x1])*c.m;mon[y0:y1,x0:x1]+=(m-mon[y0:y1,x0:x1])*c.m
    x0,y0,x1,y1=FB;fk=fans[(f*1)%6];inS=cr['S'].b[0]
    room[y0:y1,x0:x1]+=(fk-fans[0])*fm
    city(room,t);deco(room,t)
    # monitor light: tinted by what is on screen right now
    av=np.mean([cv2.resize(wb(f'scr/m_{(f+o)%TOT:04d}.png')**2.2,(1,1),interpolation=cv2.INTER_AREA)[0,0] for o in(-3,0,3)],0);lum=av.mean();tint=av/(lum+1e-4);tint=.25+.75*tint;pw=.22+2.0*lum**.75
    fl=1-.012*np.sin(t*2*np.pi*5/8)*np.sin(t*2*np.pi*13/8)
    img=room*fl+mon*(tint*pw).astype(np.float32)
    for b,a,p,tp in((B_(.0,.17,.052,.76),4.5,0,1),(B_(.150,.17,.262,.72),5,2,1),(B_(.855,.50,.985,.80),6,1,0)):sway(img,t,b,a,p,tp)
    for x,y,rad,n,ph,dx,o in DU:
        u=(t/32*n*2+ph)%1;X=(x+dx*np.sin(u*6.28))*W;Y=(y-.22*u)*H;al=o*np.sin(np.pi*u)*(.6+.4*np.sin(t*2*np.pi*3/8+ph*9))
        if 3<X<W-4 and 3<Y<H-4: q=img[int(Y)-3:int(Y)+4,int(X)-3:int(X)+4];gx=np.exp(-((np.arange(7)-3-X%1)/rad)**2);gy=np.exp(-((np.arange(7)-3-Y%1)/rad)**2);q+=(np.outer(gy,gx)*al*.20)[...,None].astype(np.float32)*np.float32([1,.72,.38])
    steam(img,t,*MG)
    z=zoom(t) if z is None else z;cx,cy=.40*W,.43*H;A=np.float64([[z,0,cx*(1-z)],[0,z,cy*(1-z)],[0,0,1]])
    A[0,2]=np.clip(A[0,2],W*(1-z),0);A[1,2]=np.clip(A[1,2],H*(1-z),0)
    img=cv2.warpAffine(img,A[:2],(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).clip(0)
    # screens, warped straight to output resolution so text stays crisp
    h,w=sm.shape[:2];P=A@cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),quad('SCR_M'))
    sm=cv2.GaussianBlur(sm,(0,0),.75);on=cv2.warpPerspective(np.ones((h,w),np.float32),P,(W,H),flags=cv2.INTER_AREA);s=cv2.warpPerspective(sm,P,(W,H),flags=cv2.INTER_LINEAR)
    gl=s*.80
    h,w=sl.shape[:2];P=A@cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),quad('SCR_L'));sl=cv2.GaussianBlur(sl,(0,0),1.1)
    k=(f%LOOP)//2;mk=MX[f%LOOP] if f%LOOP in MX else masks[k] if f%2==0 else .5*(masks[k]+masks[(k+1)%N]);full=np.zeros((H,W),np.float32);full[LB[1]:LB[3],LB[0]:LB[2]]=mk;full=cv2.warpAffine(full,A[:2],(W,H))
    ol=cv2.warpPerspective(np.ones((h,w),np.float32),P,(W,H));s2=cv2.warpPerspective(sl,P,(W,H));gl=gl+s2*(full*.36)[...,None]
    img=img*(1-.85*on[...,None])+gl
    # bloom
    sml=cv2.resize(np.clip(img-.55,0,4),(W//4,H//4),interpolation=cv2.INTER_AREA);bl=cv2.GaussianBlur(sml,(0,0),5)*.22+cv2.GaussianBlur(sml,(0,0),22)*.16+cv2.GaussianBlur(cv2.resize(gl,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),30)*.10
    img=img+cv2.resize(bl,(W,H),interpolation=cv2.INTER_LINEAR)
    o=tone(img*VG);o=o**(1/2.2);o=o+(o-.5)*.0;o=o*np.float32([1.01,1,.99])
    return o
MG=(.5*W+1.08/2.87*W,0)
from math import atan
# mug rim: world (1.08,.12,.74+.09) through the fixed camera
d=2.75+.12;MG=((.5+1.08/d)*W,(.5-((.74+.085-1.66)/d/.6)+(-.098/.6))*H)
MG=(MG[0]+20,MG[1]+4)
if __name__=='__main__':
    D=lambda o,f:np.clip(o*255+((np.random.RandomState(f%7).rand(H,W,1)-.5)*1.6),0,255).astype(np.uint8)
    if sys.argv[1]=='t':
        for f in map(int,sys.argv[2].split(',')): cv2.imwrite(f'out/c_{f}.png',D(frame(f),f)[...,::-1])
    else:
        p=subprocess.Popen(f'ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -preset veryfast -crf 8 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf scale=out_color_matrix=bt709 master.mp4'.split(),stdin=subprocess.PIPE)
        for f in range(TOT):
            p.stdin.write(D(frame(f),f).tobytes())
            if f%24==0: print(f,flush=True)
        p.stdin.close();p.wait()
