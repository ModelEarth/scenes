/* Scene assembly: the plant and its surroundings from the site data and the parts list. Returns meshes, lamp positions,
   flow traces, trees from the aerial, and the vehicles' routes. */
const SITE_BUILD = (() => {
  const { M, hex, rnd, Mesh, extrude, strip, offset, trace, inPoly } = WORLD;
  // local frame along a building's long axis: map point from (u, v) meters
  const frame = (fp) => {
    let a = 0, L0 = 0; for (let i = 0; i < fp.length; i++) { const p = fp[i], q = fp[(i + 1) % fp.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > L0) { L0 = l; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } }
    let cx = 0, cz = 0; for (const p of fp) { cx += p[0]; cz += p[1]; } cx /= fp.length; cz /= fp.length;
    const ca = Math.cos(a), sa = Math.sin(a);
    return { a, at: (u, v) => [cx * M + u * ca - v * sa, cz * M + u * sa + v * ca] };
  };
  function build(S, G, aerialPixels) {
    const base = Mesh(), built = Mesh(), design = Mesh(), lamps = [], E = S.extents;
    const inside = (p) => p[0] > E.west && p[0] < E.east && p[1] > E.north && p[1] < E.south;
    WORLD.terrain(S, G, base);
    const fp = Object.fromEntries(S.buildings.map(([id, f]) => [id, f]));
    // ---- jetties: a low core of rock under armour stones, set close along both sides and scattered over the top
    const ROCK = ["#5a544b", "#4c473f", "#6a645a", "#625a4f", "#3f3b35", "#6e665a"].map(hex);
    // a boulder: two jittered rings of six and a blunt top, so each stone is an irregular faceted lump rather than a box
    const boulder = (x, y, z, s) => {
      const col = ROCK[(rnd() * ROCK.length) | 0], dk = [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8], rot = rnd() * 6.28, sq = 0.7 + rnd() * 0.6;
      const ring = (h, r) => Array.from({ length: 6 }, (_, k) => { const a = rot + k / 6 * 6.2832 + (rnd() - 0.5) * 0.5, q = r * (0.75 + rnd() * 0.5); return [x + Math.cos(a) * q * s * sq, y + h * s * (0.85 + rnd() * 0.3), z + Math.sin(a) * q * s / sq]; });
      const A = ring(0, 1), B = ring(0.65, 0.78), T = [x + (rnd() - 0.5) * 0.4 * s, y + s * (1 + rnd() * 0.25), z + (rnd() - 0.5) * 0.4 * s];
      for (let k = 0; k < 6; k++) { const k1 = (k + 1) % 6; base.quad(A[k], A[k1], B[k1], B[k], dk); base.tri(B[k], B[k1], T, col); }
    };
    for (const j of S.jetties) {
      const r = extrude(base, G, j, 1.4, hex("#4a453e"), hex("#57514a"));
      for (let i = 0; i < j.length; i++) {
        const a = j[i], b = j[(i + 1) % j.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * M;
        for (let d = 0; d < L; d += 1.5) { const t = d / L, x = (a[0] + (b[0] - a[0]) * t) * M, z = (a[1] + (b[1] - a[1]) * t) * M, s = 0.8 + rnd() * 0.8; boulder(x + (rnd() - 0.5) * 1.2, r.top - 1.9 - rnd() * 0.7, z + (rnd() - 0.5) * 1.2, s); }
      }
      let cx = 0, cz = 0; for (const p of j) { cx += p[0] / j.length; cz += p[1] / j.length; }
      for (let k = 0; k < 70; k++) { const p = j[(rnd() * j.length) | 0], t = rnd(), x = (cx + (p[0] - cx) * t) * M, z = (cz + (p[1] - cz) * t) * M, s = 0.6 + rnd() * 0.7; boulder(x, r.top - 0.6, z, s); }
    }
    // ---- the discharge channel's water, from the pond under the bridge and out between the jetties: the photo shows a sand bar
    // here at low water, which read as a dry channel. Material 8 draws it as water with its own color, draped over the bar.
    {
      const C = [[-90, 2], [-96, 10], [-104, 13], [-118, 17], [-132, 22], [-150, 30], [-168, 38], [-190, 47]], col = hex("#244e54");
      for (let i = 1; i < C.length; i++) {
        const a = C[i - 1], b = C[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = -dz / L, nz = dx / L, n = Math.ceil(L / 1.5);
        const hw = (t) => 6 + Math.max(0, ((a[0] + dx * t) + 130) / -60) * 5; // map units: about 24 m wide, widening at the mouth
        const P = (t, s) => { const x = a[0] + dx * t + nx * hw(t) * s, z = a[1] + dz * t + nz * hw(t) * s; return [x * M, Math.max(0.3, G.top(x, z) + 0.06), z * M]; };
        for (let k = 0; k < n; k++) for (let j = -2; j < 2; j++) { const t0 = k / n, t1 = (k + 1) / n, s0 = j / 2, s1 = (j + 1) / 2; base.quad(P(t0, s0), P(t1, s0), P(t1, s1), P(t0, s1), col, 8); }
      }
    }
    // ---- surf on the open coast: broken lines of foam a little offshore of the mapped shoreline (the channel mouth between the jetties left calm)
    {
      const coast = S.ocean.slice(2), FOAM = [hex("#b9c6c3"), hex("#aebcb9"), hex("#c4cfcc")];
      for (const [off, w0, gap] of [[2.5, 3.2, 0.25], [7, 1.6, 0.45], [12, 1.1, 0.6]]) {
        for (let i = 1; i < coast.length; i++) {
          const a = coast[i - 1], b = coast[i]; if ((a[1] > -12 && a[1] < 48) || (b[1] > -12 && b[1] < 48)) continue;
          const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), nx = dz / L, nz = -dx / L, ox = -Math.abs(nx) * off, oz = -Math.sign(nx) * nz * off;
          for (let d = 0; d < L; d += 2.2) {
            if (rnd() < gap) continue;
            const t0 = d / L, t1 = Math.min(1, (d + 1.6 + rnd() * 1.2) / L), w = w0 * (0.6 + rnd() * 0.7), jo = (rnd() - 0.5) * 1.2;
            const P = (t, s) => { const X = (a[0] + dx * t + ox + jo * nx) * M - s * nx * w / 2, Z = (a[1] + dz * t + oz + jo * nz) * M - s * nz * w / 2; return [X, Math.max(0.2, G.top(X / M, Z / M) + 0.06), Z]; };
            base.quad(P(t0, -1), P(t1, -1), P(t1, 1), P(t0, 1), FOAM[(rnd() * 3) | 0], 5); // foam catches what light there is
          }
        }
      }
    }
    // ---- roads, at their mapped classes and widths, with lane markings; the rail line
    const RC = { primary: "#2f3236", primary_link: "#383b3f", service: "#55565a", footway: "#a8977c", path: "#a08f72" };
    // the bridge carrying Carlsbad Boulevard (two carriageways and their footways) over the discharge channel: a deck on two
    // rows of piers at the height of its abutments, parapets, lane lines (from OpenStreetMap's bridge ways; the structure is illustrative)
    const BRIDGE = { 34116793: 1, 157272816: 1, 921789821: 1, 921789823: 1 }; let bridgeY = 0;
    let BRIDGE_ZONE;
    // one structure under all four ways: its axis from the carriageways, its width spanning them and the sidewalks
    {
      const ways = S.roads.filter((r) => BRIDGE[r.id]), mid = (r) => { const a = r.pts[0], b = r.pts[r.pts.length - 1]; return [(a[0] + b[0]) / 2 * M, (a[1] + b[1]) / 2 * M]; };
      const c0 = ways.find((r) => r.cls === "primary"), a0 = c0.pts[0], b0 = c0.pts[c0.pts.length - 1];
      const an = Math.atan2(b0[1] - a0[1], b0[0] - a0[0]), ca = Math.cos(an), sa = Math.sin(an);
      let cx = 0, cz = 0; for (const r of ways) { const m = mid(r); cx += m[0] / ways.length; cz += m[1] / ways.length; }
      const off = (p) => -(p[0] - cx) * sa + (p[1] - cz) * ca, along = (p) => (p[0] - cx) * ca + (p[1] - cz) * sa;
      let v0 = 1e9, v1 = -1e9, u0 = 1e9, u1 = -1e9, ya = 0;
      for (const r of ways) for (const p of r.pts) { const q = [p[0] * M, p[1] * M], v = off(q), u = along(q); v0 = Math.min(v0, v); v1 = Math.max(v1, v); u0 = Math.min(u0, u); u1 = Math.max(u1, u); ya = Math.max(ya, G.top(p[0], p[1])); }
      const y = bridgeY = Math.max(ya, 2.6) + 0.3, vc = (v0 + v1) / 2, hw = (v1 - v0) / 2 + 1.4, hl = (u1 - u0) / 2 + 1.5, uc = (u0 + u1) / 2;
      const at = (u, v) => [cx + (uc + u) * ca - (vc + v) * sa, cz + (uc + u) * sa + (vc + v) * ca];
      BRIDGE_ZONE = (x, z) => Math.abs(along([x * M, z * M]) - uc) <= hl && Math.abs(off([x * M, z * M]) - vc) <= hw;
      const [dx, dz] = at(0, 0), concrete = hex("#c2bdb0");
      base.box(dx, y - 1.3, dz, hl, 1.3, hw, an, concrete, hex("#34373b"));
      // lamps on the parapets, two each side
      for (const s of [-1, 1]) for (const u of [-hl * 0.5, hl * 0.5]) { const [px, pz] = at(u, s * (hw - 0.12)); base.cyl(px, y + 1, pz, 0.12, 7, hex("#3c4146"), 5); base.box(px, y + 8, pz, 0.5, 0.25, 0.3, 0, hex("#d8d8d0"), hex("#d8d8d0"), 3); lamps.push([px, y + 7.8, pz, 1]); }
      for (const s of [-1, 1]) {
        const [sx, sz] = at(0, s * (hw - 1.3)); base.box(sx, y, sz, hl, 0.18, 1.3, an, hex("#bdb8ac"), hex("#c4bfb2")); // sidewalk
        const [px, pz] = at(0, s * (hw - 0.12)); base.box(px, y, pz, hl, 1.05, 0.14, an, hex("#d2cdc0"), hex("#dcd7ca")); // parapet
        const [ex, ez] = at(0, s * (hw - 2.9)); base.box(ex, y + 0.005, ez, hl, 0.03, 0.07, an, hex("#d8d4c8"), hex("#d8d4c8")); // edge line
        for (let u = -hl + 1; u < hl - 1; u += 4.5) { const [lx, lz] = at(u, s * (hw / 2 - 0.4)); base.box(lx, y + 0.005, lz, 1.1, 0.03, 0.07, an, hex("#e8e4d8"), hex("#e8e4d8")); } // lane line
      }
      { const [mx, mz] = at(0, 0); base.box(mx, y, mz, hl, 0.8, 0.3, an, hex("#c9c4b6"), hex("#d0cbbe")); } // median barrier
      for (const u of [-hl * 0.45, hl * 0.45]) { const [px, pz] = at(u, 0); base.box(px, -3, pz, 0.7, y - 1.3 + 3, hw * 0.9, an, hex("#8f8a80")); } // pier walls
    }
    for (const r of S.roads) {
      if (BRIDGE[r.id]) continue;
      strip(base, G, r.pts, r.w * M, hex(RC[r.cls]), r.cls === "primary" ? 0.22 : 0.16, inside);
      if (r.cls === "primary") { strip(base, G, r.pts, 0.25, hex("#e8e4d8"), 0.26, inside, 3); strip(base, G, offset(r.pts, r.w / 2 - 0.4), 0.18, hex("#d8d4c8"), 0.26, inside); strip(base, G, offset(r.pts, -r.w / 2 + 0.4), 0.18, hex("#d8d4c8"), 0.26, inside); }
    }
    for (const r of S.rail) {
      if (r.name) continue; // the main line crosses the whole landscape: wide.js draws it, here too
      // ballast, ties and two rails
      strip(base, G, r.pts, 4.4, hex("#7a7166"), 0.24, inside);
      strip(base, G, r.pts, 2.8, hex("#5a4c40"), 0.3, inside, 0.9);
      strip(base, G, offset(r.pts, 0.36), 0.14, hex("#c4c8cc"), 0.42, inside); strip(base, G, offset(r.pts, -0.36), 0.14, hex("#c4c8cc"), 0.42, inside);
      // the old power station's spur ends in the yard: a buffer stop at each end, where the track stops
      for (const [e, n] of [[0, 1], [r.pts.length - 1, r.pts.length - 2]]) {
        const p = r.pts[e], q = r.pts[n], an = Math.atan2(q[1] - p[1], q[0] - p[0]), y = G.top(p[0], p[1]) + 0.3;
        base.box(p[0] * M, y, p[1] * M, 0.5, 1.1, 1.3, an, hex("#6b5a48")); // timber and earth stop
        base.box(p[0] * M + Math.cos(an) * 0.55, y + 0.6, p[1] * M + Math.sin(an) * 0.55, 0.06, 0.45, 1.0, an, hex("#d8d4c8")); // white and red face
        base.box(p[0] * M + Math.cos(an) * 0.6, y + 0.7, p[1] * M + Math.sin(an) * 0.6, 0.04, 0.25, 0.5, an, hex("#b83a2e"));
      }
    }
    // ---- buildings at their documented or estimated heights
    const H = (id) => (HEIGHTS[id] || DEFAULT_H)[0];
    const plantRoof = hex("#c3c8c5"), plantWall = hex("#b2b7b3");
    const tops = {};
    for (const [id, f] of S.buildings) {
      if (id === 1308033485 || id === 1308033486) continue; // round tanks below
      const inPlant = inPoly(S.boundary, f[0][0], f[0][1]);
      const lift = id === 501513128 || id === 1204979185;
      // the RO hall's walls stay plain: its window bands read as stripes from a distance
      const win = id === 501513141 || id === 1308033483 || id === 1308033484 || id === 1308033476 ? 3.4 : 0;
      tops[id] = extrude(base, G, f, H(id), inPlant ? plantWall : hex("#bdb6a6"), inPlant ? plantRoof : hex("#a9a294"), lift ? 4 : 255, win, lift ? H(id) * 0.45 : 0);
      // rooftop units
      if (!lift && f.length >= 4) { const c = f.reduce((s, p) => [s[0] + p[0] / f.length, s[1] + p[1] / f.length], [0, 0]); base.box(c[0] * M, tops[id].top, c[1] * M, 1.4, 1.2, 1, 0.4, hex("#8d9296")); }
      // the plant's halls: a parapet band, rows of roof fans and units, louvred vents low on the long walls (illustrative)
      if (inPlant && f.length >= 4) {
        const fr = frame(f), t = tops[id], ca = Math.cos(fr.a), sa = Math.sin(fr.a);
        let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; const [ox, oz] = fr.at(0, 0);
        for (const p of f) { const dx = p[0] * M - ox, dz = p[1] * M - oz, u = dx * ca + dz * sa, v = -dx * sa + dz * ca; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
        const L = u1 - u0, Wd = v1 - v0, mr = lift ? 4 : 255, mw = 255; // louvres and door sit below the cutaway's cut, so they stay
        let A = 0; for (let i = 0, j = f.length - 1; i < f.length; j = i++) A += (f[j][0] - f[i][0]) * (f[j][1] + f[i][1]) * M * M / 2;
        // only on nearly rectangular halls, where the bounding box's long sides are real walls
        if (L > 18 && Wd > 8 && Math.abs(A) > L * Wd * 0.85) {
          for (let u = u0 + 6; u < u1 - 4; u += 11) for (const v of [v0 + Wd * 0.3, v0 + Wd * 0.7]) { const [x, z] = fr.at(u, v); base.box(x, t.top, z, 1.1, 0.9, 1.1, fr.a, hex("#9aa0a3"), hex("#7d8488"), mr, mr); }
          for (const v of [v0 - 0.05, v1 + 0.05]) for (let u = u0 + 5; u < u1 - 3; u += 9) { const [x, z] = fr.at(u, v); base.box(x, t.base + 1.2, z, 1.4, 1.6, 0.04, fr.a, hex("#59636a"), undefined, mw); }
          { const [x, z] = fr.at(u1 + 0.05, (v0 + v1) / 2); base.box(x, t.base, z, 0.04, 4.2, 2.4, fr.a, hex("#7a868e"), undefined, mw); }
          // a few single windows high on the long walls, some lit at night (control rooms, stairs)
          for (const v of [v0 - 0.07, v1 + 0.07]) for (let u = u0 + 9.5; u < u1 - 6; u += 14) { const lit = rnd() < 0.55, [x, z] = fr.at(u, v); base.box(x, t.top - 3.2, z, 0.9, 1.1, 0.04, fr.a, hex(lit ? "#ffcf8a" : "#2a3f48"), undefined, lift ? 7 : lit ? 2 : 255); }
        }
      }
    }
    for (const id of [1308033485, 1308033486]) { const f = fp[id]; const c = f.reduce((s, p) => [s[0] + p[0] / f.length, s[1] + p[1] / f.length], [0, 0]); base.cyl(c[0] * M, G.top(c[0], c[1]), c[1] * M, 2.7, 7, hex("#d9dcd8"), 16, hex("#c3c7c4")); }
    // ---- reverse osmosis hall: 14 racks of pressure vessels, high-pressure pumps, energy recovery devices (illustrative)
    {
      const ro = frame(fp[501513128]), y0 = tops[501513128].base + 0.3, a = ro.a;
      const vessel = hex("#e8edf0"), rack = hex("#3a6f9a");
      for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 7; k++) {
        const u = -40 + k * 13.5, v = side * 8.5, [x, z] = ro.at(u, v);
        base.box(x, y0, z, 5.2, 0.4, 3.4, a, rack);
        // vessels: horizontal tubes across the rack, 6 high, 12 along
        for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) {
          const uu = u - 4.8 + c * 0.87, y = y0 + 0.9 + r * 0.72, [p0x, p0z] = ro.at(uu, v - 3.1), [p1x, p1z] = ro.at(uu, v + 3.1);
          base.tube([p0x, y, p0z], [p1x, y, p1z], 0.3, vessel, 5);
        }
        const [px, pz] = ro.at(u, side * 2.6); base.cyl(px, y0, pz, 0.9, 1.8, hex("#2e8b6e"), 10, hex("#46b38f")); // high-pressure pump
        base.box(px, y0 + 1.8, pz, 0.6, 0.9, 0.5, a, hex("#5c6670"));
      }
      // energy recovery devices: 144 small vertical vessels near the north end
      for (let r = 0; r < 6; r++) for (let c = 0; c < 24; c++) { const [x, z] = ro.at(-52 + r * 1.2, -11 + c * 0.95); base.cyl(x, y0, z, 0.32, 2.2, hex("#b9e84a"), 6, hex("#d6ff70")); }
      // headers along the aisle
      const [h0x, h0z] = ro.at(-52, -1.2), [h1x, h1z] = ro.at(54, -1.2), [b0x, b0z] = ro.at(-52, 1.2), [b1x, b1z] = ro.at(54, 1.2);
      base.tube([h0x, y0 + 3.2, h0z], [h1x, y0 + 3.2, h1z], 0.45, hex("#8f88ff"), 8); base.tube([b0x, y0 + 3.2, b0z], [b1x, y0 + 3.2, b1z], 0.4, hex("#ff8a3d"), 8);
      // floor
      const f = fp[501513128]; for (const t of WORLD.earcut(f)) base.tri([f[t[0]][0] * M, y0, f[t[0]][1] * M], [f[t[1]][0] * M, y0, f[t[1]][1] * M], [f[t[2]][0] * M, y0, f[t[2]][1] * M], hex("#8a9496"), 5); // a pale epoxy floor, lit from inside (seen in the cutaway)
    }
    // ---- pretreatment: two rows of open filter cells (shape from the 2020 drawing; illustrative)
    {
      const pt = frame(fp[1204979185]), y0 = tops[1204979185].base + 0.3, a = pt.a;
      for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 8; k++) {
        const [x, z] = pt.at(-34 + k * 9.6, side * 8);
        base.box(x, y0, z, 4.4, 3.2, 6.4, a, hex("#9aa29f"), hex("#a8b0ad"));
        base.box(x, y0 + 2.9, z, 3.9, 0.02, 5.9, a, hex("#1a4448"), hex("#1f4d52")); // water in the open cells, below the rim
      }
      const [g0x, g0z] = pt.at(-38, 0), [g1x, g1z] = pt.at(40, 0); base.tube([g0x, y0 + 1.6, g0z], [g1x, y0 + 1.6, g1z], 0.5, hex("#3fb6ff"), 8);
      const f = fp[1204979185]; for (const t of WORLD.earcut(f)) base.tri([f[t[0]][0] * M, y0, f[t[0]][1] * M], [f[t[1]][0] * M, y0, f[t[1]][1] * M], [f[t[2]][0] * M, y0, f[t[2]][1] * M], hex("#7e8789"), 5);
    }
    // ---- product water: vessels on the deck (seen in the aerial) and two storage tanks (illustrative)
    {
      const pw = frame(fp[1308033480]), top = tops[1308033480].top;
      for (let k = 0; k < 5; k++) { const [x0, z0] = pw.at(-12 + k * 5, -6), [x1, z1] = pw.at(-12 + k * 5, 6); base.tube([x0, top + 1.4, z0], [x1, top + 1.4, z1], 1.3, hex("#7fb8d8"), 10, 255, true); }
      // storage tanks: shell, seam bands, a shallow cone roof, a caged ladder
      for (const [x, z] of [[86, 41], [91, 47]]) {
        const X = x * M, Z = z * M, y = G.top(x, z), R = 6.5, Hh = 9;
        base.cyl(X, y, Z, R, Hh, hex("#bfc4c1"), 24, hex("#b6bcb9"));
        for (const by of [3, 6]) base.tube([X, y + by, Z], [X, y + by + 0.18, Z], R + 0.04, hex("#b8bdba"), 24);
        for (let k = 0; k < 24; k++) { const a0 = k / 24 * 6.2832, a1 = (k + 1) / 24 * 6.2832; base.tri([X + Math.cos(a1) * R, y + Hh, Z + Math.sin(a1) * R], [X + Math.cos(a0) * R, y + Hh, Z + Math.sin(a0) * R], [X, y + Hh + 1.3, Z], hex("#c6ccc9")); }
        const lx = X + R + 0.35; base.box(lx, y, Z - 0.3, 0.05, Hh + 1, 0.05, 0, hex("#7a8084")); base.box(lx, y, Z + 0.3, 0.05, Hh + 1, 0.05, 0, hex("#7a8084"));
        for (let r = 0.4; r < Hh; r += 0.45) base.box(lx, y + r, Z, 0.04, 0.05, 0.3, 0, hex("#8a9094"));
        // a floodlight on the tank's rim, facing the yard, so the tanks don't vanish at night
        base.box(X - R * 0.6, y + Hh + 0.2, Z - R * 0.6, 0.35, 0.25, 0.25, 0.8, hex("#d8d8d0"), hex("#d8d8d0"), 3); lamps.push([X - R * 0.9, y + Hh + 0.6, Z - R * 0.9, 1]);
      }
    }
    // ---- intake as built in 2024: 11 traveling screens on the south shore, floating debris barrier
    for (let i = 0; i < 11; i++) {
      const x = (-66.5 + i * 1.75) * M, z = 8.2 * M;
      built.box(x, -2.5, z + 2, 1.5, 5, 4.2, 0, hex("#a7aca8"));
      built.box(x, 0.4, z - 1.4, 1.05, 5.8, 0.18, 0, hex("#3a4a52"));
      built.box(x, 6.2, z - 1.2, 1.2, 0.9, 0.7, 0, hex("#5e7d8f"));
      built.box(x, 2.5, z + 2, 1.5, 0.3, 4.2, 0, hex("#b8bdb9"));
    }
    // the floating debris barrier: a thin line on the water with orange floats along it
    { const pt = (t) => [(-69 + 25 * t) * M, 0.3, (6 - Math.sin(t * Math.PI) * 6.5) * M];
      for (let i = 0; i < 40; i++) built.tube(pt(i / 40), pt((i + 1) / 40), 0.12, hex("#c9cbc4"), 5);
      for (let i = 0; i <= 64; i++) { const p = pt(i / 64); built.cyl(p[0], 0.05, p[2], 0.34, 0.42, hex(i % 2 ? "#e8932e" : "#f0b23a"), 6); } }
    // the 2020 design: wedgewire screens in the lagoon, pipes to shore, barrier around them
    for (let i = 0; i < 4; i++) { const x = (-56 + i * 3) * M, z = -16 * M; design.tube([x - 2.5, 0.35, z], [x + 2.5, 0.35, z], 1.1, hex("#9aa7ad"), 10, 255, true); design.tube([x, 0.2, z + 1], [(-57 + i * 0.6) * M, 0.6, 8 * M], 0.5, hex("#6f7c82"), 6); }
    for (const [a, b] of [[[-62, -24], [-44, -24]], [[-44, -24], [-44, -8]], [[-44, -8], [-62, -8]], [[-62, -8], [-62, -24]]]) for (let t = 0; t < 1; t += 0.08) design.box((a[0] + (b[0] - a[0]) * t) * M, 0, (a[1] + (b[1] - a[1]) * t) * M, 0.9, 0.55, 0.9, 0, hex("#ff9f3a"));
    // ---- pump stations
    // a concrete plinth, stucco walls, a roof coping, louvred vents on the long walls, a roll-up door and a man door on the end,
    // roof vents (illustrative)
    const station = (x, z, n, col) => {
      const y = G.top(x, z), a = 0.42, X = x * M, Z = z * M, ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [X + u * ca - v * sa, Z + u * sa + v * ca];
      base.box(X, y - 0.4, Z, 8.35, 1.0, 5.35, a, hex("#8e8a80"), hex("#9a968b"));
      base.box(X, y + 0.6, Z, 8, 3.9, 5, a, hex("#d4cdbd"), hex("#8f9691"));
      base.box(X, y + 4.5, Z, 8.25, 0.4, 5.25, a, hex("#7c837f"), hex("#878e8a"));
      base.box(X, y + 0.6, Z, 8.04, 0.35, 5.04, a, hex("#a59d8c"));
      for (const s of [-1, 1]) for (const u of [-5, 0, 5]) {
        const [lx, lz] = at(u, s * 5.05); base.box(lx, y + 1.9, lz, 1.3, 1.5, 0.05, a, hex("#3e474b"));
        for (let k = 0; k < 5; k++) { const [sx, sz] = at(u, s * 5.1); base.box(sx, y + 2.0 + k * 0.29, sz, 1.25, 0.07, 0.06, a, hex("#a3acae")); }
      }
      { const [dx, dz] = at(8.05, -1.2); base.box(dx, y + 0.6, dz, 0.06, 3.0, 2.0, a, hex("#76828a")); for (let k = 1; k < 10; k++) { const [rx, rz] = at(8.1, -1.2); base.box(rx, y + 0.6 + k * 0.3, rz, 0.04, 0.04, 2.0, a, hex("#5d686f")); } }
      { const [dx, dz] = at(8.05, 2.8); base.box(dx, y + 0.6, dz, 0.06, 2.2, 0.55, a, hex("#4f6a7a")); }
      for (const u of [-4, 3]) { const [vx, vz] = at(u, 0); base.box(vx, y + 4.9, vz, 0.9, 0.7, 0.9, a, hex("#9aa0a3"), hex("#b0b6b8")); }
      for (let i = 0; i < n; i++) { const px = (x - 3 + i * 2.2) * M, pz = (z - 4.5) * M; base.cyl(px, y, pz, 1.1, 2.2, hex(col), 10); base.cyl(px, y + 2.2, pz, 0.7, 1.6, hex("#4a5a66"), 8); }
    };
    station(-54, 19, 4, "#2f7fb8"); station(-68, 24, 3, "#b8962f");
    // ---- pipes along the water flows, on supports, with flanges and valves (routes illustrative)
    // painted steel, only faintly tinted: the colored flow lines on top carry the color, so the pipes don't read as giant colored tubes
    const PIPE = { sea: [1.1, "#6a7880"], filt: [0.95, "#72748a"], drink: [0.9, "#6e8288"], brine: [0.8, "#80766c"], dil: [1.3, "#7e7a68"] };
    const traces = {};
    for (const f of FLOWS) {
      const pipe = PIPE[f.id];
      const y = f.y ?? (pipe ? 1.4 + pipe[0] + 0.35 : 2);
      traces[f.id] = trace(f.pts, G, y, !!f.water);
      if (!pipe) continue;
      const t = trace(f.pts, G, 1.4, false, 2), P = t.P, r = pipe[0], col = hex(pipe[1]);
      for (let i = 0; i + 1 < P.length; i++) base.tube(P[i], P[i + 1], r, col, 8);
      for (let d = 6; d < t.len; d += 12) { const q = WORLD.along(t, d, [0, 0, 0, 0, 0]); const g = G.top(q[0] / M, q[2] / M); base.box(q[0], g, q[2], 0.35, q[1] - r - g, 0.35, 0, hex("#6b7175")); base.tube([q[0] - q[3] * 0.15, q[1], q[2] - q[4] * 0.15], [q[0] + q[3] * 0.15, q[1], q[2] + q[4] * 0.15], r * 1.22, hex("#59606a"), 8); }
      for (const d of [t.len * 0.3, t.len * 0.72]) { const q = WORLD.along(t, d, [0, 0, 0, 0, 0]); base.box(q[0], q[1] - r * 1.3, q[2], 0.9, r * 2.6, 0.9, Math.atan2(q[4], q[3]), hex("#c84a3a")); base.tube([q[0], q[1] + r * 1.3, q[2]], [q[0], q[1] + r * 1.3 + 0.9, q[2]], 0.12, hex("#888"), 5); base.tube([q[0] - 0.7, q[1] + r * 1.3 + 0.9, q[2]], [q[0] + 0.7, q[1] + r * 1.3 + 0.9, q[2]], 0.08, hex("#c84a3a"), 5); }
    }
    // ---- power line: poles along the route
    { const t = traces.power; for (let d = 0; d <= t.len; d += 26) { const q = WORLD.along(t, d, [0, 0, 0, 0, 0]); const g = G.top(q[0] / M, q[2] / M); base.cyl(q[0], g, q[2], 0.22, q[1] - g + 0.6, hex("#6d5a46"), 6); base.box(q[0], q[1] + 0.3, q[2], 1.6, 0.18, 0.12, Math.atan2(q[4], q[3]) + Math.PI / 2, hex("#5a4a3a")); } }
    // ---- switchyard south of the plant (seen in the aerial): gantries and transformers
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) {
      const x = (46 + i * 9) * M, z = (66 + j * 8.2) * M; if (!inside([x / M, z / M])) continue;
      const g = G.top(x / M, z / M);
      const steel = hex("#6f767b");
      base.box(x - 5, g, z, 0.22, 9, 0.22, 0, steel); base.box(x + 5, g, z, 0.22, 9, 0.22, 0, steel); base.box(x, g + 8.6, z, 5.2, 0.3, 0.22, 0, steel);
      if ((i + j) % 2 === 0) { base.box(x, g, z + 4, 1.6, 2.6, 1.1, 0, hex("#5d6a5c"), hex("#4d584c")); base.cyl(x - 1, g + 2.6, z + 4, 0.14, 1.1, hex("#8a8578"), 6); base.cyl(x + 1, g + 2.6, z + 4, 0.14, 1.1, hex("#8a8578"), 6); }
    }
    // ---- lamps: Carlsbad Boulevard both sides, the plant's floodlights, the parking lot
    const blvd = findFlow("traffic").pts; // midway between the mapped carriageways
    const near = (L, x, z, d) => { for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < d) return true; } return false; };
    const mainRail = S.rail.filter((r) => r.name).map((r) => r.pts);
    const lampAt = (x, z, h, warm = true) => { if (BRIDGE_ZONE(x, z)) return; const g = G.top(x, z); base.cyl(x * M, g, z * M, 0.12, h, hex("#3c4146"), 5); base.box(x * M, g + h, z * M, 0.5, 0.25, 0.3, 0, hex("#d8d8d0"), hex("#d8d8d0"), 3); lamps.push([x * M, g + h - 0.2, z * M, warm ? 1 : 0]); };
    for (const side of [-7.3, 7.3]) { const t = trace(offset(blvd, side), G, 0); for (let d = side > 0 ? 0 : 18; d < t.len; d += 36) { const q = WORLD.along(t, d, [0, 0, 0, 0, 0]); if (G(q[0] / M, q[2] / M) > 0.5) lampAt(q[0] / M, q[2] / M, 9); } }
    for (let i = 0; i < S.boundary.length; i++) { const a = S.boundary[i], b = S.boundary[(i + 1) % S.boundary.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 4; d < L; d += 16) { const t = d / L, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; lampAt(x, z, 10, false); } }
    for (const [x, z] of [[-20, 10], [0, 12], [-20, 30], [0, 30], [16, 22], [-40, 46], [-74, -18], [-60, 16]]) lampAt(x, z, 8);
    // ---- trees where the aerial is dark green (illustrative shapes), reeds along the lagoon's edges, boats
    const trees = [];
    if (aerialPixels) {
      const { data, w, h } = aerialPixels, ex = E.east - E.west, ez = E.south - E.north;
      for (let k = 0; k < 16000 && trees.length < 300; k++) {
        const x = E.west + rnd() * ex, z = E.north + rnd() * ez, px = Math.floor((x - E.west) / ex * w), pz = Math.floor((z - E.north) / ez * h), o = (pz * w + px) * 4;
        const r = data[o], g = data[o + 1], b = data[o + 2];
        if (!(g > r + 4 && g > b && g < 120 && r < 110)) continue;
        if (G(x, z) < 2.5 || inPoly(S.boundary, x, z)) continue; // not on the beach or the water's edge
        if (x > -82 && x < -8 && z > -2 && z < 36) continue; // keep the intake screens and pump stations in view
        if (BRIDGE_ZONE(x, z)) continue;
        // none on the beach side of the Boulevard (palms only right along it), or on the jetties
        { let bx = null; for (let i = 1; i < blvd.length; i++) { const a = blvd[i - 1], b = blvd[i]; if ((a[1] - z) * (b[1] - z) <= 0 && a[1] !== b[1]) bx = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } if (bx !== null && x < bx - 7) continue; }
        if (near(blvd, x, z, 7) || mainRail.some((p) => near(p, x, z, 4))) continue; // nor on the road or the tracks
        if (S.jetties.some((j) => inPoly(j, x, z) || j.some((p) => Math.hypot(p[0] - x, p[1] - z) < 6))) continue;
        if (trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 3)) continue;
        trees.push([x, z]);
      }
    }
    // the same tree shapes as the landscape around (wide.js): rounded canopies, some Torrey pines, palms along the Boulevard
    for (const [x, z] of trees) {
      const palms = Math.abs(x + 95) < 22 && z > -80 && z < 125, k = palms && rnd() < 0.45 ? 2 : rnd() < 0.18 ? 1 : 0;
      WIDE_BUILD.tree(base, x * M, G.top(x, z), z * M, k, 0.85 + rnd() * 0.5);
    }
    let reeds = 0;
    for (let r = 1; r + 1 < G.R && reeds < 700; r++) for (let c = 1; c + 1 < G.C && reeds < 700; c++) {
      if (G.water(c, r)) continue;
      const x = G.x0 + c * G.st, z = G.z0 + r * G.st;
      if (x < -140 || x > 20 || z > 14 || inPoly(S.boundary, x, z)) continue; // the lagoon's shores
      if (!(G.water(c - 1, r) || G.water(c + 1, r) || G.water(c, r - 1) || G.water(c, r + 1))) continue;
      if (G.H[r * G.C + c] > 2.2) continue;
      for (let k = 0; k < 4; k++) { const X = (x + rnd() * 2 - 1) * M, Z = (z + rnd() * 2 - 1) * M, y = Math.max(G(X / M, Z / M), 0.1), hgt = 1.2 + rnd() * 1.2, l = rnd() * 6.28; base.tri([X - 0.15, y, Z], [X + 0.15, y, Z], [X + Math.cos(l) * 0.4, y + hgt, Z + Math.sin(l) * 0.4], hex(rnd() < 0.5 ? "#6f7a45" : "#8a8650")); base.tri([X, y, Z - 0.15], [X, y, Z + 0.15], [X + Math.sin(l) * 0.3, y + hgt * 0.9, Z + Math.cos(l) * 0.3], hex("#7d8248")); reeds++; }
    }
    for (const [x, z, a] of [[-92, -58, 0.4], [-88, -60, 0.5], [-84, -56, 0.3], [-95, -52, 0.6], [-70, -96, 1.6], [-48, -70, 1.4], [-30, -100, 0.2], [-110, -90, 1.1]]) {
      const X = x * M, Z = z * M; base.box(X, -0.3, Z, 3.2, 1.0, 1.1, a, hex("#e9ece8"), hex("#d0d6d6")); base.box(X - Math.cos(a) * 0.8, 0.7, Z - Math.sin(a) * 0.8, 1.2, 0.9, 0.8, a, hex("#c7ced2"), hex("#9fb0b8"));
      if (rnd() < 0.6) base.cyl(X + Math.cos(a) * 0.6, 0.7, Z + Math.sin(a) * 0.6, 0.06, 7, hex("#d8d8d8"), 4);
    }
    return { base, built, design, lamps, traces, trees, blvd, bridgeY, onBridge: BRIDGE_ZONE };
  }
  return { build };
})();
