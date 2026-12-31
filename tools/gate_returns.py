"""Rectify the threshold faces from each gate's own frontal survey.

All coordinates are on an upright 900-px long-edge reference. The near
edge is on the left for a south (left) return and the right for north.
Each photographed region stops above the first visible handrail.
"""
import json
from pathlib import Path
import cv2 as cv
import numpy as np
from survey_b import balance, publish, transform, UNIT

# Sources indexed by work/multiview/sources.json. Chabe01, R Prazeres
# and Nova13, Wikimedia Commons, CC BY-SA 4.0. Additional exposures
# used for detail are appended to work/coverage/other.json as blended.
views = {
    'd-return-l': (142, [(229,118),(261,155),(261,479),(228,506)], (360,1130)),
    'd-return-r': (142, [(637,156),(671,118),(672,490),(637,463)], (616,1936)),
    'e-return-l': (174, [(217,118),(250,150),(252,469),(218,489)], (365,1070)),
    'e-return-r': (174, [(620,148),(650,113),(655,492),(623,466)], (365,1070)),
    'e-post': (174, [(176,56),(214,56),(216,489),(181,509)], (122,1370)),
    'g-return-l': (208, [(76,174),(113,197),(134,580),(107,604)], (327,1140)),
    'g-return-r': (208, [(563,194),(596,169),(564,602),(536,585)], (327,1140)),
    'g-jamb-l': (208, [(34,173),(74,173),(105,606),(72,619)], (146,1160)),
    'g-jamb-r': (208, [(599,169),(641,168),(605,618),(569,603)], (146,1160)),
    'g-wing': (208, [(72,118),(601,113),(597,167),(74,172)], (1650,183)),
    'g-soffit': (213, [(223,637),(156,59),(308,58),(343,636)], (1660,375)),
    'g-sky': (208, [(133,192.8),(551,192),(430,268),(254,270)], (1050,2400)),
    'i-soffit': (234, [(43,744),(609,738),(567,778),(87,787)], (1480,314)),
    'i-back-r': (80, [(105,422),(193,421),(174,723),(80,741)], (352,1240)),
    'i-back-l': (80, [(507,421),(596,422),(637,736),(531,723)], (352,1240)),
    'i-return-l': (86, [(397,561),(407,525),(540,887),(495,873)], (323,1080)),
    'i-return-r': (266, [(199,52),(453,55),(501,890),(154,893)], (868,2120)),
    'i-jamb-r': (223, [(532,336),(560,336),(558,674),(531,658)], (128,1260)),
    'j-jamb-l': (245, [(143,114),(448,40),(413,852),(148,760)], (440,1180)),
    'j-jamb-r': (267, [(153,46),(471,87),(449,751),(172,818)], (440,1180)),
    'h-return-l': (65, [(141,114),(188,169),(149,628),(86,660)], (337,1280)),
    'h-return-r': (65, [(694,169),(730,113),(771,650),(726,626)], (337,1280)),
    'h-jamb-l': (65, [(95,110),(138,110),(82,672),(38,672)], (138,1290)),
    'h-jamb-r': (65, [(735,110),(779,110),(823,670),(775,670)], (138,1290)),
    'h-soffit': (65, [(141,110),(730,109),(692,165),(191,166)], (1360,310)),
}

def photo(i):
    f=Path(f'work/kv9/full{i}.jpg')
    if not f.exists():
        f=Path(f'work/multiview/originals/full{i}.jpg')
    if not f.exists():
        f=Path(f'work/gates/{i}.jpg')
    image=cv.imread(str(f))
    if image is None:
        raise FileNotFoundError(f'Cannot read source {i}: {f}')
    return image

# Additional close-ups by Chabe01, Commons 15, 51 and 58. Points match the
# top rule, ankh, sun, basket, wax seal and scar on each individual face.
# Inputs specified in the 540x720 upright view, targets on the 240x720
# above-rail rectification. The geometry outside the closeup stays intact.
detail = {
    'g-return-l': (211,
        [(218,27),(309,30),(232,42),(293,90),(220,146),(300,147),(285,234),
         (218,322),(300,322),(257,398),(219,534),(298,534),(277,570),(230,650),(291,650)],
        [(55,2),(194,2),(77,13),(164,64),(63,133),(183,133),(160,219),
         (68,309),(189,309),(128,376),(68,506),(188,506),(153,533),(86,596),(164,596)]),
    'h-return-r': (218,
        [(224,26),(320,24),(241,67),(290,42),(226,118),(296,118),(233,191),
         (218,361),(306,361),(263,441),(204,631),(304,631),(229,670)],
        [(54,9),(193,9),(84,64),(143,25),(69,127),(150,127),(90,195),
         (65,366),(174,366),(116,433),(51,588),(166,588),(79,616)])
}

# D's right reveal. Frame 164 includes a piece of wall on either side.
# Start from the basket, bee, discs and plaster chips in 142, then fit the
# residual homography from 156 SIFT inliers on the 720 x 2160 reprojection.
# The target is the same 240 x 720 reference as G and H. Unlike those
# frames, D has its top and bottom margins on the wider camera.
D_DETAIL=np.float64([
    [.727052263,.0319994342,-85.0591937],
    [.0576278723,.704767934,260.533486],
    [.000173604947,.000104428661,1]
])

