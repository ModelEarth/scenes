// Turns data/osm-wide.json and data/dem-tiles.json into data/wide.json, the compact landscape around the mapped site:
//   ground heights on a 40 m grid (half-meter steps, water marked), land-use and water polygons, the coastline's ocean,
//   roads by class, bridges, and buildings with heights and roof styles. Coordinates are meters, x east and z south of the
//   site origin (33.1388 N, 117.33695 W), the same equirectangular projection as the site map.
import fs from "node:fs";
import { fileURLToPath } from "node:url"; // .pathname gives /C:/... on Windows
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const R = fileURLToPath(new URL("..", import.meta.url));
const J = JSON.parse(fs.readFileSync(R + "data/osm-wide.json"));
const DEM = JSON.parse(fs.readFileSync(R + "data/dem-tiles.json"));
const { lat0, lon0, wide: W } = J;
const mLat = 111320, mLon = 111320 * Math.cos(lat0 * Math.PI / 180);
const P = (g) => [(g.lon - lon0) * mLon, -(g.lat - lat0) * mLat];
// the mapped site, already modeled in detail (meters)
const IN = { x0: -524, x1: 256, z0: -250, z1: 250 };
const inside = (x, z, m = 0) => x > IN.x0 - m && x < IN.x1 + m && z > IN.z0 - m && z < IN.z1 + m;

// ---- elevation tiles, decoded in headless Chrome (canvas), as meters
const b = await chromium.launch({ channel: "chrome", headless: true });
const pg = await b.newPage();
const dec = await pg.evaluate(async (tiles) => {
  const out = {};
  for (const [k, b64] of Object.entries(tiles)) {
    const im = new Image(); im.src = "data:image/png;base64," + b64; await im.decode();
    const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, 256, 256).data, a = [];
    for (let i = 0; i < 65536; i++) a.push(Math.round((d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768) * 10));
    out[k] = a;
  }
  return out;
}, DEM.tiles);
await b.close();
const Z = DEM.z, N2 = 2 ** Z;
const elev = (lat, lon) => {
  const fx = (lon + 180) / 360 * N2 * 256, fy = (1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * N2 * 256;
  const px = (x, y) => { const t = dec[`${Math.floor(x / 256)}/${Math.floor(y / 256)}`]; return t ? t[(y % 256) * 256 + (x % 256)] / 10 : 0; };
  const x = Math.floor(fx - 0.5), y = Math.floor(fy - 0.5), tx = fx - 0.5 - x, ty = fy - 0.5 - y;
  return (px(x, y) * (1 - tx) + px(x + 1, y) * tx) * (1 - ty) + (px(x, y + 1) * (1 - tx) + px(x + 1, y + 1) * tx) * ty;
};

// ---- geometry helpers
const dp = (pts, tol) => { // Douglas-Peucker
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, c] = st.pop(); let md = 0, mi = -1; const A = pts[a], C = pts[c], dx = C[0] - A[0], dz = C[1] - A[1], L = Math.hypot(dx, dz) || 1;
    for (let i = a + 1; i < c; i++) { const d = Math.abs((pts[i][0] - A[0]) * dz - (pts[i][1] - A[1]) * dx) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, c]); }
  }
  return pts.filter((_, i) => keep[i]);
};
// closed rings: simplify each half so the first and last points (the same point) don't collapse the ring
const dpRing = (r, tol) => { const q = r.slice(0, -1), m = q.length >> 1; return dp(q.slice(0, m + 1), tol).concat(dp(q.slice(m).concat([q[0]]), tol).slice(1, -1)); };
const rnd = (pts) => pts.map((p) => [Math.round(p[0]), Math.round(p[1])]);
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; s += a[0] * c[1] - c[0] * a[1]; } return s / 2; };
const inPoly = (p, x, z) => { let ins = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], c = p[j]; if ((a[1] > z) !== (c[1] > z) && x < ((c[0] - a[0]) * (z - a[1])) / (c[1] - a[1]) + a[0]) ins = !ins; } return ins; };
// join a relation's outer member ways into closed rings
const rings = (e) => {
  if (e.type === "way") return e.geometry ? [e.geometry.map(P)] : [];
  if (!e.members) return [];
  const segs = e.members.filter((m) => m.role === "outer" && m.geometry).map((m) => m.geometry.map(P)), out = [];
  while (segs.length) {
    let r = segs.shift();
    for (let guard = 0; guard < 500 && segs.length; guard++) {
      const e0 = r[r.length - 1]; if (Math.hypot(e0[0] - r[0][0], e0[1] - r[0][1]) < 0.5) break;
      const i = segs.findIndex((s) => Math.hypot(s[0][0] - e0[0], s[0][1] - e0[1]) < 0.5 || Math.hypot(s[s.length - 1][0] - e0[0], s[s.length - 1][1] - e0[1]) < 0.5);
      if (i < 0) break; let s = segs.splice(i, 1)[0]; if (Math.hypot(s[0][0] - e0[0], s[0][1] - e0[1]) >= 0.5) s = s.reverse(); r = r.concat(s.slice(1));
    }
    out.push(r);
  }
  return out;
};

