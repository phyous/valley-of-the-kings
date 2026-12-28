# KV9 photographic registration and reuse

This inventory addresses three different causes of apparent repetition. Painters often drew many similar gods or signs in succession. Two camera angles can include the same stretch of wall. A reconstructed surface can also repeat a photograph at the edge of its texture. Only the last two require adjustments.

The audit compared the upright source photographs, the rectified WebP plates and the placement of the plates along the route. The review used contact sheets, matched distinctive local features with SIFT and tested a common perspective transform with RANSAC. Repeated strokes alone can yield misleading matches. The tests also checked the spread of correspondences and the alignment of damaged plaster, figure outlines and register lines. A match count describes this run at these resolutions. Absence of matches is weak evidence on a foreshortened, eroded or poorly lit wall.

## Two joins with measured registration

**Corridor B, right wall.** Photographs 176 and 198 both include a walking figure whose foot meets an outstretched hand. Three small baskets and the loops below them also recur. The match between `upper-guide` and `upper-b-sun` had 301 inliers. The normalized guide coordinates run from the upper left. Multiplying the column vector [x, y, 1] by this matrix and dividing by its third component gives coordinates in the wider view.

```text
 0.49131899  -0.08140414   0.85882998
-0.02657355   0.76565533   0.19877174
 0.03708569  -0.05254078   1
```

The cut follows guide x = .003, y = .002–.974. That line runs from (.8601, .2002) to (.8230, .9953) on the wider view. A vertical crop in both images would split the figures. [The coordinate function](../src/entrance.js) projects each row of the wide panel to the cut. Only the join is registered. Extending this transformation across the entire wide panel would demand pixels outside the photograph. Some painted enclosures at the very top are outside the new crop. The reading for the enclosures points to the upright examples on the left. The hand and baskets now use the close photograph. The opposite entrance wall shows different groups in `upper-re` and `upper-b-wall`.

**Chamber E, Book of Caverns.** The original 50-pixel crossfade between two independently rectified photos cut through the walking group in the upper register. The two halves were missing part of the central figure, and the text and register boundaries failed to meet below. The [replacement plate](../tools/caverns.py) uses a common wall plane from 1,403 matching points in photographs 52 and 53. It draws the complete central group from 52 and matches the broad lighting in a shared strip from 54.5% to 61% of the width. That strip lies within the valid area of both originals. No mirrored border contributes paint. In 120-pixel samples near the old join, offsets between the registered projections measured zero or one pixel in each direction on the 2,212 × 1,340 plate.

The base and close-up images now use the same transform. The close-up bake returned a 0.999 correlation after tonal calibration. The 7,300 × 4,422 output uses the existing 24 detailed and six intermediate tiles. This correlation checks consistency between zoom levels. The numerical resolution includes interpolation and enhancement. The hearts, hanging figures and Nut’s caption were relocated in the reading index.

To reproduce just this plate in the project’s image-processing environment, place the originals listed in [the source manifest](../tools/originals.json) under `work/kv9` and use the model described in the project README. Run from the repository root.

```sh
python tools/caverns.py
python - <<'PY'
from tools import overview, upscale
key = 'kv9/caverns'
overview.reduce_plate((key, upscale.bake(key)))
PY
```

## Placement checks and changes

The coordinates below use each upright photograph, with the origin at the top left. The [survey and photograph comparison](kv9-verification.md) records the evidence for the placement of the two bands on the first pillars, the distinct vultures over the doorways and the compound jamb of gate J.

