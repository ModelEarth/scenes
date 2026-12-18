# Critic round 4 (final round)

A fresh critic subagent reviewed only the images in report/round4: the three poses at 2560x1440 and the fly-through strip. They show the version fixed after round 3. As prompt.md sets out, the version fixed after this round is not reviewed again.

## Fix pass after round 3 (what this round reviewed)

- The night sky is a deeper navy, lighter toward the horizon. Night haze is thinner, so the sea's horizon shows. The ambient light on buildings is lower at night (2.7, was 3.8), while the ground keeps its brightness. The water has a broad moonlit sheen.
- In the cutaway, the lifted roof is drawn by its own translucent pass, which replaces the stipple.
- The plant's halls have single windows high on their long walls, some lit at night.
- The ground under the aerial has stronger fine grain at three scales up close.
- The jetties are a low rock core under armour stones, set close along both sides and scattered over the top.
- No trees on the beach side of the Boulevard (palms only right along it) or on the jetties. The tree canopies are domed rather than conical.
- A tag whose anchor is under a panel or the caption stays hidden, so no leader line runs through text. The caption's backing is darker.
- The intake sunset pose is higher and faces a little south.

## Review, as written by the critic

### Major

1. **The ocean and lagoon at night look patterned, not wet (image 1 and strip tiles 1 and 5).** Both bodies of water show the same high-contrast blue and black blotches. The blotches stay the same size from the shoreline to the horizon, so they read as a camouflage texture rather than waves. The lagoon also looks exactly like the open ocean. Fix: fade the wave normals and contrast with distance, add a sky and moon reflection term (a Fresnel term) so far water turns into a smooth sheen, and give the lagoon calmer, smaller waves than the ocean.
2. **The land is nearly black and featureless at night (image 1, lower 40% and right side; strip tile 5).** The plant sits on empty dark ground with a few sparse tree blobs. The neighborhoods to the north show lights, but the ground south and east of the plant (bottom of image 1) shows no houses, streets or lights. This breaks the sense that the landscape continues past the mapped site. A very wide dark band runs diagonally from the plant to the bottom edge (about x 1200 to 1450 at display scale). It reads as a large shadow or hole, not a road or rail corridor. Fix: raise the moonlit ambient light a little, add streetlights, lit windows and car lights to the surrounding roads and houses, and give that corridor pavement shading or light.
3. **The RO cutaway does not read as a cutaway (image 2, strip tile 3).** The membrane racks look like they sit on top of a solid dark roof. No lifted roof slab is visible above them, and there is no interior floor or wall section. Fix: show the raised roof as a ghosted slab above the hall, cut the walls down to sill height so you see into the room, and light the interior floor so the racks sit inside the hall.
4. **Plant buildings are overexposed compared with everything else at night (strip tiles 2 and 4; image 1, product water building).** The white walls and storage tanks glow almost white while the land next to them is black. They look self-lit rather than floodlit. Fix: lower the albedo of the walls and tanks, and let the lights fall off with distance so only areas near the lamps are bright.
5. **Labels pile up at the intake (image 1, about x 620 to 730, y 370 to 500).** The Discharge pond, Intake screens and Intake pumps tags are stacked so closely that their leader lines cross, and the yellow and orange flow lines are hard to tell apart beneath them. Fix: fan the labels out with collision avoidance, or merge them into one Intake tag at this zoom.

### Minor

- **Horizons.** In image 1 the horizon sits at about 93 px of 1440, which is on target. In image 3 it is about 122 px, a little beyond the 80 to 110 px range. In both, the sky meets the sea at a hard ruler-straight line. A thin haze band at the horizon would help, and the flat grey night sky in image 1 could use a faint gradient or moon glow.
- **Jetties.** The discharge jetties in image 3 are stacked rectangular boxes. Irregular boulder shapes would make them read as riprap.
- **Surf.** The beach in image 3 has no visible breaking surf or foam line where the water meets the sand.
- **Blurry ground.** The ground texture in the middle distance of images 2 and 3 is smeared and low resolution, for example the lot to the left of the dilution pumps. Detail textures, or a sharper mid-range tile, would fix this.
- **Window patches.** The beige window patches in image 2 are scattered randomly, and some appear on rooftops (about x 1240 to 1380, y 405 to 435). They should line up in rows on the walls.
- **Flow lines up close.** In close views (image 3) the flow lines become thick outlined pipes that dominate the frame and float over the terrain and road. Capping their screen width would keep them "thin lines" at every zoom.
- **Rail track.** The rail track in the foreground of image 2 appears to end abruptly at the plant road.
- **Storage tanks.** The tanks in image 2 are plain grey cylinders. A roof cap, a ladder or a seam line would add realism cheaply.
- **Trees.** Trees are sparse and look alike, and in image 1 they read as dark umbrellas on bare ground. Denser canopy along the lagoon and in the residential areas would help the surroundings.
- **Tour ending.** The tour's last tile (40 s) ends on a steeper pose than the default overview, with no horizon in view. Ending on the default view would make the return feel complete.

### Strengths

- **Sunset.** The sunset sky in image 3 is convincing: a warm gradient, the sun's glow, and a well-aligned glitter path on the water.
- **Bridge.** The Carlsbad Boulevard bridge over the discharge channel is present and believable, with a deck, a pier, lane markings and cars. The pink discharge line passes beneath it clearly.
- **Northern surroundings.** In image 1 the city lights and street grid to the north continue all the way to the horizon, which sells the scale of the coastal setting.
- **Intake area.** The details here read well: the floating buoy line, the intake screen bays, the palms along the boulevard and the reeds at the lagoon's edge.
- **Technical layer.** The panels are calm and legible, the flow colors are distinct, and the arrowheads show direction clearly. The RO info panel is well structured, with its sourcing shown.
- **Lighting.** Pole lights with small pools of light on the ground give the night scene a believable industrial feel near the plant.

**Verdict:** major issues remain