// ---- the ocean: OpenStreetMap coastline ways (land on the left, sea on the right) joined, then closed far to the west
const coastWays = J.elements.filter((e) => e.tags?.natural === "coastline").map((e) => e.geometry.map(P));
let coast = coastWays.shift();
while (coastWays.length) {
  const e0 = coast[coast.length - 1], s0 = coast[0];
  let i = coastWays.findIndex((s) => Math.hypot(s[0][0] - e0[0], s[0][1] - e0[1]) < 1);
  if (i >= 0) { coast = coast.concat(coastWays.splice(i, 1)[0].slice(1)); continue; }
  i = coastWays.findIndex((s) => Math.hypot(s[s.length - 1][0] - s0[0], s[s.length - 1][1] - s0[1]) < 1);
  if (i >= 0) { coast = coastWays.splice(i, 1)[0].concat(coast.slice(1)); continue; }
  console.log("coastline pieces don't join; using the longest"); break;
}
const goingSouth = coast[coast.length - 1][1] > coast[0][1];
const far = 30000, cA = coast[0], cB = coast[coast.length - 1];
const ocean = goingSouth ? [...coast, [cB[0], far], [-far, far], [-far, -far], [cA[0], -far]] : [...coast, [cB[0], -far], [-far, -far], [-far, far], [cA[0], far]];
const coastX = (z) => { let best = null; for (let i = 1; i < coast.length; i++) { const a = coast[i - 1], c = coast[i]; if ((a[1] - z) * (c[1] - z) <= 0 && a[1] !== c[1]) { const x = a[0] + (c[0] - a[0]) * (z - a[1]) / (c[1] - a[1]); if (best === null || x > best) best = x; } } return best; };

