"""KV9 image registration experiment. Run in the repository root.

See notes/kv9-multiview.md for environment, camera assumptions and caveats.
Only work/multiview is written. Registration and rendering use no site assets.
"""

import argparse
import concurrent.futures as cf
import itertools
import json
import math
import time
from pathlib import Path
from collections import Counter, defaultdict

import cv2
import networkx as nx
import numpy as np
from PIL import Image
import pycolmap as c

cv2.setNumThreads(1)
work = Path("work/multiview")
# Stable local ID : Wikimedia Commons file page ID. Category ordering changes.
PAGES = dict(tuple(map(int, pair.split(":"))) for pair in """
16:85661878 17:85671974 19:63428430 20:63428436 21:63428440 22:63428439
23:63428441 24:63428444 25:63428442 26:63428446 27:63428447 28:63428448
29:85672082 30:163769003 31:67069284 32:67069500 33:3572794 34:23478084
35:23478086 36:52672848 37:52670535 38:54334700 39:10472885 40:10472906
41:6428319 42:6428340 43:85662205 44:62472933 46:120045022 47:120045021
48:120045020 49:129456499 50:100503458 51:100503456 52:100503548 53:100503457
54:100503468 55:100503467 56:100503464 57:100503476 58:100503474 59:100503475
60:100503483 61:100503481 62:100503485 63:100503488 65:100503491 66:100503490
67:100503499 68:100503555 69:100503502 70:100503498 71:100503506 72:100505817
73:100503511 74:100503510 75:100503514 76:100503518 77:100503519 78:100503526
79:100503525 80:100503527 81:100503535 82:100503553 83:100503552 84:100503543
85:129456498 86:129456496 89:53882780 90:85662656 91:9623036 92:137169
93:27471948 99:163607022 100:79602723 103:107650669 104:148142099 105:148142084
106:148142094 107:148142100 109:85671933 110:85671950 111:85672000 113:180310733
114:180310737 115:180310741 116:180310747 117:180310752 118:180310756 119:180310761
120:180310763 121:180310766 122:180310772 123:180310773 124:180310784 125:180310787
126:180310791 127:180310803 128:180310805 129:180310808 130:180310811 131:180310813
132:180310814 133:180310817 134:180310818 135:180310824 136:180310828 137:180310831
138:180310835 139:180310838 140:180310845 141:180310851 142:180310855 143:180310858
144:180310863 145:180310865 146:180310866 147:180310869 148:180310872 149:180310877
150:180310879 151:180310885 152:180310888 153:180310891 154:180310895 155:180310898
156:180310902 157:180310909 158:180310912 159:180310916 160:180310920 161:180310922
162:180310926 163:180310931 164:180310936 165:180310938 166:180310940 167:180310949
168:180310951 169:180310956 170:180310961 171:180310965 172:180310968 173:180310972
174:180310981 175:180310983 176:180310986 177:180310989 178:180310992 179:180310996
180:180311000 181:180311003 182:180311007 183:180311012 184:180311014 185:180311021
186:180311026 187:180311030 188:180311032 189:180311036 190:180311040 191:180311044
192:180311046 193:180311051 194:180311055 195:180311058 196:180311067 197:180311073
198:180311082 199:180311089 200:180311096 201:180311104 202:180311110 203:180311114
204:180311122 205:180311127 206:180311133 207:180311143 208:180311153 209:180311163
210:180311168 211:180311174 212:180311180 213:180311186 214:180311192 215:180311196
216:180311198 217:180311203 218:180311208 219:180311212 220:180311217 222:180311223
223:180311229 224:180311233 225:180311235 226:180311239 227:180311243 228:180311245
229:180311248 230:180311253 231:180311257 232:180311260 233:180311263 234:180311266
235:180311269 236:180311272 237:180311275 238:180311278 239:180311284 240:180311289
241:180311298 242:180311301 243:180311305 244:180311309 245:180311314 246:180311319
247:180311324 248:180311328 249:180311335 250:180311338 251:180311345 252:180311347
253:180311353 254:180311357 255:180311360 256:180311364 257:180311369 258:180311376
259:180311381 260:180311384 261:180311387 262:180311391 263:180311393 264:180311397
265:180311401 266:180311403 267:180311408 268:180311411 270:122650964 271:122650971
272:122650970 273:122650972 274:122650978 275:122650977 276:122650979 277:122650981
278:122650982 279:122650987 280:122650986 281:122650992 282:122650995 283:122650994
284:122650997 285:122650998 286:122651006 287:122651005 288:122651007 289:122651010
290:122651012 291:122651011 292:122651021 293:122651018 294:122651020 295:122651024
296:122651025 297:122651027 302:295178 303:27533634 306:74789379 307:74789438
308:54315345 309:148142015 310:148142086 311:148142087 312:148142010 313:148142097
314:148142092 315:148142093 316:148142102 321:98708198
""".split())
SETS = {
    "upper": list(
        map(
            int,
            "19 20 21 50 84 113 114 124 133 142 176 187 198 209 220 232 243 254 270 271".split(),
        )
    ),
    "D": list(
        map(
            int,
            "19 20 21 22 23 25 50 51 142 153 164 172 173 174 175 183 272 295 296".split(),
        )
    ),
    "Dhold": list(
        map(
            int,
            "19 20 21 22 23 25 50 51 142 153 164 172 173 174 175 183 272 295 296".split(),
        )
    ),
    "Dspan": list(
        map(
            int,
            "19 20 21 22 23 25 50 51 84 109 110 113 142 153 164 172 173 174 175 177 182 183 272 293 294 295 296".split(),
        )
    ),
    "E-F": list(
        map(
            int,
            "29 43 51 52 53 54 55 56 57 58 59 60 61 82 83 85 90 109 110 177 178 179 182 183 188 190 191 192 193 194 196 199 200 201 202 203 204 205 206 273 274 287 288 289 290 291 292 294".split(),
        )
    ),
    "J": list(map(int, "16 49 67 68 69 70 71 73 74 75 76 77 78 79 99".split())),
    "J14": list(map(int, "16 49 67 68 69 70 71 73 74 75 76 77 78 79 99".split())),
    "J63": list(
        map(
            int,
            "16 26 27 28 49 67 68 69 70 71 73 74 75 76 77 78 79 99 104 115 116 117 118 119 120 121 122 123 125 128 129 130 131 132 134 135 136 137 138 139 140 141 143 146 147 148 149 150 151 152 154 155 156 157 158 159 247 248 249 250 251 252 253 255 256 257 260 261 262 263 264 268 313".split(),
        )
    ),
    "entrance": list(
        map(
            int,
            "33 34 35 36 37 38 39 40 44 89 91 92 100 103 113 243 302 303 306 307 308 321".split(),
        )
    ),
    "whole": list(PAGES),
    "plates": [
        280,
        281,
        256,
        116,
        75,
        141,
        248,
        119,
        278,
        262,
        137,
        247,
        134,
        115,
        130,
    ],
}
HOLDOUT = {"Dhold": 174, "J14": 75, "J63": 75}


