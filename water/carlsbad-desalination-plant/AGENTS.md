# Carlsbad Desalination Plant scene

What this scene has to keep doing, from requests made after it was first built. They apply to changes here and to new builds from the scene builder (project/builder), and where they differ from the builder's prompt, these come first. The facts about the real plant are in `project/builder/config/carlsbad/README.md`.

## Leaving the scene

- One click on the scene stops its movement: mouse look, turning, the tour or a flight to a view. That click doesn't start anything else.
- After it, the mouse wheel scrolls the page, so the visitor can reach the bottom of the page without pressing Esc.
- The wheel zooms only during mouse look (or with Ctrl or a pinch). Don't make it zoom because the canvas has the focus: any click gives it that, and the visitor is then held on the scene. Take the focus off the canvas when mouse look ends.
- With nothing moving, a click on a part or line selects it, and a click on open ground or water starts mouse look. The help line at the lower left says which click does what, and changes during mouse look.
- `project/goals/world/scene-nav.js` handles the pointer lock. The scene's own part is in `start3d` in `src/app.js` (`engaged`, `letGo`, `halt`).

## On load

- The sound is off. Nothing creates an AudioContext until the visitor turns the sound on, with the speaker button, M or the button in the menu. Starting the tour doesn't turn it on.
- The time of day starts at the current time at the plant, on the Pacific Coast (`America/Los_Angeles`, so daylight saving is right), wherever the visitor is. Sunrise, Noon, Sunset or Midnight is highlighted while the time is within 30 minutes of it, and none of them otherwise. This holds on load, while the clock plays and when the slider moves (`nowHour` and `clockText` in `src/app.js`). Adding `?hour=` to the address starts at another time, and the test renders (`?shot`, `?bench`) keep to 22:10.
- The menu (`#menu`, `role="dialog"`) is hidden, and the scene is already running.
- An info icon (`#bMenu`) just under the "San Diego County · Illustrative model" panel opens the menu, as Esc does. On small screens it's also under the panel, and nothing covers it.
- A speaker button (`#bSound`) is next to the info icon. A line through the speaker shows that the sound is off, as it is at first. With the sound on, the line is replaced by sound waves. It stays in step with M and the menu's button.
- The menu has a close X in its upper right corner (`#menuX`), which stays in place when the text scrolls.
- The menu opens on the left, just under the info icon, and stays clear of the "Seawater to drinking water" caption below it. As the room between them shrinks it gets tighter and wider, and then its text scrolls (`fitMenu` in `src/app.js`).

- The flows panel (`#legend`) starts folded on every screen: its title, the pathway buttons (All, Drinking water, Brine, Systems), which work while it's folded, and an arrow to the right of them that opens the rest. The arrow also opens it while a part is selected or the 2D map shows.
- It can be dragged around the scene by its title or any empty part, and stays inside the scene. A close X is in its upper right corner. Closing it leaves a Flows button in its usual place, which brings it back there.
- Choosing "2020 design" goes to the Intake view, where that design's screens, pipes and debris barrier are, from the 2D map too. "As built, 2024" changes the intake without moving the view.
- The close X's on the panels are all one size: a 25 px circle with a 15 px X, and a slightly larger area to press.
- Purple squares mark simulated amounts across the page, yellow documented ones, green measured ones and red limits. The title's square says so in its tooltip.

## The train

- It crosses the entire scene, from the landscape's north edge to its south edge (about 7.4 km), and back. It doesn't stop or disappear at the edge of the mapped site.
- It follows OpenStreetMap's San Diego Subdivision main tracks: south on the west track, north on the east one. `tools/prep-wide.mjs` joins the ways into `rail` in `data/wide.json`.
- It moves by the scene's own time, so it runs while the clock is paused, and a double-click stops it with everything else.
- `railway` in `src/wide.js` draws the track for its whole length: a bed above the ground at railway grades, with decks on piers at the mapped bridges. The train runs on that same line.

## The Pacific Coast Highway (Carlsbad Boulevard)

- The road, its cars, its street lamps and its traffic line all stay on the mapped road, and none of them veer onto the beach. Cars follow the two mapped one-way carriageways, southbound on the west one and northbound on the east one.
- Take these lines from the OpenStreetMap ways in `data/site.json`. Don't type in an approximate line: an earlier one was about 50 m off at the north end and sent the cars and lamps onto the sand.
- The traffic line's points in `src/parts.js` run midway between the carriageways, and the lamps are placed from them.
- No trees on the road or the tracks.

## Building and checking

- Edit `src/`, not `index.html`. `node tools/build.mjs` writes `index.html`. Run `npm install` in `tools` once.
- `node --test tests/model.test.mjs` checks the model, and `node tools/shot.mjs <folder> --check` checks the controls, the first load, stopping with a click, the train and the highway.
