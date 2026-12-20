# Carlsbad Desalination Plant scene

What this scene has to keep doing, from requests made after it was first built. They apply to changes here and to new builds from the scene builder (project/builder), and where they differ from the builder's prompt, these come first. The facts about the real plant are in `project/builder/config/carlsbad/README.md`.

## Leaving the scene

- One click on the scene stops its movement: mouse look, turning, the tour or a flight to a view. That click doesn't start anything else.
- After it, the mouse wheel scrolls the page, so the visitor can reach the bottom of the page without pressing Esc.
- The wheel zooms only during mouse look (or with Ctrl or a pinch). Don't make it zoom because the canvas has the focus: any click gives it that, and the visitor is then held on the scene. Take the focus off the canvas when mouse look ends.
- With nothing moving, a click on a part or line selects it, and a click on open ground or water starts mouse look. The help line at the lower left says which click does what, and changes during mouse look.
- `project/goals/world/scene-nav.js` handles the pointer lock. The scene's own part is in `start3d` in `src/app.js` (`engaged`, `letGo`, `halt`).

## On load

- The sound is off. Nothing creates an AudioContext until the visitor turns the sound on, with the speaker button or M. Starting the tour doesn't turn it on.
- The time of day starts at the current time at the plant, on the Pacific Coast (`America/Los_Angeles`, so daylight saving is right), wherever the visitor is. Sunrise, Noon, Sunset or Midnight is highlighted while the time is within 30 minutes of it, and none of them otherwise. This holds on load, while the clock plays and when the slider moves (`nowHour` and `clockText` in `src/app.js`). Adding `?hour=` to the address starts at another time, and the test renders (`?shot`, `?bench`) keep to 22:10.
- The menu (`#menu`, `role="dialog"`) is hidden, and the scene is already running.
- An info icon (`#bMenu`) just under the "San Diego County · Illustrative model" panel opens the menu, as Esc does. On small screens it's also under the panel, and nothing covers it.
- A speaker button (`#bSound`) is next to the info icon. A line through the speaker shows that the sound is off, as it is at first. The speaker is drawn large in that icon. With the sound on, a smaller speaker with sound waves replaces it. It stays in step with M. The menu has no sound button of its own, since the speaker is always in view.
- The menu has a close X in its upper right corner (`#menuX`), which stays in place when the text scrolls.
- The menu opens on the left, just under the info icon, and stays clear of the "Seawater to drinking water" caption below it. As the room between them shrinks it gets tighter and wider, and then its text scrolls (`fitMenu` in `src/app.js`).

