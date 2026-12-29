"""The northern procession at the high recess of Corridor C, KV9.

Photograph 232 excludes most of the upper register. Anchor the plate on
the baseline under the standing gods. 84 resolves the left side of that
row and 209 sees past its edge. The wall position is supported independently
by matching the yellow enclosures in 232 to the view through C in 19.
"""
import cv2 as cv
import numpy as np


def procession():
    w,h,split=2220,2800,975
    def rect(index,points,height,adjustment=np.eye(3)):
        src=cv.imread(f'work/kv9/full{index}.jpg')
        if src is None: raise FileNotFoundError(index)
        to_view=cv.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,height],[0,height]]),np.float32(points))
        return cv.warpPerspective(src,to_view@adjustment,(w,height),flags=cv.INTER_LANCZOS4|cv.WARP_INVERSE_MAP)
    # The upper row is seen at a very steep angle. Project the sharper
    # angle directly through the alignment refined by ECC in a 733×322 view.
    top=rect(209,np.float32([[42,505],[231,375],[225,761],[33,826]])+[3640,930],split)
    scale=np.diag([733/w,322/split,1])
    match=np.array([[.89810771,-.03330881,7.9487348],[-.029244598,1.0085636,-.87513947],
                    [-.000028011837,.000017401129,1.]])
    near=rect(84,np.float32([[170,468],[674,150],[663,886],[150,1046]])+[3440,0],
              split,np.linalg.inv(scale)@match@scale)
    mask=np.uint8(near.max(axis=2)>10)
    dist=cv.distanceTransform(mask,cv.DIST_L2,5)
    mix=np.clip((dist-8)/148,0,1)
    alpha=(mix*mix*(3-2*mix))[...,None]
    difference=np.where(mask[...,None]>0,np.float32(near)-top,0.)
    avg=cv.resize(difference,(40,18),interpolation=cv.INTER_AREA)
    top=np.float32(top)+alpha*(difference-cv.resize(cv.GaussianBlur(avg,(0,0),1.4),(w,split)))
    bottom=rect(232,np.float32([[44,64],[775,52],[792,581],[18,604]])*5712/830,h-split)
    def balance(a):
        median=np.median(a[::8,::8],axis=(0,1))
        return np.clip(a*np.float32([144,172,191]/median),0,255).astype('uint8')
    return np.vstack((balance(top),balance(bottom)))
