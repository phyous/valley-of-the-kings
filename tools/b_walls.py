"""KV9 Corridor B right wall from Chabe's upright Commons photographs.

All transformations are in the rectified frame of upper-b-sun. Its hand
edge is also the reference for the upper-guide alignment in entrance.js.
The wide views were registered on the text and loss boundaries visible
from both directions. They have different horizontal resolving power along
the corridor. The near view of the last columns is preferable at gate C.
"""
from pathlib import Path

import cv2 as cv
import numpy as np


# Output sizes at normal and inspection levels. No guide UVs are changed.
B_WALLS = {'b-script': (2392, 856, 1.6), 'b-sun': (1200, 1080, 2.25)}

# Homographies of the 5712 x 4284 sources into normalized upper-b-sun.
# 243 and 176 look in opposite directions. Manual correspondences on the
# large central losses were refined by matching locally normalized patches.
# 209 is registered to 243 with SIFT in the last columns of the inscription.
WIDE = {
    176: [[-.00067186434084, .00000243429609, 2.65841858371],
          [-.00016636304983, -.00027505358814, .92768463206],
          [-.00037217996281, -.00000239929555, 1.]],
    243: [[.00075752481693, -.00002508949354, -1.43013323652],
          [-.00035372020969, .00023712004595, .41594095236],
          [-.00038198979187, .00001164810861, .99966535320]],
    209: [[.00020098442943, .00002069186818, .31802725875],
          [-.00036120871694, -.00032825523591, 1.60869357374],
          [-.00048261782214, -.00000961021959, 1.34390025689]],
}


def guide_y(v):
    y = .002 + .972*v
    return (-.02657355*.003 + .76565533*y + .19877174) / (1 + .03708569*.003 - .05254078*y)


def script_plane():
    # The right boundary is exactly the first visible column of b-sun.
    frame = np.float32([[-1.625, .273], [.002, guide_y(0)],
                        [.002, guide_y(1)], [-1.650, 1.189]])
    return cv.getPerspectiveTransform(np.float32([[0,0], [1,0], [1,1], [0,1]]), frame)


def ramp(x):
    x = np.clip(x, 0, 1)
    return x*x*(3 - 2*x)


def correct(src):
    # Modest directional edge contrast in camera space, before perspective
    # stretches each horizontal pixel. Only luminance is adjusted.
    grey = np.float32(cv.cvtColor(src, cv.COLOR_BGR2GRAY))
    fine = grey - cv.GaussianBlur(grey, (7,3), 1.16, sigmaY=.51)
    delta = np.clip(.70*fine, -16., 16.)[:, :, None]
    return np.uint8(np.clip(src + delta + .5, 0, 255))


def photo(index):
    path = Path(f'work/kv9/full{index}.jpg')
    src = cv.imread(str(path))
    if src is None or src.shape[:2] != (4284, 5712):
        raise ValueError(f'Check the upright source at {path}')
    return src


def b_wall(key, width, height, enlarge=None):
    """Return BGR before the common colour pass in upper.py."""
    if key == 'b-sun':
        frame = np.diag([width, height, 1.]) @ WIDE[176]
        return cv.warpPerspective(correct(photo(176)), frame, (width,height), flags=cv.INTER_LANCZOS4)
    if key != 'b-script':
        raise KeyError(key)
    # Retain the slight vertical perspective of the existing guide seam.
    # A straight interpolation between just its endpoints would place the
    # middle of a figure several centimetres away on the adjoining wall.
    frame = script_plane()
    v = np.arange(height, dtype=np.float32)[:, None] / height
    relative = (guide_y(v) - guide_y(0)) / (guide_y(1) - guide_y(0))
    g = frame[2,1] / (frame[2,0] + frame[2,2])
    v = np.float32(relative / (1 + g*(1-relative)))
    canvas = np.zeros((height,width,3), np.uint8)
    covered = np.zeros((height,width), bool)

    def layer(index, left, right):
        x0, x1 = round(left*width), round(right*width)
        u = np.arange(x0, x1, dtype=np.float32)[None, :] / width
        a, b, c = np.float32(np.linalg.inv(WIDE[index]) @ frame)
        d = c[0]*u + c[1]*v + c[2]
        x = (a[0]*u + a[1]*v + a[2])/d
        y = (b[0]*u + b[1]*v + b[2])/d
        src = photo(index)
        h, w = src.shape[:2]
        edge = np.minimum(np.minimum(x,w-1-x), np.minimum(y,h-1-y))
        valid = edge > 5
        # Clip only the working buffer. All surviving pixels come from
        # valid interior samples of the full size original.
        lo = max(0, int(x.min())-14)
        hi = min(w, int(x.max())+15)
        chip = src[:,lo:hi]
        if enlarge:
            # Run reconstruction in sensor space, where the signs have
            # not yet been stretched horizontally. Align pixel centres.
            patch = cv.remap(enlarge(chip), 2*(x-lo)+.5, 2*y+.5, cv.INTER_LANCZOS4)
        else:
            patch = cv.remap(correct(chip), x-lo, y, cv.INTER_LANCZOS4)
        dest = canvas[:,x0:x1]
        seen = covered[:,x0:x1]
        if index == 176:
            dest[:] = patch
            seen[:] = valid
            return
        # Prefer 243 by the large break. In the last four metres both
        # 243 and 209 have close views, each clearest near its own edge.
        weight = ramp((edge-6)/67)
        if index == 243:
            weight *= ramp((.688-u)/.094)
        else:
            weight *= 1 - ramp((u-.115)/.023)*ramp((.184-u)/.032)
        weight[~seen & valid] = 1
        # Estimate the broad colour difference along shared image borders.
        # This preserves the local lighting variation around individual signs.
        overlap = (weight > .04) & (weight < .96) & seen
        gain = np.clip(dest[overlap].mean(0)/patch[overlap].mean(0), .68, 1.46)
        for i in range(3):
            dest[:,:,i] = np.uint8(np.clip(dest[:,:,i]*(1-weight) + patch[:,:,i]*weight*gain[i] + .5,0,255))
        seen[valid] = True

    layer(176, .57, 1.)
    layer(243, .071, .69)
    layer(209, 0., .327)
    if not covered.all():
        raise ValueError('Incomplete photographic coverage in B')
    # Compensate the small colour step left by grading the two base maps
    # independently. Gains measured along the identical column at z=39.01.
    start = int(.935*width)
    alpha = ramp(np.linspace(0,1,width-start, dtype=np.float32))[None,:,None]
    gain = 1 + alpha * np.float32([-.041, .024, .026])
    canvas[:,start:] = np.uint8(np.clip(canvas[:,start:]*gain + .5, 0, 255))
    return canvas