def closeup(key,plate):
    if key=='d-return-r':
        i,matrix=164,D_DETAIL
    else:
        i,src,dst=detail[key]
        matrix=cv.findHomography(np.float32(src),np.float32(dst),0)[0]
    h,w = plate.shape[:2]
    detail_photo = photo(i)
    m = np.diag([w/240,h/720,1])@matrix
    scale = 720/max(detail_photo.shape)
    image = cv.warpPerspective(detail_photo,m@np.diag([scale,scale,1]),(w,h),flags=cv.INTER_LANCZOS4)
    x,y=np.meshgrid(np.arange(w,dtype='float32'),np.arange(h,dtype='float32'))
    x,y=cv.perspectiveTransform(cv.merge([x,y]),np.linalg.inv(m)).transpose(2,0,1)
    a,b,c,d={164:(91,473,75,469),211:(174,342,152,363),218:(181,362,129,373)}[i]
    x0=a+(c-a)*y/720
    x1=b+(d-b)*y/720
    vertical=np.minimum((y-2)/31,(716-y)/38) if i==164 else np.minimum((y-19)/12,(716-y)/28)
    weight=np.clip(np.minimum(x-x0,x1-x)/22,0,1)*np.clip(vertical,0,1)
    weight=(weight**2*(3-2*weight))[...,None]
    art=balance(image)
    if i==164:
        # The near exposure has brighter plaster inside the name strip.
        # Transfer the broad illumination field of the wider view, using
        # only mutually visible pixels on either side of the registration.
        def low(p):
            return cv.GaussianBlur(cv.resize(p,(36,112),interpolation=cv.INTER_AREA),(0,0),1.85)
        gains=np.clip((low(plate*weight)+2)/(low(art*weight)+2),.73,1.23)
        art=np.clip(art*cv.resize(gains,(w,h),interpolation=cv.INTER_CUBIC),0,255)
    return np.uint8(plate*(1-weight)+art*weight)

def vault(plate):
    # G from the same sightline as the jambs, with the near end taken
    # from the transverse close-up (53). The inscription band between
    # processions separates the two cameras. Remove the broad differences
    # in exposure only, leaving the blue of the ground intact.
    h,w=plate.shape[:2]
    src=photo(213)
    quad=[(365,633),(333,34),(771,34),(749,623)]
    H=round(h*.288)
    m=transform(np.float64(quad)*max(src.shape)/900,np.float64(UNIT)*[w,H])
    image=cv.warpPerspective(src,m,(w,H),flags=cv.INTER_LANCZOS4)
    low=cv.resize(plate,(26,56),interpolation=cv.INTER_AREA)
    luma=cv.GaussianBlur(cv.cvtColor(low,cv.COLOR_BGR2GRAY).astype('float32'),(0,0),2.2)
    gain=cv.resize(np.clip(78/luma,.55,1.39),(w,h),interpolation=cv.INTER_CUBIC)
    plate=np.uint8(np.clip(plate*gain[...,None],0,255))
    # The gate lip hides the beginning of the ceiling in 208. The
    # overlap starts in the black register after the small golden figures.
    offset=H-round(h*.208)
    plate=np.vstack([np.zeros_like(plate[:offset]),plate])
    alpha=np.clip(np.arange(H,dtype='float32')[::-1]/(H*.08),0,1)[:,None,None]
    image=np.clip(image*np.linspace(.88,.73,H)[:,None,None],0,255)
    plate[:H]=np.uint8(image*alpha+plate[:H]*(1-alpha))
    return cv.resize(plate,(w,h),interpolation=cv.INTER_AREA)

def run(proof=False):
    ids={}
    previews=Path("work/gates")
    if proof:
        previews.mkdir(parents=True,exist_ok=True)
    current = None
    for key,(i,quad,base) in views.items():
        contributions=ids['upper-'+key]=[i]
        if i != current:
            source = photo(i)
            current = i
        w,h = np.int32(base) * (1 if proof else 2)
        m = transform(np.float64(quad)*max(source.shape)/900,np.float64(UNIT)*[w,h])
        plate = cv.warpPerspective(source,m,(w,h),flags=cv.INTER_LANCZOS4)
        if key=='g-sky':
            contributions.append(213)
            plate=vault(plate)
        else:
            plate=balance(plate)
        if key.startswith('j-jamb'):
            # The tall columns above the king terminate against the
            # continuous black rule in both the axial and detail exposures.
            quad = ([(167,345),(217,345),(217,465),(169,465)] if key.endswith('-l')
                    else [(456,345),(515,345),(514,465),(456,465)])
            contributions.append(223)
            src=photo(223)
            k=round(h*.78)
            m=transform(np.float64(quad)*max(src.shape)/900,np.float64(UNIT)*[w,k])
            plate=np.vstack([balance(cv.warpPerspective(src,m,(w,k),flags=cv.INTER_LANCZOS4)),plate])
            base=base[0],round(base[1]*1.78)
        if key=='d-return-r':
            contributions.append(164)
            plate=closeup(key,plate)
        elif key in detail:
            contributions.append(detail[key][0])
            plate=closeup(key,plate)
            # Finish the field inside the photographed detail. The last
            # line in each exposure leaves the column at an oblique angle.
            base=(555,1720) if key=='g-return-l' else (500,1648)
            size=tuple(np.int32(base) * (1 if proof else 2))
            plate=cv.resize(plate[:round(h*(.858 if key=='g-return-l' else .829))],size,interpolation=cv.INTER_LANCZOS4)
        if proof:
            path=previews/(key+'.jpg')
            if not cv.imwrite(str(path),plate):
                raise IOError(path)
        else:
            publish(key,plate,base)

    if not proof:
        out=Path("work/coverage/other.json")
        out.parent.mkdir(parents=True,exist_ok=True)
        out.write_text(json.dumps(ids,indent=2)+"\n")

if __name__=='__main__':
    import sys
    run('--proof' in sys.argv)
