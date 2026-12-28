"""Build small illumination fields at authoring time, independent of zoom.
RGB stores an estimate of the local ground under the ink. This is lighting
data, never a replacement inscription. Original detail stays on the GPU.
"""
import json
from pathlib import Path
import cv2 as cv
import numpy as np

root=Path('public/grounds')
for key in json.loads(Path('src/detail.json').read_text()):
    room,name=key.split('/')
    if name in {'limestone','floor','stair','wood','rock','cedar','planks','threshold'}:continue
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
    if room=='kv62':sm[:]=[196,227,249]
    out=root/(key+'.webp')
    out.parent.mkdir(parents=True,exist_ok=True)
    if not cv.imwrite(str(out),np.uint8(sm),[cv.IMWRITE_WEBP_QUALITY,90]):raise IOError(key)
