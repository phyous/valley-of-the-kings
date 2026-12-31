"""H north, from the ceiling step to the doorway. Register before cutting."""
from pathlib import Path
import cv2 as cv
import numpy as np

# Wall coordinates in photograph 235. Map into upright 900px source previews.
W,H=6010,1440
frame = np.diag([.45,.45,1.])
# 314 feature matches on the overlap of 235 with the axial view.
axis = np.array([[-.08509317164,.07429005575,633.2222791],
                 [-.08244279813,.1959744830,286.3155817],
                 [-.0002073187524,.0001149069848,1.1195556832]])
def align(a,b):
    return cv.getPerspectiveTransform(np.float32(a),np.float32(b))

# At the gate the upper line of figures is in the long views 239 and 230.
# Use the captions and the horizontal rules, not the sloping edge of the rail.
oblique = np.diag([900/5712,900/5712,1.]) @ np.array([[1,0,1820],[0,1,830],[0,0,1.]]) @ align(
    [[3240,330],[4520,330],[4520,930],[3240,930]],[[156,455],[408,599],[398,998],[160,964]])
gate = align([[4510,330],[5350,330],[5350,65],[4510,65]],
             np.float32([[60,202],[277,338],[282,188],[63,6]])/2)
# 226 and 225 are close views of the last two banks of figures, including
# the pair holding the nṯr sign. The same alignment applies across both.
women = align([[3910,933],[5110,928],[5130,1370],[4010,1375]],
              [[0,280],[713,287],[729,558],[32,540]])
crown = np.linalg.inv(np.array([[.926323065,-.158095595,227.619796],
        [.130128433,.989541409,-60.6550033],[-.000121668846,.0000260434638,1.]])) @ women

endwall = np.array([[.533181733,-.10017266,-132.098333],[.559872281,.687998823,41.4727867],
                    [.00121899618,-.000230802886,1.]]) @ crown

def ramp(x,start,end):
    t = np.clip((x-start)/(end-start),0,1)
    return t*t*(3-2*t)

