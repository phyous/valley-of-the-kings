"""Rectify the upper KV9 photographs, preserving surface coordinates at two scales.

Run from the repository root. Source photographs listed in upper.json use
the same work/kv9/fullNNN.jpg convention as tools/originals.json.
"""
import json
import sys
from pathlib import Path

from c_walls import WALLS, c_wall
from bd_south import plates as south_plates
from c_registers import procession
from f_walls import descent
from f_cobra import cobra
from h_south import southern_wall
from h_north import plates as northern_plates
from b_walls import B_WALLS, b_wall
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
    ('court', 124, [11, 36, 880, 42, 894, 644, 3, 656], 1600, 1110, 2),
    ('serpent', 114, [97, 59, 657, 70, 645, 897, 75, 897], 830, 1240, 2),
    ('inset', 254, [0, 135, 833, 128, 833, 672, 0, 673], 1340, 870, 2),
    ('rod', 153, [0, 1, 673, 1, 674, 896, 3, 895], 880, 1180, 2),
    ('name', 164, [5, 3, 669, 3, 672, 896, 7, 896], 710, 956, 2),
    ('captives', 172, [64, 61, 860, 61, 891, 547, 44, 552], 1696, 1056, 2.4),
    ('cartouche', 220, [6, 3, 666, 3, 667, 897, 1, 894], 764, 1024, 2),
    ('b-sky', 176, [149, 2, 665, 2, 525, 217, 336, 216], 1024, 3470, 1.45),
    ('b-script', 243, [4, 1, 203, 142, 206, 416, 3, 548], 1040, 1000, 1.4),
    ('b-sun', 176, [624, 154, 872, 4, 882, 624, 625, 430], 1200, 1080, 1.4),
    ('c-sky', 133, [1, 9, 897, 10, 899, 661, 3, 660], 1240, 960, 1.6),
    ('d-sky', 142, [267.558,154.17,621.758,158.47,510.315,282.388,383.998,281.831], 1024, 3340, 2),
    ('wing', 175, [98, 223, 831, 230, 775, 407, 143, 405], 1350, 352, 1.75),
    ('lintel', 174, [174, 57, 686, 55, 686, 109, 175, 112], 1296, 144, 1.7),
    ('post', 142, [678, 122, 704, 122, 705, 507, 678, 489], 106, 1410, 1.45),
    ('osiris', 142, [0, 0, 164, 62, 165, 505, 0, 638], 800, 1230, 1.3),
    ('c-west', 84, [588, 236, 689, 130, 689, 461, 587, 404], 1150, 1120, 1.25),
    ('c-east', 84, [202, 138, 306, 235, 308, 402, 200, 456], 1064, 1110, 1.25),
    ('c-alcove', 84, [699, 194, 783, 194, 782, 355, 698, 357], 540, 540, 1.25),
    ('d-west', 174, [757, 46, 899, 2, 899, 613, 763, 536], 1728, 1088, 2.7),
    ('d-jamb', 142, [194, 118, 225, 118, 224, 501, 192, 522], 121, 1340, 1.35),
    ('d-lintel', 142, [232, 56, 670, 56, 670, 109, 232, 110], 1360, 166, 1.3),
    ('e-jamb', 174, [654, 111, 682, 111, 685, 504, 656, 490], 106, 1368, 1.35),
    ('i-corner', 238, [93, 122, 668, 160, 667, 789, 115, 791], 1180, 1340, 1.8),
    ('i-names', 244, [8, 2, 670, 38, 671, 895, 7, 888], 990, 1340, 1.9),
    ('c-names', 84, [84,187, 189,199, 190,356, 85,355], 600,540,1.3),
    ('d-recess', 174, [111,460, 164,447, 165,528, 112,560], 372,660,1.2),
]