| Location | Evidence and handling |
| --- | --- |
| Upper walls | A 38 cm strip of `columns`, y = .77–.975, formerly ran below every upper panel. Plain rock now fills the area hidden in the source by the modern railing. The actual plate appears once on the north wall of F. |
| Corridor C | The oblique view `upper-c-east` appears to include the boat, standards and procession seen in `upper-court`. The model keeps x = .671–.99 of the oblique shot, including the double border and larger figure beside it. The high recesses use the two sides of photograph 84. |
| D and E | The last 4–7% of `upper-name` overlaps the start of `upper-rod` in 111 matched features. The central crop x = .25–.76 excludes it. The low southern recess in D uses a fragment of 174. Its northern counterpart lacks photographic coverage in this reconstruction. |
| Gates D, E and F | Photographs 50, 175 and 177 identify the birds by their neighbouring ceilings. The gate F image comes from the narrow underside between the wall facing the viewer and the pillars behind it. The bird in 175 moves to gate E and the bird in 50 to gate D. |
| Pillared chamber | The end of `osiris` overlaps the start of `libate` in 60 matched points. The latter starts at x = .115. The clearer `horus` contains virtually all of the retired `back`, with 64 matched features. The band over Khonsu now uses the figures from photograph 188. Its counterpart from 205 belongs above Ptah. |
| Ramp | `coils` came directly from columns 206–590 of the 1,460-pixel `cobra` image. The five repeats on each wall have been removed. The reading now uses the matching area on `cobra`. The opposite side uses `snake-b`. A softer strip remains where another view filled in part of the serpent obscured by the rail. |
| Lower corridors | G uses one pass each of `boats` and `rites`. The visitor graffiti stay on their boat photograph. H and I formerly repeated `amduat` and `words`. Additional photographs cover adjoining sections. Across the step in the ceiling of H the top edge of the photograph is clipped so the registers line up. The two views on each side of I now meet on one flat wall. |
| Ceilings | The ceilings of B, C and D formerly used 4, 4 and 2 repeats. The two views of B now combine in one plate. The shot of C runs crosswise and covers 6 m. The side field of `stars` in F now covers only part of one side. Both sections of `vulture` meet at v = .82 with matching horizontal orientation. |
| Ceiling edges | The upper corners of the original transforms for `g-sky` and `sun-disc` lay outside the camera frame. The model restricts them to x = .061–.930 and .050–.947 respectively at all zoom levels. |
| Fittings | Two parts of a 1,940-pixel strip from photograph 201 overlap by 130 pixels in the blended `cedar` sample. Only construction materials such as `planks`, `rock` and `cedar` can repeat. |

Run `node tests/uv.mjs` to test both eras. The test checks the 81 painted KV9 plates for missing or non-finite coordinates, degenerate triangles, sampling outside the image and overlapping triangle interiors. It allows touching edges and disjoint crops of the same image. A different photograph can contain the same patch of wall, so visual and feature comparisons remain necessary. The checks include the photographic view into J. They cannot verify depth beyond that threshold.

## Source coverage

Numbers identify upright full photographs in [the lower manifest](../tools/originals.json) and [the upper manifest](../tools/upper.json). The [rectification tables](../tools/rectangles.json) and [upper crop script](../tools/upper.py) give the corners. The first five rows omit the prefix `upper-`. These locations describe the model. A single camera view can cover several surfaces, and the original location of an isolated detail is less certain than a view showing both walls and a doorway.

| Group | Source photographs and plates |
| --- | --- |
| B | 176 and 243 b-sky · 176 b-wall and b-sun · 187 re · 198 guide · 243 b-script and b-damage · 232 sleepers · 220 cartouche · 254 inset |
| C | 84 c-east, c-west, c-names, c-band and c-alcove · 114 serpent · 124 court · 133 c-sky · 142 osiris · 153 rod |
| D | 142 d-sky, post, d-jamb and d-lintel · 164 name · 172 captives · 173 praise · 174 d-east, d-west and d-recess |
| Gate E | 174 lintel and e-jamb · 175 wing |
| Additional lower walls | 207 passengers · 222 h-boat and h-descent · 235 h-procession · 238 i-corner · 244 i-names |
| Doorways and E | 50 frontal · 51 jamb-l, jamb-r, crown and night · 52 and 53 caverns · 54 gates · 177 f-soffit |
| F piers | 56 litany · 57 praise · 82 after and rear · 110 king and incense · 188 blue and frieze-l · 194 ptah · 203 thoth · 205 frieze and horus |
| F surroundings | 59 offer · 61 and 196 cobra · 83 nut · 190 osiris · 193 columns · 196 libate and snake-b · 199 stars · 201 guardians and cedar · 203 rock · 208 planks |
| Descent, G, H and I | 63 vulture · 65 gate-h · 80 g-sky · 210 passage · 212 rites · 216 boats · 224 h-sky · 225 amduat · 234 sun-disc and crossing · 237 spell · 242 words · 67 threshold |

Potential replacements 191 and 192 reproduce parts of `columns` with 618 and 539 matches. Photograph 202 is a detail of `guardians` with 202 matches. They would add close detail but little new coverage. Photographs 14, 178 and 179 show the chamber E composition again. The wider view in 179 includes material below the main panel and a modern rail.

The steeply angled views of C, the small D ceiling crop, the side stars and some reverse pillar faces have limited real detail. Enlarging them cannot resolve individual signs reliably. The [379 reading regions](kv9-overlay.md) address 81 plates including the view into J. The photographs establish what is visible. They do not establish exact wall distances, the ancient colours or the wording of damaged passages. See [the room notes](kv9.md) for historical sources, photographic credits and limits of the reconstruction.
