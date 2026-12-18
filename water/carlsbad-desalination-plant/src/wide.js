/* The landscape around the mapped site, from OpenStreetMap and measured ground heights (data/wide.json, built by
   tools/prep-wide.mjs): a 7.2 x 6.4 km ground draped with a land-use map painted at load time (water, beaches, parks,
   woods, neighborhoods, roads), the ocean to the horizon, Agua Hedionda Lagoon's full length, bridges, about 2,800 buildings
   with heights and roofs from their tags or their type and size, trees continued from the site into the neighborhoods,
   and street lights along the main roads. Everything here is in meters, x east and z south. */
const WIDE_BUILD = (() => {
  const { M, hex, Mesh, earcut, inPoly } = WORLD;
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), restart = () => { seed = 11; };
  // ---- decode the compact streams
  function decode(D) {
    const [x0, z0, step, cols, rows] = D.ext, h = new Float32Array(cols * rows);
    let v = 0; for (let i = 0; i < D.dh.length; i++) { v += D.dh[i]; h[i] = v < 0 ? -2.4 : v / 2; }
    const lines = (s) => { const o = []; let qx = 0, qz = 0; for (let i = 0; i < s.length;) { const k = s[i++], n = s[i++]; let x = qx + s[i++], z = qz + s[i++]; qx = x; qz = z; const p = [[x, z]]; for (let j = 1; j < n; j++) { x += s[i++]; z += s[i++]; p.push([x, z]); } o.push([k, p]); } return o; };
    const blds = []; { let px = 0, pz = 0; const s = D.bld; for (let i = 0; i < s.length;) {
      const code = s[i++], h2 = s[i++], style = code >> 1;
      if (code & 1) { const x = px + s[i++], z = pz + s[i++], w = s[i++], d = s[i++], an = s[i++] * Math.PI / 180; px = x; pz = z; blds.push({ style, wall: h2 / 2, rect: [x, z, w, d, an] }); }
      else { let x = px + s[i++], z = pz + s[i++]; const n = s[i++]; px = x; pz = z; const f = [[x, z]]; for (let j = 1; j < n; j++) { x += s[i++]; z += s[i++]; f.push([x, z]); } blds.push({ style, wall: h2 / 2, f }); }
    } }
    const coast = []; for (let i = 0; i < D.coast.length; i += 2) coast.push([D.coast[i], D.coast[i + 1]]);
    return { x0, z0, step, cols, rows, h, polys: lines(D.polys).map(([k, p]) => [D.classes[k], p]), roads: lines(D.roads), bridges: lines(D.bridges), blds, coast };
  }
  // ---- the land-use map, painted on a canvas; and a coarse class map for placing trees
  const COL = { land: "#8a836a", res: "#8d897c", com: "#8b8a86", bare: "#9a8b70", farm: "#8c8a5a", flower: "#8c8a5a", scrub: "#7a7b54", grass: "#6c8c4a", golf: "#66984a", wood: "#4d633e", wet: "#5d6f4f", sand: "#d6c9a4", water: "#1c4a50" };
  const CID = { land: 1, res: 2, com: 3, bare: 4, farm: 5, flower: 5, scrub: 6, grass: 7, golf: 8, wood: 9, wet: 10, sand: 11, water: 12, road: 13, bldg: 14 };
  const RW = [0, 30, 18, 14, 11, 8, 6]; // road widths by class (m); 6 is rail
  function paint(W, ocean) {
    const ex = W.cols * W.step - W.step, ez = W.rows * W.step - W.step, PX = 2048, PZ = Math.round(PX * ez / ex);
    const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    const tex = mk(PX, PZ), cls = mk(Math.round(ex / 10), Math.round(ez / 10));
    const draw = (cv, fill, isClass) => {
      const g = cv.getContext("2d"), k = cv.width / ex;
      const path = (pts, close) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, (p[0] - W.x0) * k, (p[1] - W.z0) * k)); if (close) g.closePath(); };
      g.fillStyle = fill("land"); g.fillRect(0, 0, cv.width, cv.height);
      for (const [c, p] of W.polys) { if (c === "water") continue; path(p, true); g.fillStyle = fill(c); g.fill(); }
      if (!isClass) { // flower fields in colored rows (the Carlsbad Flower Fields are east of the lagoon)
        for (const [c, p] of W.polys) { if (c !== "flower") continue; g.save(); path(p, true); g.clip(); const cols = ["#d8463c", "#f0b43a", "#e86a9a", "#f4e8d8", "#d8763a", "#b04a8a"]; let i = 0; for (let y = 0; y < cv.height; y += 3) { g.fillStyle = cols[i++ % cols.length]; g.fillRect(0, y, cv.width, 1.6); } g.restore(); }
      }
      // beaches along the coast, then the sea and the lakes over them
      g.lineJoin = "round"; g.lineCap = "round";
      path(W.coast, false); g.strokeStyle = fill("sand"); g.lineWidth = 46 * k; g.stroke();
      for (const [c, p] of W.polys) { if (c !== "sand") continue; path(p, true); g.fillStyle = fill("sand"); g.fill(); }
      path(ocean, true); g.fillStyle = fill("water"); g.fill();
      for (const [c, p] of W.polys) { if (c !== "water") continue; path(p, true); g.fillStyle = fill("water"); g.fill(); }
      // the surf: a pale band of foam along the beach, a fainter one behind it
      if (!isClass) { path(W.coast, false); g.strokeStyle = "rgba(214,226,222,.18)"; g.lineWidth = 60 * k; g.stroke(); g.strokeStyle = "rgba(226,234,230,.55)"; g.lineWidth = 16 * k; g.stroke(); }
      // roads: a light edge, then the asphalt; rail as gravel
      for (const pass of [0, 1]) for (const [c, p] of [...W.roads, ...W.bridges]) {
        if (isClass && pass === 0) continue;
        path(p, false); g.lineWidth = Math.max(1, (RW[c] + (pass ? 0 : 3)) * k);
        g.strokeStyle = isClass ? fill("road") : c === 6 ? (pass ? "#5a5048" : "#6e655a") : pass ? (c <= 2 ? "#4c4e51" : "#525457") : "#9a978e"; g.stroke();
      }
      // building footprints, darker (their own walls and roofs stand on them)
      g.fillStyle = isClass ? fill("bldg") : "rgba(40,40,40,.35)";
      for (const b of W.blds) { const f = b.f || rectPts(b.rect); path(f, true); g.fill(); }
      if (!isClass) { // texture: small speckles of shade (shrubs, yards, cars)
        const n = 70000; for (let i = 0; i < n; i++) { g.fillStyle = rnd() < 0.7 ? "rgba(30,40,25,.22)" : "rgba(255,250,235,.12)"; g.fillRect(rnd() * cv.width, rnd() * cv.height, 1 + rnd() * 1.5, 1 + rnd() * 1.5); }
      }
    };
    draw(tex, (c) => COL[c], false);
    draw(cls, (c) => `rgb(${CID[c] * 16},0,0)`, true);
    const cd = cls.getContext("2d").getImageData(0, 0, cls.width, cls.height).data;
    return { tex, ext: [W.x0, W.z0, 1 / ex, 1 / ez], cls: { d: cd, w: cls.width, h: cls.height, k: cls.width / ex } };
  }
  const rectPts = ([x, z, w, d, an]) => { const ca = Math.cos(an), sa = Math.sin(an), u = w / 2, v = d / 2; return [[-u, -v], [u, -v], [u, v], [-u, v]].map(([a, b]) => [x + a * ca - b * sa, z + a * sa + b * ca]); };
  // ---- trees: rounded canopies (eucalyptus, sycamore, oak), Torrey-pine cones, and fan palms; shared with the site
  const LEAF = ["#4f6b3f", "#5b7442", "#66784a", "#4a6640", "#6f7d4f", "#587047", "#7a8058"].map(hex), TRUNK = hex("#5b4a3a"), PALMT = hex("#7a6a55"), FROND = [hex("#4f6a38"), hex("#5c7540")];
  function tree(m, X, g, Z, kind, s) {
    if (kind === 2) { // fan palm: a tall thin trunk and drooping fronds
      const H = (9 + rnd() * 6) * s, lean = (rnd() - 0.5) * 0.06 * H, tx = X + lean, tz = Z + lean * 0.5;
      m.tube([X, g, Z], [tx, g + H, tz], 0.22 * s, PALMT, 4);
      // fronds arching up and out, then drooping to their tips, around a small dark crown
      const top = g + H;
      m.tube([tx, top - 0.9 * s, tz], [tx, top + 0.2 * s, tz], 0.38 * s, hex("#5a5236"), 5);
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * 6.2832 + rnd() * 0.4, L = (2.8 + rnd() * 0.8) * s, ca = Math.cos(a), sa = Math.sin(a), w = 0.55 * s, col = FROND[k & 1];
        const p0 = [tx, top, tz], mid = [tx + ca * L * 0.5, top + 0.5 * s, tz + sa * L * 0.5], tip = [tx + ca * L, top - (1.4 + rnd()) * s, tz + sa * L];
        const ml = [mid[0] - sa * w, mid[1], mid[2] + ca * w], mr = [mid[0] + sa * w, mid[1], mid[2] - ca * w];
        m.tri(p0, ml, mr, col); m.tri(ml, tip, mr, col);
      }
      return;
    }
    const col = LEAF[(rnd() * LEAF.length) | 0];
    if (kind === 1) { // Torrey pine: an open, irregular cone
      const H = (7 + rnd() * 5) * s; m.tube([X, g, Z], [X, g + H * 0.45, Z], 0.25 * s, TRUNK, 4);
      const R = H * 0.32, y = g + H * 0.35, P = (a) => [X + Math.cos(a) * R, y, Z + Math.sin(a) * R];
      for (let k = 0; k < 5; k++) { const a0 = k / 5 * 6.2832, a1 = (k + 1) / 5 * 6.2832; m.tri(P(a0), P(a1), [X, g + H, Z], col); m.tri(P(a1), P(a0), [X, y - R * 0.25, Z], col); }
      return;
    }
    // rounded canopy: two or three clustered, jittered lobes on a trunk (one lobe and no trunk far off, bushes when s is small)
    const H = (5 + rnd() * 5) * s, R = (2.4 + rnd() * 1.8) * s, cy = g + H - R * 0.7, nearby = Math.hypot(X + 100, Z) < 1500;
    if (s > 0.55 && nearby) m.tube([X, g, Z], [X, cy + R * 0.2, Z], 0.22 * s + 0.1, TRUNK, 5);
    const lobes = nearby ? 2 + (rnd() < 0.5 ? 1 : 0) : 1;
    for (let l = 0; l < lobes; l++) {
      const r = l ? R * (0.6 + rnd() * 0.2) : R, a = rnd() * 6.28, o = l ? R * 0.55 : 0;
      const lx = X + Math.cos(a) * o, lz = Z + Math.sin(a) * o, ly = cy + (l ? (rnd() - 0.2) * R * 0.6 : 0);
      const c = LEAF[(rnd() * LEAF.length) | 0], shade = [c[0] * 0.72, c[1] * 0.72, c[2] * 0.72];
      const j = () => 0.82 + rnd() * 0.36, rot = rnd() * 3, n = nearby ? 6 : 4;
      const E = []; for (let k = 0; k < n; k++) E.push([lx + Math.cos(rot + k / n * 6.2832) * r * j(), ly + (rnd() - 0.5) * r * 0.3, lz + Math.sin(rot + k / n * 6.2832) * r * j()]);
      const T = [lx, ly + r * 0.8 * j(), lz], B = [lx, ly - r * 0.6, lz];
      if (nearby) { // a domed top: a smaller ring partway up, so the crown is round rather than a cone
        const U = []; for (let k = 0; k < n; k++) U.push([lx + Math.cos(rot + (k + 0.5) / n * 6.2832) * r * 0.62, ly + r * 0.5, lz + Math.sin(rot + (k + 0.5) / n * 6.2832) * r * 0.62]);
        const lit = [Math.min(1, c[0] * 1.08), Math.min(1, c[1] * 1.08), Math.min(1, c[2] * 1.04)];
        for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; m.tri(E[k], E[k1], U[k], c); m.tri(U[k], E[k1], U[k1], c); m.tri(U[k], U[k1], T, lit); m.tri(E[k1], E[k], B, shade); }
      } else for (let k = 0; k < n; k++) { m.tri(E[k], E[(k + 1) % n], T, c); m.tri(E[(k + 1) % n], E[k], B, shade); }
    }
  }
  // ---- buildings: walls, and hipped tile roofs (houses, apartments) or flat roofs with parapets (shops, schools)
  const WALLS = ["#e6dfd0", "#dccaa8", "#cdbb9c", "#d3d2c8", "#bfc2ae", "#e9e4da", "#c8b49a"].map(hex);
  const TILE = ["#a8563a", "#b8673f", "#9c4f36", "#b06048"].map(hex), SHINGLE = ["#6a6a66", "#5e5148", "#7a7266"].map(hex), FLAT = ["#bdbdb6", "#cfcfc8", "#a9aaa4"].map(hex);
  const WIN = hex("#ffd9a0");
  function house(m, b, gy) {
    const [x, z, w0, d0, an0] = b.rect, long = w0 >= d0, w = long ? w0 : d0, d = long ? d0 : w0, an = long ? an0 : an0 + Math.PI / 2;
    const ca = Math.cos(an), sa = Math.sin(an), P = (u, v, y) => [x + u * ca - v * sa, y, z + u * sa + v * ca];
    const wall = WALLS[(rnd() * WALLS.length) | 0], y1 = gy + b.wall, u = w / 2, v = d / 2;
    const C = [P(-u, -v, 0), P(u, -v, 0), P(u, v, 0), P(-u, v, 0)];
    for (let k = 0; k < 4; k++) { const a = C[k], c = C[(k + 1) & 3]; m.quad([a[0], gy, a[2]], [c[0], gy, c[2]], [c[0], y1, c[2]], [a[0], y1, a[2]], wall); }
    // a lit window or two on the long walls (they glow after dusk)
    // windows on the long walls: most homes show a lit one or two after dusk, set just off the wall
    for (const sv of [-1, 1]) for (let q = 0; q < (w > 12 ? 3 : 2); q++) {
      if (rnd() < 0.45) continue;
      const uu = (rnd() - 0.5) * (w - 3), wy = gy + Math.min(b.wall - 1.5, 1.1 + (b.wall > 5 && rnd() < 0.5 ? 2.9 : 0)), vv = sv * (v + 0.06), hw = 0.75, lit = rnd() < 0.7;
      m.quad(P(uu - hw, vv, wy), P(uu + hw, vv, wy), P(uu + hw, vv, wy + 1.3), P(uu - hw, vv, wy + 1.3), lit ? WIN : hex("#3a4850"), lit ? 2 : 255);
    }
    if (b.style === 0 || b.style === 2) { // hipped roof with eaves
      const e = 0.5, U = u + e, V = v + e, rh = Math.min(3, d * 0.3) + (b.style === 2 ? 0.4 : 0), r = Math.max(0, U - V);
      const roof = rnd() < 0.62 ? TILE[(rnd() * TILE.length) | 0] : SHINGLE[(rnd() * SHINGLE.length) | 0];
      const a = P(-U, -V, y1), c = P(U, -V, y1), dd = P(U, V, y1), f = P(-U, V, y1), r0 = P(-r, 0, y1 + rh), r1 = P(r, 0, y1 + rh);
      m.quad(a, c, r1, r0, roof); m.quad(dd, f, r0, r1, roof); m.tri(c, dd, r1, roof); m.tri(f, a, r0, roof);
    } else {
      const roof = FLAT[(rnd() * FLAT.length) | 0], y2 = y1 + 0.5;
      for (let k = 0; k < 4; k++) { const a = C[k], c = C[(k + 1) & 3]; m.quad([a[0], y1, a[2]], [c[0], y1, c[2]], [c[0], y2, c[2]], [a[0], y2, a[2]], wall); }
      m.quad([C[0][0], y1 + 0.1, C[0][2]], [C[1][0], y1 + 0.1, C[1][2]], [C[2][0], y1 + 0.1, C[2][2]], [C[3][0], y1 + 0.1, C[3][2]], roof);
      if (w * d > 300) m.box(x, y1, z, 1.4, 1.2, 1, an, hex("#8d9296"));
    }
  }
  function flatPoly(m, b, gy) {
    const f = b.f, wall = WALLS[(rnd() * WALLS.length) | 0], roof = b.style === 0 || b.style === 2 ? TILE[(rnd() * TILE.length) | 0] : FLAT[(rnd() * FLAT.length) | 0], y1 = gy + b.wall;
    for (let k = 0; k < f.length; k++) { const a = f[k], c = f[(k + 1) % f.length]; m.quad([a[0], gy, a[1]], [c[0], gy, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], wall); }
    for (const t of earcut(f)) m.tri([f[t[0]][0], y1, f[t[0]][1]], [f[t[1]][0], y1, f[t[1]][1]], [f[t[2]][0], y1, f[t[2]][1]], roof);
  }
  // ---- everything
  function build(D, G, inner) {
    const W = decode(D), m = Mesh(), far = 30000, glows = [];
    const ocean = (() => { const c = W.coast, s = c[c.length - 1][1] > c[0][1], a = c[0], b = c[c.length - 1]; return s ? [...c, [b[0], far], [-far, far], [-far, -far], [a[0], -far]] : [...c, [b[0], -far], [-far, -far], [-far, far], [a[0], far]]; })();
    const IN = inner; // the mapped site, meters
    const inIn = (x, z, mg = 0) => x > IN.x0 + mg && x < IN.x1 - mg && z > IN.z0 + mg && z < IN.z1 - mg;
    const at = (c, r) => W.h[Math.min(W.rows - 1, Math.max(0, r)) * W.cols + Math.min(W.cols - 1, Math.max(0, c))];
    const hW = (x, z) => { const fx = (x - W.x0) / W.step, fz = (z - W.z0) / W.step, c = Math.floor(fx), r = Math.floor(fz), tx = fx - c, tz = fz - r; return (at(c, r) * (1 - tx) + at(c + 1, r) * tx) * (1 - tz) + (at(c, r + 1) * (1 - tx) + at(c + 1, r + 1) * tx) * tz; };
    const ground = (x, z) => (inIn(x, z) ? G.top(x / M, z / M) : Math.max(hW(x, z), 0.15));
    // ground heights: tucked under the site's own detailed ground; the outermost cells ease toward a gentle 12 m plain
    const C = W.cols, R = W.rows, Hh = new Float32Array(C * R);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const x = W.x0 + c * W.step, z = W.z0 + r * W.step; let y = W.h[r * C + c];
      if (inIn(x, z, -1)) y = Math.min(y, G.top(clampX(x) / M, clampZ(z) / M)) - 1.2;
      const edge = Math.min(c, r, C - 1 - c, R - 1 - r); if (edge < 4 && y > 0) y = y + (12 - y) * (1 - edge / 4);
      Hh[r * C + c] = y;
    }
    function clampX(x) { return Math.max(IN.x0 + 0.1, Math.min(IN.x1 - 0.1, x)); }
    function clampZ(z) { return Math.max(IN.z0 + 0.1, Math.min(IN.z1 - 0.1, z)); }
    const nrm = new Float32Array(C * R * 3);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const hl = Hh[r * C + Math.max(0, c - 1)], hr = Hh[r * C + Math.min(C - 1, c + 1)], hu = Hh[Math.max(0, r - 1) * C + c], hd = Hh[Math.min(R - 1, r + 1) * C + c]; let nx = hl - hr, ny = 2 * W.step, nz = hu - hd; const l = Math.hypot(nx, ny, nz); nrm.set([nx / l, ny / l, nz / l], (r * C + c) * 3); }
    const tint = [0.55, 0.53, 0.45];
    const V = (c, r) => m.v([W.x0 + c * W.step, Hh[r * C + c], W.z0 + r * W.step], [nrm[(r * C + c) * 3], nrm[(r * C + c) * 3 + 1], nrm[(r * C + c) * 3 + 2]], tint, 6);
    for (let r = 0; r + 1 < R; r++) for (let c = 0; c + 1 < C; c++) {
      const x0 = W.x0 + c * W.step, z0 = W.z0 + r * W.step;
      if (inIn(x0, z0) && inIn(x0 + W.step, z0 + W.step)) continue; // fully under the site
      V(c, r); V(c, r + 1); V(c + 1, r + 1); V(c, r); V(c + 1, r + 1); V(c + 1, r);
    }
    // beyond the grid: the sea to the west, a plain inland (both fade into the haze)
    const x1 = W.x0 + (C - 1) * W.step, z1 = W.z0 + (R - 1) * W.step, cxAt = (z) => { let best = W.x0; for (let i = 1; i < W.coast.length; i++) { const a = W.coast[i - 1], b = W.coast[i]; if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) best = Math.max(best, a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); } return best; };
    const plain = hex("#6f6a55"), cN = cxAt(W.z0 + W.step), cS = cxAt(z1 - W.step), y = 12;
    m.quad([cN, y, -far], [cN, y, W.z0], [far, y, W.z0], [far, y, -far], plain, 6);
    m.quad([cS, y, z1], [cS, y, far], [far, y, far], [far, y, z1], plain, 6);
    m.quad([x1, y, W.z0], [x1, y, z1], [far, y, z1], [far, y, W.z0], plain, 6);
    // the sea and lakes: one surface at sea level everywhere (the land rises through it)
    m.quad([-far, 0.15, -far], [-far, 0.15, far], [far, 0.15, far], [far, 0.15, -far], hex("#1c4a50"), 0);
    // land-use map and the class map for trees and yard lights
    const P = paint(W, ocean), P0 = P;
    // buildings
    for (const b of W.blds) {
      const pts = b.f || rectPts(b.rect); let gy = 1e9; for (const p of pts) gy = Math.min(gy, ground(p[0], p[1]));
      if (gy < 0.3) continue;
      if (b.rect) house(m, b, gy - 0.2); else flatPoly(m, b, gy - 0.2);
    }
    // bridges: decks on piers, with parapets (I-5, the coast highway and the rail line over the lagoons)
    for (const [k, p] of W.bridges) {
      const w = RW[k] * 0.5, ya = ground(p[0][0], p[0][1]), yb = ground(p[p.length - 1][0], p[p.length - 1][1]);
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue;
        const t0 = i - 1, t1 = i, n = p.length - 1, y0 = Math.max(2.5, ya + (yb - ya) * t0 / n) + 0.4, y1 = Math.max(2.5, ya + (yb - ya) * t1 / n) + 0.4;
        const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz * w, nz = ux * w, deck = hex(k === 6 ? "#6a5e52" : "#8f8d86"), top = hex(k === 6 ? "#4a4038" : "#3a3c3f");
        m.quad([a[0] - nx, y0, a[1] - nz], [b[0] - nx, y1, b[1] - nz], [b[0] + nx, y1, b[1] + nz], [a[0] + nx, y0, a[1] + nz], top);
        for (const sd of [-1, 1]) { m.quad([a[0] + sd * nx, y0 - 1.4, a[1] + sd * nz], [b[0] + sd * nx, y1 - 1.4, b[1] + sd * nz], [b[0] + sd * nx, y1 + 1, b[1] + sd * nz], [a[0] + sd * nx, y0 + 1, a[1] + sd * nz], deck); }
        for (let d = 12; d < L; d += 26) { const x = a[0] + ux * d, z = a[1] + uz * d, yy = y0 + (y1 - y0) * d / L; if (ground(x, z) < yy - 2) m.box(x, -3, z, 0.9, yy + 1.6, w * 0.8, Math.atan2(uz, ux), deck); }
      }
    }
    // street lights (glows only, seen from a distance): every 55 m along the larger roads, every 80 m on residential streets nearer in
    for (const [k, p] of W.roads) {
      if (k === 6) continue; const sp = k === 5 ? 80 : 55, maxD = k === 5 ? 2200 : 3200; let carry = 0;
      for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = carry; d < L; d += sp) { const x = a[0] + (b[0] - a[0]) * d / L, z = a[1] + (b[1] - a[1]) * d / L; if (!inIn(x, z, -20) && Math.hypot(x, z) < maxD && glows.length < 1600) glows.push([x, ground(x, z) + 8, z, k <= 2 ? 1 : 0]); } carry = sp - ((L - carry) % sp); }
    }
    // yard and parking-lot lights over the shops, offices and works within 1.6 km (from the class map, about one per 60 m square)
    { const cl = P0.cls; for (let r = 0; r < cl.h; r += 6) for (let c = 0; c < cl.w; c += 6) {
      const id = Math.round(cl.d[(r * cl.w + c) * 4] / 16); if (id !== 3) continue; // shops and offices only, not bare land
      const x = W.x0 + (c + rnd() * 6) / cl.k, z = W.z0 + (r + rnd() * 6) / cl.k;
      if (inIn(x, z, -20) || Math.hypot(x + 100, z) > 1600 || rnd() < 0.35 || glows.length >= 1900) continue;
      glows.push([x, ground(x, z) + 9, z, 1]);
    } }
    // the pools of light under them, painted on a map over the same extent as the land-use map
    const lights = document.createElement("canvas"); lights.width = 1024; lights.height = Math.round(1024 * (z1 - W.z0) / (x1 - W.x0));
    { const lx = lights.getContext("2d"), k = lights.width / (x1 - W.x0); lx.fillStyle = "#000"; lx.fillRect(0, 0, lights.width, lights.height); lx.globalCompositeOperation = "lighter";
      for (const [x, , z, main] of glows) { const u = (x - W.x0) * k, v = (z - W.z0) * k, r = (main ? 16 : 13) * k, gr = lx.createRadialGradient(u, v, 0, u, v, r); gr.addColorStop(0, main ? "rgba(255,170,90,.5)" : "rgba(255,200,140,.42)"); gr.addColorStop(1, "rgba(0,0,0,0)"); lx.fillStyle = gr; lx.fillRect(u - r, v - r, 2 * r, 2 * r); }
      // the freeway and the main roads: a faint wash of street and headlight light along the whole carriageway, so I-5 reads as a lit road, not a gap
      lx.lineCap = "round"; lx.lineJoin = "round";
      for (const [c, p] of W.roads) { if (c > 2) continue; lx.beginPath(); p.forEach((q, i) => (i ? lx.lineTo : lx.moveTo).call(lx, (q[0] - W.x0) * k, (q[1] - W.z0) * k)); lx.strokeStyle = c === 1 ? "rgba(255,196,130,.2)" : "rgba(255,190,120,.12)"; lx.lineWidth = Math.max(1, (RW[c] + 10) * k); lx.stroke(); } }
    // trees, from the class map: dense in woods, scattered in parks, yards and the hills' scrub
    const coastDist = (x, z) => { let d = 1e9; const c = W.coast; for (let i = 1; i < c.length; i++) { const a = c[i - 1], b = c[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return d; };
    // denser near the plant (yards, the lagoon's banks, the hills' scrub), thinning with distance
    const DEN = { 1: 0.065, 2: 0.15, 3: 0.04, 4: 0.025, 5: 0.006, 6: 0.12, 7: 0.08, 8: 0.05, 9: 0.45, 10: 0.09 };
    const cl = P.cls; let nT = 0;
    for (let r = 0; r < cl.h; r++) for (let c = 0; c < cl.w && nT < 21000; c++) {
      const id = Math.round(cl.d[(r * cl.w + c) * 4] / 16), dn = DEN[id]; if (!dn) continue;
      const x = W.x0 + (c + rnd()) / cl.k, z = W.z0 + (r + rnd()) / cl.k, dist = Math.hypot(x + 100, z);
      if (inIn(x, z, -6) || dist > 3400) continue;
      if (rnd() > dn * (dist < 1500 ? 1 : dist < 2500 ? 0.6 : 0.35)) continue;
      const g = ground(x, z); if (g < 3) continue; // nothing on the beach or at the water's edge
      if (coastDist(x, z) < 90) continue;
      const kind = id === 9 ? (rnd() < 0.25 ? 1 : 0) : (id === 2 || id === 3) && rnd() < 0.3 ? 2 : id === 6 ? 0 : rnd() < 0.08 ? 1 : 0;
      tree(m, x, g, z, kind, id === 6 ? 0.45 + rnd() * 0.3 : 0.75 + rnd() * 0.5); nT++;
    }
    return { mesh: m, tex: P.tex, lights, ext: P.ext, glows, ground, nT, nB: W.blds.length };
  }
  return { restart, build, tree, decode };
})();