def file(i):
    for d in (Path("work/kv9"), Path("work/v8/ceiling62"), work / "originals"):
        path = d / f"full{i}.jpg"
        if path.exists():
            return path
    return path


def acquire(batch, download):
    missing = [i for i in batch if not file(i).exists()]
    if not missing:
        return
    if not download:
        raise SystemExit(
            f"Missing originals {missing}. Pass --download to retrieve the Commons files."
        )
    import requests

    session = requests.Session()
    session.headers["User-Agent"] = (
        "ValleyOfTheKingsExhibit/1.0 (https://github.com/phyous/valley-of-the-kings)"
    )
    (work / "originals").mkdir(parents=True, exist_ok=True)
    for n in range(0, len(missing), 30):
        ids = missing[n : n + 30]
        params = dict(
            action="query",
            format="json",
            pageids="|".join(str(PAGES[i]) for i in ids),
            prop="imageinfo",
            iiprop="url|extmetadata",
            iiextmetadatafilter="LicenseShortName",
        )
        r = session.get(
            "https://commons.wikimedia.org/w/api.php", params=params, timeout=40
        )
        r.raise_for_status()
        records = r.json()["query"]["pages"]
        for i in ids:
            info = records[str(PAGES[i])]["imageinfo"][0]
            license_name = info["extmetadata"]["LicenseShortName"]["value"]
            if not (
                license_name in ("Public domain", "CC0")
                or license_name.startswith(("CC BY ", "CC BY-SA "))
            ):
                raise ValueError(
                    f"Check license for {i} before using {info['descriptionurl']}"
                )
            print(i, license_name, info["descriptionurl"], flush=True)
            time.sleep(4)
            raw = session.get(info["url"], timeout=60)
            raw.raise_for_status()
            if not raw.content.startswith(b"\xff\xd8"):
                raise ValueError(info["url"])
            file(i).write_bytes(raw.content)


