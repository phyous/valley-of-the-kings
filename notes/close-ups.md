# What can you see at 8×?

Start with [the red writing under the gods in KV9](https://phyous.github.io/valley-of-the-kings/#kv9/a-doctor-with-a-torch). At 4×, look at the scratches that cut across the ink. At 8×, open Picture settings and switch Enhanced close-ups off and back on. The sharpness changes. The position of each letter should stay put. For evidence about a damaged stroke, compare the original picture and the early photograph in Sources.

## Looking along a wall

Three soft views in the upper passages have something in common. The camera was pointed down the corridor. A painted line could have plenty of samples in one direction and very few in the other. Sharpening both directions made streaks in the plaster more obvious.

The [edge audit](../tools/audit-focus.py) measured transitions along both axes in 2,974 WebP files before the rebuild and 3,042 afterwards, including the previews and material maps. We selected 27 surfaces in KV9, seven in KV17 and one in KV62 for [directional correction](../tools/focus.py). The regular colour fields, lighting, previews and relief data have other jobs. Their pixel counts alone are a poor guide to the clarity of a photograph.

For three views the first enlargement now happens in the camera frame, before stretching a narrow strip of the photograph into an upright wall or ceiling. The second pass works in the registered frame. The world coordinates, crop boundaries and positions of the reading targets stay fixed.

| KV9 detail | Previous fine grid | Current fine grid | Where to look |
| --- | ---: | ---: | --- |
| B, columns before the doorway | 7,654 × 2,738 | 8,960 × 4,400 | The ends of strokes along the broken edge of plaster in the [three overlapping views](../tools/b_walls.py) |
| C, beside the recess | 5,312 × 4,960 | 6,912 × 6,200 | Only about 325 pixel columns in [photograph 84](https://commons.wikimedia.org/wiki/File:KV9_Tomb_of_Ramses_V-VI_DSCF2935.jpg) cover the near strip |
| D, ceiling above the gate | 4,096 × 13,360 | 5,760 × 13,360 | [The dawn scarab](https://phyous.github.io/valley-of-the-kings/#kv9/the-first-push-of-the-morning) lies just beyond the edge of the sharp overhead view and depends on the [angled camera](../tools/corridor_d.py) |
| G, ceiling | 4,000 × 8,494 | 4,832 × 8,494 | The outlines of the gold figures on blue |

The directional filter changes luminance by at most 18 levels out of 255. It limits the correction to the local range with a two-level tolerance and suppresses weak streaks in the two most oblique strips. Across the 35 restored plates the highest mean absolute correction was 3.851 levels. After enlargement and reduction back to the corrected grid the highest mean error before encoding was 1.958. These bounds apply to separate steps. They say nothing about the shape of a feature smaller than a camera pixel.

During a close look, the viewer limits contrast recovery to the neighbourhood of each pixel before applying light. It tapers off with distance. Each visible surface can now use the fine or intermediate grid independently. The intermediate grids for restored surfaces come directly from the registered picture, so that a broad view does not require another generation of WebP compression.

## Earlier sampling study

In the earlier sampling study, for each of 168 modern story cameras we traced the central sightline to the nearest visible surface. For the 142 that hit a painted image we projected the triangle’s texture coordinates into the camera. We used the direction with the fewest texture samples per display pixel, since a panel at an angle can look sharp in one direction and blurred in the other. The comparison assumes the finest tiles have arrived.

| Test at 4× | Views with less than one texture sample per two display pixels before | After |
| --- | ---: | ---: |
| 1280 × 760, rendering scale 1.36 | 17 | 1 |
| 390 × 844, rendering scale 2 | 33 | 10 |

At 8× the median desktop ratio is 0.51 texture samples per display pixel. The closest views still involve enlargement. Sampling measures the density of the delivered image. A larger texture can contain the same amount of original camera information.

## Preserving the source

The first step was to go back to the largest available originals. On KV9’s `words` panel the input grid grew from 1,445 × 1,953 to 4,210 × 5,690 before enhancement. Thirteen of the seventeen surfaces selected in that study used direct perspective corrections. Four used lossless registered images from [Seti’s plate builder](../tools/kv17-plates.py), including an interpreted star pattern. The builder aligns different views before enlargement.

We compared [SPAN](https://arxiv.org/abs/2311.12770), [SwinIR](https://arxiv.org/abs/2108.10257) and interpolation on a small test of twelve details from the three tombs. We reduced 288-pixel square crops to 144 pixels, compressed them with WebP at quality 90 and compared their reconstructions with the held-out crops. Edge matches allowed one pixel of displacement.

| Method | Luminance PSNR | Edge recall | Edge precision |
| --- | ---: | ---: | ---: |
| Previous smoothing and Nomos SPAN | 30.64 dB | 78.4% | 98.1% |
| Lanczos 4 | 32.85 dB | 85.4% | 96.9% |
| Lighter smoothing and constrained clean SPAN | 33.20 dB | 85.6% | 97.4% |

This small synthetic test favoured a modest learned correction. The [perception and distortion trade-off](https://arxiv.org/abs/1711.06077) matters for an inscription. A plausible new line can change what a reader sees.

The [close-up pass](../tools/deep_zoom.py) uses the [clean SPAN weights](https://huggingface.co/oylo-io/2xSPAN_ch48_clean). It keeps 40% of a bounded difference from bicubic enlargement. Two rounds of [error feedback](https://arxiv.org/abs/1803.02735) remove changes that persist when the difference is reduced to the source grid. Each channel’s learned correction is then limited to about nine levels out of 255. In that earlier study, before WebP encoding, the largest per-image mean absolute error after shrinking back to the aligned input was 0.816 levels. That test measures fidelity to the input after perspective and colour correction. It cannot verify a missing letter or the depth of a chisel mark.

## Checks on the released assets

- [Registration check](../tools/check-tiles.py) decoded 2,166 fine tiles and 597 intermediate tiles for 117 surfaces. Across 4,107 joins the worst mean difference between the two encodings of the same overlap was 2.99 grey levels out of 255. The lowest correlation with the corresponding base image after resizing and smoothing was 0.9458.
- [Geometry check](../tests/uv.mjs) covered 554,814 painted triangles on 109 images in each era. No painted triangle interiors overlapped within an image or exceeded its bounds. The [photograph review](valley-verification.md) separately checked for two different photographs showing the same scene.
- [Reading check](../tests/anchors.mjs) found one placement for each of 736 English labels and a clear sightline to every target. This checks placement. The translations depend on the cited publications.
- [Browser walkthrough](../tests/zoom.mjs) opened all 197 stories at 4× and 8× in desktop WebKit and at 8× in mobile-emulated Chromium. The [corridor checks](../tests/kv9-floor.mjs) verify that the right photographs and full-size tiles arrive at the three close views in both eras. The checks cover loading, framing and image delivery. They do not measure performance on a physical phone.

See the [rebuild instructions](../README.md#regenerating-close-ups) and [recordings with measured relief](rendering.md).
