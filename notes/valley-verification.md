# From daylight into KV9

| Photograph by Chabe01, 10 December 2025 | [Opening view in the tour](https://phyous.github.io/valley-of-the-kings/) |
| --- | --- |
| ![Two visitors descending the entry ramp](lighting/kv9-source.jpg) | ![The reconstructed entrance lit from the left](../public/preview.jpg) |

Follow the line of shadow on the right. In the photograph it cuts across the masonry and runs down onto the plaster. The boundary between the stones and the plaster follows a different line. In the tour, the sun casts the first edge. Surface geometry and material determine the second. The two views differ in camera position, field of view and lighting.

## What the evidence tells us

The [Theban Mapping Project survey](https://thebanmappingproject.com/sites/default/files/plans/KV09_0.pdf), [room inventory](https://thebanmappingproject.com/tombs/kv-09-rameses-v-and-rameses-vi), [view down the approach](https://thebanmappingproject.com/images/20321jpg) and [gate photograph](https://thebanmappingproject.com/images/10362jpg) guided the profile. The old short staircase has been replaced by a 15.80 × 3.65 m ramp. The model drops 2.22 m and roofs the last 2.85 m before Gate B. The gate opening measures 2.76 × 3.60 m. The drawing gives the inward axis as 290°20′02″. The lip is near [OpenStreetMap way 813718170](https://www.openstreetmap.org/way/813718170). The two coordinate systems are aligned approximately.

[Chabe01’s full photograph](https://commons.wikimedia.org/wiki/File:Tombe_Rams%C3%A8s_V_Rams%C3%A8s_VI_Vall%C3%A9e_Rois_-_Louxor_%28EG%29_-_2025-12-10_-_1.jpg) supplied two independent strips of stone, the worn lintel surface and the masonry above. The [material builder](../tools/approach.mjs) corrects perspective, excludes visitors and suppresses the cast shadow and broad exposure changes. The [wall mesh](../src/entry-stone.js) uses darker mortar as a cue for recesses up to a few centimetres deep. This estimate applies only to undecorated retaining walls. The rubble runs are extended at the ends beyond the view of the camera. Cap blocks, paving joints, nearby outcrops and loose rocks are modeled. The tour keeps the gate open for walking and omits visitors.

## What changed inside

![Corridor B in the default walking light](lighting/kv9-inside.jpg)

| Right wall at the camera overlap | Looking down behind the railing |
| --- | --- |
| ![The feet, reaching hand and three loops appear once](lighting/kv9-join.jpg) | ![Plain stone below the recorded artwork](lighting/kv9-rail.jpg) |

The foot and the outstretched hand appeared twice because two photographs contained them. The shared landmarks now define one join. A strip of writing below the paintings came from a different wall. Plain stone now covers that gap in the photographs. It makes no claim about the actual decoration behind the rail.

| Tomb | Checks against plans and photographs | Placement and coverage |
| --- | --- | --- |
| Ramesses V and VI | [Upper gates, hall and last descent](kv9-verification.md) | [Overlapping views, lower passages and ceilings](kv9-audit.md) |
| Seti I | [Pillar positions, stairs and deities](kv17-verification.md) | [Wall mosaics, pillars and star pattern](kv17-audit.md) |
| Tutankhamun | [Annex orientation, treasury, levels, shrines and guardians](kv62-verification.md) | [Boundaries and photographic records](kv62-audit.md) |

See the [two other entrances](approaches.md) for dimensions and the limits of the paths. The nine additional exterior landmarks provide context. Their approaches have not had the same survey reconstruction. Copernicus elevation samples about 30 m apart constrain the large landforms. They cannot locate individual boulders. The ancient setting retains the modern access cuts and estimates colour, objects and lamplight. See the [exterior study](kv9-exterior.md) for the reconstructed ramp and the [chamber record](chamber-j.md) for the geometry beyond Gate J.

## Light and verification

The exterior shades the rock against the sky and terrain, with filtered sunlight and warm fill from the exposed wall. Indoors the light follows the viewer. The same Warm, Daylight and Torch control works during the walk and in a story. The six room and era combinations use 247 precomputed lighting fields. Updated occluders follow the revised geometry. The checks included heavily shadowed corners, pillar bases, doorways and the first view back towards daylight. The illumination is an interpretation.

The [close-up report](close-ups.md) distinguishes camera detail, enhanced pixels and measured relief. The [scan inventory](rendering.md) identifies the measured records available to visitors.

The source preview above is resized from Chabe01’s photograph. The retained wall textures, relief estimates and screenshots on this page are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See the [KV9 photograph credits](kv9.md) and [terrain, materials and mapping credits](../README.md#sources).
