// The page: controls, viewpoints, the tour and the Blizzard run, the menu and stats, light flicker, and the bench hooks.
const ENV = {
  sun: [-.999, .012, .03], sunc: [.7, .45, .34, 1.5], top: [.006, .018, .06, 1], hor: [.05, .075, .12, 0], fog: [.026, .028, .056, .0016],
  moon: [.42, .5, -.76, .22], zone: [ZONE.future, 3, 1, .6], gr: [.2, .18, .4, 1],
};
{ const s = ENV.sun, l = hypot(s[0], s[1], s[2]); s[0] /= l; s[1] /= l; s[2] /= l; const m = ENV.moon, k = hypot(m[0], m[1], m[2]); m[0] /= k; m[1] /= k; m[2] /= k; }
const POSES = [
  { name: 'Across 5th Street', x: 8, y: 5.4, z: 44.8, yaw: -.12, pitch: -.1, fov: 1.1 },
  { name: 'Into the afterglow', x: 18.5, y: 1.9, z: 27.6, yaw: -PI / 2 + .02, pitch: .045, fov: 1.0 },
  { name: 'The great tree', x: 6.6, y: 1.6, z: 19.6, yaw: -.25, pitch: .2, fov: 1.15 },
  { name: 'Centergy One lobby', x: -9.6, y: 1.75, z: -26.2, yaw: .97, pitch: -.02, fov: 1.15 }, // in its southwest corner, past the desk to the elevators and the tree
  { name: 'Christmas Present', x: 4, y: 1.75, z: 46.2, yaw: PI + .35, pitch: -.02, fov: 1.05 },
  { name: 'Three Spirits from above', x: 62, y: 52, z: 38, yaw: -1.13, pitch: -.6, fov: 1.05 },
  { name: 'Aerial', x: 0, y: 140, z: 70, yaw: .055, pitch: -1.095, fov: 1 }, // high over the square, nearly straight down
];
// The tour: keys of time, position, and either a yaw and pitch or a point to look at. It sweeps in over 5th Street,
// slows as it nears the great tree, goes round it just outside the lowest boughs (they droop to about 1 m at 4.6 m out)
// looking in at the presents, passes in through the Centergy One west door, round the lobby and out the east door,
// returns down the west side of the square and crosses 5th Street, where it pivots to face the square. Its length is
// the last key's time.
const TREE_LANE = 6.15;
const TOUR = (() => {
  const K = [[0, 30, 24, 37, -1.3, -.42], [4, 14, 20, 42, -.2, -.5], [8.5, -4, 6, 20, [0, 5, -2]], [12.5, -6, 2, 7.5, [0, 3, -2]]];
  for (let i = 0; i <= 6; i++) { // south, east, north round the tree, looking ahead and in toward the trunk
    const f = (105 - i * 27.5) * PI / 180, c = cos(f), s = sin(f), x = TREE.x + c * TREE_LANE, z = TREE.z + s * TREE_LANE;
    K.push([15 + i * 1.6, x, i === 2 ? 1.6 : 1.4, z, [x + (s * .7 - c * .72) * 10, 1.9, z + (-c * .7 - s * .72) * 10]]);
  }
  K.push([29, -2.6, 1.75, -18, [-2.75, 1.5, -30]], [32.2, -2.75, 1.75, -26.8, [0, 1.6, -37]], [35, .2, 1.75, -32, [5, 1.4, -37]],
    [37.8, 2.75, 1.75, -26.8, [2.75, 1.5, -10]], [40.6, 2.9, 1.8, -19.5, [-6, 1.2, -12]], [44.5, -6.5, 1.9, -12.5, [-8.4, 1.6, 4]],
    [49, -8.4, 1.9, 3, [-6, 1.6, 18]], [53.9, -3.5, 2, 17, [8, 1.6, 30]], [58.4, 7.5, 2.1, 28, [14, 1.5, 38]], [63.4, 8, 2.2, 40, [0, 6, -2]]);
  const T = K.map(k => { if (k.length === 6) return k; const [t, x, y, z, L] = k, dx = L[0] - x, dy = L[1] - y, dz = L[2] - z; return [t, x, y, z, atan2(dx, -dz), atan2(dy, hypot(dx, dz))]; });
  for (let i = 1; i < T.length; i++) T[i][4] -= Math.round((T[i][4] - T[i - 1][4]) / (2 * PI)) * 2 * PI; // each turn the short way
  return T;
})();
const TOUR_LEN = TOUR[TOUR.length - 1][0];
// T and the menu's Tour button start from wherever the camera is: the first seconds ease from there onto the path.
const TOUR_BLEND = 4;
// T starts at the key just before the tree, gliding there from the current view (a second for every 5 m, 2.5 to 8 s):
// it heads toward the tree instead of first sweeping up over 5th Street. The Blizzard run starts at the beginning.
const TOUR_T0 = TOUR[3][0];
const cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 1.1 };
// A spline through the keys in time: the speed carries smoothly through each key, and the camera eases to a stop at
// the last one.
function tourAt(u) {
  u = clamp(u, 0, TOUR_LEN - 1e-4); let i = 0; while (i < TOUR.length - 2 && TOUR[i + 1][0] <= u) i++;
  const a = TOUR[max(0, i - 1)], b = TOUR[i], c = TOUR[i + 1], d = TOUR[min(TOUR.length - 1, i + 2)], h = c[0] - b[0], s = (u - b[0]) / h;
  const s2 = s * s, s3 = s2 * s, h00 = 2 * s3 - 3 * s2 + 1, h10 = (s3 - 2 * s2 + s) * h, h01 = 3 * s2 - 2 * s3, h11 = (s3 - s2) * h, end = d === c;
  const cr = k => h00 * b[k] + h10 * (c[k] - a[k]) / (c[0] - a[0]) + h01 * c[k] + (end ? 0 : h11 * (d[k] - b[k]) / (d[0] - b[0]));
  cam.x = cr(1); cam.y = cr(2); cam.z = cr(3); cam.yaw = cr(4); cam.pitch = cr(5); cam.fov = 1.1;
}
// Bots the tour turns toward and lights softly as it passes: [from, to, name (for the bench log), DYN.at key, reach in
// metres]. Each counts only while its bot is within reach (they roam), easing in and out over about a second.
const FEATS = [[16, 20.5, 'penguins', 'pen', 11], [20.5, 25, 'fox', 'fox', 8], [30.5, 36, 'battery courier', 'lob', 14],
  [38.5, 42.5, 'hummingbird', 'hum', 9], [42.5, 47, 'beetle', 'beetle', 10], [47, 51, 'otter', 'otter', 10], [51, 56, 'reindeer', 'rein', 16], [56, 61.5, 'polar bear', 'bear', 18]];
