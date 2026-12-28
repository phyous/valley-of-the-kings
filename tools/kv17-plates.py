"""Produce Seti's corrected wall plates and inspection tiles without model synthesis.
From the repository root run python tools/kv17-plates.py --fetch.
Requires NumPy and OpenCV. Omit --fetch to use local original photographs.
Base plates and inspection tiles are written to public/kv17 and public/close/kv17.
"""
import json
import math
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2 as cv
import numpy as np

SRC = Path('work/kv17')
BASE = Path('public/kv17')
FINE = Path('public/close/kv17')
ADD = {'kv17/barque':[3360,2520,1120,1260]}
# Preserve the pixel grid used to register the archival mosaics before
# the optional deep-zoom pass. Re-running cannot multiply the scale.
REGISTERED = {'people':[6184,3320,1237,1107],'measures':[6996,3046,1400,1016],
              'sun':[1588,4840,794,1210],'stars':[2560,2306,1280,1153]}
SIZES = {**json.loads(Path('src/detail.json').read_text()), **ADD,
         **{'kv17/'+k:v for k,v in REGISTERED.items()}}
# Original Wikimedia Commons files. Download these only on request.
SOURCES = {
 47: 'https://upload.wikimedia.org/wikipedia/commons/0/0d/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Valley_of_the_Kings%2C_Egypt_%2849845801903%29.jpg',
 113: 'https://upload.wikimedia.org/wikipedia/commons/3/39/La_tombe_de_Sethi_1er_%28KV.17%29_%28Vall%C3%A9e_des_Rois%2C_Th%C3%A8bes_ouest%29_%282081846820%29.jpg',
 42: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Pillared_chamber_F%2C_southeast_wall_decorated_with_the_scenes_from_the_Book_of_Gates%2C_Valley_of_the_Kings%2C_Egypt_%2849845805158%29.jpg',
 43: 'https://upload.wikimedia.org/wikipedia/commons/2/29/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Pillared_chamber_F%2C_southeast_wall_decorated_with_the_scenes_from_the_Book_of_Gates%2C_Valley_of_the_Kings%2C_Egypt_%2849846646517%29.jpg',
 46: 'https://upload.wikimedia.org/wikipedia/commons/c/c8/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Pillared_Chamber_F%2C_Valley_of_the_Kings%2C_Egypt_%2849846646297%29.jpg',
 53: 'https://upload.wikimedia.org/wikipedia/commons/7/76/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Valley_of_the_Kings%2C_Egypt_%2849846343021%29.jpg',
 54: 'https://upload.wikimedia.org/wikipedia/commons/0/09/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Valley_of_the_Kings%2C_Egypt_%2849846343121%29.jpg',
 71: 'https://upload.wikimedia.org/wikipedia/commons/5/58/Seti_I_%2853612142333%29.jpg',
 81: 'https://upload.wikimedia.org/wikipedia/commons/1/19/The_tomb_of_Seti_I_12.jpg',
 86: 'https://upload.wikimedia.org/wikipedia/commons/3/36/The_tomb_of_Seti_I%2C_10.jpg',
 108: 'https://upload.wikimedia.org/wikipedia/commons/d/d0/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Pillared_chamber_F%2C_southeast_wall_decorated_with_the_scenes_from_the_Book_of_Gates%2C_Valley_of_the_Kings%2C_Egypt_%2849845805958%29.jpg',
 109: 'https://upload.wikimedia.org/wikipedia/commons/b/b3/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Pillared_chamber_F%2C_southeast_wall_decorated_with_the_scenes_from_the_Book_of_Gates%2C_Valley_of_the_Kings%2C_Egypt_%2849846342876%29.jpg',
 111: 'https://upload.wikimedia.org/wikipedia/commons/d/d3/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Valley_of_the_Kings%2C_Egypt_%2849845804653%29.jpg'}

def fetch_originals():
    from urllib.request import Request, urlopen
    SRC.mkdir(parents=True,exist_ok=True)
    sources = dict(SOURCES)
    originals = json.loads(Path('tools/originals.json').read_text())
    for i in (45,50,79,82):
        sources[i]=originals[f'kv17/full{i}.jpg']
    for index, url in sources.items():
        file = SRC/f'full{index}.jpg'
        if file.is_file():
            continue
        request = Request(url,headers={'User-Agent':'ValleyOfTheKings/1.0 (https://github.com/phyous/valley-of-the-kings)'})
        with urlopen(request,timeout=60) as response:
            data = response.read()
        if not data.startswith(b'\xff\xd8'):
            raise ValueError(f'Expected a JPEG for {index}')
        file.write_bytes(data)

