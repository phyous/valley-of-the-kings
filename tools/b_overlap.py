"""Measure entrance registration in the original photographs.

Run work/ext-venv/bin/python tools/b_overlap.py after staging the camera files.
Use separate patch centres from the calibration pass. These overlapping samples
measure agreement between cameras, not independent archaeological distances.
"""
import json
from pathlib import Path

import cv2 as cv
import numpy as np

import survey_b as b
from b_entrance import station


def cameras():
    ppm = 500
    s = np.arange(6*ppm, 12*ppm, dtype=np.float32)[None, :] / ppm
    d = np.arange(round(b.H*ppm), dtype=np.float32)[:, None] / ppm
    gradients = {}
    for key, i in [('before',243), ('after',243), (176,176), (198,198)]:
        original = cv.imread(f'work/kv9/full{i}.jpg')
        if original is None:
            raise FileNotFoundError(f'work/kv9/full{i}.jpg')
        x,y = b.north(i, s, d, registered=key != 'before')
        im,edge = b.resample(original,x,y)
        # Compare horizontal outlines independently of light direction.
        gray = cv.cvtColor(im, cv.COLOR_BGR2GRAY).astype(np.float32)
        smooth = cv.GaussianBlur(gray, (0,0), 6, sigmaY=3)
        gradients[key] = np.abs(cv.Sobel(smooth, -1, 0, 1))
        gradients[key][edge < 35] = 0
    return gradients


def match(image, patch, x, y):
    block = image[y-119:y+119, x-392:x+392]
    _,score,_,pt = cv.minMaxLoc(cv.matchTemplate(block, patch, cv.TM_CCOEFF_NORMED))
    return (abs(300-pt[0])*2, abs(15-pt[1])*2, score)


def compare(gradients, ref, start, end):
    pairs = []
    for s in np.arange(start,end,.17):
        x = round(500*(s-6))
        for d in np.arange(.32,2.68,.37):
            y = round(500*d)
            patch = gradients[ref][y-104:y+104,x-92:x+92]
            if np.count_nonzero(patch) < patch.size*.97:
                continue
            before = match(gradients['before'], patch, x, y)
            # Select the reliable matches once, using only the old camera.
            if before[2] >= .30:
                pairs.append((before, match(gradients['after'], patch, x, y)))
    if not pairs:
        raise ValueError(f'No reliable correspondence with camera {ref}')
    values = np.float32(pairs)
    summary = {'patchCount':len(values)}
    for j, name in enumerate(['before','after']):
        subset = values[:,j]
        summary[name] = {
            'medianHorizontalMm': float(np.median(subset[:,0])),
            'p75HorizontalMm': float(np.percentile(subset[:,0],75)),
            'medianVerticalMm': float(np.median(subset[:,1])),
            'medianCorrelation': round(float(np.median(subset[:,2])),3)
        }
    return summary


def check():
    images = cameras()
    stations = np.linspace(0,b.L,15001)[None,:]
    projected = station(stations,np.linspace(0,b.H,101)[:,None],b.L)
    slope = (np.diff(projected,axis=1)/np.diff(stations)).min()
    drift = np.max(abs(projected[:,[0,-1]]-stations[:,[0,-1]]))
    if slope <= 0 or drift > 1e-6:
        raise ValueError('Entrance mapping folds over itself or moves a jamb')
    return {
        'method': ('Camera 243 against 176 and 198 at 500 px/m. Compare absolute '
                   'vertical gradients in offset 368 x 416 mm patches. Search ±600 mm '
                   'horizontally and ±30 mm vertically. Keep all patches with original '
                   'normalized correlation ≥ 0.30. Values describe registration in '
                   'the model. They do not establish survey distances or optical resolution.'),
        'comparisons': {
            '176':compare(images,176,7.62,9.92),
            '198':compare(images,198,9.6,10.81)
        },
        'jambDriftMm':float(drift*1000), 'minStationSlope':round(float(slope),4)
    }


if __name__ == '__main__':
    result = check()
    dest = Path('work/coverage/b.json')
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(result,indent=2)+'\n')
    print(dest, result)