def master(scale):
    width,height=round(W*scale),round(H*scale)
    wall=np.zeros((height,width,3),np.float32)
    total=np.zeros((height,width),np.float32)
    # Apply exposure correction before blending. Never interpolate across
    # empty source pixels or extrapolate beyond the camera frame.
    def layer(n,projection,left,right,weight):
        path=Path('work/kv9/full%d.jpg'%n)
        if not path.exists():
            path=Path('work/multiview/originals')/path.name
        source=cv.imread(str(path))
        if source is None:raise FileNotFoundError(path)
        a,b=round(left*scale),round(right*scale)
        x=np.arange(a,b,dtype=np.float32)[None,:]/scale
        y=np.arange(height,dtype=np.float32)[:,None]/scale
        matrix=np.diag([max(source.shape)/900]*2+[1])@projection@np.array([[1/scale,0,a/scale+4],[0,1/scale,23],[0,0,1]])
        def warp(img,method):
            return cv.warpPerspective(img,matrix,(b-a,height),flags=cv.WARP_INVERSE_MAP|method)
        photo=warp(source,cv.INTER_LANCZOS4)
        mask=np.zeros(source.shape[:2],np.uint8)
        mask[5:-5,5:-5]=1
        valid=warp(mask,cv.INTER_NEAREST)
        def blur(arr):
            sm=cv.resize(arr,(round((right-left)/30),48),interpolation=cv.INTER_AREA)
            return cv.GaussianBlur(sm,(0,0),7)
        low=blur(np.float32(photo*valid[:,:,None]))/np.maximum(.001,blur(np.float32(valid))[:,:,None])
        gain=np.float32([144,172,191])/np.maximum(low,48)
        corrected=(photo*cv.resize(gain,(b-a,height),interpolation=cv.INTER_CUBIC)-165)*1.065+165
        if n==239:
            # This narrow view is foreshortened almost entirely in X.
            # Reduce the horizontal streaks in the rectification and
            # restore local contrast only along the compressed axis.
            filtered=cv.GaussianBlur(corrected,(0,0),.6*scale,sigmaY=1.65*scale)
            low_x=cv.GaussianBlur(filtered,(0,0),5*scale,sigmaY=.35*scale)
            corrected=filtered+np.clip((filtered-low_x)*.64,-12,12)
        if n==226:
            # Local registration along the joint. The camera looks across
            # the ramp and the verticals diverge at the lower rule.
            offset=(1-ramp(x,4050,4440))*(14*ramp(y,860,1125)+.22*np.maximum(0,y-1140))
            xx=scale*(x-offset)-a
            yy=np.broadcast_to(y*scale,xx.shape)
            corrected=cv.remap(corrected,xx,yy,cv.INTER_CUBIC)
            valid=cv.remap(valid,xx,yy,cv.INTER_NEAREST)
        alpha=weight(x,y)*ramp(cv.distanceTransform(valid,cv.DIST_L2,3),0,28*scale)
        wall[:,a:b]+=alpha[:,:,None]*corrected
        total[:,a:b]+=alpha

    def shift(x):return ramp(x,1650,1930)
    def side(x,y):
        t=ramp(y,370,515)
        return ramp(x,3370+130*t,3540+60*t)
    def close(x,y):return ramp(y,487-28*ramp(x,5080,5510),533-25*ramp(x,5080,5510))
    def near(x,y):
        at=3865+.14*(y-600)+64*ramp(y,900,1160)+.13*np.maximum(0,y-1170)
        return ramp(x,at,at+28)
    def bridge(x,y):
        return side(x,y)*(1-ramp(y,913,970)) + near(x,y)*ramp(y,913,970)
    def next_view(x):return ramp(x,4400,4720)
    layer(235,frame,0,1940,lambda x,y:1-shift(x))
    layer(222,axis,1600,4180,lambda x,y:shift(x)*(1-bridge(x,y)))
    layer(239,oblique,3300,4810,lambda x,y:bridge(x,y)*(1-ramp(y,913,970))*(1-ramp(x,4550,4640))*(1-close(x,y)*near(x,y)))
    layer(230,gate,4500,W,lambda x,y:ramp(x,4550,4640)*(1-close(x,y)))
    layer(226,women,3800,4750,lambda x,y:near(x,y)*close(x,y)*(1-next_view(x)))
    def last(x,y):return ramp(x,5650-y*.14,5750-y*.14)
    layer(225,crown,4350,5820,lambda x,y:next_view(x)*close(x,y)*(1-last(x,y)))
    layer(230,endwall,5400,W,lambda x,y:last(x,y)*close(x,y))
    if not total.all():
        y,x=np.where(total==0)
        raise ValueError((x.min()/scale,x.max()/scale,y.min()/scale,y.max()/scale))
    wall/=total[:,:,None]
    # The wide view at the gate resolves less relief than either adjacent
    # close-up. Ramp the finest octave over the overlap independently
    # from the figures. A wide cross-fade of the figures would double them.
    x=np.arange(width,dtype=np.float32)[None,:]/scale
    y=np.arange(height,dtype=np.float32)[:,None]/scale
    guard=ramp(x,3280,3700)*(1-ramp(x,3830,4190))*(1-ramp(y,890,1190))
    guard+=ramp(x,3810,4250)*(1-ramp(x,4500,4820))*(1-ramp(y,415,630))
    guard+=ramp(x,1450,1860)*(1-ramp(x,1970,2280))
    soft=cv.GaussianBlur(wall,(0,0),scale*1.6)
    wall+=(soft-wall)*(.91*guard[:,:,None])
    return np.uint8(np.clip(wall+.5,0,255))

def plates():
    from survey_h import complete
    hi=complete(master(2),'north')
    base=cv.resize(hi,(W,len(hi)//2),interpolation=cv.INTER_AREA)
    for key,a,b in [('upper-h-procession',0,1770),('upper-h-boat',1770,3830),('amduat',3830,W)]:
        yield key,hi[:,2*a:2*b],base[:,a:b]