# Indexed by source in notes/kv17.md. Each transform maps the camera photo
# to points on the same 2844 x 1238 survey mosaic. 43 is registered via 46.
HOMOGRAPHIES = {42: [[1.4673408288506131, 0.00023037364592211167, 98.37142024123268],
      [0.1423002104446239, 0.8472690742789003, -414.3325060405933],
      [0.00021788706419837713, 1.2941086892335977e-07, 1.0]],
 43: [[0.22057666721400468, -0.012231896380227581, -939.8425998644807],
      [-0.005911031241258879, 0.20675912085779385, 375.64623314012476],
      [-2.048453828831051e-05, 1.7903451953047366e-05, 1.115685592220966]],
 46: [[0.8463786192050459, 0.003650407414308047, -483.5831719586907],
      [-0.11218898092891733, 0.8499519009164246, -539.9573581754474],
      [-0.0001912070639222773, 1.1717289703283227e-05, 0.9999999999999999]],
 71: [[0.5807993935712669, -0.02809980603605549, 1101.6859497733938],
      [0.02788758174241154, 0.43433155759981, 154.59898870602305],
      [3.429487328363635e-05, -9.34088607475533e-06, 1.0]],
 81: [[0.27197550601701626, 0.008732282286252276, -64.58712477548355],
      [-0.09394165605215092, 0.27743244582658194, 6.654367991040209],
      [-0.00013339344562890293, 3.2455036127595472e-06, 1.0]],
 109: [[0.33177916989556483, 0.0035521928254948366, 2068.2234460002364],
       [-0.021405453026307496, 0.3720782449439801, -20.5763522816918],
       [-3.2819280889379144e-05, 3.5539070791622423e-06, 1.0]]}
PAD = 12
cv.setNumThreads(4)

def original(index):
    file=SRC / f'full{index}.jpg'
    photo = cv.imread(str(file))
    if photo is None:
        raise FileNotFoundError(index)
    return photo

def warp(index, grid, xy, size):
    p = original(index)
    corners = np.float32(xy).reshape((4,2)) * max(p.shape) / grid
    w,h = size
    H = cv.getPerspectiveTransform(corners, np.float32([[0,0],[w,0],[w,h],[0,h]]))
    return cv.warpPerspective(p, H, size, flags=cv.INTER_LANCZOS4, borderMode=cv.BORDER_REPLICATE)

def expose(pic, level=151, strength=.58, tint=(1.,1.,1.)):
    # A low-frequency illumination estimate in a common 42-row grid,
    # limited to +/- a few stops. Preserve local contrast and roll the
    # highest channels off smoothly to keep the limestone highlights.
    h,w = pic.shape[:2]
    sm = cv.resize(pic, (max(12,round(w*42/h)),42), interpolation=cv.INTER_AREA)
    low = cv.GaussianBlur(cv.cvtColor(sm,cv.COLOR_BGR2GRAY).astype(np.float32), (0,0), 3.1)
    g = np.clip((level / np.maximum(low,40)) ** strength,.6,2.35)
    g = cv.resize(g,(w,h),interpolation=cv.INTER_CUBIC)
    out = np.empty_like(pic)
    for i,f in enumerate(tint):
        a = pic[:,:,i] * g * f
        d = np.maximum(a-213,0)
        out[:,:,i] = np.minimum(a,213)+42*d/(42+d)
    return out

def save(key, pic, base_size, quality=90):
    W,H,a,b = SIZES['kv17/'+key]
    assert pic.shape[:2] == (H,W)
    if key in REGISTERED:
        folder=Path('work/kv17/registered')
        folder.mkdir(parents=True,exist_ok=True)
        if not cv.imwrite(str(folder/(key+'.png')),pic):
            raise OSError(key)
        if '--registered' in sys.argv:
            return
    base = cv.resize(pic, base_size, interpolation=cv.INTER_AREA)
    folder = FINE / key
    folder.mkdir(exist_ok=True, parents=True)
    opts = [cv.IMWRITE_WEBP_QUALITY]
    if not cv.imwrite(str(BASE/(key+'.webp')), base, opts+[quality]):
        raise OSError(key)
    def page(job):
        name, image = job
        if not cv.imwrite(str(folder/name), image, opts+[91]):
            raise OSError(name)
    for factor in [1,2]:
        if factor==2 and math.ceil(W/a)*math.ceil(H/b)<=8:
            break
        w,h = W//factor,H//factor
        im = pic if factor==1 else cv.resize(pic,(w,h),interpolation=cv.INTER_AREA)
        nx,ny = math.ceil(w/a),math.ceil(h/b)
        pad = cv.copyMakeBorder(im,PAD,ny*b-h+PAD,PAD,nx*a-w+PAD,cv.BORDER_REPLICATE)
        prefix = '' if factor==1 else 'm'
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(page, ((f'{prefix}{y*nx+x}.webp',
                pad[y*b:(y+1)*b+2*PAD,x*a:(x+1)*a+2*PAD]) for y in range(ny) for x in range(nx))))
    print(key, pic.shape, base_size, flush=True)

