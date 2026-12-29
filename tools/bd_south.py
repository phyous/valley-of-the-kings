"""Registered south wall plates. Units are pixels in 900px long-edge upright previews.
Run from the repository root. Supply full-size originals at work/kv9/fullNNN.jpg.
Each wall is registered, balanced and resized before it is cut for streaming.
The u coordinates at the cuts correspond to the z boundaries in the layouts.
"""

from pathlib import Path
import cv2 as cv
import numpy as np


def mat(a, b):
    return cv.getPerspectiveTransform(np.float32(a).reshape(4, 2), np.float32(b).reshape(4, 2))


UNIT = [[0, 0], [1, 0], [1, 1], [0, 1]]


def ramp(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def photo(i):
    path = Path("work/kv9") / f"full{i}.jpg"
    if not path.exists():
        # Existing local copies from the camera registration survey.
        base = {296: "work/multiview/originals", 20: "work/v8/ceiling62", 23: "work/v8/ceiling62"}.get(
            i, "work/kv9"
        )
        path = Path(base) / path.name
    a = cv.imread(str(path))
    if a is None:
        raise FileNotFoundError(path)
    return a


def grade(a):
    # One colour pass over the full plane. A low frequency field handles
    # camera lighting differences without altering the signs.
    w, h = a.shape[1], a.shape[0]
    small = cv.resize(a, (112, 40), interpolation=cv.INTER_AREA).astype("float32")
    low = cv.GaussianBlur(small, (0, 0), 5)
    mean = small.mean((0, 1))
    corr = np.float32([144, 172, 191]) / (0.60 * low + 0.40 * mean)
    gain = cv.resize(corr, (w, h), interpolation=cv.INTER_CUBIC)
    return np.uint8(np.clip((a * gain - 165) * 1.08 + 165, 0, 255))


def divider(p, w, h):
    # Photo 20 covers a triangular gap in the upper half of the divider.
    # It is blurred by camera motion. A second oblique view in 142 has
    # sharper incisions, registered via 4529 matching luminance patches.
    # Retain the colour and broad illumination of 20.
    fit = np.float64(
        [
            [3.27872337005, -0.02315022043, -1091.6385259344],
            [-0.64402861096, 0.67383325248, 49.179890057],
            [-0.00232463534, 0.00009521360, 0.98167771046],
        ]
    )
    scale = np.float64([[w, 0, -0.5], [0, h, -0.5], [0, 0, 1]])
    f = cv.cvtColor(photo(142), cv.COLOR_BGR2GRAY)
    matrix = scale @ D_RIGHT @ fit @ np.diag([900 / max(f.shape)] * 2 + [1.0])
    corners = np.float32([[[0, 0], [p.shape[1], 0], [p.shape[1], h], [0, h]]])
    footprint = cv.perspectiveTransform(corners, np.linalg.inv(matrix))
    if np.any(footprint < 4) or np.any(footprint >= np.float32(f.shape[::-1]) - 4):
        raise ValueError("Divider exceeds photo 142")
    piece = np.float32(cv.warpPerspective(f, matrix, p.shape[1::-1], flags=cv.INTER_LANCZOS4))

    def fine(a):
        return a - cv.GaussianBlur(a, (0, 0), 0.011 * h)

    local = np.float32(cv.cvtColor(p, cv.COLOR_BGR2GRAY))
    # 142 resolves narrow horizontal rules and 20 contributes verticals.
    horizontal = local - cv.GaussianBlur(local, (0, 0), 0.009 * h, sigmaY=0.0009 * h)
    # The same register in 142 runs darker at the edge of the snake.
    median = cv.GaussianBlur(piece, (0, 0), 0.013 * h)
    offset = np.clip((median - 168) * 0.24, -8, 8)
    delta = 0.26 * fine(piece) + 0.53 * horizontal + offset
    return np.clip(p + np.clip(delta, -29, 29)[:, :, None] - np.float32([7, 6, 4]), 0, 255)


def layer(output, index, M, weight, warp=None):
    # Draw only the required columns and reject samples outside the camera frame.
    xs = np.flatnonzero(np.any(weight > 0, axis=0))
    x0, x1 = xs[0], xs[-1] + 1
    f = photo(index)
    inv = np.float32(np.linalg.inv(M))
    u = (np.arange(x0, x1, dtype=np.float32)[None, :] + 0.5) / output.shape[1]
    v = (np.arange(output.shape[0], dtype=np.float32)[:, None] + 0.5) / output.shape[0]
    if warp is not None:
        u, v = warp(u, v)
    a, b, c = inv
    r = (max(f.shape) / 900) / (c[0] * u + c[1] * v + c[2])
    x = (a[0] * u + a[1] * v + a[2]) * r
    y = (b[0] * u + b[1] * v + b[2]) * r
    valid = (x >= 4) & (x <= f.shape[1] - 5) & (y >= 4) & (y <= f.shape[0] - 5)
    alpha = weight[:, x0:x1]
    if np.any((~valid) & (alpha > 0)):
        raise ValueError(f"The projection of {index} crosses the source photograph's boundary")
    # Camera space boost before perspective magnification.
    grey = np.float32(cv.cvtColor(f, cv.COLOR_BGR2GRAY))
    delta = (grey - cv.GaussianBlur(grey, (7, 3), 1.12, sigmaY=0.55)) * 0.53
    f = np.uint8(np.clip(f + np.clip(delta, -14, 14)[:, :, None] + 0.5, 0, 255))
    p = cv.remap(f, x, y, cv.INTER_LANCZOS4)
    # Neutralise each view's broad cast before blending.
    median = np.median(p[::10, ::10][alpha[::10, ::10] > 0.35], axis=0)
    gain = np.float32([144, 172, 191] / median)
    if index == 20:
        p = divider(p, output.shape[1], output.shape[0])
    output[:, x0:x1] += p * gain * alpha[:, :, None]


# 176 and 243 look in opposite directions. Common plane from corresponding
# patches in a perspective-removed image pair (1,297 inliers). 209 carries
# the wall up to the door, registered to 243 using 72 SIFT correspondences
# and 962 locally matched patches. Region on 232 belongs in C, not B.
BP = {
    176: [[1.94145567, 0, -3.88291135], [-0.959035675, 0.986178194, 106.45296], [-0.00235931128, 0, 1]],
    243: [
        [-7.12230147, -0.079624794, 3951.81491],
        [-1.19183919, -0.987531005, 836.755557],
        [-0.00193217169, 0.0000316335046, 0.781176749],
    ],
    209: [
        [-2.40246107, 0.0985388463, 1753.13030],
        [-0.935022341, 0.843978484, 141.268126],
        [-0.00185827431, 0.00000349488769, 0.795084292],
    ],
}
BF = mat([32, 49, 2900, 45, 2980, 716, 32, 649], UNIT)


def b_maps(u, v):
    # Ease the top of the common plane inside the camera footprints at both
    # ends. The central loss and the baseline of the figures are continuous.
    return u, v + (0.092 * ramp((0.115 - u) / 0.115) + 0.138 * ramp((u - 0.35) / 0.4)) * (1 - v) ** 1.7


def b_south(w, h):
    u = (np.arange(w, dtype=np.float32)[None, :] + 0.5) / w
    v = (np.arange(h, dtype=np.float32)[:, None] + 0.5) / h
    # At the overlap, the view up the passage covers a triangular field.
    # Above it the first camera still includes the topmost columns.
    v = b_maps(u, v)[1]
    to3 = ramp((u - 0.79) / 0.058) * ramp((v + 1.65 * (u - 0.90) - 0.003) / 0.018)
    to2 = ramp((u - 0.426) / 0.056) * ramp((v - 0.007 - 1.61 * (u - 0.695)) / 0.016)
    weights = [(1 - to2) * (1 - to3), to2 * (1 - to3), to3]
    out = np.zeros((h, w, 3), np.float32)
    for k, a in zip((176, 243, 209), weights):
        layer(out, k, BF @ BP[k], a, b_maps)
    return grade(out)


# panel name, z start and end, normal-resolution width
B_LAYOUT = [
    ("b-wall", 41.88, 37.42, 1338),
    ("sleepers", 37.42, 34.21, 963),
    ("b-damage", 34.21, 30.74, 1041),
]

# D. The black line at the end of photo 296 abuts the painted divider in
# 20 and 23. 22 and 23 share 167 SIFT inliers. 20 provides the triangular
# area missed by both cameras, matched across 1553 patches. At the far
# end 174 covers the last four figures and the lower procession. Eleven
# hand-picked landmarks locate the heads and feet of the two groups.
D_LAYOUT = [("praise", 16.85, 12.73, 1484), ("d-east", 12.73, 8.48, 1530)]
D_LEFT = mat([2, 2, 895, 2, 897, 416, 2, 408], UNIT)
D_RIGHT = mat([0, 20, 935, 7, 915, 416, 0, 415], UNIT)
DP = {
    20: np.float64(
        [
            [2.35324354473, -0.14938075159, -481.94595741333],
            [-0.72022167421, 1.03645074876, 156.65107560803],
            [-0.00225263299, 0.00026071361, 1.02293370026],
        ]
    ),
    23: mat([174, 11, 727, 147, 735, 267, 186, 356], [0, 208, 926, 208, 926, 412, 0, 412]),
    174: np.float64(
        [
            [-0.8137517, 0.14289515, 715.05222366],
            [-0.65161595, 0.74019147, 50.90522359],
            [-0.00212639, 0.00026308, 0.8581354],
        ]
    ),
}
DP[22] = DP[23] @ np.float64(
    [
        [3.96217678, 2.32274244, -685.340467],
        [-0.870464462, 3.27840156, -2042.93801],
        [0.0000587333411, 0.00226678296, 1.0],
    ]
)


def d_south(w, h):
    cut = round(w * D_LAYOUT[0][3] / sum(k[3] for k in D_LAYOUT))
    a, b = np.zeros((h, cut, 3), np.float32), np.zeros((h, w - cut, 3), np.float32)
    layer(a, 296, D_LEFT, np.ones(a.shape[:2], np.float32))
    y, x = np.indices(b.shape[:2], dtype=np.float32)
    x, y = (x + 0.5) / (w - cut), (y + 0.5) / h
    g = np.linalg.inv(D_RIGHT)
    u, v, c = np.float32(g)
    r = 1 / (c[0] * x + c[1] * y + c[2])
    X = (u[0] * x + u[1] * y + u[2]) * r
    Y = (v[0] * x + v[1] * y + v[2]) * r
    p = ramp((X + 0.105 * Y - 842) / 32) * ramp((Y + 0.535 * X - 510) / 22)
    q = ramp((X - 0.61 * Y - 0.8) / 9) * ramp((384 - 0.05 * X - Y) / 17)
    t = ramp((Y + 0.26 * X - 204) / 50)
    for i, alpha in [
        (20, (1 - p) * (1 - q) * (1 - t)),
        (22, (1 - p) * q),
        (23, (1 - p) * (1 - q) * t),
        (174, p),
    ]:
        layer(b, i, D_RIGHT @ DP[i], alpha)
    return grade(np.concatenate((a, b), axis=1))


def plates(keys=()):
    """Yield the key, high-resolution plate and base image, in BGR order."""
    for layout, h, render in ((B_LAYOUT, 864, b_south), (D_LAYOUT, 840, d_south)):
        if keys and not any(key in keys for key, *_ in layout):
            continue
        cols = sum(k[3] for k in layout)
        atlas = render(2 * cols, 2 * h)
        base = cv.resize(atlas, (cols, h), interpolation=cv.INTER_AREA)
        x = 0
        for key, start, end, w in layout:
            if not keys or key in keys:
                yield key, atlas[:, x * 2 : (x + w) * 2], base[:, x : x + w]
            x += w
