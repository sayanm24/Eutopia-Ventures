import asyncio,sys,base64,os
from playwright.sync_api import sync_playwright
full=len(sys.argv)>1
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files']);g=b.new_page(viewport=dict(width=1120,height=900));g.on('pageerror',lambda e:print('ERR',e));g.goto('file://'+os.path.abspath('screens.html')+'');g.evaluate('ready')
    os.makedirs('scr',exist_ok=True)
    for k in(range(768) if full else [0.5,2.6,3.8,6.2,10.6,13.9,18.6,22.7,27.5,30.5]):
        t=k/24 if full else k
        d=g.evaluate("t=>{seek(t);return [m.toDataURL(),l.toDataURL()]}",t)
        for n,x in zip('ml',d): open(f'scr/{n}_{k:04d}.png' if full else f'scr/test_{n}_{k}.png','wb').write(base64.b64decode(x.split(',')[1]))
    b.close()
