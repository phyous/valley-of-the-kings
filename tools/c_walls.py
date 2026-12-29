"""Rectify the walls in KV9, Corridor C.

Inputs are the upright full photographs, numbered as in tools/upper.json.
Coordinates in the west pair use DD 72 (297), in the east pair DD 46 (271).
The right panel of each pair begins at the same pixel column where the left
panel stops. Keep both UV ranges complete on the geometry for those pairs.
The serpent atlas has a separate, disjoint UV range for each jamb.
"""
from pathlib import Path

import cv2 as cv
import numpy as np


# Plate, (reference x0, x1), width and height of the small plate, source scale.
# Use these at the same stage as the rectifications in upper.py, before grading.
WALLS = {
    'serpent': (None, 1328, 1240, 2),
    'rod':    ((-1525, 520), 792, 1320, 2.5),
    'c-west': ((520, 6950), 1856, 960, 3),
    'c-east': ((54, 2950), 1008, 1896, 2.75),
    'osiris': ((2950, 6996), 1000, 1320, 3),
}

# Destination frame -> upright original. RANSAC on SIFT matches in the
# overlap after rectifying the strongly oblique view through Gate D (142).
# DD 45/72 share a distinctive pair of cartouche rows and a diagonal scar.
# At the other end of this wall the staff, legs and text tie 153 to 142.
WEST = {
    142: [[1.296807457, .039313660, -10343.06583],
          [1.073330127, -2.056009365, 423.261598],
          [.00046424886146, .00001445824658, -2.019041637]],
    153: [[2.355945108, .073534914, 3097.513303],
          [-.122144652, 2.732085766, -4096.33590],
          [-.00002356680588, .00001871930263, .965560841]],
    270: [[1.021939803, -.023817041, -225.51520],
          [-.019106763, 1.064107975, 85.491667],
          [-.00000078662913, -.00000307624105, .9999371295]],
}
EAST = {
    142: [[.457767021, -.0099915355, -1245.01149],
          [.361612140, .747054369, -1726.325528],
          [.00016112475903, -.00000421247444, .499222705]],
}


def photo(index):
    path = Path(f'work/kv9/full{index}.jpg')
    # The research cache uses identical originals under a different path.
    if not path.exists():
        path = Path(f'work/multiview/originals/full{index}.jpg')
    a = cv.imread(str(path))
    if a is None:
        raise FileNotFoundError(path)
    return a


def rect(x0, y0, x1, y1):
    return np.float32([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])


def oblique():
    # A small triangle at the sun disc lies above the field of view
    # of photograph 142. Use only this corner of Prazeres' view through C.
    quad = [[766.8,304.1], [776.97,293.86], [777.20,429.04], [767.25,430.96]]
    return cv.getPerspectiveTransform(rect(-1540, 0, 0, 1520), np.float32(quad) * (4000 / 1180))


def finish(a):
    # Balance each exposure before blending. Ignore empty edges of the
    # quadrilateral when estimating colour and the broad lighting falloff.
    thumb = cv.resize(a, (48, 48), interpolation=cv.INTER_AREA).astype(np.float32)
    ok = np.float32(thumb.max(2) > 58)
    mean = (thumb * ok[:, :, None]).sum((0, 1)) / max(ok.sum(), 1)
    thumb = np.where(ok[:, :, None] > 0, thumb, mean)
    low = cv.GaussianBlur(thumb, (0, 0), 5.2)
    gain = np.float32([148, 174, 193]) / np.maximum(.34 * mean + .66 * low, 64)
    return np.uint8(np.clip(a * cv.resize(gain, a.shape[1::-1]), 0, 255))


def limestone_infill(width, height):
    # The oblique view 84 gives us about 61 native columns at this location.
    # Retain its broad colours and relative wear only. The fine grain is
    # a procedural material, with directional roughness measured beside
    # the loss. The random phase avoids copying any actual mark twice.
    h, w = 1080, 1260
    quad = np.float32([[1283,1698], [1344,1690], [1346,2044], [1284,2074]])
    transform = cv.getPerspectiveTransform(quad, rect(0,0,w,h))
    raw = cv.warpPerspective(photo(84), transform, (w,h), flags=cv.INTER_CUBIC)
    light = np.float32(finish(raw))

    def blur(field, radius):
        return cv.GaussianBlur(field, (0,0), radius)

    wear = blur(abs(light[...,1] - blur(light[...,1], 17)), 12)
    wear = np.clip(.19 + .72 * wear / np.mean(wear), .34, 2.05)
    # Use only unpainted plaster in the lower register of the adjacent view.
    patch = np.float32(photo(124)[3590:3750,3005:3925,1])
    power = np.abs(np.fft.fft2(patch - blur(patch, 16))) ** 2
    smooth = blur(np.fft.fftshift(power), 1.6)
    amplitude = np.sqrt(np.maximum(0, cv.resize(smooth, (w,h))))
    phase = np.angle(np.fft.fft2(np.random.default_rng(9).normal(size=(h,w))))
    grain = np.fft.ifft2(np.fft.ifftshift(amplitude) * np.exp(1j*phase)).real
    grain = np.float32(grain / grain.std())
    grain -= blur(grain, 17)
    # Model the chipped surface at two coarser scales without adding pigment.
    large, small = blur(grain, 6), blur(grain, 2.5)
    large /= large.std()
    small /= small.std()
    slope = cv.Sobel(np.tanh(1.8*small + .73*large), cv.CV_32F, 0, 1)
    slope /= slope.std()
    value = (grain - .17*(grain**2-1))*23*wear + 4*large
    value += slope*20*np.clip(.82 + .56*large + .22*small, .1, 2.1)
    light = .31*light + .69*blur(light, 9)
    infill = np.uint8(np.clip(light + value[...,None] + 13, 0, 255))
    return cv.resize(infill, (width,height), interpolation=cv.INTER_CUBIC)