def name(i):
    return f"{i:03}.jpg"


def num(s):
    return int(Path(s).stem)


def photo(i):
    out = idir / name(i)
    if out.is_file():
        return
    img = cv2.imread(str(file(i)))
    h, w = img.shape[:2]
    factor = min(1.0, 2000 / max(h, w))
    img = cv2.resize(
        img, (round(factor * w), round(factor * h)), interpolation=cv2.INTER_AREA
    )
    cv2.imwrite(str(out), img, [cv2.IMWRITE_JPEG_QUALITY, 97])


# Focal length in original image pixels. X20 sensor width 8.8 mm.
# Delso images use a 5DS R prior based on the native 8688-pixel side.
# Published crops and perspective edits can invalidate these assumptions.
def prior(i):
    with Image.open(file(i)) as im:
        ex = im.getexif()
        model = ex.get(272, "").strip()
        d = ex.get_ifd(34665)
        f = float(d.get(37386, 0))
        f35 = float(d.get(41989, 0) or 0)
        w, h = sorted(im.size, reverse=True)
        if model == "X20" and f:
            return (f / 8.8) * w
        if model == "Canon EOS 5DS R" and f:
            return (f / 36) * 8688
        if f35:
            return f35 * math.hypot(w, h) / math.hypot(36, 24)
        return 0


def prepare(batch):
    with cf.ThreadPoolExecutor(5) as pool:
        list(pool.map(photo, batch))
    print("prepared", len(batch), flush=True)
    opt = c.FeatureExtractionOptions(num_threads=7)
    opt.sift.max_num_features = 6144
    opt.sift.first_octave = 0
    c.extract_features(
        db,
        idir,
        image_names=[name(i) for i in batch],
        camera_mode=c.CameraMode.PER_IMAGE,
        extraction_options=opt,
        device=c.Device.cpu,
    )
    with c.Database.open(db) as d:
        for im in d.read_all_images():
            cam = d.read_camera(im.camera_id)
            i = num(im.name)
            f = prior(i)
            if f:
                with Image.open(file(i)) as pic:
                    cam.focal_length = f * max(cam.width, cam.height) / max(pic.size)
                cam.has_prior_focal_length = True
                d.update_camera(cam)
        print("features", d.num_images(), d.num_keypoints())


def match(pairs, sub="initial"):
    opt = c.FeatureMatchingOptions(num_threads=10)
    pairfile = p / f"{sub}.txt"
    pairs = sorted({tuple(sorted(pair)) for pair in pairs})
    pairfile.write_text("".join(f"{name(i)} {name(j)}\n" for i, j in pairs))
    pair = c.ImportedPairingOptions(match_list_path=pairfile, block_size=50)
    ver = c.TwoViewGeometryOptions()
    ver.ransac.random_seed = 17
    print("matching", len(pairs), flush=True)
    c.match_image_pairs(
        db,
        matching_options=opt,
        pairing_options=pair,
        verification_options=ver,
        device=c.Device.cpu,
    )


