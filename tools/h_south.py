"""Corridor H south elevation, with all sources aligned to the same registers."""

from pathlib import Path
import cv2 as cv
import numpy as np

# Transforms from source photographs scaled to 900px on the long axis.
# 215 is the whole wall, 222 from within the corridor supplies about two
# thirds, 227 covers the lower middle register. Matches from COLMAP,
# refined in the rectified canvas by normalized patch correspondence.
MAPS = np.float64(
    [
        [
            [3.627369028963, 0.011161135474, -871.89674207246],
            [-1.740176717346, 1.402085240833, 250.794268503842],
            [-0.001918288461, -4.226524e-05, 1.0],
        ],
        [
            [0.05098500888, -0.017198990613, 234.879167247929],
            [-0.574564556009, 0.43191141303, 99.745627202375],
            [-0.000862119239, -3.63788e-07, 0.400101027494],
        ],
        [
            [0.301950473493, -0.074975075856, 229.56565751176],
            [0.035539381897, 0.296137008987, 258.796431329349],
            [4.494064e-05, -6.2295661e-05, 0.500471875301],
        ],
    ]
)
W, H = 4608, 2240


def render(i, transform):
    path = Path(f"work/kv9/full{i}.jpg")
    if not path.exists():
        path = Path(f"work/multiview/originals/full{i}.jpg")
    a = cv.imread(str(path))
    source_to_wall = transform @ np.diag([900 / max(a.shape)] * 2 + [1])
    b = cv.warpPerspective(a, source_to_wall, (W, H), flags=cv.INTER_LANCZOS4)
    mask = np.zeros(a.shape[:2], np.uint8)
    mask[14:-14, 14:-14] = 1
    valid = cv.warpPerspective(mask, source_to_wall, (W, H), flags=cv.INTER_NEAREST)

    # Bring low-frequency cast and illumination into the same range before joining.
    def smooth(x):
        small = cv.resize(x, (96, 44), interpolation=cv.INTER_AREA)
        return cv.GaussianBlur(np.float32(small), (0, 0), 6.0)

    low = smooth(b * valid[:, :, None]) / np.maximum(smooth(np.float32(valid))[:, :, None], 0.02)
    gain = np.float32([144, 172, 191]) / np.maximum(low, 50)
    correction = cv.resize(gain, (W, H), interpolation=cv.INTER_CUBIC)
    image = np.clip((b * correction - 165) * 1.065 + 165, 0, 255)
    return image, valid


def southern_wall():
    # Respect the descending ramp. Crop just above the visitor rail in
    # 215 on the near side, and 222 on the far side.
    to_frame = cv.getPerspectiveTransform(
        np.float32([[0, 0], [2000, -55], [2000, 997], [0, 843]]),
        np.float32([[0, 0], [W, 0], [W, H], [0, H]]),
    )
    plates = zip([215, 222, 227], MAPS)
    for i, transform in plates:
        a, valid = render(i, to_frame @ transform)
        if i == 215:
            assert valid.all()
            wall = a
        else:
            distance = cv.distanceTransform(valid, cv.DIST_L2, 3)
            alpha = np.minimum(distance / (140 if i == 222 else 340), 1)[:, :, None]
            alpha = alpha**2 * (3 - 2 * alpha)
            if i == 227:
                # This close-up includes sharper camera grain and stronger shadows than
                # the two overview photographs. Use its incisions while retaining the
                # panorama illumination.
                a = cv.GaussianBlur(a, (0, 0), 1.1)
                a = (
                    wall
                    + 0.66 * (a - cv.GaussianBlur(a, (0, 0), 12))
                    - 0.88 * (wall - cv.GaussianBlur(wall, (0, 0), 12))
                )
            wall += alpha * (a - wall)
    wall = np.uint8(np.clip(wall + 0.5, 0, 255))
    from survey_h import complete
    return complete(wall,'south')
