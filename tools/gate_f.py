"""Register KV9 Gate F and piers in the original camera frames.

Rebuild with the Commons originals in work/kv9.  Coordinates are measured
on upright 1800 px long-edge references, never on the delivered textures.
--proof only writes contact sheets in work/f-audit.
"""

import json
import sys
from pathlib import Path

import cv2 as cv
import numpy as np

cv.setNumThreads(4)
PROOF = "--proof" in sys.argv
AUDIT = Path("work/f-audit")
AUDIT.mkdir(exist_ok=True)
SOURCES = {}
PLATES = {}


def project(i, corners, size):
    pic = cv.imread(f"work/kv9/full{i}.jpg")
    if pic is None:
        raise FileNotFoundError(i)
    pts = np.float32(corners)
    if i == 182:
        pts += [464, 118]  # local origin at the left of the lintel
    pts = (pts + 0.5) * (max(pic.shape) / 1800) - 0.5
    w, h = size
    dst = np.float32([[0, 0], [w - 1, 0], [w - 1, h - 1], [0, h - 1]])
    matrix = cv.getPerspectiveTransform(pts, dst)
    return cv.warpPerspective(pic, matrix, size, flags=cv.INTER_CUBIC, borderMode=cv.BORDER_REPLICATE)


def publish(name, ids, image, size):
    SOURCES[name] = ids
    PLATES[name] = image
    if PROOF:
        return
    directory = Path("work/upper/hi")
    directory.mkdir(parents=True, exist_ok=True)
    if not cv.imwrite(str(directory / (name + ".png")), image, [cv.IMWRITE_PNG_COMPRESSION, 1]):
        raise OSError(name)
    base = cv.resize(image, size, interpolation=cv.INTER_AREA)
    if not cv.imwrite("public/kv9/" + name + ".webp", base, [cv.IMWRITE_WEBP_QUALITY, 94]):
        raise OSError(name)


def finish(pic, blur, gain=0.5):
    # Bounded luminance recovery. Keep local colours and avoid bright contours.
    y = cv.cvtColor(pic, cv.COLOR_BGR2GRAY).astype(np.float32)
    high = y - cv.GaussianBlur(y, (0, 0), blur[0], sigmaY=blur[1])
    change = 12 * np.tanh(high * gain / 12)
    return np.uint8(np.clip(pic + change[:, :, None] + 0.5, 0, 255))


def mix(a, b, f):
    t = np.clip(f, 0, 1)
    t = (t * t * (3 - 2 * t))[..., None]
    return np.uint8(np.clip(a * (1 - t) + b * t + 0.5, 0, 255))


def returns():
    # Gate E/F is a compound jamb. Keep the outer inscription and the
    # recess separate until each is rectified. On the left #186 captures
    # the procession, damaged boat and lower text nearly face on.
    left = project(182, [(14, 98), (84, 175), (85, 774), (14, 844)], (483, 1900))
    inset = project(182, [(85, 180), (120, 228), (119, 749), (85, 774)], (475, 1900))
    closer = project(186, [(389, 12), (934, 12), (984, 1790), (408, 1790)], (475, 1450))
    # A blank plaster band between the two registers provides the overlap.
    first = 449
    inset[first:] = mix(
        inset[first:],
        cv.resize(closer, (475, len(inset) - first)),
        np.arange(len(inset) - first)[:, None] / 91,
    )
    left = finish(left, (2.4, 1.0))
    publish("f-return-l", [182, 186], np.hstack([left, inset]), (635, 1260))
    right = project(182, [(729, 228), (763, 185), (765, 772), (733, 749)], (475, 1900))
    rim = project(182, [(764, 182), (834, 104), (834, 846), (766, 772)], (483, 1900))
    publish("f-return-r", [182], finish(np.hstack([right, rim]), (2.6, 1.0)), (635, 1260))
    soffit = project(182, [(16, 94), (832, 101), (759, 179), (89, 175)], (1850, 745))
    publish("f-soffit", [182], soffit, (1420, 572))


