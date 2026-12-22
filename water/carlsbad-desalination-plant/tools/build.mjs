// Builds index.html: the page skeleton with every script, shader, style and the site data inlined, then reports its size.
//   node tools/build.mjs [--dev]   (--dev skips minifying, for reading stack traces)
import fs from "node:fs";
import { fileURLToPath } from "node:url"; // .pathname gives /C:/... on Windows
import zlib from "node:zlib";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const R = fileURLToPath(new URL("..", import.meta.url));
const dev = process.argv.includes("--dev");
const S = JSON.parse(fs.readFileSync(R + "data/site.json"));
const r1 = (v) => Math.round(v * 10) / 10;
const pts = (a) => a.map((p) => [r1(p[0]), r1(p[1])]);
// the ground: heights in decimeters (-30 is water) as differences from the previous value, which compress well
const h = S.ground.h, dh = h.map((v, i) => (i ? v - h[i - 1] : v));
const site = {
  extents: S.extents, boundary: pts(S.boundary), stationGrounds: pts(S.stationGrounds), jetties: S.jetties.map(pts), ocean: pts(S.ocean),
  buildings: S.buildings.map(([id, f]) => [id, pts(f)]), ground: { step: S.ground.step, cols: S.ground.cols, rows: S.ground.rows, d: dh },
  roads: S.roads.map((r) => ({ id: r.id, cls: r.cls, name: r.name, w: r.w, oneway: r.oneway, bridge: r.bridge, pts: pts(r.pts) })),
  rail: S.rail.map((r) => ({ id: r.id, name: r.name, bridge: r.bridge, pts: pts(r.pts) })),
};
const aerial = "data:image/webp;base64," + fs.readFileSync(R + "data/aerial.webp").toString("base64");
// the landscape around the site (tools/prep-wide.mjs): OpenStreetMap land use, roads, bridges and buildings, and ground heights
const { note, ...wide } = JSON.parse(fs.readFileSync(R + "data/wide.json"));
const data = `const SITE=${JSON.stringify(site)};{const g=SITE.ground,d=g.d,h=new Array(d.length);let v=0;for(let i=0;i<d.length;i++)h[i]=v+=d[i];g.h=h;delete g.d}\nconst WIDE=${JSON.stringify(wide)};\nconst AERIAL="${aerial}";\n`;
const files = ["parts.js", "model.js", "calc.js", "gpu.js", "world.js", "wide.js", "site.js", "app.js"];
let src = files.map((f) => fs.readFileSync(R + "src/" + f, "utf8")).join("\n;\n");
// shaders: strip comments and spaces (esbuild leaves template text alone)
src = src.replace(/\/\* wgsl \*\/ `([^`]*)`/, (m, w) => "`" + w.replace(/\/\/[^\n]*/g, "").replace(/\s+/g, " ").replace(/ ?([{}();,:=<>*+\-\/]) ?/g, "$1") + "`");
let code = `(()=>{"use strict";\n${src}\n})();`;
if (!dev) code = require("esbuild").transformSync(code, { minify: true, target: "es2022" }).code.trim();
let page = fs.readFileSync(R + "src/page.html", "utf8");
if (!dev) page = page.replace(/<style>([\s\S]*?)<\/style>/, (m, css) => "<style>" + require("esbuild").transformSync(css, { loader: "css", minify: true }).code.trim() + "</style>");
// the data goes in its own script ahead of the code so a stack trace's line numbers stay readable
const html = page.replace("<script>/*SCRIPT*/</script>", () => `<script>${data}</script>\n<script>${code}</script>`);
fs.writeFileSync(R + "index.html", html);
const gz = zlib.gzipSync(html, { level: 9 }).length;
const part = (s) => `${(s.length / 1024).toFixed(1)} KB (gzip ${(zlib.gzipSync(s, { level: 9 }).length / 1024).toFixed(1)} KB)`;
console.log(`index.html ${(html.length / 1024).toFixed(1)} KB, gzip ${(gz / 1024).toFixed(1)} KB`);
console.log(`  code ${part(code)} · site data ${part(data.slice(0, data.indexOf("const AERIAL")))} · aerial ${part(aerial)} · page ${part(page)}`);
