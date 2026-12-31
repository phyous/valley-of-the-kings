"""Register the south wall of G from its own four photographs.

Coordinates span a common wall, with vertical cuts along original register
rules. The top row and bottom row of figures are shared across the plates.
Source indices follow work/multiview/sources.json (Chabe01, CC BY-SA 4.0).
"""
import json
from pathlib import Path
import cv2 as cv
import numpy as np
from gate_returns import photo
from survey_b import transform, UNIT, project

def rect(l,t,r,b):
    return [(l,t),(r,t),(r,b),(l,b)]

P={
    212: transform([(206,98),(716,85),(799,573),(171,586)],rect(0,0,308,278)),
    219: transform([(2309,411),(2598,46),(2600,1114),(2307,1156)],rect(308,0,598,278)),
    217: transform([(125,55),(771,56),(782,327),(123,333)],rect(598,0,1250,278))
}
# SIFT ratio 0.73, 839 RANSAC inliers on 1800px copies, expressed at 900.
P[216]=P[217]@np.float64([
    [5.69226313e-01,-1.37944622e-03,1.95562461e+02],
    [6.91681422e-03,5.58551290e-01,1.44481522e+02],
    [2.09779666e-05,-4.14488649e-06,1.00000000e+00]])
TOP=-8
BOTTOM=449
def warp(src,scale):
    raw=photo(src)
    ref=(3300 if src==219 else 900)/max(raw.shape)
    m=np.float64([[scale,0,0],[0,scale,-TOP*scale],[0,0,1]])@P[src]@np.diag([ref,ref,1.])
    return cv.warpPerspective(raw,m,(1250*scale,(BOTTOM-TOP)*scale),flags=cv.INTER_LANCZOS4)

# Residual registration to 219 in the shared wall plane. SIFT ratio 0.83
# and 1.9px RANSAC threshold on the 1250px reference give 331 and 5343
# inliers respectively. Include the boats close-up in the second frame.
H212=np.float64([
    [1.06626056,-.0227060203,-15.6042338],
    [.0013179502,.995213791,1.81460814],
    [-.0000234317057,.0000360314108,1]])
H217=np.float64([
    [1.05849793,.0182949732,-41.0898604],
    [-.00683793822,1.0200274,-.889335527],
    [-.00002246637,.0000411222201,1]])
P[212]=H212@P[212]
P[217]=H217@P[217]
P[216]=H217@P[216]
left=project(H212,[(0,0),(0,278)])
right=project(H217,[(1250,0),(1250,278)])
common=transform([left[0],right[0],right[1],left[1]],rect(0,0,1250,278))
P={i:common@p for i,p in P.items()}

SLICES={
    'rites':(0,326,[212,219]),
    'upper-g-text':(326,596,[219,212,217]),
    'boats':(596,1250,[217,216])
}

def metadata():
    old=json.loads(Path('tools/rectangles.json').read_text())
    out=Path('work/coverage')
    out.mkdir(parents=True,exist_ok=True)
    mapping={'top':.5,'bottom':.5-(BOTTOM-TOP)*7.24/1250}
    for name,(a,b,sources) in SLICES.items():
        spec=mapping[name]={'a':-10.46-7.24*a/1250,'b':-10.46-7.24*b/1250}
        if name!='upper-g-text':
            src,ref,xy=old['kv9/'+name]
            assert ref==900
            m=transform(rect(a,TOP,b,BOTTOM),UNIT)@P[src]@transform(UNIT,np.reshape(xy,(4,2)))
            spec['matrix']=(m/m[2,2]).tolist()
    (out/'southMap.json').write_text(json.dumps(mapping,indent=2)+'\n')
    (out/'south.json').write_text(json.dumps({k:v[2] for k,v in SLICES.items()})+'\n')

def ramp(a):
    t=np.clip(a,0.,1.)
    return t*t*(3-2*t)

def balance(image):
    # Same plaster exposure across all four cameras in overlapping areas.
    # Average only measured pixels and limit the gain near frame borders.
    tiny=cv.resize(image,(200,73),interpolation=cv.INTER_AREA)
    valid=np.float32(tiny[...,1]>55)
    level=cv.GaussianBlur(tiny*valid[...,None],(0,0),6)
    level/=np.maximum(.001,cv.GaussianBlur(valid,(0,0),6))[...,None]
    gain=np.float32(np.clip([143,169,190]/np.maximum(level,65),.72,1.7))
    for j in range(0,image.shape[0],128):
        chunk=image[j:j+128]
        y=(np.arange(j,j+len(chunk),dtype="float32")+.5)*73/image.shape[0]-.5
        x=(np.arange(image.shape[1],dtype="float32")+.5)*200/image.shape[1]-.5
        mult=cv.remap(gain,*np.meshgrid(x,y),cv.INTER_LINEAR,borderMode=cv.BORDER_REPLICATE)
        chunk[:]=np.uint8(np.clip(chunk*mult+.5,0,255))
    return image

def mosaic(scale):
    # Only the central gap and lower left rely on 219. At the first panel
    # end the close-up in the horizontal register's bare strip. All other
    # transitions lie within true overlapping photographic observations.
    wall=balance(warp(219,scale))
    h,w=wall.shape[:2]
    u=np.arange(w,dtype='float32')[None,:]/scale
    for src in (212,217,216):
        pic=balance(warp(src,scale))
        a,b,c=np.float32(np.linalg.inv(P[src]))
        for j in range(0,h,128):
            sl=slice(j,j+128)
            v=TOP+np.arange(j,min(j+128,h),dtype="float32")[:,None]/scale
            w0=c[0]*u+c[1]*v+c[2]
            x=(a[0]*u+a[1]*v+a[2])/w0
            y=(b[0]*u+b[1]*v+b[2])/w0
            alpha=ramp((896-x)/27)*ramp((671-y)/21)*ramp((x-4)/27)*ramp((y-4)/21)
            if src==212:alpha*=ramp((292-v)/8)
            wall[sl]=cv.blendLinear(wall[sl],pic[sl],1-alpha,alpha)
        del pic,x,y,w0,alpha
    return wall

def run():
    metadata()
    scale=12
    wall=mosaic(scale)
    archive=Path('work/upper/hi')
    archive.mkdir(parents=True,exist_ok=True)
    # Resample before slicing so that all cuts share the same filter.
    smaller=cv.resize(wall,None,fx=.25,fy=.25,interpolation=cv.INTER_AREA)
    for name,(a,b,_) in SLICES.items():
        path=archive/(name+'.png')
        if not cv.imwrite(str(path),wall[:,a*scale:b*scale],[cv.IMWRITE_PNG_COMPRESSION,1]):
            raise IOError(path)
        path=Path('public/kv9')/(name+'.webp')
        if not cv.imwrite(str(path),smaller[:,a*scale//4:b*scale//4],[cv.IMWRITE_WEBP_QUALITY,94]):
            raise IOError(path)

if __name__=='__main__':
    run()
