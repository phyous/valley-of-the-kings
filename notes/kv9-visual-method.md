# KV9 visual comparisons

Run from the repository root with the project's Playwright Chromium, on a Mac with hardware-accelerated Metal. Start the two archived trees from their respective roots with their usual node_modules symlinks. Give each a separate Vite cache in the scratch directory. This example opens both servers in one terminal. It does no build.

```sh
mkdir -p work/release/qa
for pair in baseline:5241 current:5242; do
  (
    cd "work/release/${pair%:*}" || exit 1
    PORT="${pair#*:}" node --input-type=module -e '
      import {createServer} from "vite"
      import {resolve} from "node:path"
      import {realpathSync} from "node:fs"
      const port=Number(process.env.PORT)
      const cacheDir=resolve("../qa/cache-"+port)
      const app=await createServer({
        configLoader:"runner",cacheDir,
        server:{port,host:"127.0.0.1",strictPort:true,watch:null,hmr:false,
          fs:{allow:[resolve("."),realpathSync("node_modules"),cacheDir]}}
      })
      await app.listen()
      app.printUrls()'
  ) &
done
wait
```

Use the regular dev server on 5240 for the candidate. In a second terminal run these commands sequentially. The capture script opens one browser and closes each viewport before the next.

```sh
node tests/kv9-visual.mjs --list
node tests/kv9-visual.mjs --capture baseline,current --compare baseline,current
node tests/kv9-visual.mjs --capture next --compare baseline,current,next
```

The original comparison uses baseline b53a01b on 5241 and current 3d42f24 on 5242. The baseline must run first. Reuse its saved cameras across sessions. Each label gets JPEGs and an append-only outcomes.jsonl in work/release/qa. The most recent row for a given name wins. Use --resume for an interrupted run on the same code and assets. Omit it to refresh a changed version. A filtered comparison has a separate output directory.

```sh
node tests/kv9-visual.mjs --list --filter 'sun|wall|roof|stripe|c-base|extra'
node tests/kv9-visual.mjs --capture next --filter '^today-desktop-(sun|wall|roof|stripe|roof2|c-base)$'
node tests/kv9-visual.mjs --compare baseline,current,next --filter 'phone|landscape'
node tests/kv9-visual.mjs --capture localnow --native --site http://127.0.0.1:5242/ --filter 'desktop-day-'
node tests/kv9-visual.mjs --compare baseline,localnow --native --filter 'desktop-day-'
```

## Coverage and matching

The two archived versions share 345 views at 236 distinct positions. The walk has 79 inward and 79 return stations, offset half a metre along the path. Another 27 views look up at the ceiling and lintels. Selected wall joints, the rail, the red ink under magnification, the approach and the chamber threshold have dedicated views. The default set includes 279 present-day and 66 ancient views. It includes 303 desktop images at 1200 × 704, 28 phone images at 390 × 844 and 14 landscape phone images at 844 × 390. The phones use Chromium touch and DPR 2 emulation on the same GPU. Actual device performance needs separate testing.

The next label adds 75 views in the extended area through z = −37.85 m. These include both ends of the landing at x = ±2.66 m from z = −37.26 m onward. Use --extended for another label with the same access. The two older models stop at −32.94 m. Beyond their walking limits the comparison leaves a blank column. Historical poses farther into the chamber that were clamped in the older walk script are explicitly taken at the old limit for the shared comparison.

The test injects a camera probe only into Playwright's response for the main module. The baseline calls the real walking constraint for eye height and position. Subsequent versions use that identical world position, yaw, pitch and zoom, with a check on the resulting field of view. The stored walked position shows where the local path would have put the viewer. This distinction matters because the two archival versions place the exterior entrance about 3.9 m apart and their local eye heights at the final threshold differ by about 16 cm. Use --native with a separate label and --native on the comparison to deliberately compare local paths instead. For a new world-space reference use --reference followed by its capture label.

The script requests reduced motion, checks the GPU and detail setting, and hides the controls while retaining the vignette. Use --ui for a separate run with controls. It advances the idle timer after one frame, then waits for actual rest resolution, completed visible detail pages and three consecutive quiet frames. It records rendered resolution, selected plate, light and tile counters, JPEG hash and camera data for each image. Use --natural to run the full dwell timer. On a second capture of 12 selected views on 3d42f24 using natural timing, mean absolute channel differences on the thumbnails were below 0.7 levels out of 255. Differences can still arise from asynchronous texture loads and GPU sampling.

## Review

Open work/release/qa/compare-baseline-current/index.html or the corresponding three-label folder locally. Click any view and press 1, 2 or 3 to alternate between versions at the same scale. Left and right move to adjacent poses. Each row links to a compact six-pose sheet. The summary.json file includes mean luminance, dark and bright fractions and pairwise mean absolute RGB changes on the thumbnails. Sort by change to prioritize review, then check the full-size images. A large difference can reflect a corrected surface, lighting, an altered floor or a moved door. These values alone cannot establish historical accuracy or visual quality.