- The flows panel (`#legend`) starts closed on small screens (820 px wide or less) and folded on larger ones. Folded, it shows its title, the pathway buttons (All, Drinking water, Brine, Systems), which work while it's folded, and an arrow to the right of them that opens the rest. The arrow also opens it while a part is selected or the 2D map shows.
- It can be dragged around the scene by its title or any empty part, and stays inside the scene. A close X is in its upper right corner. While it's closed, a flows icon (`#bLeg`) brings the panel back to its usual place. It shows just left of the full screen button, which moves right to make room. On mobile it's beside the speaker button instead (`flowsIconHome`).
- Choosing "2020 design" goes to the Intake view turned 14 degrees further left and 40% farther back (`design2020Pose`), toward that design's screens, pipes and debris barrier, from the 2D map too. While it shows, the caption is about that design ("Screens out in the lagoon"). The 2024 in its "Replaced in 2024" is a link (`#cap2024`) back to the 2024 intake, the view from before and the usual text. The usual "Seawater to drinking water" also comes back with "As built, 2024", another view, the tour, or moving well away. "As built, 2024" changes the intake without moving the view.
- Where the step buttons (`#stages`, 1 Intake to 7 Discharge) don't fit between the title panel and the round buttons, under 1320 px wide, they're a dropdown titled Steps, on the right, beside the round buttons. It shows the step that's selected, or that the tour is at, and is at most 160 px wide.
- On small screens (820 px or less) the viewpoints are a dropdown titled Views, not a stack of numbers. It sits right next to Steps, in the same group (`#stages`), on one row with the icons. Both are plain `<select>` elements, so a phone shows its own list, with 16 px text, since phones zoom the page into smaller ones.
- The caption ends with a "Flow Legend" link (`#capLegend`), which opens the flows panel out to its amounts and totals, also when it was closed. The link is hidden while the panel is open, and shows again when it's folded or closed. Small screens don't show the caption's text, and have the flows icon.
- Clicking a label, in the 3D model or on the 2D map, opens that part's information panel, the same panel a click on a flow line opens. The labels' leader lines don't take clicks on the map, since they cross other labels.
- The gauge button moves the "Change how it runs" controls from beside the text below the scene to over the scene. While they're there, the flows panel takes their place below, opened out, without its close X or fold arrow (`swapPanels`). It goes back as it was when the controls do. Small screens show one panel at a time instead.
- On small screens the panels (a part's information, the flows, the menu and the controls) open below the 3D or 2D model, in `#below`, not over it. The model gets shorter while one is open, and the caption, time strip and view buttons step aside, so the model and the panel show together. The panel takes its full height and the page scrolls. In full screen they go over the scene, since nothing else shows (`panelHome`).
- The button for the "Change how it runs" panel (`#bCtl`) is a gauge with a needle. Each icon has its own shape: the earlier sliders looked like the two arrows of the flows icon.
- The full screen button (`#bFull`) is hidden on mobile, meaning touch devices with a small screen, and stays in a window that's only narrow.
- On small screens one panel is open at a time: opening the flows, a part's information, the menu or the controls closes the others (`onlyPanel`).
- A part's information panel stays below the icon row (`fitInfo` in `src/app.js`).
- The close X's on the panels are all one size: a 25 px circle with a 15 px X, and a slightly larger area to press.
- Purple squares mark simulated amounts across the page, yellow documented ones, green measured ones and red limits. The title's square says so in its tooltip.

## The train

- It crosses the entire scene, from the landscape's north edge to its south edge (about 7.4 km), and back. It doesn't stop or disappear at the edge of the mapped site.
- It follows OpenStreetMap's San Diego Subdivision main tracks: south on the west track, north on the east one. `tools/prep-wide.mjs` joins the ways into `rail` in `data/wide.json`.
- It moves by the scene's own time, so it runs while the clock is paused, and a double-click stops it with everything else.
- `railway` in `src/wide.js` draws the track for its whole length: a bed above the ground at railway grades, with decks on piers at the mapped bridges. The train runs on that same line.
- With the sound on, it sounds like a passing train: wheels rumbling on rail, louder and brighter as it nears (about 1/distance from 120 m, gone past 2.5 km), swelling as each car passes, the crossing horn (long, long, short, long), kept soft and mellow, its pitch rising as the train comes and dropping as it goes (Doppler, `dop`) once a run as the locomotive comes within 900 m. It all goes through a limiter, so a close pass doesn't distort. It has no engine drone or clickety-clack: they read as a helicopter and a digital tick. Most of it is above 150 Hz, so laptop speakers play it. It's heard only while some car is on screen, fading out within about a second once none is (`TRAIN.seen`, `trainB`), and the horn waits for the train to be in view. It's quiet while the train waits off the map and while the 3D model isn't drawn (`TRAIN.near`, `TRAIN.loco`, set in `trainRun`; `rail`, `horn`, `clack` in `audio`).

## Views

- "First person" stands at eye height on the service road by the intake, facing the screens, the pump house and the lagoon (`VIEWS.fp`). Down by the channel or the Boulevard the view is of the terrace's slope; up on the terrace, trees and the halls' blank walls fill it.
- "Cutaway" flies to its own view down into both halls (`VIEWS.cut`) and then lifts the roofs, since from most views the lifted roofs show little. Pressed again, it lowers them where the camera is.

## The flows panel's flowchart

- "The process, as a flowchart" branches, as the water does: the intake's seawater splits into the plant's feed and the dilution water, reverse osmosis splits it into drinking water and brine, and the brine meets the dilution water at the pond before the discharge. Chemicals, power and energy recovery are side tags. Each box and tag has an icon in its flow's color, and selects its part or flow and flies there (`flowchart` in `src/app.js`, `.fcb` in `src/page.html`).

## The Pacific Coast Highway (Carlsbad Boulevard)

- The road, its cars, its street lamps and its traffic line all stay on the mapped road, and none of them veer onto the beach. Cars follow the two mapped one-way carriageways, southbound on the west one and northbound on the east one.
- Take these lines from the OpenStreetMap ways in `data/site.json`. Don't type in an approximate line: an earlier one was about 50 m off at the north end and sent the cars and lamps onto the sand.
- The traffic line's points in `src/parts.js` run midway between the carriageways, and the lamps are placed from them.
- No trees on the road or the tracks.

## Building and checking

- Edit `src/`, not `index.html`. `node tools/build.mjs` writes `index.html`. Run `npm install` in `tools` once.
- `node --test tests/model.test.mjs` checks the model, and `node tools/shot.mjs <folder> --check` checks the controls, the first load, stopping with a click, the train and the highway.
