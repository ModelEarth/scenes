# Critic review, round 1 (1280x720)

Images reviewed: report/round1/.

The scene is atmospheric and reads as a festive winter night, but it has several problems: the camera passes through buildings, snow falls indoors, distant buildings float in the air, there are almost no bots, and the three Spirits zones and the low sun aren't visible.

**Issues**

1. **MAJOR: the fly-through clips into geometry (tour-strip, 0.0 to 4.4 s).** The camera starts down among the rooftops, and at 4.4 s a brick wall with windows fills the whole frame. Add a collision margin of at least 3 m around buildings to the tour path, or lift that stretch above the roofline before it drops into the square.

2. **MAJOR: snow falls inside the lobby (pose-4, tour 13.3 s).** Flakes float in front of the desk and the ceiling. Hide snow particles inside building volumes, or turn the particle system off while the camera is indoors.

3. **MAJOR: far buildings float with no ground (pose-6, tour 0.0 s).** The towers at the top left hang in pink haze with no base. Extend them down to the ground, or increase the fog so they fade out from the bottom.

4. **MAJOR: the bots barely appear.** Only two small grey penguins show, at the bottom edge of pose-3, and none appear in poses 1, 2, 4 or 6. They aren't glossy white either, and their status rings can't be read. Put bots in the mid-ground of every pose, use near-white shells with a little sheen, and make the rings 1.5 to 2 times thicker.

5. **MAJOR: the three Spirits zones look the same.** The west street doesn't have a silvery-white Past glow, and the misty edge is a pink-mauve haze rather than dim blue-violet fog. Give Christmas Past a cool white light over its trees, and make Yet to Come darker, bluer and thicker.

6. **MAJOR: no sun near the horizon (pose-2).** The sky there is a soft pink-mauve gradient with no blue core and no orange halo. Add a low sun glow with a pale blue center and a rust-orange halo, and warm the gradient from pink toward butterscotch.

7. **MAJOR: the great tree isn't Victorian (pose-3, pose-1).** It's a smooth cone in stacked layers, and the snow splotches look like camouflage. Use tiered branch clusters, replace the splotches with white edges along each tier, and add ribbon swags and candle-style lights.

8. **MINOR: the office windows are flat tiles (pose-3, pose-1).** They're a uniform grid of beige squares with nothing behind them. Vary the brightness and add warm amber tints, some dark windows and a few candle silhouettes.

9. **MINOR: the cars don't read as cars (pose-1, pose-2).** They look like flat trays with a blob on top, and in pose-1 one is cut off at the bottom of the frame. Give them a cab shape, and turn the solar tarp into a flat panel on posts. Then move the pose-1 camera.

10. **MINOR: the lobby is bare (pose-4).** The walls are blank beige, the desk is a plain box, and an unexplained glowing white bar sits on the desk. The revolving door can't be made out. Add wood panelling, a reception bot, and a clear revolving door, and remove the bar.

11. **MINOR: the ice accent and the rain-garden streams aren't visible anywhere.** The only blue-green is the status rings. Add an ice edge along the streams in pose-1 or pose-3.

12. **MINOR: the black spikes on the rooftop in pose-6 read as debris.** Make them simpler and lighter, or remove them.

**What works well**

- The storefronts in pose-2 (left side) have warm interiors with garlands, wreaths and candles. That's exactly the "Christmas Present" feel.
- The lantern-lit path winding through the square in pose-1 and the frosted lights on the bare trees look good and have strong silhouettes.
- Pose-2 has good depth: lights in the foreground, rows of trees in the middle, and a hazy skyline behind. The green bike lanes in pose-6 also read clearly.
