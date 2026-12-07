import numpy as np,cv2
def patch(base,r,box,W=1920,H=1152):
    for f,b in(('fr/patch_logo.exr',(.27,.75,.575,1)),('fr/patch_win.exr',(.04,.22,.59,.90))):
        p=r(f);x0,y0,x1,y1=box(b,W,H);h,w=p.shape[:2];q=18
        m=np.clip(np.minimum(np.arange(w),np.arange(w)[::-1])/q,0,1)[None]*(np.clip(np.arange(h)[::-1]/q,0,1)*(1 if b[3]==1 else np.clip(np.arange(h)/q,0,1)))[:,None]
        base[y0:y0+h,x0:x0+w]+=(p-base[y0:y0+h,x0:x0+w])*m[...,None].astype(np.float32)
