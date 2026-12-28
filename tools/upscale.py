"""Build registered, padded close-up tiles for the WebGL tour.

The original photograph, when available, supplies spatial information.
The existing UV plate supplies local colour and framing. See README for
input layout. SPAN is only used on photographic textures, never data maps.
"""
import hashlib
import json
import math
import sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

import cv2 as cv
import numpy as np
import spandrel
import torch
import torch.nn.functional as F

cv.setNumThreads(5)
ROOT = Path('public/close')
CROPS = json.loads(Path('tools/rectangles.json').read_text())
WEIGHTS = Path('work/sr/2xNomosUni_span_multijpg.safetensors')
if hashlib.sha256(WEIGHTS.read_bytes()).hexdigest() != 'bee2a9c082f2b8f6e7f5db504b36593c24a1a959511f587114c399ca58b9c92c':
    raise ValueError('Unexpected model file')
DEVICE = 'mps' if torch.backends.mps.is_available() else ('cuda' if torch.cuda.is_available() else 'cpu')
DTYPE = torch.float32 if DEVICE == 'cpu' else torch.float16
MODEL = spandrel.ModelLoader().load_from_file(str(WEIGHTS)).eval().to(device=DEVICE, dtype=DTYPE)
STEP, BORDER = 704, 32
MAX_TILE, PAD = 1408, 12
POOL = ThreadPoolExecutor(5)


def original(room, index):
    filename = Path('work', room, 'full'+str(index)+('' if room=='kv62' else '.jpg'))
    if not filename.exists():
        filename = filename.with_name('big'+str(index)+'.jpg')
    photo = cv.imread(str(filename))
    if photo is None:
        raise FileNotFoundError(filename)
    return photo


def warp(room, spec, w, h):
    index, scale, corners, *crop = spec
    photo = original(room, index)
    factor = max(photo.shape)/scale if scale else 1
    quad = np.float32(corners).reshape(4,2)*factor
    if crop:
        x,y,r,b,s,t = crop[0]
        quad = cv.perspectiveTransform(np.float32([[[x,y],[r,y],[r,b],[x,b]]]),
            cv.getPerspectiveTransform(np.float32([[0,0],[s,0],[s,t],[0,t]]),quad))[0]
    # The same UV endpoints as the room authoring pass.
    dst = np.float32([[0,0],[w-1,0],[w-1,h-1],[0,h-1]])
    transform = cv.getPerspectiveTransform(quad,dst)
    return cv.warpPerspective(photo,transform,(w,h),flags=cv.INTER_CUBIC,borderMode=cv.BORDER_REPLICATE)


