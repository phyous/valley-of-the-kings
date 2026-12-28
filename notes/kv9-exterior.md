# The entrance to KV9

The [Theban Mapping Project plan and section](https://thebanmappingproject.com/sites/default/files/plans/KV09_0.pdf) and [entryway description](https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi) set the scale. The modern ramp is 15.80 m long and 3.65 m wide. The model keeps the 2.22 m descent, roof over the last 2.85 m, gate opening, and aligned view into Corridor B. Compare the [approach](https://thebanmappingproject.com/images/20321jpg) and [gate](https://thebanmappingproject.com/images/10362jpg) with the [more recent photograph](lighting/kv9-source.jpg). The gate remains open in the tour.

## What the photograph contributes

The rough limestone along one side differs from the stones opposite. A thin pale cap follows the long slope. Beyond it lie small chalk fragments, then broken cliffs. The vertical cracks in the rock continue much farther down than most of the tiny shadows from the loose stones.

The [material builder](../tools/entry-material.mjs) takes separate samples of the walls, capping, plaster, scree and cliffs. Local exposure correction reduces the light already in the photograph. A narrow mask suppresses the photographed sun boundary on the right wall. The new shadow comes from the scene lights. Rubble colour and estimated relief share a horizontal coordinate down to the plaster, keeping the lowest stones from stretching diagonally across the junction.

The [entrance mesh](../src/entry-stone.js) gives the capping a worn lip and sinks small fragments into the bank. A separate height grid keeps walkers clear of the new rock faces. The surveyed ramp uses its original walking surface. The [valley renderer](../src/valley.js) loads a 640 × 640 preview, then the 2048 × 2048 material. Together these add about 1.55 MB. Smaller viewports use fewer loose stones.

## Limits of the reconstruction

A single photograph records how those slopes appear from one direction. The depth, reverse sides and exact spacing of the cliffs remain estimates. Their profiles use the photographed skyline as a guide. The elevation model only constrains broader terrain. Mortar recesses, chipped edges, paving joints and individual loose stones are also modeled. Some surface material extends beyond the photographed area. The ancient view retains the access cut for navigation. Its shape cannot establish how the entrance looked at burial.

## Credits and reproduction

Chabe01, [Tombe Ramsès V Ramsès VI Vallée Rois - Louxor (EG) - 2025-12-10 - 1.jpg](https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_1.jpg), 10 December 2025. The cropped, rectified, exposure-adjusted material images `public/valley/kv9-field.webp` and `public/valley/start/kv9-field.webp` are adaptations under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Save the original 5712 × 4284 photograph as `work/kv9/full113.jpg`. With ImageMagick installed, run `node tools/entry-material.mjs` from the project root. The [previous material builder](../tools/approach.mjs) uses this same file for the grayscale plaster, lintel and wall relief maps. See [the survey notes](valley-verification.md) for the original registration.
