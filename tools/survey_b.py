"""Author KV9 B in metres. s starts at Gate C. d is down from the cornice.
Calibrations are estimates on a survey envelope, not measured depth.
Run with originals in work/kv9. --proof produces small charts only.
"""
import json, sys
from pathlib import Path
import cv2 as cv
import numpy as np
from b_walls import WIDE, correct, ramp
from sky_light import ceiling_cast
from b_entrance import station, restore_entrance

B=json.loads(Path('src/survey.json').read_text())['B']
L,H,SPAN=B['length'],B['height'],B['width']
S=5712/900
OUT=Path('work/survey')
OUT.mkdir(parents=True,exist_ok=True)
cv.setNumThreads(4)

def project(m,points):
    return cv.perspectiveTransform(np.float64(points).reshape((-1,1,2)),np.float64(m)).reshape(-1,2)

def transform(a,b):
    return cv.getPerspectiveTransform(np.float32(a),np.float32(b))

# 209 and 243 see opposite ends of the same wall. Triangulate the footprint
# in a common projective frame before applying the true length/height.
W={i:h@np.diag([S,S,1.]) for i,h in WIDE.items()}
HAND=np.array([[.49131899,-.08140414,.85882998],[-.02657355,.76565533,.19877174],[.03708569,-.05254078,1]])
UNIT=[[0,0],[1,0],[1,1],[0,1]]
W[198]=HAND@transform([[3,0],[674,1],[673,890],[0,897]],UNIT)
a,b=project(W[209],[[672.2,51.6],[673.0,487]])
c,d=project(W[243],[[369.6,218],[372.9,337.5]])
WORLD=transform([[0,0],[L,0],[L,H],[0,H]],[a,c,d,b])
M={i:np.linalg.inv(w)@WORLD for i,w in W.items()}

# Edge traces in the upright 900 px reference system. Bounds follow the
# physical change of plane, independently of the limits of the closeups.
Y=[0,24,64,104,144,184,219]
X={176:[673,656,630,603,576,551,527.7],243:[213,232,263,293,318,346,370.5],209:[709,691,662,632,602,572,546]}
OTHER={176:[134,155,191,226,263,298,331],243:[704,682,646,608,575,535,503]}

def rim(i,s):
    x,y=project(M[i],np.stack([s,s*0],axis=-1)).T
    if i==176:
        t=np.interp(x,X[i][::-1],Y[::-1])
    elif i==209:
        t=np.interp(x,X[i][::-1],Y[::-1])
    else:
        t=np.interp(x,X[i],Y)
    return x,t,y

def north(i,s,d,*,registered=True):
    cornice=s
    if i==243 and registered:
        cornice=station(s,np.float32(0),L)
        s=station(s,d,L)
    a,b,c=M[i].astype('float32')
    div=c[0]*s+c[1]*d+c[2]
    x=(a[0]*s+a[1]*d+a[2])/div
    y=(b[0]*s+b[1]*d+b[2])/div
    if i!=198:
        # The two wall views have different radial distortion at the edge.
        # Relax only in the strip leading up to the measured junction.
        _,t,y0=rim(i,cornice)
        y+=np.float32(np.where(y0>=-2,t-y0,0))*ramp(1-d/.65)
    return x,y

def roof(i,s,t):
    if i==243:
        # Follow the same wall trace. Distribute the residual inside the
        # ceiling, leaving the opposite cornice in its original frame.
        q=station(s,np.float32(0),L)
        v=q+(s-q)*ramp(t)
        # rim expects a row of stations, so interpolate the traced strip.
        ref=np.linspace(3.5,L,4200)
        rx,ry,_=rim(i,ref)
        x,y=np.interp(v,ref,rx),np.interp(v,ref,ry)
        s=v
    else:x,y,_=rim(i,s)
    # Same north edge samples as the wall, opposite gold stripe traced
    # independently. Slight roll across the frame at the far gate.
    if i==243:y=np.minimum(y,217-2.8*(L-s))
    dy=-2.1 if i==176 else -.6
    edge=np.interp(y+dy,Y,OTHER[i])
    u,v=np.float32(x+(edge-x)*t),np.float32(y+t*dy)
    if i==243:
        # Correspondence residual for the two views near the switch,
        # from SIFT matches in the broad part of the ceiling. Taper to
        # zero on both cornices to retain the shared physical edge.
        r=ramp((s-4.2)/1.2)*ramp((7.25-s)/1.23)*ramp(t/.14)*ramp((1-t)/.14)
        u+=r*(2.9+1.5*t-4.6*t*t)
        v+=r*(2.7+3.2*(t-.5)-3.0*(s-5.7))
    return u,v

