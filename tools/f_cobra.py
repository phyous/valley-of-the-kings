"""Project the uncovered coils in 196 into the occluded strip of photo 61.
Coordinates and authored readings use the original 1460 x 960 UV grid.
Run python tools/upper.py cobra from the project root.
"""

from f_walls import photo, smooth
import numpy as np
import cv2 as cv

W, H = 1460, 960
M = 4000 / 900


def src61(k=1):
    return cv.getPerspectiveTransform(
        np.float32([[0, 0], [W, 0], [W, H], [0, H]]) * k,
        np.float32([[0, 119], [864, 97], [818, 642], [1, 509]]) * M,
    )


def src196(k=1):
    v = np.float32(
        [
            [426, 364],
            [398, 401],
            [371, 442],
            [340, 501],
            [443, 704],
            [414, 753],
            [389, 809],
            [352, 869],
            [448, 168],
            [498, 128],
            [477, 579],
            [488, 389],
        ]
    )
    u = np.float32(
        [
            [610, 418],
            [455, 404],
            [315, 398],
            [176, 375],
            [710, 866],
            [528, 824],
            [391, 805],
            [243, 776],
            [771, 193],
            [1220, 290],
            [1015, 880],
            [1077, 620],
        ]
    )
    mat, _ = cv.findHomography(u * (900 / 1280) * M, np.float32((v + [0, 1500]) * 0.375 * 5712 / 900))
    return mat @ src61(k)


def warp(a, m, k=1):
    return cv.warpPerspective(
        a, m, (round(W * k), round(H * k)), flags=cv.INTER_LANCZOS4 | cv.WARP_INVERSE_MAP
    )


def mask61(k=1):
    mask = np.zeros((3000, 4000), np.uint8)
    for s, e, h in [
        ((0, 324), (905, 585), 55),
        ((246, 391), (232, 676), 37),
        ((521, 465), (503, 677), 37),
        ((774, 546), (754, 675), 41),
    ]:
        cv.line(
            mask,
            tuple((np.array(s) * M).astype(int)),
            tuple((np.array(e) * M).astype(int)),
            255,
            int(M * h),
        )
    return warp(mask, src61(k), k)


def hp(a, s=1.3):
    y = cv.cvtColor(a, cv.COLOR_BGR2GRAY).astype(np.float32)
    y = cv.GaussianBlur(y, (0, 0), s)
    dx = y - cv.GaussianBlur(y, (0, 0), 14.0)
    return np.clip(dx / (4 + cv.GaussianBlur(abs(dx), (0, 0), 20)), -3, 3)


# Refinement from high-pass ECC in the non-occluded overlap.

matrix = np.array(
    [
        [1.02788507938385, 0.06490279734134674, -47.259788513183594],
        [0.006543847266584635, 1.0065468549728394, -2.881068468093872],
        [-8.138312296068761e-06, 3.2128107704920694e-05, 1],
    ]
)


