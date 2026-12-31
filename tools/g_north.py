"""Upper registers of Corridor G, north wall, from the original photographs.

Coordinates are in upright 1900 px wide camera frames. Station zero is
at Gate H, increasing toward Gate G. The register rule below the wrapped
Khepri scene is the last continuous datum above the wooden visitor rail.
"""

import json
from pathlib import Path

import cv2 as cv
import numpy as np
from focus import axis_gain

cv.setNumThreads(4)


# Lines along the upper edge, the base of the solar boat and the text rule.
def stage(pts, off):
    return cv.getPerspectiveTransform(
        np.float32(np.array(pts) + off), np.float32([[0, 0], [1280, 0], [1280, 210], [0, 210]])
    )


def hom(rows, offset=(0, 0)):
    z = np.array(rows, np.float32)
    return cv.findHomography(z[:, :2] + offset, z[:, 2:])[0]


# Homologous points on the falcons, standing figures, serpent and text columns.
M = {
    208: stage([(70, 280), (430, 52), (390, 570), (63, 503)], [1160, 480]),
    230: hom(
        [
            [0, 29, 126, 29],
            [66, 182, 191, 183],
            [393, 32, 511, 31],
            [376, 198, 515, 198],
            [357, 380, 517, 380],
            [390, 338, 548, 338],
            [516, 170, 645, 172],
            [230, 322, 340, 322],
            [148, 185, 279, 185],
        ]
    )
    @ stage([(56, 77), (254, 403), (252, 546), (43, 366)], [500, 300]),
    215: hom(
        [
            [56, 441, 23, 194],
            [220, 357, 178, 194],
            [401, 273, 295, 195],
            [256, 560, 206, 256],
            [54, 655, 22, 290],
            [260, 667, 210, 290],
            [101, 769, 79, 324],
            [220, 766, 165, 324],
            [211, 925, 164, 377],
            [344, 971, 260, 377],
        ],
        [1460, 0],
    ),
}


def get(i, s=1):
    pic = cv.imread(f"work/kv9/full{i}.jpg")
    m = np.diag([s, s, 1]) @ M[i] @ np.diag([1900 / pic.shape[1], 1900 / pic.shape[1], 1])
    return cv.warpPerspective(pic, m, (1280 * s, 390 * s), flags=cv.INTER_CUBIC)


def warp(img, dx, dy, x, y, s):
    return cv.remap(img, np.float32((x + dx) * s), np.float32((y + dy) * s), cv.INTER_CUBIC)


def mix(a, b, r):
    t = np.clip(r, 0, 1)[..., None]
    return np.uint8(np.clip((1 - t) * a + t * b, 0, 255))


def run():
    s = 3
    y, x = np.indices((390 * s, 1280 * s), dtype=np.float32) / s
    a, b, d = [get(i, s) for i in M]
    # Small corrections at the horizontal rules after perspective alignment.
    b = warp(
        b,
        np.interp(x, [0, 200, 375, 470, 515, 575], [0, 0, -1, -3, -5, 0]),
        np.interp(y, [0, 112, 196, 294, 378], [0, -3, 0, -2, 6]),
        x,
        y,
        s,
    )
    d = warp(d, 0, np.interp(y, [0, 116, 196, 294, 378], [2, 2, 3, -1, -1]), x, y, s)
    d = np.uint8(np.clip(np.float32(d) * [1.03, 1, 1], 0, 255))
    # Blend before the boat and at the text divider to avoid the foreground
    # visitors in 230, the upper frame in 215 and the gate trim in 208.
    shape = np.interp(
        y, [0, 33, 85, 118, 220, 290, 303, 322, 345, 382], [156, 154, 153, 204, 207, 203, 277, 296, 296, 293]
    )
    zone = np.interp(
        y, [0, 80, 222, 273, 298, 306, 334, 350, 388], [532, 530, 527, 526, 519, 494, 446, 421, 365]
    )
    mask = np.minimum((zone - x) / 13, (x - 130) / 35)
    merged = mix(a, b, mask)
    mask2 = np.minimum((shape - x) / 15, (y - x * 0.364 - 14) / 11)
    merged = mix(merged, d, mask2)
    out = merged[17 * s : 383 * s, 29 * s : 1250 * s]

    # Bound local contrast recovery along the short sampling axis. Preserve
    # the delicate dot texture of intact pigment on the better focused ends.
    luma = cv.cvtColor(out, cv.COLOR_BGR2GRAY).astype(np.float32)
    pos = np.arange(luma.shape[1], dtype=np.float32) / s
    strength = np.interp(pos, [0, 142, 214, 486, 695, 1200], [0.12, 0.12, 0.87, 0.85, 0.45, 0.28])
    gain = axis_gain(luma, 3.15, True)
    out = np.uint8(np.clip(out + (13 * np.tanh(strength * gain / 13))[:, :, None] + 0.5, 0, 255))
    name = "upper-g-north"
    dest = Path("work/upper/hi")
    dest.mkdir(parents=True, exist_ok=True)
    if not cv.imwrite(str(dest / (name + ".png")), out, [cv.IMWRITE_PNG_COMPRESSION, 1]):
        raise OSError(name)
    base = cv.resize(out, (2450, 735), interpolation=cv.INTER_AREA)
    if not cv.imwrite("public/kv9/" + name + ".webp", base, [cv.IMWRITE_WEBP_QUALITY, 95]):
        raise OSError(name)
    folder = Path("work/coverage")
    folder.mkdir(exist_ok=True)
    (folder / "north.json").write_text(json.dumps({name: list(M)}, indent=2) + "\n")


if __name__ == "__main__":
    run()
