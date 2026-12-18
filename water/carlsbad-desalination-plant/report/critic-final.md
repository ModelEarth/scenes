# Critic reviews: realism rounds 1 to 5

There were five rounds, run on the full render with the surrounding landscape from OpenStreetMap, the Carlsbad Boulevard bridge over the discharge channel, the 40 s tour, the nature music and the horizon placement. In each round, a fresh critic subagent looked only at the three pose renders and the fly-through strip, and one pass of fixes followed.

- Rounds 1 to 3 were drafts at 1280x720.
- Rounds 4 and 5 were at 2560x1440.
- Round 5 began by fixing what round 4 left open, and the requested changes were made in the same pass (see critic-round5.md).

The full reviews are in critic-round1.md to critic-round5.md, and each round's images are in round1/ to round5/.

Each round's verdict was "major issues remain". The major issues changed from round to round:

| Round | Major issues the critic raised |
|---|---|
| 1 | Night water and land looked alike; the ground looked like snow; trees stood at the water's edge; the sunset sun was a large blown-out disc with no glitter; the overview's foreground was empty; the bridge couldn't be seen; tags were crowded |
| 2 | The night was too dark and flat; no surf at the shore; the trees looked like cones and diamonds; flow lines swept across the foreground; the lifted roof read as another building |
| 3 | The night was still flat with no horizon line; building walls glowed at night; the ground was smeared up close; the jetties were flat decks with trees on them; leader lines ran through the title |
| 4 | Night water looked patterned out to the horizon; the land south and east was dark and empty; the cutaway roof couldn't be seen; plant walls were overexposed at night; tags piled up at the intake |
| 5 | The land south and east was empty, with light pools that had no source; the lagoon couldn't be seen at night; close-up pipes read as fat colored tubes; the discharge channel looked dry; the cutaway walls were cut too low and the lifted roof hung over the wrong building; the near ground was blurry |

## Round 5 (final), as written by the critic

### Major
1. **The land around the site is empty and dotted with lights that have no source (1, strip 40 s).** Below y≈830, most of the overview is bare brown ground with a few scattered trees. The north town at the top right (≈1470–2180, 170–420) is dense, but this area has no houses, streets or parking lots. There are about ten large soft yellow light pools, 200–300 px across, at roughly (115,980), (590,1185), (1720,1300), (1790,525), (1855,910), (2240,820) and (2340,895). Each sits on empty ground, so they look like glowing discs or fog patches, not street lighting. The wide dark band running from (1855,385) down to (1665,1440), probably I‑5 or the rail corridor, has no lamps and no traffic. Fix: fill this land with the same kind of residential blocks and lit street grid as the north town. Give every light pool a road, lot or building, and cut their radius to about a third. Add freeway lamps along the band, plus headlight and taillight streaks.

2. **Agua Hedionda Lagoon can't be seen at night (1, strip 6 s / 35.2 s / 40 s).** The "Agua Hedionda Lagoon" tag at (1240,560) points at an area that looks the same as the land around it. In the strip, the lagoon water near the intake (frame 6 s, lower half) and the channel (frame 35.2 s) is almost black and reads as a hole. Fix: tint the night water slightly blue-grey and lighter than the land. Add a faint reflection of the sky and long streaks reflecting the shoreline lamps and town lights, and a thin bright edge along the shoreline, so the lagoon's shape shows in the overview.

3. **Flow lines become fat 3D tubes in close views (3).** In the intake view, the yellow and orange flows are 40–60 px tubes at (1600–2230, 895–1190) and (895–1420, 1035–1440). They cross over the Dilution pumps roof and end in a large cone at (1985,1190). They read as giant physical pipes floating in the air, and the pink, blue and white flows in the same frame stay thin, so the two styles clash. Fix: cap line width in screen space at about 6–10 px (or fade the tube to a line below a set camera distance), and keep arrowheads small and flat.

