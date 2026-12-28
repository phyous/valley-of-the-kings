# Looking at the surface

[Seti I’s south wall](https://phyous.github.io/valley-of-the-kings/?scan=seti-south#kv17) is a useful place to start. Find the figure just left of the opening and zoom into the collar. Select **Color + 3D Data** above the picture and compare the cuts along its bands with the flat photograph. A line that runs across a colour boundary can be a cut, a crack or later damage. Shape alone seldom identifies a particular tool.

In [Tutankhamun’s burial chamber](https://phyous.github.io/valley-of-the-kings/?scan=tut-north#kv62), the distinction matters in a different way. Select **3D** to make the painted figures disappear. Trace the uneven plaster beneath a figure, then bring the colour back and see where brush and wall disagree.

## What the viewer shows

**Scans** opens a collection of 23 records. The camera direction or the story suggests a starting record. Check its title before drawing a conclusion about the scene. For some stories, particularly in KV9, the closest record covers a different surface altogether.

| Subject | What is available |
| --- | --- |
| Seti I, KV17 | Factum’s combined relief and colour for the south wall of chamber F and eight additional records including detached fragments and the Hall of Beauties. Three further walls and all four pillar records in chamber F offer colour alone. |
| Tutankhamun, KV62 | Colour and surface relief of all four burial chamber walls. |
| Ramesses V and VI, KV9 | David Anderson’s [photogrammetry of two adjacent pillars](https://sketchfab.com/3d-models/pillars-in-tomb-of-rameses-v-vi-valley-of-kings-6d91adc01197478d894e2e1285197b9f). This model was made from 50 photographs. Its detail differs from the laser recordings. The separate [multiview study](kv9-multiview.md) recovered local geometry from photographs of the tomb. |
| Seti I, British Museum | A [red granite temple relief](https://phyous.github.io/valley-of-the-kings/?scan=seti#kv17) gives an independent comparison. Seti’s renewal inscription runs between two older scenes of Amenhotep II making offerings. The object comes from a temple outside this tour. |
| Tutankhamun, KV62 | A [canopic chest](https://phyous.github.io/valley-of-the-kings/?scan=canopic#kv62/four-more-burials) protects four compartments. Turn the corner in the model and follow the arms of a goddess along the adjacent sides. |

The last two records use original photogrammetric meshes hosted here. Drag to turn, double-tap a detail to centre and magnify it, or pinch to zoom. **Relief** removes the photograph. Moving the slider changes the angle of a shadow-casting light. The measured geometry stays fixed. Both studies are scaled to the viewport. Neither supplies a ruler or a guarantee of spatial accuracy.

- Daniel Pett, [Red granite temple-relief](https://sketchfab.com/3d-models/red-granite-temple-relief-b50cb24bc444456fb07357f6bd30a4ad), made in Metashape from 70 Sony A6000 photographs. [GLB deposited on Zenodo](https://zenodo.org/records/10224634), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Mirhan Ayman, [Canopic Chest of Tutankhamun](https://sketchfab.com/3d-models/canopic-chest-of-tutankhamun-af779ec92a594c7786d1e1fcd5c0b8a9). [GLB deposited on Zenodo](https://zenodo.org/records/10342487), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Both GLBs are distributed byte-for-byte as deposited. Lighting, shadowing, material display and framing change at runtime.

The other 21 records open their publishers’ own viewers. Copyright, controls and the original presentation stay with those viewers. The site has no copy of their tiles or raw height data. This requires a connection and a functioning host. WebKit’s privacy handling of third-party image requests can cause Factum’s image server to return 403 inside a frame. On Safari the record opens in its own tab and the tour retains the visitor’s place. See [Factum’s recording of Seti I](https://factumfoundation.org/our-projects/digital-restorations/the-theban-necropolis-preservation-initiative/the-tomb-of-seti-i/recording/), [Tutankhamun’s walls](https://factumfoundation.org/our-projects/digitisation/the-theban-necropolis-preservation-initiative/the-burial-chamber-of-tutankhamun/recording-the-burial-chamber-of-tutankhamun-in-high-resolution/) and the [terms of use](https://factumfoundation.org/legal-notice/).

## Light and texture in the walk

These historical views show an earlier lighting study. The [current KV9 approach](valley-verification.md) follows the surveyed ramp profile. The paired views below use the same starting cameras. Open the pictures to compare the shadows under the rails, the sides of the pillars, the ceiling and the light falling off along the wall behind the stone chest. The before views use the previous release. All are browser renders. See [KV9](kv9.md), [KV17](kv17.md) and [KV62](kv62.md) for source photograph credits and licences.

| Before | Earlier lighting study |
| --- | --- |
| ![Stairs before](lighting/before-stairs.webp) | ![Stairs with cut stone, wood and iron](lighting/after-stairs.webp) |
| ![KV9 before](lighting/before-hall.webp) | ![KV9 with reflected light and new rails](lighting/after-hall.webp) |
| ![Seti before](lighting/before-seti.webp) | ![Seti with directional lamps](lighting/after-seti.webp) |
| ![KV62 before](lighting/before-burial.webp) | ![KV62 with reflected light](lighting/after-burial.webp) |

The lighting is an interpretation of these spaces. The lamps, materials and reflectances are estimates. Only the original surface records above can support a comparison with measured relief.

- Light travels at a different scale from pigment. An offline triangle tracer checks which virtual lamps reach a vertex, then samples 64 directions for a first diffuse bounce and nearby obstructions. The bake stores incoming direction and direct power separately from reflected RGB and occlusion. The shader blends these with the analytic lighting, preserving doorway and fixture lighting. It evaluates roughness, reflected highlights and the moving observer’s view at display resolution. [Building Afterlight with Astra](https://developers.openai.com/blog/building-afterlight-with-astra) discusses the value of precomputing transport for interactive scenes.
- In Ancient mode and torch study, a short ray passes through signed distance functions for the piers or sarcophagus. This approximates the shadow of the largest obstacles. The visitor’s lamp moves with the eye. A cached eight-direction depth pass adds contact shadows when stationary. It uses the offset projection beside a reading and skips the Daylight study. The horizon search and finite radius draw on [Intel’s XeGTAO discussion](https://github.com/GameTechDev/XeGTAO). Only objects on screen contribute to this pass.
- Outdoors, a second fine shadow map covers the KV9 ramp. Filtered depth comparisons soften edges. The cliff shading blends three projections so a vein can cross a steep face without stretching. See GPU Gems on [shadow filtering](https://developer.nvidia.com/gpugems/gpugems/part-ii-lighting-and-shadows/chapter-11-shadow-map-antialiasing) and [terrain textures](https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-1-generating-complex-procedural-terrains-using-gpu).
- The photographic shader differentiates UVs before wrapping them. It uses anisotropic mip filtering when a texel covers less than a pixel, and bounded five-tap cubic reconstruction under magnification. An absent neighbouring tile fades into the base photo. The renderer preserves detail across two loaded neighbours. General masonry texture is suppressed while reading. See [Physically Based Rendering on image filtering](https://www.pbr-book.org/4ed/Textures_and_Materials/Image_Texture).

### Reproducing the lighting

The compressed light fields are part of the published site. After geometry changes, run Vite on port 5198, then run the following from the project root in a separate shell.

```sh
node tools/lamps.mjs
c++ -O3 -std=c++17 -pthread tools/bounce.cpp -o work/light/bounce
for room in kv9 kv17 kv62; do
  work/light/bounce "$room" && gzip -9cn "work/light/$room.light" > "public/light/$room.bin"
done
```

The exporter uses the modern model. Rerun the bake after moving fixtures or changing their transforms. The key checks local position bytes. The tour uses analytic illumination if a field cannot be read. Run the browser tests after the production build to verify the expected mesh counts.

### Lamplight and the walk through Gate B

The ancient field uses different geometry. The exporter hides the visitor fittings in all three rooms and uses the oil-bowl positions in [oil.js](../src/oil.js) for both the visible flames and the incident light. The lamp locations and strengths are interpretive. The diffuse pass includes stone, plaster and the permanent features of the room. Movable burial equipment in KV62 receives approximate local reflections and contact shadows. The cutaway equipment is excluded from the static bake.

After building the tracer above, regenerate the second set with Vite still running.

```sh
ERA=ancient node tools/lamps.mjs
for room in kv9 kv17 kv62; do
  work/light/bounce "$room" --ancient && gzip -9cn "work/light/$room-ancient.light" > "public/light/$room-ancient.bin"
done
```

The opening preview and the full walk share one KV9 scene. Geometry construction yields between sections. The preview starts the lighting fetch and compiles the screen programs before the descent. Drivers that wait until the first draw see a small scissored draw behind the loading screen. Full-size photographs decode ahead of use, then replace the preview one per animation frame. The opening view has a short time budget so a slow connection can still show the valley while KV9 loads.

For oblique views the tour projects the interior onto the door. When the four corner rays of the camera clear both jambs, it renders the room straight to the screen at walking resolution. Walking into B hands the outdoor scene to the reverse view. Past 19 metres, the large images and the two shadow buffers are released. The mesh stays in memory for the return. See the [timings and limits](kv9-release.md#frame-times-and-motion). On a slow network a visitor may still see the lower-resolution preview while photographs arrive.
