"""Rebuild the most magnified plates with clean SPAN and source consistency.
Run after the registration and standard tile passes. See notes/close-ups.md.
"""
import hashlib
import json
import shutil
import sys
from pathlib import Path

import cv2 as cv
import numpy as np
import spandrel
from upscale import DEVICE, DTYPE, CROPS, ROOT, warp, tone_match, enhance, write_pages
from overview import reduce_plate
from focus import restore, WIDTHS

from zoom_sources import frames

weights = Path('work/sr/2xSPAN_ch48_clean.safetensors')
if hashlib.sha256(weights.read_bytes()).hexdigest()!='f6e2ab451dd03d008c09d921d16af8722597277c2311e341a9362a21e35a8c4a':
    raise ValueError('Unexpected clean SPAN weights')
model=spandrel.ModelLoader().load_from_file(str(weights)).eval().to(device=DEVICE,dtype=DTYPE)
stage=Path('work/sr/registered')
manifest=Path('src/detail.json')

def registration(pic):
    small=cv.resize(pic,(384,384),interpolation=cv.INTER_AREA)
    return cv.GaussianBlur(cv.cvtColor(small,cv.COLOR_BGR2GRAY),(0,0),1.1).ravel()

def process(key):
    room,name=key.split('/')
    base=cv.imread('public/'+key+'.webp')
    if frames[key]:
        pic=tone_match(warp(room,CROPS[key],*frames[key]),base)
        soft=cv.bilateralFilter(pic,5,26,2)
        pic=cv.addWeighted(pic,.75,soft,.25,0)
        del soft
    elif room=='kv9':
        pic=cv.imread('work/upper/hi/'+name+'.png')
        if pic is None:raise FileNotFoundError(name)
    else:
        pic=cv.imread('work/kv17/registered/'+name+'.png')
        if pic is None:
            raise FileNotFoundError('Run kv17-plates.py --registered first')
    correlation=float(np.corrcoef(registration(pic),registration(base))[0,1])
    if correlation<.90:
        raise ValueError(f'{key} changed registration ({correlation:.4f})')
    photo=restore(key,pic)
    difference=cv.absdiff(photo,pic)
    if difference.max()>18 or difference.mean()>6:
        raise ValueError(f'{key} exceeded the source correction limit')
    if key in WIDTHS:
        print(key,'mean correction',round(difference.mean(),3),flush=True)
    del difference,pic
    hi=enhance(photo,model,True)
    down=cv.resize(hi,photo.shape[1::-1],interpolation=cv.INTER_AREA)
    error=np.mean(cv.absdiff(down,photo))
    if error>3:
        raise ValueError(f'{key} failed round trip ({error:.2f})')
    print(key, 'source round trip MAE',round(error,3), flush=True)
    folder=stage/key
    if folder.exists():
        shutil.rmtree(folder)
    record=write_pages(key,hi,correlation,stage)
    # Encode the intermediate grid straight from the restored input.
    # Avoid reducing and recompressing an already lossy fine grid.
    reduce_plate((key,record),stage,photo)
    del hi,down,photo
    # Replace the entire grid, including obsolete edge and half-size tiles.
    # Keep the current tiles until both newly encoded grids have succeeded.
    data=json.loads(manifest.read_text())
    dest=ROOT/key
    if dest.exists():
        shutil.rmtree(dest)
    folder.rename(dest)
    data[key]=record
    manifest.write_text(json.dumps(dict(sorted(data.items())))+'\n')

if __name__=='__main__':
    for key in sys.argv[1:] or frames:
        process(key)
