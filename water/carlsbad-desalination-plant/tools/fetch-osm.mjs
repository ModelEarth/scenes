// Fetches roads, paths, the rail line and building tags from OpenStreetMap (Overpass API) for the map's extents, once at
// build time, and saves them as data/osm-raw.json. The finished page makes no network requests.
// © OpenStreetMap contributors (ODbL 1.0).
import fs from "node:fs";
const dir = new URL("../data/", import.meta.url);
fs.mkdirSync(dir, { recursive: true });
const lat0 = 33.1388, lon0 = -117.33695, U = 2;
const mLat = 111320, mLon = 111320 * Math.cos(lat0 * Math.PI / 180);
// extents x -262..128 (east), z -125..125 (south), plus a margin
const pad = 20;
const S = lat0 - (125 + pad) * U / mLat, N = lat0 + (125 + pad) * U / mLat;
const W = lon0 + (-262 - pad) * U / mLon, E = lon0 + (128 + pad) * U / mLon;
const bbox = `${S.toFixed(6)},${W.toFixed(6)},${N.toFixed(6)},${E.toFixed(6)}`;
const q = `[out:json][timeout:60];(
 way["highway"](${bbox});
 way["railway"](${bbox});
 way["building"](${bbox});
 way(908019484);
 way["man_made"](${bbox});
 way["natural"="water"](${bbox});
);out geom tags;`;
const urls = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass-api.de/api/interpreter"];
let json;
for (const u of urls) {
  try {
    const r = await fetch(u, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "scene-builder-map-fetch/1.0" } });
    if (!r.ok) { console.log(u, r.status); continue; }
    json = await r.json(); break;
  } catch (e) { console.log(u, e.message); }
}
if (!json) process.exit(1);
json.fetched = new Date().toISOString(); json.bbox = bbox;
fs.writeFileSync(new URL("osm-raw.json", dir), JSON.stringify(json));
const c = {};
for (const e of json.elements) { const k = e.tags?.highway ? "highway=" + e.tags.highway : e.tags?.railway ? "railway=" + e.tags.railway : e.tags?.building ? "building" : Object.keys(e.tags || {})[0]; c[k] = (c[k] || 0) + 1; }
console.log(bbox, json.elements.length, c);
const hb = json.elements.filter(e => e.tags?.building && (e.tags.height || e.tags["building:levels"]));
console.log("buildings with height/levels:", hb.length);
