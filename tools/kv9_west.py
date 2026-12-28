"""KV9 J. Orthorectify the two flanking bays and engaged pier on either side.

From repository root, read the original upright Commons JPEGs. Emit RGB
2808 x 1998 PNGs in work/multiview, six pixels per cm. Each runs from
Y -1.24 to -4.57. The outer-facing return of each pier is unseen and
omitted. See notes/kv9-multiview.md for camera registration and credits.
"""

from pathlib import Path
import cv2
import numpy as np
from kv9_lunettes import unpainted

p = Path("work/multiview")
# Chabe01 97, 124, 83, 120, 100 and 117. CC BY-SA 4.0.
originals = {
    262: "https://upload.wikimedia.org/wikipedia/commons/b/b7/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_97.jpg",
    137: "https://upload.wikimedia.org/wikipedia/commons/3/35/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_124.jpg",
    247: "https://upload.wikimedia.org/wikipedia/commons/f/f3/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_83.jpg",
    134: "https://upload.wikimedia.org/wikipedia/commons/5/58/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_120.jpg",
    115: "https://upload.wikimedia.org/wikipedia/commons/f/f0/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_100.jpg",
    130: "https://upload.wikimedia.org/wikipedia/commons/6/6d/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_117.jpg",
}


def file(i):
    for root in (Path("work/kv9"), p / "originals"):
        source = root / f"full{i}.jpg"
        if source.is_file():
            return source
    raise FileNotFoundError(originals[i])


cams = {
    262: {
        "P": [
            [
                1.1903288598022241,
                0.1811259994821893,
                -1.0373761300581825,
                -34.59097160431699,
            ],
            [
                -0.1780462230735056,
                -1.592607797979701,
                -1.1695437867704472,
                -50.38364087243385,
            ],
            [
                -0.27550787752483985,
                0.33416172003970607,
                -1.6321377504715764,
                -60.141438560007686,
            ],
        ],
        "C": [-2.7535587408177538, -4.007151019366002, -37.20387442495632],
        "fx": 0.7973775147774208,
        "fy": 1.0631700197032279,
        "K1": 0.023276674082911793,
    },
    137: {
        "P": [
            [
                0.3155072418342849,
                -0.15178080768864305,
                -1.4347506285076064,
                -55.58674225957113,
            ],
            [
                -0.4220207374914074,
                -1.7260502786691554,
                -0.40706019041149033,
                -21.57143554598408,
            ],
            [
                -1.1412201006710412,
                -0.25992398300537534,
                -1.217168224657362,
                -44.433514337270566,
            ],
        ],
        "C": [2.3195276664937, -4.151643580030817, -37.79386716404388],
        "fx": 0.7175710456227874,
        "fy": 0.9567613941637166,
        "K1": -0.0010826057150333124,
    },
    247: {
        "P": [
            [
                1.1466690607618355,
                -0.008748986106871713,
                -0.9079601292441243,
                -32.84303430982288,
            ],
            [
                -0.02273754410903911,
                -1.6158699689864373,
                -0.7982682957674578,
                -33.682229133047684,
            ],
            [
                -0.09158336023413989,
                -0.04839770169541576,
                -1.6854413169349387,
                -59.66361610178544,
            ],
        ],
        "C": [0.6359760836611452, -3.3967737235699396, -35.33642155839861],
        "fx": 0.7072893628122551,
        "fy": 0.9430524837496734,
        "K1": -0.00041825235841425875,
    },
    134: {
        "P": [
            [
                1.7525136158806756,
                0.1141454052074388,
                -0.6452029509515752,
                -28.60676451350607,
            ],
            [
                0.13749364605108197,
                -1.1747059418577501,
                -0.9392213234544862,
                -40.53771116880838,
            ],
            [
                0.18860388767780378,
                0.14503904841284312,
                -1.6717758612388416,
                -63.179599529331924,
            ],
        ],
        "C": [2.6510024082775514, -3.9477682706487527, -37.83532959696218],
        "fx": 0.9887701653720151,
        "fy": 0.7415776240290113,
        "K1": 0.0016502394954016498,
    },
    115: {
        "P": [
            [
                1.4447798773203073,
                0.14098441505688292,
                0.16931946988242402,
                10.130335597782874,
            ],
            [
                0.7239889936595362,
                -1.4728401772541608,
                -0.741182618320444,
                -32.59217686369256,
            ],
            [
                1.1131463205094634,
                0.20941689512647382,
                -1.2523945526088758,
                -44.19344433554211,
            ],
        ],
        "C": [-2.1676324401228992, -4.120372952375223, -37.90276157146148],
        "fx": 0.7064500353186006,
        "fy": 0.9419333804248008,
        "K1": 0.010162192951936076,
    },
    130: {
        "P": [
            [
                1.2495725169206586,
                0.028936453890128305,
                0.8058955101751366,
                29.045954884923887,
            ],
            [
                0.7766983148102288,
                -1.6450886392982815,
                -0.26067556321964175,
                -17.71569495320415,
            ],
            [
                1.5592630390107425,
                -0.027861655574432393,
                -0.6475838058168152,
                -26.700621578722526,
            ],
        ],
        "C": [1.3035206363111163, -4.145650145094973, -37.91414351767376],
        "fx": 0.7250209078281373,
        "fy": 0.9666945437708497,
        "K1": -0.00033092386985009213,
    },
}