def pillars():
    # North, rear: source extends left of the frame below the fourth
    # register. Clip the mesh to u >= max(0,.816*v-.26), v down. Clamp
    # outside the physical edge to provide valid colour for mip filters.
    back = project(82, [(84, 16), (394, 16), (156, 802), (-188, 803)], (650, 2060))
    back = np.uint8(np.clip(back.astype(np.float32) * [1.14, 1.05, 1.11], 0, 255))
    publish("f-back-r", [82], finish(back, (1.1, 1.0)), (449, 1424))
    # South, first row, reverse face. The earlier reverse crop from
    # #82 lost the god's face and staff behind a second pier and a rail.
    # #29 has the whole figure, including the ankh and the staff shaft.
    rear = project(29, [(324.1, 646.0), (498.6, 813.4), (322.3, 1782.2), (3.6, 1714.5)], (858, 2720))
    publish("rear", [29], rear, (502, 1594))
    # South, inward: two separate visitors captured the same image.
    # Register the disc, staff, shoulder, belt and toes in the same plane.
    size = (823, 2628)
    upper = project(29, [(757.4, 400.9), (1109.5, 210.4), (1552, 1642), (730.4, 1678.5)], size)
    lower = project(265, [(724.8, -856.9), (1043.7, -291.1), (1280.9, 1575.8), (737.2, 1759.3)], size)
    upper = np.uint8(np.clip(upper.astype(np.float32) * [1.19, 1.06, 0.96], 0, 255))
    lower = np.uint8(np.clip(lower.astype(np.float32) * [0.99, 1.047, 1.1], 0, 255))
    h, w = upper.shape[:2]
    x, y = np.arange(w) * 264 / w, np.arange(h)[:, None] * 840 / h
    # Hand traced edge through the smooth stone and along the lower
    # headdress. Compensate residual lens distortion at the join from
    # homologous points on the staff, shoulder band and tip of the wig.
    edge = np.interp(
        x, [0, 75, 98, 115, 147, 215, 231, 240, 250, 264], [549, 549, 450, 433, 440, 443, 403, 362, 305, 262]
    )
    weight = np.clip(1 - np.abs(y - edge) / 85, 0, 1)
    shift = weight * np.interp(x, [0, 51, 100, 140, 185, 224, 264], [0, -2, 1.5, 1, 0, 4, 0])
    down = weight * np.interp(x, [0, 100, 138, 185, 224, 264], [0, 1, 0, -0.5, -2, 0])
    lower = cv.remap(
        lower,
        np.float32((x + shift) * w / 264),
        np.float32((y + down) * h / 840),
        cv.INTER_CUBIC,
        borderMode=cv.BORDER_REPLICATE,
    )
    # Match only low spatial frequencies in the overlap.  Keep distinct
    # camera detail on either side of the contour.
    delta = upper.astype(np.float32) - lower.astype(np.float32)
    low = cv.blur(delta, (49, 49))
    lower = np.uint8(np.clip(lower + np.clip(low, -25, 25) * weight[:, :, None] * 0.75, 0, 255))
    combo = mix(upper, lower, (y - edge + 8) / 16)
    # Exclude both slim corner arrises and the die above the top border.
    combo = cv.resize(combo[36:, 19:-21], size, interpolation=cv.INTER_CUBIC)
    publish("f-meretseger", [29, 265], combo, (525, 1675))


def run():
    returns()
    pillars()
    if PROOF:
        for name, image in PLATES.items():
            h, w = image.shape[:2]
            cv.imwrite(
                str(AUDIT / (name + ".jpg")),
                cv.resize(image, (round(840 * w / h), 840), interpolation=cv.INTER_AREA),
            )
    else:
        folder = Path("work/coverage")
        folder.mkdir(exist_ok=True)
        (folder / "hall.json").write_text(json.dumps(SOURCES, indent=2) + "\n")


if __name__ == "__main__":
    run()
