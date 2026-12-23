# Boston campus energy couriers

A hypothetical Goal 7 scene near Northeastern University. The surrounding buildings and walking paths use OSM geometry, while the solar charger, receiving rack and wheeled animal-shaped bot are illustrative. The bot follows a mapped pedestrian path. Use the camera controls and day/weather sliders to explore delivery and instantaneous energy balance.

Data: OpenStreetMap API bounding box -71.1005,42.3325,-71.0780,42.3470 (2026-12-23). Local origin 42.3388 N, 71.0887 W; meters, east-positive X and south-positive Z. Building height uses mapped height/levels when available or an illustrative 12 m estimate. © OpenStreetMap contributors, ODbL 1.0.

Build: node tools/build.mjs. Serve index.html over HTTPS or localhost with WebGPU. No external model files or runtime map requests.