def project(cam, x, y, z):
    cr = np.array(cam["P"])
    a, b, d = [r[0] * x + r[1] * y + r[2] * z + r[3] for r in cr]
    a = a / d
    b = b / d
    if cam["K1"]:
        q = 1 + cam["K1"] * (
            ((a - 0.5) / cam["fx"]) ** 2 + ((b - 0.5) / cam["fy"]) ** 2
        )
        a = (a - 0.5) * q + 0.5
        b = (b - 0.5) * q + 0.5
    return np.float32(a), np.float32(b)


def location(face, x, y):
    # Local centimetre coordinates with three samples per cm. Use an outward
    # running X axis on each half of the wall, or Z on the two inside returns.
    y = -(1 + (y + 0.5) / 300)
    L = face.startswith("left")
    t = ((689 - x) if L else x) + 0.5
    t = t / 300
    tag = face.split("-")[1]
    if tag == "inner":
        xx = t + 2.1
        z = -43.22
    elif tag == "pier":
        xx = t + 3.4
        z = -42.67
    elif tag == "outer":
        xx = t + 4.81
        z = -43.22
    else:
        z = -43.53 + 0.53 * t
        xx = 3.94
    return (-xx if L else xx), y, z


def rectify(i, face, x, y, valid):
    a, b = project(cams[i], *location(face, x, y))
    source = cv2.imread(str(file(i)))
    h, w = source.shape[:2]
    if np.any(valid & ((a < 0) | (a >= 1) | (b < 0) | (b >= 1))):
        raise ValueError(f"Outside original photograph {i} on {face}")
    return cv2.remap(source, a * w - 0.5, b * h - 0.5, cv2.INTER_LANCZOS4)


def mix(a, b, t):
    return a + (b - a) * t


