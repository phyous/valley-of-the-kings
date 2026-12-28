"""KV9 J, transverse vault. Reproject six photographs registered by COLMAP.

The central plate (DD 55) covers roughly two fifths of the width. DD 56
and the flanking views extend the two bands without copying any figures.
Projection matrices are fitted to upright, uncropped input photographs.
Only derivative images in work/multiview are written.
"""

from pathlib import Path
import numpy as np
import cv2
from scipy.interpolate import PchipInterpolator

p = Path("work/multiview")
layers = [280, 281, 256, 116, 75, 141]
# Diego Delso DD 55 and DD 56, Chabe01 91 and 101, R Prazeres DSCF2883,
# Chabe01 129. All photographs and derived plate CC BY-SA 4.0.
originals = {
    280: "https://upload.wikimedia.org/wikipedia/commons/5/50/Tumba_de_Rams%C3%A9s_V_y_de_Rams%C3%A9s_VI%2C_Valle_de_las_Reyes%2C_Luxor%2C_Egipto%2C_2022-04-03%2C_DD_55.jpg",
    281: "https://upload.wikimedia.org/wikipedia/commons/4/4e/Tumba_de_Rams%C3%A9s_V_y_de_Rams%C3%A9s_VI%2C_Valle_de_las_Reyes%2C_Luxor%2C_Egipto%2C_2022-04-03%2C_DD_56.jpg",
    256: "https://upload.wikimedia.org/wikipedia/commons/b/be/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_91.jpg",
    116: "https://upload.wikimedia.org/wikipedia/commons/d/db/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_101.jpg",
    75: "https://upload.wikimedia.org/wikipedia/commons/4/42/KV9_Tomb_of_Ramses_V-VI_DSCF2883.jpg",
    141: "https://upload.wikimedia.org/wikipedia/commons/b/b8/Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_129.jpg",
}


def file(i):
    for root in [Path("work/kv9"), p / "originals"]:
        path = root / f"full{i}.jpg"
        if path.is_file():
            return path
    raise FileNotFoundError(originals[i])


# Three world XYZ to upright homogeneous photograph coordinates. Each
# normalized image covers 0..1 with top-left origin. Calibrated against
# side walls and the recess behind the anthropoid lid.
projection = {
    280: [
        [0.79592407934, 0.55717387228, -0.10607006768, -1.87866084361],
        [-0.01248606237, 0.25424620371, -0.53485091144, -19.19608219102],
        [-0.01889892108, 0.98836559693, -0.15091811554, -1.93630960531],
    ],
    281: [
        [0.42856747823, 0.50307827829, -0.18184181433, -4.63407214686],
        [-0.01596200002, 0.24963831958, -0.88127135085, -32.12969752327],
        [-0.01113541836, 0.94397476746, -0.32982971495, -8.20178685178],
    ],
    256: [
        [-0.05675359613, 0.34719203865, -0.64351178066, -23.11352918366],
        [-0.47336409832, 0.4110022085, -0.1212349773, -3.68381738465],
        [-0.15081850339, 0.95741021239, -0.24621020338, -5.70169794612],
    ],
    116: [
        [0.51940853751, 0.44944828957, 0.62987898442, 26.88622901311],
        [1.06819622309, -0.42407155347, -0.17605547607, -6.03181029286],
        [0.70084908273, 0.6624250472, -0.26458197231, -5.69413652013],
    ],
    75: [
        [-0.00621417413, 0.60345840443, -1.68571770149, -60.76977912325],
        [-1.8997973018, -0.8496473979, -0.8234662431, -34.00491321868],
        [-1.25049256055, 1.27946428871, -0.58998407855, -16.75085693789],
    ],
    141: [
        [0.37809576273, 0.50002964147, -0.17516593799, -5.56705314348],
        [-0.03654581755, 0.29212430411, -0.67071742658, -24.11649700588],
        [-0.05415976092, 0.94715014692, -0.31618557762, -8.11563107638],
    ],
}
# The Prazeres frame uses a SIMPLE_RADIAL camera. The rest are general
# projective fits, allowing for perspective correction in published files.
extrinsics = {
    "75": {
        "fx": 0.8083004531371131,
        "fy": 1.0777339375161508,
        "K1": -0.020724227052342118,
    }
}
# center profile and lateral gradients calibrated in reconstruction coords
d = np.array(
    [
        36,
        36.2,
        36.4,
        36.6,
        36.8,
        37,
        37.2,
        37.4,
        37.6,
        37.8,
        38,
        38.2,
        38.4,
        38.6,
        39,
        40,
        40.5,
        40.8,
        41,
        41.2,
        41.4,
        41.6,
        41.8,
        42,
        42.2,
        42.4,
        42.6,
        42.8,
        43,
        43.2,
    ]
)
h = np.array(
    [
        -1.48,
        -1.16,
        -0.88,
        -0.70,
        -0.51,
        -0.33,
        -0.20,
        -0.08,
        0,
        0.08,
        0.12,
        0.15,
        0.16,
        0.15,
        0.136,
        0.10,
        0.075,
        0.048,
        0.02,
        -0.035,
        -0.13,
        -0.22,
        -0.34,
        -0.454,
        -0.57,
        -0.75,
        -1.02,
        -1.25,
        -1.45,
        -1.7,
    ]
)
sample = np.linspace(d[0], d[-1], 721)
ys = PchipInterpolator(d, h)(sample)
arc = np.r_[0, np.cumsum(np.hypot(np.diff(ys), np.diff(sample)))]