def recess_pair(width, height, enlarge=None):
    # Two separate wall areas flank the south recess. The upper figures
    # before it are in view 84. View 209 shows them just inside the gate.
    # In 114 the opening is to the left of the serpents. Its cartouche
    # is also visible on the right edge of 254 below the opening.
    cut = round(width * .375)
    before = np.float32([[6,6], [330,256], [333,2815], [7,2930]])
    after = np.float32([[97,59], [657,70], [645,897], [75,897]])
    src = photo(114)
    after *= max(src.shape) / 900
    pair = []
    near = photo(84)
    if enlarge:
        # The near wall fills a narrow vertical strip on the original.
        # Keep context either side of the projective crop for inference.
        near = enlarge(near[:, :380])
        before = 2*before+.5
    for image, corners, w in [(near,before,cut), (src,after,width-cut)]:
        transform = cv.getPerspectiveTransform(corners, rect(0,0,w,height))
        result = cv.warpPerspective(image, transform, (w,height), flags=cv.INTER_LANCZOS4)
        pair.append(finish(result))
    return np.hstack(pair)


def c_wall(key, width, height):
    if key == 'serpent':
        return recess_pair(width, height)
    (left, right), *_ = WALLS[key]
    west = key in ('rod', 'c-west')
    # Follow the frieze, including the small angle of the second camera.
    quad = rect(left, 0, right, 5400)
    if west:
        quad[:, 1] = [23, 23, 3300, 3300] + (quad[:, 0] + 1525) * .011
    else:
        quad[:2, 1] = 16
    frame = cv.getPerspectiveTransform(rect(0, 0, width, height), quad)
    canvas = np.zeros((height, width, 3), np.uint8)
    covered = np.zeros((height, width), bool)

    def layer(index, mapping, softness, clip=None):
        # Crop the working image to the contributing area, then resample
        # directly from the photograph once. No border mirroring or tiling.
        x0, y0, x1, y1 = clip or (0, 0, width, height)
        shift = np.float64([[1, 0, x0], [0, 1, y0], [0, 0, 1]])
        transform = np.float64(mapping) @ frame @ shift
        src = photo(index)
        size = (x1-x0, y1-y0)
        flags = cv.WARP_INVERSE_MAP
        a = cv.warpPerspective(src, transform, size, flags=flags | cv.INTER_LANCZOS4)
        chunk = canvas[y0:y1, x0:x1]
        support = np.ones(src.shape[:2], np.uint8)
        support[:4] = support[-4:] = support[:, :4] = support[:, -4:] = 0
        valid = cv.warpPerspective(support, transform, size, flags=flags | cv.INTER_NEAREST)
        area = covered[y0:y1, x0:x1]
        a = finish(a)
        if not softness:
            area[:] = valid
            chunk[:] = a
            return
        # Estimate distance to the original edges in photo pixels. The
        # smooth taper is confined to valid, overlapping observations.
        scale = max(src.shape)/500
        h, w = np.int32(np.ceil(np.float32(src.shape[:2])/scale))
        y, x = np.ogrid[:h, :w]
        edge = np.minimum(np.minimum(x,w-1-x),np.minimum(y,h-1-y))
        ramp = np.float32(np.clip((edge*scale-6)/softness, 0, 1))
        ramp = ramp*ramp*(3-2*ramp)
        matrix = np.diag([1/scale, 1/scale, 1]) @ transform
        alpha = cv.warpPerspective(ramp, matrix, size, flags=flags | cv.INTER_LINEAR)
        alpha[~area] = 1
        alpha[valid == 0] = 0
        area[valid > 0] = True
        chunk[:] = np.uint8(a*alpha[:, :, None] + chunk*(1-alpha[:, :, None]) + .5)

    if key == 'c-west':
        # The wider view DD 45 includes the damaged far end of the text.
        layer(270, WEST[270], 0)
    elif key == 'rod':
        layer(84, oblique(), 0, (0,0,width,height//6))
        layer(142, WEST[142], 60)
        layer(153, WEST[153], 80)
        layer(297, np.eye(3), 65, (int(width*.73),0,width,height))
    else:
        if key == 'osiris':
            layer(142, EAST[142], 0)
        else:
            # The blue rule below Osiris is at y = 3560 on DD 46. Under
            # it, view 142 covers the right edge only. Keep the broad
            # colour of view 84 elsewhere, with plain limestone grain.
            cut = round(height * (3560-16) / (5400-16))
            canvas[cut:] = limestone_infill(width, height-cut)
            covered[cut:] = True
            layer(142, EAST[142], 44, (int(width*.93),cut,width,height))
        # The court and coils in DD 46 occupy one continuous register.
        layer(271, np.eye(3), 66 if key == 'osiris' else 9)
    if key == 'c-east':
        # Match the neutral tones of the much wider second exposure
        # on the same cut. Leave the left-hand cobra field unchanged.
        n = round(width * .14)
        t = np.linspace(0,1,n,dtype=np.float32)[None,:,None]
        gain = 1 + (t*t*(3-2*t))*np.float32([.084,.056,.04])
        canvas[:,-n:] = np.uint8(np.clip(canvas[:,-n:]*gain, 0, 255))
    if not covered.all():
        raise ValueError(f'Outside photographic coverage on {key}')
    return canvas
