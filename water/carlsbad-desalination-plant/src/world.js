/* World builder: the site's data (map units of 2 m, +X east, +Z south) as meshes in meters. Materials (the vertex color's alpha):
   0 water, 1 ground under the aerial, 2 lit windows, 3 lamp heads, 4 roofs that lift for the cutaway, 5 self-lit accents, 255 plain. */
const WORLD = (() => {
  const M = 2;
  const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const rnd = (() => { let s = 7; const f = () => ((s = (s * 16807) % 2147483647) / 2147483647); f.restart = () => { s = 7; }; return f; })();
  function groundFn(S) {
    const g = S.ground, C = g.cols, R = g.rows, st = g.step, x0 = S.extents.west, z0 = S.extents.north;
    const H = new Float32Array(C * R), raw = g.h;
    for (let i = 0; i < C * R; i++) { const v = raw[i]; H[i] = v <= -30 ? -2.4 : v / 10; }
    const at = (c, r) => H[Math.min(R - 1, Math.max(0, r)) * C + Math.min(C - 1, Math.max(0, c))];
    const fn = (x, z) => {
      const fx = (x - x0) / st, fz = (z - z0) / st, c = Math.floor(fx), r = Math.floor(fz), tx = fx - c, tz = fz - r;
      return (at(c, r) * (1 - tx) + at(c + 1, r) * tx) * (1 - tz) + (at(c, r + 1) * (1 - tx) + at(c + 1, r + 1) * tx) * tz;
    };
    Object.assign(fn, { H, C, R, st, x0, z0 }); fn.water = (c, r) => raw[r * C + c] <= -30;
    fn.top = (x, z) => Math.max(fn(x, z), 0.15); // ground or water surface
    return fn;
  }
  const inPoly = (p, x, z) => { let ins = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; };
  function Mesh() {
    let f = new Float32Array(1 << 18), u = new Uint32Array(f.buffer), n = 0;
    const grow = () => { const g = new Float32Array(f.length * 2); g.set(f); f = g; u = new Uint32Array(f.buffer); };
    const pack = (c, m) => ((Math.min(255, Math.max(0, c[0] * 255)) | 0) | ((Math.min(255, Math.max(0, c[1] * 255)) | 0) << 8) | ((Math.min(255, Math.max(0, c[2] * 255)) | 0) << 16) | (m << 24)) >>> 0;
    const v = (p, nn, c, m) => { if (n + 7 > f.length) grow(); f[n] = p[0]; f[n + 1] = p[1]; f[n + 2] = p[2]; f[n + 3] = nn[0]; f[n + 4] = nn[1]; f[n + 5] = nn[2]; u[n + 6] = pack(c, m); n += 7; };
    const N = [0, 1, 0];
    const tri = (a, b, c, col, m = 255) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; N[0] = nx / l; N[1] = ny / l; N[2] = nz / l;
      v(a, N, col, m); v(b, N, col, m); v(c, N, col, m);
    };
    const quad = (a, b, c, d, col, m) => { tri(a, b, c, col, m); tri(a, c, d, col, m); };
    // box centered on (x, z), from y0 up h, half sizes hx, hz, turned by a around Y
    const box = (x, y0, z, hx, h, hz, a, col, top, m = 255, mt) => {
      const cs = Math.cos(a), sn = Math.sin(a), P = (dx, y, dz) => [x + dx * cs - dz * sn, y, z + dx * sn + dz * cs];
      const p = [P(-hx, y0, -hz), P(hx, y0, -hz), P(hx, y0, hz), P(-hx, y0, hz)], q = p.map((s) => [s[0], y0 + h, s[2]]);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(p[i], p[j], q[j], q[i], col, m); }
      quad(q[3], q[2], q[1], q[0], top || col, mt ?? m);
    };
    // cylinder between two points
    const tube = (a, b, r, col, seg = 8, m = 255, caps = false) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, d = [dx / L, dy / L, dz / L];
      let e = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      let s1 = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; const l1 = Math.hypot(...s1); s1 = s1.map((x) => x / l1);
      const s2 = [d[1] * s1[2] - d[2] * s1[1], d[2] * s1[0] - d[0] * s1[2], d[0] * s1[1] - d[1] * s1[0]];
      const ring = (c, k) => { const t = (k / seg) * 6.2832, co = Math.cos(t) * r, si = Math.sin(t) * r; return [c[0] + s1[0] * co + s2[0] * si, c[1] + s1[1] * co + s2[1] * si, c[2] + s1[2] * co + s2[2] * si]; };
      for (let k = 0; k < seg; k++) {
        const a0 = ring(a, k), a1 = ring(a, k + 1), b0 = ring(b, k), b1 = ring(b, k + 1);
        const nn = [(a0[0] + a1[0]) / 2 - a[0], (a0[1] + a1[1]) / 2 - a[1], (a0[2] + a1[2]) / 2 - a[2]]; const nl = Math.hypot(...nn) || 1; nn[0] /= nl; nn[1] /= nl; nn[2] /= nl;
        v(a0, nn, col, m); v(b0, nn, col, m); v(b1, nn, col, m); v(a0, nn, col, m); v(b1, nn, col, m); v(a1, nn, col, m);
        if (caps) { tri(b, b0, b1, col, m); tri(a, a1, a0, col, m); }
      }
    };
    const cyl = (x, y0, z, r, h, col, seg = 12, top, m = 255) => { tube([x, y0, z], [x, y0 + h, z], r, col, seg, m); for (let i = 0; i < seg; i++) { const a0 = (i / seg) * 6.2832, a1 = ((i + 1) / seg) * 6.2832; tri([x, y0 + h, z], [x + Math.cos(a1) * r, y0 + h, z + Math.sin(a1) * r], [x + Math.cos(a0) * r, y0 + h, z + Math.sin(a0) * r], top || col, m); } };
    return { v, tri, quad, box, tube, cyl, get n() { return n; }, out: () => f.slice(0, n), count: () => n / 7 };
  }
  function earcut(p) {
    const idx = p.map((_, i) => i), out = [];
    let area = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) area += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]);
    const s = area > 0 ? 1 : -1, cr = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * s;
    let guard = 0;
    while (idx.length > 3 && guard++ < 5000) {
      let cut = false;
      for (let i = 0; i < idx.length; i++) {
        const a = p[idx[(i + idx.length - 1) % idx.length]], b = p[idx[i]], c = p[idx[(i + 1) % idx.length]];
        if (cr(a, b, c) <= 0) continue;
        let ok = true;
        for (const k of idx) { const q = p[k]; if (q === a || q === b || q === c) continue; if (cr(a, b, q) > 0 && cr(b, c, q) > 0 && cr(c, a, q) > 0) { ok = false; break; } }
        if (!ok) continue;
        out.push([idx[(i + idx.length - 1) % idx.length], idx[i], idx[(i + 1) % idx.length]]); idx.splice(i, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (idx.length === 3) out.push(idx.slice());
    return out;
  }
  // ---- ground: smooth normals, draped with the aerial (material 1); skirt and a dark table below ----
  function terrain(S, G, mesh) {
    const { C, R, st, x0, z0, H } = G;
    const P = (c, r) => [(x0 + c * st) * M, H[r * C + c], (z0 + r * st) * M];
    const nrm = new Float32Array(C * R * 3);
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const hl = H[r * C + Math.max(0, c - 1)], hr = H[r * C + Math.min(C - 1, c + 1)], hu = H[Math.max(0, r - 1) * C + c], hd = H[Math.min(R - 1, r + 1) * C + c];
      let nx = hl - hr, ny = 2 * st * M, nz = hu - hd; const l = Math.hypot(nx, ny, nz); nrm.set([nx / l, ny / l, nz / l], (r * C + c) * 3);
    }
    const tint = [0.55, 0.6, 0.55];
    const vtx = (c, r) => mesh.v(P(c, r), [nrm[(r * C + c) * 3], nrm[(r * C + c) * 3 + 1], nrm[(r * C + c) * 3 + 2]], tint, 1);
    for (let r = 0; r + 1 < R; r++) for (let c = 0; c + 1 < C; c++) { vtx(c, r); vtx(c, r + 1); vtx(c + 1, r + 1); vtx(c, r); vtx(c + 1, r + 1); vtx(c + 1, r); }
    // a skirt down the map's edges, colored by the surrounding land-use map (material 1 at the photo's edge), which closes any
    // small step to the landscape around it; the sea, lakes and landscape beyond come from wide.js
    const y0 = -9, ed = [0.5, 0.5, 0.45];
    const sk = (a, b) => { const n = [b[2] - a[2], 0, a[0] - b[0]], l = Math.hypot(n[0], n[2]) || 1; n[0] /= l; n[2] /= l; mesh.v(a, n, ed, 1); mesh.v(b, n, ed, 1); mesh.v([b[0], y0, b[2]], n, ed, 1); mesh.v(a, n, ed, 1); mesh.v([b[0], y0, b[2]], n, ed, 1); mesh.v([a[0], y0, a[2]], n, ed, 1); };
    for (let c = 0; c + 1 < C; c++) for (const r of [0, R - 1]) sk(P(c, r), P(c + 1, r));
    for (let r = 0; r + 1 < R; r++) for (const c of [0, C - 1]) sk(P(c, r), P(c, r + 1));
  }
  // cut: for the cutaway halls, the wall above this sill height is material 7, hidden (and ghosted) while the roof is lifted
  function extrude(mesh, G, fp, h, wall, roof, mRoof = 255, windows, cut) {
    let base = 1e9; for (const p of fp) base = Math.min(base, G(p[0], p[1]));
    base = Math.max(base, 0.2);
    const top = base + h, P = (p, y) => [p[0] * M, y, p[1] * M];
    for (let i = 0; i < fp.length; i++) {
      const a = fp[i], b = fp[(i + 1) % fp.length];
      // cut walls: the wall to just under the cut, a pale band marking the cut edge, then the upper wall (material 7)
      if (cut) { mesh.quad(P(a, base - 0.6), P(b, base - 0.6), P(b, base + cut - 0.35), P(a, base + cut - 0.35), wall); mesh.quad(P(a, base + cut - 0.35), P(b, base + cut - 0.35), P(b, base + cut), P(a, base + cut), [0.93, 0.94, 0.9]); mesh.quad(P(a, base + cut), P(b, base + cut), P(b, top), P(a, top), wall, 7); }
      else mesh.quad(P(a, base - 0.6), P(b, base - 0.6), P(b, top), P(a, top), wall);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) * M;
      if (windows && L > 6) {
        // a band of windows on each floor, set just off the wall
        const nx = -(b[1] - a[1]) * M / L, nz = (b[0] - a[0]) * M / L, off = 0.06;
        for (let fy = base + 2.2; fy + 1.2 < top - 0.5; fy += windows) {
          const n = Math.floor(L / 4.5);
          for (let k = 0; k < n; k++) {
            const t0 = (k + 0.25) / n, t1 = (k + 0.75) / n;
            const A = [a[0] * M + (b[0] - a[0]) * M * t0, a[1] * M + (b[1] - a[1]) * M * t0], B = [a[0] * M + (b[0] - a[0]) * M * t1, a[1] * M + (b[1] - a[1]) * M * t1];
            const lit = rnd() < 0.55, col = lit ? hex("#ffcf8a") : hex("#2a3f48");
            for (const sg of [1, -1]) mesh.quad([A[0] + nx * off * sg, fy, A[1] + nz * off * sg], [B[0] + nx * off * sg, fy, B[1] + nz * off * sg], [B[0] + nx * off * sg, fy + 1.1, B[1] + nz * off * sg], [A[0] + nx * off * sg, fy + 1.1, A[1] + nz * off * sg], col, lit ? 2 : 255);
          }
        }
      }
    }
    for (const t of earcut(fp)) mesh.tri(P(fp[t[0]], top), P(fp[t[1]], top), P(fp[t[2]], top), roof, mRoof);
    return { base, top };
  }
  // a strip along a polyline (map units) at a height above the ground; w in meters
  function strip(mesh, G, pts, w, col, lift = 0.12, clip, dash, m = 255) {
    let run = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      if (clip && !clip(a) && !clip(b)) continue;
      const dx = (b[0] - a[0]) * M, dz = (b[1] - a[1]) * M, L = Math.hypot(dx, dz) || 1, nx = (-dz / L) * w / 2, nz = (dx / L) * w / 2;
      const segs = Math.max(1, Math.ceil(L / (dash ? dash : 6)));
      for (let k = 0; k < segs; k++) {
        run++;
        if (dash && run % 2) continue;
        const t0 = k / segs, t1 = (k + (dash ? 0.999 : 1)) / segs;
        const x0 = a[0] * M + dx * t0, z0 = a[1] * M + dz * t0, x1 = a[0] * M + dx * t1, z1 = a[1] * M + dz * t1;
        if (clip && !clip([x0 / M, z0 / M])) continue;
        const y0 = G.top(x0 / M, z0 / M) + lift, y1 = G.top(x1 / M, z1 / M) + lift;
        mesh.quad([x0 - nx, y0, z0 - nz], [x0 + nx, y0, z0 + nz], [x1 + nx, y1, z1 + nz], [x1 - nx, y1, z1 - nz], col, m);
      }
    }
  }
  // offset a polyline sideways by d map units
  function offset(pts, d) {
    return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [p[0] - (dz / L) * d, p[1] + (dx / L) * d]; });
  }
  // resample a polyline into points every `step` meters with heights; returns {P, D, len}
  function trace(pts, G, y = 2.2, water = false, step = 3) {
    const P = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * M, k = Math.max(1, Math.ceil(L / step));
      for (let j = 0; j < k; j++) { const t = j / k, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; P.push([x * M, (water ? 0.15 : G.top(x, z)) + y, z * M]); }
    }
    const e = pts[pts.length - 1]; P.push([e[0] * M, (water ? 0.15 : G.top(e[0], e[1])) + y, e[1] * M]);
    if (!water) for (let it = 0; it < 6; it++) for (let i = 1; i + 1 < P.length; i++) P[i][1] = Math.max(P[i][1], (P[i - 1][1] + P[i + 1][1]) / 2);
    let d = 0; const D = [0];
    for (let i = 1; i < P.length; i++) { d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); D.push(d); }
    return { P, D, len: d };
  }
  // flow lines: [center, tangent, dist, side, flow index, 0] — 6 vertices a segment
  function flowLines(flows) {
    let n = 0; for (const f of flows) n += (f.tr.P.length - 1) * 6;
    const out = new Float32Array(n * 10); let o = 0;
    const put = (p, t, d, side, fi) => { out[o] = p[0]; out[o + 1] = p[1]; out[o + 2] = p[2]; out[o + 3] = t[0]; out[o + 4] = t[1]; out[o + 5] = t[2]; out[o + 6] = d; out[o + 7] = side; out[o + 8] = fi; out[o + 9] = 0; o += 10; };
    flows.forEach((f, fi) => {
      const { P, D } = f.tr;
      const T = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1; return [dx / L, dy / L, dz / L]; });
      for (let i = 0; i + 1 < P.length; i++) {
        put(P[i], T[i], D[i], -1, fi); put(P[i + 1], T[i + 1], D[i + 1], -1, fi); put(P[i + 1], T[i + 1], D[i + 1], 1, fi);
        put(P[i], T[i], D[i], -1, fi); put(P[i + 1], T[i + 1], D[i + 1], 1, fi); put(P[i], T[i], D[i], 1, fi);
      }
    });
    return out;
  }
  // a point and direction a distance along a trace
  function along(tr, d, out) {
    const { P, D } = tr; d = Math.max(0, Math.min(tr.len, d));
    let lo = 0, hi = D.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (D[mid] <= d) lo = mid; else hi = mid; }
    const t = (d - D[lo]) / ((D[hi] - D[lo]) || 1), a = P[lo], b = P[hi];
    out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t;
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; out[3] = (b[0] - a[0]) / l; out[4] = (b[2] - a[2]) / l;
    return out;
  }
  return { M, hex, rnd, groundFn, inPoly, Mesh, earcut, terrain, extrude, strip, offset, trace, flowLines, along };
})();
