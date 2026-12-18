# City Holiday Celebrations: Tech Square

Tech Square on 5th Street in Midtown Atlanta on a snowy winter night. A Christmas Carol is staged as a festival of lights, and animal bots in a white ceramic, wood and brass finish do the work.

`index.html` is the whole scene in one file. It uses hand-written WebGPU and WGSL, makes no network requests, and generates all geometry, lighting and audio in code.

- **Size:** 90.8 KB minified, **37.3 KB gzip** (budget 300 KB).
- **Layout:** from mockup 1 (the great tree in the square), with mockup 3's Three Spirits zones along 5th Street:
  - **Christmas Present:** gold, in the square, the hotel feast hall and the cafes.
  - **Christmas Past:** silver light over the old trees and stone lanterns to the west.
  - **Christmas Yet to Come:** blue-violet fog at the far west edge.
- **Changes from the mockup review:**
  - Two rows of trees on each side of the square, in planters flush with the paving.
  - Doors along every frontage.
  - The Centergy One main entrance: a revolving turnstile with a single glass door on each side.

## Controls

| Input | Action |
|---|---|
| WASD, Q/E, Shift | Move, down/up, fast |
| Arrow keys | Turn left and right, tilt up and down (faster with Shift). In the menu, Left and Right step through its buttons |
| Mouse | Look (a click for pointer lock, another click to leave it; dragging also works; the wheel zooms in pointer lock) |
| Double-click | Stop all motion, and again to go on |
| 1–7 | Viewpoints |
| T | Tour, gliding from the current view toward the great tree, then round the great tree just outside its boughs, through the Centergy One lobby and back down the square, turning toward the bots it passes, and ending turned to face the square |
| B | Blizzard: the whole tour, opening with a sweep up over 5th Street, while 2 feet (0.61 m) of snow builds on the ground, roofs and parked cars, in wind-driven snow and white-out haze; the snow stays afterwards, and B starts a fresh fall |
| M / H / Esc | Mute / stats / menu |
| Touch | One finger looks, two fingers move; buttons for viewpoints, tour, blizzard and menu |

The controls come from the shared navigation, `/project/goals/world/scene-nav.js`, which `src/page.html` loads before the scene's script. Opened from a file, where that can't load, the scene uses its own fallback (`wireFallback` in `src/60-app.js`): the same keys, mouse look and touch, without the menu's arrow keys, the wheel zoom or the double-click.

## Build and checks

The tools use esbuild and playwright-core from `../../../chat/node_modules`.

```
node tools/build.mjs [--dev]                                   # src/*.js + page.html -> index.html (dev.html unminified)
node tools/bench.mjs --shots --poses 1,2,3,4,6 --w 2560 --h 1440 --out report/final
node tools/bench.mjs --strip --out report/final                # tour contact sheet
node tools/bench.mjs --at 20,30.5 --out report/final            # pictures at those seconds of the tour
node tools/bench.mjs --live                                     # plays the tour in real time, logging the bots it turns to
node tools/bench.mjs --bench --headed --w 2560 --h 1440        # report/perf.json
node tools/bench.mjs --alloc --headed                          # report/alloc.json
node tools/bench.mjs --controls --headed                       # report/controls.json (its server also answers /project/goals/world/)
```

## Results

All measured on this Mac (Apple Metal 3 adapter in Chrome), not on the RTX 5070 Ti target.

**Performance** (`report/perf.json`): the tour at 2560×1440.

| Measure | Average | p99 | Max |
|---|---|---|---|
| GPU (timestamp queries) | 4.51 ms | 5.78 ms | 7.08 ms |
| Frame | 8.33 ms (120 Hz display) | 9.4 ms | 9.4 ms |
| CPU per frame | 0.36 ms | | |

- No frame took more than 16.7 ms.
- Both targets are met: GPU average ≤11 ms and no frame over 16.7 ms.

