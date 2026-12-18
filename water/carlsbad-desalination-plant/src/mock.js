/* Mockup driver: builds the site with the shared WebGPU core and world builder, flat shaded, and lays a sketch of the
   Technical Layout's overlays over it. Each mockup page sets window.MOCK = {...} and loads this. */
(async () => {
  const C = window.MOCK, S = window.SITE, M = WORLD.M, hex = WORLD.hex;
  const L = Object.assign({}, C.L, { flat: true });
  const PAL = {
    plant: hex("#a9aba3"), yard: hex("#b8ad94"), sand: hex("#e2d3a8"), scrub: hex("#8c8a62"), scrub2: hex("#7c7a5a"), bed: hex("#2d4a48"), edge: hex("#3a3c36"),
    water: hex("#1f5a5c"), ocean: hex("#17505a"), land: hex("#6f6c55"), dec: 1,
  };
  if (C.light === "night") for (const k of ["plant", "yard", "sand", "scrub", "scrub2"]) PAL[k] = PAL[k].map((v) => v * 0.7);
  const canvas = document.getElementById("c");
  let g;
  try { g = await GPU.init(canvas, { samples: 4 }); } catch (e) { document.body.classList.add("e"); document.getElementById("note").textContent = "WebGPU isn't available in this browser."; return; }
  const G = WORLD.groundFn(S), mesh = WORLD.Mesh();
  WORLD.terrain(S, G, mesh, PAL);
  WORLD.water(S, mesh, PAL);
  // jetties: rock
  for (const j of S.jetties) WORLD.extrude(mesh, G, j, 2.6, hex("#6e6a62"), hex("#86817a"));
  // buildings: documented or estimated heights
  const H = { 501513128: 10.7, 1204979185: 9, 1308033480: 8, 1308033483: 6, 1308033481: 5, 501513141: 7.5, 1566880047: 5, 1566880048: 6, 1566880049: 5, 1308033476: 4.5 };
  const lift = new Set(C.lift || []);
  for (const [id, fp] of S.buildings) {
    const h = H[id] || 4, isPlant = WORLD.inPoly(S.boundary, fp[0][0], fp[0][1]);
    const wall = C.light === "night" ? hex("#5d6670") : hex(isPlant ? "#d9dcd6" : "#c4c0b4"), roof = hex(isPlant ? "#eef0ec" : "#b9b4a6");
    if (lift.has(id)) {
      const base = WORLD.extrude(mesh, G, fp, h * 0.35, wall, roof, 0);
      // racks of membrane vessels inside, in rows along the long axis
      let a = 0, L0 = 0; for (let i = 0; i < fp.length; i++) { const p = fp[i], q = fp[(i + 1) % fp.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > L0) { L0 = l; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
      let cx = 0, cz = 0; for (const p of fp) { cx += p[0]; cz += p[1]; } cx /= fp.length; cz /= fp.length;
      const ca = Math.cos(a), sa = Math.sin(a);
      for (let r = -3; r <= 3; r++) for (let k = -7; k <= 7; k++) {
        const u = k * 7, v = r * 5.5, x = cx * M + u * ca - v * sa, z = cz * M + u * sa + v * ca;
        mesh.box(x, base + 0.4, z, 2.8, 2.4, 1.2, a, hex(r % 2 ? "#2f86c9" : "#3a9ad8"), hex("#9fd2f2"));
      }
      // the roof, lifted above
      WORLD.extrude(mesh, G, fp, 0.01, wall, hex("#eef0ec"), h + 12);
    } else WORLD.extrude(mesh, G, fp, h, wall, roof);
  }
  // product water tanks (illustrative, on the deck seen in the aerial) and chemical tanks
  for (const [x, z] of [[102, 40], [110, 42], [116, 33]]) mesh.cyl(x * M, Math.max(G(x, z), 0.3) + 8, z * M, 3.2, 4, hex("#dfe3e0"), 12);
  // roads and rail
  const E = S.extents, inside = (p) => p[0] > E.west - 4 && p[0] < E.east + 4 && p[1] > E.north - 4 && p[1] < E.south + 4;
  const RC = { primary: "#3b3d40", primary_link: "#45474a", service: "#6a6a66", footway: "#bda98a", path: "#bda98a" };
  for (const r of S.roads) WORLD.strip(mesh, G, r.pts, r.w * M, hex(RC[r.cls]), r.cls === "primary" ? 0.2 : 0.14, inside);
  for (const r of S.rail) { WORLD.strip(mesh, G, r.pts, 4.2, hex("#5c4c3e"), 0.22, inside); WORLD.strip(mesh, G, r.pts, 1.6, hex("#9a9a9a"), 0.32, inside); }
  // markers for approximate parts (intake screens, pumps)
  for (let i = 0; i < 11; i++) mesh.box((-62 + i * 2) * M, 0.1, 9.5 * M, 1.6, 2.2, 0.8, 0, hex("#c9d3d8"));
  mesh.box(-36 * M, Math.max(G(-36, 16), 0.3), 16 * M, 8, 4, 5, 0.2, hex("#d0d4cf"));
  mesh.box(-64 * M, Math.max(G(-64, 13), 0.3), 13 * M, 5, 3, 4, 0.5, hex("#d0d4cf"));
  if (C.light === "night") for (const p of S.boundary) mesh.box(p[0] * M, Math.max(G(p[0], p[1]), 0.3), p[1] * M, 0.8, 7, 0.8, 0, hex("#ffd9a0"));
  const meshB = { buf: g.buffer(mesh.out()), count: mesh.count() };
  // flows
  const AMT = { sea: 104, filt: 100, drink: 50, brine: 50, dil: 195, out: 249 };
  const fls = FLOWS.map((f) => Object.assign({}, f));
  const rib = WORLD.flowRibbons(fls, G);
  const flowB = { buf: g.buffer(rib), count: rib.length / 10, hide: C.tech === false };
  const fs = C.flowScale || 1;
  fls.forEach((f, i) => { const a = AMT[f.id]; f.p = { half: (1.6 + Math.sqrt(a) * 0.3) * fs * (C.ortho ? 2.2 : 1), speed: 4 + a * 0.05, spacing: 9 + Math.sqrt(a), alpha: C.light === "day" ? 0.85 : 0.95, reveal: 1e5, len: f.len, col: hex(f.color), lift: 0, hi: (C.focus || []).includes(f.id) ? 1 : 0 }; if (C.only && !C.only.includes(f.id)) f.p.alpha = 0.12; g.setFlow(i, f.p); });
  // views
  const v1 = g.view(); let v2;
  const W = 480, Hh = 270;
  const persp = (cam, asp) => [GPU.mat.look(cam.eye, cam.at), GPU.mat.persp((cam.fov || 40) * Math.PI / 180, asp, 2, 6000), cam.eye];
  const ortho = (cam, asp) => { const s = cam.span || 420, c = cam.at; return [GPU.mat.look([c[0], 900, c[2] + 0.01], c, [0, 0, -1]), GPU.mat.ortho(-s * asp / 2, s * asp / 2, -s / 2, s / 2, 10, 2000), [c[0], 3000, c[2]]]; };
  const cams = [];
  if (C.split) { v1.rect = [0, 0, C.split, 1]; v2 = g.view(); v2.rect = [C.split, 0, 1 - C.split, 1]; cams.push([v1, C.cam, C.split * W / Hh], [v2, C.cam2, (1 - C.split) * W / Hh]); }
  else cams.push([v1, C.cam, W / Hh]);
  const dpr = Math.min(2, devicePixelRatio || 1);
  g.resize(Math.round(W * dpr), Math.round(Hh * dpr));
  // tags
  const tagBox = document.getElementById("tags"), tags = [], tmp = [0, 0, 0];
  for (const id of C.tags || []) {
    const p = PARTS.find((q) => q.id === id); if (!p) continue;
    const el = document.createElement("div"); el.className = "tag"; el.style.setProperty("--c", p.color); el.innerHTML = `<b>${p.name}</b>`;
    tagBox.appendChild(el); tags.push([p, el]);
  }
  const placeTags = () => {
    const [v, cam, asp] = cams[0]; const vw = (C.split || 1) * W;
    const placed = [];
    for (const [p, el] of tags) {
      const gx = p.tag[0], gz = p.tag[1], y = Math.max(G(gx, gz), 0.3) + p.tag[2];
      GPU.project(v.vp, gx * M, y, gz * M, vw, Hh, tmp);
      if (tmp[2] < 0 || tmp[0] < 0 || tmp[0] > vw) { el.hidden = true; continue; }
      let x = tmp[0], yy = tmp[1] - 14; const w = el.offsetWidth || 50;
      for (let k = 0; k < 6; k++) { const hit = placed.find((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 + 2 && Math.abs(q[1] - yy) < 9); if (!hit) break; yy = hit[1] - 10; }
      placed.push([x, yy, w]);
      el.hidden = false; el.style.transform = `translate(${x - w / 2}px, ${yy - 7}px)`; el.style.setProperty("--l", Math.max(0, tmp[1] - yy - 4) + "px");
    }
  };
  const shot = /shot/.test(location.search);
  let t0 = performance.now();
  function loop(now) {
    const t = (now - t0) / 1000 + (shot ? 20 : 0);
    for (const [v, cam, asp] of cams) { const [V, P, e] = cam.ortho ? ortho(cam, asp) : persp(cam, asp); g.setView(v, V, P, e, cam.ortho ? Object.assign({}, L, { fog: [0, 0, 0, 0], sun: [-0.3, 0.9, 0.3, 1] }) : L, t); }
    if (!shot) fls.forEach((f, i) => { f.p.reveal = Math.max(0, (t - 1.2 * (f.after.length ? 1 + f.after.length : 0)) * 80); g.setFlow(i, f.p); });
    g.frame([meshB], flowB, null, [0.05, 0.12, 0.14, 1]);
    placeTags();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  setTimeout(() => (document.body.dataset.ready = 1), 600);
})();
