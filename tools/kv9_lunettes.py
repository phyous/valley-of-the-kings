"""KV9, surveyed side walls of J. Output upright RGB and coverage masks.

White in a mask indicates surviving paint or visible wall. Black denotes
undocumented ground or the area cropped out by the arch. No painted content
is synthesized in an occlusion. All camera matrices map scene XYZ to top-
left normalized image coordinates after JPEG orientation.
"""

import cv2
import numpy as np
from pathlib import Path
from scipy.interpolate import PchipInterpolator

p = Path("work/multiview")
# DD 53 by Diego Delso. Numbers 84 and 104 by Chabe01. CC BY-SA 4.0.
originals = {
    278: "https://upload.wikimedia.org/wikipedia/commons/8/86/Tumba_de_Rams%C3%A9s_V_y_de_Rams%C3%A9s_VI%2C_Valle_de_las_Reyes%2C_Luxor%2C_Egipto%2C_2022-04-03%2C_DD_53.jpg",
    248: "https://upload.wikimedia.org/wikipedia/commons/9/9c/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_84.jpg",
    119: "https://upload.wikimedia.org/wikipedia/commons/3/3f/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_104.jpg",
}


def file(i):
    for root in (Path("work/kv9"), p / "originals"):
        source = root / f"full{i}.jpg"
        if source.is_file():
            return source
    raise FileNotFoundError(originals[i])


cams = {
    "278": {
        "P": [
            [
                -0.13724468656349992,
                -0.06877203327676336,
                -1.0582027118564301,
                -39.17229845066563,
            ],
            [
                -0.9327234477053908,
                -1.568334103950003,
                0.0386760928836181,
                -4.286208176887144,
            ],
            [
                -0.9983828369696491,
                -0.056769317100256324,
                0.00299257086892085,
                1.0084230399594443,
            ],
        ],
        "C": [1.145349598916183, -4.323748614324044, -36.885313349192664],
        "K1": 0,
    },
    "248": {
        "P": [
            [
                1.168640659922513,
                0.22180590038500778,
                0.8643557127291657,
                31.908544516920188,
            ],
            [
                1.1116259155534116,
                -1.3968506486344756,
                -0.31977686164032154,
                -18.871536336595028,
            ],
            [
                1.5594596132320235,
                0.34574879278861465,
                -0.5477095664820901,
                -21.01499326819512,
            ],
        ],
        "C": [1.1875384400980993, -3.980195656287369, -37.500208380232934],
        "fx": 0.7128977377441292,
        "fy": 0.9505303169921723,
        "K1": 0.012414136743375439,
    },
    "119": {
        "P": [
            [
                1.4063073597522642,
                -0.0023282527866361202,
                0.42340092299704823,
                19.417958900139215,
            ],
            [
                0.616940821272821,
                -1.6610888052199302,
                -0.3746219551111948,
                -19.655011978654336,
            ],
            [
                1.3258963621554172,
                -0.13191187126255624,
                -1.0373236608096807,
                -36.41219317783767,
            ],
        ],
        "C": [-2.461632832497532, -4.242443670244674, -37.708996709482435],
        "fx": 0.7116531625486411,
        "fy": 0.948870883398188,
        "K1": -0.0015325751165708066,
    },
}


# Landmarks below are centimetres in the aligned wall plane. The leveled
# lower registers keep their vertical columns. Only the arched area is
# adjusted to follow the painted edge under the fitted vault.
def uv_surface(side, u, v):
    pivot = 1.41 / 4.74
    rim = pivot * (1 - (1 - abs(2 * u - 1) ** 3.6) ** 0.82)
    if side < 0:
        start = [
            (67, 175),
            (78, 156),
            (105, 131),
            (126, 109),
            (150, 94),
            (179, 82),
            (215, 68),
            (250, 61),
            (285, 60),
            (380, 62),
            (450, 62),
            (515, 65),
            (550, 72),
            (596, 87),
            (629, 102),
            (650, 117),
            (675, 141),
            (692, 166),
            (704, 193),
        ]
        spring = 175 + 13 * u + 5 * u * u
        broad = 60 + 686 * u
        floor = 516 + 14 * u
        base = 0.989
    else:
        start = [
            (115, 185),
            (125, 167),
            (145, 142),
            (171, 115),
            (200, 91),
            (230, 73),
            (257, 62),
            (294, 55),
            (350, 54),
            (420, 53),
            (520, 52),
            (561, 54),
            (601, 65),
            (630, 80),
            (660, 101),
            (690, 125),
            (710, 148),
            (728, 172),
        ]
        spring = 185 - 12 * u
        broad = 73 + 638 * u
        floor = 500 - 4 * u
        base = 0.979
    x = broad
    first = PchipInterpolator(*zip(*start))(np.clip(x, start[0][0], start[-1][0]))
    if side < 0:
        first += np.interp(
            x,
            [67, 110, 155, 190, 245, 390, 500, 585, 650, 685, 704],
            [0, 0, 0, 0, 0, 0, 1, 3.5, 4.5, 3.0, 0],
        )
    blend = np.clip((v - rim) / np.maximum(pivot - rim, 0.00001), 0, 1)
    linear = (58 if side < 0 else 44) + (spring - (58 if side < 0 else 44)) * v / pivot
    # At the ends the curved opening stops short of the measured wall. Do not smear those pixels.
    yt = np.clip(first * (1 - blend) + spring * blend, linear - 4, linear + 6)
    rim = np.where((x < start[0][0]) | (x > start[-1][0]), np.maximum(rim, pivot), rim)
    rim = np.where((v < pivot) & (yt < first - 1), pivot, rim)
    yl = spring + (floor - spring) * (v - pivot) / (base - pivot)
    y = np.where(v < pivot, yt, yl)
    return x, y, rim, base


