# Flow lines: thin lines with arrows on them

Guidance for drawing process flows (water, brine, power, traffic, data, money) in a scene's 3D model and 2D map. It comes from the earlier San Diego desalination scene (project/goals/world/water/desalination-san-diego: water-animation.js, site-map.js and desalination.css), and from what worked when this Carlsbad build adapted it. Paste the "For a prompt" section into a future prompt; the rest explains it.

## For a prompt

Draw every flow as a thin line with small arrowheads moving along it, never as a wide ribbon or a tube that hides the model:
- 3D line width: about 0.6 to 1.6 m for the largest flow, growing with the square root of the amount, and never thinner than about 2 px on screen, so distant lines stay readable without getting fat up close. Face each line toward the camera.
- Arrowheads ride on the line in the flow's color: small triangles about 3 times the line's width and 4 times as long as the line is wide, with a thin dark edge so they read over a bright ground. Space them from the amount (about 13 to 26 m apart, closer for bigger flows; never closer than 2.6 arrow-lengths) and move them at a speed that grows with the amount (for example 6 + Q/8 m/s for Q in MGD).
- A dark under-stroke or edge (#06151c at about 60 to 85%) separates each line from the ground and from lines that cross it. At night add only a faint glow of the line's own color.
- Hover thickens a line about 1.6 times; a selected line is also 1.6 times as thick and slightly brighter; lines outside the chosen pathway fade to about 0.2 opacity.
- Lines hidden behind buildings or underground are still drawn, at about a third of their strength, so a route can be followed through the model.
- On start and on Restart, reveal the lines in process order, each drawing out from its source with a bright head, the next starting where the last one arrives.
- 2D map: a 2-unit line over a 3.2-unit dark under-stroke, white dashes 0.7 wide (dash pattern 1.5 on, 6.5 off) moving along it on a 1.1 s loop, and a triangle marker (3.4 by 3.4, flow color, dark edge) every 24 units pointing downstream. Selected or hovered lines go to 3.2 units; faded lines to 0.2 opacity. Widen everything about 1.5 times when the map is the opening view so the lines read at map scale.
- Name tags are small dark rounded rectangles with a 1 px border in the part's color and a thin leader line to the part. They avoid each other and the lines, and stay 13 px or larger.

## Why

- Thin lines with arrows show direction and relative amount without covering the equipment the lines connect. The reference scene's pipe rods (0.72 m across) with separate arrowhead meshes read well up close but became bars from far away. A screen-space minimum width fixes the far view while keeping the near view thin.
- Moving arrowheads carry the amount twice, in spacing and in speed, so two flows of different size are easy to tell apart even when their widths differ by only a pixel.
- The dark edge is what keeps a yellow or white line readable over a sunlit aerial; without it the arrows disappear on concrete and sand.

## Reference numbers (San Diego scene, map units of 2 m)

| Where | Value |
| --- | --- |
| 3D pipe radius | 0.36 units (0.72 m) |
| 3D arrowhead size | 0.62 + 0.5 × sqrt(flow ÷ 250) |
| 3D arrow speed | 5 + flow ÷ 11 units/s |
| 3D arrow gap | 13 − 6 × min(1, flow ÷ 250) units |
| 2D line | stroke 2 over a 3.2 under-stroke in #06151c |
| 2D moving dashes | white, 0.7 wide, dasharray 1.5 6.5, 1.1 s loop |
| 2D arrow markers | 3.4 × 3.4 triangles every 24 units |
| 2D selected or hovered | stroke 3.2 |
| Faded | opacity 0.22 |

## What this build uses (Carlsbad, meters)

- Half-width: 0.32 m for water (0.24 m for other systems) + 0.42 × sqrt(amount ÷ full), with a floor of about 1.1 px. Hover and selection scale it by up to 1.6.
- Arrowheads drawn in the line's fragment shader: length 4 × half-width, gap max(26 − 12 × min(1, amount ÷ full), 2.6 × length), speed 6 + 32 × amount ÷ full m/s for water.
- Hidden parts drawn in a second pass with the depth test reversed, at 0.32 strength.
- See src/gpu.js (vfl, flowCol) and the flow functions in src/app.js.
