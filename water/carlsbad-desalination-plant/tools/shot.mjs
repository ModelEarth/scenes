// Renders the critic images (3 poses and a fly-through strip), and optionally the benchmark and the controls check.
//   node tools/shot.mjs <outdir> [--w 1280] [--h 720] [--bench] [--headed] [--check] [--no-nav] [--only pose]
import fs from "node:fs";
import { createRequire } from "node:module";
import { serve } from "./serve.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const A = process.argv.slice(2), out = A[0], opt = (k, d) => { const i = A.indexOf("--" + k); return i < 0 ? d : A[i + 1]; }, has = (k) => A.includes("--" + k);
const W = +opt("w", 1280), H = +opt("h", 720), noNav = has("no-nav"), port = noNav ? 8792 : 8791;
fs.mkdirSync(out, { recursive: true });
const srv = await serve(port, { noNav });
const browser = await chromium.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: !has("headed"),
  args: ["--enable-unsafe-webgpu", "--enable-features=Vulkan,WebGPUDeveloperFeatures", "--enable-precise-memory-info", "--js-flags=--expose-gc","--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
const log = [];
async function open(q = "shot") {
  const page = await browser.newPage({ viewport: { width: W, height: H + 52 }, deviceScaleFactor: 1 });
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") log.push(m.type() + ": " + m.text()); });
  page.on("pageerror", (e) => log.push("pageerror: " + e.message));
  await page.goto(`http://localhost:${port}/index.html?${q}`);
  await page.waitForFunction(() => window.CarlsbadDesal && (CarlsbadDesal._frames() > 5 || document.body.classList.contains("e")), null, { timeout: 60000 }).catch((e) => { console.log(log.join(" | ")); throw e; });
  return page;
}
const scene = async (page) => { const r = await page.$eval("#scene", (e) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }); return { x: r[0], y: r[1], width: r[2], height: r[3] }; };
const settle = (page, n = 20) => page.evaluate((n) => new Promise((res) => { const s = CarlsbadDesal._frames(); const f = () => (CarlsbadDesal._frames() - s >= n ? res() : requestAnimationFrame(f)); f(); }), n);
const report = {};
if (!has("bench") && !has("check")) {
  const page = await open("shot");
  const clip = await scene(page);
  const POSES = {
    "1-overview": async () => {},
    "2-ro-cutaway": async () => { await page.evaluate(() => CarlsbadDesal.select("ro")); await page.waitForTimeout(2600); },
    "3-intake-sunset": async () => { await page.evaluate(() => { CarlsbadDesal.select(null); CarlsbadDesal.setWeather({ hour: 16.4 }); CarlsbadDesal._shotPose([-34, 64, 40, -176, 10.8, 70]); }); await page.waitForTimeout(2400); },
  };
  for (const [name, go] of Object.entries(POSES)) {
    if (opt("only") && !name.includes(opt("only"))) continue;
    await go(); await settle(page);
    await page.screenshot({ path: `${out}/${name}.png`, clip });
  }
  // fly-through strip: six moments of the 40 s tour, back at night
  if (!opt("only") || opt("only") === "strip") {
    await page.evaluate(() => { CarlsbadDesal.select(null); CarlsbadDesal.setWeather({ hour: 22.17 }); });
    const shots = [];
    for (const T of [6, 16.2, 21.6, 26.4, 35.2, 40]) { await page.evaluate((T) => CarlsbadDesal._tourAt(T), T); await settle(page, 45); shots.push((await page.screenshot({ clip, type: "jpeg", quality: 88 })).toString("base64")); }
    await page.evaluate(() => CarlsbadDesal.tour(false));
    const strip = await browser.newPage({ viewport: { width: 1920, height: 720 } });
    await strip.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(3,640px);gap:0">${shots.map((s, i) => `<div style="position:relative"><img src="data:image/jpeg;base64,${s}" style="width:640px;height:360px;display:block"><b style="position:absolute;right:8px;bottom:6px;color:#fff;font:600 16px system-ui;text-shadow:0 1px 3px #000">${["6 s", "16.2 s", "21.6 s", "26.4 s", "35.2 s", "40 s (end)"][i]}</b></div>`).join("")}</body>`);
    await strip.screenshot({ path: `${out}/4-flythrough-strip.png` });
  }
  // the page below the scene, once, for layout checks
  if (has("page")) { await page.screenshot({ path: `${out}/page-full.png`, fullPage: true }); await page.evaluate(() => CarlsbadDesal.view("2d")); await settle(page, 5); await page.screenshot({ path: `${out}/map2d.png`, clip }); }
}
if (has("bench")) {
  const page = await open("bench&timing");
  const t0 = Date.now();
  await page.waitForFunction(() => CarlsbadDesal._bench().done, null, { timeout: 90000, polling: 500 });
  // the heap after the tour, as used and as retained once garbage is collected
  const heapUsed = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : 0);
  const heap = await page.evaluate(() => { if (window.gc) gc(); return performance.memory ? performance.memory.usedJSHeapSize : 0; });
  report.heapBeforeGcMB = +(heapUsed / 1048576).toFixed(1);
  const b = await page.evaluate(() => CarlsbadDesal._bench());
  const st = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return { n: a.length, avg: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), p99: +s[Math.floor(s.length * 0.99)].toFixed(2), max: +s[s.length - 1].toFixed(2) }; };
  report.bench = { size: [W, H], timestampQueries: b.timing, frameMs: st(b.frames.slice(1)), gpuMs: st(b.gpu), framesOver16_7: b.frames.slice(1).filter((x) => x > 16.7).length, gpuFramesOver16_7: b.gpu.filter((x) => x > 16.7).length, heapMB: +(heap / 1048576).toFixed(1), wallS: (Date.now() - t0) / 1000 };
}
if (has("check")) {
  const page = await open("shot");
  const R = {}; const cam = () => page.evaluate(() => CarlsbadDesal._cam());
  await page.click("#c", { position: { x: 300, y: 300 } }); await page.waitForTimeout(100);
  if (await page.evaluate(() => !!document.pointerLockElement)) await page.evaluate(() => document.exitPointerLock());
  let a = await cam(); await page.keyboard.down("ArrowUp"); await page.waitForTimeout(600); await page.keyboard.up("ArrowUp"); let b = await cam();
  R.arrowUpMoves = Math.hypot(b.x - a.x, b.z - a.z, b.y - a.y) > 2;
  a = await cam(); await page.keyboard.down("KeyD"); await page.waitForTimeout(400); await page.keyboard.up("KeyD"); b = await cam(); R.dTurns = Math.abs(b.yaw - a.yaw) > 0.05;
  await page.keyboard.press("Digit3"); await page.waitForTimeout(300); b = await cam(); R.digit3TopDown = b.y > 600;
  const tech0 = await page.evaluate(() => CarlsbadDesal.state.technical); await page.keyboard.press("KeyV"); R.vToggles = tech0 !== (await page.evaluate(() => CarlsbadDesal.state.technical)); await page.keyboard.press("KeyV");
  await page.keyboard.press("KeyT"); await page.waitForTimeout(300); R.tStartsTour = await page.evaluate(() => CarlsbadDesal._touring()); await page.keyboard.press("KeyT");
  await page.keyboard.press("Escape"); R.escMenu = await page.evaluate(() => CarlsbadDesal._menu()); await page.keyboard.press("Escape"); R.escCloses = !(await page.evaluate(() => CarlsbadDesal._menu()));
  // drag to look
  a = await cam(); const box = await scene(page); await page.mouse.move(box.x + 500, box.y + 300); await page.mouse.down(); await page.mouse.move(box.x + 620, box.y + 300, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(100); b = await cam();
  if (await page.evaluate(() => !!document.pointerLockElement)) await page.evaluate(() => document.exitPointerLock());
  R.dragLooks = Math.abs(b.yaw - a.yaw) > 0.02;
  R.selectApi = await page.evaluate(() => { CarlsbadDesal.select("pond"); return CarlsbadDesal.state.selected === "pond" && !document.querySelector("#info").hidden; });
  R.scenarioLowOver = await page.evaluate(() => { CarlsbadDesal.preset("low"); return CarlsbadDesal.state.model.over.dischargeSal; });
  R.map2d = await page.evaluate(() => { CarlsbadDesal.view("2d"); return !document.querySelector("#map2d").hidden && !!document.querySelector("#map2d svg"); });
  R.sceneNav = !noNav;
  report.check = R;
}
report.console = log.slice(0, 30);
fs.writeFileSync(`${out}/report${has("bench") ? "-bench" : has("check") ? (noNav ? "-check-fallback" : "-check") : ""}.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
await browser.close(); srv.close();