4. **The discharge channel looks dry and the bridge doesn't read as a bridge (3, strip 35.2 s).** Between the jetties (≈1470–1730, 485–640), the channel is sand-coloured, so no water joins the discharge pond to the surf. The Carlsbad Boulevard crossing at (1675–1895, 660–820) looks like a solid road slab with an orange block on it (1720–1845, 685–715). There's no opening, no piers and no water visible underneath. Fix: run the water surface continuously from the pond, under the deck, out between the jetties into the surf. Show the opening under the bridge with a dark soffit shadow, piers or abutments, and parapet rails. Remove the orange block or make it clearly a vehicle.

5. **The RO cutaway doesn't read as a cut into a hall (2, strip 21.6 s).** The racks stand on a pale open slab (≈715–2050, 485–920) with no wall stubs you can see. The lifted roof shows up as a translucent grey sheet over the pretreatment area (≈345–2075, 120–420), with the "Pretreatment filters" tag sitting on it, so it reads as haze over the wrong building. Fix: keep the walls standing to about half height and give the cut tops a distinct light cap colour. Lift the roof only about 1.5× the wall height, straight above the hall, with an opaque edge or outline (or hide it). Add a few interior light fixtures so the floor reads as indoors.

6. **The ground near the camera is a blurry smear (3).** The aerial texture over (0–1410, 820–1440) is stretched and blurred, so the grass, lots and side roads look like mud at this distance. Fix: blend in a tiling detail texture (grass, dirt, asphalt) by land-use type when the camera is close, or swap in a higher-resolution tile for the intake area.

### Minor
- **Horizon position.** It sits at about 93 px in image 1 (13 px below the 80 px target) and about 50 px in image 3, where most of the sky is behind the top toolbar. In the strip it's at about 110 px (16.2 s) and about 80–100 px (26.4 s and 35.2 s). Pitch image 3's camera up a few degrees and image 1's down slightly.
- **Night sky is a flat slab.** In image 1 the sky above y≈93 is an even slate grey with a hard edge against the sea. Darken the sky toward the top, add a thin glow of haze along the horizon, and consider faint stars.
- **Weak surf.** The beach in image 3 (0–1280, 550–640) shows only a teal band. Add two or three white foam lines that break and move, and a wet-sand strip.
- **Lit patches that look self-lit (2).** Yellow rectangles on top of the dark block at (1575–1765, 510–565) and (1420–1470, 560–580) look like stickers. Put them on the wall faces as windows, or dim them.
- **Black ladder object (2).** A tall black strip with rungs at (1205–1280, 885–1440) cuts through the foreground in front of the hall. Identify it and light it, or hide it in this preset.
- **Clutter at the intake (1).** At (780–895, 530–640), short yellow segments overlap the "Intake screens" and "Intake pumps" tags. Offset the tags or merge the segments.
- **Traffic line looks like a road marking (3).** The white flow along Carlsbad Boulevard (190–2175, 690–795) reads as a lane line. Give it a distinct colour or dashes.
- **Product water lines end in empty land (1).** The teal and green lines stop at (1395,1025) and (1440,1010). End them at an "to the aqueduct" marker or fade them out.
- **Selection ring (2).** The thick lime ellipse (805–1715, 475–975) cuts across trees and the info panel area. Thin it, dash it, or fade it after a moment.
- **Sunset lighting on land (3).** The land is dull and grey under an orange sky. Add warm light from the low sun and longer shadows.

### Strengths
- **Sunset water (3).** The sun glitter (≈510–900, 130–580) and the slow fade into the far sea are convincing.
- **The coast continues past the site (1).** The lamp-lit coastal road runs from (215,740) to (1600,180), and the lit town grid fades believably toward the horizon at the top right.
- **Jetties and the beach road (3).** The rubble jetties look rocky. Carlsbad Boulevard has lane markings, cars in their lanes, lamp posts and palms at believable sizes.
- **RO interior detail and tanks (2).** The 14 racks of vessels are clear, the product water tanks are well lit by nearby lamps, and the lamp posts around the plant cast small, plausible light pools.
- **The technical layer is readable (1, 2).** Dark tags with colour bars matching each flow, small arrowheads and the flow legend stay legible at night, and the flow routes are easy to follow.
- **The tour hangs together (4).** The steps are framed consistently, with step titles, and it ends back on the overview.