def pair(i, face, w, h, edge1, edge2, top, bottom):
    v, u = np.mgrid[:h, :w].astype(np.float32)
    v = (v + 0.5) / h
    u = (u + 0.5) / w
    x = mix(mix(*edge1, v), mix(*edge2, v), u)
    y = mix(mix(*top, u), mix(*bottom, u), v)
    mask = v < 0.989
    if face == "left-edge":
        mask &= y < 795 + x * 0.039
        mask &= y > 173 - x * 0.13
    if face == "left-outer":
        x += 11 * np.sin(v * 3.14159265) * (1 - u)
    if face == "left-inner":
        lim = np.interp(
            x,
            [0, 406, 440, 470, 505, 545, 595, 620, 666],
            [1110, 1110, 946, 862, 782, 739, 694, 676, 650],
        )
        mask &= y < lim
    pic = rectify(i, face, x, y, mask)
    if face == "left-inner":
        # Correct residuals on 1469 and 513 SIFT inliers, respectively.
        # Register two angled exposures to the same plane. The box blocks
        # different parts of the panel as the viewer crosses the walkway.
        for j, H in [
            (
                247,
                [
                    1.02528902,
                    -0.00611323,
                    -3.01790822,
                    0.00376693,
                    1.00697708,
                    -5.47229109,
                    1.27903537e-5,
                    -9.04822586e-6,
                ],
            ),
            (
                137,
                [
                    1.00088770,
                    -0.01232537,
                    5.806042,
                    -0.00645685,
                    0.99009745,
                    -3.63239248,
                    -1.60323346e-5,
                    -2.73375155e-5,
                ],
            ),
        ]:
            a, b, c, d, e, f, g, k = H
            t = 1 + g * x + k * y
            xx = (a * x + b * y + c) / t
            yy = (d * x + e * y + f) / t
            if j == 247:
                q = (yy < 830 + 0.108 * xx) & (xx < 570)
            else:
                q = (xx < 469) & (xx > 314) & (yy < 1065)
            weight = np.clip((y - lim + 19) / 19, 0, 1) * q
            patch = rectify(j, face, xx, yy, weight > 0)
            pic = np.uint8(mix(np.float32(pic), np.float32(patch), weight[:, :, None]))
            mask |= (weight > 0.99) & (v < 0.989)
    return pic, mask


def balance(pic, mask):
    # Low-frequency gain only. The light strips overexpose the foot of each
    # bay in the originals. Leave the real losses in surviving inscriptions.
    h, w = mask.shape

    def low(a):
        return cv2.GaussianBlur(
            cv2.resize(np.float32(a), (90, 75), interpolation=cv2.INTER_AREA),
            (0, 0),
            4.4,
        )

    mean = low(pic * mask[:, :, None]) / np.maximum(0.0001, low(mask)[:, :, None])
    gain = np.clip(np.float32([139, 160, 181]) / np.maximum(mean, 1), 0.59, 1.61)
    rgb = pic * cv2.resize(0.17 + 0.83 * gain, (w, h), interpolation=cv2.INTER_LINEAR)
    rgb = np.minimum(rgb, 227 + 0.36 * (rgb - 227))
    alpha = cv2.GaussianBlur(np.float32(mask), (0, 0), 5.3)[:, :, None]
    alpha = np.clip(1.85 * alpha - 0.85, 0, 1) * mask[:, :, None]
    return np.uint8(np.clip(mix(unpainted(h, w), rgb, alpha), 0, 255))


# Each tuple gives the source, surface, output width, and slight corrections
# to the measured boundaries in the rectified image. The guide projections
# are at three samples per cm. Edges slope where the surviving rock does.
def plates():
    h = 1998
    for side, pars in [
        (
            "left",
            [
                (262, "outer", 816, (172, 166), (583, 584), (158, 171), (1062, 1067)),
                (262, "pier", 732, (235, 264), (531, 535), (94, 94), (1067, 1064)),
                (137, "edge", 330, (201, 207), (466, 497), (149, 158), (1067, 1071)),
                (262, "inner", 930, (148, 139), (593, 620), (151, 162), (1069, 1072)),
            ],
        ),
        (
            "right",
            [
                (134, "inner", 930, (108, 113), (478, 546), (163, 137), (1048, 1049)),
                (115, "edge", 330, (9, 131), (438, 461), (117, 84), (1061, 1054)),
                (134, "pier", 732, (178, 182), (469, 484), (88, 96), (1058, 1052)),
                (130, "outer", 816, (176, 219), (463, 555), (185, 174), (1058, 1046)),
            ],
        ),
    ]:
        pairs = [pair(i, side + "-" + face, w, h, *q) for i, face, w, *q in pars]
        pic, mask = map(np.hstack, zip(*pairs))
        output = balance(pic, mask)
        for suffix, image in [("", output), ("-mask", np.uint8(mask) * 255)]:
            if not cv2.imwrite(
                str(p / f"west-{side}{suffix}.png"),
                image,
                [cv2.IMWRITE_PNG_COMPRESSION, 2],
            ):
                raise OSError(side)


if __name__ == "__main__":
    p.mkdir(exist_ok=True, parents=True)
    plates()
