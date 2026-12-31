# KV9 from registered panoramas

The panoramas come from the Mused tour of KV9 that the Theban Mapping Project page embeds (61 stations, November 2023). They and the surfaces made from them remain © Mused. No licence for reuse is given here. The geometry of the burial chamber also relies on Depth Anything 3 weights, which are licensed for non-commercial use.

## What is measured

- All 61 panoramas are registered in one frame (COLMAP panorama rig, ALIKED and LightGlue matches). 60 were solved together at about one pixel of error. The first station inside the gate was added afterwards.
- `work/pano/warp.py` fits a smooth map from the metric model to the survey: median error 11 mm, 90% within 29 mm. The model stays straight and square. The camera rays carry the small bends of the real walls.
- `work/pano/plan.py` is the architecture as data: 83 plates, 199 faces. It writes `src/kv9-plan.json`, which builds the rooms. The bake samples the same corners, so picture and stone cannot drift apart.
- The handrail was traced in every panorama (`railfit.py`). It gives the profile of the boards in `src/kv9.js` and the mask that keeps the rail out of the walls. What shows between the balusters is the real wall.
- The burial chamber is a mesh measured from multi-view stereo. See `chamber-j.md`.

## From photograph to plate

1. `produce.py` finds the relief of each wall, projects every camera that sees it, aligns the views to each other, weighs them by what each really resolves (eight panoramas are out of focus) and evens out the exposure. Only the band behind the cap of the rail and what stands behind light boxes is inpainted (LaMa).
2. The plate is enlarged with a photographic super-resolution model and forced to reduce back to the photograph.
3. `direct.py` and `enrich.py` add Wikimedia Commons photographs where they match the panorama. The panorama sets light and tone. The photograph sets paint and detail finer than a hand's breadth. Where the two show different shapes the panorama wins.
4. `ramp.py`, `repair.py`, `single.py`, `feet.py`, `tidy.py` and `corners.py` finish the serpent walls, the feet of the pillars, the niches and the corners. The tables in `corners.py` were read off the sheets of `ends.py`.
5. `finish.sh` runs steps 3 and 4 (`again.sh` only step 4), `jbase.py` sizes the base plates for a phone, publishes tiles and rebuilds derived files. `light.sh` rebakes the light of both eras and the visibility bins.

## Light

Photographed surfaces already hold the light of the tomb (`PHOTOLIT`). Today's view only grades it.

The LED strips under the handrails threw two bright, yellowish bands on every ceiling and left a dark one over the walkway, four times darker. All panoramas show it. `delight.py` (after the corners, before publishing) takes that light out again. It models each ceiling as paint times light: the light is a smooth spline over the whole passage, the paint one of nine colours, and expectation maximisation finds both. It also evens out the glow on the top half metre of the walls (each side of a passage in one piece, so plates agree at their joins), the sliver of glaring ceiling at the top of many wall plates, the lintels (starting from the light of the ceilings beside them), the niches in C (the roof, floor and ends of the small lower one were smears of its rim and are replastered from the bare wall below it), the plain roof at the front of J, and the walls and door frames that a camera saw in white or violet. Broad yellow bands that were burnt out get their own colour back. The front edge of the passage under the hall was never seen and is filled with its own plaster. `hi3l` keeps the plates as photographed. The even light is an interpretation: the plaster of all ceilings gets one tone, a shade lighter than the walls.

Warm is the default. The three light settings start from these even plates (`reading-light.js`). Warm keeps their hue. Daylight takes most of the lamps' yellow out. The torch lets the passage go dark around its beam. The baked transport lights the boards, the sand and the ancient view. Seen from inside, the open gate is overexposed as it is to the eye.

## Arrival of the photographs

Full-size walls load for the stations within reach. Walls further down the passage show at half size from the same file, out to 32 m (26 m on a phone). Each arriving photograph starts as soft as the picture it replaces and comes into focus over 0.9 s (`arriving` in `finish.js`). Tiles only show where the wall photograph has less than a texel for a pixel, ease in over 0.45 s, and stay on every wall in view even when the next room wants their memory. `work/pano/pops.mjs` measures what changes on its own at every step of a walk.

## Checks

`shoot.mjs` photographs the app at the position of every station. `side.py` and `proof.py` set the result beside the panorama. `agree.py` lists places where an enriched plate no longer shows what the panorama shows. `anchors.py`, `rematch.py` and `replan.py` keep readings and stories on the picture they describe.

`tests/uv.mjs` lets the scanned rubble of the burial chamber share up to 3% of its texture between neighbouring chips. `tests/kv9-floor.mjs` leaves out the two joins at the foot of the hall's descent, where a painted border runs along the edge.

The preparation scripts named here (`work/pano`) are not part of this repository, because they need the original panoramas.

## Inferred

- The outer part of the hall's west wall behind the rear pillars, the backs of the side aisles and the unpainted backs of the niches in corridor D were hardly seen by any camera.
- Dust, the bank of rubble beside the boards and the light boxes are modelled after the photographs.
- Fine grain below about 3 mm is estimated by the enlargement.