**Verdict:** major issues remain

## Fix pass after round 5 (checked in the re-rendered final/, not reviewed again)

- **Fixed: lights with no source.**
  - Yard and parking-lot lights now go only over shops and offices, not bare land.
  - The light pools under all the street lights are about half the radius they were.
  - The land south and east of the plant really is the former Encina station's grounds and open land, so no neighborhoods were invented there.
  - I-5 and the main roads keep the faint wash of street and headlight light added at the start of this round.
- **Partly fixed: the lagoon at night.** At night the water keeps a little of the sky's glow, so the lagoon is a touch lighter and bluer than the land. No reflection streaks were added.
- **Fixed: fat tubes.**
  - The thick yellow and orange shapes are the illustrative pipes on supports, not flow lines.
  - They're now painted neutral steel, so the thin flow lines on top carry the color.
  - Flow lines also narrow near the camera.
- **Fixed: dry channel.** Water is drawn from the discharge pond under the bridge and out between the jetties, over the sand bar the aerial shows there. The bridge's deck, piers and parapets are unchanged. The orange block on the deck wasn't looked into.
- **Fixed: cutaway.**
  - The halls' walls now stand to 45% of their height, with a pale band marking the cut.
  - The roof lifts 16 m instead of 24 m, so it hangs closer over its own hall.
  - The floor is pale and lit from inside.
- **Partly fixed: blurry near ground.** A fine pebble-scale grain was added within 70 m of the camera, on top of the round 5 sharpening. There are no tiling detail textures by land use.
- **Fixed (minor):**
  - The surf's foam lines show now: they lie on the beach's ground and catch what light there is.
  - The sunset pose is pitched up, so its horizon is about 83 px from the top.
- **Not fixed:**
  - The night sky's gradient and stars, as before.
  - The window patches on the hall west of RO.
  - The "ladder" in image 2, which is the old rail spur's ties seen from above. It now has a buffer stop at each end.
  - The segment clutter at the intake.
  - The traffic line's color.
  - The product water lines ending at the edge of the site.
  - The selection ring.
  - Warmer sunset light on the land.

## Final checks (final/)

- **Size:** index.html is 678.1 KB minified, 296.2 KB gzip, within the 300 KB budget. That breaks down as code 56.3 KB, site and landscape data 101.1 KB, aerial 128.9 KB and page 8.1 KB, all gzipped.
- **Performance:** measured in report-bench.json with `--bench --headed` at 2560x1440 over the 20 s scripted fly-through (the 40 s tour at double speed).
  - GPU time per frame (timestamp queries): 3.06 ms average, 5.77 ms p99, 6.19 ms max. No GPU frame exceeded 16.7 ms.
  - Frame interval: 16.68 ms average, 17.6 ms p99, 17.7 ms max, locked to the 60 Hz display.
  - The average GPU time rose from 1.35 ms after round 4. The aerial's sharpening takes four more texture reads per ground pixel, and there are about 5,000 more trees.
- **Memory:** the JS heap is 39.6 MB after garbage collection (108 MB before), the same as after round 4. Vertex arrays and painted maps are released once they're on the GPU.
- **Controls:** every check passes with scene-nav.js (report-check.json) and with the built-in fallback (report-check-fallback.json): arrows, turning, digit viewpoints, V, T, Esc, drag-look, selection, scenarios and the 2D map. The fallback's single 404 is the intentionally missing scene-nav.js.
- **Line clicks:** a scripted check clicked each of the 12 lines in the 3D view under each pathway chip (All, Drinking water, Systems), and all 36 clicks selected the line. Clicking the 2D map's plant boundary shows its note.
- **Phone and no WebGPU:**
  - At 400 px wide there is no horizontal overflow and no text under the minimum size (phone-400.png).
  - Without WebGPU the page falls back to the 2D map, and every control and number still works (no-webgpu.png).
- **Model tests:** 4 of 4 pass.
