"""Corridor B south survey. Run from repo root, with the four original photos
in work/kv9. --preview only writes survey evidence under work/survey.

The common wall plane is estimated from photographic landmarks, not a depth
scan. The output image runs along the passage from Gate B to Gate C. v=0
follows the sloping wall/ceiling arris, v=1 sits 2.89 m below it. All cuts
are made after compositing, in this same coordinate system.
"""

import argparse
import json

import cv2 as cv
import numpy as np
from bd_south import BP, photo, ramp
from survey_b import OUT, B, H, L, density, publish, response

# From the existing 176 / 243 / 209 matching survey to a compact pixel frame.
M = np.float64([[0.5, 0, 1000], [0, 0.5, 65], [0, 0, 1]])
PROJECT = {k: M @ BP[k] for k in (243, 176, 209)}
# An extra view, 187, resolves Re-Horakhty and Osiris. Seeded using the disk,
# shoulders, hands and crowns, refined by normalized cross-correlation of
# 120x64 patches at 3x scale. 234/532 inliers at a 7 px RANSAC threshold.
PROJECT[187] = np.float64(
    [
        [0.562457827, 0.046893276, 323.419113],
        [0.00767901831, 0.430261971, 60.3673197],
        [-0.00000749476633, 0.000025453934, 1.00549044],
    ]
)
BASE = {
    "b-king": (764, 1024),
    "re": (1010, 1120),
    "b-wall": (1338, 864),
    "sleepers": (963, 864),
    "b-damage": (1041, 864),
}
PANELS = [(key, L - s0, L - s1) for key, s0, s1 in B["left"]]
# Observed corner positions on the common plane. Hold clear of the modern
# guardrail and crop inside the roof lip, including the end near the C jamb.
ROOF_X = [56, 390, 580, 910, 1150, 1480, 1730, 2160, 2460]
ROOF_Y = [10, 20, 26, 36, 47, 54, 61, 71, 78]
LOW_X = [62, 2494]
LOW_Y = [332, 470]


def plane(u, v):
    x0 = ROOF_X[0] + (ROOF_X[-1] - ROOF_X[0]) * u
    x1 = LOW_X[0] + (LOW_X[-1] - LOW_X[0]) * u
    y0 = np.float32(np.interp(x0, ROOF_X, ROOF_Y))
    y1 = LOW_Y[0] + (LOW_Y[-1] - LOW_Y[0]) * u
    return x0 + (x1 - x0) * v, y0 + (y1 - y0) * v


def project(m, u, v):
    a, b, c = m
    # The horizon of the oblique view lies outside its usable region.
    # Give parallel rays zero weight, without invalid divisions.
    denom = c[0] * u + c[1] * v + c[2]
    q = np.divide(1, denom, out=np.zeros_like(denom), where=denom != 0)
    return (a[0] * u + a[1] * v + a[2]) * q, (b[0] * u + b[1] * v + b[2]) * q


def coordinates(k, x, y):
    return project(np.float32(np.linalg.inv(PROJECT[k])), x, y)


def mix(x, coords):
    # The opposite-looking frames intersect along two diagonals at the roof.
    # Ramps live strictly within both camera footprints. Reject the reversed
    # (rear-facing) projective branch by its position on the common plane.
    x2, y2 = coords[176]
    x1, y1 = coords[243]
    x3, y3 = coords[209]
    x4, y4 = coords[187]
    central = ramp((x - 1000) / 82) * ramp((x2 - 2) / 18) * ramp((y2 - 2) / 32)
    return243 = ramp((x - 1510) / 72) * ramp((898 - x1) / 24) * ramp((y1 - 2) / 15)
    use176 = central * (1 - return243)
    use209 = ramp((x - 2140) / 60) * ramp((x3 - 2) / 10) * ramp((y3 - 2) / 12)
    use187 = (
        ramp((x4 - 2) / 97)
        * ramp((673 - x4) / 124)
        * ramp((y4 - 2) / 74)
        * ramp((selected_foot(x4) - y4) / 72)
    )
    return {
        243: (1 - use176) * (1 - use209) * (1 - use187),
        176: use176 * (1 - use209),
        209: use209,
        187: use187,
    }


