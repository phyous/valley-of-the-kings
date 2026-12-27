"""Make the seven object views from the original files in tools/originals.json."""
from pathlib import Path
import cv2 as cv
from upscale import enhance

files = dict(isis='fullS', threshold='find46.jpg', anubis='find47.jpg',
             coffin='find62.jpg', shrines='find34.jpg', throne='find20.jpg',
             antechamber='find9.jpg')
out = Path('public/objects')
out.mkdir(exist_ok=True)
for key, src in files.items():
    photo = cv.imread('work/kv62/'+src)
    h, w = photo.shape[:2]
    # Prefer original camera pixels. Only three of the records require SR.
    if max(h,w) > 3200:
        ratio = 3200/max(h,w)
        photo = cv.resize(photo, (round(w*ratio), round(h*ratio)), interpolation=cv.INTER_AREA)
    elif max(h,w) < 2000:
        photo = enhance(photo)
    path = out / ('kv62-' + key + '.webp')
    if not cv.imwrite(str(path), photo, [cv.IMWRITE_WEBP_QUALITY, 93]):
        raise OSError(path)
    print(key, photo.shape, path.stat().st_size)
