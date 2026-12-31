# KV9 progressive detail

Comparison against the relief preview at `a854e94`. Both versions use the same source photographs, native close-up tiles, 10 texture slots per material and cache budgets of 16.5 or 35.5 million pixels. No changes to the deployed public site.

## What changed

- The viewer requests the visible wall as the final step settles. It checks again at the landing position if needed. Head motion, markers and contact shading keep their independent timing.
- Center tiles go first. New texture uploads wait during active camera movement. Compact devices upload at most one detail tile per frame. Desktops can upload two when the previous frame took at most 20 ms.
- Detail fades in over approximately 135 ms. Neighbouring tiles agree at shared edges and corners. Zoom changes can hold up to four old tiles per surface in spare slots while replacements fade in. A complete outgoing image is not guaranteed if all slots are in use.
- An initial link within eight metres of Gate B prepares the visible valley behind the loader. This shifts work from the first turn to startup for these links. The standard valley approach already prepares both sides of the doorway.

## Measurements

Each cell compares the relief preview with this version. Chromium on an M4 Max Mac Studio used 1440 × 900 at 2× for desktop and 844 × 390 at 3× with mobile emulation for compact. Both used the Mac GPU. The compact profile does not measure physical phone hardware.

Times are milliseconds after the last input. First tile means the first nonzero ready count for the new view, which can include cached tiles. Settled means all requested tiles are ready, blending has finished and the canvas has reached its resting size. The test samples renderer state on animation frames. It cannot measure the precise moment a viewer perceives detail.

| Layout | Action | First tile (ms) | Settled (ms) |
| --- | --- | ---: | ---: |
| Compact | Turn | 216 → 118 | 419 → 366 |
| Compact | Zoom to 3.6× | 186 → 84 | 424 → 350 |
| Compact | Zoom back | 200 → 51 | 433 → 300 |
| Compact | Turn back | 217 → 119 | 423 → 385 |
| Compact | Short walk | 868 → 150 | 1089 → 391 |
| Compact | Long walk | 866 → 150 | 1107 → 418 |
| Desktop | Turn | 227 → 152 | 440 → 351 |
| Desktop | Zoom to 3.6× | 197 → 106 | 432 → 301 |
| Desktop | Zoom back | 200 → 50 | 447 → 234 |
| Desktop | Turn back | 200 → 100 | 439 → 284 |
| Desktop | Short walk | 866 → 150 | 1105 → 401 |
| Desktop | Long walk | 868 → 151 | 1116 → 434 |
| Compact, throttled | Turn | 751 → 317 | 1584 → 899 |
| Compact, throttled | Zoom to 3.6× | 486 → 318 | 859 → 684 |
| Compact, throttled | Zoom back | 201 → 50 | 441 → 283 |
| Compact, throttled | Turn back | 568 → 283 | 2151 → 1333 |
| Compact, throttled | Short walk | 867 → 150 | 1701 → 1133 |
| Compact, throttled | Long walk | 865 → 151 | 1699 → 1118 |

The two unthrottled profiles each used two runs per URL with reversed order in the second pair. The throttled row uses one pair. Action times are medians. FPS and frame gaps use all movement intervals. Loader time and transfer are averages. Transfer includes only requests for close-up tiles initiated during the six actions. Cached tiles and overlapping requests can change the byte count.

| Layout | Moving FPS | Moving p95 (ms) | Worst moving frame (ms) | Direct link loader (ms) | Close-up transfer (MB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Compact | 57.6 → 60.0 | 18.4 → 18.4 | 321.7 → 35.5 | 1272 → 1888 | 10.06 → 10.06 |
| Desktop | 60.0 → 60.0 | 18.2 → 18.4 | 33.1 → 33.9 | 1252 → 1876 | 9.90 → 8.45 |
| Compact, throttled | 57.8 → 60.0 | 18.3 → 18.4 | 241.9 → 35.2 | 1283 → 1818 | 10.06 → 9.98 |

The main gain came after walking. Both layouts reached the first ready tile in about 150 ms. Preloading the valley added about 620 ms to a direct start near Gate B. It removed the 322 ms first-turn stall in the compact comparison. Desktop movement averaged 60 fps in both versions, with a slight change in p95 from 18.2 to 18.4 ms. The longest interval in the desktop settling windows fell from 53.1 to 35.5 ms. A 60 fps average still allows individual late frames.

The last tuning pass reserved the desktop resize frame for resizing and moved it earlier. The compact path retained the 113 ms threshold used for its measurements. The desktop results include this final change.

## Reproduction

Run the two production previews on equivalent origins. Set BEFORE to the earlier URL and SITE to the candidate URL, both ending in a slash. Use one performance run at a time.

```sh
npm test
ENGINE=webkit node tests/refine-handoff.mjs
ENGINE=webkit TOMB=kv9 ZOOM=4,8 MOBILE_ONLY=1 node tests/zoom.mjs
ROUNDS=2 node tests/refine-perf.mjs
MOBILE=1 ROUNDS=2 node tests/refine-perf.mjs
MOBILE=1 MBPS=24 LATENCY=55 ROUNDS=1 node tests/refine-perf.mjs
```

The benchmark starts at `#kv9/review-relief`. It waits for the room maps, pans with pointer capture, zooms in and out, returns, then walks from `#kv9/review-relief-gate` for 850 and 2,230 ms. This isolates close-up streaming. The chart includes the first turn. Touch layout uses simulated pointer, wheel and keyboard inputs. The throttled pair limits download to 24 Mbps with 55 ms latency after initial room load.

The handoff test holds native tile responses for 450 ms, checks that the previous wall remains selected and reverses a zoom during the fade. The shader test covers 16 tile occupancy patterns in each of clamp, repeat and mirror modes, including partial fades and shared corners. The story zoom test checks that all 89 KV9 stories finish at 4× and 8× without half-size tiles.