def spatial(x, r):
    h, w = x.shape[:2]
    y = cv.resize(x, (w // 8, h // 8), interpolation=cv.INTER_AREA)
    return cv.resize(cv.GaussianBlur(y, (0, 0), r / 8), (w, h), interpolation=cv.INTER_CUBIC)


def match(a, b, mask):
    # Masked normalized correlation on a 15 px grid. Remove inconsistent
    # displacements before interpolating across areas hidden in source 61.
    x, y = hp(a), hp(b)
    pts = []
    for v in range(233, H - 34, 15):
        for u in range(31, W - 31, 15):
            t = x[v - 24 : v + 24, u - 31 : u + 31]
            ok = np.float32(mask[v - 24 : v + 24, u - 31 : u + 31] == 0)
            if ok.mean() < 0.55 or t.std() < 0.22:
                continue
            m = 22
            region = y[max(0, v - 24 - m) : v + 24 + m, max(0, u - 31 - m) : u + 31 + m]
            cc = cv.matchTemplate(region, t, cv.TM_CCORR_NORMED, mask=ok)
            _, score, _, (px, py) = cv.minMaxLoc(cc)
            dx = px - min(m, u - 31)
            dy = py - min(m, v - 24)
            if score > 0.4 and max(abs(dx), abs(dy)) < m:
                pts.append((u, v, dx, dy, score))

    def smooth(valid, r):
        weights = np.zeros((H, W), np.float32)
        offsets = np.zeros((H, W, 2), np.float32)
        for u, v, dx, dy, score in valid:
            w = (score - 0.34) ** 2
            weights[v, u] = w
            offsets[v, u] = [dx * w, dy * w]
        top = spatial(offsets, r)
        bottom = spatial(weights, r)
        return top / np.maximum(0.000006, bottom[:, :, None])

    valid = pts
    for r, maxd in [(95, 13), (68, 9), (46, 7)]:
        disp = smooth(valid, r)
        valid = [p for p in pts if np.linalg.norm(disp[p[1], p[0]] - p[2:4]) < maxd]
    print("correspondences", len(pts), len(valid))
    return smooth(valid, 58)


def project(k):
    # Matched local displacement is evaluated on the native image only
    # once. No intermediate Lanczos samples are used for the final colour.

    a = warp(photo(61), src61(k), k)
    b = warp(photo(196), src196(k) @ np.diag([k, k, 1]) @ matrix @ np.diag([1 / k, 1 / k, 1]), k)
    mask = mask61(k)

    def shrink(q):
        return cv.resize(q, (W, H), interpolation=cv.INTER_AREA)

    disp = match(shrink(a), shrink(b), shrink(mask))
    flow = cv.resize(disp, (W * k, H * k), interpolation=cv.INTER_CUBIC) * k
    flow[..., 0] += np.arange(W * k, dtype=np.float32)
    flow[..., 1] += np.arange(H * k, dtype=np.float32)[:, None]
    mat = src196() @ matrix @ np.diag([1 / k, 1 / k, 1])
    b = cv.remap(photo(196), cv.perspectiveTransform(flow, mat), None, cv.INTER_LANCZOS4)
    mask = np.zeros((3000, 4000), "uint8")
    for s, e, h in [
        ((0, 326), (905, 585), 47),
        ((241, 391), (234, 676), 37),
        ((518, 465), (502, 677), 37),
        ((778, 546), (754, 675), 39),
    ]:
        cv.line(
            mask,
            tuple((np.array(s) * M).astype(int)),
            tuple((np.array(e) * M).astype(int)),
            255,
            int(M * h),
        )
    mask = warp(mask, src61(k), k)
    return a, b, np.float32(mask > 5)


def blend(a, b, mask, k):
    w = 1.0 - mask
    r = 50 * k
    valid = np.float32(w * (b[:, :, 1] > 50))
    denominator = np.maximum(spatial(valid, r), 0.01)

    def mean(x):
        return spatial(x * valid, r) / denominator

    x = np.float32(a)
    y = np.float32(b)

    def light(rgb):
        return cv.cvtColor(rgb, cv.COLOR_BGR2GRAY)

    # Fit local changes of illuminant and contrast from matched stone.
    xa = light(x)
    ya = light(y)
    meanx = mean(xa)
    meany = mean(ya)
    sx = np.sqrt(12 + mean((xa - meanx) ** 2))
    sy = np.sqrt(12 + mean((ya - meany) ** 2))
    factor = np.clip(0.91 * sx / sy, 0.40, 1.5)
    sat = cv.GaussianBlur(y[:, :, 2] - y[:, :, 0], (0, 0), 1.5 * k)
    satX = x[:, :, 2] - x[:, :, 0]
    satGain = np.clip(
        np.sqrt((20 + mean((satX - mean(satX)) ** 2)) / (20 + mean((sat - mean(sat)) ** 2))), 0.75, 1.42
    )
    for i in range(3):
        dx = x[:, :, i] - xa
        dy = y[:, :, i] - ya
        x[:, :, i] = meanx + (ya - meany) * factor + mean(dx) + (dy - mean(dy)) * satGain
    edge = cv.distanceTransform(np.uint8(w), cv.DIST_L2, 5) / k
    alpha = 1 - smooth(edge / (33 + 9 * k))
    # De-emphasize the oblique photograph's low-frequency relief highlights.
    for i in range(3):
        low = cv.GaussianBlur(x[:, :, i], (0, 0), 2.2 * k)
        # Retain the large pigment marks; temper the sunlit ridges of 196.
        high = x[:, :, i] - low
        x[:, :, i] = low + 0.52 * high
    # Directional colour matching on the wing beside the coils.
    def direct(q):
        s = cv.resize(q, None, fx=1 / (3 * k), fy=1 / (3 * k), interpolation=cv.INTER_AREA)
        kernel = np.zeros((119, 145), np.float32)
        cv.line(kernel, (0, 0), (144, 118), 1, 2)
        kernel = cv.GaussianBlur(kernel, (0, 0), 3.1)
        kernel /= kernel.sum()
        return cv.resize(cv.filter2D(s, -1, kernel), (W * k, H * k), interpolation=cv.INTER_CUBIC)

    weight = direct(valid)
    guide = direct(a * valid[:, :, None]) / np.maximum(0.045, weight[:, :, None])
    ramp = np.arange(W * k, dtype=np.float32) / k
    f = smooth((ramp - 927) / 141) * smooth((weight - 0.08) / 0.28)
    x += f[:, :, None] * np.clip(guide - cv.GaussianBlur(x, (0, 0), 5 * k), -42, 52) * 0.53
    x += f[:, :, None] * np.clip(cv.GaussianBlur(x, (0, 0), 3 * k) - x, -35, 50) * 0.19
    # Continue the lighting and pigment density of the uncovered coils
    # along the grain; keep the photographs' own detail throughout.
    w0 = int(W * k * 0.648)

    def smooth_dir(f):
        q = cv.resize(f, (w0, H * k // 12), interpolation=cv.INTER_AREA)
        return cv.resize(cv.GaussianBlur(q, (0, 0), 1.58 * k, sigmaY=5.2 * k), (w0, H * k))

    per_column = smooth_dir(valid[:, :w0])
    for i in range(3):
        guide = smooth_dir(a[:, :w0, i] * valid[:, :w0]) / np.maximum(0.05, per_column)
        ratio = np.clip(per_column / 0.214, 0, 1)
        ratio *= 1 - smooth((np.arange(w0) / k - 825) / 120)
        col = x[:, :w0, i]
        ref = cv.GaussianBlur(col, (0, 0), 5 * k)
        delta = np.clip(guide - ref, -78, 58)
        x[:, :w0, i] = col + 0.95 * ratio * delta
    return np.uint8(np.clip(a + (x - a) * alpha[:, :, None], 0, 255))


def finish(a):
    lum = 172
    avg = np.mean(cv.resize(a, (100, 100)), axis=(0, 1))
    factor = lum * np.float32([0.837, 0.99, 1.088]) / np.float32(avg)
    x = a * factor
    x = (x - lum) * 1.1 + lum
    x = x + (x - cv.GaussianBlur(x, (0, 0), 1.3)) * 0.13
    return np.clip(x, 0, 255).astype("uint8")


def cobra():
    k = 2
    a, b, m = project(k)
    return finish(blend(a, b, m, k))