def world(u, v):
    x = 13.04 * (u - 0.5)
    z = np.interp(v * arc[-1], arc, sample)
    y = np.interp(z, sample, ys) + x * np.interp(
        z, [36, 37, 38, 40, 42, 42.7, 43.2], [0, 0, 0.008, 0.012, 0.017, 0.041, 0.027]
    )
    return x, y, -z


def proj(i, u, v):
    P = projection[i]
    x, y, z = world(u, v)
    a, b, c0 = [r[0] * x + r[1] * y + r[2] * z + r[3] for r in P]
    a = a / c0
    b = b / c0
    p0 = extrinsics.get(str(i), {})
    if p0.get("K1", 0):
        curve = 1 + p0["K1"] * (
            ((a - 0.5) / p0["fx"]) ** 2 + ((b - 0.5) / p0["fy"]) ** 2
        )
        a = (a - 0.5) * curve + 0.5
        b = (b - 0.5) * curve + 0.5
    return a, b, c0


# The reconstructed ledges and lunette edges vary a little across the room.
# These border adjustments follow the painted lines, including both strips
# of white-ground inscriptions. Output v is developed length down the arch.
def coords(i, w, h):
    v, u = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (v + 0.5) / h
    u = (u + 0.5) / w
    edge = [0, 0.09, 0.26, 0.40, 0.60, 0.74, 0.87, 1]
    left = np.interp(
        v, edge, [0.002, 0.004, -0.002, -0.004, -0.001, 0.005, 0.01, 0.006]
    )
    right = np.interp(
        v, edge, [0.036, 0.028, 0.011, -0.003, -0.007, -0.018, -0.013, -0.004]
    )
    xx = u + left * (1 - u) ** 5 + right * u**4
    top = 55 - 5 * np.sin(np.pi * u) + 24 * u**2
    bottom = 642 + 17 * u
    yy = (top * (1 - v) + bottom * v) / 720
    a, b, dep = proj(i, xx, yy)
    valid = (a >= 0.001) & (a <= 0.999) & (b >= 0.001) & (b <= 0.999) & (dep > 0.1)
    return np.float32(a), np.float32(b), valid


