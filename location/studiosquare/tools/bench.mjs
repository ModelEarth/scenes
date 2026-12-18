// Renders City Holiday Celebrations in Chrome for pictures, the benchmark, allocation and control checks.
//   node tools/bench.mjs --shots [--poses 1,2,3,4,6]   viewpoints into report/ (default 1280x720; --w 2560 --h 1440)
//   node tools/bench.mjs --strip                       a contact sheet of the tour
//   node tools/bench.mjs --bench --headed              frame and GPU times over the tour, into report/perf.json
//   node tools/bench.mjs --bench --bliz --headed       the same over the Blizzard run, into report/perf-blizzard.json
//   node tools/bench.mjs --alloc --headed              heap growth, collections and allocation sites over the tour
//   node tools/bench.mjs --controls --headed           presses every advertised control and checks its effect
//   node tools/bench.mjs --one "x,y,z,yaw,pitch" --name n   a single picture
//   node tools/bench.mjs --at 20,30.5,61               pictures at those seconds of the tour (tour-20.png ...)
//   node tools/bench.mjs --live                         plays the tour in real time, logging each bot it turns to (live-N.png)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), webroot = path.resolve(dir, '../../..');
const require = createRequire(import.meta.url), pnpm = path.join(webroot, 'chat/node_modules/.pnpm');
const pw = require(path.join(pnpm, fs.readdirSync(pnpm).filter(d => d.startsWith('playwright-core@')).sort().pop(), 'node_modules/playwright-core'));
const A = process.argv.slice(2), has = k => A.includes('--' + k), val = (k, d) => { const i = A.indexOf('--' + k); return i >= 0 ? A[i + 1] : d; };
const W = +val('w', 1280), H = +val('h', 720), out = path.resolve(dir, val('out', 'report')), pageName = val('page', 'index.html'), headed = has('headed');
fs.mkdirSync(out, { recursive: true });
// It also answers /project/goals/world/ from the webroot's project/goals/world folder, for the shared scene-nav.js
const WORLD = '/project/goals/world/', world = path.join(webroot, 'project', 'goals', 'world');
const server = http.createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]), w = u.startsWith(WORLD), root = w ? world : dir, f = path.join(root, w ? u.slice(WORLD.length) : u); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream', 'cache-control': 'no-store' }); s.end(fs.readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const browser = await pw.chromium.launch({ channel: 'chrome', headless: !headed, args: ['--enable-unsafe-webgpu', '--enable-features=WebGPU', '--use-angle=metal', '--enable-dawn-features=allow_unsafe_apis', '--disable-dawn-features=timestamp_quantization', '--enable-precise-memory-info', '--js-flags=--expose-gc', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--window-size=${headed ? '1600,920' : '1280,720'}`] });
const ctx = await browser.newContext({ viewport: headed ? null : { width: 1280, height: 720 }, deviceScaleFactor: headed ? undefined : 1 });
const page = await ctx.newPage();
let errors = 0;
page.on('console', m => { if (m.type() === 'error' || /^WGSL/.test(m.text())) { errors++; console.log('[page] ' + m.text().slice(0, 800)); } });
page.on('pageerror', e => { errors++; console.log('[page error] ' + String(e.stack || e).slice(0, 800)); });
const base = `http://127.0.0.1:${server.address().port}/${pageName}`;
async function open(q = '') {
  await page.goto(base + q);
  await page.waitForFunction(() => window.CH || !document.getElementById('msg').hidden, null, { timeout: 90000 });
  if (!(await page.evaluate(() => !!window.CH))) throw Error('did not start: ' + await page.evaluate(() => document.getElementById('msg').textContent));
  await page.waitForTimeout(400);
}
const save = (name, url) => { const f = path.join(out, name); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f); return f; };
try {
  if (has('shots')) {
    await open();
    for (const p of val('poses', '1,2,3,4,5,6,7').split(',').map(Number)) save(`${val('prefix', 'pose')}-${p}.png`, await page.evaluate(([p, w, h]) => CH.shot({ pose: p, w, h, t: 24 }), [p, W, H]));
  }
  if (has('sheet')) { // all six viewpoints on one sheet, for a quick look
    await open();
    const url = await page.evaluate(async () => {
      const cw = 800, ch = 450, c = document.createElement('canvas'); c.width = cw * 2; c.height = ch * 3; const g = c.getContext('2d');
      for (let i = 0; i < 6; i++) { const im = new Image(); im.src = CH.shot({ pose: i + 1, w: 1280, h: 720, t: 24, type: 'image/jpeg', q: .9 }); await im.decode(); g.drawImage(im, (i % 2) * cw, Math.floor(i / 2) * ch, cw, ch); }
      return c.toDataURL('image/jpeg', .88);
    });
    save(val('name', 'sheet') + '.jpg', url);
  }
  if (has('one')) {
    await open(); const c = val('one').split(',').map(Number);
    save(val('name', 'one') + '.png', await page.evaluate(([c, w, h]) => CH.shot({ cam: { x: c[0], y: c[1], z: c[2], yaw: c[3], pitch: c[4], fov: c[5] || 1.1 }, w, h, t: 24 }), [c, W, H]));
  }
  if (has('at')) {
    await open();
    for (const u of val('at').split(',').map(Number)) save(`tour-${u}.png`, await page.evaluate(([u, w, h]) => CH.shot({ tour: u, t: 24 + u, w, h }), [u, W, H]));
  }
  if (has('live')) {
    await open(); await page.evaluate(() => { CH.hideMenu(); CH.resume(); }); await page.waitForTimeout(500);
    await page.keyboard.press('t'); const seen = new Set();
    for (let n = 0; n < 2000; n++) {
      await page.waitForTimeout(250); const s = await page.evaluate(() => CH.state);
      if (s.tour < 0) break;
      if (s.feature && s.featureW > .9 && !seen.has(s.feature)) { seen.add(s.feature); console.log(`${s.tour.toFixed(1)} s  ${s.feature}`); await page.screenshot({ path: path.join(out, `live-${seen.size}.png`) }); }
    }
    console.log(`named ${seen.size} bots`);
  }
  if (has('strip')) {
    await open();
    const url = await page.evaluate(async () => {
      const n = 10, cw = 640, ch = 360, c = document.createElement('canvas'); c.width = cw * 5; c.height = ch * 2; const g = c.getContext('2d');
      for (let i = 0; i < n; i++) { const u = i / (n - 1) * (CH.tourLen - .1), im = new Image(); im.src = CH.shot({ tour: u, t: 24 + u, w: 960, h: 540, type: 'image/jpeg', q: .9 }); await im.decode(); g.drawImage(im, (i % 5) * cw, Math.floor(i / 5) * ch, cw, ch); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect((i % 5) * cw + 8, Math.floor(i / 5) * ch + 8, 64, 24); g.fillStyle = '#fff'; g.font = '15px system-ui'; g.fillText(u.toFixed(1) + ' s', (i % 5) * cw + 16, Math.floor(i / 5) * ch + 26); }
      return c.toDataURL('image/jpeg', .9);
    });
    save('tour-strip.jpg', url);
  }
  if (has('bench')) {
    await open(`?w=${W}&h=${H}`);
    await page.evaluate(() => { CH.hideMenu(); CH.resume(); });
    await page.waitForTimeout(3000); // warm up
    const bliz = has('bliz'), r = await page.evaluate(b => CH.bench(CH.tourLen, b), bliz);
    const info = await page.evaluate(async () => { const a = await navigator.gpu.requestAdapter(); return a.info ? `${a.info.vendor} ${a.info.architecture} ${a.info.device} ${a.info.description}`.trim() : 'unknown'; });
    const res = { when: new Date().toISOString(), adapter: info, resolution: `${r.w}x${r.h}`, tourSeconds: await page.evaluate(() => CH.tourLen), blizzard: bliz, ...r, targets: { gpuAvgMs: 11, frameMaxMs: 16.7 } };
    fs.writeFileSync(path.join(out, bliz ? 'perf-blizzard.json' : 'perf.json'), JSON.stringify(res, null, 2) + '\n'); console.log(JSON.stringify(res, null, 2));
  }
  if (has('alloc')) {
    await open(`?w=${W}&h=${H}`);
    await page.evaluate(() => { CH.hideMenu(); CH.resume(); });
    await page.waitForTimeout(3000);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    const r = await page.evaluate(() => new Promise(res => {
      const s = [], t0 = performance.now(); CH.tourAt(0); const p = CH.bench();
      const iv = setInterval(() => s.push([performance.now() - t0, performance.memory.usedJSHeapSize]), 50);
      p.then(() => { clearInterval(iv); res(s); });
    }));
    const prof = await cdp.send('HeapProfiler.stopSampling');
    const sites = new Map(); const walk = (n, stack) => { const fr = n.callFrame, name = `${fr.functionName || '(anon)'} ${fr.url ? path.basename(fr.url) : ''}:${fr.lineNumber + 1}:${fr.columnNumber + 1}`; if (n.selfSize) sites.set(name, (sites.get(name) || 0) + n.selfSize); (n.children || []).forEach(c => walk(c)); }; walk(prof.profile.head);
    let gcs = 0, grow = 0; for (let i = 1; i < r.length; i++) { const d = r[i][1] - r[i - 1][1]; if (d < -65536) gcs++; else if (d > 0) grow += d; }
    const secs = (r[r.length - 1][0] - r[0][0]) / 1000;
    const res = { seconds: +secs.toFixed(1), heapStartMB: +(r[0][1] / 1048576).toFixed(2), heapEndMB: +(r[r.length - 1][1] / 1048576).toFixed(2), heapGrowthKBperSec: +(grow / 1024 / secs).toFixed(1), collectionsSeen: gcs, topAllocationSites: [...sites].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => ({ site: k, KB: +(v / 1024).toFixed(1) })) };
    fs.writeFileSync(path.join(out, 'alloc.json'), JSON.stringify(res, null, 2) + '\n'); console.log(JSON.stringify(res, null, 2));
  }
  if (has('controls')) {
    await open();
    const st = () => page.evaluate(() => ({ ...CH.state, cam: { ...CH.cam }, hud: !document.getElementById('hud').hidden, menu: !document.getElementById('menu').hidden }));
    const checks = []; const ok = (name, pass, detail = '') => { checks.push({ control: name, pass: !!pass, detail }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail ? ' (' + detail + ')' : '')); };
    await page.click('#start'); await page.waitForTimeout(300);
    let s = await st(); ok('Start button closes the menu', !s.menu);
    for (let i = 1; i <= 6; i++) { await page.keyboard.press('Digit' + i); await page.waitForTimeout(120); const r = await page.evaluate(i => { const p = CH.pose(i - 1), c = CH.cam; return [Math.abs(p.x - c.x) < 1e-3 && Math.abs(p.z - c.z) < 1e-3, p.name]; }, i); ok(i + ': viewpoint', r[0], r[1]); }
    await page.keyboard.press('Digit1'); await page.waitForTimeout(100);
    const mv = async (key, ms = 500, shift = false) => { const a = await st(); if (shift) await page.keyboard.down('Shift'); await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); if (shift) await page.keyboard.up('Shift'); const b = await st(); return [a.cam, b.cam]; };
    let [a, b] = await mv('ArrowUp'); const dW = Math.hypot(b.x - a.x, b.z - a.z); ok('Up arrow moves forward', dW > .5 && b.z < a.z, `${dW.toFixed(2)} m`);
    [a, b] = await mv('ArrowDown'); ok('Down arrow moves back', b.z > a.z + .5);
    [a, b] = await mv('ArrowLeft'); ok('Left arrow moves left', b.x < a.x - .5);
    [a, b] = await mv('ArrowRight'); ok('Right arrow moves right', b.x > a.x + .5);
    [a, b] = await mv('KeyE'); ok('E moves up', b.y > a.y + .5);
    [a, b] = await mv('KeyQ'); ok('Q moves down', b.y < a.y - .5);
    [a, b] = await mv('ArrowUp', 500, true); const dF = Math.hypot(b.x - a.x, b.z - a.z); ok('Shift moves fast', dF > dW * 2, `${dF.toFixed(2)} m vs ${dW.toFixed(2)} m`);
    await page.keyboard.press('Digit1'); await page.waitForTimeout(100);
    ok('Shared navigation (scene-nav.js)', await page.evaluate(() => !!window.SceneNav));
    const turned = (a, b) => Math.hypot(b.x - a.x, b.z - a.z) < .01;
    [a, b] = await mv('KeyD'); ok('D turns right in place', b.yaw > a.yaw + .3 && turned(a, b), `yaw ${a.yaw.toFixed(2)} → ${b.yaw.toFixed(2)}`);
    [a, b] = await mv('KeyA'); ok('A turns left', b.yaw < a.yaw - .3);
    [a, b] = await mv('KeyW'); ok('W tilts up', b.pitch > a.pitch + .2, `pitch ${a.pitch.toFixed(2)} → ${b.pitch.toFixed(2)}`);
    [a, b] = await mv('KeyS'); ok('S tilts down', b.pitch < a.pitch - .2);
    [a, b] = await mv('KeyD', 500, true); ok('Shift turns faster', b.yaw - a.yaw > .8, `${(b.yaw - a.yaw).toFixed(2)} rad in 0.5 s`);
    await page.keyboard.press('Digit1'); await page.waitForTimeout(100);
    await page.keyboard.press('KeyZ'); await page.waitForTimeout(100);
    [a, b] = await mv('ArrowRight'); const swappedTurn = b.yaw > a.yaw + .3 && turned(a, b);
    [a, b] = await mv('KeyW'); ok('Z swaps them: the arrows turn and W A S D move', swappedTurn && Math.hypot(b.x - a.x, b.z - a.z) > .5, await page.evaluate(() => 'kept: ' + localStorage.getItem('goals-keys')));
    await page.keyboard.press('KeyZ'); await page.waitForTimeout(100);
    [a, b] = await mv('ArrowUp'); ok('Z again swaps them back', Math.hypot(b.x - a.x, b.z - a.z) > .5);
    await page.keyboard.down('KeyZ'); await page.waitForTimeout(400); [a, b] = await mv('ArrowRight'); await page.keyboard.up('KeyZ'); await page.waitForTimeout(100);
    const heldTurn = b.yaw > a.yaw + .3 && turned(a, b); [a, b] = await mv('ArrowRight');
    ok('Z held swaps them only while held', heldTurn && b.x > a.x + .5);
    await page.keyboard.press('Digit1'); await page.waitForTimeout(100);
    const box = await page.locator('#c').boundingBox(); await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(300);
    s = await st(); const y0 = s.cam.yaw; await page.mouse.move(box.x + box.width / 2 + 200, box.y + box.height / 2, { steps: 5 }); await page.waitForTimeout(200); s = await st();
    if (!s.pointer) { await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 400, box.y + box.height / 2, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(150); s = await st(); }
    ok('Mouse look', Math.abs(s.cam.yaw - y0) > .05, `${s.pointer ? 'pointer lock' : 'drag (pointer lock refused by the automated browser)'}, yaw ${y0.toFixed(2)} → ${s.cam.yaw.toFixed(2)}`);
    await page.keyboard.press('KeyT'); await page.waitForTimeout(400); s = await st(); ok('T starts the tour', s.tour > 0, `tour ${s.tour.toFixed(2)} s`);
    await page.keyboard.press('KeyT'); await page.waitForTimeout(100); s = await st(); ok('T again stops it', s.tour < 0);
    const m0 = (await st()).sound; await page.keyboard.press('KeyM'); s = await st(); ok('M mutes', s.sound !== m0); await page.keyboard.press('KeyM');
    await page.keyboard.press('KeyH'); await page.waitForTimeout(400); s = await st(); ok('H shows stats', s.hud, await page.evaluate(() => document.getElementById('hud').textContent.split('\n')[0]));
    await page.keyboard.press('KeyH'); s = await st(); ok('H hides stats', !s.hud);
    await page.evaluate(() => document.exitPointerLock()); await page.waitForTimeout(300); s = await st();
    if (!s.menu) { await page.keyboard.press('Escape'); await page.waitForTimeout(200); s = await st(); }
    ok('Esc opens the menu', s.menu);
    const y1 = (await st()).cam.yaw, ids = [];
    for (const k of ['ArrowRight', 'ArrowRight', 'ArrowLeft']) { await page.keyboard.press(k); ids.push(await page.evaluate(() => document.activeElement.id || document.activeElement.textContent)); }
    s = await st(); ok('In the menu, Left and Right step through its buttons', ids[0] === 'start' && ids[1] === 'tourB' && ids[2] === 'start' && s.cam.yaw === y1, ids.join(' → '));
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); s = await st(); ok('Esc again closes it', !s.menu);
    // touch: one finger looks, two fingers move, on-screen buttons
    const tctx = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 720 } }), tp = await tctx.newPage(); tp.on('pageerror', e => { errors++; console.log('[touch page error] ' + e); });
    await tp.goto(base); await tp.waitForFunction(() => window.CH, null, { timeout: 90000 }); await tp.evaluate(() => CH.hideMenu()); await tp.waitForTimeout(300);
    const cdp = await tctx.newCDPSession(tp); const st2 = () => tp.evaluate(() => ({ ...CH.state, cam: { ...CH.cam } }));
    const cx = 640, cy = 360;
    const touch = async (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p, i) => ({ x: p[0], y: p[1], id: i })) });
    s = await st2(); const ty = s.cam.yaw;
    await touch('touchStart', [[cx, cy]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[cx + i * 20, cy]]); await touch('touchEnd', []);
    s = await st2(); ok('Touch: one finger looks', Math.abs(s.cam.yaw - ty) > .05, `yaw ${ty.toFixed(2)} → ${s.cam.yaw.toFixed(2)}`);
    const p0 = { ...s.cam }; await touch('touchStart', [[cx - 40, cy], [cx + 40, cy]]); for (let i = 1; i <= 6; i++) { await touch('touchMove', [[cx - 40, cy - i * 12], [cx + 40, cy - i * 12]]); await tp.waitForTimeout(60); } await tp.waitForTimeout(300); await touch('touchEnd', []);
    s = await st2(); ok('Touch: two fingers move', Math.hypot(s.cam.x - p0.x, s.cam.z - p0.z) > .3, `${Math.hypot(s.cam.x - p0.x, s.cam.z - p0.z).toFixed(2)} m`);
    ok('On-screen buttons shown on touch screens', await tp.evaluate(() => getComputedStyle(document.getElementById('tb')).display === 'flex'));
    await tp.evaluate(() => document.querySelector('#tb [data-pose="3"]').click()); s = await st2(); const p3 = await tp.evaluate(() => CH.pose(2)); ok('On-screen viewpoint buttons', Math.abs(s.cam.x - p3.x) < .01 && Math.abs(s.cam.z - p3.z) < .01, p3.name);
    await tp.evaluate(() => document.getElementById('tbT').click()); await tp.waitForTimeout(200); s = await st2(); ok('On-screen tour button', s.tour > 0);
    const res = { when: new Date().toISOString(), passed: checks.filter(c => c.pass).length, total: checks.length, pageErrors: errors, checks };
    fs.writeFileSync(path.join(out, 'controls.json'), JSON.stringify(res, null, 2) + '\n');
  }
} finally { console.log('page errors: ' + errors); await browser.close(); server.close(); }
