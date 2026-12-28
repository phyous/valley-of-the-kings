"""Rectify the two Chamber E photographs onto one plane at any zoom level.

Run from the repository root with the originals in work/kv9. Source corners
are measured with the photograph's longest dimension equal to 900. Each
photo extends outside the final frame, so its unused corners can lie outside
the original. Both photos cover the entire blend from x=.545 to .61.
"""
from pathlib import Path
import cv2 as cv
import numpy as np


def registered_caverns(width, height):
    # Estimate from 1,403 SIFT inliers across the overlapping parts of 52
    # and 53, then project both photographs into the same four wall corners.
    corners = {
        52: [[86, 88], [1018.259, 66.852], [1164.738, 610.526], [11, 625]],
        53: [[-158.467, 100.240], [798, 96], [887, 669], [-336.255, 662.020]],
    }
    frame = np.float32([[0,0], [width-1,0], [width-1,height-1], [0,height-1]])
    def project(n):
        path = Path('work/kv9') / f'full{n}.jpg'
        image = cv.imread(str(path))
        if image is None:
            raise FileNotFoundError(path)
        src = np.float32(corners[n]) * (max(image.shape) / 900)
        return cv.warpPerspective(image, cv.getPerspectiveTransform(src, frame),
                                  (width, height), flags=cv.INTER_LANCZOS4)

    a, b = project(52), project(53)
    x, end = round(.545 * width), round(.61 * width)
    # The second shot is darker. Match the broad lighting in the common
    # strip while keeping the lines and the original pigment from each shot.
    def light(photo):
        strip = cv.resize(photo[:, x:end], (1, 32), interpolation=cv.INTER_AREA)
        return cv.GaussianBlur(strip.astype(np.float32), (1, 9), 2)
    ratio = (light(a) + 8) / (light(b) + 8)
    gain = cv.resize(ratio, (1, height)) * .94 + .06
    right = np.clip(b[:, x:].astype(np.float32) * gain, 0, 255)
    t = np.linspace(0, 1, end-x, dtype=np.float32)[None, :, None]
    alpha = t * t * (3 - 2 * t)
    right[:, :end-x] = a[:, x:end] * (1-alpha) + right[:, :end-x] * alpha
    a[:, x:] = right
    return a


if __name__ == '__main__':
    image = registered_caverns(2212, 1340)
    mean = cv.resize(image, (1, 1), interpolation=cv.INTER_AREA).astype(np.float32)
    balanced = image * (np.float32([149, 176, 194]) / mean)
    balanced = (balanced - 178) * 1.10 + 178
    detail = balanced - cv.GaussianBlur(balanced, (0, 0), 1.3)
    image = np.clip(balanced + .18 * detail, 0, 255).astype(np.uint8)
    if not cv.imwrite('public/kv9/caverns.webp', image, [cv.IMWRITE_WEBP_QUALITY, 86]):
        raise OSError('Could not save the Chamber E plate')
