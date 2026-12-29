"""KV9 north wall in D. Reproject the two overlapping views of the
recumbent figures and catfish-headed gods onto one wall, then split for streaming.
The last region by the recess only has an oblique source and is separate.
"""
from pathlib import Path
import cv2 as cv
import numpy as np

# 203 SIFT inliers, upright 900-pixel long edge, 171 to 172.
join = np.array([[1.05004948,-.253316877,-567.893342],
                 [-.013480504,.942447700,-5.89666122],
                 [-.00000893365228,-.000218177375,1.0]])

def image(i):
    source = Path(f'work/kv9/full{i}.jpg')
    img = cv.imread(str(source))
    if img is None:
        raise FileNotFoundError(source)
    return img

def quad(values):
    return np.float32(values).reshape(4,2)

def matrix(a,b):
    return cv.getPerspectiveTransform(quad(a),quad(b))

def plate(i,corners,w,h):
    img=image(i)
    m=matrix(quad(corners)*(max(img.shape)/900),[0,0,w,0,w,h,0,h])
    return cv.warpPerspective(img,m,(w,h),flags=cv.INTER_LANCZOS4)

# Atlas x is proportional to the length of wall displayed. The two disjoint
# portions of the atlas are used on distinct meshes, with insets at the join.
def north(w,h):
    edge=round(.376*w)
    # At the end of the corridor the camera sees the edge of the niche.
    # Exclude the return face and the bottom handrail.
    end=plate(174,[757,46,899,2,899,613,763,536],edge,h)
    return np.hstack([end,portrait(w-edge,h)])

def portrait(w,h):
    # Retain the slant of the camera cut in 171. Every height in the last
    # pixel column reaches the corresponding row on the adjacent surface.
    img=image(171)
    # Calibrate the cut at every row, including the change in perspective
    # on the oblique edge. A four-corner join alone misses by over 2 cm.
    left=matrix([0,0,1,0,1,1,0,1], [64,61,860,61,891,547,44,552])
    edges=np.float32([[0.,y] for y in np.arange(h)/h]).reshape(h,1,2)
    right=cv.perspectiveTransform(edges,np.linalg.inv(join)@left)
    u=np.float32(np.arange(w)/w)[None,:,None]
    # Heading and register lines in 171. Use the line through the last
    # text column of 172 to carry the same elevation across the seam.
    y=right[:,:,1]
    origin=np.stack([41-37*(y-78)/453, y+.019*(y-367)],axis=2)
    q=np.float32(origin*(1-u)+right*u)
    q2=cv.perspectiveTransform(q,join)
    pair=image(172)
    sample=lambda im,xy:cv.remap(im,xy*np.float32(max(im.shape)/900),None,cv.INTER_LANCZOS4)
    a,b=sample(img,q),sample(pair,q2)
    x1=q[:,:,0]
    x2=q2[:,:,0]
    # Only mix where both cameras see the same portion of the inscription.
    region=np.clip((x2-1.5)/np.clip((673-x1+x2-1.5),1,18),0.,1.)
    if np.any((region<1)&(x1>673)) or np.any((region>0)&(x2<1.5)):
        raise ValueError('Insufficient overlap of photographs 171 and 172')
    return np.uint8(a*(1-region[:,:,None])+b*region[:,:,None]+.5)
