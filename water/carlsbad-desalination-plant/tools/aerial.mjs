// The aerial: checks it against OpenStreetMap (overlay images for the full map and crops at check points), and re-encodes
// it as WebP for the page (data/aerial.webp). Uses headless Chrome's canvas. Usage:
//   node tools/aerial.mjs overlay <outdir>      full overlay + crops
//   node tools/aerial.mjs crop <outdir> x z r   one crop (map units), 6x zoom, with OSM drawn
//   node tools/aerial.mjs encode [width] [q]    write data/aerial.webp
import fs from "node:fs";
import { fileURLToPath } from "node:url"; // .pathname gives /C:/... on Windows
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const R = fileURLToPath(new URL("..", import.meta.url));
const JPG = R + "../../../project/builder/config/carlsbad/carlsbad-aerial.jpg";
const S = JSON.parse(fs.readFileSync(R + "data/site.json"));
const [cmd, out, ...rest] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage();
const img = "data:image/jpeg;base64," + fs.readFileSync(JPG).toString("base64");
const res = await p.evaluate(async ({ img, S, cmd, rest }) => {
  const im = new Image(); im.src = img; await im.decode();
  const E = S.extents, W = im.width, H = im.height, sx = W / (E.east - E.west), sz = H / (E.south - E.north);
  if (cmd === "encode") {
    const w = +(rest[0] || 1600), h = Math.round(w * H / W), c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, w, h);
    return [c.toDataURL("image/webp", +(rest[1] || 0.72))];
  }
  const draw = (x0, z0, x1, z1, k) => {
    const c = document.createElement("canvas"); c.width = Math.round((x1 - x0) * sx * k); c.height = Math.round((z1 - z0) * sz * k);
    const g = c.getContext("2d");
    g.drawImage(im, (x0 - E.west) * sx, (z0 - E.north) * sz, (x1 - x0) * sx, (z1 - z0) * sz, 0, 0, c.width, c.height);
    const P = (q) => [(q[0] - x0) * sx * k, (q[1] - z0) * sz * k];
    const line = (pts, col, w, close) => { g.beginPath(); pts.forEach((q, i) => { const [a, bb] = P(q); i ? g.lineTo(a, bb) : g.moveTo(a, bb); }); if (close) g.closePath(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
    for (const r of S.roads) line(r.pts, r.cls === "primary" ? "#ff00ff" : "#ffff00", 1.2);
    for (const r of S.rail) line(r.pts, "#ff8800", 1.2);
    for (const [, f] of S.buildings) line(f, "#00ff66", 1.2, true);
    for (const j of S.jetties) line(j, "#00ffff", 1.2, true);
    line(S.ocean, "#ff3333", 1.2, true); line(S.boundary, "#ffffff", 1, true);
    // grid ticks every 10 units
    g.fillStyle = "#fff"; g.font = "10px sans-serif";
    for (let x = Math.ceil(x0 / 10) * 10; x < x1; x += 10) for (let z = Math.ceil(z0 / 10) * 10; z < z1; z += 10) { const [a, bb] = P([x, z]); g.fillRect(a - 1, bb - 1, 2, 2); if (k >= 4 && x % 20 === 0 && z % 20 === 0) g.fillText(x + "," + z, a + 2, bb - 2); }
    return c.toDataURL("image/png");
  };
  if (cmd === "overlay") return [draw(E.west, E.north, E.east, E.south, 1)];
  const [x, z, r, k] = rest.map(Number);
  return [draw(x - r, z - r, x + r, z + r, k || 6)];
}, { img, S, cmd, rest });
if (cmd === "encode") { const buf = Buffer.from(res[0].split(",")[1], "base64"); fs.writeFileSync(R + "data/aerial.webp", buf); console.log("aerial.webp", buf.length); }
else { const name = cmd === "overlay" ? "overlay.png" : `crop_${rest.slice(0, 2).join("_")}.png`; fs.writeFileSync(out + "/" + name, Buffer.from(res[0].split(",")[1], "base64")); console.log(out + "/" + name); }
await b.close();
