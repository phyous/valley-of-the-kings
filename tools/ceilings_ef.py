"""Build the photographed ceilings over KV9's chambers E and F.

Run python tools/ceilings_ef.py from the project root. Store Diego Delso's
originals as work/kv9/full273.jpg (DD 48) and full274.jpg (DD 49).
Photographs and adapted plates licensed under CC BY-SA 4.0.
https://commons.wikimedia.org/wiki/File:Tumba_de_Ramsés_V_y_de_Ramsés_VI,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_48.jpg
https://commons.wikimedia.org/wiki/File:Tumba_de_Ramsés_V_y_de_Ramsés_VI,_Valle_de_las_Reyes,_Luxor,_Egipto,_2022-04-03,_DD_49.jpg
"""
from pathlib import Path

import cv2 as cv
import numpy as np

# Source corners clockwise from the left edge at the approach to each room.
# E includes the two bands of royal names, F stops at the columns. The output
# ratios match E's 4.16 x 4.51 m ceiling and the 3.12 x 7.19 m central bay in F.
PLATES = {
    'night': (273, [1030,4488, 1065,5, 6132,6, 6050,4492], 4160,4510, 1456,1579),
    'nut': (274, [1294,92, 3975,89, 3888,6851, 1324,6902], 2620,6038, 1312,3024),
}


def balance(image, plate):
    # Downweight photographed floodlighting. Estimate only broad changes
    # from the high end of the green channel, between dark ink and clipped
    # red highlights in ochre. No repair or replacement of the painted marks.
    h, w = image.shape[:2]
    thumb = cv.resize(image, (640,960), interpolation=cv.INTER_AREA)
    cells = thumb.reshape(24,40,16,40,3)
    white = np.float32(np.percentile(cells[...,1], 91, axis=(1,3)))
    light = cv.GaussianBlur(white, (0,0), 1.15, sigmaY=1.85)
    if plate == 'night':
        gain = np.clip(188/light, .79, 1.22)**.85
        tint, saturation = [1.06,.96,.865], .87
        edge_tint = [-.107,-.015,.048]
    else:
        gain = np.clip(170/light, .77, 1.42)**.86
        tint, saturation = [1.18,.93,.81], .73
        edge_tint = [-.097,-.025,.065]
    result = cv.resize(gain, (w,h), interpolation=cv.INTER_CUBIC)[...,None] * image
    # The edges were lit by cooler lights than the centre. Interpolate a
    # white balance across the plate without following the pigment boundaries.
    x = np.linspace(-1, 1, w, dtype=np.float32)
    side = np.clip(np.abs(x)*1.6-.32, 0, 1)
    side = side*side*(3-2*side)
    result *= np.float32(tint) * (1 + side[None,:,None]*np.float32(edge_tint))
    gray = cv.cvtColor(result, cv.COLOR_BGR2GRAY)[...,None]
    return np.uint8(np.clip(gray + (result-gray)*saturation, 0, 255))


def build(plate):
    index, corners, W, H, w, h = PLATES[plate]
    path = Path('work/kv9')/f'full{index}.jpg'
    source = cv.imread(str(path))
    if source is None:
        raise FileNotFoundError(path)
    quad = np.float32(corners).reshape(4,2)
    matrix = cv.getPerspectiveTransform(quad, np.float32([[0,0],[W,0],[W,H],[0,H]]))
    result = cv.warpPerspective(source, matrix, (W,H), flags=cv.INTER_LANCZOS4)
    result = balance(result, plate)
    out = Path('work/upper/hi')
    out.mkdir(parents=True, exist_ok=True)
    if not cv.imwrite(str(out/(plate+'.png')), result, [cv.IMWRITE_PNG_COMPRESSION,1]):
        raise OSError(f'Cannot save {plate} detail plate')
    base = cv.resize(result, (w,h), interpolation=cv.INTER_AREA)
    if not cv.imwrite(f'public/kv9/{plate}.webp', base, [cv.IMWRITE_WEBP_QUALITY,82]):
        raise OSError(f'Cannot save {plate} base plate')
    print(f'{plate}: base {w} x {h}, registered source {W} x {H}')


if __name__ == '__main__':
    cv.setNumThreads(4)
    for name in PLATES:
        build(name)
