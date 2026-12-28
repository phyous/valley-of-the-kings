"""Check actual decoded pixel registration, including the shared WebP gutters.
Run from the checkout with Python, numpy and opencv-python-headless.
"""
import json
from concurrent.futures import ThreadPoolExecutor
from math import ceil
from pathlib import Path

import cv2 as cv
import numpy as np

cv.setNumThreads(1)
root = Path("public")
pad = 12


def read(path):
    im = cv.imread(str(path), cv.IMREAD_GRAYSCALE)
    if im is None:
        raise FileNotFoundError(path)
    return im


def sample(image):
    # Compare structures at a common scale. Preserve the phase of the
    # glyphs while ignoring differences in sharpness and compression.
    return cv.GaussianBlur(cv.resize(image, (384, 384), interpolation=cv.INTER_AREA),
                           (0, 0), 1.1).astype(np.float32)


def check(item):
    key, (w, h, tw, th) = item
    base = sample(read(root / (key + ".webp")))
    results = []
    for scale, prefix in [(1, ""), (2, "m")]:
        if scale == 2 and ceil(w / tw)*ceil(h / th) <= 8:
            continue
        width, height = ceil(w / scale), ceil(h / scale)
        cols, rows = ceil(width / tw), ceil(height / th)
        image = np.empty((th*rows, tw*cols), dtype=np.uint8)
        joints, top = [], {}
        for j in range(rows):
            for i in range(cols):
                path = root / "close" / key / f"{prefix}{j*cols+i}.webp"
                tile = read(path)
                assert tile.shape == (th+2*pad, tw+2*pad), path
                image[j*th:(j+1)*th, i*tw:(i+1)*tw] = tile[pad:-pad, pad:-pad]
                if i:
                    joints.append(cv.mean(cv.absdiff(left, tile[:, :2*pad]))[0])
                if j:
                    joints.append(cv.mean(cv.absdiff(top[i], tile[:2*pad]))[0])
                left = tile[:, -2*pad:].copy()
                top[i] = tile[-2*pad:].copy()
        assembled = sample(image[:height, :width])
        correlation = np.corrcoef(assembled.ravel(), base.ravel())[0, 1]
        results.append((key + ("/half" if prefix else ""), cols*rows, len(joints),
                        max(joints, default=0), correlation, np.mean(cv.absdiff(assembled, base))))
    return results


plates = json.loads(Path("src/detail.json").read_text())
with ThreadPoolExecutor(4) as pool:
    stats = [row for group in pool.map(check, plates.items()) for row in group]
for name, count, seams, worst, corr, error in stats:
    print(f"{name:32s} {count:2d} tiles {seams:2d} joins  worst gutter {worst:5.2f}  corr {corr:.4f}  MAE {error:5.2f}")
print(len(plates), "plates,", sum(s[1] for s in stats), "tiles,", sum(s[2] for s in stats), "joins")
failures = [name for name, _, _, worst, corr, error in stats
            if not (worst < 6 and corr >= .8 and error <= 14)]
if failures:
    raise SystemExit(f"Check registration for {failures}")
