import numpy as np,math
from scene import *
T=8.0
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*t*(t*(6*t-15)+10)
def win(t,a,b,c,d): return float(ss(a,b,t)*(1-ss(c,d,t)))
def osc(t,n,p=0): return math.sin(2*math.pi*(n*t/T)+p)
def tap(t,i,seed):  # periodic finger taps
    r=np.random.RandomState(seed*11+i);v=0
    for h in r.choice(40,7,replace=False)*.2+r.rand()*.1:
        d=(t-h+T/2)%T-T/2;v+=math.exp(-(d/.055)**2)
    return .42*min(v,1)
def pose(who,t,X):
    P=X['people'][who];M=P.M
    if who=='S':
        m=win(t,3.9,4.9,6.3,7.3);look=win(t,3.6,4.5,6.4,7.2);down=win(t,1.5,1.9,2.5,3.0)
        ty=1-m;beat=max(0,osc(t,8))**2
        mouse=np.array(loc2(KB,.285,-.075,.040));home=M@P.w0['R']+P.loc;wig=win(t,4.9,5.1,6.0,6.3)
        mo=np.array([.022*math.sin((t-4.9)*3.3),.016*math.sin((t-4.9)*4.7),0])*wig
        arc=np.array([0,0,.035*math.sin(math.pi*m)])
        dR=(mouse-home)*m+mo+arc+np.array([.006*osc(t,9),.004*osc(t,7,1),.003*osc(t,13)])*ty
        dL=np.array([.007*osc(t,8,2),.004*osc(t,11),.003*osc(t,14)])
        d=dict(lean=.012*osc(t,1)+.02*down,breath=osc(t,2),twist=-.035*look,side=.008*osc(t,1,1),
          yaw=-.05-.20*look+.03*osc(t,2,2),pitch=-.045*beat-.16*down+.02*osc(t,1),tilt=.025*osc(t,4)+.03*look,
          wR=M.T@dR,wL=M.T@dL,fR=[tap(t,i,1)*ty+m*(.12 if i<4 else 0) for i in range(5)],fL=[tap(t,i+9,2) for i in range(5)],shrugR=.008*m)
        P.mouse=(np.array(loc2(KB,.285,0,.004))+mo)
        return d
    g=win(t,1.2,2.2,3.5,4.6);nod=win(t,2.4,2.6,2.8,3.0)-.0;tp=win(t,5.2,5.7,6.8,7.3)
    tgt=A(.02,.60,1.26);hold=A(.36,.0,1.09)+A(.006*osc(t,5),0,.010*osc(t,6)+.012*nod);home=M@P.w0['L']+P.loc
    dL=(hold-home)*g+A(.006*osc(t,9),.003*osc(t,7),.003*osc(t,12))*(1-g)+A(-.02,-.03,0)*math.sin(math.pi*g)
    pad=np.array(loc2(LP,.02,-.165,.040));hr=M@P.w0['R']+P.loc
    dR=(pad-hr)*tp+A(.012*math.sin(t*4),.010*math.sin(t*5),0)*win(t,5.7,5.9,6.6,6.8)+A(.006*osc(t,8,1),.003*osc(t,10),.003*osc(t,13))*(1-tp)
    look=win(t,.9,1.8,4.0,4.9)
    return dict(lean=.014*osc(t,1,2)-.02*g,breath=osc(t,2,1.4),twist=.04*look,side=.008*osc(t,1),
      yaw=.06+.13*look+.03*osc(t,2),pitch=-.08+.09*look-.05*nod+.015*osc(t,3),tilt=-.02*osc(t,1)-.03*look,
      wL=M.T@dL,wR=M.T@dR,fL=[tap(t,i,3)*(1-g)+g*[-.05,1.35,1.45,1.5,.5][i] for i in range(5)],fR=[tap(t,i+5,4)*(1-tp)+.1*tp for i in range(5)],poleL=g*A(.70,.1,-.75),ptL=(g,tgt),shrugL=.018*g)
def apply(X,who,t):
    P=X['people'][who];P.pose(pose(who,t,X));P.chair.rotation_euler[2]=P.yaw+(.015*osc(t,1) if who=='S' else .012*osc(t,1,1))
    if who=='S': bpy.data.objects['mouse'].location=P.mouse
REG={'S':(.07,.445,0,.585),'D':(.555,.885,0,.575)}
