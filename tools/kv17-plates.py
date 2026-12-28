"""Produce Seti's corrected wall plates and inspection tiles without model synthesis.
From the repository root run python tools/kv17-plates.py --fetch.
Requires NumPy and OpenCV. Omit --fetch to use local original photographs.
Only public/kv17, public/close/kv17 and work/kv17/new-detail.json are written.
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
SIZES = {**json.loads(Path('src/detail.json').read_text()), **ADD}
# Original Wikimedia Commons files. Download these only on request.
SOURCES = {42: 'https://upload.wikimedia.org/wikipedia/commons/a/a9/KV17%2C_the_tomb_of_Pharaoh_Seti_I_of_the_Nineteenth_Dynasty%2C_Pillared_chamber_F%2C_southeast_wall_decorated_with_the_scenes_from_the_Book_of_Gates%2C_Valley_of_the_Kings%2C_Egypt_%2849845805158%29.jpg',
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
    for index, url in SOURCES.items():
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
    photo = cv.imread(str(SRC / f'full{index}.jpg'))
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

def jackal():
    w,h,*_ = SIZES['kv17/jackal']
    p = warp(53,1100,[774,95,895,90,888,640,776,646],(w,h))
    top,bottom=round(h*.225),round(h*.813)
    p[top:bottom]=warp(111,540,[18,4,391,4,399,498,19,498],(w,bottom-top))
    save('jackal', expose(p,150,.61), (756,2242))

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
    (SRC/'new-detail.json').write_text(json.dumps(ADD)+'\n')
    for name in sys.argv[1:] or ['stair','barque','staff','sun','jackal','unfinished','measures']:
        if name=='measures':
            measures()
        elif name=='jackal':
            jackal()
        else:
            rebuild(name)