def corridor_b(forward, front_quad, width, height):
    # Two views of the same ceiling taken in opposite directions. Register
    # in a common rectified frame. The photographs include different near
    # ends of the sky, with a shared strip of stars between them.
    reverse = cv.imread('work/kv9/full243.jpg')
    reverse_quad = np.float32([[222,2],[682,2],[510,208],[371,208]]) * (max(reverse.shape) / 900)
    frame = np.float32([[0,0],[1500,0],[1500,2150],[0,2150]])
    # RANSAC on SIFT correspondences in the two extended fields.
    alignment = np.array([
        [-1.0209973, .05921462, 1530.15372],
        [.00830523, -1.48474682, 1212.37434],
        [-.000007908865, .00006173687, 1.]])
    area = np.float32([[.087,-.736],[.96,-.736],[.984,1],[.016,1]]) * np.float32([1500,2150])
    to_plate = cv.getPerspectiveTransform(area, np.float32([[0,0],[width,0],[width,height],[0,height]]))
    a = cv.warpPerspective(forward, to_plate @ cv.getPerspectiveTransform(front_quad,frame),
                           (width,height), flags=cv.INTER_LANCZOS4)
    b = cv.warpPerspective(reverse, to_plate @ alignment @ cv.getPerspectiveTransform(reverse_quad,frame),
                           (width,height), flags=cv.INTER_LANCZOS4)
    y = np.linspace(0,1,height)[:,None,None]
    t = np.float32(np.clip((y-.535)/.084,0,1))
    t = t*t*(3-2*t)
    return np.uint8(a*t+b*(1-t))


def ceiling_cast(photo, key):
    # The railing is already present in both source photographs as a cast
    # shadow. It would be lit a second time by the modelled visitor lamps.
    # Estimate the illuminant from the brighter plaster in small transverse
    # strips, ignoring the dark signs. Interpolate the unshadowed baseline
    # between the two shoulders. Apply gain only, with no moved image data.
    across = key == 'c-sky'
    plate = photo if across else cv.transpose(photo)
    h, w = plate.shape[:2]
    # C has a hard lower edge and a softer penumbra on the far side.
    # B includes surviving blue pigment along the axis. Use a broader, more
    # conservative luminance correction there so the painted blue survives.
    bins, rows = (12, 192) if across else (20, 128)
    preview = cv.resize(plate, (bins*120, rows*6), interpolation=cv.INTER_AREA)
    strips = preview.reshape(rows, 6, bins, 120, 3)
    plaster = np.float32(np.percentile(strips, 86, axis=(1, 3)))
    lo, hi = (.425, .74) if across else (.32, .74)
    y = np.float32(np.arange(rows)+.5) / rows
    def shoulder(at):
        return plaster[np.abs(y-at)<.019].mean(0)
    t = np.clip((y-lo)/(hi-lo),0,1)[:,None,None]
    target = (1-t)*shoulder(lo) + t*shoulder(hi)
    if across:
        gain = np.clip(target/np.maximum(plaster, 30), 1, [2.12, 1.94, 1.78])
        gain = cv.GaussianBlur(np.float32(gain), (0,0), .58, sigmaY=.72)
    else:
        ratio = target[...,1] / np.maximum(plaster[...,1], 30)
        gain = cv.GaussianBlur(np.clip(ratio, 1, 1.68), (0,0), 1, sigmaY=2)
        gain = 1+(gain[...,None]-1)*np.float32([.96,.94,.87])
        # The lower plaster in 176 carries a warm secondary cast. Blend
        # gradually to channel-specific gains after the blue field ends.
        weight = np.clip((np.arange(bins)-9)/3,0,1)[None,:,None]
        neutral = cv.GaussianBlur(np.clip(target/np.maximum(plaster, 30),1,1.92), (0,0), .7, sigmaY=1.25)
        gain = np.float32(gain*(1-weight) + neutral*weight)
    edge = np.clip(np.minimum(y-lo,hi-y)/.045,0,1)[:,None,None]
    gain = 1+(gain-1)*edge**2*(3-2*edge)
    result = plate * cv.resize(gain, (w,h), interpolation=cv.INTER_CUBIC)
    return result if across else cv.transpose(result)


