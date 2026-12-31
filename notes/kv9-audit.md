# KV9 photographic registration and reuse

The walk runs from gate B through chamber I to the viewing platform inside burial chamber J. The [survey plan and longitudinal section](https://thebanmappingproject.com/sites/default/files/plans/KV09_0.pdf) constrain the architecture. The numbered photographs below supply individual surfaces. We call the left wall on the inward walk south and the right wall north, following the [tomb inventory](https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi). Coordinates in metres refer to the model. Its origin is on the floor at the entrance to the pillared hall F. The inward walk goes towards decreasing z.

This inventory addresses three different causes of apparent repetition. Painters often drew many similar gods or signs in succession. Two camera angles can include the same stretch of wall. A reconstructed surface can also repeat a photograph at the edge of its texture. Only the last two require adjustments.

The audit compared the upright source photographs, the rectified WebP plates and the placement of the plates along the route. The review used contact sheets, matched distinctive local features with SIFT and tested a common perspective transform with RANSAC. Repeated strokes alone can yield misleading matches. The tests also checked the spread of correspondences and the alignment of damaged plaster, figure outlines and register lines. A match count describes this run at these resolutions. Absence of matches is weak evidence on a foreshortened, eroded or poorly lit wall.

## Joins with measured registration

**Corridor B, both walls.** In the earlier reconstruction, matching the close view of a hand to the wider photograph set the crop for a whole panel. This cut off the heads of the procession near the ceiling. The [shared dimensions](../src/survey.json) now put the origin of the painted band at gate C, z = 30.74 m. The band runs 14.94 m towards the entrance and extends 2.89 m down from the sloping ceiling. Each wall is assembled in full before cutting the three northern and five southern plates for streaming. The four entrance stories use distances along these surfaces.

**Right wall and ceiling.** The [projection](../tools/survey_b.py) follows the same edge in photographs 176 and 243 for the top of the wall and the side of the ceiling. Both long views also show the gold border across the passage. Photograph 209 supplies the text nearest gate C. The walking figure whose foot meets an outstretched hand ties 198 to the wider view. This close-up contributes detail inside `upper-b-sun`. The standing figure closer to daylight in `upper-guide` comes from the much more oblique view in 243.

**Left wall.** The [south wall projection](../tools/south_survey.py) uses the long views in 176 and 243, the return to gate C in 209 and the close view of the falcon god in 187. The disk, hands and shoulders help locate the close-up. The king beside the falcon survives in 243 at a much shallower angle. Comparing the upper edge of this wall with the independent ceiling trace at 1,001 positions gave a maximum difference of 17.7 mm in model space. This measures agreement between two reconstructions of the same corner. It cannot establish the physical accuracy of the survey.

At each location the coverage maps estimate how many source pixels span a metre along the less resolved direction, before enlargement. The fraction below 100 pixels per metre is 35.1% on the right, 33.1% on the left and 59.2% overhead. These figures explain why fine signs near the entrance still need better photographs.

**Gate C.** Photograph 209 shows the winged lintel, both jambs, the underside of the lintel and the two inner faces of the opening. The [doorway projection](../tools/gate_c.py) uses their shared corners. The bee, the scar in the cartouche and the lower disk in photograph 220 match the inside left face. The strip of titles previously displayed on the entrance wall now appears here with its five readings. The steep angle of 209 limits the precision of that placement.

**Corridor C, north wall.** The yellow enclosures in 232 also appear in the view through C in 19. The [procession beside the high recess](../tools/c_registers.py) uses 232 below the feet of the standing gods. The row above that line falls largely outside 232. Photographs 84 and 209 supply the upper row at a more oblique angle. Fine strokes in it have less photographic detail than those below.

**Corridor C, the high south recess.** Photograph 209 shows the walking figures as one enters C. The same figures in 84 stand just before the opening. Their image occupies u = 0–.375 of `upper-serpent`. On the far side of the opening a cartouche visible in 114 recurs at the right edge of 254. Photograph 114 shows the opening on the left. The serpent border therefore lies beyond the recess, before the measuring-cord scene in 124. It occupies the remaining .375–1 of the same plate. The photographs retain separate coordinates, with no common strip. The 1.09 m and 3.79 m widths assigned to these last two areas are estimates from the angle of view in 84. The exposed edge inside the smaller, lower opening can also be seen in 84 and 209. Its depth is estimated.

**Corridor C, approaching gate D.** The [wall projections](../tools/c_walls.py) use two pairs of continuous images. On the right, 7,758 matched points register the lower row of royal names and the damaged edges in 270 to the wider view in 297. The figure holding a staff near the gate ties 153 to 142. On the opposite wall, the court of Osiris in 271 ends just beneath its golden platform. The procession below it on the right survives in 142. We matched 437 points, including the stepped edge of the platform, to place it beneath the same scene. The cut between `upper-c-east` and `upper-osiris` follows x = 2950 in the coordinate frame of 271.

Direct photographic coverage is poor for about 1.15 × 0.99 m on the lower left under the platform. Only about 61 pixel columns of the oblique view in 84 cover that width. The lower 648 rows of the 1,896-row base plate retain the broad colour and variation in wear from that view, with a narrow piece of 142 at the right. Elsewhere in this patch a neutral stone material approximates the surface grain. Its roughness spectrum comes from an unpainted strip of 124. Randomizing the phase avoids duplicating individual marks. This patch cannot be used to interpret text or infer the exact shape of ancient losses. The two cobras above it are visible in 271.

**Corridor D, north wall.** A gap used to separate the [seven catfish-headed gods beneath Neheb-kau](https://thebanmappingproject.com/images/16326jpg) from the two red disks. Photographs 171 and 172 overlap, with 203 matched points on upright previews. The [north-wall projection](../tools/d_wall.py) calculates the cut for each row. The photograph of the seven gods ends at z = 12.29 m and the registered image beside it continues to z = 9.08 m. Beyond that point the camera looking towards gate E in 174 gives only a steep side view. Its register lines constrain the crop, but there is insufficient common detail to establish an exact seam. It occupies a separate part of `upper-d-west`. The model follows the slant of the last text column and places the upper rule about two thirds of the way down this part of the wall. It excludes the extra band beneath the hands seen by the lower camera.

**Corridor D, south wall.** The [cut at z = 12.73 m](../tools/bd_south.py) follows a painted divider. Photograph 296 ends at its dark rule. A strip of 20 fills the triangular gap above the overlap of 22 and 23. Camera motion softened that strip, so the reconstruction takes finer detail from the corresponding area of 142. The last four figures and the procession below them come from 174. Eleven points on the heads and feet constrain the fit at this end. The divider and the figures near the doorway remain softer than the direct view in 296.

**Overhead from B to F.** The two views along B meet in a common ceiling plane. Where a broad shadow of the visitor fittings crosses B and C, the [ceiling correction](../tools/sky_light.py) estimates the change of light from brighter plaster on either side. This can reduce the present-day shadow without recovering lost pigment. Only the middle six metres of C have a photographed ceiling in the model.

The [ceiling of D](../tools/corridor_d.py) uses four views. Photograph 142 locates the near end at gate D. The direct view in 272 covers about three quarters of the length, including the transitions into the other photographs. Photograph 22 bridges most of the remaining gap before the last boats in 175. Where the right edge falls outside 22, the model uses 142. Detail varies between the direct overhead shot and the narrow oblique strips. Some shadow from the original lighting remains.

The [ceiling projections in E and F](../tools/ceilings_ef.py) replace the small areas formerly taken from 51 and 83. The two bands of royal names in 273 fit the 4.16 × 4.51 m ceiling of E. In F the crop of 274 follows the central 3.12 × 7.19 m bay between the pillars. Broad colour and brightness adjustments reduce the different casts of the lights at the edges and in the middle. The side bays do not have this coverage. Part of the south bay uses the stars from 199. The remainder of that bay and the north bay use plain stone.

**Chamber E, Book of Caverns.** The original 50-pixel crossfade between two independently rectified photos cut through the walking group in the upper register. The two halves were missing part of the central figure, and the text and register boundaries failed to meet below. The [replacement plate](../tools/caverns.py) uses a common wall plane from 1,403 matching points in photographs 52 and 53. It draws the complete central group from 52 and matches the broad lighting in a shared strip from 54.5% to 61% of the width. That strip lies within the valid area of both originals. No mirrored border contributes paint. In 120-pixel samples near the old join, offsets between the registered projections measured zero or one pixel in each direction on the 2,212 × 1,340 plate.

The base and close-up images now use the same transform. The close-up bake returned a 0.999 correlation after tonal calibration. The 7,300 × 4,422 output uses the existing 24 detailed and six intermediate tiles. This correlation checks consistency between zoom levels. The numerical resolution includes interpolation and enhancement. The hearts, hanging figures and Nut’s caption were relocated in the reading index.

**Pillared hall F, descent.** On the north side, the [wall projection](../tools/f_walls.py) uses 196 to tie the cartouches to the three rows of figures. Photographs 62, 207 and 206 supply closer views. The ramp and the wall beyond it sample the same column of this projection at z = −7.19 m. On the south side the modern handrail and posts cross the serpent in 61. The [cobra projection](../tools/f_cobra.py) uses the exposed coils in 196 to fill the masked area, matching the brightness of the visible paint on either side. The oblique view in 196 limits detail behind the rail.

**Corridor H, the second descent.** In photograph 230 the camera looks back towards the entrance. The seated figures and serpents in 225 appear on the left of this view, placing them on the north wall as one walks in. The `amduat` plate and its readings therefore move to the entrance end of that wall. The earlier attempt to line up 225 with the south side of 222 at z = −23 m joined scenes on opposite walls.

The [north wall projection](../tools/h_north.py) includes the procession in 235 and continues through the right side of 222. Near the gate, the long views in 239 and 230 show the upper row, while 226 and 225 resolve the figures below. One figure with a staff and part of the upper procession remain softer where 239 views the wall at a grazing angle. Before dividing this wall into three plates, the [upper register projection](../tools/survey_h.py) uses a strip beside the ceiling in 236 to recover a row above the serpent bearers.

The south wall now uses one projection. Photograph 215 shows the length of the wall through the doorway. The closer view in 222 covers the sloping lines and the snakes below them. Photograph 227 supplies detail around the ankh in the lower part of the scene. The [wall geometry](../src/kv9.js) and both photographic projections follow the [same outline](../src/h-survey.json) where the ceiling drops under KV12 at z = −25.34 m. The extreme angle in 215 and the rail across the base of the wall limit how much of the original decoration can be seen.

**Burial chamber J and the rear recess K.** The old view through the last doorway came from a single flat photograph. The [model of J](../src/burial.js) uses four separate crops of 67 on the fronts and inner returns of the two central piers. The visitor can now go between them to z = −37.85 m and move sideways as far as x = ±2.66 m on the landing. The lower court, stone fragments, curved roof, side walls and recessed rear panels are separate surfaces. The image of the fractured lid and the scene behind it on the far wall of K come from disjoint regions of 99. Their relative depth can be seen by moving across the landing.

The [camera study](kv9-multiview.md) documents how photographs were aligned to the vault and walls. The [chamber notes](chamber-j.md) describe the archaeological evidence and display. The platform limits movement in both lighting modes. Removing the modern fittings leaves the same viewpoint height and the condition of the surviving fragments. The visitor cannot descend into the pit or enter K. Some backs of piers, areas hidden by the coffin and surfaces beyond the sightlines of the photographs use plain stone. Their geometry and the relief of the broken edges are estimates. The fitted cameras constrain local detail without providing a complete measured scan.

## Placement checks and changes

The coordinates below use each upright photograph, with the origin at the top left. The [survey and photograph comparison](kv9-verification.md) records the evidence for the placement of the two bands on the first pillars, the distinct vultures over the doorways and the compound jamb of gate J.

| Location | Evidence and handling |
| --- | --- |
| Upper walls | A 38 cm strip of `columns`, y = .77–.975, formerly ran below every upper panel. Plain rock now fills the area hidden in the source by the modern railing. The actual plate appears once on the north wall of F. |
| Corridor C | Photographs 84 and 209 locate the high recesses and the lower opening. Photograph 254 belongs below the high recess in C. The two walls beyond them now use registered pairs as described above. |
| Corridor D | The last 4–7% of `upper-name` overlapped the start of the earlier `upper-rod` crop in 111 matched features. The central crop x = .25–.76 excludes it. The low southern recess in D uses a fragment of 174. Its northern counterpart lacks photographic coverage in this reconstruction. |
| Gates D, E and F | Photographs 50, 175 and 177 identify the birds by their neighbouring ceilings. The gate F image comes from the narrow underside between the wall facing the viewer and the pillars behind it. The bird in 175 belongs to gate E and the bird in 50 to gate D. |
| Pillared chamber | The end of `osiris` overlaps the start of `libate` in 60 matched points. The latter starts at x = .115. The clearer `horus` contains virtually all of the retired `back`, with 64 matched features. The band over Khonsu now uses the figures from photograph 188. Its counterpart from 205 belongs above Ptah. |
| Ramp | `coils` came directly from columns 206–590 of the 1,460-pixel `cobra` image. The five repeats on each wall have been removed. The reading now uses the matching area on `cobra`. The opposite side uses `snake-b` and `upper-passengers` from the same projection. |
| Floors and benches | Stone fragments and lamp fittings formerly shared the floor photograph’s identifier. Reusing a clamped sampling mode could stretch an edge pixel across the floor when close detail loaded. Those surfaces no longer request floor detail. The floor and benches use mirrored repetition with grain positioned in model coordinates. |
| Lower corridors | G uses one pass each of `boats` and `rites`. The visitor graffiti stay on their boat photograph. H and I formerly repeated `amduat` and `words`. Additional photographs cover adjoining sections. The two views on each side of I now meet on one flat wall. |
| Ceilings | The ceilings of B, C and D formerly used 4, 4 and 2 repeats. Each now has a single registered plate. Both sections of `vulture` meet at v = .82 with matching horizontal orientation. |
| Lower passage F | Both side walls now use the same three roof stations as the vulture ceiling. The earlier level top extended up to 26 cm above the ceiling. Compare the first row of baboons in 210 with the upper border on the opposite wall in 196. |
| Corridor H | The portrait view in 236 contains an additional row of figures above the serpent bearers, along the right edge of the ceiling. [The camera registration](../tools/survey_h.py) adds this strip and the adjacent views before splitting the plates. [The traced boundary](../src/h-survey.json) includes two elevations at the 36 cm step. Pixels beyond the trace are padding for filtered sampling. The upper register varies in sharpness with camera angle. |
| Ceiling edges | The upper corners of the original transforms for `g-sky` and `sun-disc` lay outside the camera frame. The model restricts them to x = .061–.930 and .050–.947 respectively at all zoom levels. |
| Fittings | Two parts of a 1,940-pixel strip from photograph 201 overlap by 130 pixels in the blended `cedar` sample. Only construction materials such as `planks`, `rock` and `cedar` can repeat. |

## How to check the reconstruction

Run `node tests/uv.mjs` to inspect both modes. The test checks the illustrated plates for missing or non-finite coordinates, degenerate triangles, sampling outside the image and overlapping triangle interiors. It allows touching edges and disjoint crops of the same image. Different photographs can contain the same patch of wall, so visual and feature comparisons remain necessary. The [matched-camera procedure](kv9-visual-method.md) covers views along both directions of the path, the upper edges, the entrance in daylight and the extended landing in J. Neither test measures archaeological accuracy.

Run `node tests/survey-inventory.mjs --verify-b --verify-fh` to check roof contacts in B, F and H and inventory all three tombs. For a comparison, first run with `--baseline=5090ee3` alone, then add `--compare=5090ee3` to the verification command. The JSON files under `work/survey-inventory/` give model-space boundary distances, used image fractions and plate changes. The H trace checks that the model follows the authored outline. The camera alignment itself still needs visual review.

Run `python tests/survey-seams.py` with NumPy and OpenCV to compare all six cuts in B at the base, intermediate and finest resolutions. The test checks for a jump in brightness relative to nearby columns and tries deliberately displaced and darkened copies as controls. A continuous edge alone cannot prove that a figure belongs in that position.

Run `node tests/kv9-floor.mjs` to sample the rendered stone on both benches in F and on the exposed floors in ancient mode after detail loads. It also compares the joins in B, F and H with nearby columns of pixels. Run `node tests/kv9-feather.mjs` to check the [detail shader](../src/finish.js) with a white grid over a black base. This isolates the edges and corners where detail is still loading. It cannot detect a misplaced photograph. The [lighting fields](../tools/plaster.py) ease towards a common value at registered cuts so loading one side first does not add a sharp change of exposure.

For a local rebuild of the corrected upper plates, place full originals from the two manifests below in `work/kv9/`. Run these commands in the project’s image-processing environment from the repository root. B requires the clean SPAN weights described in the [close-up notes](close-ups.md). They replace the indicated base plates and the registered source images used for close-ups.

```sh
python tools/upper.py --camera-sr b-script b-wall cartouche
python tools/upper.py c-sky serpent c-east osiris rod c-west d-sky d-west captives
python tools/upper.py c-band praise d-east passengers snake-b cobra
python tools/upper.py h-descent h-boat h-procession amduat
python tools/ceilings_ef.py
```

To reproduce the registered Book of Caverns plate in E and both its tile grids, use the environment and model described in the project README.

```sh
python tools/caverns.py
python - <<'END'
from tools import overview, upscale
key = 'kv9/caverns'
overview.reduce_plate((key, upscale.bake(key)))
END
```

The [close-up notes](close-ups.md) describe the separate tile pass. [The source list for that pass](../tools/zoom_sources.py) identifies the registered images that must survive a rebuild. In J the wall and vault projections from the [camera study](kv9-multiview.md) must exist before [the chamber script](../tools/chamber_j.py) can assemble the display plates. Resolution figures refer to sampling grids. Contrast adjustment, interpolation and the enhancement pass can make a stroke easier to see without adding independent evidence for its reading.

## Source coverage

Numbers identify upright full photographs in [the lower manifest](../tools/originals.json) and [the upper manifest](../tools/upper.json). The [rectification tables](../tools/rectangles.json) and [upper crop script](../tools/upper.py) give the default corners. The specialised projections linked above override them for the registered surfaces. The [per-plate index](../src/photos.json) gives actual source filenames. The first six rows omit the prefix `upper-`. These locations describe the model. A single camera view can cover several surfaces, and the original location of an isolated detail is less certain than a view showing both walls and a doorway.

| Group | Source photographs and plates |
| --- | --- |
| B | 176 and 243 b-sky and sleepers · 176, 187 and 243 b-wall · 176, 198 and 243 b-sun · 176, 209 and 243 b-script and b-damage · 187 and 243 re · 243 b-king and guide |
| Gate C | 209 c-wing, c-jamb-l, c-jamb-r, c-soffit and c-return · 209 and 220 cartouche |
| C | 84 c-names and c-alcove · 84, 209 and 232 c-band · 84 and 114 serpent · 124 court · 133 c-sky · 254 inset · 84, 124, 142 and 271 c-east · 142 and 271 osiris · 270 c-west · 84, 142, 153 and 297 rod |
| D | 142 post, d-jamb and d-lintel · 142, 272, 22 and 175 d-sky · 164 name · 172 captives · 171, 172 and 174 d-west · 296 praise · 20, 22, 23, 142 and 174 d-east · 174 d-recess |
| Gate E | 174 lintel and e-jamb · 175 wing |
| Additional lower walls | 62, 196, 206 and 207 passengers · 215, 222 and 227 h-descent · 238 i-corner · 244 i-names |
| Doorways and E | 50 frontal · 51 jamb-l, jamb-r and crown · 273 night · 52 and 53 caverns · 54 gates · 177 f-soffit |
| F piers | 56 litany · 57 praise · 82 after and rear · 110 king and incense · 188 blue and frieze-l · 194 ptah · 203 thoth · 205 frieze and horus |
| F surroundings | 59 offer · 61 and 196 cobra · 274 nut · 190 osiris · 193 columns · 196 libate · 196 and 206 snake-b · 199 stars · 201 guardians and cedar · 203 rock · 208 planks |
| H north wall | 222, 225, 226, 230, 235, 236 and 239 across amduat, upper-h-boat and upper-h-procession |
| Descent, G, H and I | 63 vulture · 65 gate-h · 80 g-sky · 210 passage · 212 rites · 216 boats · 224 h-sky · 234 sun-disc and crossing · 237 spell · 242 words |
| J entry and vault | 67 threshold · 280, 281, 256, 116, 75 and 141 j-vault |
| J side walls | 278 j-south · 248 and 119 j-north |
| J rear and K | 277, 279, 262, 137, 247, 134, 115 and 130 j-west · 99 j-lid |

Potential replacements 191 and 192 reproduce parts of `columns` with 618 and 539 matches. Photograph 202 is a detail of `guardians` with 202 matches. They would add close detail but little new coverage. Photographs 14, 178 and 179 show the chamber E composition again. The wider view in 179 includes material below the main panel and a modern rail.

The [relief estimates](../tools/parallax.py) also compare photographs 55, 56, 59, 60, 66, 177, 200 and 236 with the corresponding colour images. The [original credits](kv9.md#photographs-and-reuse) record earlier plate names. The table above and the [per-plate index](../src/photos.json) identify the current uses.

## Additional photograph credits

These entries supplement the [original credits](kv9.md#photographs-and-reuse). The source table above records the current uses of each image, including 209 in B and the new ceilings of E and F. The links open the individual Wikimedia Commons file records. Numbers in parentheses are local image IDs. The photographs in the following table and their adapted plates are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes include cropping, perspective correction, exposure balancing, projection, masking, blending and preparation of zoom levels.

| Area | Photographer | Original photographs |
| --- | --- | --- |
| B and C | Chabe01 | [Louxor 5](https://commons.wikimedia.org/?curid=180311163) (209) |
| C | Diego Delso, [delso.photo](https://delso.photo) | [DD 45](https://commons.wikimedia.org/?curid=122650964) (270) · [DD 46](https://commons.wikimedia.org/?curid=122650971) (271) · [DD 72](https://commons.wikimedia.org/?curid=122651027) (297) |
| D wall | Chabe01 | [Louxor 156](https://commons.wikimedia.org/?curid=180310965) (171) |
| D wall and ceiling | Ovedc | [KV9 04](https://commons.wikimedia.org/?curid=63428436) (20) · [KV9 06](https://commons.wikimedia.org/?curid=63428439) (22) · [KV9 07](https://commons.wikimedia.org/?curid=63428441) (23) |
| D wall and ceiling | Diego Delso, [delso.photo](https://delso.photo) | [DD 71](https://commons.wikimedia.org/?curid=122651025) (296) · [DD 47](https://commons.wikimedia.org/?curid=122650970) (272) |
| E and F ceilings | Diego Delso, [delso.photo](https://delso.photo) | [DD 48](https://commons.wikimedia.org/?curid=122650972) (273) · [DD 49](https://commons.wikimedia.org/?curid=122650978) (274) |
| F descent | Chabe01 | [Louxor 47](https://commons.wikimedia.org/?curid=180311133) (206) |
| F descent | R Prazeres | [DSCF2810](https://commons.wikimedia.org/?curid=100503481) (61) · [DSCF2814](https://commons.wikimedia.org/?curid=100503485) (62) |
| H walls | Chabe01 | [Louxor 55](https://commons.wikimedia.org/?curid=180311196) (215) · [Louxor 64](https://commons.wikimedia.org/?curid=180311239) (226) · [Louxor 65](https://commons.wikimedia.org/?curid=180311243) (227) · [Louxor 68](https://commons.wikimedia.org/?curid=180311253) (230) · [Louxor 76](https://commons.wikimedia.org/?curid=180311284) (239) |
| D, E and F, camera comparison only | Chabe01 | [Louxor 26](https://commons.wikimedia.org/?curid=180311012) (183) |

The [separate chamber credits](chamber-j.md#photographs-and-reuse) list all 19 originals for J and K by number, photographer and licence. These include the two disjoint crops of [Fabio Achilli’s photograph](https://www.flickr.com/photos/travelourplanet/52624576901/) (99), licensed under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).

The [reading index](../src/readings/kv9.json) covers 400 locations across 92 plates. Some entries identify a visible figure or give a parallel passage from another copy. They do not provide a continuous translation of all the walls. See [the reading method](kv9-overlay.md) for the categories and [the room notes](kv9.md) for historical sources. Where a photograph is too oblique to distinguish a sign, magnification cannot establish its wording.
