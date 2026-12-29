"""Ceiling from gate D to gate E. All coordinates are upright after EXIF."""
from pathlib import Path

import cv2 as cv
import numpy as np


def corridor_d(forward, front_quad, width, height, enlarge=None):
    # Normalized longitudinal coordinates measured in a 1450 x 4793
    # registration grid. The overhead view DD 47 (272) supplies most of
    # the ceiling. Its short edge is transverse to the axis of the tomb.
    def photo(index):
        path = Path(f'work/kv9/full{index}.jpg')
        image = cv.imread(str(path))
        if image is None:
            raise FileNotFoundError(path)
        return image

    def scale(y):
        return round(y * height / 4793)

    def rectify(quad, top, bottom):
        frame = np.float32([[0, top], [width, top], [width, bottom], [0, bottom]])
        return cv.getPerspectiveTransform(quad, frame)

    def strip(src, transform, start, stop):
        trans = transform.copy()
        trans[1] -= start * trans[2]
        return cv.warpPerspective(src, trans, (width, stop-start), flags=cv.INTER_LANCZOS4)

    def blend(first, second):
        t = np.linspace(0, 1, len(first), dtype=np.float32)[:, None, None]
        t = t*t*(3-2*t)
        return np.uint8(first*(1-t)+second*t+.5)

    def balance(img, tone, sigma):
        # The centre of 142 and 175 falls under a long shadow. Estimate
        # the light across the frame from each column’s brighter plaster.
        thumb = cv.resize(img, (96, 192), interpolation=cv.INTER_AREA)
        bright = np.float32(np.percentile(thumb, 88, axis=0))
        gain = np.float32(tone) / cv.GaussianBlur(bright[None], (0, 0), sigma)
        gain = np.clip(gain, .53, 3.9)
        return np.uint8(np.clip(img * cv.resize(gain, (img.shape[1], 1)), 0, 255))

    # Gate D view (142) in the frame of the overhead photograph. RANSAC
    # on SIFT matches, checked at six and eight pixel tolerances.
    reference = rectify(front_quad, 0, height)
    if enlarge:
        l,t = np.maximum(0, np.floor(front_quad.min(0)).astype(int)-48)
        r,b = np.ceil(front_quad.max(0)).astype(int)+48
        source = enlarge(forward[t:b,l:r])
        transform = rectify(np.float32(2*(front_quad-[l,t])+.5), 0, height)
        front = strip(source, transform, 0, scale(637))
    else:
        front = strip(forward, reference, 0, scale(637))
    front = balance(front, (172,206,244), 4.3)

    # An oblique view (22) covers the join between the end of DD 47
    # and the photograph of gate E. The right edge of the ceiling is
    # outside this frame. Feather back to the forward view on that edge.
    start, stop = scale(3923), scale(4442)
    gap = balance(strip(forward, reference, start, stop), (179,199,224), 3)
    corner = np.float32([[1372.39,3942.46], [3270.17,4124.94],
                         [3209.86,4315.37], [1514.61,4128.3]])
    oblique = strip(photo(22), rectify(corner, start, stop), start, stop)
    cut = round(.855*width)
    taper = np.clip((.845 - np.arange(cut, dtype=np.float32) / width)*13, 0, 1)[None,:,None]
    part = balance(oblique[:,:cut], (183,199,225), 2.55)
    gap[:,:cut] = np.uint8(part*taper + gap[:,:cut]*(1-taper)+.5)

    # Lift the broad shadow sweeping across the centre of the oblique
    # view. The central band will still be softer than the direct views.
    shade = cv.resize(gap, (24,12), interpolation=cv.INTER_AREA)
    shade = cv.GaussianBlur(cv.cvtColor(shade, cv.COLOR_BGR2GRAY), (0,0), 1.15)
    gain = np.clip(1 + .83 * (198 / np.float32(shade) - 1), .88, 1.26)
    gap = np.uint8(np.clip(gap * cv.resize(gain, (width,len(gap)))[:,:,None], 0, 255))

    overhead = photo(272)
    quad = np.float32([[0,3455], [0,15], [8441,15], [8441,3457]])
    mid = scale(513)
    end = scale(4071)
    result = np.empty((height, width, 3), dtype=np.uint8)
    result[mid:end] = strip(overhead, rectify(quad, mid, end), mid, end)
    del overhead
    result[mid:end] = cv.addWeighted(result[mid:end], .81,
        cv.cvtColor(cv.cvtColor(result[mid:end], cv.COLOR_BGR2GRAY), cv.COLOR_GRAY2BGR), .19, 0)
    result[:mid] = front[:mid]
    result[mid:len(front)] = blend(front[mid:], result[mid:len(front)])
    result[start:end] = blend(result[start:end], gap[:end-start])
    result[end:stop] = gap[end-start:]

    # The close-up of the gate (175) supplies the last figures and boats.
    rear = photo(175)
    quad = np.float32([[145,1],[1171,2],[1107,308],[178,304]]) * (max(rear.shape)/1260)
    start = scale(4300)
    tail = balance(strip(rear, rectify(quad, start, height), start, height), (181,202,233), 2.55)
    ramp = stop-start
    result[start:start+ramp] = blend(result[start:start+ramp], tail[:ramp])
    result[start+ramp:] = tail[ramp:]
    return result