// ---- land use and water, by class (painted in this order: later classes over earlier ones)
const CLS = (t) => {
  if (t.natural === "water" || t.water || t.waterway === "riverbank" || t.landuse === "reservoir" || t.landuse === "basin" || t.leisure === "marina" || t.landuse === "aquaculture") return t.leisure === "marina" ? null : "water";
  if (t.natural === "beach" || t.natural === "sand") return "sand";
  if (t.natural === "wetland") return "wet";
  if (t.landuse === "forest" || t.natural === "wood" || t.landuse === "orchard" || t.landuse === "vineyard") return "wood";
  if (t.natural === "scrub" || t.natural === "heath" || t.natural === "grassland" || t.landuse === "meadow" || t.leisure === "nature_reserve") return "scrub";
  if (t.leisure === "golf_course") return "golf";
  if (t.landuse === "grass" || t.leisure === "park" || t.leisure === "garden" || t.leisure === "pitch" || t.landuse === "recreation_ground" || t.landuse === "religious" || t.landuse === "cemetery") return "grass";
  if (t.landuse === "farmland" || t.landuse === "plant_nursery" || t.landuse === "farmyard" || t.landuse === "flowerbed") return t.landuse === "flowerbed" ? "flower" : "farm";
  if (t.landuse === "residential") return "res";
  if (t.landuse === "commercial" || t.landuse === "retail" || t.landuse === "industrial" || t.landuse === "railway") return "com";
  if (t.landuse === "brownfield" || t.landuse === "construction" || t.landuse === "greenfield" || t.natural === "bare_rock") return "bare";
  return null;
};
const ORDER = ["res", "com", "bare", "farm", "flower", "scrub", "grass", "golf", "wood", "wet", "sand", "water"];
const polys = Object.fromEntries(ORDER.map((k) => [k, []]));
for (const e of J.elements) {
  const t = e.tags || {}; if (t.building || t.highway) continue;
  const k = CLS(t); if (!k) continue;
  for (const r of rings(e)) { if (r.length < 4) continue; const s = rnd(dpRing(r, k === "water" ? 2.5 : 6)); if (s.length >= 3 && Math.abs(area(s)) > 60) polys[k].push(s); }
}
const water = polys.water, res = polys.res;

// ---- ground heights on a 40 m grid; water cells are -1 (drawn at -2.4 m, under the water surface)
const step = 40, cols = (W.x1 - W.x0) / step + 1, rows = (W.z1 - W.z0) / step + 1, h = [];
let sea = 0;
for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
  const x = W.x0 + c * step, z = W.z0 + r * step;
  const wet = inPoly(ocean, x, z) || water.some((p) => inPoly(p, x, z));
  if (wet) { h.push(-1); sea++; continue; }
  const e = elev(lat0 - z / mLat, lon0 + x / mLon);
  h.push(Math.max(1, Math.round(Math.max(e, 0.6) * 2))); // half meters, at least 0.5 m on land
}
const dh = h.map((v, i) => (i ? v - h[i - 1] : v));
console.log("grid", cols, rows, "water cells", sea);