# These cameras must be registered *before* the streaming cuts are
# made. The independent colour pass below would introduce new seams.
def publish(name, hi, base, quality=90):
    if not cv.imwrite(str(HI/(name+'.png')), hi, [cv.IMWRITE_PNG_COMPRESSION,1]):
        raise OSError(name)
    if not cv.imwrite(str(OUT/(name+'.webp')), base, [cv.IMWRITE_WEBP_QUALITY,quality]):
        raise OSError(name)
    print(name, base.shape[1], base.shape[0], flush=True)


enlarge=None
if '--camera-sr' in sys.argv:
    sys.argv.remove('--camera-sr')
    from deep_zoom import enhance, model
    from c_walls import recess_pair

    def enlarge(raw):
        return enhance(raw,model,True)

selected=sys.argv[1:]
for key,hi,base in south_plates(selected):
    publish('upper-'+key,hi,base)
if not selected or 'c-band' in selected:
    hi=procession()
    publish('upper-c-band',hi,cv.resize(hi,(1110,1400),interpolation=cv.INTER_AREA))
if not selected or 'cobra' in selected:
    hi=cobra()
    publish('cobra',hi,cv.resize(hi,(1460,960),interpolation=cv.INTER_AREA),94)
if not selected or set(selected).intersection({'passengers','snake-b'}):
    for key,hi,base in descent():
        publish(key,hi,base,94)

if not selected or 'h-descent' in selected:
    hi=southern_wall()
    publish('upper-h-descent',hi,cv.resize(hi,None,fx=.5,fy=.5,interpolation=cv.INTER_AREA),94)
if not selected or set(selected).intersection({'h-procession','h-boat','amduat'}):
    for key,hi,base in northern_plates():
        publish(key,hi,base,94)

originals = json.loads(Path('tools/upper.json').read_text())
for key, index, corners, w, h, factor in surfaces:
    if len(sys.argv)>1 and key not in sys.argv[1:]:continue
    path = 'work/kv9/full%d.jpg' % index
    assert path.removeprefix('work/') in originals
    src = cv.imread(path)
    if src is None:
        raise FileNotFoundError(path)
    if key in WALLS:
        _, w, h, factor = WALLS[key]
    if key in B_WALLS:
        w,h,factor=B_WALLS[key]
    W, H = int(w * factor), int(h * factor)
    if enlarge:
        # Keep more vertical samples on the B and C walls and more
        # horizontal samples from the overhead view of D. The narrow
        # dimension benefits from reconstruction before rectification.
        W,H = {'b-script':(4480,2200), 'serpent':(3456,3100),
               'd-sky':(2880,6680)}.get(key,(W,H))
    quad = np.float32(corners).reshape(4, 2) * (max(src.shape) / 900)
    m = cv.getPerspectiveTransform(quad, np.float32([[0,0],[W,0],[W,H],[0,H]]))
    if key in B_WALLS:
        a = b_wall(key, W, H, enlarge)
    elif key == 'serpent' and enlarge:
        a = recess_pair(W, H, enlarge)
    elif key in WALLS:
        a = c_wall(key, W, H)
    elif key == 'd-west':
        from d_wall import north
        a = north(W, H)
    elif key == 'b-sky':
        a = corridor_b(src, quad, W, H)
    elif key == 'd-sky':
        from corridor_d import corridor_d
        a = corridor_d(src, quad, W, H, enlarge)
    else:
        a = cv.warpPerspective(src, m, (W,H), flags=cv.INTER_LANCZOS4)
    if key in ('c-sky', 'b-sky'):
        a = ceiling_cast(a, key)
    # Balance colour casts and broad light falloff across unrelated cameras.
    small = cv.resize(a, (40,40), interpolation=cv.INTER_AREA).astype('float32')
    mean = small.mean(axis=(0,1))
    tone = [144, 172, 191] if key != 'd-sky' else [128, 142, 151]
    low = cv.GaussianBlur(small, (0,0), 6)
    correction = np.float32(tone) / (.38 * low + .62 * mean)
    a = np.clip((a * cv.resize(correction, (W,H)) - 165)*1.08+165,0,255).astype('uint8')
    name = 'upper-' + key
    base = cv.resize(a, (w,h), interpolation=cv.INTER_AREA)
    publish(name,a,base)