**Allocation** (`report/alloc.json`):
- The heap goes from 10.4 MB to 10.7 MB over the tour, with only young-generation collections (43 over the tour).
- About 2.2 MB/s of short-lived garbage remains. It comes from V8 boxing floating-point arguments in the emitter calls inside the bot rigs. It causes no frame hitches (frame max 9.4 ms).

**Controls** (`report/controls.json`): all 27 advertised controls pass in headed Chrome, including touch (emulated) and the on-screen buttons.
- Automated Chrome refuses pointer lock, so mouse look was verified through the drag fallback.

**Visual critique:** eight rounds, each reviewed by a fresh critic that saw only that round's images.

| Round | Resolution | Review | Images | Score |
|---|---|---|---|---|
| 1 | 1280×720 | `report/critic-round1.md` | `report/round1/` | none given |
| 2 | 2560×1440 | `report/critic-round2.md` | `report/round2/` | 6/10 |
| 3 | 1280×720 | `report/critic-round3.md` | `report/round3/` | 6/10 |
| 4 | 1280×720 | `report/critic-round4.md` | `report/round4/` | 6/10 |
| 5 | 1280×720 | `report/critic-round5.md` | `report/round5/` | 6.5/10 |
| 6 | 2560×1440 | `report/critic-round6.md` | `report/round6/` | 6/10 |
| 7 | 1280×720 | `report/critic-round7.md` | `report/round7/` | 5.5/10 |
| 8 (final) | 2560×1440 | `report/critic-round8.md` | `report/round8/` | 5.5/10 |

- Each round was followed by one pass of fixes. Rounds 3 to 8 aimed at realism.
- `report/critic-final.md` holds the round 8 review, the fixes made after it, and what is still open.
- Final screenshots: `report/final/pose-1,2,3,4,6.png` and `report/final/tour-strip.jpg`.

**Rounds 7 and 8:**
- **Open items from round 6:**
  - The bear has jointed legs: a wood thigh, a brass knee, a ceramic shin with a brass cuff, and a broad paw.
  - Parapets carry snow lips.
  - The plaza paving shows trodden paths through the snow.
  - The lobby has a darker acoustic ceiling and a lighter polished floor.
- **Round 7 fixes:**
  - Green roofs sit on the parapet block, so sedum beds (green with some winter-red) show from above, with snow patches.
  - The rooftop PV racks were also lifted clear, and the HVAC units vary.
  - The tree has a continuous sloped garland, more bough clusters and less droop at the base.
  - The road's tire tracks are broken up.
  - The Past mist is more silvery.
  - Fewer cars are parked.
- **Round 8 fixes:** listed in `report/critic-final.md`.

**Cars and solar covers:**
- **Cars:** smooth modern bodies built from continuous curved pieces:
  - A straight-sided core with an elliptical shoulder rolling into the belt line, a rounded rocker, and half-elliptical ends with rounded corners.
  - A flush tapered glass canopy that leans back for a sloped windshield and rear window, with a B-pillar and a body-coloured roof.
  - Slim LED light bars wrapping nose and tail, flush door handles and mirrors.
  - Alloy wheels sitting in dark arches.
  - **Body types:** compact hatchback, sedan, crossover SUV, small electric van and pickup with an open bed. They differ in length, wheel size, belt and roof height.
  - **Paints:** pearl white, silver, graphite, deep blue, red, sage, sand and slate.
- **Covers:** about 60% of the street-parked cars wear a thin solar stretch cover.
  - It is the same shell 1.2 cm off the paint, so the outline reads clearly with no puffiness.
  - A darker tone over the glass shows the window line.
  - Tension wrinkles fan out over the wheel arches and run back below the mirrors.
  - The hem is tucked just under the sill.
  - A fabric material (mat 20) gives a faint solar-cell grid, a fine weave and a soft grazing sheen.
  - A charge light sits at the front corner.
- **Deck:** solar canopies on slim masts stand only on the parking deck's top level, over uncovered cars.

Map data: © OpenStreetMap contributors (ODbL), via `goals/world/energy/tech-square-map.js`.