def measures():
    W,H,*_ = SIZES['kv17/measures']
    add=410
    # Include the western margin of the scene instead of clipping the
    # snake and wall losses where the two previous photos ran out.
    scale = np.diag([W/(2844+add), H/1238, 1]) @ [[1,0,add],[0,1,0],[0,0,1]]
    x = (np.arange(W,dtype=np.float32)[None,:] * (2844+add)/W - add)
    y = np.arange(H,dtype=np.float32)[:,None] * 1238/H
    def ramp(a):
        return np.clip(a,0,1)
    def layer(index,alpha,tint=(1.,1.,1.)):
        a = cv.warpPerspective(original(index),scale @ HOMOGRAPHIES[index],(W,H),
                               flags=cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE)
        a = expose(a,160,.75,tint)
        if alpha is None:
            return a
        for i in range(3):
            result[:,:,i] = result[:,:,i]*(1-alpha)+a[:,:,i]*alpha
    result = layer(81,None,(1.,1.,1.03))
    layer(46,ramp((705-x)/12))
    # Only use the part of the close photograph that falls on this wall.
    layer(43,ramp((-160-x)/36) * ramp((y-378)/23) * ramp((788-y)/22))
    # Cover only the modern rail running across the lower corner of 42.
    rail = ramp((y-1046)/14)*ramp((x-570)/22)*ramp((721+1.96*(y-1050)-x)/25)
    layer(42,ramp((x-365)/17)*(1-rail))
    layer(71,ramp((x-1834)/65) * ramp((y-1150)/56),(0.92,1.,1.09))
    layer(109,ramp((x-2118)/32),(0.94,.988,1.058))
    save('measures', result, (3232,1406), 89)

# Use each photographed area only once. Plaster denotes missing coverage,
# never an inference that these ancient surfaces were undecorated.
def limestone(w,h):
    p = cv.imread('public/kv62/limestone.webp')
    # Match the warm limestone visible in the gaps between the photographs.
    q = cv.resize(p,(w,h),interpolation=cv.INTER_CUBIC)
    return cv.convertScaleAbs(q,alpha=.94)
def projection(index,grid,source,dest,w,h,clip,output,level=155,contrast=.65):
    p = original(index)
    scale = max(p.shape)/grid
    H = cv.getPerspectiveTransform(np.float32(source).reshape(4,2)*scale,
                                   np.float32(dest).reshape(4,2)*[np.float32(w),np.float32(h)])
    q = cv.warpPerspective(p,H,(w,h),flags=cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE)
    # A small feather on the boundaries of a photo, leaving all of its
    # own missing paint intact. No generated shapes, writing or figures.
    m = np.zeros(p.shape[:2],np.uint8)
    cv.fillPoly(m,[np.int32(np.float32(clip).reshape(-1,2)*scale)],255)
    m = cv.warpPerspective(m,H,(w,h))
    m = cv.GaussianBlur(m,(0,0),max(1.25,w*.0015))
    m = cv.cvtColor(m,cv.COLOR_GRAY2BGR)
    q = expose(q,level,contrast)
    cv.add(cv.multiply(q,m,scale=1/255),cv.multiply(output,255-m,scale=1/255),dst=output)

