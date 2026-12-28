# KV9 • Testing the photographs in three dimensions

A new view of a wall is useful only if marks on the wall stay put. We tested two different uses of the same photographs. Camera recovery gave good local constraints for the burial chamber. Gaussian splatting still turned small painted signs into streaks in an actual withheld photograph. The walk uses photographs projected onto geometry. No trained splats are shipped.

## What could be registered

[The registration script](../tools/kv9-multiview.py) records stable Wikimedia Commons page IDs for 280 candidate photographs from a pool of 322 files. The selection includes wider views of the site, detail studies and views across adjoining spaces. Maps, signs, known duplicate crops and unsuitable files were excluded where identified. There were 239 CC BY-SA 4.0, 14 BY-SA 2.0, 12 BY 3.0, seven BY-SA 3.0, six BY 2.0, one BY 4.0 and one public-domain file in the selected metadata. Check the file pages for current versions and terms. The [chamber credits](chamber-j.md#photographs-and-reuse) identify every photograph used in the final textures.

The CPU run found 2,418,980 SIFT features on upright images reduced to at most 2,000 pixels on the long edge. Among 39,060 possible pairs, 2,623 had at least 15 geometrically consistent matches. COLMAP classified 1,178 as calibrated, 899 as planar or panoramic and 546 as uncalibrated. The largest connected group contained 244 photographs. Matching a flat surface can connect two pictures without establishing its distance from either camera.

Incremental structure from motion used 20 minimum matches, one SIMPLE_RADIAL camera per image, focal estimates from EXIF where possible and independently refined lenses. The X20 prior uses an 8.8 mm sensor width. The EOS 5DS R prior uses its native 8,688-pixel width. Perspective edits and cropping can break both assumptions.

| Experiment | Inputs | Poses in largest model | 3D points | Mean error in px | Supported points | Image cells |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Whole selection | 280 | 194 | 97,648 | 0.91 | 82,548 | 45 |
| Entrance and setting | 22 | 3 | 38 | 0.20 | 33 | 4 |
| Corridor D and transitions | 19 | 10 | 481 | 0.86 | 304 | 7 |
| D with adjoining spaces | 27 | 18 | 3,481 | 0.96 | 2,986 | 18.5 |
| E and F | 48 | 41 | 22,518 | 0.88 | 18,161 | 43 |
| J, focused group | 15 | 15 | 7,019 | 0.82 | 6,626 | 47 |

Supported points require at least three observations, a maximum ray angle of at least 3° and a mean reprojection error of at most two pixels. The last column gives the median number of cells in an 8 × 8 image grid containing at least three such points. It measures image coverage, not the fraction of the room recorded.

The main model averaged 4.20 observations per point with a median maximum angle of 24.1°. Six further models had 5, 7, 4, 3, 3 and 3 poses, for 215 distinct registered images across all models. Fourteen cameras in the main model deviated over 25% from the focal estimate. The entrance remained disconnected. A 20-picture upper-passage test failed to give a useful baseline even after relaxing triangulation limits. In the smaller D group, eight of ten fitted focal lengths deviated over 25%, including one physically impossible estimate. Small residuals alone give no assurance of reliable depths.

## Reconstructing a withheld view

We omitted one photograph entirely from mapping and point colours, then matched it against the reconstruction. Features in alternating squares of an 8 × 8 checkerboard fitted the new camera pose, focal length and distortion. The other squares tested projection. Pairwise match filtering still used the target. This measures geometrical consistency on matched details, with no claim of independent survey accuracy.

| Target | Training poses | Test matches within 4 px | Median / 90th percentile in px | Successful cells of 32 |
| --- | ---: | ---: | ---: | ---: |
| [Corridor D, 174](https://commons.wikimedia.org/?curid=180310981) | 9 | 60 / 67 | 0.87 / 3.62 | 4 |
| [J vault, 75](https://commons.wikimedia.org/?curid=100503514) | 14 | 589 / 605 | 1.24 / 2.57 | 23 |
| Same J vault view, expanded inputs | 63 | 1,405 / 1,614 | 1.86 / 4.34 | 27 |

The 14-camera training map had 5,027 points. In the larger test 70 of 72 training images registered. We removed seven focal or radial outliers and filtered points with fewer than three observations or errors over two pixels, leaving 38,846 points. No colours from image 75 went into either training set. We used that photograph later for the separate photographic mosaic.

[Brush v0.3.0](https://github.com/ArthurBrussee/brush/releases/tag/v0.3.0) trained on Apple Silicon with Metal, spherical harmonics degree 2 and rectified views at 896 pixels on the long edge. The same 896 × 672 vault picture was the sole validation frame. Scores use sRGB channels and the entire rendered frame, with a five-pixel border excluded for the 11 × 11 Gaussian SSIM window, σ 1.5.

| Training views | Steps | Final splats | PSNR | SSIM |
| ---: | ---: | ---: | ---: | ---: |
| 14 | 3,500 | 260,000 | 16.16 dB | 0.345 |
| 63 | 7,000 | 680,000 | 17.41 dB | 0.425 |

The larger run improved the broad bands but still lost lettering. Exposure, visitor lighting, edited perspective and camera uncertainty all affect this comparison. One overhead view cannot validate movement around occluders or generalize to the other rooms. A stronger test needs overlapping sequences at different heights and lateral positions with consistent exposure, known scale and withheld paths.

## Bringing chamber J into the walk

The [Theban Mapping Project plan and sections](https://thebanmappingproject.com/sites/default/files/plans/KV09_0.pdf) guide the scene scale. We aligned the focused J cloud by a robust similarity fit to scene side walls at X ±6.52 m, an inner rear face at Z −42.67 m and the far recess at Z −47.28 m. The 99th percentile of cloud heights set Y +0.17 m. Plane residuals were 0.024 m at the median and 0.140 m at the 90th percentile, measured against the constraints used for fitting. The expanded reconstruction was aligned on common tracks. It shows small asymmetries and drift, particularly at the back of the recess. Neither fit supplies absolute measurements of hidden surfaces.

For perspective-corrected pictures we fitted a general 3 × 4 projection to the 3D tracks. Approximate camera centres in scene metres follow. The checks use alternating image cells as above.

| Local photograph | X | Y | Z | Within 4 px |
| --- | ---: | ---: | ---: | ---: |
| 67 | 0.14 | −2.77 | −31.48 | In fitted group |
| 99 | 1.96 | −4.09 | −37.25 | In fitted group |
| [277](https://commons.wikimedia.org/?curid=122650981) | 0.22 | −4.13 | −38.08 | 425 / 446 |
| [279](https://commons.wikimedia.org/?curid=122650987) | 0.31 | −4.06 | −38.01 | 86 / 90, limited area |
| [280](https://commons.wikimedia.org/?curid=122650986) | −0.01 | −3.80 | −37.70 | 931 / 958 |

Almost all of 278's matches lie on a single plane. The corresponding wall projection is useful even though the inferred camera centre varies markedly with the sample.

* [Vault](../tools/kv9_vault.py) unwraps the curve by arc length. With t running from Z −36.95 to −43.22 m, its approximate height is `−1.24 + 1.41 × (1 − |2t − 1|^3.6)^0.82`. Local corrections follow borders and matched details in overlapping views. The original central photograph 280 supplies about 33% of the selected pixels. Image 141 contributes only a narrow overlap. All 8,192 × 4,096 output positions are covered. Lighting and colour still vary across the joins.
* [Lunettes](../tools/kv9_lunettes.py) project the north and south walls from Y +0.17 to −4.57 m. A second north-wall view registered on 451 inliers restores part of the lower band. The stone box still hides much of the centre near the base.
* [Rear wall](../tools/kv9_west.py) uses the observed depth change of about half a metre on each side of the central pillars. Each panel covers two recessed bays, a projecting pier and its visible inner return. The two southern supplementary views align to the main image on 513 and 1,469 inliers. The opposite returns remain unseen. At six pixels per cm, cuts in the left plate are 0, 816, 1548, 1878 and 2808. The right plate reverses the widths. Wall height runs from Y −1.24 to −4.57 m. In the packed texture each 2,808-pixel band is rescaled to 2,568 pixels. The central pilasters and walls of K occupy separate strips between the two bands.

The wall tools output opaque RGB with unlettered plaster in missing areas and a separate coverage mask. Black marks unobserved regions or areas outside the wall. White includes surviving paint, real losses and repairs. The smoothing and brightness corrections adjust exposure, not the date or original colours of the paintings. No inscription should be inferred from a blank area.

### From registered views to the six textures

The three projection scripts below use 15 photographs. [Chamber J](chamber-j.md#photographs-and-reuse) lists all 19 source photographs, including credits, links and licences. The four additional files are R Prazeres 67 for the inner pillars, Diego Delso 277 and 279 for the central architecture and fractured granite, and Fabio Achilli 99 for the restored lid and the far wall of K. Image 99 carries [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). The other 18 carry [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Repeating the tests

Run from the repository root. The registration script reads local originals first. Only `--download` enables requests for missing files from Commons. Page IDs are stable but uploaded versions and licences should be reviewed before reuse. The photographic tools use frozen camera matrices and landmarks so they can run independently of a new solve. All outputs below stay under `work/multiview`.

```sh
M="$PWD/work/multiview"
python3.12 -m venv "$M/venv"
. "$M/venv/bin/activate"
export PYTHONDONTWRITEBYTECODE=1
python -m pip install pycolmap==4.2.1 numpy==2.5.5 scipy==1.18.1 pillow==13.0.0 \
    opencv-python-headless==5.1.0.95 networkx==3.7 requests==2.34.2
python tools/kv9-multiview.py plates --download
python tools/kv9_vault.py
python tools/kv9_lunettes.py
python tools/kv9_west.py
python tools/kv9-multiview.py J14 --download
python tools/kv9-multiview.py J63 --download
```

To pack the final textures separately, the [assembly script](../tools/chamber_j.py) expects the four additional originals at `work/kv9/full67.jpg`, `full277.jpg`, `full279.jpg` and `full99.jpg` in the same directory. Unlike these isolated tests, that step writes site images under `public/kv9` and high-resolution intermediates under `work/upper/hi`.

The other experiment names are `whole`, `entrance`, `upper`, `D`, `Dhold`, `Dspan`, `E-F` and `J`. Use the corresponding dataset and renders from the same solve. The initial runs reused one feature database across subsets. The script builds a fresh database per group. Feature ordering, outlier selection and solver variability can change the counts, especially for weak groups. A fresh J14 run again found 5,027 points and 586 of 605 matches within four pixels. Dhold repeated at 60 of 67.

The official Apache-2.0 macOS arm64 Brush release archive `brush-app-aarch64-apple-darwin.tar.xz` used here had SHA-256 `65b2631398c839be3c1d4d7160fe2326389dec87830aac0710985e6690a1048c`. After obtaining and verifying the release, put its extracted folder in the scratch directory. The two training subsets export Nerfstudio training and validation JSON plus a training-only initial point cloud.

```sh
B="$M/brush-app-aarch64-apple-darwin/brush_app"
export WGPU_BACKEND=metal RERUN_ANALYTICS=off
while read -r group steps stop interval fraction cap
do
    R="$M/replay/$group"
    "$B" "$R/dataset" --total-steps "$steps" --growth-stop-iter "$stop" \
        --refine-every "$interval" --growth-select-fraction "$fraction" --max-splats "$cap" \
        --sh-degree 2 --eval-every 500 --eval-save-to-disk \
        --export-every "$steps" --export-path "$R/brush"
    python tools/kv9-multiview.py "$group" --scores "$R/brush"
done <<'RUNS'
J14 3500 2450 70 0.20 260000
J63 7000 4550 110 0.125 680000
RUNS
```