def graph(inputs):
    G = nx.Graph()
    G.add_nodes_from(inputs)
    with c.Database.open(db) as d:
        ids = {im.image_id: num(im.name) for im in d.read_all_images()}
        pairids, geo = d.read_two_view_geometries()
        for pair, t in zip(pairids, geo):
            i, j = (ids[k] for k in c.pair_id_to_image_pair(pair))
            n = len(t.inlier_matches)
            if n < 15 or i not in inputs or j not in inputs:
                continue
            G.add_edge(i, j, n=n, g=c.TwoViewGeometryConfiguration(t.config).name)
    return G


def run(label, inputs, minviews=3):
    print("mapping", label, len(inputs), inputs, flush=True)
    dst = p / label
    dst.mkdir(exist_ok=True)
    G = graph(inputs)
    print(
        "graph",
        G.number_of_edges(),
        Counter(d["g"] for a, b, d in G.edges(data=True)),
        [len(g) for g in nx.connected_components(G) if len(g) > 1],
    )
    print(
        "pairs",
        sorted(
            ((d["n"], a, b, d["g"]) for a, b, d in G.edges(data=True)), reverse=True
        )[:20],
    )
    opt = c.IncrementalPipelineOptions(
        min_model_size=minviews,
        num_threads=7,
        random_seed=17,
        extract_colors=False,
        max_model_overlap=2,
        min_num_matches=20,
    )
    opt.image_names = [name(i) for i in inputs]
    opt.mapper.random_seed = 17
    if label in ("J63", "entrance", "whole"):
        opt.ba_global_frames_ratio = 1.32
        opt.ba_global_points_ratio = 1.32
        opt.ba_global_max_refinements = 2
        opt.ba_global_max_num_iterations = 28
        opt.ba_local_max_refinements = 1
        opt.ba_local_max_num_iterations = 13
    if label == "upper":
        # A weaker baseline check for the isolated B/C photos.
        opt.mapper.init_min_tri_angle = 5
        opt.mapper.init_min_num_inliers = 45
        opt.mapper.abs_pose_min_num_inliers = 20
        opt.triangulation.ignore_two_view_tracks = False
    models = c.incremental_mapping(db, idir, dst, options=opt)
    for k, m in models.items():
        print(
            "model",
            label,
            k,
            m.num_reg_images(),
            m.num_points3D(),
            round(m.compute_mean_track_length(), 2),
            round(m.compute_mean_reprojection_error(), 2),
            sorted(num(m.image(id).name) for id in m.reg_image_ids()),
            flush=True,
        )
    return models


def cells(xy, cam):
    if len(xy) == 0:
        return 0
    mat = np.asarray(xy) / np.array([cam.width, cam.height])
    return int((np.histogram2d(*mat.T, bins=8, range=[[0, 1], [0, 1]])[0] >= 3).sum())


def stats(m):
    ids = m.reg_image_ids()
    images = {i: m.image(i) for i in ids}
    centers = {i: im.projection_center() for i, im in images.items()}
    obs = defaultdict(list)
    tracks = []
    valid = set()
    for k, pt in m.points3D.items():
        elements = pt.track.elements
        rays = pt.xyz - np.array([centers[e.image_id] for e in elements])
        rays = rays / np.maximum(1.0e-12, np.linalg.norm(rays, axis=1)[:, None])
        angle = float(np.degrees(np.arccos(np.clip((rays @ rays.T).min(), -1, 1))))
        tracks.append([len(elements), angle, pt.error])
        if len(elements) < 3 or angle < 3 or pt.error > 2:
            continue
        valid.add(k)
        for e in elements:
            obs[e.image_id].append(images[e.image_id].point2D(e.point2D_idx).xy)
    tr = np.array(tracks)
    views = []
    for i, im in images.items():
        code = num(im.name)
        f = prior(code)
        with Image.open(file(code)) as pic:
            f *= max(im.camera.width, im.camera.height) / max(pic.size)
        ratio = im.camera.focal_length / f if f else float("nan")
        views.append(
            [
                code,
                im.num_points3D,
                len(obs[i]),
                cells(obs[i], im.camera),
                round(ratio, 2),
                round(float(im.camera.params[-1]), 3),
                *np.round(centers[i], 2).tolist(),
            ]
        )
    return tr, sorted(views), valid


