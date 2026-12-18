// Extra checks: a phone-width render and the page without WebGPU (2D map, every control and number).
//   node tools/extra.mjs <outdir>
import fs from "node:fs";
import { createRequire } from "node:module";
import { serve } from "./serve.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const srv = await serve(8793);
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--enable-unsafe-webgpu"] });
const log = [], R = {};
const ready = (p) => p.waitForFunction(() => window.CarlsbadDesal && (CarlsbadDesal._frames() > 5 || document.body.classList.contains("e")), null, { timeout: 60000 });
// phone
let p = await browser.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
p.on("pageerror", (e) => log.push("phone: " + e.message));
await p.goto("http://localhost:8793/index.html?shot"); await ready(p); await p.waitForTimeout(800);
await p.screenshot({ path: out + "/phone.png" });
R.phoneOverflowX = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
R.smallText = await p.evaluate(() => { const bad = new Set(); for (const el of document.querySelectorAll("body *")) { if (!el.childNodes.length || el.closest("svg,#map2d,[hidden]")) continue; const t = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!t) continue; const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 13 && el.offsetParent) bad.add(el.tagName + "." + el.className + ":" + fs); } return [...bad].slice(0, 12); });
await p.close();
// without WebGPU
p = await browser.newPage({ viewport: { width: 1280, height: 772 } });
await p.addInitScript(() => Object.defineProperty(Navigator.prototype, "gpu", { get: () => undefined }));
p.on("pageerror", (e) => log.push("nogpu: " + e.message));
await p.goto("http://localhost:8793/index.html"); await ready(p); await p.waitForTimeout(500);
R.nogpu = await p.evaluate(() => ({ e: document.body.classList.contains("e"), note: !document.querySelector("#nogpu").hidden, map: !document.querySelector("#map2d").hidden && !!document.querySelector("#map2d svg"), controls: document.querySelectorAll("#controls input").length, calcRows: document.querySelectorAll("#calcIn details").length, places: document.querySelectorAll("#places button").length }));
R.nogpuSet = await p.evaluate(() => { CarlsbadDesal.set({ dilution: 40 }); return CarlsbadDesal.state.model.over.dischargeSal && document.querySelector("#gauge").classList.contains("over"); });
await p.screenshot({ path: out + "/nogpu.png" });
R.errors = log;
console.log(JSON.stringify(R, null, 1));
await browser.close(); srv.close();
