"""Complete the top registers of H from the upright axial cameras.

Run tools/upper.py h-descent h-procession, then deep_zoom.py for all four
registered H plates. The curtain outside the traced ceiling boundary is
padding only. The room reads the same trace directly from h-survey.json.
"""
import json
from pathlib import Path
import cv2 as cv
import numpy as np
import h_north as north
import h_south as south

profiles = json.loads(Path('src/h-survey.json').read_text())


def trace(p, x):
    def match(points):
        return np.interp(x, *np.float32(sorted(points)).T)
    step = p['upper'][-1][0]
    upper = x < step if p['upper'][0][0] < step else x >= step
    return np.where(upper, match(p['upper']), match(p['lower']))


def first_register(target, x, y, edge, count):
    # Camera 236 looks straight up below the second ceiling. The thin
    # band adjoining its right edge contains the *wall*, seen at a much
    # better angle than 222. Use the opposite face of the same arris.
    # Coordinates below use a 2200 px clockwise-rotated working view.
    src = cv.imread('work/kv9/full236.jpg', cv.IMREAD_COLOR)
    if src is None:
        raise FileNotFoundError('work/kv9/full236.jpg')
    raw = cv.rotate(src, cv.ROTATE_90_CLOCKWISE)
    x, edge = x[:, :count], edge[:, :count]
    a,b,c = cv.getPerspectiveTransform(
        np.float32([[0,-234],[570,-223],[570,-20],[0,-22]]),
        np.float32([[575,197],[1337,213],[1442,477],[204,467]])).astype(np.float32)
    def project(row, v):
        return (row[0]*x+row[1]*v+row[2])/(c[0]*x+c[1]*v+c[2])
    top = np.where(x<570,197+16*x/570,150+24*(x-570)/300)
    foot = np.float32(np.interp(x,[0,130,310,460,570,738,865],[466,478,484,481,477,473,461]))
    baseline = np.float32(np.interp(x,[0,120,290,470,570,840],[-27,-24,-20,-20,-20,-24]))
    right = north.ramp(x,580,840)
    u = project(a,y)+26*north.ramp(y,-223,-295) - right*(39+47*north.ramp(y,-210,-110))
    v = project(b,y)
    v0, v1 = project(b,edge), project(b,baseline)
    v = np.float32(top+(v-v0)*(foot-top)/(v1-v0))
    v += right*13*north.ramp(y,-250,-180)*north.ramp(y,-40,-80)
    scale = raw.shape[1]/2200
    photo = cv.remap(raw, u*scale, (v+1130)*scale, cv.INTER_LANCZOS4)
    alpha = north.ramp(x,846,831)*north.ramp(y-baseline,6,1)
    assert ((u[alpha>0]>0)&(u[alpha>0]<2195)).all()
    # Correct the cool shadow over this strip at low frequency.
    def small(image):
        guide = cv.resize(image,(36,12),interpolation=cv.INTER_AREA)
        return cv.GaussianBlur(guide,(0,0),1.8)
    valid=np.float32((y>=edge) & (y<=baseline))
    guide=small(photo*valid[:,:,None])/np.maximum(small(valid),.01)[:,:,None]
    gain = np.float32([144,172,191])/np.maximum(guide,50)
    photo = np.float32(photo)*cv.resize(gain,(count,len(y)),interpolation=cv.INTER_CUBIC)
    photo += (cv.GaussianBlur(photo,(0,0),4.25)-photo)*north.ramp(x,710,849)[:,:,None]
    photo += (cv.GaussianBlur(photo,(0,0),2.2)-photo)*north.ramp(y-baseline,-22,0)[:,:,None]
    target[:,:count] += (photo-target[:,:count])*alpha[:,:,None]


