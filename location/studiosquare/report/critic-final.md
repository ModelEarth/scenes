# Critic review, final round (round 8, 2560x1440)

Images reviewed: report/round8/ (pose-1, 2, 3, 4, 6 and tour-strip.jpg). Earlier rounds: critic-round1.md to critic-round7.md.

**Round 8 realism review**

1. **MAJOR – Cars (poses 1, 2, 6; strip 17.7 s and 19.9 s).** The covered cars look like grey, low-poly rubber shells. In pose 2 the foreground car shows its mesh triangles, and its wheels are flat black discs. From above (pose 6) the cars look like rows of trash cans or top hats, and every one is the same grey, so you can't tell a hatchback from a pickup. Fix: make the cover semi-translucent or tint it to the paint colour so the body shape and paint show through. Smooth the normals, give the wheels tyre sidewalls and rims, and add a windshield line under the cover.

2. **MAJOR – Lit windows (poses 1, 2, 3, 6).** Nearly every lit window has one bright dot in the middle, so the facades look like grids of candles. Fix: replace the dot with a room behind the glass (ceiling light spread, furniture silhouettes, a blind or curtain at some windows) and vary brightness and colour temperature across floors.

3. **MAJOR – The great tree (poses 3, 1; strip 8.8 s).** The tree is a stack of plastic cones with jagged edges. The garland is a thick neon-red tube, the baubles are too big, and the star floats away from the tip. Fix: use denser needle clusters with a noisy silhouette, thinner strands of lights, smaller and more numerous ornaments, and put the star on the tip.

4. **MAJOR – Snow ground (poses 1, 3; strip 0.0 s and 2.2 s).** The plaza is flat, uniform white with no drifts, ruts, slush, or build-up against curbs and tree pits. Fix: add a height/normal texture for drifts, footprints along the lantern path, darker trampled patches, and snow on ledges, sills and the brick cornices.

5. **MAJOR – Tour opening (strip 0.0 s and 2.2 s).** The first two frames look at a bare snow floor boxed in by walls. Nothing happens and it reads as a camera error. Fix: start the fly-through on 5th Street or above the tree.

6. **MINOR – Shrubs (poses 2, 1).** The planters hold perfect dark-green hemispheres with stray red domes. Fix: use irregular boxwood clumps with snow caps and leave out the red domes.

7. **MINOR – Bots (poses 1, 2).** The reindeer and heron are boxes on stick legs, which looks like a placeholder, not ceramic, wood and brass. Fix: give them rounded ceramic shells, wood joints and brass trim.

8. **MINOR – Snowflakes (poses 1, 2, 3).** The flakes are big, identical round discs with no motion blur or depth-of-field. Fix: vary size and opacity, add slight streaks, and blur the closest flakes.

9. **MINOR – Lobby (pose 4).** The desk and benches are plain boxes, the floor and ceiling are flat with no texture, the window band at top right is blown out, and the garland floats on the wall. Fix: add floor tile reflections, ceiling coffers, elevator call panels and floor indicators, and cap the exposure at the glass.

10. **MINOR – Green roofs and Spirit zones (pose 6).** The green roofs look like flat mats with oval holes. The silver mist and violet afterglow zones can't be told apart from above. Fix: give the planting some height and tint each zone's fog and lights.

11. **MINOR – Road (pose 1).** Blotchy dark streaks run across the asphalt, likely shadow artifacts. Fix: raise the shadow resolution or bias, and add a wet, slushy road texture.

**What works**
- Warm and cool lighting balance well: lantern pools, glowing streetlights and storefront spill light on the snow.
- The afterglow down the street (pose 2) has real atmospheric depth.
- The fog over the distant city (pose 6) sells the scale.
- The bare trees with lights and the storefront garlands look convincing.
- The penguin bot in the lobby reads as a finished product.

**Score: 5.5 / 10.** The mood is strong, but the cars, windows, tree and ground still look like placeholders.

## Fixes made after this review (shown in report/final/)

- **Cars:** rounder silhouettes and wheels from finer geometry (cylinders 14 to 20 sides, spheres 14x9 to 18x11), and a dark hub at the centre of each alloy. Under the covers, the glass is a darker fabric tone, so the windshield and side-window line reads through the tight fabric.
- **Lit windows:** candles in about 12% of brick windows instead of 40%, and smaller, so the facades no longer read as grids of dots.
- **Great tree:** the star sits on the tip, the garland is a thinner continuous ribbon that follows each swag's slope, and the baubles are smaller.
- **Tour opening:** the fly-through now starts high over 5th Street looking across the square and tree (strip 0 s and 2.2 s), not in a bare courtyard.

**Left open:**
- Snow height and drift detail beyond the trodden paths in the paving.
- Rooms behind the facade windows.
- More finished bot shells for the reindeer and heron.
- Irregular shrub clumps.
- Snowflake depth of field.
- Lobby coffers.
- Stronger zone tinting when seen from above.
