// Builds the 9 layout mockups (mockups/mockup-N.html + core.js), renders each to mockups/mockup-N.png (640 x 360) with
// headless Chrome, and writes mockups/mockups.json and mockups.html.
import fs from "node:fs";
import { fileURLToPath } from "node:url"; // .pathname gives /C:/... on Windows
import { createRequire } from "node:module";
import { serve } from "./serve.mjs";
const require = createRequire(import.meta.url);
const R = fileURLToPath(new URL("..", import.meta.url)), OUT = R + "mockups/";
fs.mkdirSync(OUT, { recursive: true });
const S = JSON.parse(fs.readFileSync(R + "data/site.json"));
// --- reduced site data for the mockups: every other ground sample, 0.5 m steps in bytes ---
const D = 3, g = S.ground, C2 = Math.ceil(g.cols / D), R2 = Math.ceil(g.rows / D), bytes = new Uint8Array(C2 * R2);
for (let r = 0; r < R2; r++) for (let c = 0; c < C2; c++) { const h = g.h[Math.min(g.rows - 1, r * D) * g.cols + Math.min(g.cols - 1, c * D)]; bytes[r * C2 + c] = h <= -30 ? 0 : Math.max(1, Math.min(78, Math.round(h / 10) + 1)); }
const r1 = (a) => JSON.parse(JSON.stringify(a, (k, v) => (typeof v === "number" ? Math.round(v) : v)));
const E = S.extents, ins = (p) => p[0] > E.west - 30 && p[0] < E.east + 30 && p[1] > E.north - 30 && p[1] < E.south + 30;
const clipPts = (pts) => { const o = []; for (let i = 0; i < pts.length; i++) if (ins(pts[i]) || (pts[i - 1] && ins(pts[i - 1])) || (pts[i + 1] && ins(pts[i + 1]))) o.push(pts[i]); return o; };
const dp = (p, e = 1) => { if (p.length < 3) return p; let mi = 0, md = 0; const a = p[0], b = p[p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > md) { md = d; mi = i; } } return md > e ? dp(p.slice(0, mi + 1), e).slice(0, -1).concat(dp(p.slice(mi), e)) : [a, b]; };
const lite = {
  extents: E, boundary: r1(S.boundary), stationGrounds: r1(S.stationGrounds), jetties: r1(S.jetties.map((j) => dp(j.concat([j[0]]), 0.8).slice(0, -1))), buildings: r1(S.buildings.map(([id, f]) => [id, f.length > 12 ? f.filter((_, i) => i % 4 === 0) : dp(f.concat([f[0]]), 0.6).slice(0, -1)])),
  roads: S.roads.map((r) => ({ cls: r.cls, w: r.w, pts: r1(dp(clipPts(r.pts))) })).filter((r) => r.pts.length > 1 && r.cls !== "footway" && r.cls !== "path"),
  rail: S.rail.map((r) => ({ pts: r1(dp(clipPts(r.pts))) })).filter((r) => r.pts.length > 1),
  ground: { step: 2 * D, cols: C2, rows: R2, s: String.fromCharCode(...[...bytes].map((b) => b + 48)) },
};
const dataJs = `window.SITE=${JSON.stringify(lite)};(()=>{const g=SITE.ground,b=g.s,h=new Array(b.length);for(let i=0;i<b.length;i++){const v=b.charCodeAt(i)-48;h[i]=v?(v-1)*10:-30}g.h=h})();`;
const src = ["gpu.js", "world.js", "parts.js", "mock-ui.js", "mock.js"].map((f) => fs.readFileSync(R + "src/" + f, "utf8")).join("\n;\n");
// shaders: strip comments and spaces (esbuild leaves template text alone)
const wgslMin = (s) => s.replace(/\/\* wgsl \*\/ `([^`]*)`/, (m, w) => "`" + w.replace(/\/\/[^\n]*/g, "").replace(/\s+/g, " ").replace(/ ?([{}();,:=<>*+\-\/]) ?/g, "$1") + "`");
let core = dataJs + "\n" + wgslMin(src);
try { const es = require("esbuild"); core = es.transformSync(core, { minify: true, target: "es2022" }).code; } catch (e) { console.log("esbuild unavailable, unminified:", e.message.split("\n")[0]); }
fs.writeFileSync(OUT + "core.js", core);
// --- the 9 mockups ---
const FULL = ["intake", "pumps", "pretreat", "ro", "product", "dilution", "pond", "channel"];
const iso = { eye: [-470, 330, 430], at: [-60, 0, -10], fov: 36 };
const MK = [
  { title: "Overview: isometric from the south-west", tests: "Arrangement baseline: the whole site in one isometric view with every overlay in place (badge, stage pills, caption, time strip, view buttons, legend).", cam: iso, light: "tech", tags: FULL, ui: {} },
  { title: "Map first: 2D north-up", tests: "Arrangement: the 2D map as the opening view, the same parts and flows drawn from above with north up, flows widened to read at map scale.", cam: { ortho: true, at: [-134, 0, 0], span: 520 }, ortho: true, light: "tech", tags: FULL, ui: { map: true, view: "Top-down" } },
  { title: "Focal point: the outfall from offshore", tests: "Focal point: a low view from the surf across the jetties to the plant, with the discharge flow selected and its information panel open.", cam: { eye: [-520, 48, 230], at: [-120, 6, 0], fov: 44 }, light: "tech", tags: ["channel", "pond", "ro", "intake"], focus: ["out"], only: ["out", "brine", "dil"], ui: { step: 7, view: "Outfall", info: { e: "Step 7 of 7 · Discharge", t: "Diluted discharge", p: "Brine mixed with dilution seawater leaves the pond through the channel between the jetties.", kv: [["Flow", "249 MGD", "#b28cff"], ["Salinity", "41.6 ppt", "#b28cff"], ["Limit", "42 ppt", "#ff4d4d"]] } } },
  { title: "Scale: inside the reverse osmosis hall", tests: "Scale: a close-up with the roof lifted to show rows of membrane racks, the RO stage selected with its live numbers.", cam: { eye: [30, 110, 165], at: [140, 0, -5], fov: 46 }, light: "tech", lift: [501513128], tags: ["ro", "pretreat", "product"], focus: ["filt", "drink", "brine"], ui: { step: 4, view: "Cutaway", info: { e: "Step 4 of 7 · Reverse osmosis", t: "Reverse osmosis", p: "High-pressure pumps push filtered seawater through 16,000+ membranes in 2,000+ vessels.", kv: [["Membrane pressure", "68 bar", "#b28cff"], ["Recovery", "0.50", "#f2d14b"], ["Building", "35 ft", "#f2d14b"]] } } },
  { title: "Split: 3D model beside the 2D map", tests: "Arrangement: the 3D model and the north-up map side by side, sharing one selection, with the legend folded to a chip.", split: 0.56, cam: { eye: [-560, 380, 520], at: [-60, 0, -10], fov: 40 }, cam2: { ortho: true, at: [-110, 0, 0], span: 700 }, light: "tech", tags: ["intake", "ro", "pond", "channel"], ui: { legMin: true, mapLabel: 269, short: true, noCap: true } },
  { title: "Focal point: across the lagoon to the intake", tests: "Focal point: the tour's last view, low over Agua Hedionda Lagoon, intake screens in front and the plant beyond, in late-afternoon light.", cam: { eye: [-150, 46, -360], at: [10, 0, 40], fov: 50 }, light: "gold", tags: ["intake", "pumps", "dilution", "ro", "pretreat"], ui: { step: 1, view: "Follow the water", capTitle: "From the lagoon", clock: "17:55" } },
  { title: "Color balance: night, flows glowing", tests: "Color balance: a dark, desaturated model at night so the colored flow lines carry the picture, seen from the south-east.", cam: { eye: [470, 400, 520], at: [-90, 0, -20], fov: 38 }, light: "night", tags: FULL, ui: { clock: "22:10" } },
  { title: "Color balance: daylight, natural colors", tests: "Color balance: bright midday colors close to the aerial, thinner flow lines, and the legend folded, seen from the north-west.", cam: { eye: [-620, 360, -520], at: [-60, 0, 10], fov: 38 }, light: "day", flowScale: 0.65, tags: FULL, ui: { legMin: true, clock: "12:30" } },
  { title: "Docked controls and a process flowchart", tests: "Arrangement: the simulation controls docked as a rail on the right, the legend moved left, and a flowchart of the seven stages under the pills.", cam: { eye: [-560, 400, 560], at: [-20, 0, -20], fov: 38 }, light: "tech", tags: ["intake", "pretreat", "ro", "product", "pond"], ui: { rail: true, flowchart: true, step: 3, noCap: true, short: true } },
];

// overlay pieces only some mockups use live in those mockups' own files
const XCSS = ".rail{right:0;top:13px;bottom:0;width:120px;padding:6px;background:#061c20d0;border-left:1px solid #fff2}.rail .e{letter-spacing:.14em;font-size:4.6px;display:flex;justify-content:space-between}.rail .e b{color:#b28cff;border:1px solid}.sl{margin:4px 0;font-size:5.2px}.sl .l,.out{display:flex;justify-content:space-between}.sl .tr{height:2px;background:#fff3;margin-top:2px;position:relative}.sl i,.gauge i{position:absolute;top:-2px;width:5px;height:5px;border-radius:50%;background:#c6ff3d}.gauge{margin:4px 0;padding:3px;border:1px solid #fff2;font-size:5px}.gauge div{height:4px;background:linear-gradient(90deg,#3fe0a0,#f2d14b);margin-top:2px;position:relative}.gauge i{width:1px;height:8px;border-radius:0;background:red}.out{font-size:5px;border-top:1px solid #fff1}.fc{left:106px;right:128px;flex-wrap:wrap;justify-content:center;top:46px;display:flex;gap:2px;padding:3px}.fc span{border:1px solid #fff3;padding:1px 3px;font-size:4.8px}.fc .on{color:#c6ff3d}";
const STEPS = ["Intake", "Pumping", "Pretreatment", "Reverse osmosis", "Drinking water", "Dilution", "Discharge"];
function extras(m) {
  const U = m.ui || {}, h = [];
  if (U.info) { U.noCap = true; h.push(`<div class="ab g ip"><div class="e">${U.info.e}</div><div class="t">${U.info.t}</div><p>${U.info.p}</p>${U.info.kv.map((k) => `<div class="kv"><span><i class="sq" style="background:${k[2]}"></i>${k[0]}</span><b>${k[1]}</b></div>`).join("")}</div>`); delete U.info; }
  if (U.flowchart) { h.push(`<style>${XCSS}</style><div class="ab g fc">${STEPS.map((s, i) => `<span class="${U.step === i + 1 ? "on" : ""}">${s}</span>`).join("<em>→</em>")}</div>`); delete U.flowchart; }
  if (U.rail) {
    const sl = [["Drinking water made", "50 MGD", 50], ["Recovery", "0.50", 40], ["Dilution", "195 MGD", 70], ["Sea salinity", "33.5 ppt", 40]];
    h.push(`<div class="ab rail"><div class="e"><span>CHANGE HOW IT RUNS</span><b>SIMULATED</b></div>${sl.map((s) => `<div class="sl"><div class="l"><span>${s[0]}</span><b>${s[1]}</b></div><div class="tr"><i style="left:${s[2]}%"></i></div></div>`).join("")}<div class="gauge">Discharge salinity <b>41.6 ppt</b><div><i style="left:94%"></i></div></div>${[["Seawater in", "299 MGD"], ["Brine", "50 MGD"], ["Power", "30 MW"], ["People", "400,000"]].map((o) => `<div class="out"><span>${o[0]}</span><b>${o[1]}</b></div>`).join("")}</div>`);
  }
  return h.join("");
}
const LIGHT = {
    day: { sun: [-0.45, 0.78, 0.43, 1], sunCol: [1.0, 0.95, 0.86, 0.85], skyTop: [0.24, 0.47, 0.74, 1], skyHor: [0.74, 0.84, 0.9, 1], gnd: [0.42, 0.41, 0.34, 1], fog: [0.72, 0.82, 0.88, 0.00035] },
    tech: { sun: [-0.55, 0.55, 0.6, 0.85], sunCol: [1.0, 0.88, 0.74, 2.6], skyTop: [0.07, 0.2, 0.25, 1], skyHor: [0.3, 0.46, 0.48, 1], gnd: [0.26, 0.28, 0.25, 1], fog: [0.16, 0.29, 0.32, 0.00028], desat: 0.12 },
    gold: { sun: [-0.86, 0.26, 0.42, 1], sunCol: [1.0, 0.74, 0.48, 1.5], skyTop: [0.2, 0.33, 0.52, 1], skyHor: [0.95, 0.72, 0.52, 1], gnd: [0.36, 0.3, 0.26, 1], fog: [0.8, 0.66, 0.55, 0.0004] },
    night: { sun: [0.3, 0.6, -0.5, 0.7], sunCol: [0.6, 0.72, 1.0, 6], skyTop: [0.04, 0.08, 0.12, 1], skyHor: [0.06, 0.15, 0.18, 1], gnd: [0.1, 0.12, 0.13, 1], fog: [0.03, 0.08, 0.1, 0.0005], desat: 0.45, stars: 1 },
  };
const list = [];
MK.forEach((m, i) => {
  const id = i + 1, x = extras(m), cfg = Object.assign({}, m, { L: LIGHT[m.light || "tech"] }); delete cfg.tests; delete cfg.title;
  const html = `<!doctype html><meta charset=utf-8><title>Mockup ${id}: ${m.title}</title><canvas id=c></canvas>${x}<script>MOCK=${JSON.stringify(cfg)}</script><script src="core.js"></script>`;
  fs.writeFileSync(OUT + `mockup-${id}.html`, html);
  list.push({ id, file: `mockups/mockup-${id}.png`, title: m.title, tests: m.tests });
});
fs.writeFileSync(OUT + "mockups.json", JSON.stringify(list, null, 2));
// --- the side-by-side page ---
const page = `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Carlsbad desalination plant · layout mockups</title>
<style>body{margin:0;background:#051417;color:#d8e6e3;font:15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;padding:24px 16px 48px}h1{font:400 28px Georgia,serif;margin:0 0 4px}h1 em{color:#c6ff3d}.lead{opacity:.75;max-width:70ch;margin:0 0 20px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(480px,1fr));gap:22px}figure{margin:0}iframe{width:480px;height:270px;border:1px solid rgba(255,255,255,.12);border-radius:8px;display:block;max-width:100%;background:#0a1d21}
.n{font-size:13px;letter-spacing:.16em;color:#c6ff3d;text-transform:uppercase;margin:8px 0 2px}figcaption b{display:block;font-size:17px;margin-bottom:2px}figcaption p{margin:0;opacity:.75;font-size:15px;max-width:480px}</style>
<h1>Carlsbad desalination plant: <em>layout mockups</em></h1><p class=lead>Nine small live WebGPU renders (480 × 270), each made with the same core as the full build: the measured ground, mapped buildings, OpenStreetMap roads and rail, and the six water flows. Each one varies one big decision, named under it. Pick one or more; the first one picked sets the layout.</p>
<div class=grid>${list.map((m) => `<figure><iframe src="mockups/mockup-${m.id}.html" loading=lazy title="Mockup ${m.id}"></iframe><figcaption><div class=n>Mockup ${m.id}</div><b>${m.title}</b><p>${m.tests}</p></figcaption></figure>`).join("")}</div>`;
fs.writeFileSync(R + "mockups.html", page);
// --- sizes ---
const gz = (b) => require("node:zlib").gzipSync(b, { level: 9 }).length;
console.log("core.js", core.length, "gzip", gz(core));
for (let i = 1; i <= 9; i++) { const h = fs.readFileSync(OUT + `mockup-${i}.html`); console.log(`mockup-${i}.html`, h.length, "page+core gzip", gz(Buffer.concat([h, Buffer.from(core)]))); }
// --- render PNGs ---
if (process.argv.includes("--no-shots")) process.exit(0);
const { chromium } = require("playwright-core");
const srv = await serve(8791);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-webgpu", "--enable-gpu", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 480, height: 270 }, deviceScaleFactor: 4 / 3 });
const only = process.argv.find((a) => /^--only=/.test(a))?.slice(7).split(",").map(Number);
for (let i = 1; i <= 9; i++) {
  if (only && !only.includes(i)) continue;
  const p = await ctx.newPage(); const errs = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text())); p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(`http://localhost:8791/mockups/mockup-${i}.html?shot`);
  await p.waitForSelector("body[data-ready]", { timeout: 20000 }).catch(() => errs.push("not ready"));
  await p.waitForTimeout(400);
  await p.screenshot({ path: OUT + `mockup-${i}.png` });
  console.log("shot", i, errs.join(" | "));
  await p.close();
}
await browser.close(); srv.close();
