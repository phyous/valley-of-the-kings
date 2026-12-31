"""Build small illumination fields at authoring time, independent of zoom.
RGB stores an estimate of the local ground under the ink. This is lighting
data, never a replacement inscription. Original detail stays on the GPU.
"""
import json
import sys
from pathlib import Path
import cv2 as cv
import numpy as np

root=Path('public/grounds')
# Registered frames may arrive at different times. Bring the estimated
# camera correction smoothly to unity at a shared edge, so even a wall
# with only one half loaded never acquires a vertical exposure step.
joins={
    'upper-b-script':'r','upper-b-sun':'lr','upper-guide':'l',
    'upper-b-king':'r','upper-re':'lr','upper-b-wall':'lr','upper-sleepers':'lr','upper-b-damage':'l',
    'upper-praise':'r','upper-d-east':'l',
    'upper-h-procession':'r','upper-h-boat':'lr','amduat':'l',
    'upper-passengers':'r','snake-b':'l',
}
for key in json.loads(Path('src/detail.json').read_text()):
    if len(sys.argv)>1 and key not in sys.argv[1:]:continue
    room,name=key.split('/')
    if name in {'limestone','floor','stair','wood','rock','cedar','planks'}:continue
    image=cv.imread('public/'+key+'.webp')
    h,w=image.shape[:2]
    ratio=512/max(w,h)
    bgr=cv.resize(image,(max(8,round(w*ratio)),max(8,round(h*ratio))),interpolation=cv.INTER_AREA)
    # A broad closing across fine inscriptions, followed by a low pass.
    # Use light plaster on predominantly dark fields, not a blue ground.
    value=cv.morphologyEx(bgr,cv.MORPH_CLOSE,cv.getStructuringElement(cv.MORPH_ELLIPSE,(23,23)))
    sm=cv.GaussianBlur(value,(0,0),9).astype('float32')
    sm=np.maximum(sm,[144,159,174])
    sm[:,:,0]=np.minimum(sm[:,:,0],sm[:,:,1])
    sm[:,:,1]=np.minimum(sm[:,:,1],sm[:,:,2])
    sm=sm*.68+np.array([188,214,233])*.32
    if room=='kv9' and name in joins:
        x=np.linspace(0,1,sm.shape[1])
        for side in joins[name]:
            t=np.clip(((x if side=='l' else 1-x)-.008)/.088,0,1)[None,:,None]
            sm=sm+(np.array([190,217,234])-sm)*(1-t*t*(3-2*t))
    if room=='kv62':sm[:]=[196,227,249]
    out=root/(key+'.webp')
    out.parent.mkdir(parents=True,exist_ok=True)
    if not cv.imwrite(str(out),np.uint8(sm),[cv.IMWRITE_WEBP_QUALITY,90]):raise IOError(key)