def report(folder):
    m = c.Reconstruction(folder)
    tr, views, valid = stats(m)
    print(
        folder,
        len(views),
        len(tr),
        round(m.compute_mean_track_length(), 2),
        round(m.compute_mean_reprojection_error(), 2),
        "two",
        len(tr[tr[:, 0] == 2]),
        "angle quartiles",
        np.round(np.percentile(tr[:, 1], [25, 50, 75]), 1),
        "robust",
        len(valid),
        "grid median",
        np.median([row[3] for row in views]),
        "f±25%",
        sum(abs(r[4] - 1) > 0.25 for r in views),
    )
    print("id tracks supported grid focal/prior k1 center_X center_Y center_Z")
    for row in views:
        print(*row)


# Vote for 2D-3D correspondences from verified pairs. Half the image
# cells fit the pose, the other half measure projection error. No points,
# poses or colours from this target went into the training reconstruction.
def hold(m, cid, dbfile):
    _, _, valid = stats(m)
    votes = Counter()
    with c.Database.open(dbfile) as d:
        target = d.read_image_with_name(name(cid))
        cam = d.read_camera(target.camera_id)
        xy = d.read_keypoints(target.image_id)[:, :2]
        for rid in m.reg_image_ids():
            ref = m.image(rid)
            assert num(ref.name) != cid
            if not d.exists_two_view_geometry(target.image_id, rid):
                continue
            for a, b in d.read_two_view_geometry(target.image_id, rid).inlier_matches:
                pt = ref.point2D(b).point3D_id
                if pt in valid:
                    votes[int(a), pt] += 1
    used = set()
    seen = set()
    pts = []
    for (n, k), count in sorted(votes.items(), key=lambda x: (-x[1], x[0])):
        if n not in used and k not in seen:
            pts.append((xy[n], m.point3D(k).xyz))
            used.add(n)
            seen.add(k)
    if len(pts) < 12:
        raise ValueError("Too few matches")
    uv, xyz = map(np.array, zip(*pts))
    train = (np.floor(8 * uv / [cam.width, cam.height]).sum(axis=1) % 2) == 0
    opts = c.AbsolutePoseEstimationOptions()
    opts.ransac.random_seed = 17
    opts.ransac.max_error = 4
    refine = c.AbsolutePoseRefinementOptions(
        refine_focal_length=True, refine_extra_params=True
    )
    prior = cam.focal_length
    if min(train.sum(), (~train).sum()) < 6:
        raise ValueError("Insufficient coverage")
    pose = c.estimate_and_refine_absolute_pose(uv[train], xyz[train], cam, opts, refine)
    if not pose:
        raise ValueError("No pose")
    error = np.linalg.norm(cam.img_from_cam(pose["cam_from_world"] * xyz) - uv, axis=1)
    error[~np.isfinite(error)] = 1e5
    good = error <= 4
    print(
        "Held",
        cid,
        "used",
        len(pts),
        "train",
        train.sum(),
        "test",
        (~train).sum(),
        "within4",
        good[~train].sum(),
        "median/p90",
        np.round(np.percentile(error[~train], [50, 90]), 2),
        "test cells",
        cells(uv[good & ~train], cam),
        "total cells",
        cells(uv[good], cam),
        "focal ratio",
        round(cam.focal_length / prior, 3),
    )
    return cam, pose["cam_from_world"]


