/* The one list every view reads: stages, parts and flows. The 3D model, the 2D map, the panels, the legend, the places grid
   and the tour all use these ids, names and colors, and share one selection.
   Coordinates in map units (2 m, +X east, +Z south), as carlsbad-map.js. tag: where the name tag points [x, z, height in m].
   view: [x, y, z, lookX, lookY, lookZ] in meters. basis: mapped | approx | illustrative.
   live: model values shown as "Simulated in this scenario". specs: [label, value, source key, page]. */
const STAGES = [
  { step: 1, name: "Intake", id: "intake" }, { step: 2, name: "Pumping", id: "pumps" }, { step: 3, name: "Pretreatment", id: "pretreat" },
  { step: 4, name: "Reverse osmosis", id: "ro" }, { step: 5, name: "Drinking water", id: "product" }, { step: 6, name: "Dilution", id: "pond" },
  { step: 7, name: "Discharge", id: "outfall" },
];
// Building heights: OpenStreetMap has no height or building:levels tags here (checked at build time, data/osm-raw.json).
// The reverse osmosis building is documented (35 ft = 10.7 m). The rest are estimates from their shadows in the aerial: the shadows
// fall east-north-east; the RO building's east-wall shadow is about 3.3 m wide, so height ≈ 3.2 × shadow width for walls facing
// the same way. Small sheds are estimated from how they look (one storey, 3.5 to 5 m).
const HEIGHTS = {
  501513128: [10.7, "documented: about 35 ft (Coastal Commission, 2008, as proposed)"],
  1204979185: [9, "estimate: east-wall shadow about 2.8 m × 3.2"],
  1308033480: [9, "estimate: shadow about 4 m, partly from the vessels on its deck, so the walls are taken as 9 m"],
  501513141: [11, "estimate: north-east wall shadow about 3.6 m × 3.2"],
  1308033483: [6, "estimate: shadow about 1.9 m × 3.2"],
  1308033481: [5, "estimate from its appearance: one tall storey"],
  1308033484: [5.5, "estimate: shadow about 1.7 m × 3.2"],
  1308033482: [4, "estimate from its appearance"],
  1308033485: [7, "round tank; estimate from its shadow"],
  1308033486: [7, "round tank; estimate from its shadow"],
  1308033476: [5, "estimate from its appearance: the lagoon's yacht club and harbor buildings"],
  1566880047: [4.5, "estimate from its appearance"], 1566880048: [5, "estimate from its appearance"], 1566880049: [4.5, "estimate from its appearance"],
  1566880045: [4, "estimate from its appearance"], 1566880046: [4, "estimate from its appearance"],
};
const DEFAULT_H = [3.5, "estimate from its appearance: a small shed or kiosk"];
const PARTS = [
  { id: "intake", name: "Intake screens", stage: "Intake", step: 1, color: "#3fb6ff", basis: "approx", at: [-57, 8], tag: [-57, 8, 7], pick: [-57, 6, 14, 8],
    view: [-178, 38, -52, -112, 0, 14], out: ["sea", "dil"], live: ["intake", "plantIntake", "dilution"],
    byDesign: {
      built: { about: "Eleven dual-flow traveling screens on the lagoon's south shore, finished in December 2024, behind a floating debris barrier.", note: "The draft permit describes these screens only in words, so their shape and spacing here are illustrative and their place is approximate.", specs: [["Type", "Dual-flow traveling screens, 1 mm mesh", "order"], ["Number", "11 (10 running, 1 standby)", "order"], ["Water speed", "0.5 ft/s or less", "order"], ["Capacity", "about 299 MGD", "order"]] },
      design: { about: "The 2020 design in the Water Board's maps: wedgewire screens out in the lagoon, with pipes to the shore, inside a debris barrier.", note: "This design was replaced by the screens built in 2024. The schematic isn't to scale, so the place is approximate.", specs: [["Type", "Wedgewire screens", "pdf", "page 3"], ["Design flow", "299 MGD", "pdf", "page 3"]] },
    } },
  { id: "barrier", name: "Debris barrier", stage: "Intake", step: 1, color: "#ff9f3a", basis: "illustrative", at: [-57, 2], tag: [-46, 2, 3], pick: [-57, 2, 14, 5], view: [-160, 30, -40, -112, 0, 6],
    about: "A floating barrier that keeps kelp and debris away from the intake.", note: "Its line is illustrative.", specs: [["Type", "Floating", "order"]], live: [] },
  { id: "pumps", name: "Intake pumps", stage: "Pumping", step: 2, color: "#3fb6ff", basis: "approx", at: [-56, 18], tag: [-54, 18, 9], pick: [-56, 18, 8, 5],
    view: [-150, 34, 70, -112, 4, 36], in: ["sea"], out: ["sea"], live: ["plantIntake"],
    about: "Lift seawater from the intake and send it up to the plant's pretreatment filters.", note: "Shown at the old intake structure on the shore. The schematic isn't to scale, so the place is approximate and the pumps are illustrative.", specs: [["Design flow", "up to 127 MGD at 33.5 ppt", "pdf", "page 3"]] },
  { id: "pretreat", name: "Pretreatment filters", stage: "Pretreatment", step: 3, color: "#8f88ff", basis: "mapped", way: 1204979185, lift: true, at: [79, -38], tag: [79, -40, 14], pick: [79, -38, 14, 22],
    view: [70, 70, -150, 158, 4, -78], in: ["sea"], out: ["filt"], live: ["feed", "backwash"],
    about: "Ferric sulfate and polymer make fine particles clump together, and beds of granular media catch them.", note: "The outline is mapped. Its two rows of cells follow the 2020 drawing, which doesn't label them as filters: that's inferred from the process.", specs: [["Treatment", "Ferric sulfate, polymer, granular media filtration", "order"]] },
  { id: "ro", name: "Reverse osmosis", stage: "Reverse osmosis", step: 4, color: "#3fe0a0", basis: "mapped", way: 501513128, lift: true, at: [69, 2], tag: [64, -8, 17], pick: [69, 2, 18, 30],
    view: [34, 92, 128, 140, 2, 0], in: ["filt"], out: ["drink", "brine"], live: ["feed", "product", "brine", "pressure", "brineSal"],
    about: "High-pressure pumps push filtered seawater against membranes. Fresh water passes through; the salt stays behind in the brine.", note: "The outline and height are mapped and documented. The racks inside are illustrative: 14 racks of 144 vessels.", specs: [["Pressure vessels", "more than 2,000", "sdcwa"], ["Membranes", "more than 16,000", "sdcwa"], ["Building", "about 44,000 sq ft, 35 ft tall", "coastal"]] },
  { id: "erd", name: "Energy recovery devices", stage: "Reverse osmosis", step: 4, color: "#c6ff3d", basis: "illustrative", at: [60, -8], tag: [56, -14, 8], pick: [60, -6, 6, 10], lift: true,
    view: [80, 40, 40, 124, 2, -16], in: ["brine"], out: ["filt"], live: ["reused", "energy", "power"],
    about: "The brine leaves the membranes still under high pressure. These devices hand that pressure to incoming seawater, so the pumps do less work.", note: "Their number is documented; their place and arrangement inside the building are illustrative.", specs: [["Devices", "144", "pumps"]] },
  { id: "product", name: "Product water", stage: "Drinking water", step: 5, color: "#8ff0e0", basis: "mapped", way: 1308033480, at: [108, 37], tag: [108, 37, 14], pick: [108, 37, 14, 12],
    view: [150, 70, 160, 216, 4, 72], in: ["drink"], out: ["drink"], live: ["product", "people"],
    about: "Minerals and chlorine are added, then the water is stored and pumped to the regional system through a pipeline about 10 miles inland.", note: "The outline is mapped and the vessels on its deck show in the aerial, though their purpose isn't documented. The two round storage tanks are illustrative.", specs: [["Design flow", "up to 60 MGD", "pdf", "page 3"], ["People served", "about 400,000", "sdcwa"], ["Pipeline", "about 10 miles inland", "sdcwa"]] },
  { id: "dilutionPumps", name: "Dilution pumps", stage: "Dilution", step: 6, color: "#f2d14b", basis: "approx", at: [-66, 21], tag: [-68, 24, 8], pick: [-66, 21, 5, 4],
    view: [-190, 40, 80, -132, 2, 40], in: ["dil"], out: ["dil"], live: ["dilution", "dilutionCut"],
    about: "Send seawater around the plant to the discharge pond, to dilute the brine before it's released.", note: "Approximate place; illustrative pumps.", specs: [["Design flow", "up to 196 MGD", "pdf", "page 3"]] },
  { id: "pond", name: "Discharge pond", stage: "Dilution", step: 6, color: "#ff6fae", basis: "mapped", at: [-87, -6], tag: [-88, -10, 5], pick: [-87, -6, 11, 15],
    view: [-250, 60, -100, -174, 0, -10], in: ["brine", "dil"], out: ["out"], live: ["discharge", "dischargeSal", "waste"],
    about: "Brine and dilution water mix here before they're released. It was the old power plant's discharge pond. Salinity is sampled here (station M-002).", note: "Mapped from the ground heights and the aerial.", specs: [["Design flow", "up to 249 MGD", "pdf", "page 3"], ["Salinity limit", "42 ppt, daily average at M-002", "order"], ["Highest measured", "41.9 ppt, July 2019 to July 2025", "order", "Table F-2"]] },
  { id: "outfall", name: "Discharge channel", stage: "Discharge", step: 7, color: "#ff6fae", basis: "mapped", at: [-132, 22], tag: [-138, 24, 6], pick: [-132, 22, 22, 9],
    view: [-420, 46, 150, -250, 0, 40], in: ["out"], live: ["discharge", "dischargeSal", "saltOut"],
    about: "The channel runs under Carlsbad Boulevard between two rock jetties and carries the diluted brine to the Pacific.", note: "The jetties are mapped. Brine is heavier than seawater and spreads along the seafloor: researchers found it about 600 m offshore, up to 2.7 units saltier than the sea around it (Petersen et al., 2019, before the 2024 intake).", specs: [["Discharge point 001", "33° 8′ 17″ N, 117° 20′ 25″ W", "order"], ["Limit 200 m out", "no more than 2.0 ppt above natural", "order"], ["Measured temperature", "12.6 to 25.8 °C", "order"]] },
  // landmarks, no step numbers
  { id: "lagoon", name: "Agua Hedionda Lagoon", stage: "Surroundings", color: "#5fc8d8", basis: "mapped", at: [-60, -80], tag: [-50, -82, 4], pick: [-60, -80, 50, 40],
    view: [-40, 70, -330, -100, 0, -60], live: [], about: "A coastal lagoon open to the ocean. The plant takes its seawater from the outer basin, on the south side. Boats and the aquaculture lines of an oyster and mussel farm show in the aerial.", note: "Mapped from the ground heights and the aerial.", specs: [["Intake limit", "299 MGD", "order"]] },
  { id: "ocean", name: "Pacific Ocean", stage: "Surroundings", color: "#2f8fb8", basis: "mapped", at: [-250, 40], tag: [-250, 40, 4], pick: [-220, 0, 40, 120],
    view: [-620, 60, 120, -300, 0, 20], live: ["seaSal"], about: "The diluted brine mixes into the sea west of the jetties.", note: "Natural salinity at Scripps Pier: 33.42 to 33.66 ppt (monthly means, 2005 to 2025).", specs: [["Natural salinity", "33.42 to 33.66 ppt", "order"]] },
  { id: "blvd", name: "Carlsbad Boulevard", stage: "Surroundings", color: "#d8dde0", basis: "mapped", at: [-110, -30], tag: [-118, -48, 4], pick: [-100, 0, 6, 120],
    view: [-280, 30, -160, -196, 2, -40], live: ["traffic"], about: "The coast highway (California 101), a primary road along the beach, crossing the discharge channel on a bridge.", note: "Mapped from OpenStreetMap at its class and an estimated width.", specs: [["Class", "Primary road", "osm"]] },
  { id: "rail", name: "San Diego Subdivision", stage: "Surroundings", color: "#c9a27a", basis: "mapped", at: [99, -62], tag: [101, -64, 6], pick: [100, -60, 12, 80],
    view: [330, 80, -280, 210, 0, -100], live: ["trains"], about: "The coastal rail line used by commuter, intercity and freight trains. Interstate 5 crosses the lagoon's eastern end beyond the map.", note: "Mapped from OpenStreetMap.", specs: [["Line", "San Diego Subdivision", "osm"]] },
  { id: "encina", name: "Encina Generating Station (former)", stage: "Surroundings", color: "#b8ad94", basis: "mapped", at: [10, 90], tag: [10, 92, 5], pick: [20, 90, 60, 35],
    view: [140, 150, 380, 20, 0, 170], live: [], about: "The power plant that shared this site. The desalination plant first used its intake. It stopped generating on December 11, 2018, and the aerial shows the site after demolition.", note: "Its grounds are mapped.", specs: [["Stopped generating", "December 11, 2018", "order"]] },
  { id: "substation", name: "Switchyard", stage: "Surroundings", color: "#ffd24a", basis: "approx", at: [80, 104], tag: [84, 100, 8], pick: [80, 104, 20, 20],
    view: [260, 90, 330, 160, 0, 200], out: ["power"], live: ["power"], about: "The high-voltage switchyard south of the plant, seen in the aerial. The plant's power is drawn as coming from it.", note: "Seen in the aerial; that the plant is fed from it is illustrative.", specs: [] },
];
// pathways: chips in the legend; each flow belongs to some
const PATHWAYS = { all: "All", drink: "Drinking water", brine: "Brine to the ocean", systems: "Power, traffic and data" };
// key: the model value that sets its width and speed. after: flows that arrive first on Restart. kind: water | energy | traffic | transit | data | money.
// y: height of the line above the ground in m. water: runs on the water's surface. hidden: drawn where it can be seen.
const FLOWS = [
  { id: "sea", name: "Seawater", color: "#3fb6ff", kind: "water", key: "plantIntake", unit: "MGD", from: "intake", to: "pretreat", after: [], paths: ["drink"],
    pts: [[-57, 9], [-56, 18], [-44, 28], [-26, 38], [-2, 50], [8, 46], [20, 10], [32, -34], [46, -48], [62, -48], [70, -44]], hidden: "Buried pipes are drawn above the ground so they can be seen; the route follows the mapped service road and is illustrative.",
    about: "Lagoon water drawn through the intake screens and pumped up to the pretreatment filters.", specs: [["Design flow", "up to 127 MGD at 33.5 ppt", "pdf", "page 3"]] },
  { id: "filt", name: "Filtered seawater", color: "#8f88ff", kind: "water", key: "feed", unit: "MGD", from: "pretreat", to: "ro", after: ["sea"], paths: ["drink"],
    pts: [[86, -20], [78, -24], [64, -22], [60, -12], [62, 0]], hidden: "Runs inside the buildings; drawn so it can be seen. The 2020 drawing doesn't show this pipe: its route is inferred.",
    about: "Seawater with its fine particles removed, on its way to the high-pressure pumps and membranes.", specs: [] },
  { id: "drink", name: "Drinking water", color: "#8ff0e0", kind: "water", key: "product", unit: "MGD", from: "ro", to: "product", after: ["filt"], paths: ["drink"],
    pts: [[72, 14], [78, 28], [92, 32], [102, 38], [110, 44], [120, 52], [128, 60]], hidden: "The pipeline leaves the map here; it runs about 10 miles inland, underground.",
    about: "Fresh water from the membranes, finished and pumped to the regional supply.", specs: [["Design flow", "up to 60 MGD", "pdf", "page 3"], ["Pipeline", "about 10 miles", "sdcwa"]] },
  { id: "brine", name: "Brine", color: "#ff8a3d", kind: "water", key: "brine", unit: "MGD", from: "ro", to: "pond", after: ["filt"], paths: ["brine"],
    pts: [[60, 12], [56, 30], [40, 42], [10, 54], [-14, 44], [-36, 36], [-60, 30], [-72, 18], [-80, 4]], hidden: "Buried; drawn above the ground. The route is illustrative.",
    about: "The half of the seawater that doesn't pass the membranes. It carries nearly all the salt.", specs: [["Design flow", "up to 67 MGD at 65 ppt", "pdf", "page 3"]] },
  { id: "dil", name: "Dilution water", color: "#f2d14b", kind: "water", key: "dilution", unit: "MGD", from: "intake", to: "pond", after: [], paths: ["brine"],
    pts: [[-62, 9], [-66, 20], [-74, 14], [-80, -2]], hidden: "Drawn above the ground; route illustrative.",
    about: "Extra seawater sent around the plant to dilute the brine before it's released.", specs: [["Design flow", "up to 196 MGD", "pdf", "page 3"]] },
  { id: "out", name: "Diluted discharge", color: "#ff6fae", kind: "water", key: "discharge", unit: "MGD", from: "pond", to: "outfall", after: ["brine", "dil"], paths: ["brine"], water: true,
    pts: [[-88, -4], [-92, 8], [-104, 13], [-118, 17], [-132, 22], [-150, 30], [-168, 38], [-186, 46]], hidden: "Runs on the water's surface through the channel and under the Carlsbad Boulevard bridge.",
    about: "Brine mixed with seawater, released to the Pacific through the old power plant's channel.", specs: [["Design flow", "up to 249 MGD, up to 42 ppt", "pdf", "page 3"]] },
  // the site's other systems: illustrative
  { id: "power", name: "Electric power", color: "#ffd24a", kind: "energy", key: "power", unit: "MW", from: "substation", to: "ro", after: [], paths: ["systems"], y: 9,
    pts: [[84, 104], [96, 76], [100, 56], [90, 40], [80, 30]], hidden: "Drawn as an overhead line; the real feed may be underground. Illustrative.",
    about: "Power for the high-pressure pumps and the rest of the plant, drawn from the switchyard to the south.", specs: [] },
  { id: "traffic", name: "Carlsbad Boulevard traffic", color: "#e9eef2", kind: "traffic", key: "traffic", unit: "veh/h", from: "blvd", to: "blvd", after: [], paths: ["systems"], y: 1.4,
    // midway between the two mapped carriageways (site.js uses it for the street lamps too)
    pts: [[-158.5, -125], [-142.5, -90], [-125, -52], [-110.4, -20], [-101.4, 0], [-96, 12], [-84.9, 36], [-78.4, 50], [-73.4, 61], [-61.1, 88], [-52.3, 109], [-46.3, 125]], about: "Commuting, beach trips and errands along the coast highway, both ways. The volume follows the time of day.", specs: [] },
  { id: "deliv", name: "Chemical deliveries", color: "#ff9f3a", kind: "traffic", key: "trucks", unit: "trucks/day", from: "blvd", to: "pretreat", after: [], paths: ["systems"], y: 1.6,
    // follows the mapped service roads (OSM ways 607605536, 607605537, 607605541, 738542006, 765872598, 765895770) from the Boulevard to the east side of pretreatment
    pts: [[-75.58, 62.56], [-70.86, 60.19], [-67.75, 59.03], [-64.21, 57.7], [-58.78, 55.67], [-54.78, 53.76], [-41.57, 47.44], [-36.81, 45.32], [-33.49, 43.93], [-24.59, 40.17], [-20.53, 38.46], [-15.79, 38.51], [-10.99, 40.83], [-4.19, 49.15], [-0.41, 54.91], [4.68, 57.97], [9.21, 63.04], [19.56, 59.88], [70.83, 35.66], [77.37, 34.71], [84.22, 32.46], [91.45, 29.51], [112.98, 20.71], [116.77, 18.75], [112.01, 7.22], [96.4, -30]],
    hidden: "Drawn just above the service roads it follows.", about: "A delivery truck brings ferric sulfate, polymer, minerals and chlorine in from Carlsbad Boulevard along the plant's service roads to pretreatment.", specs: [] },
  { id: "train", name: "Trains", color: "#c9a27a", kind: "transit", key: "trains", unit: "trains/h", from: "rail", to: "rail", after: [], paths: ["systems"], y: 1.8,
    // midway between the two mapped main tracks
    pts: [[71.3, -125], [107.4, -42.6], [128, 6.2]], about: "Commuter, intercity and freight trains on the coastal line. The train crosses the whole landscape, 7.4 km, southbound on the west track and northbound on the east one.", hidden: "The train runs at 80 mph on the scene's own time, more often than the trains an hour given here.", specs: [["Speed limit", "90 mph, freight 55", "osm"]] },
  { id: "data", name: "Control network", color: "#b28cff", kind: "data", key: "online", unit: "links", from: "ro", to: "pumps", after: [], paths: ["systems"], y: 3,
    pts: [[74, 22], [56, 36], [20, 52], [-6, 56], [-30, 42], [-50, 26]], about: "Fiber from the control room to the intake and dilution pumps carries their readings and commands.", specs: [] },
  { id: "money", name: "Payments for the water", color: "#9be87a", kind: "money", key: "money", unit: "$/day", from: "product", to: "product", after: [], paths: ["systems"], y: 5,
    pts: [[128, 66], [118, 58], [106, 48]], about: "The Water Authority pays for the water it buys under a long-term purchase agreement. The price here is assumed.", specs: [] },
];
const VIEWS = {
  reset: { name: "Reset view", pose: [420, 300, 330, 80, 0, -10] },
  top: { name: "Top-down", pose: [-134, 980, 1, -134, 0, 0] },
  iso: { name: "Isometric", pose: [-470, 330, 430, -60, 0, -10] },
  intake: { name: "Intake", pose: [-178, 38, -52, -112, 0, 14] },
  hall: { name: "RO hall", pose: [34, 92, 128, 140, 2, 0] },
  outfall: { name: "Outfall", pose: [-470, 40, 190, -250, 2, 40] },
  lagoon: { name: "Across the lagoon", pose: [-190, 75, -80, 50, 0, 15] },
  // standing at eye height on the service road by the intake, where the process starts: the screens, the pump house, the lagoon and
  // Carlsbad beyond. The old spot, over the discharge channel at 5.5 m, faced the terrace's slope and a lamp post. Up on the terrace,
  // trees and the halls' blank walls fill an eye-level view.
  fp: { name: "First person", pose: [-60, 7.8, 60, -114, 5, 10] },
  // the Cutaway button flies here and lifts the roofs: down into both halls at about 44 degrees, from the west-south-west
  cut: { name: "Cutaway", pose: [84, 104, 91, 149, 2, 4] },
};
const POSES = ["reset", "iso", "top", "intake", "hall", "outfall", "lagoon", "fp"].map((k) => VIEWS[k].pose);
const findPart = (id) => PARTS.find((p) => p.id === id), findFlow = (id) => FLOWS.find((f) => f.id === id);
