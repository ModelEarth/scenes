// Turns the map data (builder/config/carlsbad/carlsbad-map.js) and the OpenStreetMap fetch
// (data/osm-raw.json) into the scene's data: data/site.js. Same coordinates as the map: 1 unit = 2 m, +X east, +Z south.
import fs from "node:fs";
const MAP = new URL("../../../../project/builder/config/carlsbad/carlsbad-map.js", import.meta.url).href;
const m = await import(MAP);
const osm = JSON.parse(fs.readFileSync(new URL("../data/osm-raw.json", import.meta.url)));
const [lat0, lon0] = m.origin, U = m.unit;
const mLat = 111320, mLon = 111320 * Math.cos(lat0 * Math.PI / 180);
const P = (g) => [+(((g.lon - lon0) * mLon) / U).toFixed(2), +((-(g.lat - lat0) * mLat) / U).toFixed(2)];

// Projection check: OSM way 908019484 (the boundary) against the map's copy
const b = osm.elements.find((e) => e.id === 908019484);
if (b) {
  const pts = b.geometry.map(P);
  let err = 0;
  for (const q of m.boundary) { let d = 1e9; for (const p of pts) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); err = Math.max(err, d); }
  console.log("boundary max error (units):", err.toFixed(3));
}
const W = { primary: 7, primary_link: 3.5, service: 2, footway: 0.9, path: 0.9 }; // half-widths would be /2; full widths in units (2 m)
const roads = [], rail = [];
for (const e of osm.elements) {
  const t = e.tags || {};
  if (!e.geometry) continue;
  const pts = e.geometry.map(P);
  if (t.highway && W[t.highway]) {
    // widths: primary 4 lanes + shoulders/bike lanes ≈ 14 m (lanes tag if present), link 7 m, service 4 m, footway/path 1.8 m
    let wm = { primary: 14, primary_link: 7, service: 4, footway: 1.8, path: 1.8 }[t.highway];
    if (t.width) wm = parseFloat(t.width) || wm; else if (t.lanes && t.highway === "primary") wm = Math.max(wm, +t.lanes * 3.5 + 3);
    roads.push({ id: e.id, cls: t.highway, name: t.name || "", w: +(wm / U).toFixed(2), oneway: t.oneway === "yes", bridge: t.bridge === "yes", pts });
  } else if (t.railway === "rail") rail.push({ id: e.id, name: t.name || "", bridge: t.bridge === "yes", pts });
}
const bTags = {};
for (const e of osm.elements) if (e.tags?.building) bTags[e.id] = { building: e.tags.building, name: e.tags.name || "", height: e.tags.height || null, levels: e.tags["building:levels"] || null };
const out = {
  credit: "Roads, rail, building footprints and coastline © OpenStreetMap contributors (ODbL 1.0). Ground heights USGS 3DEP. Aerial USDA NAIP.",
  fetched: osm.fetched,
  extents: { west: m.west, east: m.east, north: m.north, south: m.south, unit: U, origin: m.origin },
  boundary: m.boundary, stationGrounds: m.stationGrounds, jetties: m.jetties, ocean: m.ocean,
  buildings: m.buildings, bTags,
  ground: { step: m.groundStep, cols: m.groundCols, rows: m.groundRows, h: m.ground },
  roads, rail,
};
fs.writeFileSync(new URL("../data/site.json", import.meta.url), JSON.stringify(out));
console.log("roads", roads.length, "rail", rail.length, roads.map((r) => r.cls + ":" + (r.name || "-")).join(", "));
console.log("ground", m.groundStep, m.groundCols, m.groundRows, m.ground.length, "buildings", m.buildings.length, "ocean", JSON.stringify(m.ocean).length);
console.log("bTags named:", Object.entries(bTags).filter(([, v]) => v.name).map(([k, v]) => k + " " + v.name + " " + v.building).join("; "));
console.log("map building ways:", m.buildings.map((x) => x[0]).join(" "));