def people():
    w,h,*_=SIZES['kv17/people']
    stone=limestone(w,h)
    out=stone.copy()
    coverage=np.zeros((h,w),np.uint8)

    def fragment(index,grid,source,dest,clip,level,contrast,tint=(1.,1.,1.)):
        photo=original(index)
        scale=max(photo.shape)/grid
        dst=np.float32(dest).reshape(4,2)*np.float32([w,h])
        H=cv.getPerspectiveTransform(np.float32(source).reshape(4,2)*scale,dst)
        # Feather only within the observed footprint. An adjoining photo
        # can cover the cut edge, but an occluding column must never bleed in.
        pts=cv.perspectiveTransform(np.float32(clip).reshape(1,-1,2)*scale,H)[0]
        lo=max(0,int(pts[:,0].min())-2)
        hi=min(w,int(pts[:,0].max())+3)
        H[0]-=H[2]*lo
        q=cv.warpPerspective(photo,H,(hi-lo,h),flags=cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE)
        q=expose(q,level,contrast,tint)
        mask=np.zeros((h,hi-lo),np.uint8)
        cv.fillPoly(mask,[np.int32(pts-[lo,0])],255)
        m=coverage[:,lo:hi]
        distance=cv.distanceTransform(mask,cv.DIST_L2,3)
        weight=np.where(m==0,mask/255.,np.minimum(distance/(.009*w),1))
        weight=np.float32(weight*(2-weight))
        patch=out[:,lo:hi]
        cv.blendLinear(q,patch,weight,1-weight,dst=patch)
        cv.max(mask,m,dst=m)

    # The oblique right-hand wall of 82 starts exactly at the corner of
    # the adjoining offering wall. The missing portions are off-camera.
    fragment(82,1100,[669,267,1079,35,1097,795,674,528],
               [-.009,.354,.358,.366,.358,.676,-.009,.663],
               [669,19,1085,1,1097,797,674,537],162,.68,(.935,1.,1.055))
    # Photo 47 records the same first reclining figure at a much better
    # angle. Use it instead of the oblique sliver in the bottom of 82.
    fragment(47,1000,[0,0,1000,0,1000,750,0,750],
               [-.002,.669,.171,.669,.171,.995,-.002,.995],
               [1,1,999,1,999,749,1,749],166,.55)
    # A further view at right behind Horus shows the forked staffs of
    # the next company. The pointed top right crop excludes a red blur.
    fragment(79,4608,[2690,1935,3455,1916,3455,3354,2740,3364],
               [.638,.047,.845,.048,.845,.991,.638,.991],
               [2690,1935,3278,1920,3299,2090,3455,2198,3455,3354,2740,3364,2736,3140,2715,2680,2707,2515],155,.63)
    # A narrow view between the pillars of 45, towards the entrance.
    fragment(45,3638,[1554,1268,1693,1292,1693,2315,1554,2359],
               [.834,0,.903,0,.903,1,.834,1],
               [1554,1268,1693,1292,1693,2315,1554,2359],155,.63)
    # Between the pillars in 50, retain one continuous fragment across
    # all three registers. Stop before either column occludes the wall.
    fragment(50,1100,[298,389,567,390,567,746,298,745],
               [.35,0,.648,0,.648,1,.35,1],
               [298,389,567,390,567,746,298,745],157,.67)
    # The remaining unphotographed areas are plain stone. Soften only
    # the exposed perimeter of the assembled fragments, never the paint
    # or joints inside the mosaic. Vary the falloff with actual stone grain.
    d=cv.distanceTransform(coverage,cv.DIST_L2,3)
    grain=cv.cvtColor(stone,cv.COLOR_BGR2GRAY)
    blur=cv.resize(cv.resize(grain,(180,95),interpolation=cv.INTER_AREA),(w,h))
    d*=np.clip(1+(np.float32(grain)-blur)/65,.55,1.45)
    weight=np.minimum(d/(w*.025),1)
    weight=weight*weight*(3-2*weight)
    cv.blendLinear(out,stone,weight,1-weight,dst=out)
    save('people',out,(2514,1350),91)

def jackal():
    w,h,*_=SIZES['kv17/jackal']
    out=limestone(w,h)
    # 53 is the left part of the very same face as 111. 126 matched
    # features put the close-up into the wider camera frame.
    q=[774,95,949,90,942,640,776,646]
    unit=[0,0,1,0,1,1,0,1]
    projection(53,1100,q,unit,w,h,[773,95,891,91,886,639,776,646],out,150)
    H=np.array([[3.988645527,-.118152634,-9938.82276],
                [.085958983,3.81416973,-3218.98314],
                [2.546848946e-5,-6.862371227e-5,1.]])
    pts=cv.perspectiveTransform(np.float32(q).reshape(1,4,2)*(3648/1100),H)
    projection(111,3648,pts,unit,w,h,[151,8,2595,8,2636,3635,110,3635],out,150)
    save('jackal',out,(756,2242),91)
def white():
    w,h,*_=SIZES['kv17/white']
    out=limestone(w,h)
    # Source 79 includes only the bottom of the frieze. Do not reuse
    # Hathor's framing from 41 to supply the edges.
    projection(79,850,[118,41,482,25,506,836,99,835],
               [0,.09,1,.09,1,.813,0,.813],w,h,
               [116,1,477,1,510,849,96,849],out,148)
    save('white',out,(684,2028),90)

