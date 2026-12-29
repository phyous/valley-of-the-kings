"""Measure the spread of strong edges on every WebP texture, along both axes.
Run from the project root. Produces CSV, never rewrites an input. The spread
is a relative proxy for softness, not a measure of archaeological accuracy.
"""
import csv
import sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import cv2 as cv
import numpy as np

cv.setNumThreads(1)


def axis(y):
    # Thin cross sections through the strongest transitions. Estimate the
    # width from contrast over 12 pixels / peak slope, rejecting texture
    # reversals and almost-flat plaster where compression dominates.
    a = y[::6].astype(np.float32)
    g = np.abs(a[:, 2:] - a[:, :-2])
    peaks = g[:, 5:-5]
    change = np.abs(a[:, 12:] - a[:, :-12])
    ok = (peaks > 10) & (change > 30) & (peaks >= g[:, 4:-6]) & (peaks > g[:, 6:-4])
    if np.count_nonzero(ok) < 20:
        return ''
    return round(float(np.median(2 * change[ok] / peaks[ok])), 3)


def measure(path):
    data = cv.imread(str(path), cv.IMREAD_GRAYSCALE)
    if data is None:
        raise ValueError(path)
    key = str(path.relative_to('public').with_suffix(''))
    h, w = data.shape
    role = 'base'
    if key.startswith('close/'):
        role = 'half' if path.stem.startswith('m') else 'fine'
        key = str(path.parent.relative_to('public/close'))
        data = data[12:-12, 12:-12]
    elif key.startswith(('grounds/', 'valley/start/')) or 'thumb' in key:
        role = 'field/preview'
    return key, role, path.name, w, h, path.stat().st_size, axis(data), axis(data.T)


if __name__ == '__main__':
    writer = csv.writer(sys.stdout)
    writer.writerow(('surface','level','file','width','height','bytes','spread_x','spread_y'))
    with ThreadPoolExecutor(6) as pool:
        writer.writerows(pool.map(measure, sorted(Path('public').rglob('*.webp'))))
