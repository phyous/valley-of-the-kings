"""Build the north wall of KV9 descent F from four registered photographs.

Usage from the project root
    python tools/upper.py passengers snake-b
Readings measure from top left.
The two plates meet at x=720 in a single rectified frame. Preserve the
shared edge and map the snake plate to the sloping floor as documented below.
"""
from pathlib import Path
import cv2 as cv
import numpy as np

# Frame to EXIF-upright photographs. F196 ties the cartouches to all three
# registers and fixes the corner at x=720. F62, 207 and 206 align via ECC
# on the high-pass image of their respective overlaps with 196.
BASE = cv.getPerspectiveTransform(
    np.float32([[0,385],[620,385],[620,735],[0,735]]),
    np.float32([[171,431],[548,729],[545,1208],[165,790]])+np.float32([int(427*5712/900),int(490*5712/900)]))
DETAIL = {
    62: (0,0,415,956,[
        [-1.8697061458477318,.05055601686980854,3304.6966968311835],
        [-1.201237067632026,1.9121863579772853,660.2946984095377],
        [-.0009303071180140297,.00004501606907315,.9895080002143469]]),
    207: (314,390,657,898,[
        [16.24990834322345,.33171417691162,-5476.457108231986],
        [-1.2900749884613114,10.828196050454268,-4369.796381166001],
        [-.00040811294836192786,.000192783867440878,.9858056423361529]]),
    206: (675,527,920,831,[
        [31.145968736390227,1.133260692524794,-22349.430817013315],
        [.16482673045192922,19.803197116185885,-11446.207839931052],
        [.00010217118161812639,.0005511697872335884,.5439613481826544]]),
}
def photo(n):
    p=Path(f'work/kv9/full{n}.jpg')
    if not p.exists():
        p=Path(f'work/multiview/originals/full{n}.jpg')
    a=cv.imread(str(p))
    if a is None: raise FileNotFoundError(p)
    return a

def smooth(x):
    t=np.clip(x,0,1)
    return t*t*(3-2*t)

def blur(a,sigma):
    small=cv.resize(a,None,fx=.125,fy=.125,interpolation=cv.INTER_AREA)
    return cv.resize(cv.GaussianBlur(np.float32(small),(0,0),sigma/8),a.shape[1::-1])

def atlas(k):
    def project(n,H,l,t,r,b):
        pre=np.array([[1/k,0,l],[0,1/k,t],[0,0,1.]])
        return cv.warpPerspective(photo(n),H@pre,((r-l)*k,(b-t)*k),
                                  flags=cv.INTER_LANCZOS4|cv.WARP_INVERSE_MAP)
    a=project(196,BASE,0,0,1330,956)
    for n,(l,t,r,b,H) in DETAIL.items():
        d=project(n,np.array(H),l,t,r,b)
        target=a[t*k:b*k,l*k:r*k]
        # Soften *detail* across the camera boundaries only, never the base
        # artwork. The larger view supplies consistent colour and exposure.
        # The naturally black marks inside a photo are valid as well.
        valid=cv.morphologyEx(np.uint8(d.max(2)>4),cv.MORPH_CLOSE,np.ones((7,7),'uint8'))
        if n==62:
            valid[:, -1]=0
        dist=cv.distanceTransform(valid,cv.DIST_L2,5)/k
        fade={206:17,207:44,62:105}[n]
        if n==62:
            # Widen the transition in the register with no second close-up.
            fade=fade-59*smooth((np.arange(len(d),dtype=np.float32)[:,None]/k-365)/185)
        alpha=smooth((dist-3)/fade)
        filled=np.where(valid[:,:,None]>0,d,target)
        balanced=np.float32(filled)+blur(np.float32(target)-filled,12*k)
        result=target+(balanced-target)*alpha[:,:,None]
        target[:]=np.uint8(np.clip(result,0,255))
    # Neutralise the electric light at the railing on the combined image.
    out=a.copy()
    thumb=np.float32(cv.resize(a,(66,48),interpolation=cv.INTER_AREA))
    y,x=np.mgrid[:48,:66]
    ok=np.float32(((x<35)|(y>9)) & (y<62-.5*x))
    avg=cv.GaussianBlur(thumb*ok[:,:,None],(0,0),4)
    avg/=np.maximum(.001,cv.GaussianBlur(ok,(0,0),4)[:,:,None])
    gain=np.float32([148,174,193])/np.maximum(90,.12*thumb[ok>0].mean(0)+.88*avg)
    gain=cv.resize(gain,a.shape[1::-1],interpolation=cv.INTER_CUBIC)
    for channel in range(3):
        out[:,:,channel]=np.uint8(np.clip(a[:,:,channel]*gain[:,:,channel],0,255))
    return out

# z=-9.83 to -7.19, y=.77 to -3.26; z=-7.19 to -4.73, y=0 to floor(z).
# Plate coordinates increase left to right, opposite the authored z order.
def sample(a,k,name,w,h):
    image=np.empty((h,w,3),'uint8')
    u=np.linspace(0,1,w,dtype=np.float32)
    for start in range(0,h,400):
        end=min(start+400,h)
        v=(np.arange(start,end,dtype=np.float32)/(h-1))[:,None]
        if name=='upper-passengers':
            x=8+712*u
            y=.77-4.03*v
            # Trim a corner hidden well below the floor, where the modern
            # handrail crosses the background in the photograph.
            y=y+.23*smooth((u-.83)/.17)*np.maximum(0,-(y+2.86)/.40)
        else:
            x=720+592*u
            y=-2.72*v*(1-2.46*u/7.19)
        xx,yy=np.broadcast_arrays(k*x,k*(195-224*y))
        image[start:end]=cv.remap(a,xx,yy,cv.INTER_CUBIC)
    return image

def descent():
    k=4
    a=atlas(k)
    for name,w,h in [('upper-passengers',1200,1792),('snake-b',1104,1184)]:
        large=sample(a,k,name,3*w,3*h)
        yield name,large,cv.resize(large,(w,h),interpolation=cv.INTER_AREA)