def back():
    w,h,*_=SIZES['kv17/back']
    spans=[0,round(w*.36),round(w*.68),w]
    def face(i,index,grid,quad):
        return expose(warp(index,grid,quad,(spans[i+1]-spans[i],h)),153,.67)
    # Rear wall at the foot of the descent and the two drawn pillars
    # in Fa. The three adjacent crops are mapped to separate surfaces.
    a=face(0,113,672,[379,1,668,1,668,594,371,592])
    a=cv.transform(a,np.diag([.864,1.,1.1]))
    b=face(1,54,900,[460,142,567,141,560,482,457,493])
    c=face(2,54,900,[701,17,870,32,845,652,688,673])
    save('back',np.hstack([a,b,c]),(780,1586),90)

def stars():
    # A single continuous field. Only the non-textual ceiling ornament
    # is extended. 50 supplies pitch, ray angles and worn pigment texture.
    w,h,*_=SIZES['kv17/stars']
    rand=np.random.default_rng(50)
    tile=warp(50,1100,[152,43,732,43,590,258,270,258],(1024,960))
    q=cv.cvtColor(tile[56:800,100:926],cv.COLOR_BGR2GRAY).astype(np.float32)
    # Adjacent stars in the photographed patch lie about 60 by 45 pixels
    # apart. The patch in the original chamber model covered 1.82 by 1.75 m.
    stepX=w*60/(826*4.26)
    stepY=h*45/(744*4.78)
    def noise(x,y):
        return cv.resize(rand.standard_normal((y,x)).astype(np.float32),(w,h),interpolation=cv.INTER_CUBIC)
    # Change the direction of individual strokes a little, retaining the
    # linked tips of the two upward arms of one star with the next star.
    field=np.zeros((h,w),np.uint8)
    for i in range(-1,round(w/stepX)+2):
        for j in range(-1,round(h/stepY)+2):
            x=(i+.5)*stepX+np.sin(j*.37+i*.6)*1.6+rand.normal()
            y=(j+.4+.5*(i%2))*stepY+np.cos(i*.22+j*.4)*2+rand.normal()
            for u,v in [(-.45,0),(-.15,-.49),(.44,-.46),(.44,.43),(-.14,.49)]:
                dx=u*stepX+rand.normal(0,1.35)
                dy=v*stepY+rand.normal(0,1.23)
                line=np.float32([(x,y),(x+.5*dx+rand.normal(0,.71),y+.5*dy+rand.normal(0,.71)),(x+dx,y+dy)])
                cv.polylines(field,[np.int32(line*16)],False,int(rand.uniform(137,231)),int(rand.choice([1,2,2,2])),cv.LINE_AA,4)
    # Photographic grain and slowly varying wear. No hard tile boundaries.
    detail=q-cv.GaussianBlur(q,(0,0),1.3)
    texture=cv.resize(detail,(w,h),interpolation=cv.INTER_CUBIC)
    grit=noise(w,h)*3+noise(650,600)*4+np.clip(texture*.43,-9,17)
    mottle=noise(22,19)*.20+noise(8,7)*.16+noise(93,100)*.13
    pigment=cv.GaussianBlur(field,(3,3),.56).astype(np.float32)/213
    colour=8+grit+9*mottle+pigment*(51+25*mottle+grit*2)
    pic=np.clip(colour[:,:,None]+np.float32([2,0,1]),0,170).astype(np.uint8)
    save('stars',pic,(1280,1152),94)

def rebuild(key):
    index,grid,points,preview,level,contrast={
        'stair':(86,1020,[245,143,732,143,732,594,245,594],(842,780),127,.35),
        'staff':(46,1060,[372,83,496,2,494,792,367,713],(584,1780),151,.62),
        'sun':(46,1060,[743,178,895,134,895,652,743,617],(568,1731),153,.61),
        'barque':(108,1000,[68,7,923,12,953,710,5,708],(1436,1077),156,.61),
        'unfinished':(54,540,[25,97,252,104,252,246,29,266],(1232,924),154,.64)
    }[key]
    w,h,*_=SIZES['kv17/'+key]
    a=warp(index,grid,points,(w,h))
    save(key, expose(a,level,contrast),preview)

if __name__ == '__main__':
    if '--fetch' in sys.argv:
        fetch_originals()
        sys.argv.remove('--fetch')
    from zoom_sources import seti
    choices=list(REGISTERED) if '--registered' in sys.argv else sys.argv[1:]
    for name in choices or seti:
        if name=='measures':
            measures()
        elif name=='stars':
            stars()
        elif name in ('people','back','white','jackal'):
            {'people':people,'back':back,'white':white,'jackal':jackal}[name]()
        else:
            rebuild(name)
