# Valley of the Kings

[Open the tour](https://phyous.github.io/valley-of-the-kings/) · [East Valley overlook](https://phyous.github.io/valley-of-the-kings/#valley)

[![The painted pillars of KV9](public/preview.jpg)](https://phyous.github.io/valley-of-the-kings/)

A first-person WebGL 2 reconstruction of part of the royal necropolis west of Luxor. It opens between the painted pillars in KV9. Select **Valley map** to walk outdoors or jump to another tomb.

| Location | Walkable areas | Readings |
| --- | --- | ---: |
| [KV9 · Ramesses V and VI](https://phyous.github.io/valley-of-the-kings/#kv9) | Chamber E through the pillared hall to chamber I, about 38 metres. A photograph gives a view into the burial chamber. | 32 |
| [KV17 · Seti I](https://phyous.github.io/valley-of-the-kings/#kv17) | Pillared chamber F, including the Book of Gates wall | 23 |
| [KV62 · Tutankhamun](https://phyous.github.io/valley-of-the-kings/#kv62) | Burial chamber, treasury, antechamber, annex and part of the entrance passage | 25 |

Start with [the swimmers who need a breath](https://phyous.github.io/valley-of-the-kings/#kv9/a-breath-underwater), [a bed with twenty-four legs](https://phyous.github.io/valley-of-the-kings/#kv17/the-bed-with-twenty-four-legs) or [the jackal that guarded a doorway](https://phyous.github.io/valley-of-the-kings/#kv62/eyes-of-black-glass). The **Stories** button in each tomb opens its index. Visited stories and picture settings are stored in the current browser. Copy the address while reading to share a scene.

Drag to look around. Use WASD, the arrow keys or the touchscreen thumbstick to walk. Shift increases walking speed. Pinch or scroll to zoom. Select a gold diamond or press **Explain** (E) for a close view of a scene. The two arrows move between details. Drag the exposed wall, pinch, scroll or use the + and − buttons to examine a painting up to 4×. Tap the zoom level to reframe it. In Tutankhamun’s tomb, tap a photograph to enlarge it. B opens the story index. M opens the map, R resets the current view, and Escape returns from a panel. Sound is opt-in.

## What was reconstructed

The exterior places modeled approaches to twelve tombs in the central East Valley. The three labeled entrances lead to selected interiors. The entrance transition skips sections of the underground route. Bounds and barriers reflect the limits of the model. They do not represent visitor access rules.

The walk uses one metre per world unit. Large-scale terrain follows Copernicus elevation data. The elevation samples are spaced about 30 metres apart, so individual cliffs, bedding, stair profiles, retaining walls, canopies and loose stones are modeled details. The valley floor and near slopes are reshaped around mapped routes. The compass uses approximate room orientations.

The three interiors use published plans and photographic surfaces. Some paintings have been repositioned or repeated where camera coverage was incomplete. KV62’s south wall uses a labeled facsimile. The readings are curated selections of names, symbols and phrases, with interpretation of each scene. Several KV17 passages adapt parallel texts from Seti’s sarcophagus. The tour cannot transcribe arbitrary glyphs or provide a complete translation of a wall.

## Looking closely

The information button opens **Picture settings**. Switch off **Enhanced close-ups** to compare the regular texture at the same magnification. Dust gathers in the light above visitor lamps and travels low across the valley floor. It fades with zoom and stops during readings. You can turn it off here. The tour also respects reduced motion.

The optional close-up layer covers 66 wall, pillar and ceiling textures. Neural upscaling doubles each dimension, estimating fine detail from existing imagery. It cannot recover missing writing. A shader adjusts local contrast and models fine plaster grain. Refer to the credited photographs and scholarly records when identifying a sign. The seven additional KV62 photographs, including archival views and reconstructions, are identified in the [KV62 notes](notes/kv62.md).

## Sources

The field notes document dimensions, reading references, individual photographs, creators, licences and changes to each image.

- [KV9 notes and image credits](notes/kv9.md) include the Theban Mapping Project’s measured sections and photographs by Tim Adams, R Prazeres and Chabe01.
- [KV17 notes and image credits](notes/kv17.md) include Lepsius’s plate 96 and photographs by Carole Raddato, Luigi Rosa and Leon petrosyan.
- [KV62 notes and image credits](notes/kv62.md) include the Carter archive and photographs by Diego Delso, Romagy and Sat Ra.
- Super-resolution uses Philip Hofmann’s [2xNomosUni_span_multijpg](https://huggingface.co/Phips/2xNomosUni_span_multijpg) SPAN model ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The files in `public/detail` are upscaled, blended and compressed versions of the corresponding attributed plates. Each filename retains its source key.
- Adapted tomb photography, including the enhanced close-ups, assembled tomb views, thumbnails, the screenshot in `public/preview.jpg` and the KV9 preview sheet in `public/hall.webp` are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The preview sheet contains resized versions of the 46 KV9 surface images listed in the field notes.
- [Copernicus DEM GLO-30](https://copernicus-dem-30m.s3.amazonaws.com/readme.html), tile [N25 E032](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N25_00_E032_00_DEM/Copernicus_DSM_COG_10_N25_00_E032_00_DEM.tif). Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.
- Routes and entrances © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Map area](https://www.openstreetmap.org/#map=18/25.74024/32.60162). The extracted and adjusted coordinates in [paths.json](public/valley/paths.json) and [entries.json](src/entries.json) are available under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/). Coordinates are metres east and south of 25.74083° N, 32.60222° E.
- The simulated sky and generic surfaces use [Poly Haven CC0](https://polyhaven.com/license) assets [Cliff Side](https://polyhaven.com/a/cliff_side), [Rock Face 03](https://polyhaven.com/a/rock_face_03), [Dry Ground Rocks](https://polyhaven.com/a/dry_ground_rocks), [Gravelly Sand](https://polyhaven.com/a/gravelly_sand), [White Sandstone Bricks](https://polyhaven.com/a/white_sandstone_bricks) and [Qwantani Sunset](https://polyhaven.com/a/qwantani_sunset_puresky).
- [Software and font notices](public/notices.txt) cover Three.js, Cormorant Garamond and Manrope.

## Development

Use Node 22.12 or later. Run `npm ci` and `npm run dev`. A production build with `npm run build` outputs a static site in `dist/`. GitHub Actions deploys that directory to Pages from main.

For a local browser walkthrough, install browsers with `npx playwright install chromium webkit` and run `npm test`. To use WebKit run `ENGINE=webkit node tests/tour.mjs`. Set `SITE` to check a published URL.

The runtime uses Three.js, site-specific shaders, precomputed light on room surfaces, a soft inspection light on selected details, a fixed directional shadow map outside, adaptive resolution and a thin layer of drifting dust. The opening hall loads a small texture sheet before higher-resolution photographs arrive. Once the view settles, the renderer returns to the device’s still-image resolution budget. Rays through the visible part of the view select up to two plates for refinement. The additional texture cache holds at most five plates, up to 13 megapixels on compact devices or 34 megapixels on desktop. The browser can fall back to the base texture if an enhanced image fails. Only the selected location is rendered. Optional wind and footfalls are synthesized with Web Audio. This approach draws on [Building Afterlight with Astra](https://developers.openai.com/blog/building-afterlight-with-astra).

### Data preparation

Committed assets are sufficient to build the site. To regenerate the valley, put the Copernicus tile in `work/ext/dem.tif` and an [OSM XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=32.598,25.737,32.607,25.743) in `work/ext/kings.osm`. From that directory run `python ../../tools/terrain.py` with the libraries listed in the script. This also rebuilds the path data, ground sampling grid and occlusion field. The two .bin files are gzip-compressed. Then run `node tools/atlas.mjs` from the project root. Live OSM data may change.

`tools/materials.sh` packs Poly Haven tangent normals and shaded luminance into the ground textures. It expects the 2K JPEG diffuse, AO and GL normal maps under `work/ext/hires/` and the tonemapped sky JPEG under `work/ext/sky/`. Run `node tools/preview.mjs` after replacing any KV9 surface. These preparation steps use ImageMagick.

### Regenerating close-ups

The build uses committed textures. The optional offline process uses ImageMagick 7, Python 3.12, PyTorch and Spandrel. It works on overlapping tiles with a 32-pixel margin, averages four mirrored predictions, limits changes against a bicubic baseline and stores WebP textures. The script verifies the model checksum. The model weights stay out of the deployed site.

```sh
mkdir -p work/sr
uv venv --python 3.12 work/sr/env
uv pip install --python work/sr/env/bin/python torch torchvision numpy spandrel==0.4.2 safetensors
curl -fL https://huggingface.co/Phips/2xNomosUni_span_multijpg/resolve/main/2xNomosUni_span_multijpg.safetensors -o work/sr/2xNomosUni_span_multijpg.safetensors
work/sr/env/bin/python tools/upscale.py --force
```