def selected_foot(x):
    # The handrail in photo 187 starts about (0,696) and ends at (675,725).
    return 689 + 0.040 * x


def prepare(k):
    f = photo(k)
    assert max(f.shape) == 5712
    # In the far, raking entrance view some columns have 10 times more
    # vertical samples than horizontal. Limit streaks from the camera's
    # own sharpening before magnification. Keep full source dimensions.
    if k == 243:
        left = f[:, 3020:3820]
        smoothed = cv.GaussianBlur(left, (1, 11), 0, sigmaY=1.55)
        blend = ramp((3800 - np.arange(3020, 3820, dtype="float32")) / 540)[None, :, None]
        left[:] = np.uint8(left + (smoothed.astype("float32") - left) * blend + 0.5)
    lum = np.float32(cv.cvtColor(f, cv.COLOR_BGR2GRAY))
    delta = lum - cv.GaussianBlur(lum, (7, 3), 1.12, sigmaY=0.55)
    return np.uint8(np.clip(f + np.clip(delta * 0.5, -14, 14)[:, :, None] + 0.5, 0, 255))


def calibration(images):
    # Estimate a separate low-frequency exposure field on each projection.
    # Exclude all samples outside the actual overlaps, especially the rail.
    u = (np.arange(747, dtype="float32")[None, :] + 0.5) / 747
    v = (np.arange(145, dtype="float32")[:, None] + 0.5) / 145
    x, y = plane(u, v)
    coords = {k: coordinates(k, x, y) for k in PROJECT}
    weights = mix(x, coords)
    fields = {}
    for k, f in images.items():
        sx, sy = coords[k]
        p = cv.remap(f, sx * (5712 / 900), sy * (5712 / 900), cv.INTER_LINEAR)
        w = np.float32(weights[k] > 0.0001)
        low = cv.GaussianBlur(p * w[:, :, None], (0, 0), 12)
        low /= np.maximum(0.0001, cv.GaussianBlur(w, (0, 0), 12))[:, :, None]
        fields[k] = np.float32(np.clip([149, 176, 197] / np.maximum(low, 60), 0.65, 1.65))
    return fields