def resample(src,x,y,enhancer=None):
    h,w=src.shape[:2]
    x,y=np.float32(x*S),np.float32(y*S)
    valid=np.minimum(np.minimum(x,w-1-x),np.minimum(y,h-1-y))
    if enhancer:
        # Reconstruct before the oblique projection stretches the sensor
        # samples. Use the same restrained model and pixel centre convention
        # as the registered close-up pipeline.
        lo=max(0,int(x.min())-24)
        hi=min(w,int(x.max())+26)
        bottom=min(h,int(y.max())+26)
        top=max(0,int(y.min())-24)
        src=enhancer(src[top:bottom,lo:hi])
        x=2*(x-lo)+.5
        y=2*(y-top)+.5
    im=cv.remap(src,x,y,cv.INTER_LANCZOS4)
    return im,valid

def balance(im):
    # Low-frequency gain only. Neutralise the blue cast of the open gate
    # and align both cameras on the same pale plaster before compositing.
    h,w=im.shape[:2]
    mini=cv.resize(im,(max(4,w//40),max(4,h//40)),interpolation=cv.INTER_AREA)
    mask=np.float32(mini[...,1]>45)
    low=cv.GaussianBlur(mini.astype('float32')*mask[...,None],(0,0),max(w,h)/900)
    low/=np.maximum(.01,cv.GaussianBlur(mask,(0,0),max(w,h)/900))[...,None]
    gains=np.float32(np.clip([149,176,197]/np.maximum(low,55),.64,1.46))
    return np.uint8(np.clip(im*cv.resize(gains,(w,h),interpolation=cv.INTER_CUBIC)+.5,0,255))

def density(x,y,ppm):
    # Minimum singular value of the local Jacobian in original pixels/m.
    a,b=np.gradient(x*S*ppm)
    c,d=np.gradient(y*S*ppm)
    return .5*np.abs(np.hypot(a+d,b-c)-np.hypot(a-d,b+c))

def response(chart,pixels):
    # A small continuous field of camera resolution for vertex lighting.
    # Bilinear in metres across all cuts. Clamp above 240 actual source
    # pixels per metre, where existing mineral detail is already ample.
    field=cv.resize(np.clip((240-pixels)/205,0,1),(144,28),interpolation=cv.INTER_AREA)
    field=cv.GaussianBlur(field,(11,11),1.9)
    path=Path('src/footprint.json')
    pack=json.loads(path.read_text()) if path.exists() else {}
    pack[chart]=np.rint(field*100).astype('uint8').tolist()
    path.write_text(json.dumps(pack,separators=(',',':'),sort_keys=True)+'\n')

def build(sky,ppm,enhancer=None):
    h,w=round((SPAN if sky else H)*ppm),round(L*ppm)
    result=np.zeros((h,w,3),np.uint8)
    owner=np.zeros((h,w),np.uint8)
    pixels=np.zeros((h,w),np.float32)
    if not sky:weight=np.zeros((h,w),np.float32)
    chart='sky' if sky else 'north'
    # Order chooses the better resolved view inside verified overlaps.
    spans=[(243,3.6,L),(176,0,7.7)] if sky else [(243,.8,L),(176,0,10.3),(209,0,2.53),(198,9.1,11.2)]
    for i,lo,hi in spans:
        p=cv.imread(f'work/kv9/full{i}.jpg')
        if p is None or max(p.shape)!=5712:raise ValueError(i)
        if not sky and (not enhancer or i==198):p=correct(p)
        j,k=round(w*lo/L),round(w*hi/L)
        s=np.float32((np.arange(j,k)+.5)*L/w)[None,:]
        d=np.float32((np.arange(h)+.5)/h)[:,None]
        if sky:
            x,y=roof(i,s,1-d)
            strength=ramp((5.93-s)/.56) if i==176 else s*0+1
        else:
            x,y=north(i,s,d*H)
            # Switch near the plaster loss between inscription and procession.
            strength={176:ramp((s-4.06)/.33),209:ramp((2.06-s)/.31),198:s*0+1,243:s*0+1}[i]
        im,edge=resample(p,x,y,enhancer if i!=198 else None)
        del p
        if sky:
            # Compensate illumination using the surrounding plaster.
            # Do not white-balance the blue field in the middle.
            m=cv.resize(im,(96,64),interpolation=cv.INTER_AREA)
            g=np.float32([175,202,224]/np.maximum(90,np.percentile(m[[*range(3,16),*range(48,60)]],68,axis=0)))
            g=cv.GaussianBlur(g[None],(17,1),3)
            im=np.uint8(np.clip(im*cv.resize(g,(k-j,1)),0,255))
        else:im=balance(im)
        valid=edge>=5
        if sky:
            valid&=np.broadcast_to(rim(i,s)[2]>0,valid.shape)
        blend=ramp((edge-5)/(570 if i==198 else (320 if i==176 else 168)))*strength
        if not sky and i==176:blend*=ramp((10.1-s)/.48)
        o=owner[:,j:k]
        alpha=np.where(valid,np.where(o==0,1,blend),0)
        if not sky:
            part=weight[:,j:k]
            part[:]=alpha if i==243 else part*(1-alpha)
        use=alpha>.5
        o[use]=i
        dest=result[:,j:k]
        dest[:]=np.uint8(dest+(im.astype('float32')-dest)*alpha[...,None]+.5)
        pixels[:,j:k][use]=density(x,y,ppm)[use]
        print(chart,i,round(100*use.sum()/owner.size,1),'%',flush=True)
        del im,edge,x,y
    if not sky and ppm==1060:
        first=round(B['right'][1][1]*ppm)
        restore_entrance(result[:,first:],weight[:,first:])
    print('unmapped',int((owner==0).sum()),flush=True)
    if sky:
        result=cv.flip(result,0)
        owner=cv.flip(owner,0)
        pixels=cv.flip(pixels,0)
        result=ceiling_cast(cv.rotate(result,cv.ROTATE_90_COUNTERCLOCKWISE),'b-sky')
        result=np.uint8(np.clip(cv.rotate(result,cv.ROTATE_90_CLOCKWISE),0,255))
    cv.imwrite(str(OUT/(chart+'.jpg')),cv.resize(result,(2241,round(h*2241/w)),interpolation=cv.INTER_AREA),[cv.IMWRITE_JPEG_QUALITY,96])
    if not (owner>0).all():
        row,col=np.where(owner==0)
        raise ValueError((chart,row.min()/ppm,row.max()/ppm,col.min()/ppm,col.max()/ppm))
    colors=np.zeros_like(result)
    data={}
    for i,*_ in spans:
        area=owner==i
        colors[area]={176:[83,164,228],209:[184,152,87],243:[131,162,96],198:[109,94,192]}[i]
        data[i]=dict(area=round(100*area.mean(),1),medianPxPerM=round(float(np.median(pixels[area]))))
    if ppm>300:response(chart,pixels)
    data['weak']=round(100*(pixels<100).mean(),1)
    (OUT/(chart+'.json')).write_text(json.dumps(data,indent=2))
    dim=np.minimum(.99,.44+np.sqrt(pixels/1000)*.6)
    colors=np.uint8(colors*dim[:,:,None])
    cv.imwrite(str(OUT/(chart+'-mask.png')),cv.resize(colors,(1494,round(h*1494/w)),interpolation=cv.INTER_AREA))
    return result

def publish(key,master,base):
    name='upper-'+key
    path=Path('work/upper/hi')/(name+'.png')
    path.parent.mkdir(parents=True,exist_ok=True)
    if not cv.imwrite(str(path),master,[cv.IMWRITE_PNG_COMPRESSION,1]):raise IOError(path)
    image=cv.resize(master,base,interpolation=cv.INTER_AREA)
    if not cv.imwrite('public/kv9/'+name+'.webp',image,[cv.IMWRITE_WEBP_QUALITY,94]):raise IOError(name)

def run(proof=False):
    enhance_raw=None
    if not proof:
        from deep_zoom import enhance,model
        enhance_raw=lambda pic:enhance(pic,model,True)
    wall=build(False,160 if proof else 1060,enhance_raw)
    if not proof:
        for key,lo,hi in B['right']:
            chip=wall[:,round(lo*1060):round(hi*1060)]
            size={'b-script':(2550,940),'b-sun':(1570,1080),'guide':(900,1220)}[key]
            publish(key,chip,size)
    del wall
    sky=build(True,160 if proof else 500,enhance_raw)
    if not proof:
        publish('b-sky',cv.rotate(sky,cv.ROTATE_90_COUNTERCLOCKWISE),(1024,3470))

if __name__=='__main__':run('--proof' in sys.argv)