def photo(i, side, x, y):
    cam = cams[str(i)]
    yy = 0.60 - 0.01 * y
    zz = -43.90 + 0.01 * x if side > 0 else -35.60 - 0.01 * x
    a, b, d = [r[0] * 6.52 * side + r[1] * yy + r[2] * zz + r[3] for r in cam["P"]]
    a = a / d
    b = b / d
    if cam["K1"]:
        q = 1 + cam["K1"] * (
            ((a - 0.5) / cam["fx"]) ** 2 + ((b - 0.5) / cam["fy"]) ** 2
        )
        a = (a - 0.5) * q + 0.5
        b = (b - 0.5) * q + 0.5
    return np.float32(a), np.float32(b)


def unpainted(h, w):
    # Neutral, unlettered backing for portions hidden behind the box, lamp
    # and timber supports. It does not borrow a colour or glyph from a scene.
    rng = np.random.default_rng(62)
    field = np.zeros((h, w), np.float32)
    for size, weight in [
        (1, 2.6),
        (4, 2.5),
        (13, 1.8),
        (49, 2.9),
        (141, 3.0),
        (430, 3.6),
    ]:
        patch = rng.normal(0, weight, (h // size + 2, w // size + 2)).astype(np.float32)
        field += cv2.resize(patch, (w, h), interpolation=cv2.INTER_CUBIC)
    return np.float32([133, 160, 181]) + field[:, :, None]


def image(side, w=4608):
    h = round(w * 4.74 / 6.27)
    v, u = np.indices((h, w), np.float32)
    u = (u + 0.5) / w
    v = (v + 0.5) / h
    x, y, rim, base = uv_surface(side, u, v)
    wall = (v >= rim) & (v < base)
    if side > 0:
        # Measured edge of the missing area. A second oblique shot recovers the
        # left part of the lower band, otherwise cut off by the stone.
        limit = np.interp(
            x,
            [74, 188, 195, 236, 246, 255, 275, 310, 323, 344, 350],
            [509, 509, 442, 442, 438, 418, 401, 394, 394, 377, 369],
        )
        wall &= (y < limit) | (x > 572)
        wall &= ~((x > 709) & (y > 208) & (y < 263))

    def rectify(i, portion):
        a = x
        b = y
        if i == 119:
            # Residual image registration using 451 SIFT / RANSAC inliers between
            # the two north-wall projections in centimetres.
            c = 1 - 0.000025160123 * x - 0.0000465902475 * y
            a = (0.976207897 * x - 0.0247394786 * y + 1.59062582) / c
            b = (-0.0183107385 * x + 0.986323816 * y + 0.809487335) / c
        px, py = photo(i, side, a, b)
        source = cv2.imread(str(file(i)))
        sy, sx = source.shape[:2]
        if np.any(portion & ((px <= 0) | (py <= 0) | (px >= 1) | (py >= 1))):
            raise ValueError(f"Projection outside photograph {i}")
        return cv2.remap(source, px * sx - 0.5, py * sy - 0.5, cv2.INTER_LANCZOS4)

    if side < 0:
        pic = rectify(278, wall)
    else:
        take = np.clip((y - 348) / 34, 0, 1) * np.clip((315 - x) / 22, 0, 1)
        take = np.where((y >= 377) & (x < 310), 1, take)
        other = rectify(119, wall & (take > 0))
        pic = rectify(248, wall & (take < 1))
        take = take[:, :, None]
        # Recover local contrast on this small, brightly lit patch.
        q = np.clip(np.float32(other) * 1.25 - 70, 0, 255)
        pic = np.uint8(pic * (1 - take) + q * take)
    # Estimate only the broad illumination gradient. Preserve the original
    # high-frequency details and pigments of the two independent paintings.
    scale = (116, 106)

    def low(arr):
        return cv2.GaussianBlur(
            cv2.resize(np.float32(arr), scale, interpolation=cv2.INTER_AREA),
            (0, 0),
            6.5,
        )

    weight = low(wall)
    small = low(pic * wall[:, :, None]) / np.maximum(0.0001, weight[:, :, None])
    gain = np.clip(np.float32([135, 162, 184]) / np.maximum(1, small), 0.57, 1.67)
    gain = cv2.resize(
        np.float32(0.12 + 0.88 * gain), (w, h), interpolation=cv2.INTER_LINEAR
    )
    photo_rgb = np.float32(pic) * gain
    # Keep bright lamp reflections from dominating the white ground.
    photo_rgb = np.minimum(photo_rgb, 224 + 0.30 * (photo_rgb - 224))
    plaster = unpainted(h, w)
    alpha = cv2.GaussianBlur(np.float32(wall), (0, 0), max(0.7, w / 530))[:, :, None]
    # Feather only on the documented side of the boundary.
    alpha = np.clip(1.65 * alpha - 0.65, 0, 1) * wall[:, :, None]
    output = np.uint8(np.clip(photo_rgb * alpha + plaster * (1 - alpha), 0, 255))
    return output, np.uint8(wall) * 255


def main(width=4608):
    p.mkdir(parents=True, exist_ok=True)
    for side, title in [(1, "north"), (-1, "south")]:
        rgb, coverage = image(side, width)
        for suffix, img in [("", rgb), ("-mask", coverage)]:
            if not cv2.imwrite(
                str(p / (title + suffix + ".png")),
                img,
                [cv2.IMWRITE_PNG_COMPRESSION, 2],
            ):
                raise OSError(title)


if __name__ == "__main__":
    main()