# Find overlapping strokes and plaster damage in high-pass images. Reject
# inconsistent forward/backward tracks and displacement outliers. Interpolate
# the displacement field on a coarse lattice to retain individual sign shapes.
def align(ref, src, overlap):
    h, w = src.shape
    yy, xx = np.indices((h, w), np.float32)
    pts = cv2.goodFeaturesToTrack(
        ref, 22000, 0.006, 8, mask=overlap.astype(np.uint8), blockSize=5
    )
    if pts is None:
        return 0.0, 0.0
    args = dict(winSize=(29, 29), maxLevel=2, criteria=(3, 40, 0.003))
    f, status, err = cv2.calcOpticalFlowPyrLK(ref, src, pts, None, **args)
    b, ok, _ = cv2.calcOpticalFlowPyrLK(src, ref, f, None, **args)
    r = (f - pts).reshape(-1, 2)
    x, y = np.int32(pts.reshape(-1, 2)).T
    take = (
        (np.maximum(np.abs(b - pts).reshape(-1, 2).max(1), 0) < 0.7)
        & (np.linalg.norm(r, axis=1) < 24)
        & status.ravel().astype(bool)
        & ok.ravel().astype(bool)
    )
    for sigma, limit in [(4.0, 3.6), (2.4, 1.65), (1.5, 1.2)]:
        S = np.zeros((h // 12 + 1, w // 12 + 1, 3), np.float32)
        np.add.at(
            S,
            ((y[take] + 6) // 12, (x[take] + 6) // 12),
            np.column_stack([r[take], np.ones(take.sum())]),
        )
        S = cv2.GaussianBlur(S, (0, 0), sigma)
        if sigma == 1.5:
            # Extend the local overlap offsets smoothly through unsupported margins.
            base = S
            for blur in (5.0, 12.0, 25.0):
                spread = cv2.GaussianBlur(base, (0, 0), blur)
                S += spread * 0.045
        field = S[:, :, :2] / np.maximum(S[:, :, 2:], 0.0000001)
        delta = cv2.remap(
            field, xx / 12, yy / 12, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
        )
        e = np.linalg.norm(delta[y, x] - r, axis=1)
        if sigma == 1.5:
            print(
                "fit",
                int(take.sum()),
                np.round(np.percentile(e[take], [50, 90, 99]), 2),
            )
        take &= e < limit
    return delta[:, :, 0], delta[:, :, 1]


def grey(pic):
    gray = cv2.cvtColor(pic, cv2.COLOR_BGR2GRAY)
    low = cv2.GaussianBlur(gray, (0, 0), 3.4)
    return cv2.addWeighted(gray, 1.0, low, -1.0, 128.0)


def register():
    w, h = 3000, 1500
    yy, xx = np.indices((h, w), np.float32)
    anchor = np.zeros((h, w), np.uint8)
    covered = anchor.copy()
    projections = {}
    for i in layers:
        a, b, valid = coords(i, w, h)
        source = cv2.imread(str(file(i)))
        H, W = source.shape[:2]
        raw = grey(cv2.remap(source, a * W - 0.5, b * H - 0.5, cv2.INTER_LINEAR))
        dx, dy = 0.0, 0.0
        if covered.any():
            inside = cv2.erode(covered * valid, (np.ones((31, 31), np.uint8)))
            print("image", i, end=" ")
            dx, dy = align(anchor, raw, inside)
        a, b = [
            cv2.remap(
                m, xx + dx, yy + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE
            )
            for m in (a, b)
        ]
        good = (a >= 0.001) & (b >= 0.001) & (a <= 0.999) & (b <= 0.999) & valid
        mask = good & (covered == 0)
        corrected = cv2.remap(raw, xx + dx, yy + dy, cv2.INTER_LINEAR)
        anchor[mask] = corrected[mask]
        covered[mask] = 1
        projections[i] = a, b, good
    print("empty pixels", np.sum(covered == 0))
    return projections


# Compensate the different cameras and patchy lighting with low-frequency
# gain and offset maps. Sample the dark sky and gold figures separately from
# the light border. These targets are display choices, not paint measurements.
def tone(img, valid, index):
    h, w = valid.shape
    rows, cols = 18, 36
    sampled = np.ascontiguousarray(img[::4, ::4])
    gy, gx = np.mgrid[0 : sampled.shape[0], 0 : sampled.shape[1]]
    ref = (valid[::4, ::4] > 0) & (gx * 0.004 >= 0.19) & (gx * 0.004 <= 2.8)
    arr = np.zeros((rows, cols, 9), np.float32)
    for j in range(rows):
        y = int((j + 0.5) * h / rows / 4)
        for i in range(cols):
            x = int((i + 0.5) * w / cols / 4)
            y1, y2 = max(0, y - 41), min(len(sampled), y + 41)
            x1, x2 = max(0, x - 47), x + 47
            crop = np.s_[y1:y2, x1:x2]
            val = gy[crop] / (h / 4)
            vis = ref[crop]
            upper = (val > 0.084) & (val < 0.427)
            lower = (val > 0.576) & (val < 0.907)
            group = sampled[crop][vis & (upper | lower)]
            if len(group) > 100:
                dark, gold = np.percentile(group, [5, 96], axis=0)
                arr[j, i, :6] = np.r_[dark, gold]
                arr[j, i, 6] = 1
            if j <= 2 or j >= rows - 3:
                edge = sampled[crop][vis & ((val < 0.045) | (val > 0.956))]
                if len(edge) > 40:
                    arr[j, i, 7] = np.percentile(edge.mean(axis=1), 83)
                    arr[j, i, 8] = 1

    def norm(lo, hi):
        tab = arr[:, :, lo : hi + 1]
        while np.any(tab[:, :, -1] == 0):
            avg = cv2.GaussianBlur(tab, (5, 5), 0.9)
            fill = (tab[:, :, -1] == 0) & (avg[:, :, -1] > 0.0001)
            if not fill.any():
                break
            tab[fill] = avg[fill] / avg[fill, -1:]
        return cv2.GaussianBlur(tab[:, :, :-1], (0, 0), 1.45)

    curves = norm(0, 6)
    white = norm(7, 8)
    dark, gold = curves[:, :, :3], curves[:, :, 3:]
    gain = np.clip(
        ([105, 160, 203] - np.array([28, 23, 21])) / np.maximum(gold - dark, 30),
        0.67,
        1.28,
    )
    add = ([28, 23, 21] - dark * gain) * 0.84
    extent = np.clip(210 / np.maximum(white, 10), 0.73, 1.25)
    if index in (256, 116, 141):
        gain *= np.array([0.78, 0.99, 1.01])
        add += np.array([2, 0, 0])
    if index in (280, 281):
        gain *= np.array([1.14, 1, 0.99])
    if index == 75:
        gain *= np.array([0.95, 1.01, 1.10])
        add += np.array([3, 0, -3])
    return np.float32(gain), np.float32(add), np.float32(extent)


def merge(projs, w=3000, h=1500):
    a = next(iter(projs.values()))[0]
    H, W = a.shape
    v, u = np.indices(a.shape, np.float32)
    u /= W
    v /= H
    selection = np.zeros_like(a)
    quality = np.zeros_like(a)
    for i in layers:
        a, b, ok = projs[i]
        dist = cv2.distanceTransform(np.uint8(ok), cv2.DIST_L2, 3)
        preference = {
            280: 3.0,
            281: 2.82 - 1.5 * ((u < 0.242) | (u > 0.718)),
            75: 1.79 + 0.48 * (u < 0.232),
            256: 1.86,
            116: 2.25,
            141: 1.5,
        }[i]
        q = preference * ok * np.minimum(1.0, dist / 58 + 0.00001)
        selection[q > quality] = i
        quality = np.maximum(quality, q)
    print("unmapped", np.sum(selection == 0), flush=True)
    shape = (h, w)
    mix = np.zeros((h, w, 3), np.float32)
    total = np.zeros((h, w), np.float32)
    for i in layers:
        inside = selection == i
        if not inside.any():
            continue
        a, b, ok = projs[i]
        ok = np.uint8(ok)
        img = cv2.imread(str(file(i)))
        ih, iw = img.shape[:2]
        sample = cv2.remap(img, a * iw - 0.5, b * ih - 0.5, cv2.INTER_LINEAR)
        gain, add, extent = tone(sample, ok, i)
        feather = cv2.GaussianBlur(inside.astype(np.float32), (0, 0), 9)
        feather = feather * ok
        oy, ox = np.where(feather > 0.0001)
        left = max(0, int(w * ox.min() / W) - 12)
        right = min(w, int(w * ox.max() / W) + 13)
        print(i, round(inside.mean(), 3), left, right, flush=True)
        col = np.arange(left, right, dtype=np.float32)
        for start in range(0, h, 240):
            stop = min(h, start + 240)
            row = np.arange(start, stop, dtype=np.float32)[:, None]
            sl = np.s_[start:stop, left:right]
            Y, X = np.broadcast_arrays(((row + 0.5) / h), ((col + 0.5) / w)[None, :])

            def interp(pic, mode=cv2.INTER_LINEAR):
                j, k = pic.shape[:2]
                return cv2.remap(
                    pic, X * k - 0.5, Y * j - 0.5, mode, borderMode=cv2.BORDER_REPLICATE
                )

            score = interp(feather)
            if score.max() <= 0:
                continue
            pixels = cv2.remap(
                img,
                interp(a) * iw - 0.5,
                interp(b) * ih - 0.5,
                cv2.INTER_LANCZOS4,
                borderMode=cv2.BORDER_REPLICATE,
            )
            blue = pixels * interp(gain) + interp(add)
            white = pixels * interp(extent)[:, :, None]
            whitezone = np.clip((np.abs(Y - 0.5) - 0.424) * 38, 0, 1)[:, :, None]
            blend = blue * (1 - whitezone) + white * whitezone
            mix[sl] += blend * score[:, :, None]
            total[sl] += score
    if np.min(total) <= 0:
        raise RuntimeError(
            "Uncovered pixels. Check input photo dimensions and orientation."
        )
    return np.uint8(np.clip(mix / np.maximum(0.00001, total[:, :, None]), 0, 255))


def main(width=8192):
    cv2.setNumThreads(4)
    p.mkdir(parents=True, exist_ok=True)
    v = merge(register(), width, width // 2)
    if not cv2.imwrite(str(p / "vault.png"), v, [cv2.IMWRITE_PNG_COMPRESSION, 2]):
        raise OSError("vault.png")
    return v


if __name__ == "__main__":
    main()