def export(root, m, tests, dbfile, size=896):
    dest = p / root
    dest.mkdir(exist_ok=True)
    m.extract_colors_for_all_images(idir, 3)
    m.export_PLY(dest / "init.ply")

    def frame(i, cam, pose):
        T = np.eye(4)
        T[:3] = pose.inverse().matrix()
        T[:, 1:3] *= -1
        w, h = cam.width, cam.height
        nw, nh = [round(x * size / max(w, h)) for x in (w, h)]
        f = cam.focal_length
        k = cam.params[-1]
        # Crop just enough to avoid samples outside the rectified frame.
        zoom = 1 + max(0, k) * (0.5 * math.hypot(w, h) / f) ** 2
        fx, fy = f * zoom * nw / w, f * zoom * nh / h
        y, x = np.indices((nh, nw), dtype=np.float32)
        a, b = (x + 0.5 - nw * 0.5) / fx, (y + 0.5 - nh * 0.5) / fy
        r = f * (1 + k * (a * a + b * b))
        im = cv2.imread(str(idir / name(i)))
        out = cv2.remap(
            im,
            np.float32(r * a + cam.principal_point_x - 0.5),
            np.float32(r * b + cam.principal_point_y - 0.5),
            cv2.INTER_LANCZOS4,
        )
        target = f"{i:03}.png"
        cv2.imwrite(str(dest / target), out)
        return dict(
            file_path=target,
            transform_matrix=T.tolist(),
            fl_x=fx,
            fl_y=fy,
            w=nw,
            h=nh,
            cx=nw / 2,
            cy=nh / 2,
        )

    tr = [
        frame(num(im.name), im.camera, im.cam_from_world())
        for im in sorted(m.images.values(), key=lambda im: im.name)
        if im.has_pose
    ]
    test = [frame(i, *hold(m, i, dbfile)) for i in tests]
    (dest / "transforms_train.json").write_text(
        json.dumps(dict(ply_file_path="init.ply", frames=tr), indent=1)
    )
    (dest / "transforms_val.json").write_text(json.dumps(dict(frames=test), indent=1))
    print("train", len(tr), "test", len(test))


def scores(a, b):
    gauss = lambda im: cv2.GaussianBlur(im, (11, 11), 1.5)
    m, n = gauss(a), gauss(b)
    v1, v2, cov = gauss(a * a) - m * m, gauss(b * b) - n * n, gauss(a * b) - m * n
    ssim = (
        (2 * m * n + 0.01**2)
        * (2 * cov + 0.03**2)
        / ((m * m + n * n + 0.01**2) * (v1 + v2 + 0.03**2))
    )[5:-5, 5:-5]
    return -10 * np.log10(np.mean((a - b) ** 2)), float(np.mean(ssim))


def main():
    global p, db, idir
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("area", choices=list(SETS))
    parser.add_argument(
        "--download", action="store_true", help="Fetch missing originals only"
    )
    parser.add_argument(
        "--scores",
        type=Path,
        metavar="BRUSH_EXPORT",
        help="Read eval images instead of solving",
    )
    args = parser.parse_args()
    p = work / "replay" / args.area
    db = p / "sfm.db"
    idir = p / "photos"
    if args.scores:
        files = sorted(args.scores.glob("eval_*/*.png"))
        if not files:
            raise SystemExit("No evaluation frames found")
        for output in files:
            samples = [
                cv2.imread(str(f)).astype(np.float32) / 255
                for f in [p / "dataset" / output.name, output]
            ]
            print(output, "PSNR / SSIM", np.round(scores(*samples), 4))
        return
    batch = SETS[args.area]
    acquire(batch, args.download)
    if args.area == "plates":
        print("All fifteen painting originals available.")
        return
    idir.mkdir(parents=True, exist_ok=True)
    prepare(batch)
    match(itertools.combinations(batch, 2))
    target = HOLDOUT.get(args.area)
    models = run(args.area, [i for i in batch if i != target])
    if not models:
        print("No model initialized.")
        return
    for k in models:
        report(p / args.area / str(k))
    m = max(models.values(), key=lambda m: m.num_reg_images())
    if args.area == "Dhold":
        hold(m, target, db)
    if args.area == "J63":
        # Observed focal or radial outliers in this run. Review before reuse with other data.
        for im in list(m.images.values()):
            if im.has_pose and num(im.name) in {117, 125, 136, 148, 151, 264, 313}:
                m.deregister_frame(im.frame_id)
        for idx in list(m.point3D_ids()):
            if m.point3D(idx).track.length() < 3 or m.point3D(idx).error > 2:
                m.delete_point3D(idx)
    if args.area in ("J63", "J14"):
        print(m.summary())
        export("dataset", m, [target], db)


if __name__ == "__main__":
    main()