def complete(base, side):
    p = profiles[side]
    scale = p['scale']
    ext = p['extension'] * scale
    h, w = base.shape[:2]
    assert (h, w) == (scale*p['oldHeight'], scale*p['width'])
    overlap = 56 * scale
    x = np.arange(w, dtype=np.float32)[None] / scale
    y = (np.arange(ext + overlap, dtype=np.float32)[:, None] - ext) / scale
    edge = np.float32(-trace(p, x))
    target = np.zeros((ext+overlap, w, 3), np.float32)
    weights = np.zeros((ext+overlap, w), np.float32)

    def layer(n, projection, weight, X=x, Y=y):
        path = Path(f'work/kv9/full{n}.jpg')
        if not path.exists():
            path = Path('work/multiview/originals') / path.name
        raw = cv.imread(str(path))
        if raw is None:
            raise FileNotFoundError(path)
        src = np.diag([max(raw.shape)/900]*2+[1]) @ projection
        a,b,c = src.astype(np.float32)
        div = c[0]*X+c[1]*Y+c[2]
        div[abs(div)<1e-7] = 1e-7
        u,v = [(row[0]*X+row[1]*Y+row[2])/div for row in (a,b)]
        border = np.minimum(np.minimum(u,v), np.minimum(raw.shape[1]-u,raw.shape[0]-v))
        valid = weight * north.ramp(border, 5, 80)
        patch = cv.remap(raw, u, v, cv.INTER_LANCZOS4)
        target[:] += patch * valid[:,:,None]
        weights[:] += valid

    if side == 'south':
        radial = cv.getPerspectiveTransform(
            np.float32([[0,0],[2000,-55],[2000,997],[0,843]]),
            np.float32([[0,0],[2304,0],[2304,1120],[0,1120]]))
        # Same master plane as southern_wall(), at half scale.
        layer(215, np.linalg.inv(radial @ south.MAPS[0]), 1)
        layer(222, np.linalg.inv(radial @ south.MAPS[1]), 4)
    else:
        # Copy the frame offset from h_north.master. The camera boundary
        # follows the blank plaster before the seated figures.
        local = np.float64([[2, 0, 4],[0, 2, 23],[0, 0, 1]])
        split = north.ramp(x, 1086, 1110)
        # Match the upper inscription and the step in the baseline. 239
        # is tilted relative to 222 where the two frame edges converge.
        high = north.ramp(y, -20, -168) * north.ramp(x, 1640, 1190)
        left = high * north.ramp(x, 830, 1060)
        shift = high * north.ramp(y, -125, -230)
        layer(222, north.axis @ local, 1-split, x-7*left, y+16*left)
        x239 = x + 20*shift-14*high+20*high*north.ramp(x, 1060, 1210)
        y239 = y - 14*north.ramp(y,-5,-50)*north.ramp(y,-150,-70)*north.ramp(x,1470,1200)
        layer(239, north.oblique @ local, split, x239, y239)
        layer(230, north.gate @ local, north.ramp(x, 2690, 2760)*4)
    ok = y >= edge
    missing = np.where(ok & (weights == 0))
    if len(missing[0]):
        raise ValueError((missing[1].min()/scale, missing[1].max()/scale,
                         missing[0].min()/scale, missing[0].max()/scale))
    target /= np.maximum(weights[:,:,None], 1.e-7)
    # Estimate diffuse exposure on valid stone only and match the nearby
    # register along the overlap without transferring any high frequencies.
    def blur(plate):
        thumb = cv.resize(plate, (w//(24*scale), (ext+overlap)//(24*scale)), interpolation=cv.INTER_AREA)
        return cv.resize(cv.GaussianBlur(thumb,(0,0),2.4),(w,ext+overlap))
    avg = blur(target*ok[:,:,None])/np.maximum(.02,blur(np.float32(ok)))[:,:,None]
    target *= np.float32([144,172,191])/np.maximum(50,avg)
    if side=='north':
        first_register(target,x,y,edge,855*scale)
    target = (target - 165) * 1.065 + 165
    diff = np.mean(base[:overlap] - target[ext:], axis=0, keepdims=True)
    target += cv.GaussianBlur(diff,(0,1),12*scale)*north.ramp(y[:,:,None],-100,0)
    a = north.ramp(y[ext:,:,None],0,26)
    target[ext:] += (base[:overlap]-target[ext:])*a
    # Extend one edge pixel outside the irregular valid footprint so mip
    # levels do not leak ceiling colors into the wall. Never sampled directly.
    first = np.int32(np.ceil(scale*edge)+ext).clip(0, ext)
    target[:ext] = target[np.maximum(first, np.arange(ext)[:,None]),np.arange(w)]
    return np.vstack([np.uint8(np.clip(target+.5,0,255)), base[overlap:]])
