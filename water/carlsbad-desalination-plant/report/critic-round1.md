# Critic round 1

A fresh critic subagent reviewed only the images in report/round1 (1280x720): the three poses and the fly-through strip. They show the first full render with the surrounding landscape from OpenStreetMap, the Boulevard bridge, the slower tour, the new sound and the horizon placement.

## Review, as written by the critic

### Major

1. **At night, water and land look almost the same (images 1, 2, 4).** In the overview, the ocean on the left, the lagoon in the upper middle and the ground around the plant are all the same flat blue-gray. The shoreline only shows because of the row of streetlights. Fix: make night water clearly darker and slightly glossy, with a faint moon or sky reflection and some ripple highlights. Give land a warmer, rougher dark tone, and add a thin pale surf line along the beach.
2. **The ground looks like snow (images 2 and 3).** In the RO view, the terrain is pale gray with bluish blotches. In the sunset view, the foreground is near-white. Neither reads as coastal Carlsbad. Fix: use separate ground colors for dry scrub (olive and tan), lawns, asphalt and sand. Lower the ground's brightness at night so it sits below the buildings.
3. **Trees seem to stand in the water (image 3).** Behind the white shoreline strip (about y 350–380), the palms and conifers at x 30–560 have their bases against the ocean surface. Either the beach and berm are missing or the trees are placed past the coastline. The palms also look like flat umbrellas on sticks. Fix: keep trees on land, widen and model the sand beach, and give palms drooping fronds.
4. **The sunset sun and ocean don't match (image 3).** The sun is a large, blown-out white disc about 110 px wide. At 16:23 in December it should be smaller, orange and close to the horizon, with a bright glitter path on the water beneath it. The ocean has no glint at all and is equally sharp right out to the horizon. Fix: make the sun smaller and warmer, add a glitter path below it, and add haze that fades the distant ocean.
5. **The overview has a large empty area (image 1).** From about y 450 down, and on the right below the plant, the terrain is blank gray with no roads, houses or trees. No trees show anywhere in the overview, so the surroundings don't carry on convincingly past the mapped site. The neighborhood is only a grid of dots at the top right, with no houses or roofs you can see. Fix: carry trees, roads and house shapes into the foreground and the surrounding area, and add a few lit windows.
6. **I couldn't find the Carlsbad Boulevard bridge over the discharge channel.** It doesn't show clearly in image 1 (left of the "Discharge channel" tag), image 3 (around x 570–800, y 300–360) or tour frame 35.2 s in image 4. Fix: give the bridge a visible deck edge, railing and piers, and light it with the Boulevard's streetlights where it crosses the channel.
7. **Labels crowd together in the overview (image 1).** "Discharge pond", "Intake screens" and "Intake pumps" are stacked on top of each other in the center. "Pacific Ocean" points to land beside the discharge channel. Fix: spread the tags out with longer leader lines, and anchor "Pacific Ocean" out on the open sea.

### Minor

- Buildings are plain gray boxes with no windows, roof equipment or edge detail (images 2 and 4). At night they are lit evenly, as if under overcast daylight, instead of by the nearby lamps.
- The pretreatment basins at 16.2 s in image 4 are bright flat cyan and look like swimming pools. Darker, deeper water with a soft rim would look more real.
- The product water tanks in images 2 and 4 are plain untextured cylinders. They need a roof cone, a ladder or a seam band.
- In image 2, the "Cutaway" button is on, but the RO hall roof isn't visible. It reads as missing rather than lifted, and a faint raised roof outline would make it clear. The "Reverse osmosis" and "Energy recovery devices" tags also touch.
- The black ladder-like strip in image 2 (railway, x ≈ 600–640) looks like a hole in the ground. It needs ballast and rails with some contrast.
- The odd curved gray arc at the bottom right of image 3 (x ≈ 1220–1250) looks like a stray pipe or road ribbon sticking up out of the ground.
- The night sky is a flat gray-blue with no gradient, stars or glow near the horizon (images 1 and 4).
- Close to the camera, the flow lines grow into wide ribbons (the blue, orange and yellow lines in image 3) and take over the foreground. They should keep a maximum width on screen.
- The streetlights are points with weak light pools. Small warm pools on the roads would add realism.
- In tour frame 40 s of image 4, the "Debris barrier" and "Intake screens" tags sit at the bottom edge next to the flows panel.
- The time stamps on the strip (for example "6 s") cover the plant title. This is only in the report image, not the app.

### Strengths

- In the oblique night views (image 1 and the tour frames), the horizon sits close to the intended 80 px from the top.
- The ocean surface at sunset has a convincing fine ripple texture.
- The colored flow lines with arrowheads read clearly against the dark scene, and their colors match the flows panel legend.
- The frosted-glass panels, step pills and gauges in the name tags are calm, consistent and easy to read in all four views.
- The RO cutaway shows the membrane racks clearly as rows, so the process is easy to follow.
- The tour frames are framed well, each centered on its step, with a clear caption.

**Verdict:** major issues remain
