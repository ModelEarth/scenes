# Build: Technical Layout

Theme: Cities
Type: Whole scene (not insertable as an asset)
Location: Carlsbad, CA (Desalination Plant)
Light: Not specified
Seasons: Not specified
Holiday celebrations: None
Bots: 
Mockups first: yes, 9 small mockups
Critic rounds: 4 (the full critic setup runs up to 6)
Output folder: carlsbad-desalination-plant

## Technical Layout (whole scene)
An interactive technical study of the subject set by the themes, location and features in this prompt: a procedural 3D model with a matching 2D map, the processes that run through it drawn as animated flow lines, a small simulation with calculators the viewer can change, and panels that say where every number comes from. Everything in the world has a technical side, and this layout shows it for any subject: a plant, a building, a street, a vehicle, an organism, a school or a market. This description sets the layout and style, not the subject's content.

Page layout, top to bottom:
- A slim header bar: the site name and a breadcrumb on the left, a numbered topic tag, and a back link on the right.
- The scene: the first screen under the header, full width, with its controls laid over it (see Over the scene).
- A scenarios band just under the scene: a heading such as "Change how it runs", one line of help with a "Set your own" link that opens the controls, then 4 scenario buttons in one row. Each button has a symbol, a bold title and a short line under it, and one is pressed at a time. Include a baseline from documented figures and "what if" cases, one of them past a limit so the warning states can be seen.
- A two-column workspace. On the left: an eyebrow line in small capitals, a large headline asked as a question with its last words in italic serif, a short lead, a live sentence that explains the current scenario in plain words, and short story sections that each answer one question with live numbers and share bars (a stacked bar that splits a total into its parts, with a key of names, notes and amounts). On the right: the controls panel, which stays in view as the page scrolls.
- "How these numbers are calculated", a closed details section (see Simulation and calculators).
- Step by step: an eyebrow, a section title and the places grid (#places), one card for each stage or place. Each card has a numbered tag in small capitals ("01 / INTAKE"), a bold title and one sentence. Selecting a card moves the camera there, selects it in the scene and opens its information panel. Cards for nearby landmarks can follow without numbers.
- Closed details sections at the end: "Compare with the real site" (a north-up reference photo or diagram with a caption saying what it shows and where it's from) and "What's documented and what's illustrative" (a short paragraph each for Mapped, From public documents, Approximate, Illustrative and Simulated).
- A slim footer with the topic and the model's version.

Over the scene:
- Upper left: a location badge with a softly pulsing live dot, the subject's name in capitals and a small line such as "Region · Illustrative model", with a 3D model / 2D map switch under it.
- Top center: the process as a row of numbered pill buttons, one for each stage in order. Each selects its stage and moves the camera to it.
- Upper right: round glass buttons for the controls (a sliders icon that brings the controls panel onto the scene) and full screen.
- Lower left: a caption with a small capitals region label, a serif title and one sentence inviting the viewer to click any part or line. When something is selected, the information panel takes its place.
- The information panel, for a part, a flow line or a measuring point: a small line with its place in the process ("Step 3 of 7 · Filtration"), its name and one or two sentences. A flow line also has From and To as small buttons in the flow's color that select those parts. Then "Simulated in this scenario" with its live values, "Documented specifications" with each figure's source as a link, and a shaded note on its basis (Mapped position, Approximate position or Illustrative) saying what's been inferred. A close button returns to the caption.
- Name tags float over the main parts, kept clear of each other and of the lines: small dark rounded boxes with a thin colored outline and a short leader line.
- Along the bottom, a row of glass view buttons: Reset view, Top-down, Isometric, two or three named close-ups, Turn (a slow orbit), a cutaway (lift the roofs, or show what's underground), First person, and a guided tour named for what it follows, such as "Follow the water".
- Above them, a time strip: a round play button, the clock, a time-of-day slider, and chips for Sunrise, Noon, Sunset and Midnight.
- One line of camera help in small capitals, such as "DRAG TO TURN · SHIFT-DRAG TO MOVE · SCROLL TO ZOOM".
- Lower right, a collapsible legend: each flow's color and name with its live amount and units, chips for the pathways (All, then two or three named subsets), the two or three numbers that matter most, Pause and Restart for the flow animation, and a switch between design versions where the subject has more than one (as designed, as built).
- The 2D map: the same parts, lines and ids drawn from above with north up, on a base map or a reference aerial, with name tags placed so they clear each other. Selecting on the map selects in the 3D model and the other way round, with the same information panel.
- On small screens the overlays stack, the legend and controls open as sheets, and everything works by touch.

Flow lines:
- Each flow is a colored line (a pipe, cable, road, route or pathway) from where it starts to where it ends, with arrows that move along it in the direction of flow. The arrows' speed and spacing and the line's width follow the amount, so a bigger flow reads as more, faster arrows.
- When the view starts, or Restart is pressed, each flow starts from its source and reaches its end before the flows that depend on it begin, so the process is seen in order.
- Choosing a pathway fades the other lines. Hovering a line thickens it, and clicking selects it.
- Lines that would be hidden, under the ground or inside walls, are drawn where they can be seen, and their panels say so.

Simulation and calculators:
- A small, pure model module takes the settings and returns every number the page shows, with units: what goes in, what comes out, and what's stored or lost on the way. The amounts balance, and tests check that they do.
- The controls panel: a head with an eyebrow line and a SIMULATED tag; a slider for each setting with its label and current value beside it; checkboxes for on/off choices; a list of outputs (name, value, units and a small note such as "estimate"); a gauge card for the number that has a limit, a bar with a marker at the limit that turns to a warning color with a short message when it's passed; a "How these numbers are calculated" button that opens that section and scrolls to it; and Reset.
- Scenario buttons set several sliders at once. Moving a slider yourself releases the pressed scenario.
- "How these numbers are calculated" has groups: What you can set, then the outputs by topic. Each row opens to show the value with units, its kind, the formula in words, the same formula worked with the current numbers, its sources with page numbers, and notes on assumptions. A test works each number out again from the formula shown and compares it with the model, so the page can't drift from what the model does.
- Time of day, wind and cloud change how the scene looks (light, sky, water, lamps). They change the simulation only where the subject really depends on them, such as solar or wind power, and the panels say which.

Where numbers come from:
- Every number is marked with its kind by a small colored square: purple for simulated or calculated, yellow for documented, green for measured, red for a permitted limit, and a dashed gray outline for assumed. A setting is documented while it holds the documented value, and becomes assumed once the viewer changes it.
- Nothing is shown as live data unless it is. Shapes, sizes and routes that no source gives are called illustrative.

One source of truth: a single list of parts and flows that every view reads. A part has its id, name, color, stage and step, where its name tag goes, the camera's view of it, whether its roof lifts, its basis, its documented specifications with sources, and which simulated values it shows. A flow also has its from and to, its path points, and the model value that sets its width and speed. The 3D model, the 2D map, the panels, the legend, the places grid and the tour all read this list and share one selection.

Style: dark, calm and technical. Deep blue-green backgrounds, frosted glass buttons and panels over the scene, thin hairlines, a bright lime accent and a distinct color for each flow. A sans-serif for the interface, a serif for titles and the italic headline words, capitals with wide letter spacing for eyebrows and tags, and tabular figures for numbers. Text over the scene keeps a soft shade behind it so it stays readable.

Type sizes: use a medium font size, about 15 to 16 px, in the places panels (the cards in #places), the scenario buttons (.scenario-buttons) and the controls panel where the sliders are, for their labels, values, outputs and notes. Titles in them are about 17 to 18 px, and nothing in them is smaller than 13 px, eyebrows and tags included.

For other scripts and agents: a window object named for the subject (for example window.WaterWorld) with select(id), view('2d' or '3d'), pathway(name), set({ setting: value }), preset(name), setWeather({ hour, wind, cloud }), camera(name), tour(on) and a read-only state, and a meta agent-guidance tag that names them and the units. Every action is also an ordinary control on the page. Without WebGPU, show the 2D map and every control and number, with a short note.

Not part of this build, since the site adds them from shared files: the talk circle and voice widget, the three-dot menu in the upper right with its world wind and weather map and the location filters (countries, states and counties), and the site's shared navigation. Leave room for them in the upper right and lower right of the scene.

Detail level: balanced between close-up detail and build speed.

## Location: Carlsbad, CA, Desalination Plant
Set the scene at the Claude "Bud" Lewis Carlsbad Desalination Plant in Carlsbad, San Diego County, on the Pacific coast beside Agua Hedionda Lagoon, on a site it shares with the former Encina Generating Station.
Facts: before you start, read the "Facts for Scene Builds" section of goals/world/water/desalination-san-diego/AGENTS.md and follow it for the place's parts, processes, figures, limits and sources. From that folder, use only its map data: carlsbad-map.js, with the plant's boundary, the coastline, jetties, building outlines and measured ground heights (origin 33.1388° N, 117.33695° W, 1 unit = 2 m, +X east and +Z south), and carlsbad-aerial.jpg, an aerial photo of the site with north up. Don't read or copy its other files: the layout and style come from this prompt.
Keep true placement and proportions. The scene itself stays fully procedural.
Shown on load, with no clicks: the measured ground heights as the terrain, the coastline, lagoon, discharge pond and jetties, every mapped building raised to its height, and the roads and rail line.
- Roads from OpenStreetMap: carlsbad-map.js has no roads, so fetch them at build time from the OpenStreetMap API for the map's extents and save them with the scene's data (the finished page makes no network requests). Draw Carlsbad Boulevard, its link road, the service roads, footways and paths at their mapped widths and classes, and the rail line (the San Diego Subdivision). Name Carlsbad Boulevard. Credit © OpenStreetMap contributors.
- Building heights: OpenStreetMap has no height or building:levels tags for these buildings. Use the documented height where there is one (the reverse osmosis building, about 35 ft, from the facts), and estimate the rest from their shadows in the aerial and how they look, recording each estimate and how it was made. If a later fetch from OpenStreetMap has height or building:levels tags, use those first.
- Keep the 3D model, the 2D map and the aerial in the same coordinates, so a building, road or pipe is in the same place in each.
Aerial photo in the scene: drape carlsbad-aerial.jpg over the ground as its base texture, so the land, water and paving match the real site, and also show it in the 2D map and a "Compare with the real site" view. Show it from the start.
Align the aerial with true north before using it: the roads and buildings from OpenStreetMap are placed by latitude and longitude, so the photo has to match them or every road and roof will sit off its own image. For carlsbad-aerial.jpg: it was exported north-up in Web Mercator for exactly the extents of carlsbad-map.js, so stretched over x from −262 to 128 and z from −125 to 125 it should already line up. Check it anyway against the jetties, the coastline, Carlsbad Boulevard and the plant's boundary, and correct it as below if it's off. It was taken before the 2024 intake was built.
- Check it: overlay the OpenStreetMap coastline, roads and building outlines on the photo. Where they don't line up, rotate the photo to true north, then scale and shift it, fitted to at least three well-spread points that are on the ground and easy to match (road intersections and centerlines, jetty tips, building corners at ground level).
- Turn and move the photo to fit the map, never the map to fit the photo. Fit on ground features, not rooftops, since tall buildings lean outward in an aerial.
- Common causes of a turned or stretched photo: it wasn't taken or saved north-up (drone, oblique and screenshot images); it's on a UTM grid, whose north differs from true north by the meridian convergence; or it's in Web Mercator, which stretches north to south compared with local meters.
- Record the rotation, scale and offset you applied, and the leftover error in meters at the check points, in a comment beside the code that places the photo.
The water's path: seawater drawn from Agua Hedionda Lagoon passes through the pretreatment filters and the reverse osmosis membranes, and the drinking water leaves by pipeline for San Diego County. The brine, diluted, returns to the ocean through the discharge channel between the two jetties. Show the path with pipes and gently moving arrows.
Agua Hedionda Lagoon lies to the north, its calm water lined with reeds and boats, and a rail line and Interstate 5 cross its eastern end.
To the west, a sandy beach runs along the Pacific, with the two rock jetties of the discharge channel reaching into the surf and the coast highway along the shore.
The tour ends looking across the lagoon intake toward the plant, with the ocean beyond.

## Bots
No human figures anywhere, and no animal bots: the scene has only the characters and machines its location and features describe.

## Light and seasons

No time of day or season is set. Choose what suits the location and subject.

## Mockups first
Mockups are the first thing you deliver. Do only the minimum setup they need: no full-scene detail, critic rounds, benchmarks or size work until I pick. Aim to have them ready within about 30 minutes. If they will take longer, tell me why before you continue.
Before the full build, make a collection of 9 small mockups (480x270) that explore the general layout of Technical Layout.
- Each mockup is a tiny, flat-shaded procedural WebGPU render that uses the same code path as the final build, at under 15 KB each.
- Vary one big decision per mockup (arrangement, scale, focal point, color balance) and label each one with what it tests.
- Put them side by side on one page, mockups.html, with a short note under each.
- Also save each mockup as a PNG preview (about 640 x 360) in a mockups folder: mockups/mockup-1.png, mockups/mockup-2.png and so on. Write mockups/mockups.json as a list of { "id", "file", "title", "tests" } so the builder page can show the previews.
- Then STOP and wait for my review. I will pick one or more mockups. With several, the first one I pick sets the layout and the others add what they explore.

## Shared technical spec (applies to every scene and asset)
Priorities (in this order when they conflict)
1. Visual quality
2. Stable frame pacing at the target spec
3. Small bundle size

Constraints
- Renderer: hand-written WebGPU and WGSL. No engines or 3D libraries (no Three.js, Babylon, Blender, Unity or Unreal).
- WebGPU is required. Do not fall back to another graphics API: if navigator.gpu or an adapter is missing, show a short friendly message instead of the scene.
- Files: one self-contained index.html, with all scene code, shaders and styles inline, except the shared navigation script (Controls), which it loads and doesn't copy.
- No external support files: the build makes no network requests, other than the shared navigation script from this site.
- Everything procedural: no texture, model or audio files. The one exception is map data and an aerial photo that the Location section names, which the scene may use as described there.
- Name reused code by what it does, not by the scene or folder it came from. In your messages, comments and file names, say for example "the procedural audio, bot rig and walk-cycle, and camera controls modules" or "the sky and haze shaders", never "the [scene name] modules".
- Size budget: about 300 KB gzip or less. Report minified and gzip size.
- Avoid allocations in the steady-state update and render loop. Preallocate reusable buffers, and verify allocation and GC behavior during the tour.
- Keep particle kinds apart. When snow, lantern and lamp glows, sparks, fireflies or smoke share one buffer or shader, test the kind before applying any motion: snowfall drift, swirl and wrap-around move only snow, and glows stay fixed to their lanterns and lamps with only their own flicker. Snow motion applied to glows turns them into large floating orbs. After adding or changing any particle effect, check the renders for stray floating orbs of light.

Target
- Windows 11 25H2, Chrome 157, RTX 5070 Ti, Ryzen 7800X3D, 180 Hz monitor
- Apple and Linux, Chrome stable, 2560x1440 at full resolution
- GPU frame time no more than 11 ms on average, and no frame over 16.7 ms during the scripted fly-through.

Controls
The default navigation comes from the shared script project/goals/world/scene-nav.js, so don't write your own copy. Load it with <script src="/project/goals/world/scene-nav.js"></script> before the scene's own script (a root path, so the page works in its build folder and in goals/world), and when window.SceneNav is there, start it once the scene runs: const nav = SceneNav.start({ canvas, cam, poses, speed, limit, zoom, moved, paused, menu, keys, unlocked }). cam is { x, y, z, yaw, pitch } in meters and radians, with yaw 0 looking toward -z, positive yaw turning right (pass turn: -1 if it turns left) and positive pitch looking up; poses are the viewpoints as [x, y, z, lookX, lookY, lookZ]; limit(cam) keeps the camera above the ground and inside the scene after each move; zoom(k), k from 1 to 6, zooms the field of view; moved() is called when the visitor moves or looks, so the tour can hand the camera back; paused() is true while the menu shows; menu is the menu's element (#menu by default); keys holds the scene's own keys by e.code, such as { KeyT: tour, KeyM: mute, KeyH: stats, Escape: menu }; unlocked() is called when mouse look ends, since Esc leaves it without passing the key on. Call nav.step(dt) each frame, except while the tour has the camera. It returns { step(dt), pose(i), held(code), locked, zoomed, stop() }. When scene-nav.js is in your workspace, read the comment at its top: it describes the same.
It gives the arrow keys to move (read by e.code), Q/E down and up, Shift fast, W A S D to turn the camera in place (A and D) and tilt it up and down (W and S), Z to swap the arrows and W A S D (held, only while it's held; the choice is kept), Left and Right to go back and forward through the menu's buttons while it shows, a click for mouse look (pointer lock) and another click to leave it, drag to look, the wheel to zoom in mouse look, a double-click that stops all motion and another that resumes it, touch (one finger looks, two fingers move), and the viewpoints on 1 to 9 and 0.
The scene adds only its own keys, through keys: T tour (plays the scripted fly-through), Esc menu, M mute, H stats, and any of its own. Keep T for the tour in every scene, and leave Shift+T, which tours all the episodes, and Z, which swaps the arrows and W A S D. The tour starts from the current viewpoint and eases onto its path over the first few seconds, and it ends by turning to face the scene's centerpiece. On touch screens, add on-screen viewpoint buttons that call nav.pose(i).
Fallback: when window.SceneNav isn't there (the page opened from a file, or from a site without project/goals/world), the scene uses a small navigation of its own instead: the arrow keys to move, Q/E, W A S D to turn and tilt, drag to look, and the viewpoint keys, in about 40 lines, with the same step(dt) and pose(i). The scene's own keys work either way. If scene-nav.js isn't in your workspace (for example in a chat site's sandbox), still load it by that path and write the fallback.
Shared controls
The Project Goals worlds add the controls every scene shares from one script (project/goals/world/controls.js, with the fly-through in flythru.js and goals/scene.js in the Goals plugin), so don't build these yourself: the fly-through (F) and its on-screen controls, a click while it flies that flies toward what was clicked with a circle on it, a double-click that stops all motion and another that resumes it, and a click or drag during the tour that hands the camera to the fly-through from where it is. So that they work without changes to the scene:
- Time everything that moves (its clock, animation, particles, bots, the tour) by the timestamp requestAnimationFrame passes each frame, never Date.now() or the audio clock. Holding that clock stops all motion.
- Where window.SceneHook exists, hand it the scene's insides: SceneHook.sdp = (x, y, z) => density, above 0 inside what's solid and clamped to -1..1 about a meter either way; call SceneHook.step(dt) each frame before the scene's own movement and tour, and skip them while it returns true (the fly-through has the camera); call SceneHook.draw(pass) at the end of the main render pass; and once running, SceneHook.ready({ F, X, Y, Z, YAW, PITCH, V, poses, look, canvas, U, device, format, depth, samples, zoom, tan0, menu, cine, bounds, sound }): the camera's state object and its position, yaw and pitch keys, its velocity keys, the viewpoints as [x, y, z, lookX, lookY, lookZ], look(x, y, z, atX, atY, atZ), the canvas, the view-projection matrix and eye (U[0..15], U[32..35]), the GPU device, color and depth formats, samples(), zoom(k) on the field of view, its tangent at zoom 1, menu() and cine() (tour on), bounds { r, y0, y1 } and sound { muted(), mute() }.
- Mark its state on body's classes: m while its menu shows, on once started, cine while the tour has the camera, e if it can't start, and give its start button the id d.

Sound
Procedural Web Audio only: ambient sounds (wind, birds, water, bots) and gentle music. M mutes.

Verification
- Visual critic: 4 rounds. Each round renders the poses and a fly-through strip, a fresh critic subagent reviews ONLY those images, and you make one pass of fixes from its review. Round 1 reviews the first full render, and each later round reviews the version fixed in the round before. The version fixed after round 4 is not reviewed again. That is 60% of the full critic setup's limit of 6 rounds.
- Controls: check them with scene-nav.js loaded and once without it (the fallback). A local test server rooted at the build folder also answers /project/goals/world/ from the project's goals/world folder (two folders up from the build folder), so the page finds it.
- Performance: GPU timestamp queries and a frame-time log from the scripted fly-through (average, p99, max), --bench --headed.
- Speed-ups:
  - Render 3 critic poses per round instead of 6.
  - Render draft rounds at 1280x720 and only the final round at 2560x1440.
  - Scripted fly-through: 20 s (the original was 60 s).
  - Run the performance benchmark on the final round only.
  - Stop iterating once the critic reports no major issues.
  - Reuse shared procedural modules (sky, haze, terrain noise, bot rigs, snow particles) from earlier builds in this workspace when present.
  - Build only the selected seasons and light modes. Do not stub the others.
  - Lock the layout from the mockups before adding detail.

## Technical view (toggle)
Give the scene a Technical view that the viewer turns on and off with the V key and a glass button labeled "Technical view". Turning it on keeps the scene in place and lays a technical layer over it: process flow lines, intensity indicators and short labels. Turning it off returns to the normal view. In the Technical Layout it is on from the start, and turning it off shows the plain model.
Process flow lines: each flow is a colored line along its real route, with arrows that move along it in the direction of flow. The arrows' speed and spacing and the line's width follow the amount, so a busy flow reads as more, faster arrows. When the view opens, each flow starts at its source and reaches its end before the flows that depend on it begin, so the process reads in order. A collapsible legend lists each flow with its color, live amount and units, with chips that show one pathway at a time and fade the rest. Selecting a line opens a small panel with where it comes from and where it goes, its amount and units, and whether that number is simulated, documented or measured.
Intensity indicators: show how hard each part is working (load, pressure, temperature, speed, congestion or concentration) with glows, gauges or bars on the parts themselves, scaled from calm to intense, with a marker at any limit and a warning color past it.
Logistics: where bots move through the scene, draw their routes as flow lines too, with where each trip starts and ends, what it carries and how often it runs, so the lines show the logistics of the place as the bots travel.
Technical accuracy: depict electronics, pipes and other infrastructure the way they are really built and connected. Electronics: circuit boards, connectors, cable trays, breakers, transformers and inverters. Pipes: pumps, valves, flanges and meters, sized for their flows. Internet connectivity: fiber runs, conduits, switches, routers and server racks. Wireless: cell towers, antennas and access points with their coverage. Satellite ground stations: dishes aimed at the sky with their uplink and downlink beams. Flows connect only where the real systems connect.
Flows to show, changing with the time of day and the purpose of each:
- Energy: from generation through transmission, conversion and storage to use, following the time of day and the weather: solar by day, the evening peak in demand, and storage filling and emptying.
- Water: from its source through treatment, storage and distribution to use, then as wastewater through treatment and back to the environment, with pumps, valves and pressure.
- Traffic: cars, trucks, bikes, scooters and people on foot, with volumes that follow the time of day and the purpose of each trip (commuting, deliveries, school runs, errands, leisure), from rush hours to quiet nights.
- Transit and air: bus, rail and ferry routes with their stops and frequencies, and flight paths with their approach, departure and holding patterns.
- Connectivity: data over fiber and copper, wireless links between towers, antennas and access points, and satellite links through ground stations, with the direction and amount of traffic on each.
- Trade: goods and services moving between locations at every scale, from areas of a city to counties, states and countries, with each line's width set by value or volume and the main imports and exports named.
- Organic systems: pathways through the body, such as circulation, digestion from mouth to gut, airflow through the lungs and nerve signals; and through plants, animals and ecosystems, such as water and sugars in plants, food webs, and nutrient and carbon cycles.
- Stages: flowcharts of the stages of production (materials, processing, assembly, checks, packaging, delivery) and of education and training (first lessons, practice, assessment, certification, work), each stage linked to where it happens in the scene.
- Money: financial transactions through networks of exchange, from payers through banks, payment networks, clearing and settlement to payees, including markets and payments along supply chains, with the direction, amount and timing of each.
Flowcharts: where a flow has stages, also show it as a flowchart in a side panel, with a box for each stage and arrows between them. Selecting a stage highlights where it happens in the scene, and selecting a part of the scene highlights its stage.
Labels and units: label each line and indicator with its units, and mark anything illustrative rather than from data. The legend, panels and flowcharts use a medium font size, about 15 to 16 px, never below 13 px.

## Done when
Visual, performance and advertised-control checks pass.

## Deliver
1. mockups.html with the small mockups, plus their PNG previews and mockups/mockups.json, then wait for my pick.
2. index.html, the whole Technical Layout scene.
- Report minified and gzip size, the performance report, the critic's final review and 3 screenshots.