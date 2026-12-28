"""Estimate local *relative* surface variation in overlapping KV9 photographs.

These are uncalibrated views. Nothing here is scaled to millimetres. See
notes/time.md for the limits of relighting from residual image displacement.
"""
from pathlib import Path
import json
import cv2 as cv
import numpy as np

PAIRS={'king':55,'incense':56,'osiris':59,'thoth':60,'libate':200,
       'jamb-l':177,'jamb-r':177,'sun-disc':236,'h-sky':66}
root=Path('public/parallax')
rects=json.loads(Path('tools/rectangles.json').read_text())
sizes=json.loads(Path('src/detail.json').read_text())
cv.setNumThreads(5)

def photo(n):
    im=cv.imread(f'work/kv9/full{n}.jpg',0)
    scale=min(1,3600/max(im.shape))
    return cv.resize(im,None,fx=scale,fy=scale,interpolation=cv.INTER_AREA)

def features(im):
    key,desc=cv.SIFT_create(24000).detectAndCompute(im,None)
    return np.float32([p.pt for p in key]),desc

def solve(key,n):
    a,s,c=rects['kv9/'+key]
    im=photo(a)
    corner=np.float32(c).reshape(4,2)*max(im.shape)/s
    w,h=sizes['kv9/'+key][:2]
    ratio=min(1728/max(w,h),max(np.linalg.norm(corner[1]-corner[0])/w,np.linalg.norm(corner[3]-corner[0])/h))
    w,h=round(w*ratio),round(h*ratio)
    dst=np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
    matrix=cv.getPerspectiveTransform(corner,dst)
    x,d=features(im)
    used=np.array([cv.pointPolygonTest(corner,p,False)>=0 for p in x])
    other=photo(n)
    y,q=features(other)
    matches=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=96)).knnMatch(d[used],q,k=2)
    i,j=zip(*[(a.queryIdx,a.trainIdx) for a,b in matches if a.distance<.74*b.distance])
    points=cv.perspectiveTransform(x[used][list(i),None],matrix)[:,0]
    transform,ok=cv.findHomography(y[list(j)],points,cv.USAC_MAGSAC,4)
    coverage=cv.contourArea(cv.convexHull(points[ok[:,0]>0]))/w/h
    print(key,int(ok.sum()),'landmarks, hull',round(coverage,2),end=' ')
    if coverage<.44 or ok.sum()<40:raise ValueError(key)
    def align(frame,H):
        view=cv.warpPerspective(frame,H,(w,h),flags=cv.INTER_CUBIC)
        view=cv.GaussianBlur(view,(5,5),1)
        return cv.createCLAHE(2,(max(4,w//64),max(4,h//64))).apply(view)
    p,r=align(im,matrix),align(other,transform)
    # Forward/backward consistency rejects occlusions, moving objects,
    # specular reflections and ambiguous areas without painted features.
    y,x=np.mgrid[0:h:2,0:w:2]
    grid=np.float32(np.stack([x,y],axis=-1)).reshape(-1,2)
    args=dict(winSize=(17,17),maxLevel=2)
    offset,valid,error=cv.calcOpticalFlowPyrLK(p,r,grid,None,**args)
    back,stable,_=cv.calcOpticalFlowPyrLK(r,p,offset,None,**args)
    delta=offset-grid
    good=(valid*stable).ravel().astype(bool)&(error[:,0]<24)&(np.linalg.norm(back-grid,axis=1)<.4)&(np.linalg.norm(delta,axis=1)<7)
    valid=good.reshape(x.shape).astype(np.float32)
    print('accepted',round(float(valid.mean()),2),flush=True)
    if valid.mean()<.16:raise ValueError(key)
    blur=lambda t,k:cv.GaussianBlur(t,(0,0),k)
    residual=np.where(good[:,None],delta,0).reshape(*x.shape,2)
    # Remove slow lens distortion and variation in the fitted plane.
    low=blur(residual,15)/np.maximum(blur(valid,15)[:,:,None],.03)
    local=(residual-low)*valid[:,:,None]
    _,axis=cv.PCACompute(local.reshape(-1,2)[good],mean=None)
    direction=axis[0]*np.sign(axis[0,np.argmax(abs(axis[0]))])
    # Keep a bounded, band-limited perturbation for grazing light. A
    # reverse baseline can invert the sign, never use this as geometry.
    weight=blur(valid,1.5)
    disparity=blur(np.clip(local@direction,-1.5,1.5),1.5)/np.maximum(.04,weight)
    slopes=np.stack(np.gradient(disparity),axis=2)
    confidence=np.clip((weight-.28)*2.5,0,1)
    rgb=np.dstack((slopes[:,:,::-1]*confidence[:,:,None]*2+.5,confidence))
    output=np.clip(rgb[:,:,::-1]*255+.5,0,255).astype('uint8')
    if not cv.imwrite(str(root/(key+'.png')),output):raise IOError(key)

if __name__=='__main__':
    root.mkdir(exist_ok=True)
    for k,n in PAIRS.items():
        try:solve(k,n)
        except ValueError:print('discarding',k)
