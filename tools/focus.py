"""Compensate the camera blur in selected registered *source* grids.

Widths are in pixels of the upright input to clean SPAN. They come from
directional edge profiles, not from the number of display pixels. Never
iterate the filter on compressed output. Missing strokes stay missing.
"""
import cv2 as cv
import numpy as np

# x and y widths. Keep the narrow kernel on the well-sampled axis.
WIDTHS = {
    'kv9/upper-b-script': (1.55, .64), 'kv9/upper-serpent': (3.15, .54),
    'kv9/upper-d-sky': (.54, 3.15), 'kv9/upper-b-sky': (.87, 1.96),
    'kv9/upper-b-sun': (1.34, .80), 'kv9/upper-b-wall': (1.80, .81),
    'kv9/upper-b-damage': (1.34, .81), 'kv9/upper-sleepers': (1.85, .80),
    'kv9/upper-d-west': (1.91, 1.02), 'kv9/upper-d-east': (1.09, .94),
    'kv9/upper-h-boat': (2.06, 1.02), 'kv9/upper-h-descent': (1.85, .93),
    'kv9/amduat': (1.58, .92), 'kv9/upper-passengers': (1.78, 1.74),
    'kv9/snake-b': (1.78, 1.79), 'kv9/g-sky': (1.06, 1.83),
    'kv9/h-sky': (.90, 1.14), 'kv9/f-soffit': (.85, 2.26),
    'kv9/frontal': (.86, 1.97), 'kv9/stars': (1.49, 1.35),
    'kv9/rear': (1.47, .92), 'kv9/jamb-r': (1.24, 1.11),
    'kv9/jamb-l': (1.13, 1.05), 'kv9/praise': (1.18, .92),
    'kv9/j-lid': (1.16, 1.12), 'kv9/crown': (1.10, 1.12),
    'kv9/upper-d-recess': (1.17, 1.12),
    'kv17/lost2': (1.83, 1.26), 'kv17/osiris': (1.77, 1.46),
    'kv17/people': (1.32, 1.39), 'kv17/measures': (1.14, 1.15),
    'kv17/sun': (1.32, 1.30), 'kv17/isis': (1.12, 1.10),
    'kv17/disk': (1.11, .81), 'kv62/south': (1.31, 1.52)
}


def axis_gain(y, width, horizontal):
    # Regularized inverse of a one-dimensional Gaussian. Stop after
    # two corrections and constrain each edge to its local range.
    k = cv.getGaussianKernel(2*round(3*width)+1, width, cv.CV_32F)
    one = np.ones(1, np.float32)
    kernels = (k, one) if horizontal else (one, k)
    residual = y - cv.sepFilter2D(y, -1, *kernels)
    delta = 1.65*residual - .8*cv.sepFilter2D(residual, -1, *kernels)
    extent = 2*max(2,round(1.6*width))+1
    support = np.ones((1, extent) if horizontal else (extent, 1), np.uint8)
    lo = cv.erode(y, support)
    hi = cv.dilate(y, support)
    # Avoid giving a JPEG block, dust or a flat light gradient an edge.
    weight = np.clip((hi-lo-5)/20, 0, 1)
    return weight*np.clip(delta, lo-y-2, hi-y+2)


def restore(key, image):
    if key not in WIDTHS:
        return image
    sx, sy = WIDTHS[key]
    h,w = image.shape[:2]
    result = np.empty_like(image)
    # Narrow, overlapping working strips keep the memory peak independent
    # of the length of the corridor. Filter the full width before tiling.
    for top in range(0, h, 512):
        pad = min(32, top)
        a = image[top-pad:top+544]
        y = np.float32(cv.cvtColor(a, cv.COLOR_BGR2GRAY))
        # In the narrowest strips even a small sensor error projects
        # to a long streak. Attenuate weak ripples across that direction
        # instead of boosting them. Leave strong contours alone.
        x = np.arange(w, dtype=np.float32)[None,:]/w
        if key in ('kv9/upper-serpent', 'kv9/upper-d-sky'):
            axis = (1,9) if sx>sy else (9,1)
            ripple = y - cv.GaussianBlur(y, axis, 1.25)
            noise = ripple * np.exp(-(ripple/13)**2)
            boost = axis_gain(y, max(sx,sy), sx>sy) - .67*noise
        elif key == 'kv9/upper-b-script':
            # 209 resolves the last columns well. Toward the middle,
            # 243 and 176 both look almost parallel to the stone.
            mix = np.clip((x-.28)/.27,0,1) * np.clip((1.04-x)/.24,0,1)
            boost = ((1-mix)*axis_gain(y, sx, True) + mix*axis_gain(y, 3.55, True)
                     + (.68-.58*mix)*axis_gain(y, sy, False))
        else:
            boost = axis_gain(y, sx, True) + axis_gain(y, sy, False)
        # Feather into the adjacent frontal exposure in the overlap.
        if key == 'kv9/upper-serpent':
            boost *= np.clip((.377-x)/.024,0,1)
        if key == 'kv9/upper-d-west':
            boost *= np.clip((.376-x)/.023,0,1)
        if key == 'kv9/upper-d-sky':
            v = (top-pad+np.arange(len(y)))/h
            boost *= np.clip((.133-v)/.026,0,1)[:,None]
        # Luminance only, with a smooth limit on high-contrast outlines.
        change = 18*np.tanh(boost/18)
        out = a[pad:pad+512] + change[pad:pad+512,:,None]
        result[top:top+512] = np.uint8(np.clip(out+.5,0,255))
    return result