const HL = { w: 0, i: -1, x: 0, y: 0, z: 0 };
function feature(u, dt) {
  let tg = 0, q = null, i = -1;
  if (u >= 0) for (let k = 0; k < FEATS.length; k++) {
    const f = FEATS[k]; if (u < f[0] || u > f[1]) continue;
    const p = DYN.at[f[3]]; if (p.hide || hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z) > f[4]) continue;
    tg = clamp(min(u - f[0], f[1] - u) / 1.2, 0, 1); q = p; i = k; break;
  }
  if (q) { if (HL.w < .02 || HL.i !== i) { HL.x = q.x; HL.y = q.y; HL.z = q.z; } else { const k = min(1, dt * 5); HL.x += (q.x - HL.x) * k; HL.y += (q.y - HL.y) * k; HL.z += (q.z - HL.z) * k; } }
  if (q && HL.i !== i && HL.w > .05) tg = 0; // ease off one bot before turning to the next
  else if (q) HL.i = i;
  HL.w = clamp(HL.w + clamp(tg - HL.w, -dt * 1.5, dt * 1.5), 0, 1);
  if (HL.w > 0 && u >= 0) {
    const dx = HL.x - cam.x, dy = HL.y - cam.y, dz = HL.z - cam.z, k = HL.w * HL.w * (3 - 2 * HL.w) * .7;
    let dyaw = atan2(dx, -dz) - cam.yaw; dyaw -= Math.round(dyaw / (2 * PI)) * 2 * PI;
    cam.yaw += dyaw * k; cam.pitch += (atan2(dy, hypot(dx, dz)) - cam.pitch) * k;
  }
}
// The played tour: the path, eased in from the viewpoint where it was started (S.from) over its first f.tb seconds.
// Yaw turns the short way round. No allocations per frame: S.from is filled once when the tour starts.
function tourStep(u) {
  tourAt(u);
  const f = S.from; if (!f.on) return;
  const e = u - f.u0; if (e >= f.tb) { f.on = false; return; }
  const t = e / f.tb, k = t * t * (3 - 2 * t);
  let dy = cam.yaw - f.yaw; dy -= Math.round(dy / (2 * PI)) * 2 * PI;
  cam.x = f.x + (cam.x - f.x) * k; cam.y = f.y + (cam.y - f.y) * k; cam.z = f.z + (cam.z - f.z) * k;
  cam.pitch = f.pitch + (cam.pitch - f.pitch) * k; cam.fov = f.fov + (cam.fov - f.fov) * k; cam.yaw = f.yaw + dy * k;
}
function startTour(u0 = 0) {
  const f = S.from, k = TOUR[3]; f.x = cam.x; f.y = cam.y; f.z = cam.z; f.yaw = cam.yaw; f.pitch = cam.pitch; f.fov = cam.fov; f.on = true;
  f.u0 = u0; f.tb = u0 ? clamp(hypot(cam.x - k[1], cam.y - k[2], cam.z - k[3]) / 5, 2.5, 8) : TOUR_BLEND; S.tour = u0; if (S.menu) hideMenu();
}
// Blizzard: another tour while two feet (0.61 m) of snow builds up; the wind-driven flakes and the white-out haze
// ease in and out, and the snow stays when the tour ends (press B again for a fresh fall).
const SNOW_D = .61, FOG0 = ENV.fog.slice(), FOGB = [.085, .09, .118, .02];
function setBliz(k) { ENV.bliz = k; for (let i = 0; i < 4; i++) ENV.fog[i] = FOG0[i] + (FOGB[i] - FOG0[i]) * k; }
function startBlizzard() { ENV.snowD = 0; S.bliz.on = true; startTour(0); }
function blizStep(dt) {
  const b = S.bliz; if (b.on) { if (S.tour < 0) b.on = false; else ENV.snowD = SNOW_D * smooth(.5, TOUR_LEN - 2, S.tour); }
  const g = b.on ? 1 : 0; if (b.k !== g) { b.k = clamp(b.k + (g - b.k) * min(1, dt * (b.on ? .9 : .4)), 0, 1); if (abs(b.k - g) < .002) b.k = g; setBliz(b.k); }
}
const setPose = i => { const p = POSES[i]; zoomFov = 0; cam.x = p.x; cam.y = p.y; cam.z = p.z; cam.yaw = p.yaw; cam.pitch = p.pitch; cam.fov = p.fov; };
// ---- state ----
const S = { t: 0, tour: -1, menu: true, started: false, stats: false, keys: new Set(), frozen: false, last: 0, fps: 0, ms: 0, frames: 0, acc: 0, bench: null, bliz: { on: false, k: 0 }, from: { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 1.1, u0: 0, tb: 4 } };
let GPU, LB0, LK, LM, DS, DSP, NI = 0;
const $ = id => document.getElementById(id);
async function main() {
  const cv = $('c'), msg = $('msg');
  GPU = await makeRenderer(cv, msg); if (!GPU) { $('menu').hidden = true; return; }
  setupBots(); const W0 = buildWorld(); LB0 = GPU.setStatic(W0).slice(); LK = W0.kinds; LM = new Float32Array(LB0.length);
  NI = W0.shapes.reduce((s, a) => s + a.length / 16, 0) + W0.glass.reduce((s, a) => s + a.length / 16, 0);
  DS = sink(GPU.DCAP, true); DSP = { f: new Float32Array(GPU.SDCAP * 8), n: 0 };
  const q = new URLSearchParams(location.search);
  setPose(0); resize(); addEventListener('resize', resize);
  wireInput(cv); requestAnimationFrame(loop);
  window.CH = API; document.body.classList.add('ready');
  if (q.has('pose')) { setPose(+q.get('pose') - 1); hideMenu(); }
}
function resize() {
  const q = new URLSearchParams(location.search), dpr = min(2, devicePixelRatio || 1);
  GPU.size(+q.get('w') || innerWidth * dpr, +q.get('h') || innerHeight * dpr);
}
// ---- per-frame ----
const FR = { db: null, dn: null, ds: null, dsn: 0, dl: null, dln: 0, lights: null };
function renderFrame(t) {
  const sk = SK, sp = SP; SK = DS; SP = DSP; DS.n[0] = DS.n[1] = DS.n[2] = 0; DSP.n = 0;
  drawBots(t);
  if (HL.w > .01) dlight(HL.x, HL.y + 2.2, HL.z, 6, C.warm2, 3.5 * HL.w); // the featured bot, lit softly
  SK = sk; SP = sp;
  // gas flames flicker, candles flicker more, smart LED streetlights brighten as bots or cars pass
  for (let i = 0, n = LK.length; i < n; i++) {
    const o = i * 8; let m = 1; const k = LK[i];
    if (k === 1) m = 1 + .07 * sin(t * 13 + i * 1.7) + .05 * sin(t * 31 + i * 3.1);
    else if (k === 3) m = 1 + .14 * sin(t * 9 + i) + .08 * sin(t * 23 + i * 2.3);
    else if (k === 2) { let pr = 0; const x = LB0[o], z = LB0[o + 2]; for (let j = 0; j < DYN.mn; j++) { const d = hypot(DYN.movers[j * 2] - x, DYN.movers[j * 2 + 1] - z); pr = max(pr, 1 - clamp((d - 4) / 16, 0, 1)); } m = .5 + .7 * pr; }
    LM[o] = LB0[o]; LM[o + 1] = LB0[o + 1]; LM[o + 2] = LB0[o + 2]; LM[o + 3] = LB0[o + 3]; LM[o + 4] = LB0[o + 4]; LM[o + 5] = LB0[o + 5]; LM[o + 6] = LB0[o + 6]; LM[o + 7] = LB0[o + 7] * m;
  }
  let ind = 0; if (cam.y < 6) for (let i = 0; i < ROOMS.length; i++) { const r = ROOMS[i]; if (cam.x > r[0] && cam.x < r[1] && cam.z > r[2] && cam.z < r[3]) { ind = 1; break; } } if (cam.y < -1.2) ind = 1; ENV.indoor = ind;
  FR.db = DS.f[0]; FR.dn = DS.n; FR.ds = DSP.f; FR.dsn = DSP.n; FR.dl = DYN.lights; FR.dln = DYN.ln; FR.lights = LM;
  GPU.render(cam, ENV, t, FR);
}
// The fallback's movement, without scene-nav.js (see wireInput): the arrow keys, Q and E, and W A S D to turn and tilt
function move(dt) {
  if (S.menu) return;
  const k = S.keys, fast = k.has('ShiftLeft') || k.has('ShiftRight'), sp = (fast ? 14 : 4) * dt;
  let f = (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0), s = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0), u = (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0);
  const yaw = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0), tilt = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0);
  f += TOUCH.f; s += TOUCH.s;
  if (yaw || tilt) { const t = dt * (fast ? 2 : 1); cam.yaw += yaw * t; cam.pitch = clamp(cam.pitch + tilt * .7 * t, -1.45, 1.45); if (S.tour >= 0) S.tour = -1; }
  if (f || s || u) { if (S.tour >= 0) S.tour = -1; const cy = cos(cam.yaw), sy = sin(cam.yaw); cam.x += (sy * f + cy * s) * sp; cam.z += (-cy * f + sy * s) * sp; cam.y += u * sp; limit(cam); }
}
const limit = c => { c.y = clamp(c.y, .5, 220); };
function loop(now) {
  requestAnimationFrame(loop);
  const dt = S.last ? min(.1, (now - S.last) / 1000) : 1 / 60; S.last = now;
  if (S.frozen) return;
  S.t += dt;
  if (S.tour >= 0) { S.tour += dt; if (S.tour >= TOUR_LEN) { S.tour = -1; } else tourStep(S.tour); } else if (NAV) NAV.step(dt); else move(dt);
  feature(S.tour, dt);
  blizStep(dt);
  if (S.menu && !S.started) { cam.yaw = POSES[0].yaw + sin(S.t * .05) * .08; }
  const c0 = performance.now(); renderFrame(S.t); const cpu = performance.now() - c0;
  stepAudio(cam, DYN.bear, botNear());
  if (S.bench) S.bench.push(dt * 1000, cpu);
  S.frames++; S.acc += dt; if (S.acc > .25) { S.fps = S.frames / S.acc; S.ms = S.acc / S.frames * 1000; S.frames = 0; S.acc = 0; if (S.stats) stats(cpu); }
}
function botNear() { let d = 99; for (let j = 0; j < DYN.mn; j++) d = min(d, hypot(DYN.movers[j * 2] - cam.x, DYN.movers[j * 2 + 1] - cam.z)); return d; }
function stats(cpu) {
  const mem = performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(1) + ' MB' : 'n/a';
  $('hud').textContent = `${S.fps.toFixed(0)} fps · frame ${S.ms.toFixed(2)} ms · CPU ${cpu.toFixed(2)} ms · GPU ${GPU.ts ? GPU.gpuMs.toFixed(2) + ' ms' : 'n/a'}\n${GPU.W}×${GPU.H} · ${GPU.draws} draws · ${NI + DS.n[0] + DS.n[1] + DS.n[2]} instances · ${LK.length} lights · heap ${mem}`;
}
// ---- input ----
// The navigation is the shared project/goals/world/scene-nav.js (window.SceneNav) when the page could load it: the arrow keys
// to move, Q and E, Shift, W A S D to turn and tilt, Z to swap the arrows and W A S D (held, only while it's held), Left and
// Right through the menu's buttons while it shows, a click for mouse look and another to leave it, dragging, the wheel to
// zoom in mouse look, a double-click to stop all motion, and touch. Without it (the page opened from a file), the fallback
// below has the same keys without Z, the mouse and touch.
const TOUCH = { f: 0, s: 0, pts: new Map() };
let NAV = null, zoomFov = 0;
const KEYS = {
  Escape: () => { if (!document.pointerLockElement) { if (S.menu && S.started) hideMenu(); else showMenu(); } },
  KeyT: () => toggleTour(), KeyB: () => startBlizzard(), KeyM: () => setSound(!AU.on), KeyH: () => setStats(!S.stats),
};
for (let i = 1; i <= POSES.length; i++) KEYS['Digit' + i] = () => { setPose(i - 1); S.tour = -1; if (S.menu) hideMenu(); };
function wireInput(cv) {
  if (window.SceneNav) {
    // A click that ends mouse look doesn't open the menu; Esc (which the browser keeps) does
    cv.addEventListener('click', () => { if (document.pointerLockElement === cv) S.menuNoShow = true; }, true);
    NAV = SceneNav.start({ canvas: cv, cam, speed: 4, fast: 3.5, limit, paused: () => S.menu, keys: KEYS,
      moved: () => { if (S.tour >= 0) S.tour = -1; },
      zoom: k => { if (!zoomFov) zoomFov = cam.fov; cam.fov = 2 * Math.atan(Math.tan(zoomFov / 2) / k); if (k === 1) zoomFov = 0; },
      unlocked: () => { if (S.started && !S.frozen && !S.menuNoShow) showMenu(); S.menuNoShow = false; } });
  }
  else wireFallback(cv);
  document.querySelectorAll('[data-pose]').forEach(b => b.addEventListener('click', () => { setPose(+b.dataset.pose - 1); S.tour = -1; hideMenu(); }));
  $('start').addEventListener('click', () => { hideMenu(); if (matchMedia('(pointer: fine)').matches) lockPointer(cv); });
  $('tourB').addEventListener('click', () => { S.bliz.on = false; startTour(TOUR_T0); }); $('blizB').addEventListener('click', startBlizzard);
  $('soundB').addEventListener('click', () => setSound(!AU.on));
  $('statsB').addEventListener('click', () => setStats(!S.stats));
  $('tbT').addEventListener('click', toggleTour); $('tbB').addEventListener('click', startBlizzard); $('tbM').addEventListener('click', showMenu);
}
function wireFallback(cv) {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^Arrow/.test(e.code)) e.preventDefault();
    if (KEYS[e.code]) { if (!e.repeat) KEYS[e.code](e); return; }
    if (!e.repeat) S.keys.add(e.code);
  });
  addEventListener('keyup', e => S.keys.delete(e.code));
  addEventListener('blur', () => S.keys.clear());
  cv.addEventListener('click', () => { if (!S.menu && !document.pointerLockElement && matchMedia('(pointer: fine)').matches) lockPointer(cv); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && S.started && !S.frozen && !S.menuNoShow) showMenu(); S.menuNoShow = false; });
  // mouse look: pointer lock when the browser allows it, otherwise drag with the left button
  cv.addEventListener('mousedown', e => { if (e.button === 0) S.drag = true; });
  addEventListener('mouseup', () => { S.drag = false; });
  addEventListener('mousemove', e => { if (document.pointerLockElement === cv || (S.drag && !S.menu)) look(e.movementX, e.movementY); });
  cv.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) TOUCH.pts.set(t.identifier, [t.clientX, t.clientY]); }, { passive: false });
  cv.addEventListener('touchmove', e => {
    e.preventDefault(); const n = TOUCH.pts.size; let dx = 0, dy = 0;
    for (const t of e.changedTouches) { const p = TOUCH.pts.get(t.identifier); if (!p) continue; dx += t.clientX - p[0]; dy += t.clientY - p[1]; p[0] = t.clientX; p[1] = t.clientY; }
    if (n === 1) look(dx * 1.6, dy * 1.6); else { TOUCH.f = clamp(-dy * .08, -1, 1); TOUCH.s = clamp(dx * .08, -1, 1); if (S.tour >= 0) S.tour = -1; }
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) TOUCH.pts.delete(t.identifier); if (TOUCH.pts.size < 2) { TOUCH.f = 0; TOUCH.s = 0; } };
  cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
}
function lockPointer(cv) { try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* drag to look instead */ } }
function look(dx, dy) { cam.yaw += dx * .0022; cam.pitch = clamp(cam.pitch - dy * .0022, -1.45, 1.45); if (S.tour >= 0) S.tour = -1; }
function toggleTour() { if (S.tour >= 0) S.tour = -1; else { S.bliz.on = false; startTour(TOUR_T0); } }
function setSound(on) { if (on !== AU.on) audioToggle(); if (on && !AU.started) audioStart(); $('soundB').textContent = 'Sound: ' + (AU.on ? 'on' : 'off'); }
function setStats(on) { S.stats = on; $('hud').hidden = !on; $('statsB').textContent = 'Stats: ' + (on ? 'on' : 'off'); GPU.wantGpu = on || !!S.bench; if (on) stats(0); }
function showMenu() { S.menu = true; $('menu').hidden = false; $('start').textContent = S.started ? 'Resume' : 'Start'; }
function hideMenu() { S.menu = false; $('menu').hidden = true; if (!S.started) { S.started = true; audioStart(); } }
// ---- bench and picture hooks ----
const API = {
  get cam() { return cam; }, get state() { return { t: S.t, tour: S.tour, menu: S.menu, stats: S.stats, sound: AU.on, started: S.started, pointer: !!document.pointerLockElement, gpu: GPU.ts, snow: ENV.snowD || 0, blizzard: ENV.bliz || 0, feature: HL.w > .05 && HL.i >= 0 ? FEATS[HL.i][2] : '', featureW: HL.w }; },
  poses: POSES.length, pose: i => POSES[i], setPose, tourAt, tourLen: TOUR_LEN, blizzard: startBlizzard,
  shot(o = {}) {
    S.frozen = true; if (o.w) GPU.size(o.w, o.h);
    if (o.snow !== undefined) ENV.snowD = o.snow; if (o.bliz !== undefined) setBliz(o.bliz);
    if (o.cam) Object.assign(cam, o.cam); else if (o.tour !== undefined) tourAt(o.tour); else if (o.pose) setPose(o.pose - 1);
    renderFrame(o.t ?? 24); return $('c').toDataURL(o.type || 'image/png', o.q);
  },
  resume() { S.frozen = false; resize(); },
  hideMenu, showMenu,
  // run the scripted tour and collect frame and GPU times
  bench(sec = TOUR_LEN, bliz = false) {
    return new Promise(res => {
      const N = 20000, ft = new Float32Array(N), ct = new Float32Array(N), gt = new Float32Array(N); let n = 0, g = 0;
      GPU.onGpu = d => { if (g < N) gt[g++] = d; }; S.bench = { push(f, c) { if (n < N) { ft[n] = f; ct[n++] = c; } } }; GPU.wantGpu = true;
      hideMenu(); S.frozen = false; S.from.on = false; S.bliz.on = bliz; if (bliz) ENV.snowD = 0; S.tour = 0; S.last = 0; const t0 = performance.now();
      const done = () => {
        if (performance.now() - t0 < sec * 1000 + 200) { setTimeout(done, 100); return; }
        S.bench = null; GPU.onGpu = null; GPU.wantGpu = S.stats;
        const st = (a, k) => { const s = Array.from(a.subarray(1, k)).sort((x, y) => x - y), m = s.reduce((x, y) => x + y, 0) / max(1, s.length); return { n: s.length, avg: +m.toFixed(3), p50: +(s[floor(s.length * .5)] || 0).toFixed(3), p99: +(s[floor(s.length * .99)] || 0).toFixed(3), max: +(s[s.length - 1] || 0).toFixed(3) }; };
        const over = Array.from(ft.subarray(1, n)).filter(v => v > 16.7).length;
        res({ frame: st(ft, n), cpu: st(ct, n), gpu: g ? st(gt, g) : null, framesOver16_7ms: over, w: GPU.W, h: GPU.H });
      };
      setTimeout(done, sec * 1000);
    });
  },
};
main();
