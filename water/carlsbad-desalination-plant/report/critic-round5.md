# Critic round 5

Round 5 is the final round, rendered at 2560x1440. It started by fixing what critic-final.md left open after round 4. A fresh critic subagent then reviewed only the four images in round5/: the overview, the RO cutaway, the intake at sunset and the fly-through strip. One pass of fixes followed, checked in the re-rendered final/.

## Fix pass after round 4 (what this round reviewed)

- **Cutaway.** While the roof is lifted, the RO and pretreatment halls' walls are cut down to sill height (1.3 m). The walls above the sill, with their louvres, door and high windows, stay as a faint ghost. The hall floors are pale and lit from inside.
- **Jetties.** The box-shaped armour stones are replaced with irregular faceted boulders, set along both sides and scattered over the top.
- **Surf.** Broken foam lines were added along the open coast on the site, offshore of the mapped shoreline. The channel mouth was left out.
- **Tanks at night.** Each product-water tank has a floodlight on its rim.
- **Rail.** The old power station's spur, which really does end in the yard, now has a buffer stop at each end.
- **Blurry mid-distance ground.** The aerial is sharpened slightly (an unsharp mask) out to about 700 m, and the ground grain now reaches about 380 m.
- **Flow lines up close.** The screen-width cap narrows near the camera.
- **Sparse trees.** Tree density around the site was raised for yards, open land, scrub, parks and wetlands, with up to 21,000 trees.
- **Dark land south and east at night.** I-5 and the main roads now carry a faint wash of street and headlight light. Yard and parking-lot lights were added over shops, offices and works within 1.6 km.
- **Requested changes.**
  - The chemical delivery line, which a delivery truck drives along, now follows the mapped service roads (six OpenStreetMap ways) from Carlsbad Boulevard to the east side of pretreatment.
  - Lines that did nothing on click now respond. In 3D, every non-water line (power, traffic, deliveries, trains, data, money) was drawn at 0.42 opacity and skipped by picking. Every line can be picked now, faded ones from a shorter reach, and picking a line that's off the current pathway switches to that line's pathway.
  - In the 2D map, the dashed plant boundary shows a note and frames the plant.
  - In the aerial comparison, each overlay outline (building, jetty, road) names itself when clicked.

## Review, as written by the critic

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
