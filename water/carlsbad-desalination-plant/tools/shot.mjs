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
// Carlsbad Boulevard's mapped carriageways, in meters
const SITE_ROADS = () => JSON.parse(fs.readFileSync(new URL("../data/site.json", import.meta.url))).roads.filter((r) => r.cls === "primary").map((r) => r.pts.map((p) => [p[0] * 2, p[1] * 2]));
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
  // what AGENTS.md asks for: the first load, a click that stops the scene and lets the page scroll, the train, the highway
  {
    const q = await browser.newPage({ viewport: { width: W, height: H + 52 } }), cam2 = () => q.evaluate(() => JSON.stringify(CarlsbadDesal._cam(), (_, v) => (typeof v === "number" ? +v.toFixed(6) : v)));
    await q.addInitScript(() => { const A = window.AudioContext; window.__ac = 0; window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ac++; } }; });
    await q.goto(`http://localhost:${port}/index.html`); await q.waitForFunction(() => window.CarlsbadDesal && CarlsbadDesal._frames() > 5, null, { timeout: 60000 });
    const clock = () => q.evaluate(() => [document.querySelector("#clk").textContent, Math.abs(+document.querySelector("#hour").value - CarlsbadDesal.state.hour) < 0.02, [...document.querySelectorAll(".time .ch[aria-pressed=true]")].map((b) => b.textContent).join()]);
    const t0 = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles" })), [c, inStep] = await clock(), mins = (+c.slice(0, 2)) * 60 + +c.slice(3), off0 = Math.abs(mins - t0.getHours() * 60 - t0.getMinutes()); R.startsAtCurrentTime = inStep && Math.min(off0, 1440 - off0) <= 2;
    R.timeButtons = true;
    for (const [h, want] of [[6.5, "Sunrise"], [7.3, "Sunrise"], [8, ""], [11.6, "Noon"], [12.45, "Noon"], [13, ""], [16, "Sunset"], [16.8, "Sunset"], [22, ""], [23.6, "Midnight"], [0.4, "Midnight"], [1, ""]]) { await q.evaluate((h) => CarlsbadDesal.setWeather({ hour: h }), h); R.timeButtons &&= (await clock())[2] === want; }
    R.menuHiddenAtFirst = !(await q.isVisible("#menu"));
    await q.click("#bMenu"); R.iconOpensMenu = await q.isVisible("#menu");
    R.menuFits = true;
    for (const h of [1000, 850, 772, 700]) { await q.setViewportSize({ width: W, height: h }); await q.waitForTimeout(250); R.menuFits &&= await q.evaluate(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(), m = b("#menu"), i = b("#bMenu"); return m.top >= i.bottom && m.left === i.left && m.bottom <= b("#caption").top; }); }
    await q.setViewportSize({ width: W, height: H + 52 }); await q.waitForTimeout(250); await q.click("#menuX"); R.xClosesMenu = !(await q.isVisible("#menu"));
    for (const k of ["turn", "tour"]) {
      await q.click(`#views [data-view=${k}]`); await q.waitForTimeout(500); await q.mouse.click(W / 2, 300); await q.waitForTimeout(500);
      const c = await cam2(); await q.waitForTimeout(300); await q.mouse.wheel(0, 300); await q.waitForTimeout(400);
      R["clickStops_" + k] = c === (await cam2()) && (await q.evaluate(() => scrollY > 0 && !document.pointerLockElement)); await q.evaluate(() => scrollTo(0, 0)); await q.waitForTimeout(200);
    }
    // mouse look on open water, then a click to stop it
    await q.evaluate(() => { CarlsbadDesal.technical(false); CarlsbadDesal._shotPose([-700, 60, 0, -1700, 0, 0]); }); await q.waitForTimeout(300);
    await q.mouse.click(W / 2, 420); await q.waitForTimeout(600); const c0 = await cam2(); await q.mouse.wheel(0, 200); await q.waitForTimeout(300); R.wheelZoomsInLook = c0 !== (await cam2());
    await q.mouse.click(W / 2, 420); await q.waitForTimeout(600); const c1 = await cam2(); await q.mouse.wheel(0, 300); await q.waitForTimeout(400);
    R.clickEndsLook = c1 === (await cam2()) && (await q.evaluate(() => scrollY > 0 && !document.pointerLockElement));
    R.soundOffAtFirst = await q.evaluate(() => window.__ac === 0 && !CarlsbadDesal._sound());
    const snd = () => q.evaluate(() => [CarlsbadDesal._sound(), document.querySelector("#bSound").getAttribute("aria-pressed") === "true", getComputedStyle(document.querySelector("#bSound .off")).display === "none"].join());
    await q.evaluate(() => scrollTo(0, 0)); const s0 = await snd(); await q.click("#bSound"); const s1 = await snd(); await q.keyboard.press("KeyM"); R.speakerShowsSound = s0 === "false,false,false" && s1 === "true,true,true" && (await snd()) === s0;
    const folded = () => q.evaluate(() => document.querySelector("#legend .bd").offsetParent === null);
    const f0 = await folded(); await q.click("#legend [data-path=brine]"); const f1 = await folded(), pw = await q.evaluate(() => CarlsbadDesal.state.pathway); await q.click("#legend [data-path=all]"); await q.click("#legT"); const f2 = await folded(); await q.click("#legT"); const f3 = await folded();
    await q.evaluate(() => CarlsbadDesal.select("ro")); await q.click("#legT"); R.legendFolds = f0 && f1 && pw === "brine" && !f2 && f3 && !(await folded()); await q.click("#legT"); await q.evaluate(() => CarlsbadDesal.select(null));
    const box = () => q.evaluate(() => { const b = document.querySelector("#legend").getBoundingClientRect(), s = document.querySelector("#scene").getBoundingClientRect(); return { x: b.left, y: b.top, in: b.left >= s.left && b.top >= s.top && b.right <= s.right && b.bottom <= s.bottom }; });
    const drag = async (dx, dy) => { const b = await box(); await q.mouse.move(b.x + 60, b.y + 22); await q.mouse.down(); await q.mouse.move(b.x + 60 + dx, b.y + 22 + dy, { steps: 6 }); await q.mouse.up(); await q.waitForTimeout(100); };
    await q.waitForTimeout(2200); // the flight to the part selected above
    const b0 = await box(), view0 = await cam2(); await drag(-300, 200); const b1 = await box(); await drag(2000, 2000); const b2 = await box(); await q.click("#legT"); await q.waitForTimeout(150); const b3 = await box(); await q.click("#legT");
    R.legendDrags = Math.abs(b1.x - b0.x + 300) < 2 && Math.abs(b1.y - b0.y - 200) < 2 && b2.in && b3.in && view0 === (await cam2());
    await q.click("#legX"); const gone = !(await q.isVisible("#legend")) && (await q.isVisible("#bLeg")); await q.click("#bLeg"); const b4 = await box(); R.legendCloses = gone && (await q.isVisible("#legend")) && !(await q.isVisible("#bLeg")) && b4.x === b0.x && b4.y === b0.y;
    R.design2020GoesToIntake = true;
    for (const v of ["3d", "2d"]) {
      await q.evaluate((v) => { CarlsbadDesal.design("built"); CarlsbadDesal.camera("intake"); CarlsbadDesal.view("3d"); }, v); await q.waitForTimeout(2200); const at = await cam2();
      await q.evaluate((v) => { CarlsbadDesal.camera("reset"); CarlsbadDesal.view(v); }, v); await q.waitForTimeout(2200); await q.click("#legT"); await q.click("[data-design=design]"); await q.waitForTimeout(2200);
      R.design2020GoesToIntake &&= at === (await cam2()) && (await q.evaluate(() => CarlsbadDesal.state.view === "3d" && CarlsbadDesal.state.design === "design")); if (await q.evaluate(() => !document.querySelector("#legend").classList.contains("shut"))) await q.click("#legT");
    }
    await q.setViewportSize({ width: 390, height: 844 }); await q.reload(); await q.waitForFunction(() => window.CarlsbadDesal && CarlsbadDesal._frames() > 5, null, { timeout: 60000 });
    const m0 = !(await q.isVisible("#legend")) && (await q.isVisible("#bLeg")), clear = await q.evaluate(() => document.querySelector("#bLeg").getBoundingClientRect().right <= document.querySelector("#stages").getBoundingClientRect().left);
    R.dropdownsOnPhones = await q.evaluate(() => { const on = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return b.width > 60 && b.right <= innerWidth; }; const gap = document.querySelector("#viewSel").getBoundingClientRect().left - document.querySelector("#stageSel").getBoundingClientRect().right; return on("#stageSel") && on("#viewSel") && gap >= 0 && gap < 12 && document.querySelector("#stages button").offsetParent === null; });
    await q.selectOption("#stageSel", "ro"); await q.waitForTimeout(2000); R.dropdownsOnPhones &&= (await q.evaluate(() => CarlsbadDesal.state.selected)) === "ro" && (await q.evaluate(() => document.querySelector("#info").getBoundingClientRect().top >= document.querySelector(".tb").getBoundingClientRect().bottom));
    await q.evaluate(() => CarlsbadDesal.select(null)); R.dropdownsOnPhones &&= (await q.inputValue("#stageSel")) === "";
    await q.selectOption("#viewSel", "2"); await q.waitForTimeout(2000); R.dropdownsOnPhones &&= (await q.evaluate(() => CarlsbadDesal._cam().y)) > 900 && (await q.inputValue("#viewSel")) === "";
    await q.click("#bLeg"); R.legendClosedOnPhones = m0 && clear && (await q.isVisible("#legend")) && !(await q.isVisible("#bLeg"));
    const open = () => q.evaluate(() => ["#legend", "#info", "#menu", "#controls.onscene"].filter((s) => { const e = document.querySelector(s); return e && e.offsetParent !== null; }).join());
    const under = () => q.evaluate(() => { const p = document.querySelector("#below > :not([hidden])").getBoundingClientRect(), s = document.querySelector("#scene").getBoundingClientRect(); return p.top >= s.bottom - 1 && p.top < innerHeight - 150 && s.bottom > 200; });
    R.panelsBelowOnPhones = await under();
    const o = [await open()]; await q.selectOption("#stageSel", "intake"); o.push(await open()); R.panelsBelowOnPhones &&= await under(); await q.click("#bMenu"); o.push(await open()); R.panelsBelowOnPhones &&= await under(); await q.click("#menuX"); await q.click("#bCtl"); o.push(await open()); R.panelsBelowOnPhones &&= await under(); await q.click("#bCtl"); await q.click("#bLeg"); o.push(await open());
    R.onePanelOnPhones = o.join(" ") === "#legend #info #menu #controls.onscene #legend"; if (!R.onePanelOnPhones) R.panelsSeen = o;
    R.stepsBesideIcons = true;
    for (const w of [821, 900, 1100, 1319]) {
      await q.setViewportSize({ width: w, height: 700 }); await q.waitForTimeout(250);
      R.stepsBesideIcons &&= await q.evaluate(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(), s = b("#stageSel"), gap = b(".rb").left - s.right; return gap >= 4 && gap < 12 && s.width >= 120 && s.left > b(".badge").right; });
    }
    await q.setViewportSize({ width: 390, height: 844 });
    { // the full screen button: there in a narrow window, not on a phone
      const narrow = await q.isVisible("#bFull"), c = await q.context().browser().newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), t = await c.newPage();
      await t.goto(q.url(), { waitUntil: "domcontentloaded" }); R.fullScreenHiddenOnPhones = narrow && (await t.locator("#bFull").count()) === 1 && !(await t.isVisible("#bFull")); await c.close();
    }
    const ways = await q.evaluate(() => CarlsbadDesal._routes());
    R.trainCrossesAll = ways.rail.every((t) => t.from[1] <= -3199 && t.to[1] >= 3199);
    const pri = SITE_ROADS(), off = (p) => Math.min(...pri.map((r) => { let d = 1e9; for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t)); } return d; }));
    R.carsOffCenterMaxM = +Math.max(...ways.lanes.flat().map(off)).toFixed(1); R.carsOnRoad = R.carsOffCenterMaxM < 6; // the carriageways are 14 m wide
    await q.close();
  }
  R.sceneNav = !noNav;
  report.check = R;
}
report.console = log.slice(0, 30);
fs.writeFileSync(`${out}/report${has("bench") ? "-bench" : has("check") ? (noNav ? "-check-fallback" : "-check") : ""}.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
await browser.close(); srv.close();
