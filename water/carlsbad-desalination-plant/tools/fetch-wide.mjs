// Fetches the landscape around the mapped site, once at build time:
//  - OpenStreetMap (Overpass API): land use, water, the coastline, woods and parks, roads and rail over a 7.2 x 6.4 km box,
//    and buildings (with any height or levels tags) over a closer 3.6 x 3.2 km box. Saved as data/osm-wide.json.
//    © OpenStreetMap contributors (ODbL 1.0).
//  - Ground heights: Terrarium elevation tiles (Mapzen / Tilezen joint terrain on AWS Open Data, mostly USGS 3DEP and NED here,
//    with NOAA bathymetry offshore), zoom 14, saved as data/dem-tiles.json (PNG tiles, decoded by tools/prep-wide.mjs).
// The finished page makes no network requests.
import fs from "node:fs";
const dir = new URL("../data/", import.meta.url);
const lat0 = 33.1388, lon0 = -117.33695;
const mLat = 111320, mLon = 111320 * Math.cos(lat0 * Math.PI / 180);
// boxes in meters: x east, z south
const WIDE = { x0: -2400, x1: 4800, z0: -3200, z1: 3200 }, NEAR = { x0: -1200, x1: 2400, z0: -1600, z1: 1600 };
const bbox = (b) => [lat0 - b.z1 / mLat, lon0 + b.x0 / mLon, lat0 - b.z0 / mLat, lon0 + b.x1 / mLon].map((v) => v.toFixed(6)).join(",");
const BW = bbox(WIDE), BN = bbox(NEAR);
const q = `[out:json][timeout:120];(
 way["landuse"](${BW}); relation["landuse"](${BW});
 way["natural"~"water|wood|scrub|beach|sand|wetland|coastline|grassland|heath|bare_rock|cliff|tree_row"](${BW}); relation["natural"~"water|wood|scrub|beach|wetland|grassland"](${BW});
 way["leisure"~"park|golf_course|pitch|nature_reserve|garden|marina"](${BW}); relation["leisure"~"park|golf_course|nature_reserve"](${BW});
 way["waterway"~"riverbank|canal|stream|river"](${BW});
 way["man_made"~"breakwater|groyne|pier"](${BW});
 way["highway"~"motorway|trunk|primary|secondary|tertiary|residential|unclassified|motorway_link|trunk_link|primary_link|secondary_link|living_street"](${BW});
 way["railway"="rail"](${BW});
 way["building"](${BN}); relation["building"](${BN});
);out geom tags;`;
const urls = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
let json;
for (const u of urls) {
  try {
    const r = await fetch(u, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "scene-builder-map-fetch/1.0" } });
    if (!r.ok) { console.log(u, r.status); continue; }
    const t = await r.text(); if (!t.startsWith("{")) { console.log(u, "not json"); continue; }
    json = JSON.parse(t); break;
  } catch (e) { console.log(u, e.message); }
}
if (!json) process.exit(1);
Object.assign(json, { fetched: new Date().toISOString(), wide: WIDE, near: NEAR, lat0, lon0 });
fs.writeFileSync(new URL("osm-wide.json", dir), JSON.stringify(json));
const c = {};
for (const e of json.elements) { const t = e.tags || {}; const k = t.building ? "building" : t.highway ? "highway" : t.landuse ? "landuse=" + t.landuse : t.natural ? "natural=" + t.natural : t.leisure ? "leisure=" + t.leisure : Object.keys(t)[0]; c[k] = (c[k] || 0) + 1; }
console.log(json.elements.length, c);
console.log("buildings with height or levels:", json.elements.filter((e) => e.tags?.building && (e.tags.height || e.tags["building:levels"])).length);
// elevation tiles
const Z = 14, tile = (lat, lon) => [Math.floor((lon + 180) / 360 * 2 ** Z), Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** Z)];
const [tx0, ty0] = tile(lat0 - WIDE.z0 / mLat, lon0 + WIDE.x0 / mLon), [tx1, ty1] = tile(lat0 - WIDE.z1 / mLat, lon0 + WIDE.x1 / mLon);
const tiles = {};
for (let x = tx0; x <= tx1; x++) for (let y = ty0; y <= ty1; y++) {
  const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`);
  if (!r.ok) { console.log("tile", x, y, r.status); continue; }
  tiles[`${x}/${y}`] = Buffer.from(await r.arrayBuffer()).toString("base64");
}
fs.writeFileSync(new URL("dem-tiles.json", dir), JSON.stringify({ z: Z, tiles }));
console.log("dem tiles", Object.keys(tiles).length);