// ---- roads by class, and bridges
const RCL = { motorway: 1, motorway_link: 7, trunk: 2, trunk_link: 2, primary: 2, primary_link: 2, secondary: 3, secondary_link: 3, tertiary: 4, tertiary_link: 4, residential: 5, unclassified: 5, living_street: 5 };
const roads = [], bridges = [];
for (const e of J.elements) {
  const t = e.tags || {}; const k = t.railway === "rail" ? 6 : RCL[t.highway]; if (!k || !e.geometry) continue;
  const pts = e.geometry.map(P);
  if (pts.every((p) => inside(p[0], p[1], -2))) continue; // the site's own roads are modeled
  const s = rnd(dp(pts, k === 5 ? 4 : 3));
  if (t.bridge && t.bridge !== "no") bridges.push([k, ...s.flat()]);
  else roads.push([k, ...s.flat()]);
}
// ---- the San Diego Subdivision's two main tracks from one edge of the landscape to the other, for the trains: the OpenStreetMap
// ways in order from north to south (one track north of the lagoon's double track, so both start on it), in decimeters as
// [x, z, 1 where the stretch to the next point is on a bridge, ...] with each x and z from the one before
const TRACKS = [
  [449354057, 26599486, 449354049, 26599485, 26587688, 26587687, 765895769, 827167189, 827167188, 33992495], // west (track 2)
  [449354057, 26599486, 449354049, 646153420, 449354056, 765895767, 776892183, 827167190, 449354058], // east (track 1)
];
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const rail = TRACKS.map((ids) => {
  let L = [];
  for (const id of ids) {
    const e = J.elements.find((q) => q.type === "way" && q.id === id); let p = e.geometry.map(P);
    if (p[0][1] > p[p.length - 1][1]) p.reverse();
    p = dp(p, 0.3); const br = e.tags.bridge && e.tags.bridge !== "no" ? 1 : 0;
    if (L.length && gap(L[L.length - 1], p[0]) > 1) throw new Error("rail ways don't join at " + id);
    if (L.length) L.pop();
    L = L.concat(p.map((q) => [q[0], q[1], br]));
  }
  // cut at the landscape's north and south edges
  const cut = [];
  for (let i = 0; i + 1 < L.length; i++) {
    const a = L[i], b = L[i + 1], at = (z) => { const t = (z - a[1]) / (b[1] - a[1]); return [a[0] + (b[0] - a[0]) * t, z, a[2]]; };
    if (b[1] <= W.z0 || a[1] >= W.z1) continue;
    if (!cut.length) cut.push(a[1] < W.z0 ? at(W.z0) : a);
    cut.push(b[1] > W.z1 ? at(W.z1) : b);
  }
  const o = []; let qx = 0, qz = 0;
  for (const p of cut) { const x = Math.round(p[0] * 10), z = Math.round(p[1] * 10); o.push(x - qx, z - qz, p[2]); qx = x; qz = z; }
  return o;
});
// ---- buildings: heights from OpenStreetMap tags where given; otherwise from type and size (see notes in wide.json)
const isRes = (x, z) => res.some((p) => inPoly(p, x, z));
const hash = (n) => { n = Math.imul(n ^ (n >>> 15), 2246822507); n = Math.imul(n ^ (n >>> 13), 3266489909); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const bld = [], counts = {};
for (const e of J.elements) {
  const t = e.tags || {}; if (!t.building) continue;
  const r = rings(e)[0]; if (!r || r.length < 4) continue;
  const f = r.slice(0, -1); let cx = 0, cz = 0; for (const p of f) { cx += p[0]; cz += p[1]; } cx /= f.length; cz /= f.length;
  if (inside(cx, cz, 8)) continue;
  const A = Math.abs(area(f)), u = hash(e.id % 2147483647), type = t.building;
  const lv = parseFloat(t["building:levels"]), ht = parseFloat(t.height);
  // style: 0 house (hipped tile roof), 1 flat commercial, 2 apartments (hipped), 3 small flat (garage, shed, carport), 4 school or civic (flat, low)
  let style, wall, src;
  if (["garage", "garages", "shed", "carport", "roof", "parking"].includes(type)) { style = 3; wall = type === "parking" ? 7 : 2.8; src = "type"; }
  else if (["school", "office", "commercial", "retail", "hotel", "industrial", "warehouse", "greenhouse", "barn"].includes(type)) { style = type === "school" ? 4 : 1; wall = type === "hotel" ? 10 : type === "school" ? 5 : 6.5; src = "type"; }
  else if (type === "apartments" || type === "terrace" || (type === "residential" && A > 450)) { style = 2; wall = 8.5; src = "type"; }
  else if (type === "house" || type === "detached" || type === "residential" || (type === "yes" && A < 500 && isRes(cx, cz))) { style = 0; wall = A < 150 ? 3.4 : u < 0.45 ? 6 : 3.4; src = "type and size"; }
  else { style = A > 500 ? 1 : 0; wall = A > 2000 ? 8 : A > 500 ? 6 : 3.4; src = "size"; }
  if (Number.isFinite(ht)) { wall = ht * (style === 0 || style === 2 ? 0.78 : 1); src = "OSM height"; }
  else if (Number.isFinite(lv)) { wall = lv * 3.2 + 0.4; src = "OSM levels"; }
  if (t["roof:shape"] === "flat") style = style === 0 || style === 2 ? 1 : style;
  counts[src] = (counts[src] || 0) + 1;
  const s = rnd(dpRing(r, 0.8));
  if (s.length < 3) continue;
  bld.push({ style, h2: Math.round(wall * 2), f: s, A, cx, cz });
}
// compact stream: per building [style * 2 + isRect, height in half meters, x, z (from the previous building), then
// for a rectangle: width, depth (m) and angle (degrees); otherwise the point count and each point from the one before]
const minRect = (f) => { let best = null; for (let i = 0; i < f.length; i++) { const a = f[i], c = f[(i + 1) % f.length], an = Math.atan2(c[1] - a[1], c[0] - a[0]), ca = Math.cos(an), sa = Math.sin(an); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of f) { const u = p[0] * ca + p[1] * sa, v = -p[0] * sa + p[1] * ca; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const A = (u1 - u0) * (v1 - v0); if (!best || A < best.A) best = { A, an, w: u1 - u0, d: v1 - v0, cx: ((u0 + u1) / 2) * ca - ((v0 + v1) / 2) * sa, cz: ((u0 + u1) / 2) * sa + ((v0 + v1) / 2) * ca }; } return best; };
bld.sort((a, b) => Math.floor(a.cz / 200) - Math.floor(b.cz / 200) || a.cx - b.cx);
const bs = []; let px = 0, pz = 0, nRect = 0;
for (const b of bld) {
  const mr = minRect(b.f), rect = b.A / mr.A > 0.8 && mr.w > 2 && mr.d > 2;
  if (rect) { const x = Math.round(mr.cx), z = Math.round(mr.cz); let an = Math.round(mr.an * 180 / Math.PI); an = ((an % 180) + 180) % 180; bs.push(b.style * 2 + 1, b.h2, x - px, z - pz, Math.round(mr.w), Math.round(mr.d), an); px = x; pz = z; nRect++; }
  else { bs.push(b.style * 2, b.h2, b.f[0][0] - px, b.f[0][1] - pz, b.f.length); for (let i = 1; i < b.f.length; i++) bs.push(b.f[i][0] - b.f[i - 1][0], b.f[i][1] - b.f[i - 1][1]); px = b.f[0][0]; pz = b.f[0][1]; }
}
console.log("rectangles", nRect);
// roads as one stream too: [class, point count, first point from the previous road's first point, then point deltas]
const encLines = (L) => { const o = []; let qx = 0, qz = 0; for (const r of L) { const k = r[0], p = r.slice(1); o.push(k, p.length / 2, p[0] - qx, p[1] - qz); for (let i = 2; i < p.length; i += 2) o.push(p[i] - p[i - 2], p[i + 1] - p[i - 1]); qx = p[0]; qz = p[1]; } return o; };
const roadS = encLines(roads), bridgeS = encLines(bridges);
const polyS = encLines(ORDER.flatMap((k, i) => polys[k].map((p) => [i, ...p.flat()])));
console.log("buildings", bld.length, counts, "roads", roads.length, "bridges", bridges.length);
const out = {
  note: "Landscape around the mapped site. © OpenStreetMap contributors (ODbL 1.0); ground heights from Terrarium tiles (USGS 3DEP / NED, NOAA). Building heights: OSM height or building:levels tags where present (13 buildings); otherwise by type and footprint: houses 3.4 m to the eaves (one story) or 6 m (two stories, chosen for about 45% of larger houses, as typical of Carlsbad's single-family zones with a 30 ft limit), apartments 8.5 m, offices and shops 6.5 m, hotels 10 m, schools 5 m, garages and sheds 2.8 m; pitched roofs add 2 to 3 m. Roof colors follow the clay tile, shingle and flat-membrane roofs common in coastal north San Diego County.",
  ext: [W.x0, W.z0, step, cols, rows], dh, coast: rnd(dp(coast, 4)).flat(), polys: polyS, classes: ORDER, roads: roadS, bridges: bridgeS, rail, bld: bs,
};
fs.writeFileSync(R + "data/wide.json", JSON.stringify(out));
const zlib = await import("node:zlib");
const part = (o) => `${(JSON.stringify(o).length / 1024).toFixed(0)} KB / gzip ${(zlib.gzipSync(JSON.stringify(o), { level: 9 }).length / 1024).toFixed(1)} KB`;
console.log("grid", part(dh), "| polys", part(polyS), "| roads", part(roadS), "| bridges", part(bridgeS), "| buildings", part(bs), "| all", part(out));
