// Emitters shared by the static scene and the per-frame bots. Every part goes into the current
// sink (static arrays at load, the dynamic buffer each frame), so the same rig code serves both.
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hypot = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c), atan2 = Math.atan2, floor = Math.floor, sqrt = Math.sqrt;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let RS = 1; const rnd = () => ((RS = (RS * 16807) % 2147483647) - 1) / 2147483646, seed = s => { RS = Math.abs(s | 0) % 2147483646 || 1; };
// palette: the shared bot finish (ceramic, wood, brass), the city and the holiday
const SD2 = [-1, 1];
const C = {
  shell: [.93, .92, .9], shellW: [.96, .95, .93], wood: [.46, .28, .15], woodD: [.26, .15, .08], brass: [.78, .58, .28], silver: [.72, .74, .77], alu: [.62, .64, .67],
  eye: [.02, .025, .03], white: [1, 1, 1], snow: [.78, .8, .87], ice: [.6, .86, .82], water: [.02, .03, .04],
  brick: [.4, .19, .12], brickL: [.5, .27, .17], glassB: [.09, .12, .17], conc: [.46, .45, .46], pave: [.47, .46, .47], stone: [.52, .5, .5], granite: [.36, .35, .37],
  road: [.07, .07, .085], bike: [.1, .33, .17], green: [.05, .15, .08], fir: [.04, .14, .08], firL: [.07, .19, .1], bark: [.15, .1, .07], soil: [.1, .07, .05],
  iron: [.03, .03, .035], metal: [.24, .25, .27], dark: [.04, .04, .05],
  red: [.5, .04, .04], redB: [.75, .08, .06], gold: [.85, .62, .22], cream: [.85, .8, .7], plaster: [.62, .55, .46], plasterC: [.55, .56, .6], walnut: [.3, .18, .1],
  warm: [1, .62, .3], warm2: [1, .74, .46], candle: [1, .66, .28], silverL: [.78, .84, 1], futureL: [.42, .48, .62], gold2: [1, .8, .4],
  green1: [.18, .95, .38], amber: [1, .62, .18], led: [1, .86, .7], cool: [.7, .8, 1],
  tarp: [.1, .14, .27], car1: [.42, .08, .07], car2: [.2, .22, .25], car3: [.6, .6, .62], car4: [.1, .14, .3],
};
// a sink holds three instance arrays (box, cylinder, sphere); dynamic sinks share one buffer in three regions
const sink = (caps, shared) => {
  if (shared) { const f = new Float32Array((caps[0] + caps[1] + caps[2]) * 16); return { f: [f, f, f], o: [0, caps[0], caps[0] + caps[1]], cap: caps, n: [0, 0, 0] }; }
  return { f: caps.map(c => new Float32Array(c * 16)), o: [0, 0, 0], cap: caps, n: [0, 0, 0] };
};
let SK = null, GL = null;
function E(k, x, y, z, yaw, sx, sy, sz, tap, c, mat, em, sd, hh, w) {
  const s = SK, i = s.n[k]; if (i >= s.cap[k]) return; s.n[k] = i + 1;
  const f = s.f[k], o = (s.o[k] + i) * 16;
  f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = yaw; f[o + 4] = sx; f[o + 5] = sy; f[o + 6] = sz; f[o + 7] = tap;
  f[o + 8] = c[0]; f[o + 9] = c[1]; f[o + 10] = c[2]; f[o + 11] = mat; f[o + 12] = em; f[o + 13] = sd; f[o + 14] = hh; f[o + 15] = w;
}
// box: base at y, size sx/sy/sz; cyl: base at y, radius r, height h; sph: centre at y, diameters
const box = (x, y, z, sx, sy, sz, c, mat = 0, yaw = 0, tap = 0, em = 0, tilt = 0) => E(0, x, y, z, yaw, sx, sy, sz, tap, c, mat, em, 0, sy, tilt);
const cyl = (x, y, z, r, h, c, mat = 0, tap = 0, em = 0, tilt = 0, yaw = 0) => E(1, x, y, z, yaw, r * 2, h, r * 2, tap, c, mat, em, 0, h, tilt);
const cylE = (x, y, z, rx, h, rz, c, mat = 0, yaw = 0, tap = 0, em = 0, tilt = 0) => E(1, x, y, z, yaw, rx * 2, h, rz * 2, tap, c, mat, em, 0, h, tilt);
const sph = (x, y, z, sx, sy, sz, c, mat = 0, yaw = 0, em = 0, tilt = 0) => E(2, x, y - sy * .5, z, yaw, sx, sy, sz, 0, c, mat, em, 0, sy, tilt);
// glass panes go to their own static sink (drawn in the transparent pass)
const glass = (x, y, z, sx, sy, sz, a = .06, yaw = 0, k = 0, tap = 0) => { const s = SK; SK = GL; E(k, x, y, z, yaw, sx, sy, sz, tap, C.glassB, 6, a, 0, sy, 0); SK = s; };
// sprites: x y z size r g b kind (0 glow, 1 snow, 2 flicker, 3 smoke, 4 steam)
let SP = null;
const spr = (x, y, z, s, c, k = 0, i = 1) => { const a = SP; if (a.n * 8 >= a.f.length) return; const o = a.n++ * 8, f = a.f; f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = s; f[o + 4] = c[0] * i; f[o + 5] = c[1] * i; f[o + 6] = c[2] * i; f[o + 7] = k; };
// static lights: x y z radius r g b intensity, plus a kind (0 steady, 1 gas flame, 2 smart LED, 3 candle)
const LT = { f: new Float32Array(640 * 8), k: new Uint8Array(640), n: 0 };
const light = (x, y, z, r, c, i, kind = 0) => { if (LT.n >= 640) return; const o = LT.n * 8; LT.f.set([x, y, z, r, c[0], c[1], c[2], i], o); LT.k[LT.n++] = kind; };
// a local frame for multi-part props and bots: forward is local +X, yaw turns it
const F = { x: 0, y: 0, z: 0, r: 0, c: 1, s: 0 };
const frame = (x, y, z, r) => { F.x = x; F.y = y; F.z = z; F.r = r; F.c = cos(r); F.s = sin(r); };
const fx = (lx, lz) => F.x + lx * F.c + lz * F.s, fz = (lx, lz) => F.z - lx * F.s + lz * F.c;
const lbox = (lx, ly, lz, sx, sy, sz, c, mat = 0, dy = 0, tap = 0, em = 0, tilt = 0) => box(fx(lx, lz), F.y + ly, fz(lx, lz), sx, sy, sz, c, mat, F.r + dy, tap, em, tilt);
const lcyl = (lx, ly, lz, rx, h, rz, c, mat = 0, dy = 0, tap = 0, em = 0, tilt = 0) => cylE(fx(lx, lz), F.y + ly, fz(lx, lz), rx, h, rz, c, mat, F.r + dy, tap, em, tilt);
const lsph = (lx, ly, lz, sx, sy, sz, c, mat = 0, dy = 0, em = 0, tilt = 0) => sph(fx(lx, lz), F.y + ly, fz(lx, lz), sx, sy, sz, c, mat, F.r + dy, em, tilt);
const lspr = (lx, ly, lz, s, c, k = 0, i = 1) => spr(fx(lx, lz), F.y + ly, fz(lx, lz), s, c, k, i);
// a limb leaning forward (+X) by angle a: tilt about local X after turning a quarter
const lfwd = (lx, ly, lz, r, h, c, a, mat = 0, tap = 0, side = 0) => lcyl(lx, ly, lz, r, h, r, c, mat, PI / 2 + side, tap, 0, a);
// the tip of such a limb
const tipX = (lx, h, a) => lx + sin(a) * h, tipY = (ly, h, a) => ly + cos(a) * h;
// smooth path through points, sampled every step metres
function trail(pts, step) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[min(pts.length - 1, i + 2)];
    const n = max(1, Math.ceil(hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t, cr = (a, b, c, d) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
// a polyline with arc length, for bots and the tour
function route(pts, step = 1) {
  const p = trail(pts, step), x = new Float32Array(p.length), z = new Float32Array(p.length), s = new Float32Array(p.length);
  for (let i = 0; i < p.length; i++) { x[i] = p[i][0]; z[i] = p[i][1]; s[i] = i ? s[i - 1] + hypot(x[i] - x[i - 1], z[i] - z[i - 1]) : 0; }
  return { x, z, s, len: s[p.length - 1] };
}
const RP = { x: 0, z: 0, dx: 1, dz: 0 };
function along(R, d) {
  d = clamp(d, 0, R.len); let lo = 0, hi = R.s.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.s[m] <= d) lo = m; else hi = m; }
  const seg = R.s[hi] - R.s[lo] || 1, t = (d - R.s[lo]) / seg;
  RP.x = R.x[lo] + (R.x[hi] - R.x[lo]) * t; RP.z = R.z[lo] + (R.z[hi] - R.z[lo]) * t;
  const dx = R.x[hi] - R.x[lo], dz = R.z[hi] - R.z[lo], l = hypot(dx, dz) || 1; RP.dx = dx / l; RP.dz = dz / l;
  return RP;
}
