"""Rectify the upper KV9 photographs, preserving surface coordinates at two scales.

Run from the repository root. Source photographs listed in upper.json use
the same work/kv9/fullNNN.jpg convention as tools/originals.json.
"""
import json
from pathlib import Path

import cv2 as cv
import numpy as np

OUT = Path('public/kv9')
HI = Path('work/upper/hi')
HI.mkdir(exist_ok=True, parents=True)
cv.setNumThreads(4)

# Source coordinates are on a 900 pixel preview of the longest side after
# EXIF orientation. Corners run clockwise from the upper left.
surfaces = [
    ('re', 187, [14, 1, 641, 0, 645, 677, 2, 672], 1010, 1120, 2),
    ('guide', 198, [3, 0, 674, 1, 673, 890, 0, 897], 900, 1220, 2),
    ('sleepers', 232, [12, 71, 837, 56, 848, 612, 0, 629], 1500, 1000, 2),
    ('court', 124, [11, 36, 880, 42, 894, 644, 3, 656], 1600, 1110, 2),
    ('serpent', 114, [97, 59, 657, 70, 645, 897, 75, 897], 830, 1240, 2),
    ('inset', 254, [0, 135, 833, 128, 833, 672, 0, 673], 1340, 870, 2),
    ('rod', 153, [0, 1, 673, 1, 674, 896, 3, 895], 880, 1180, 2),
    ('name', 164, [5, 3, 669, 3, 672, 896, 7, 896], 710, 956, 2),
    ('captives', 172, [26, 61, 860, 61, 898, 657, 0, 663], 1480, 1080, 2),
    ('praise', 173, [7, 78, 861, 45, 900, 642, 38, 663], 1560, 1070, 2),
    ('cartouche', 220, [6, 3, 666, 3, 667, 897, 1, 894], 764, 1024, 2),
    ('b-sky', 176, [144, 1, 668, 1, 555, 176, 298, 176], 1104, 1060, 1.5),
    ('b-wall', 176, [27, 19, 242, 145, 244, 380, 19, 547], 1200, 1040, 1.4),
    ('b-script', 243, [4, 1, 203, 142, 206, 416, 3, 548], 1040, 1000, 1.4),
    ('b-sun', 176, [624, 154, 872, 4, 882, 624, 625, 430], 1200, 1080, 1.4),
    ('c-sky', 133, [1, 9, 897, 10, 899, 661, 3, 660], 1240, 960, 1.6),
    ('d-sky', 142, [283, 156, 620, 155, 516, 265, 371, 263], 964, 1416, 1.3),
    ('wing', 175, [98, 223, 831, 230, 775, 407, 143, 405], 1350, 352, 1.75),
    ('lintel', 174, [174, 57, 686, 55, 686, 109, 175, 112], 1296, 144, 1.7),
    ('post', 142, [678, 122, 704, 122, 705, 507, 678, 489], 106, 1410, 1.45),
    ('osiris', 142, [0, 0, 164, 62, 165, 505, 0, 638], 800, 1230, 1.3),
]
originals = json.loads(Path('tools/upper.json').read_text())
for key, index, corners, w, h, factor in surfaces:
    path = 'work/kv9/full%d.jpg' % index
    assert path.removeprefix('work/') in originals
    src = cv.imread(path)
    if src is None:
        raise FileNotFoundError(path)
    W, H = int(w * factor), int(h * factor)
    quad = np.float32(corners).reshape(4, 2) * (max(src.shape) / 900)
    m = cv.getPerspectiveTransform(quad, np.float32([[0,0],[W,0],[W,H],[0,H]]))
    a = cv.warpPerspective(src, m, (W,H), flags=cv.INTER_LANCZOS4)
    # Balance colour casts and broad light falloff across unrelated cameras.
    small = cv.resize(a, (40,40), interpolation=cv.INTER_AREA).astype('float32')
    mean = small.mean(axis=(0,1))
    tone = [144, 172, 191] if key != 'd-sky' else [128, 142, 151]
    low = cv.GaussianBlur(small, (0,0), 6)
    correction = np.float32(tone) / (.38 * low + .62 * mean)
    a = np.clip((a * cv.resize(correction, (W,H)) - 165)*1.08+165,0,255).astype('uint8')
    name = 'upper-' + key
    cv.imwrite(str(HI/(name+'.png')), a, [cv.IMWRITE_PNG_COMPRESSION,1])
    base = cv.resize(a, (w,h), interpolation=cv.INTER_AREA)
    cv.imwrite(str(OUT/(name+'.webp')), base, [cv.IMWRITE_WEBP_QUALITY,76])
    print(name, w, h, flush=True)
