import sys,time;from anim import *;import scene
job=sys.argv[1];N=96;X=build();S=scene.S;R_=S.render;os.makedirs('fr',exist_ok=True)
def go(path,b=None):
    R_.use_border=R_.use_crop_to_border=bool(b)
    if b:R_.border_min_x,R_.border_max_x,R_.border_min_y,R_.border_max_y=b
    i=R_.image_settings;i.media_type='MULTI_LAYER_IMAGE';i.file_format='OPEN_EXR_MULTILAYER';i.color_depth='16';R_.filepath=os.path.abspath(path);bpy.ops.render.render(write_still=True)
if job=='info':
    setup(1920,1152,1);json.dump({n:corners(n,1,1) for n in('SCR_M','SCR_L')},open('corners.json','w'));sys.exit()
for p in'SD':apply(X,p,0)
if job=='base':
    for g in('room','mon'): setup(1920,1152,110 if g=='room' else 70,group=g);go(f'fr/base_{g}.exr')
elif job.startswith('mask'):
    who=job[4:]
    def prep(w,h):
        setup(w,h,12,denoise=False);setgroup('mask');S.cycles.max_bounces=0;S.cycles.use_adaptive_sampling=False
        for n,c in(('scrM',(1,0,0,1)),('scrL',(0,1,0,1))):
            b=bpy.data.materials[n].node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=c;b.inputs['Emission Strength'].default_value=1
    if who=='B': prep(1920,1152);go('fr/mask_B.exr')
    else:
        prep(1440,864)
        for k in range(int(sys.argv[2]) if len(sys.argv)>2 else N): apply(X,who,k*T/N);go(f'fr/mask_{who}_{k:03d}.exr',(.58,.74,.11,.32));print('KEY',job,k,flush=True)
elif job[0]=='x':
    who=job[1];rg={'D':[(27,54),(83,112),(124,139),(162,177)],'S':[(93,119),(150,177)]}[who];fs=[f for a,b in rg for f in range(a,b)]
    setup(1440,864,14)
    for f in fs:
        apply(X,who,f/24)
        if f%2: S.cycles.samples=14;setgroup('room');go(f'fr/{who}_room_f{f:03d}.exr',REG[who])
        if f%4: S.cycles.samples=9;setgroup('mon');go(f'fr/{who}_mon_f{f:03d}.exr',REG[who])
        print('KEY',job,f,flush=True)
    if who=='D':
        setup(1440,864,12,denoise=False);setgroup('mask');S.cycles.max_bounces=0;S.cycles.use_adaptive_sampling=False
        for n,c in(('scrM',(1,0,0,1)),('scrL',(0,1,0,1))):
            b=bpy.data.materials[n].node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=c;b.inputs['Emission Strength'].default_value=1
        for f in fs:
            if f%2: apply(X,who,f/24);go(f'fr/mask_D_f{f:03d}.exr',(.58,.74,.11,.32))
elif job=='patch':
    setup(1920,1152,int(sys.argv[2]));go('fr/patch_logo.exr',(.27,.75,.575,1));go('fr/patch_win.exr',(.04,.22,.59,.90))
elif job=='fan':
    setup(1920,1152,40)
    for k in range(6):
        for j,f in enumerate(X['fans']): f.rotation_euler=(math.pi/2,math.radians(k*40/6+j*13),0)
        go(f'fr/fan_{k}.exr',(.03,.16,.15,.46))
else:
    setup(1440,864,14)
    for k in range(N):
        apply(X,job,k*T/N);t=time.time()
        for g in(('room','mon') if k%2==0 else('room',)):
            fn=f'fr/{job}_{g}_{k:03d}.exr'
            if not os.path.exists(fn): setgroup(g);go(fn,REG[job])
        print('KEY',job,k,round(time.time()-t,1),flush=True)
