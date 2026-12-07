from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as I
for n,w,o in(('ClashDisplay-Variable',600,'clash'),('Satoshi-Variable',500,'satoshi'),('JetBrainsMono-Variable',500,'mono')):
    f=TTFont(f'fonts/{n}.woff2');f.flavor=None;f=I(f,{'wght':w});f.save(f'fonts/{o}.ttf')
import numpy as np,cv2
r=np.random.RandomState(4);W,H=1400,1100;S=np.zeros((H,W,3),np.float32)
t=np.linspace(0,1,H)[:,None,None]
S[:]=np.array([.012,.022,.055])*(1-t)+np.array([.075,.072,.10])*t
S+=np.exp(-((t-.80)/.16)**2)*np.array([.16,.085,.04])
for _ in range(240):
    x,y=r.randint(W),r.randint(int(H*.6));S[y,x]+=r.rand()*.8
lights=np.zeros_like(S)
def block(x,w,top,c,p):
    S[top:,x:x+w]=c
    for yy in range(top+10,H,15):
        for xx in range(x+6,x+w-8,12):
            if r.rand()<p:
                col=np.array([1,.68,.32]) if r.rand()<.8 else np.array([.7,.85,1])
                lights[yy:yy+7,xx:xx+6]=col*r.uniform(.3,1.5)
x=0
while x<W:
    w=r.randint(50,120);block(x,w,r.randint(int(H*.60),int(H*.72)),np.array([.022,.026,.042]),.20);x+=w+r.randint(0,12)
# Howrah Bridge: two towers, cantilever trusses
def ln(a,b,th=3,c=(.05,.045,.05)): cv2.line(S,tuple(map(int,a)),tuple(map(int,b)),c,th,cv2.LINE_AA)
by=int(H*.745);top=int(H*.565);tx=(430,960)
def chord(x):
    if x<tx[0]: return np.interp(x,[120,tx[0]],[by-34,top])
    if x>tx[1]: return np.interp(x,[tx[1],1270],[top,by-34])
    u=(x-tx[0])/(tx[1]-tx[0]);return top+(by-62-top)*(1-(2*u-1)**2)**.8
xs=np.linspace(120,1270,47)
for a,b in zip(xs[:-1],xs[1:]):
    ln((a,chord(a)),(b,chord(b)),6);ln((a,by),(b,by),9);ln((a,chord(a)),(a,by),2)
    ln((a,chord(a)),(b,by),2);ln((a,by),(b,chord(b)),2)
    if 1: cv2.circle(lights,(int(a),by-6),3,(1.6,1.0,.45),-1)
for q in tx: ln((q,top-12),(q,by+30),11);cv2.circle(lights,(q,top-16),4,(2.4,.25,.15),-1)
for a in xs[::2]: cv2.circle(lights,(int(a),int(chord(a))),2,(1.2,.75,.35),-1)
S[by+30:]=S[by+30:]*.3+np.array([.018,.022,.036]) # river
refl=cv2.GaussianBlur(lights[by-200:by+30][::-1],(0,0),5,sigmaY=26)*2.2
h=min(H-by-30,230);S[by+30:by+30+h]+=refl[:h]
S+=lights;S+=cv2.GaussianBlur(lights,(0,0),9)*1.3
m=np.zeros_like(S);cv2.circle(m,(815,320),52,(1.0,.93,.78),-1,cv2.LINE_AA)
for a in((800,305,13),(832,337,9),(825,300,6),(795,341,7)): cv2.circle(m,a[:2],a[2],(.82,.76,.64),-1,cv2.LINE_AA)
m=cv2.GaussianBlur(m,(0,0),2);S=S*(1-m[...,2:]/.78)+m*2.4+cv2.GaussianBlur(m,(0,0),60)*.35+cv2.GaussianBlur(m,(0,0),170)*.35
S=cv2.GaussianBlur(S,(0,0),1.6)
cv2.imwrite('city.hdr',S[...,::-1].astype(np.float32));cv2.imwrite('out/city.png',(np.clip(S,0,1)**(1/2.2)*255)[...,::-1])
# wireframe poster
from PIL import Image,ImageDraw
im=Image.new('RGB',(600,800),(226,216,196));d=ImageDraw.Draw(im);g=(120,112,100)
d.rounded_rectangle((50,60,550,120),12,outline=g,width=5);d.ellipse((66,76,94,104),outline=g,width=4)
d.rectangle((50,150,280,400),outline=g,width=5);d.line((50,150,280,400),fill=g,width=3);d.line((280,150,50,400),fill=g,width=3)
for i in range(6): d.line((310,170+i*38,550-(i%3)*50,170+i*38),fill=g,width=8)
for i in range(3): d.rounded_rectangle((50+i*172,440,206+i*172,600),14,outline=g,width=5)
d.rounded_rectangle((50,650,550,725),36,fill=(52,84,66));im.save('poster.png')