def compose(ppm):
    width, height = round(ppm * L), round(ppm * H)
    images = {k: prepare(k) for k in PROJECT}
    fields = calibration(images)
    wall = np.zeros((height, width, 3), np.uint8)
    owner = np.zeros((height, width), np.uint8)
    pixels = np.zeros((height, width), np.float32)
    u = (np.arange(width, dtype=np.float32)[None, :] + 0.5) / width
    border = {k: 9999 for k in PROJECT}
    coverage = {name: set() for name, *_ in PANELS}
    for j in range(0, height, 128):
        rows = slice(j, min(height, j + 128))
        v = (np.arange(j, rows.stop, dtype=np.float32)[:, None] + 0.5) / height
        x, y = plane(u, v)
        coords = {k: coordinates(k, x, y) for k in PROJECT}
        weights = mix(x, coords)
        assert np.max(np.abs(sum(weights.values()) - 1)) < 1e-5
        dominant = np.argmax(np.stack(list(weights.values())), axis=0)
        out = np.zeros((len(v), width, 3), np.float32)
        for chan, (k, a) in enumerate(weights.items()):
            f = images[k]
            valid = a > 0
            if not np.any(valid):
                continue
            for name, start, end in PANELS:
                if np.any(valid[:, round(start * ppm) : round(end * ppm)]):
                    coverage[name].add(k)
            xs = np.flatnonzero(np.any(valid, axis=0))
            c = slice(xs[0], xs[-1] + 1)
            sx, sy = coords[k][0][:, c], coords[k][1][:, c]
            use = dominant[:, c] == chan
            owner[rows, c][use] = k
            pixels[rows, c][use] = density(sx, sy, ppm)[use]
            sx, sy = sx * (5712 / 900), sy * (5712 / 900)
            selected = valid[:, c]
            padding = min(
                sx[selected].min(),
                sy[selected].min(),
                f.shape[1] - 1 - sx[selected].max(),
                f.shape[0] - 1 - sy[selected].max(),
            )
            border[k] = min(border[k], float(padding))
            if padding < 4:
                raise ValueError(f"Camera {k} overshoot at {j}, margin {padding}")
            p = cv.remap(f, sx, sy, cv.INTER_LANCZOS4)
            gain = cv.remap(
                fields[k],
                np.broadcast_to(u[:, c] * 747 - 0.5, sx.shape),
                np.broadcast_to(v * 145 - 0.5, sx.shape),
                cv.INTER_CUBIC,
                borderMode=cv.BORDER_REPLICATE,
            )
            balanced = p * gain
            if k == 243:
                # The far end was shot straight into the daylight. Keep the
                # luminance range of the direct view where the raking view
                # overstates shadows and compresses the horizontal detail.
                factor = 1 - 0.36 * ramp((x[:, c] - 1080) / -230)
                target = np.float32([149, 176, 197])
                balanced = (balanced - target) * factor[:, :, None] + target
            out[:, c] += balanced * a[:, c, None]
        wall[rows] = np.uint8(np.clip(out + 0.5, 0, 255))
    if not (owner > 0).all():
        raise ValueError("Uncovered samples")
    palette = {176: [83, 164, 228], 209: [184, 152, 87], 243: [131, 162, 96], 187: [109, 94, 192]}
    colors = np.zeros_like(wall)
    data = {}
    for i in PROJECT:
        area = owner == i
        colors[area] = palette[i]
        data[i] = {
            "area": round(100 * float(area.mean()), 1),
            "medianPxPerM": round(float(np.median(pixels[area]))),
            "minMarginPx": round(border[i], 1),
        }
    if ppm > 300:
        response("south", pixels)
    data["weak"] = round(100 * float((pixels < 100).mean()), 1)
    print(data)
    print(coverage)
    (OUT / "south-sources.json").write_text(
        json.dumps({k: sorted(a) for k, a in coverage.items()}, indent=2)
    )
    (OUT / "south.json").write_text(json.dumps(data, indent=2))
    dim = np.minimum(0.99, 0.44 + np.sqrt(pixels / 1000) * 0.6)
    colors = np.uint8(colors * dim[:, :, None])
    cv.imwrite(str(OUT / "south-mask.png"), cv.resize(colors, (1494, 289), interpolation=cv.INTER_AREA))
    cv.imwrite(str(OUT / "south.jpg"), cv.resize(wall, (2241, 434), interpolation=cv.INTER_AREA), [1, 96])
    return wall


def check_rim():
    """Compare the wall's top edge with the separately traced ceiling edge.

    Residuals are in model space. This tests registration, not survey accuracy.
    """
    from survey_b import OTHER, Y

    u = np.linspace(0, 1, 1001)
    x, y = plane(u, 0)
    foot_x, foot_y = plane(u, 1)
    residuals = []
    for i, idx in [(243, u < 0.62), (176, u >= 0.62)]:
        sx, sy = coordinates(i, x[idx], y[idx])
        step = 1 if i == 176 else -1
        trace = np.interp(sx, OTHER[i][::step], Y[::step])
        _, bottom = coordinates(i, foot_x[idx], foot_y[idx])
        residuals.extend(np.abs((sy - trace) / (bottom - sy) * H * 1000))
    stats = np.percentile(residuals, [50, 95, 100])
    print("South rim difference in model mm (p50/p95/max)", np.round(stats, 1))
    if not np.isfinite(stats).all() or stats[-1] > 25:
        raise ValueError("South wall and ceiling traces disagree by more than 25 model mm")


def run(preview=False):
    check_rim()
    OUT.mkdir(parents=True, exist_ok=True)

    ppm = 200 if preview else 900
    img = compose(ppm)
    if not preview:
        for panel, start, end in PANELS:
            chip = img[:, round(start * ppm) : round(end * ppm)]
            if panel == "b-king":
                # Keep at least the previous jamb's streaming dimensions.
                chip = cv.resize(chip, (1528, chip.shape[0]), interpolation=cv.INTER_CUBIC)
            publish(panel, chip, BASE[panel])


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", "--proof", action="store_true")
    ap.add_argument("--check-rim", action="store_true", help="Only compare wall and ceiling traces")
    args = ap.parse_args()
    if args.check_rim:
        check_rim()
    else:
        run(args.preview)
