# Critic round 3

A fresh critic subagent reviewed only the images in report/round3 (1280x720): the three poses and the fly-through strip. They show the version fixed after round 2.

## Fix pass after round 2 (what this round reviewed)

- The night is lighter where it was too dark. There are pools of street light across the towns around, from a light map over the landscape (street lights every 55 m on the larger roads and every 80 m on residential streets within 2.2 km). There is more moonlight on surfaces, a warmer ground tone, a brighter city glow on the horizon and brighter stars. The water reflects the street-light pools.
- Trees have rounded, clustered canopies: two or three lobes with six sides each, on trunks that reach the ground. The leaf colors are lighter and more varied, and the trees far off are simpler.
- Flow lines fade back near the camera, so they don't sweep across the foreground.
- In the cutaway, the lifted roof is see-through (three pixels in four are left out) and rises 24 m (was 16). The tour's reverse osmosis stop keeps its steeper view down into the hall.
- The ground under the aerial gets fine grain up close, where the photo's pixels smeared.
- The debris barrier is a thin line with orange floats on the water.
- The plant's halls have rows of roof fans, louvred vents on their long walls and a door on one end.
- The intake sunset pose is higher, so its horizon sits near the top of the view.

## Review, as written by the critic

### Major

1. **Night scenes are dark and flat (images 1, 2, 4).** In image 1 the ground below the plant is a near-uniform charcoal with no texture or variation. The sky and ocean are one flat grey, so the horizon can't be seen. It is probably about 110 to 120 px from the top, judging by where the town lights stop, rather than the intended 80 px. Neither the ocean nor the lagoon reflects any of the town lights or streetlights, so neither reads as water. The "Agua Hedionda Lagoon" tag points at what looks like dry land. Fix: use a deep navy night sky that is slightly lighter at the horizon, add a faint moonlit sheen and light reflections on the water, and make the lagoon distinctly darker and glossier than the land.
2. **Buildings are lit as if it were an overcast day at 22:10 (image 2; image 4 tiles at 16.2 s and 26.4 s).** The RO hall, the pretreatment buildings and the product water building have evenly lit pale-grey walls. Next to the black ground they look like they glow. There are no lit windows and no pools of floodlight on the walls. Fix: lower the ambient light on buildings at night, add a few warm emissive windows, and let the pole lights make visible pools on walls and ground.
3. **The ground near the camera is smeared and blurry (image 3, lower left under the title).** It looks like a low-resolution texture stretched over the terrain, and it is the least realistic part of an otherwise good sunset frame. Fix: increase terrain texture resolution near the camera, or add a ground detail texture.
4. **The shoreline at the discharge channel is unconvincing (image 3, centre).** The two jetties look like flat, sharp-edged grey decks rather than rock jetties. Green cone trees sit on and next to the jetties and on the sand. The beach has no white surf line. Fix: make the jetties rough dark rock, remove trees from the jetties and sand (keep the palms along the road), and add a foam band where the waves break.
5. **Labels and flow lines run into the title text (images 1 and 3).** In image 1, the "Discharge pond", "Intake screens", "Intake pumps" and "Switchyard" tags are stacked tightly with leader lines crossing each other. The Switchyard leader and the yellow flow line run straight through "Seawater to drinking water". In image 3, the thick orange and yellow pipes cross the title and its subtitle. Fix: spread out the tags in that cluster, stop leader lines before they reach the text block, and put a soft dark backing behind the title.

### Minor

- **Image 2, top centre:** the lifted roof shows as a stippled, screen-door dot pattern near "Pretreatment filters", which looks like a rendering glitch. Either solid translucency or a ghosted roof outline would read better.
- **Image 2:** a yellow-green curve across the ground, from the left of the hall round to the right, has no explanation. It reads as stray geometry. The orange brine line zigzags far off across the terrain and grabs the eye more than the hall does.
- **Image 3:** the flows near the camera are drawn as very thick 3D pipes, so they look like oversized pipelines floating above the ground. Make them thinner at close range.
- **Image 3:** the sun sits behind the title card in the top left, so only its glare shows. The ocean's wave texture repeats visibly and has the same contrast right up to the shore.
- **Image 3:** I couldn't confirm the Carlsbad Boulevard bridge. The road looks flat where the pink discharge line crosses it, and the right edge is behind the panel. One frame should show the deck edge, the railing and the water under it.
- **Trees everywhere:** uniform dark low-poly cones read as Christmas trees. Mixing in rounded canopies (eucalyptus) and low coastal scrub would suit Carlsbad better. In the 16.2 s tile, the cones next to the filter building look oversized.
- **Image 3 horizon:** at about 105 px from the top, it is a little lower than the 80 px target.

### Strengths

- The sunset in image 3 works well: the warm pink-to-grey sky gradient, the sun glitter on the ocean, and a clear horizon line with slight haze.
- The town lights to the upper right in image 1 look like a believable night street grid, and in the 35.2 s tile hill silhouettes appear on the horizon. The surroundings continue past the mapped site.
- The RO cutaway reads clearly: you can see the membrane rack rows inside the hall, along with the tanks, pole lights, railway track and red-roofed houses nearby.
- The UI holds together: the frosted panels, the flow colours that match their legend, and the tags with small gauges. The tour frames each stage clearly and ends back at the overview.
- Carlsbad Boulevard looks right, with a dashed centre line, streetlights and a row of palms.

**Verdict:** major issues remain