def tone_match(photo, base):
    # Match slow changes of white balance and exposure. Do not copy the
    # compression artefacts or the painted edges of the low-resolution image.
    h,w=photo.shape[:2]
    def mean(img):
        tiny=cv.resize(img,(max(w//20,4),max(h//20,4)),interpolation=cv.INTER_AREA)
        return cv.GaussianBlur(tiny.astype(np.float32),(0,0),1.5)
    ratio = np.clip((mean(base)+14)/(mean(photo)+14),.35,2.8)
    balanced=(photo.astype(np.float32)+14)*cv.resize(ratio,(w,h),interpolation=cv.INTER_CUBIC)-14
    return np.clip(balanced,0,255).astype(np.uint8)


def align(key, base):
    h,w=base.shape[:2]
    room,name=key.split('/')
    # Nominal scale at the input of the 2x network. Reserve most of the
    # sample budget for broad walls and detailed painted ceilings.
    factor=1.55
    if room=='kv9':
        factor=2.1
        if name in ['boats','rites','passage','columns','guardians','amduat','spell','words','sun-disc','crossing','g-sky','h-sky','frontal']:
            factor=3.1
        if name in ['cedar','planks','coils','cobra','osiris','vulture','nut','gates','caverns']:
            factor=1.65
        if name=='boats': factor=4.4
    if key in ['kv62/east','kv62/west','kv17/offering']: factor=1.85
    if name in ['floor','limestone','wood','rock']:factor=1.1
    if key=="kv9/rock":factor=2.4
    W,H=round(w*factor),round(h*factor)
    if key.startswith('kv9/upper-'):
        image=cv.imread(str(Path('work/upper/hi')/(name+'.png')))
        if image is None:raise FileNotFoundError(key)
        H,W=image.shape[:2]
    elif key in CROPS:
        image=warp(room,CROPS[key],W,H)
        if key=='kv9/planks':
            image=cv.addWeighted(image,1,cv.GaussianBlur(image,(0,0),25),-1,104)
    elif key=='kv9/caverns':
        if __package__:
            from .caverns import registered_caverns
        else:
            from caverns import registered_caverns
        image=registered_caverns(W,H)
    else:
        image=cv.resize(base,(W,H),interpolation=cv.INTER_CUBIC)
    calibrated=tone_match(image,base)
    def gray(a):
        return cv.GaussianBlur(cv.cvtColor(cv.resize(a,(270,270),interpolation=cv.INTER_AREA),cv.COLOR_BGR2GRAY),(0,0),1.25)
    registration=np.corrcoef(gray(calibrated).flatten(),gray(base).flatten())[0,1]
    if registration<.80:
        raise ValueError(f'{key} registration failed ({registration:.3f})')
    # Suppress low-amplitude JPEG grit without smoothing across dark ink.
    smooth=cv.bilateralFilter(calibrated,5,26,2)
    return cv.addWeighted(smooth,.78,calibrated,.22,0),registration


@torch.inference_mode()
def enhance(photo, model=MODEL, fidelity=False):
    height,width=photo.shape[:2]
    img=torch.from_numpy(cv.cvtColor(photo,cv.COLOR_BGR2RGB))
    result=torch.empty((height*2,width*2,3),dtype=torch.uint8)
    for y in range(0,height,STEP):
        for x in range(0,width,STEP):
            top,left=max(0,y-BORDER),max(0,x-BORDER)
            patch=img[top:y+STEP+BORDER,left:x+STEP+BORDER]
            p=patch.permute(2,0,1)[None].contiguous().to(DEVICE,DTYPE)/255
            prediction=model(p).float()
            base=F.interpolate(p.float(),scale_factor=2,mode='bicubic',align_corners=False)
            # Limit the network to a small residual in the original colour space.
            if fidelity:
                # Measure back against the aligned source grid. Project the
                # low-frequency residual out of the model's contribution,
                # then enforce a maximum change of nine code values.
                residual=.40*(prediction-base).clamp(-.088,.088)
                for _ in range(2):
                    error=F.avg_pool2d(residual,2)
                    residual-=F.interpolate(error,scale_factor=2,mode='bicubic',align_corners=False)
                mixed=base+residual.clamp(-.035,.035)
            else:
                mixed=base+.68*(prediction-base).clamp(-.088,.088)
            i,j=2*(y-top),2*(x-left)
            pixels=mixed[0,:,i:i+STEP*2,j:j+STEP*2].permute(1,2,0)
            result[2*y:2*(y+STEP),2*x:2*(x+STEP)]=(pixels.clamp(0,1)*255).round().byte().cpu()
    return cv.cvtColor(result.numpy(),cv.COLOR_RGB2BGR)


def encode(path,block):
    if not cv.imwrite(str(path),block,[cv.IMWRITE_WEBP_QUALITY,90]):
        raise OSError(path)
    return path.stat().st_size


def bake(key):
    base=cv.imread('public/'+key+'.webp')
    image,registration=align(key,base)
    return write_pages(key,enhance(image),registration)


def write_pages(key,hi,registration,root=ROOT):
    directory=root/key
    directory.mkdir(parents=True,exist_ok=True)
    h,w=hi.shape[:2]
    cols,rows=math.ceil(w/MAX_TILE),math.ceil(h/MAX_TILE)
    a,b=math.ceil(w/cols),math.ceil(h/rows)
    # Constant tile dimensions within a plate. Padding gives the GPU valid
    # neighbours across tile edges and through the useful mip levels.
    padded=cv.copyMakeBorder(hi,PAD,PAD+b*rows-h,PAD,PAD+a*cols-w,cv.BORDER_REPLICATE)
    jobs=[]
    for j in range(rows):
        for i in range(cols):
            block=padded[j*b:(j+1)*b+PAD*2,i*a:(i+1)*a+PAD*2]
            jobs.append(POOL.submit(encode,directory/f'{j*cols+i}.webp',block))
    size=sum(job.result() for job in jobs)
    record=[w,h,a,b]
    print(key,record,f'{registration:.3f}',size,flush=True)
    return record


if __name__=='__main__':
    path=Path('src/detail.json')
    manifest=json.loads(path.read_text()) if path.is_file() else {}
    plates=[str(p.relative_to('public').with_suffix('')) for p in sorted(Path('public').glob('kv*/*.webp'))
            if p.stem not in ('thumb','front','end') and str(p)!='public/kv62/rock.webp']
    from zoom_sources import seti, frames
    # Their earlier generic crops no longer correspond to the geometry.
    specialised=set(frames).union('kv17/'+k for k in seti)
    order=['kv9/king','kv17/nephthys']
    force='--force' in sys.argv
    selected=set(sys.argv[1:])-{'--force'}
    if selected.difference(plates):raise ValueError(f'Unknown keys: {selected.difference(plates)}')
    if selected & specialised:
        raise ValueError(f'Use kv17-plates.py or deep_zoom.py for {selected & specialised}')
    failures=[]
    for key in dict.fromkeys(order+plates):
        if key in specialised or (selected and key not in selected):continue
        if not force and not selected and len(manifest.get(key,[]))==4:
            w,h,a,b=manifest[key]
            if all((ROOT/key/f'{i}.webp').exists() for i in range(math.ceil(w/a)*math.ceil(h/b))):continue
        try:
            manifest[key]=bake(key)
            path.write_text(json.dumps(dict(sorted(manifest.items())),indent=None)+'\n')
        except Exception as error:
            failures.append(key)
            print('ERROR',key,error,flush=True)
    if failures:raise RuntimeError(failures)
