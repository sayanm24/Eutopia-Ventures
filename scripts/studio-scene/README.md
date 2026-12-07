# Studio scene (hero loop)

Source for `public/media/studio.*`. Everything is procedural: no downloaded models or textures.

Needs Python 3.13, ffmpeg and:
`pip install bpy==5.3.0 scikit-image scipy opencv-python-headless OpenEXR fonttools brotli playwright` then `playwright install chromium`

Copy `app/fonts/*.woff2` into `fonts/` here and create an empty `out/` folder, then run in this order:

1. `python prep.py`: city view, poster, fonts
2. `python render.py info`, then `S`, `D`, `base`, `patch 40`, `fan`, `maskD`, `xD`, `xS` (about 3 hours on 2 CPU cores)
3. `python shots.py full`: frames for the monitor and laptop (`screens.html`)
4. `python comp.py full`: writes `master.mp4`; encode it with ffmpeg

| Change | Edit | Re-run |
|---|---|---|
| What the screens show | `screens.html` | 3, 4 (needs the `fr/` renders from step 2) |
| How the founders move | `anim.py` | 2 (`S`/`D`, `base`, `maskD`, `xS`/`xD`), 4 |
| Room, props, lights, clothes | `scene.py`, `people.py` | 2, 4 |
