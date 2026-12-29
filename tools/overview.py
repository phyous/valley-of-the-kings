"""Intermediate zoom level for photographs that exceed eight tile slots.

The half scale grid groups 2x2 fine cells. Page edges still have a 12px
gutter. The browser can derive all addresses from the fine manifest.
"""
import json
import math
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import cv2 as cv
import numpy as np

def reduce_plate(item, root=Path('public/close'), source=None):
    key, (w,h,a,b) = item
    x,y = math.ceil(w/a), math.ceil(h/b)
    if x*y <= 8:
        return
    folder = root/key
    half = source
    if half is None:
        # Assemble the unpadded image first so the filter crosses page edges.
        image = np.empty((b*y,a*x,3), np.uint8)
        for i in range(x*y):
            v,u = divmod(i,x)
            tile = cv.imread(str(folder/f'{i}.webp'))
            image[b*v:b*(v+1),a*u:a*(u+1)] = tile[12:-12,12:-12]
        half = cv.resize(image[:h,:w], (w//2,h//2), interpolation=cv.INTER_AREA)
    if half.shape[:2] != (h//2,w//2):
        raise ValueError(f'Half grid mismatch for {key}')
    x,y = math.ceil(x/2), math.ceil(y/2)
    padded = cv.copyMakeBorder(half,12,12+y*b-h//2,12,12+x*a-w//2,cv.BORDER_REPLICATE)
    for j in range(y):
        for i in range(x):
            path = folder/f'm{j*x+i}.webp'
            block = padded[b*j:b*(j+1)+24,a*i:a*(i+1)+24]
            if not cv.imwrite(str(path),block,[cv.IMWRITE_WEBP_QUALITY,88]):
                raise OSError(path)
    print(key,x*y,flush=True)

if __name__=='__main__':
    from zoom_sources import frames
    manifest=json.loads(Path('src/detail.json').read_text())
    cv.setNumThreads(2)
    with ThreadPoolExecutor(4) as pool:
        # deep_zoom.py already wrote these directly from the lossless
        # source. Never recompress them during a general refresh.
        list(pool.map(reduce_plate,(item for item in manifest.items() if item[0] not in frames)))
