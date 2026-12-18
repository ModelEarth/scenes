// Tech Square on 5th Street, Midtown Atlanta, at night in winter, as a Festival of Lights for A Christmas Carol.
// Footprints and heights from OpenStreetMap (© OpenStreetMap contributors, ODbL), via goals/world/energy/tech-square-map.js,
// in metres with the origin at the square's centre, +X east and +Z south. 5th Street runs east-west along Z = 36.4.
// Three Spirits: Christmas Present (gold) fills the square, the hotel and the cafes; Christmas Past (silver) glows over the
// oldest trees and stone lanterns along TSRB and the Global Learning Center; Christmas Yet to Come is the fog-wrapped west edge.
const ST = { z: 36.4, n: 29.4, s: 43.4 };          // 5th Street centre and curbs
const SQ = { x0: -21.6, x1: 22, z0: -23.2, z1: 21 }; // the square
const STAIR = [-13.6, -10.9, -37.8, -23.2];        // the stair down under the Centergy One corner (a third the slope's width)
const LOW = { x0: -66, x1: 58, z0: -49, z1: -37.8, y: -4.23 }; // the lower road it comes down to, east-west under the buildings
const NWS = { z0: -23.2, z1: -37.4, rise: 1.8 };   // the slope up between TSRB and Centergy One, then a level terrace
const nwY = z => NWS.rise * clamp((NWS.z0 - z) / (NWS.z0 - NWS.z1), 0, 1);
const ZONE = { future: -96, past: -24 };            // west of future: Yet to Come; future..past: Past; east: Present
const zoneCol = x => x < ZONE.future ? C.futureL : x < ZONE.past ? C.silverL : C.warm;
const TREE = { x: 0, z: -2, h: 17 };
const GF = 4.6; // ground-floor height
const M = (ux, uz) => [(ux - 38) * 4, (uz + 8.5) * 4];
// far buildings around the square: [x0, x1, z0, z1, height (data units of 4 m), 0 brick 1 glass 2 deck]
const FAR = [
  [59, 86, 9, 25, 4.67, 0], [58.8, 67, 3.2, 9, 4.67, 1], [58.4, 86.8, -18.8, -1.1, 3.4, 1], [38.1, 53.2, -34.4, -28.1, 24.5, 1], [59, 86.3, -30.2, -21.8, 8, 1],
  [17.2, 52.9, -71.3, -43.4, 17.1, 1], [17.3, 31.4, -51.6, -28.3, 4.5, 2], [72.3, 86.3, -42.9, -38.3, 16, 1], [75.6, 86.8, -71.1, -50.5, 24, 1],
  [76.9, 85.8, 29.7, 46.4, 29.73, 1], [58.8, 76.9, 40.6, 45.9, 6, 1], [46.5, 51.6, 29, 46, 4.67, 1], [74, 86.3, 50.8, 66.5, 13.5, 1], [39, 52, 51, 80.5, 17.1, 1],
  [98.4, 108.4, -10.9, 13, 16.25, 0], [94.3, 122.5, -31.2, -17.9, 5.4, 1], [94, 117.6, 18, 46.9, 5.44, 2], [29.5, 47, 24.6, 46, 4.5, 2], [57.8, 71.3, 50.6, 80.9, 5.4, 1],
  [-2, 14, -50, -40, 3, 0], [-10, 4, -60, -52, 2.5, 0], [-26, -12, -40, -27, 2.2, 0],
];
const FOOT = []; // building footprints and roof tops, for the blizzard snow
const bld = (x0, x1, z0, z1, y0, h, c, mat, sd, lyo = 0) => (FOOT.push([min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1), y0 + h]), E(0, (x0 + x1) / 2, y0, (z0 + z1) / 2, 0, x1 - x0, h, z1 - z0, 0, c, mat, 0, sd, lyo + h, lyo));

// ---- Victorian gas lamp (1840s): fluted iron post, ladder bar, four-sided glass lantern, flickering flame ----
function lampV(x, z, c = C.warm, int = 9) {
  cyl(x, 0, z, .26, .5, C.iron, 13, .2); cyl(x, .45, z, .3, .08, C.iron, 13);
  cyl(x, .5, z, .085, 2.95, C.iron, 13, .3); for (let k = 0; k < 6; k++) cyl(x + cos(k) * .075, .55, z + sin(k) * .075, .018, 2.6, C.iron, 13, .3);
  cyl(x, 1.1, z, .12, .06, C.iron, 13); cyl(x, 3.32, z, .13, .1, C.iron, 13);
  box(x, 3.05, z, .95, .05, .05, C.iron, 13); for (const k of SD2) sph(x + k * .47, 3.075, z, .07, .07, .07, C.iron, 13);
  box(x, 3.42, z, .24, .05, .24, C.iron, 13);
  for (const a of SD2) for (const b of SD2) box(x + a * .2, 3.47, z + b * .2, .03, .55, .03, C.iron, 13, 0, 0, 0, 0);
  glass(x, 3.47, z, .4, .55, .4, .05, 0, 0, -.2);
  box(x, 3.62, z, .07, .18, .07, c, 4, 0, .5, 7);
  box(x, 4.02, z, .58, .28, .58, C.iron, 13, 0, 1); sph(x, 4.36, z, .1, .1, .1, C.iron, 13);
  spr(x, 3.72, z, 1.2, c, 2, .9); spr(x, 3.72, z, .35, c, 2, 3);
  light(x, 3.7, z, 15, c, int, 1);
}
// ---- smart LED streetlight on the curb (brightens as bots or cars pass) ----
function lampLED(x, z, dir) {
  const lc = x < ZONE.future ? C.futureL : x < ZONE.past ? C.silverL : C.led, li = x < ZONE.future ? 1.5 : x < ZONE.past ? 5 : 8;
  cyl(x, 0, z, .12, 7.8, C.metal, 13, .3); box(x, 7.6, z + dir * 1.1, .1, .1, 2.3, C.metal, 13);
  box(x, 7.45, z + dir * 2.1, .36, .14, .85, C.metal, 13); box(x, 7.43, z + dir * 2.1, .3, .02, .75, lc, 4, 0, 0, 3 * li / 8);
  spr(x, 7.35, z + dir * 2.1, .7, lc, 0, .9 * li / 8);
  light(x, 7.2, z + dir * 2.1, 22, lc, li, 2);
}
// ---- bare winter tree, frost along every branch, warm string lights ----
function treeBare(x, z, s, lightsC = C.warm, n = 5, glowI = 2.2, yb = 0) {
  const sd = x * 7.31 + z * 3.17;
  cyl(x, yb, z, .14 * s, 3.4 * s, C.bark, 0, .45);
  for (let i = 0; i < n; i++) {
    const yaw = sd + i * TAU / n + sin(sd + i) * .3, tl = .55 + .2 * sin(sd * 3 + i), y0 = yb + (2.3 + .25 * i) * s, L = (2.4 + .6 * sin(sd + i * 2)) * s;
    cylE(x, y0, z, .085 * s, L, .085 * s, C.bark, 0, yaw, .55, 0, tl);
    const dx = sin(tl) * sin(yaw), dz = sin(tl) * cos(yaw), dy = cos(tl);
    for (const k of SD2) { const f = .55 + .15 * k, bx = x + dx * L * f, by = y0 + dy * L * f, bz = z + dz * L * f; cylE(bx, by, bz, .04 * s, 1.5 * s, .04 * s, C.bark, 0, yaw + k * .7, .6, 0, tl + .25); for (const j of SD2) cylE(bx + dx * .4 * s, by + dy * .4 * s, bz + dz * .4 * s, .018 * s, .8 * s, .018 * s, C.bark, 0, yaw + k * .7 + j * .9, .5, 0, tl - .1 + j * .3); }
    for (let j = 1; j <= 4; j++) { const f = j / 4.4; spr(x + dx * L * f, y0 + dy * L * f + .05, z + dz * L * f, .12, lightsC, 2, glowI * 1.3); }
  }
}
// ---- a slab whose top surface runs from (za, ya) to (zb, yb) in a north-south section, w wide, h thick ----
function ramp(x, za, ya, zb, yb, w, h, c, mat = 0) {
  if (za > zb) { let t = za; za = zb; zb = t; t = ya; ya = yb; yb = t; }
  const dz = zb - za, dy = yb - ya, t = atan2(-dy, dz); box(x, (ya + yb) / 2 - h * cos(t), (za + zb) / 2 - h * sin(t), w, h, hypot(dz, dy), c, mat, 0, 0, 0, t);
}
// ---- flush tree planter: granite edge level with the paving, iron grate, snowy soil ----
function planter(x, z, w = 2.6) {
  box(x, -.02, z, w, .046, w, C.granite, 17); box(x, -.01, z, w - .3, .04, w - .3, C.soil, 12);
}
// ---- the great tree: Victorian, tall, candles, glass baubles, ribbon, a star (topped by the owl drone) ----
const SWP = [0, 0, 0];
const SKIRT = [.36, .025, .03]; // deep red velvet
function greatTree() {
  const { x, z, h } = TREE;
  // a round red skirt: a low flat drum, gold-edged, and a low cone on it rising to the trunk
  cyl(x, 0, z, 3.6, .1, SKIRT, 22); cyl(x, .02, z, 3.63, .055, C.gold, BR); cyl(x, .1, z, 2.5, .48, SKIRT, 22, .84);
  cyl(x, .3, z, .45, h * .2, C.bark);
  for (let k = 0; k < 7; k++) {
    const y = h * (.1 + k * .12), r = h * (.29 - k * .037) * (1 + .07 * sin(k * 2.7)), n = 28 - k * 2;
    cyl(x, y, z, r * .74, h * .23, k & 1 ? C.fir : C.firL, 18, .92);
    for (let j = 0; j < n; j++) { const a = j * TAU / n + k * .7 + sin(j * 3.7) * .12, L = r * (.72 + .14 * sin(j * 5.3 + k)); E(1, x + cos(a) * r * .3, y + h * .09, z + sin(a) * r * .3, atan2(cos(a), sin(a)), .9 - k * .07, L * .92, .7 - k * .05, .8, j & 1 ? C.firL : C.fir, 18, 0, 1, L * .92, (k ? 2.38 : 2.1) + .1 * sin(j * 2.1 + k)); }
  }
  seed(11);
  for (let k = 0; k < 120; k++) {
    const f = k / 120, y = h * (.14 + .78 * f), r = (h * .28 * (1 - f) + .5) * .97, a = k * 2.4;
    const px = x + cos(a) * r, pz = z + sin(a) * r;
    if (k % 3 === 0) { const c = [C.redB, C.gold, C.silver, C.fir][k % 4]; sph(px, y, pz, .19, .19, .19, c, BR, 0, .1); }
    else if (k % 3 === 1) { cyl(px, y - .05, pz, .035, .2, C.cream); spr(px, y + .2, pz, .16, C.candle, 2, 2); }
    else spr(px, y, pz, .2, k % 7 ? C.warm2 : C.redB, 2, 1.8);
  }
  // ribbon swags hung between bows round five tiers
  for (let k = 0; k < 5; k++) { const yb = h * (.2 + k * .14), f = (yb / h - .16) / .74, n = 9 - k;
    for (let j = 0; j < n; j++) { const a0 = (j + k * .5) * TAU / n, a1 = a0 + TAU / n;
      const sw = u => { const a = a0 + (a1 - a0) * u, yy = yb - sin(u * PI) * 1.05, rr = h * .25 * (1 - (yy / h - .16) / .74) + .35; SWP[0] = x + cos(a) * rr; SWP[1] = yy; SWP[2] = z + sin(a) * rr; };
      for (let s = 0; s < 14; s++) { sw(s / 14); const px = SWP[0], py = SWP[1], pz = SWP[2]; sw((s + 1) / 14); const dx = SWP[0] - px, dy = SWP[1] - py, dz = SWP[2] - pz, hl = hypot(dx, dz); box(px + dx / 2, py + dy / 2 - .035, pz + dz / 2, .05, .05, hypot(hl, dy) + .03, C.redB, 7, atan2(dx, dz), 0, .2, -atan2(dy, hl)); }
      const rr = h * .25 * (1 - f) + .4; sph(x + cos(a0) * rr, yb + .05, z + sin(a0) * rr, .34, .26, .2, C.gold, BR, -a0 + PI / 2); } }
  // the star: five glowing arms
  for (let k = 0; k < 5; k++) box(x, h * .965, z, .14, .7, .06, C.gold2, 4, 0, .8, 5, k * TAU / 5);
  spr(x, h * .985, z, 1.8, C.gold2, 0, .8); light(x, h * .98, z, 14, C.gold2, 10);
  light(x, h * .4, z + 5, 13, C.warm, 12); light(x, h * .4, z - 5, 13, C.warm, 9); light(x - 5, 2, z, 10, C.warm, 6); light(x, 1.2, z + 4, 9, C.warm2, 7); light(x + 5, 2, z, 10, C.warm, 6);
  // big wrapped presents under the boughs (which droop to about 1 m at 4.6 m out): a ring on the skirt and a lower
  // ring on the snow at its edge, each facing the trunk, give or take, all the way round (the penguins bring more)
  seed(23);
  const ring = (f, r, w, hh, d, k, top, y0) => { const px = x + cos(f) * r, pz = z + sin(f) * r, a = -f + (rnd() - .5) * .5; gift(px, pz, w, hh, d, a, k, y0);
    if (top) gift(px + (rnd() - .5) * .15, pz + (rnd() - .5) * .15, w * (.5 + rnd() * .15), hh * (.45 + rnd() * .2), d * (.5 + rnd() * .15), a + (rnd() - .5) * 1.2, k + 3, y0 + hh); };
  for (let i = 0; i < 14; i++) { const f = i * TAU / 14 + .1; ring(f, 3.05, .75 + rnd() * .3, .6 + rnd() * .4, .7 + rnd() * .3, i, i % 3 === 0, .1); }
  for (let i = 0; i < 17; i++) { const f = (i + .5) * TAU / 17 + .1; ring(f, 4.05 + rnd() * .2, .6 + rnd() * .25, .42 + rnd() * .28, .6 + rnd() * .25, i + 2, 0, 0); }
}
// a wrapped present: paper, a ribbon both ways round it and a bow of two loops on top
const PAPER = [C.redB, C.fir, C.gold, C.cream, [.08, .16, .42], C.silver, [.42, .08, .26]], RIBBON = [C.gold, C.redB, C.cream, C.gold];
function gift(px, pz, w, hh, d, a, k, y0 = 0) {
  const c = PAPER[k % 7], rb = c === C.gold ? C.redB : RIBBON[k % 4], rm = rb === C.gold ? BR : 0, s = min(w, d), t = s * .12, sa = sin(a), ca = cos(a);
  box(px, y0, pz, w, hh, d, c, c === C.gold || c === C.silver ? BR : 0, a);
  box(px, y0, pz, w + .014, hh + .008, t, rb, rm, a); box(px, y0, pz, t, hh + .008, d + .014, rb, rm, a);
  for (const j of SD2) sph(px + sa * j * s * .1, y0 + hh + s * .1, pz + ca * j * s * .1, s * .1, s * .2, s * .26, rb, rm, a, 0, j * .8);
  sph(px, y0 + hh + .02, pz, s * .13, s * .09, s * .13, rb, rm, a);
}
// ---- garland along a run with red ribbon bows and warm bulbs ----
function garland(ax, az, bx, bz, y, sag = .25, bulbs = 1, sc = 1) {
  const L = hypot(bx - ax, bz - az), n = max(2, Math.round(L / .32));
  for (let i = 0; i <= n; i++) { const t = i / n, s = sin(fract(t * L / 2.4) * PI) * sag; sph(ax + (bx - ax) * t, y - s, az + (bz - az) * t, .24 * sc, .2 * sc, .24 * sc, i & 1 ? C.fir : C.firL, 0); if (bulbs && i % 3 === 1) spr(ax + (bx - ax) * t, y - s - .08, az + (bz - az) * t, .14, C.warm2, 2, 2.6); }
  for (let d = 0; d <= L; d += 2.4) { const t = d / L; sph(ax + (bx - ax) * t, y + .05, az + (bz - az) * t, .26, .2, .14, C.redB, 0, atan2(bz - az, bx - ax), .35); }
}
const fract = v => v - floor(v);
// ---- wreath on a door: ring of fir with red bow and gold ---
function wreath(x, y, z, yaw) {
  frame(x, y, z, yaw);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; lsph(0, sin(a) * .3, cos(a) * .3, .12, .16, .16, k & 1 ? C.fir : C.firL); }
  lsph(0, -.32, 0, .1, .14, .26, C.redB); lsph(.03, .3, 0, .08, .08, .08, C.gold, BR);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3; lsph(.04, sin(a) * .3, cos(a) * .3, .06, .06, .06, C.redB, BR, 0, .4); }
}
// ---- a storefront run: mullions, kick plate, transom, glass, doors, candles in every window, garland ----
// along: 'x' (facade at z=c) or 'z' (facade at x=c); out: +1/-1 toward the street; doors: positions along the run
const SNOWB = [.92, .94, 1];
const SEDUM = [[.2, .28, .14], [.32, .3, .14], [.36, .18, .12], [.14, .24, .16]];
const SIGNS = [[.95, .55, .25], [.35, .75, .45], [.9, .3, .22], [.95, .82, .55], [.55, .7, .95]];
function storefront(along, c, a0, a1, out, doors = [], doorKind = 'glass', bronze = C.walnut) {
  const n = max(1, Math.round((a1 - a0) / 2.4)), bw = (a1 - a0) / n;
  const P = (a, off = 0) => along === 'x' ? [a, c + out * off] : [c + out * off, a];
  const yawF = along === 'x' ? 0 : PI / 2;     // run direction
  const yawOut = along === 'x' ? (out > 0 ? -PI / 2 : PI / 2) : (out > 0 ? 0 : PI); // local +X faces out
  const run = (a, b, y, h, d, col, mat = 0, off = 0) => { const [x0, z0] = P((a + b) / 2, off); box(x0, y, z0, b - a, h, d, col, mat, yawF); };
  run(a0, a1, 0, .45, .28, C.granite, 17); run(a0, a1, 3.48, .16, .22, bronze, 13); run(a0, a1, 4.45, .18, .3, bronze, 13);
  for (let i = 0; i <= n; i++) { const [x0, z0] = P(a0 + i * bw); box(x0, 0, z0, .14, GF, .24, bronze, 13, yawF); }
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + .5) * bw, door = doors.some(d => abs(d - a) < bw / 2);
    const [gx, gz] = P(a, 0);
    glass(gx, 3.64, gz, bw - .14, .8, .03, .05, yawF);
    if (!door) {
      glass(gx, .45, gz, bw - .14, 3.03, .03, .05, yawF);
      const [cx, cz] = P(a, -.35); box(cx, .45, cz, bw - .2, .06, .3, C.cream, 50); cyl(cx, .51, cz, .035, .2, C.cream, 50); cyl(cx, .51, cz, .07, .03, C.brass, 58);
      spr(cx, .78, cz, .2, C.candle, 2, 2.4);
    } else {
      const dw = min(1.1, bw - .5);
      for (const k of SD2) { const [jx, jz] = P(a + k * (dw / 2 + .06)); box(jx, 0, jz, .12, 2.6, .2, bronze, 13, yawF); }
      const [hx, hz] = P(a); box(hx, 2.55, hz, dw + .3, .12, .2, bronze, 13, yawF);
      glass(hx, 2.67, hz, bw - .14, .8, .03, .05, yawF);
      for (const k of SD2) { const [sx, sz] = P(a + k * (dw / 2 + .55)); glass(sx, .45, sz, (bw - dw) / 2 - .2, 3.03, .03, .05, yawF); }
      if (doorKind === 'wood') {
        const [dx, dz] = P(a, .02); box(dx, 0, dz, dw, 2.52, .07, C.woodD, 9, yawF);
        const [qx, qz] = P(a, .03); glass(qx, 1.35, qz, dw * .6, .9, .02, .1, yawF);
        const [kx, kz] = P(a, .1); sph(kx, 1.25, kz, .12, .12, .07, C.brass, BR, yawF); cyl(kx, 1.08, kz, .07, .015, C.brass, BR, 0, 0, PI / 2, yawOut + PI / 2);
      } else {
        const [dx, dz] = P(a, .02); glass(dx, .05, dz, dw - .08, 2.45, .03, .07, yawF);
        for (const k of SD2) { const [fx0, fz0] = P(a + k * dw / 2, .02); box(fx0, 0, fz0, .07, 2.52, .07, bronze, 13, yawF); }
        box(hx, .02, hz, dw, .08, .08, bronze, 13, yawF);
        const [bx, bz] = P(a, .1); box(bx, 1.05, bz, dw * .7, .05, .05, C.brass, BR, yawF);
      }
      const [wx, wz] = P(a, .14); wreath(wx, 1.85, wz, yawOut);
      // shop signs: a lit name board over the door and a blade sign on an iron bracket
      const sc = SIGNS[(abs(a * 7 + c * 3) | 0) % SIGNS.length], [nx, nz] = P(a, .16); box(nx, 3.0, nz, dw + .9, .34, .06, sc, 4, yawF, 0, 1.1); box(nx, 2.97, nz, dw + 1, .4, .04, C.brass, BR, yawF);
      const [px, pz] = P(a + dw / 2 + .75, .55), [ix, iz] = P(a + dw / 2 + .75, .5); box(ix, 3.55, iz, .04, .04, 1, C.iron, 13, yawF); box(px, 2.95, pz, .07, .55, .75, C.cream, 0, yawF); box(px, 3.05, pz, .08, .32, .55, sc, 4, yawF, 0, .9);
    }
  }
  const [g0x, g0z] = P(a0, .3), [g1x, g1z] = P(a1, .3); garland(g0x, g0z, g1x, g1z, 3.75, .28);
}
// ---- an interior room behind a storefront ----
// faces: which sides are glass; others become walls. fill(x0,x1,z0,z1) adds the furnishings.
const ROOMS = [];
function room(x0, x1, z0, z1, faces, floorC, floorM, wallC, lc, li, fill) {
  ROOMS.push([min(x0, x1), max(x0, x1), min(z0, z1), max(z0, z1)]);
  box((x0 + x1) / 2, -.04, (z0 + z1) / 2, x1 - x0, .08, z1 - z0, floorC, 50 + floorM);
  const wall = (ax, az, bx, bz) => box((ax + bx) / 2, 0, (az + bz) / 2, max(.2, abs(bx - ax)), GF, max(.2, abs(bz - az)), wallC, 50);
  if (!faces.includes('N')) wall(x0, z0, x1, z0); if (!faces.includes('S')) wall(x0, z1, x1, z1);
  if (!faces.includes('W')) wall(x0, z0, x0, z1); if (!faces.includes('E')) wall(x1, z0, x1, z1);
  box((x0 + x1) / 2, GF - .25, (z0 + z1) / 2, x1 - x0 - .4, .05, z1 - z0 - .4, C.cream, 50);
  const nx = max(1, Math.round((x1 - x0) / 7)), nz = max(1, Math.round((z1 - z0) / 7));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const lx = x0 + (i + .5) * (x1 - x0) / nx, lz = z0 + (j + .5) * (z1 - z0) / nz;
    cyl(lx, GF - .32, lz, .3, .07, lc, 54, 0, 3); light(lx, 3.4, lz, 10, lc, li);
  }
  fill(x0, x1, z0, z1);
}
// furniture helpers (indoor materials = mat + 50)
const table = (x, z, w, d, c = C.walnut, h = .76) => { box(x, h - .05, z, w, .05, d, c, 59); for (const a of SD2) for (const b of SD2) box(x + a * (w / 2 - .06), 0, z + b * (d / 2 - .06), .05, h - .05, .05, C.woodD, 50); };
const chair = (x, z, yaw) => { box(x, 0, z, .42, .45, .42, C.wood, 50, yaw); box(x - cos(yaw) * .19, .45, z + sin(yaw) * .19, .06, .45, .42, C.wood, 50, yaw); };
const shelf = (x, z, w, h, yaw, books = 1) => { box(x, 0, z, w, h, .35, C.walnut, 59, yaw); if (books) { seed(x * 9 + z); for (let y = .35; y < h - .2; y += .45) for (let k = 0; k < 6; k++) box(x + cos(yaw) * (k / 6 - .42) * w, y, z - sin(yaw) * (k / 6 - .42) * w, w / 7, .3, .26, [[.45, .1, .08], [.1, .2, .3], [.55, .45, .2], [.15, .3, .15]][(k + floor(y * 3)) % 4], 50, yaw); } };
function smallTree(x, z, h, lit = 1) {
  cyl(x, 0, z, .35, .4, C.redB, 50); cyl(x, .4, z, .08, h * .2, C.bark, 50);
  for (let k = 0; k < 4; k++) cyl(x, .4 + h * (.12 + k * .19), z, h * (.26 - k * .05), h * .3, C.fir, 68, .9);
  for (let k = 0; k < 24; k++) { const f = k / 24, a = k * 2.4, r = h * .24 * (1 - f) + .15; spr(x + cos(a) * r, .5 + h * .85 * f, z + sin(a) * r, .17, k % 4 ? C.warm2 : C.redB, 2, 2 * lit); }
  box(x, .4 + h * .95, z, .1, .3, .03, C.gold2, 54, 0, .8, 4); spr(x, .5 + h * .98, z, .5, C.gold2, 0, 1);
  if (lit) light(x, h * .6, z, 7, C.warm, 4, 3);
}
// ---- the blizzard blanket: mat 21 boxes that rise with the snow depth (see 10-gpu.js) ----
// Laid in strips around every building and room so none shows indoors, a quarter as deep on the ploughed streets
// (cars keep driving), and on every roof. Strips follow the footprint edges exactly: no gaps against the walls.
function snowBlanket() {
  const X0 = -125, X1 = 95, Z0 = -75, Z1 = 140, R = [], roads = [[X0, X1, ST.n, ST.s], [62.8, 78.8, Z0, Z1], [-88, -72, Z0, Z1]];
  const add = r => { const a = max(r[0], X0), b = min(r[1], X1), c = max(r[2], Z0), d = min(r[3], Z1); if (a < b && c < d) R.push([a, b, c, d]); };
  FOOT.forEach(add); ROOMS.forEach(add); roads.forEach(add); add(STAIR);
  const zs = [...new Set([Z0, Z1, ...R.flatMap(r => [r[2], r[3]])])].filter(z => z >= Z0 && z <= Z1).sort((a, b) => a - b);
  for (let i = 0; i + 1 < zs.length; i++) {
    const za = zs[i], zb = zs[i + 1], zm = (za + zb) / 2, cov = R.filter(r => r[2] < zm && r[3] > zm).sort((p, q) => p[0] - q[0]);
    let x = X0; const strip = (a, b) => { if (b - a > .05) box((a + b) / 2, -.01, zm, b - a, 1, zb - za, C.snow, 21); };
    for (const r of cov) { strip(x, r[0]); x = max(x, r[1]); }
    strip(x, X1);
  }
  box((X0 + X1) / 2, -.19, ST.z, X1 - X0, .22, ST.s - ST.n, C.snow, 21);
  for (const cx of [70.8, -80]) for (const [a, b] of [[Z0, ST.n], [ST.s, Z1]]) box(cx, -.19, (a + b) / 2, 16, .22, b - a, C.snow, 21);
  for (const f of FOOT) if (f[1] - f[0] > 2 && f[3] - f[2] > 2) box((f[0] + f[1]) / 2, f[4] - .04, (f[2] + f[3]) / 2, f[1] - f[0] - .4, 1, f[3] - f[2] - .4, C.snow, 21);
}
// ---- the scene ----
function buildWorld() {
  SK = sink([40000, 20000, 20000]); GL = sink([3000, 40, 40]); SP = { f: new Float32Array(32000 * 8), n: 0 }; LT.n = 0;
  // ground, streets, curbs, sidewalks
  { const [x0, x1, , z1] = STAIR, g = (xa, xb, za, zb) => box((xa + xb) / 2, -1.16, (za + zb) / 2, xb - xa, 1, zb - za, C.snow, 3);
    // the ground, open over the stair down under the Centergy One corner and over the lower road it reaches
    g(-700, 700, z1, 700); g(-700, x0, LOW.z1, z1); g(x1, 700, LOW.z1, z1); g(-700, LOW.x0, LOW.z0, LOW.z1); g(LOW.x1, 700, LOW.z0, LOW.z1); g(-700, 700, -700, LOW.z0); }
  box(0, -1.15, ST.z, 1400, 1, ST.s - ST.n, C.road, 5); box(70.8, -1.14, 0, 16, 1, 1400, C.road, 5); box(-80, -1.14, 0, 16, 1, 1400, C.road, 5);
  for (const z of [ST.n, ST.s]) box(0, -.15, z, 1400, .175, .3, C.granite, 17);
  for (const [a, b] of [[-500, -88], [-72, 62.8], [78.8, 500]]) { box((a + b) / 2, -.02, (20.6 + ST.n) / 2, b - a, .04, ST.n - 20.6, C.pave, 17); box((a + b) / 2, -.02, (ST.s + 50.6) / 2, b - a, .04, 50.6 - ST.s, C.pave, 17); }
  box((SQ.x0 + SQ.x1) / 2, -.015, (SQ.z0 + SQ.z1) / 2, SQ.x1 - SQ.x0, .03, SQ.z1 - SQ.z0, C.stone, 10);
  // green protected bike lanes with planter dividers, lane lines
  for (const [z0, z1, pz] of [[26.7, 28.3, 28.8], [44.5, 46.1, 43.9]]) {
    box(-20, -.005, (z0 + z1) / 2, 180, .03, z1 - z0, C.bike, 5);
    for (let x = -105; x < 64; x += 7.5) { if (abs(x - 8) < 5) continue; box(x, 0, pz, 4.6, .42, .7, C.conc, 0); for (let k = 0; k < 4; k++) { const s = .4 + .18 * fract(sin(x * 3.1 + k * 7.7) * 43.7), sx = x - 1.6 + k * 1.05; sph(sx, .5, pz, s, s * .7, s * .9, [.12, .26, .13], 0); sph(sx + .15, .58, pz - .1, s * .7, s * .6, s * .6, [.1, .22, .11], 0); sph(sx, .5 + s * .3, pz, s * .7, s * .2, s * .6, C.snow, 3); } }
    for (const ez of [z0 + .1, z1 - .1]) box(-20, .012, ez, 180, .006, .09, C.cream, 0);
    for (let x = -100; x < 64; x += 24) { if (abs(x - 8) < 6) continue; const zc = (z0 + z1) / 2; for (const k of SD2) cyl(x + k * .42, .012, zc, .27, .006, C.cream, 0); box(x, .013, zc, .84, .006, .06, C.cream, 0, -.3); box(x + .55, .015, zc, .07, .006, .66, C.cream, 0, -.15); }
  }
  for (let x = -110; x < 200; x += 6) box(x, -.13, ST.z, 3, .02, .14, C.cream, 0);
  for (let z = ST.n + .9; z < ST.s - .4; z += 1.15) box(8, -.135, z, 3.6, .02, .55, C.cream, 0); // crosswalk
  // ---- the buildings facing the square, each with a lit ground floor behind glass ----
  // TSRB (west side of the square, brick)
  bld(-68.4, -21.6, -62, 20.8, GF, 23.3 - GF, C.brick, 2, 11, GF);
  bld(-68.4, -33.6, -62, 8.8, 0, GF, C.brick, 2, 12); bld(-33.6, -21.6, -62, -23.2, 0, GF, C.brick, 2, 13);
  // Centergy One (north side) and its east wing
  bld(-13.6, 14, -61.6, -23.2, GF, 65.3 - GF, C.glassB, 1, 21, GF); bld(-13.6, 14, -61.6, -38, 0, GF, C.glassB, 1, 22);
  bld(14, 60.4, -61.2, -23.2, 0, 56, C.glassB, 1, 23);
  // Centergy annex (east side)
  bld(22, 59.6, -23.2, 21.6, GF, 23 - GF, [.12, .14, .18], 1, 31, GF); bld(34, 59.6, -23.2, 9.6, 0, GF, C.glassB, 1, 32);
  // Global Learning Center and Georgia Tech Hotel across 5th Street
  bld(-70, -20, 50.2, 138, GF, 18.7 - GF, C.brickL, 2, 41, GF); bld(-70, -20, 62, 138, 0, GF, C.brickL, 2, 42);
  bld(-14, 56, 50.8, 132.4, GF, 34 - GF, C.brick, 2, 51, GF); bld(-14, 56, 64.8, 132.4, 0, GF, C.brick, 2, 52);
  // parapets
  for (const [x0, x1, z0, z1, h] of [[-68.4, -21.6, -62, 20.8, 23.3], [-13.6, 14, -61.6, -23.2, 65.3], [14, 60.4, -61.2, -23.2, 56], [22, 59.6, -23.2, 21.6, 23], [-70, -20, 50.2, 138, 18.7], [-14, 56, 50.8, 132.4, 34]])
  { box((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + .5, .7, z1 - z0 + .5, [.16, .15, .16], 0);
    // snow lips along the parapet tops, slightly overhanging and drifted
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, wx = x1 - x0 + .62, wz = z1 - z0 + .62;
    for (const k of SD2) { box(cx, h + .7, cz + k * (wz / 2 - .2), wx, .07, .4, C.snow, 3, 0, .2); box(cx + k * (wx / 2 - .2), h + .7, cz, .4, .07, wz, C.snow, 3, 0, .2); } }
  // far buildings: the tops of the city around the square, in haze; red aviation lights on the tallest
  FAR.forEach((b, i) => { const [x0, z0] = M(b[0], b[2]), [x1, z1] = M(b[1], b[3]), h = b[4] * 4; bld(x0, x1, z0, z1, 0, h, b[5] === 0 ? C.brick : b[5] === 1 ? C.glassB : C.conc, b[5] === 2 ? 0 : b[5] === 0 ? 2 : 1, 60 + i); box((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + .4, .6, z1 - z0 + .4, [.14, .13, .14], 0); if (h > 60) spr((x0 + x1) / 2, h + 1.2, (z0 + z1) / 2, 1.2, C.redB, 0, 3); if (b[5] === 2) for (let y = 3.2; y < h; y += 3.2) box((x0 + x1) / 2, y - .2, (z0 + z1) / 2, x1 - x0 + .3, .3, z1 - z0 + .3, [.4, .39, .38], 0); });
  seed(77); for (let i = 0; i < 110; i++) { const a = rnd() * TAU, r = 130 + rnd() * 300, x = cos(a) * r, z = sin(a) * r * .9; if (abs(z - ST.z) < 14 || (abs(x) < 110 && abs(z) < 140)) continue; const w2 = 14 + rnd() * 22, d2 = 12 + rnd() * 20, h = 9 + rnd() * 18; bld(x - w2 / 2, x + w2 / 2, z - d2 / 2, z + d2 / 2, -1, h, rnd() < .6 ? C.brick : C.conc, 2, 200 + i); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, r = 240 + (i % 3) * 60; bld(cos(a) * r - 15, cos(a) * r + 15, sin(a) * r - 15, sin(a) * r + 15, -1, 26 + (i * 37 % 60), C.glassB, 1, 90 + i); box(cos(a) * r, -1, sin(a) * r, 46, 9, 40, C.brick, 2, 0, 0, 0, 0); }

  // ---- interiors ----
  // Centergy One lobby: main entrance with turnstile and a single glass door each side, elevators, desk, tree
  room(STAIR[1], 14, -38, -23.2, ['S'], [.34, .32, .31], 17, C.plasterC, C.warm2, 2, (x0, x1, z0, z1) => {
    for (let i = 0; i < 4; i++) { const [ex] = LOBBY_ELEV[i]; box(ex, 0, z0 + .05, 1.8, 2.9, .08, [.2, .2, .22], 63); box(ex, 0, z0 + .2, .03, 2.4, .02, C.dark, 50); box(ex + 1.2, 1.1, z0 + .1, .14, .3, .04, C.brass, 58); box(ex + 1.2, 1.2, z0 + .13, .05, .05, .02, C.amber, 54, 0, 0, 2); box(ex, 2.8, z0 + .12, .5, .12, .04, C.amber, 54, 0, 0, 2); }
    box((x0 + x1) / 2, GF - .265, (z0 + z1) / 2, x1 - x0 - .5, .01, z1 - z0 - .5, [.3, .27, .24], 50); // darker acoustic ceiling
    box(x0 + .3, 0, -31, .6, 4.4, 14, [.3, .24, .2], 59); // wood feature wall
    for (let lx = x0 + 2; lx < x1 - 1; lx += 3.2) for (let lz = z0 + 2; lz < z1 - 1; lz += 3.4) { cyl(lx, GF - .27, lz, .16, .025, C.warm2, 54, 0, 3); spr(lx, GF - .32, lz, .35, C.warm2, 0, .6); spr(lx, .03, lz, .4 + .25 * fract(lx * .37 + lz * .11), C.warm2, 0, .1 + .12 * fract(lx * .53 + lz * .7)); }
    table(-8, -30.5, 3.6, 1, C.shellW, 1.05); box(-8, 0, -30.5, 3.5, 1, .9, C.walnut, 59); cyl(-9.2, 1.05, -30.4, .12, .04, C.brass, 58); cyl(-9.2, 1.05, -30.4, .02, .45, C.brass, 58); cyl(-9.2, 1.45, -30.4, .16, .14, C.warm2, 54, .4, 1.2); light(-8, 2.2, -29.8, 5, C.warm2, 1.4, 3);
    R.penguin(-5.5, -29.4, PI / 2 + .3, 0, 0, 1); RING_ON = 1;
    for (let i = 0; i < 5; i++) { const px = -10.4 + i * 4.15; if (px - 1.05 < x0) continue; box(px, 0, z0 + .12, 2.1, 4.3, .14, [.3, .19, .11], 59); for (let k = 0; k < 3; k++) box(px, .4 + k * 1.35, z0 + .2, 2.12, .05, .04, C.brass, 58); }
    smallTree(10.5, -33.5, 4.2);
    box(x1 - .3, 0, (z0 + z1) / 2, .3, 4.4, z1 - z0 - 1, [.3, .19, .11], 59); for (let k = 0; k < 7; k++) box(x1 - .48, .3, z0 + 1.6 + k * 1.9, .06, 3.8, .08, C.brass, 58); wreath(x1 - .55, 2.3, (z0 + z1) / 2, PI);
    for (const [sx, sz] of [[5.2, -32], [-4.4, -33.5]]) { box(sx, 0, sz, 2.4, .42, .8, C.walnut, 59); box(sx, .42, sz - .35, 2.4, .5, .1, C.walnut, 59); box(sx, 0, sz + 1.6, 1, .45, 1, C.granite, 67); sph(sx, .75, sz + 1.6, .9, .7, .9, C.firL, 68); } garland(x0 + .3, z0 + .3, x1 - .3, z0 + .3, 3.9, .3, 1, .6);
    for (const k of [-1, 1]) { box(k * 9, 0, -26.8, 3, .45, .9, C.walnut, 59); }
    // battery hand-off rack by the elevators, packs charged and waiting to ride up to the datacenter
    box(8.5, 0, -37.2, 2.2, 1.8, .7, C.metal, 63); for (let k = 0; k < 6; k++) { box(8.5, .2 + k * .27, -37.05, 1.067, .127, .483, C.alu, 63); box(8.75, .33 + k * .27, -36.82, .28, .01, .03, C.green1, 54, 0, 0, 3); }
  });
  // the main entrance: recessed canopy, central revolving turnstile (wings animate), single glass door each side
  { const z = -23.2;
    storefront('x', z, STAIR[1], -4.4, 1, [], 'glass', C.metal); storefront('x', z, 4.4, 14, 1, [], 'glass', C.metal);
    cyl(0, 0, z, 1.62, .04, C.metal, 13); cyl(0, 2.35, z, 1.66, .35, C.metal, 13); cyl(0, 0, z, .07, 2.4, C.brass, BR);
    glass(0, .04, z, 3.2, 2.32, 3.2, .04, 0, 1);
    for (const k of SD2) {
      const dx = k * 2.75;
      box(dx - .62, 0, z, .1, 2.7, .2, C.metal, 13); box(dx + .62, 0, z, .1, 2.7, .2, C.metal, 13); box(dx, 2.6, z, 1.34, .14, .2, C.metal, 13);
      glass(dx, .04, z + .02, 1.1, 2.52, .03, .07); box(dx, .04, z + .02, 1.12, .08, .06, C.metal, 13); box(dx + k * .4, 1.0, z + .1, .05, .6, .05, C.brass, BR);
      wreath(dx, 1.9, z + .16, -PI / 2);
      glass(k * 3.8, 2.75, z, 1.2, 1.7, .03, .05); glass(k * 2.75, 2.75, z, 1.2, 1.7, .03, .05);
    }
    box(0, 2.75, z, 2.2, .2, .2, C.metal, 13); glass(0, 2.95, z, 3.4, 1.5, .03, .05);
    box(0, 4.45, z + 1.8, 10, .25, 3.6, C.metal, 13); box(0, 4.42, z + 1.8, 9.6, .02, 3.2, C.warm2, 4, 0, 0, 1.2);
    box(0, 4.7, z + 3.58, 5, .4, .06, C.gold2, 4, 0, 0, 2.2); // the name band, glowing softly
    garland(-5, z + 3.62, 5, z + 3.62, 4.3, .35);
    for (const k of SD2) { cyl(k * 4.6, 0, z + 3.3, .09, 4.45, C.metal, 13); box(k * 6.2, 0, z + 1.6, 1.6, .5, .7, C.granite, 17); smallTree(k * 6.2, z + 1.6, 1.6, 1); }
    light(0, 4, z + 2, 10, C.warm2, 8);
  }
  // TSRB: StudioSquare virtual production studio and gallery facing the square; Christmas Past reading room on 5th
  room(-33.6, -21.6, -23.2, 0, ['E'], [.12, .12, .14], 17, [.08, .08, .1], C.cool, 4, (x0, x1, z0, z1) => {
    box(x0 + .35, 0, (z0 + z1) / 2, .2, 4.3, z1 - z0 - 3, C.white, 61); // LED volume wall
    box((x0 + x1) / 2, 4.2, (z0 + z1) / 2, x1 - x0 - 2, .12, z1 - z0 - 3, C.white, 61);
    cyl(-26, 0, -12, .5, .1, C.dark, 63); for (let k = 0; k < 3; k++) cyl(-26 + cos(k * 2.1) * .3, 0, -12 + sin(k * 2.1) * .3, .02, 1.5, C.dark, 63, 0, 0, .2);
    box(-26.2, 1.45, -12, .6, .35, .3, C.dark, 63); cyl(-26.6, 1.5, -12, .1, .35, C.dark, 63, 0, 0, PI / 2, PI / 2);
    for (const z of [-19, -5]) { cyl(-24, 0, z, .04, 2.4, C.dark, 63); box(-24.2, 2.4, z, .1, .9, .9, C.white, 54, 0, 0, 2.2); light(-24.6, 2.6, z, 7, C.cool, 3); }
    R.otter(-23.5, -8, PI, 0, 0, 0); garland(x1 - .3, z0 + .3, x1 - .3, z1 - .3, 3.9, .3);
  });
  storefront('z', -21.6, -23.2, 0, 1, [-11.6]);
  room(-33.6, -21.6, 0, 20.8, ['E', 'S'], [.36, .28, .2], 9, C.plaster, C.warm, 6, (x0, x1, z0, z1) => {
    // the charging alcove: most bots rest at their chargers through the winter night
    box(x0 + .25, 0, 9, .5, 2.4, 12, C.walnut, 59);
    RING_ON = 0; const rest = [['penguin', -32.3, 4], ['heron', -32.2, 6.6], ['tortoise', -32, 9.5], ['penguin', -32.3, 12], ['fox', -32, 14], ['beaver', -32.3, 16.5]];
    for (const [k, x, z] of rest) { box(x0 + .5, 1.3, z, .08, .3, .3, C.brass, 58); spr(x0 + .58, 1.45, z, .14, C.amber, 0, 2); if (k === 'tortoise') R.tortoise(x + .4, z, 0, 0, 0, 1); else if (k === 'heron') R.heron(x, z, 0, 0, 0); else if (k === 'fox') R.fox(x, z, 0, 0, 0, PI, 0, .8); else if (k === 'beaver') R.beaver(x, z, 0, 0, 0, 0); else R.penguin(x, z, 0, 0, 0); } RING_ON = 1;
    for (const z of [3, 8, 13]) { box(-25.5, 0, z, 1, 1.1, 1, C.cream, 50); sph(-25.5, 1.35, z, .5, .5, .5, [C.redB, C.gold, C.silver][z % 3], 58, 0, .2); }
    smallTree(-23.6, 17.6, 4.4); garland(x1 - .3, z0 + .3, x1 - .3, z1 - .3, 3.9, .3);
  });
  storefront('z', -21.6, 0, 20.8, 1, [10.4]); storefront('x', 20.8, -33.6, -21.6, 1, []);
  room(-68.4, -33.6, 8.8, 20.8, ['S'], [.3, .22, .16], 9, [.34, .32, .38], C.silverL, 5, (x0, x1, z0, z1) => {
    for (let x = x0 + 2; x < x1 - 2; x += 3.2) shelf(x, z0 + .4, 2.8, 3.2, 0);
    box(-51, 0, z0 + .45, 2.6, 1.6, .6, C.stone, 50); box(-51, .2, z0 + .7, 1.4, .9, .1, C.warm, 54, 0, 0, 3); light(-51, 1, z0 + 2, 6, C.warm, 4, 3); box(-51, 1.6, z0 + .45, 3, .12, .8, C.stone, 50);
    for (const x of [-60, -42]) { chair(x, 15, PI); chair(x + 2, 15, 0); table(x + 1, 15, 1, 1, C.walnut, .55); cyl(x + 1, .55, 15, .05, .25, C.cream, 50); spr(x + 1, .9, 15, .2, C.candle, 2, 2); }
    garland(x0 + .3, z1 - .4, x1 - .3, z1 - .4, 3.9, .3);
  });
  storefront('x', 20.8, -68.4, -33.6, 1, [-58, -44], 'wood');
  // annex: workspace and cafe facing the square; the Charge Bar battery store on 5th
  room(22, 34, -23.2, -1, ['W'], [.3, .3, .32], 17, C.plasterC, C.warm2, 5, (x0, x1, z0, z1) => {
    for (let z = z0 + 3; z < z1 - 2; z += 3.4) for (const x of [26, 30]) { table(x, z, 2.4, 1.1, C.shellW); box(x, .76, z - .3, .6, .4, .04, [.2, .35, .6], 54, 0, 0, 1.2); chair(x, z + .8, -PI / 2); }
    for (let z = z0 + 2; z < z1; z += 5) { cyl(33, 0, z, .35, .5, C.cream, 50); sph(33, 1.1, z, 1, 1.2, 1, C.green, 50); }
    garland(x0 + .3, z0 + .3, x0 + .3, z1 - .3, 3.9, .3);
  });
  storefront('z', 22, -23.2, -1, -1, [-12]);
  room(22, 34, -1, 21.6, ['W', 'S'], [.38, .3, .22], 9, [.55, .42, .3], C.warm, 7, (x0, x1, z0, z1) => {
    box(32.6, 0, 9, 1, 1.1, 12, C.walnut, 59); box(32.6, 1.1, 9, 1.1, .06, 12.2, C.cream, 50);
    glass(32.3, 1.16, 6, .6, .45, 3, .08); for (let k = 0; k < 8; k++) sph(32.3, 1.25, 4.8 + k * .35, .18, .1, .18, [C.gold, C.redB, C.cream][k % 3], 50);
    box(33.2, 1.16, 12, .5, .55, .5, C.brass, 58); box(33.6, 0, 9, .2, 3.2, 12, [.3, .2, .14], 59);
    for (const [x, z] of [[25, 3], [28.5, 3], [25, 8], [28.5, 8], [25, 13], [28.5, 13], [25, 18], [28.5, 18]]) { cyl(x, 0, z, .05, .74, C.iron, 63); cyl(x, .74, z, .42, .04, C.cream, 50); chair(x - .7, z, 0); chair(x + .7, z, PI); spr(x, .95, z, .18, C.candle, 2, 2); cyl(x, .78, z, .03, .12, C.cream, 50); }
    for (let z = 2; z < 20; z += 3.5) { cyl(30.5, 3.2, z, .01, 1.2, C.dark, 50); sph(30.5, 3.1, z, .35, .3, .35, C.warm2, 54, 0, 2.2); }
    smallTree(23.3, 19.6, 3.6); garland(x0 + .3, z0 + .3, x0 + .3, z1 - .3, 3.9, .3);
  });
  storefront('z', 22, -1, 21.6, -1, [8.5]); storefront('x', 21.6, 22, 34, 1, [28]);
  room(34, 59.6, 9.6, 21.6, ['S'], [.25, .26, .28], 17, [.2, .22, .25], C.cool, 5, (x0, x1, z0, z1) => {
    for (let x = 37; x < 57; x += 4.2) { box(x, 0, z0 + .6, 2.2, 2.2, .9, C.metal, 63); for (let k = 0; k < 6; k++) { box(x, .25 + k * .33, z0 + .75, 1.067, .127, .483, C.alu, 63); box(x + .3, .38 + k * .33, z0 + .98, .28, .01, .03, k < 4 ? C.green1 : C.amber, 54, 0, 0, 3); } }
    table(46, 16, 5, 1.2, C.shellW, 1); for (let k = 0; k < 3; k++) { box(44 + k * 2, 1, 16, 1.067, .127, .483, C.alu, 63); }
    R.tortoise(56, 18, PI, 0, 0, 1, 0); cyl(57.5, 0, 18, .12, 1.1, C.metal, 63); cyl(57.5, 1.1, 18, .17, .04, C.amber, 54, 0, 2.2);
    garland(x0 + .3, z1 - .4, x1 - .3, z1 - .4, 3.9, .3);
  });
  storefront('x', 21.6, 34, 59.6, 1, [46]);
  // across 5th: the Christmas Present workshop and feast hall, the hotel lobby with its tall tree in the window
  room(-14, 22, 50.8, 64.8, ['N'], [.4, .28, .16], 9, [.55, .38, .22], C.gold2, 9, (x0, x1, z0, z1) => {
    table(0, 58, 18, 1.6, C.walnut); box(0, .76, 58, 17.5, .02, 1.5, C.cream, 50);
    for (let x = -8.5; x <= 8.5; x += 1.4) { chair(x, 56.6, -PI / 2); chair(x, 59.4, PI / 2); cyl(x, .78, 57.6, .12, .03, C.cream, 50); }
    for (let x = -8; x <= 8; x += 2) { const k = (x / 2 + 4) | 0; if (k % 3 === 0) { sph(x, .95, 58, .6, .35, .45, [.6, .32, .12], 57); } else if (k % 3 === 1) { for (let j = 0; j < 5; j++) sph(x + (j % 3 - 1) * .15, .86 + (j > 2 ? .12 : 0), 58.2, .14, .14, .14, j & 1 ? C.redB : C.gold, 57); } else { cyl(x, .78, 58, .25, .3, C.brass, 58); sph(x, 1.15, 58, .4, .25, .4, [.7, .5, .25], 57); } cyl(x + 1, .78, 58.4, .03, .25, C.cream, 50); spr(x + 1, 1.12, 58.4, .2, C.candle, 2, 2.2); }
    for (let x = -12; x < 21; x += 7) { cyl(x, 2.7, 58, .05, 1.8, C.brass, 58); cyl(x, 2.65, 58, .9, .1, C.brass, 58); for (let k = 0; k < 6; k++) spr(x + cos(k) * .85, 2.95, 58 + sin(k) * .85, .2, C.candle, 2, 2.4); light(x, 2.7, 58, 9, C.gold2, 6, 3); }
    R.penguin(-2.5, 55.3, PI, 0, 0, 1); R.penguin(6.2, 55.2, PI + .5, 0, 0, 2); R.owl(-6.5, .78, 58, PI, 0);
    box(14, 0, z1 - .5, 3, 2.2, .8, C.stone, 50); box(14, .2, z1 - .9, 1.8, 1.2, .1, C.warm, 54, 0, 0, 3.2); light(14, 1, z1 - 2, 8, C.warm, 6, 3);
    // the gift workshop: benches, paper rolls, ribbon, stacked presents
    for (const x of [16, 19.5]) { table(x, 54, 2.6, 1.2, C.wood, .9); for (let k = 0; k < 3; k++) cyl(x - .8 + k * .8, .9, 53.6, .07, .9, [C.redB, C.gold, C.fir][k], 50, 0, 0, PI / 2, 0); }
    for (let k = 0; k < 12; k++) box(-12 + (k % 4) * .7, (k >> 2) * .45, 63.5 - (k & 1) * .4, .55, .42, .55, [C.redB, C.fir, C.gold, C.cream][k % 4], 50, k * .3);
    for (let x = x0 + 1; x < x1; x += 3.5) garland(x, z1 - .3, x + 3.5, z1 - .3, 4, .4);
    garland(x0 + .3, z0 + .5, x1 - .3, z0 + .5, 3.9, .3);
  });
  storefront('x', 50.8, -14, 22, -1, [-4, 8]);
  room(22, 56, 50.8, 64.8, ['N'], [.32, .24, .18], 9, [.5, .4, .3], C.warm, 6, (x0, x1, z0, z1) => {
    smallTree(40, 53.6, 7.2);
    table(30, 61, 6, 1.2, C.walnut, 1.05); box(30, 0, 61, 5.8, 1.02, 1.1, C.walnut, 59); box(30, 1.05, 61.3, 1, .6, .04, C.gold2, 54, 0, 0, 1);
    for (const x of [46, 51]) { box(x, 0, 58, 3, .45, 1, C.redB, 50); box(x, .45, 58.45, 3, .5, .15, C.redB, 50); table(x, 56.5, 1.2, .6, C.walnut, .45); }
    box(53.5, 0, z1 - .5, 3, 2.4, .8, C.stone, 50); box(53.5, .2, z1 - .9, 1.8, 1.2, .1, C.warm, 54, 0, 0, 3); light(53.5, 1, z1 - 2, 7, C.warm, 5, 3);
    garland(x0 + .3, z0 + .5, x1 - .3, z0 + .5, 3.9, .3);
  });
  storefront('x', 50.8, 22, 56, -1, [30, 44], 'wood');
  // across 5th, west: the Global Learning Center's toy and book shop and bakery (Christmas Past, silver light)
  room(-70, -45, 50.2, 62, ['N'], [.3, .22, .16], 9, [.42, .4, .45], C.silverL, 5, (x0, x1, z0, z1) => {
    for (let x = x0 + 2; x < x1 - 1; x += 3.2) shelf(x, z1 - .4, 2.8, 2.8, PI);
    table(-60, 56, 4, 2, C.walnut, .8); cylE(-60, .8, 56, 1.6, .03, .8, C.iron, 63); // toy train oval
    for (let k = 0; k < 4; k++) box(-61.2 + k * .55, .83, 55.2, .45, .3, .3, [C.redB, C.fir, C.gold, C.cream][k], 57);
    sph(-52, .7, 56, .9, .55, .35, C.cream, 57); box(-52, 0, 56, 1.2, .3, .08, C.walnut, 59); // rocking horse
    smallTree(-47, 52.6, 3.4); garland(x0 + .3, z0 + .5, x1 - .3, z0 + .5, 3.9, .3);
  });
  storefront('x', 50.2, -70, -45, -1, [-57], 'wood');
  room(-45, -20, 50.2, 62, ['N'], [.42, .34, .26], 17, [.56, .48, .4], C.warm2, 6, (x0, x1, z0, z1) => {
    box(-32, 0, 55, 14, 1.05, 1, C.walnut, 59); glass(-32, 1.05, 55, 13.8, .5, .9, .08);
    for (let k = 0; k < 24; k++) sph(-38.5 + k * .55, 1.15, 55, .4, .2, .3, k % 3 ? [.62, .38, .15] : [.8, .6, .35], 57);
    for (let x = x0 + 2; x < x1 - 1; x += 3) { box(x, 0, z1 - .5, 2.6, 2.6, .6, C.walnut, 59); for (let y = .4; y < 2.6; y += .55) for (let k = 0; k < 4; k++) sph(x - .9 + k * .6, y + .15, z1 - .5, .45, .22, .35, [.65, .4, .16], 57); }
    garland(x0 + .3, z0 + .5, x1 - .3, z0 + .5, 3.9, .3);
  });
  storefront('x', 50.2, -45, -20, -1, [-32]);

  // ---- the square: two rows of trees on each side in flush planters, the great tree, lamps, benches ----
  for (const x of [-17.2, -11.6, 11.6, 17.2]) for (let z = -17; z <= 16; z += 6.6) { planter(x, z); treeBare(x, z, 1.05, x < 0 && false ? C.silverL : C.warm2); }
  greatTree();
  // gift-wrapping table on the central walkway south of the tree (the penguins work here)
  table(0, 7, 2.6, 1.2, C.walnut, .9); for (let k = 0; k < 3; k++) cyl(-1 + k * .8, .9, 6.6, .08, 1, [C.redB, C.gold, C.fir][k], 0, 0, 0, PI / 2, 0);
  for (let k = 0; k < 5; k++) box(-.7 + k * .4, .9, 7.3, .3, .22, .3, [C.redB, C.fir, C.gold, C.cream, C.redB][k], 0, k * .4);
  for (const x of [-14.4, 14.4]) for (const z of [-13.7, -.5, 12.7]) lampV(x, z);
  for (const x of [-8.2, 8.2]) for (const z of [-15, 12]) { box(x, 0, z, .5, .44, 2.2, C.granite, 17); box(x, .44, z, .55, .08, 2.2, C.walnut, 9); }
  // a bird feeder in the east tree row (the beetle bot tends it)
  cyl(-11.5, 0, 4.3, .04, 1.3, C.iron, 13); box(-11.5, 1.3, 4.3, .5, .12, .5, C.walnut, 9); box(-11.5, 1.42, 4.3, .4, .3, .4, C.wood, 0, 0, 1);
  // planters of winter pansies by the entrance (the hummingbird drone waters them)
  for (const x of [-2.6, 2.6]) { box(x - 1.2 * Math.sign(x), 0, -20.2, 1.8, .5, .8, C.granite, 17); for (let k = 0; k < 6; k++) sph(x - 1.2 * Math.sign(x) - .7 + k * .28, .6, -20.2 + (k & 1) * .2 - .1, .2, .12, .2, k % 2 ? [.5, .25, .7] : [.9, .85, .9], 0); }
  // NW passage between TSRB and Centergy One, under a lantern-hung arch: a paved slope rising north from the building
  // line to a level terrace, with a row of raised planters and bare trees a little west of its centre
  ramp(-17.6, NWS.z1, NWS.rise, NWS.z0, 0, 8, 3, C.stone, 10);
  box(-17.6, -.2, (NWS.z1 - 61.6) / 2, 8, NWS.rise + .2, NWS.z1 + 61.6, C.stone, 10); box(-17.6, NWS.rise, -61.35, 8, .9, .3, C.granite, 17);
  for (const pz of [-27.2, -31.6, -36, -42.5, -49, -55.5]) { const top = nwY(pz - .8) + .45; box(-18.2, top - 1.2, pz, 1.6, 1.2, 1.6, C.granite, 17); box(-18.2, top - .05, pz, 1.36, .07, 1.36, C.soil, 12); treeBare(-18.2, pz, .95, C.warm2, 5, 2.2, top); }
  // the stair down under the corner: three flights of eight steps with landings, opening 4 m down onto the lower road; a parapet
  // along the slope's edge, granite walls, handrails, brass nosings, and lights in the soffit and the stairwell
  { const [x0, x1, z0, z1] = STAIR, xc = (x0 + x1) / 2, w = x1 - x0 - .4, D = 4.4, R = .17, T = .3;
    ramp(x0 + .025, -38, nwY(-38) + .9, z1, .9, .45, 1.05, C.granite, 17);
    for (let z = z1; z > z0 + .01; z -= .5) box(x0 + .1, -D, z - .25, .2, D + nwY(z), .5, C.granite, 17);
    box(x1 - .1, -D, (z0 + z1) / 2, .2, D, z1 - z0, C.granite, 17); box(x1 - .22, -D, -30.6, .04, D + GF, 14.8, C.granite, 17);
    box(xc, -D, z1 - .1, w, D, .2, C.stone, 10);
    let z = z1 - .2, y = 0;
    for (let f = 0; f < 3; f++) {
      const za = z, ya = y;
      for (let k = 0; k < 8; k++) { y -= R; box(xc, -D, z - T / 2, w, D + y, T, C.stone, 10); box(xc, y - .004, z - .04, w, .01, .05, C.brass, 13); z -= T; }
      for (const s of SD2) ramp(xc + s * (w / 2 - .06), za, ya + .95, z, y + .95, .05, .05, C.metal, 13);
      const L = f < 2 ? 1.5 : z - z0; box(xc, -D, z - L / 2, w, D + y, L, C.stone, 10); z -= L;
    }
    light(xc, -1.6, -28, 7, C.warm2, 4); light(xc, GF - .6, -26, 9, C.warm2, 4);
    for (const lz of [-25, -30, -35]) box(xc, GF - .05, lz, 1.2, .04, .25, C.warm2, 4, 0, 0, 1.6);
  }
  // the lower road: two lanes east-west under the buildings and the terrace, sidewalks each side (the stair lands on
  // the south one), a concrete ceiling with light strips, and dark ends where it runs on out of sight
  { const { x0, x1, z0, z1, y } = LOW, xm = (x0 + x1) / 2, L = x1 - x0, CON = [.3, .29, .27], D = 4.4, [sx0, sx1] = STAIR;
    box(xm, -D, (z0 + z1) / 2, L, D + y, z1 - z0, C.road, 50);
    for (const [a, b] of [[z1 - 2, z1], [z0, z0 + 2]]) box(xm, -D, (a + b) / 2, L, D + y + .15, b - a, CON, 50);
    for (let x = x0 + 2; x < x1 - 2; x += 6) box(x, y + .002, (z0 + z1) / 2, 3, .006, .12, C.cream, 50);
    box(xm, -.7, (z0 + z1) / 2, L, .44, z1 - z0, [.16, .16, .17], 50); box(xm, -.26, (z0 + z1) / 2, L, .1, z1 - z0, C.snow, 3);
    box(xm, -D, z0 + .1, L, D - .16, .2, CON, 50);
    for (const [a, b] of [[x0, sx0], [sx1, x1]]) box((a + b) / 2, -D, z1 - .1, b - a, D - .16, .2, CON, 50);
    for (const x of [x0, x1]) box(x, -D, (z0 + z1) / 2, .3, D, z1 - z0 + .4, [.008, .008, .01], 50);
    for (let x = x0 + 4; x < x1 - 2; x += 8) box(x, -.75, (z0 + z1) / 2, 3, .05, .3, C.led, 4, 0, 0, 1.4);
    for (let x = x0 + 8; x < x1; x += 16) light(x, -1.2, (z0 + z1) / 2, 12, C.led, 3.5);
  }
  for (const k of SD2) cyl(-17.6 + k * 3.6, 0, -23.6, .22, 4.6, C.iron, 13); box(-17.6, 4.5, -23.6, 7.6, .3, .3, C.iron, 13); garland(-21.2, -23.3, -14, -23.3, 4.4, .4);
  // a wreath on the east wing's corner door
  storefront('x', -23.12, 14, 22, 1, [18]);

  // ---- 5th Street: Victorian gas lamps, smart LED streetlights, frosted trees, rain gardens, tarped cars, chargers ----
  for (let x = -102; x < 64; x += 18) { if (x > -24 && x < 22) continue; lampV(x, 25.2, zoneCol(x), x < ZONE.future ? 4 : 9); }
  for (let x = -97.5; x < 64; x += 18) lampV(x, 47.6, zoneCol(x), x < ZONE.future ? 4 : 9);
  for (let x = -100; x < 64; x += 30) { lampLED(x, ST.n - .45, 1); if (abs(x + 15 - 8) > 10) lampLED(x + 15, ST.s + .45, -1); }
  for (let x = -108; x < 64; x += 9) { if (abs(x - 8) < 4) continue; for (const z of [25.4, 47.4]) { planter(x, z, 1.8); const past = x < ZONE.past && x > ZONE.future; treeBare(x, z, past ? 1.35 : .95, past ? C.silverL : C.warm2, past ? 6 : 5, x < ZONE.future ? .6 : 2.2); } }
  // rain gardens: sunken beds with stepping stones, a little footbridge, ice-edged stream with flowing centre, underlit stone channel
  const rainG = (x, z) => {
    for (const k of SD2) { box(x, -.3, z + k * .8, 5.4, .33, .1, C.granite, 17); box(x + k * 2.65, -.3, z, .1, .33, 1.7, C.granite, 17); box(x, -.3, z + k * .5, 5.2, .22, .5, C.soil, 0); box(x, -.3, z + k * .2, 5.2, .22, .26, C.ice, 16, 0, 0, .7); box(x, -.15, z + k * .26, 5.2, .02, .02, C.warm, 4, 0, 0, 1.4); }
    box(x, -.3, z, 5.2, .18, .5, C.water, 15);
    for (let k = 0; k < 3; k++) cylE(x - 1.8 + k * .5, -.1, z + (k & 1 ? .45 : -.45), .2, .07, .16, C.stone, 0);
    box(x + 1.3, -.02, z, .9, .1, 1.7, C.walnut, 9); for (const k of SD2) { box(x + 1.3, .08, z + k * .8, .9, .35, .05, C.iron, 13); garland(x + .85, z + k * .82, x + 1.75, z + k * .82, .45, .05, 0); }
    for (let k = 0; k < 6; k++) sph(x - 2 + k * .4 + (k & 1) * .1, .05, z + (k & 1 ? .55 : -.55), .3, .35, .3, [.13, .27, .14], 0);
  };
  for (const x of [-58.5, -40.5, 13.5, 31.5, 49.5]) rainG(x, 25.4); for (const x of [-49.5, -31.5, 22.5, 40.5]) rainG(x, 47.4);
  // snowbanks ploughed against the curbs, cleared at the crosswalk and the side streets
  seed(9); for (let x = -104; x < 62; x += 1.7) for (const zb of [ST.n + .32, ST.s - .32]) { if (abs(x - 8) < 3.5 || abs(x + 80) < 9) continue; const s = .7 + rnd() * .9; sph(x, -.15, zb, s * 1.6, .42 + rnd() * .2, .7 + rnd() * .2, SNOWB, 3); sph(x + .5, -.05, zb + (rnd() - .5) * .2, s * .8, .3, .45, SNOWB, 3); }
  RING_ON = 0; R.mule(11.6, 28.5, PI, 0, 0, .3); RING_ON = 1; cyl(13.4, 0, 29.05, .1, 1.25, C.metal, 13); cyl(13.4, 1.0, 29.05, .14, .05, C.amber, 4, 0, 2.6); spr(13.4, 1.03, 29.05, .35, C.amber, 0, 1);
  // parked cars: about 60% under fitted solar covers; charging posts with glowing status rings
  seed(5); let ci = 0;
  for (let x = -104; x < 60; x += 6.2) for (const z of [ST.n + 1.15, ST.s - 1.15]) {
    if (abs(x - 8) < 5 || abs(x + 80) < 10 || rnd() < .3) continue; ci++;
    const tarp = (ci * 37 % 10) < 6, charging = ci % 3 !== 0;
    car(x, z, z < ST.z ? PI : 0, 0, ci, tarp ? 1 : 0, charging ? 1 : 0);
    if (ci % 2 === 0) { const pz = z < ST.z ? ST.n - .2 : ST.s + .2; cyl(x + 2.4, 0, pz, .1, 1.25, C.metal, 13); cyl(x + 2.4, 1.0, pz, .14, .05, charging ? C.green1 : C.amber, 4, 0, 2.6); spr(x + 2.4, 1.03, pz, .35, charging ? C.green1 : C.amber, 0, 1); box(x + 2.4, .6, pz, .12, .2, .14, C.dark, 0);
      if (x > -30 && x < 50 && ci % 4 === 0) { RING_ON = 0; const bz = z < ST.z ? pz - 1.1 : pz + 1.1; if (ci % 8 === 0) R.courier(x + 3.4, bz, PI, 0, 0, 2, .3); else R.beaver(x + 3.4, bz, PI, 0, 0, 0); RING_ON = 1; } }
  }
  // bike-share docks at the corners
  const dock = (x, z, yaw) => { frame(x, 0, z, yaw); lbox(0, 0, 0, .5, 1.9, .4, C.metal, 13); lbox(.26, 1.2, 0, .02, .5, .32, C.cool, 4, 0, 0, 1.3);
    for (let k = 1; k <= 5; k++) { lbox(k * .75, 0, -.4, .12, .8, .12, C.metal, 13); for (const w of [-.5, .5]) lcyl(k * .75, .34, w - .03, .33, .05, .33, C.dark, 0, -PI / 2, 0, 0, PI / 2); lbox(k * .75, .62, 0, .06, .06, 1.05, C.bike, 7); lbox(k * .75, .9, .45, .45, .04, .06, C.dark, 0); } };
  dock(55.6, 25.4, 0); dock(-70, 47.4, 0);
  // benches with snow along the sidewalks
  for (const x of [-46, 40]) { box(x, 0, 22.2, 2.2, .45, .55, C.walnut, 9); box(x, .45, 21.95, 2.2, .5, .06, C.walnut, 9); }
  // Centergy: the tortoise naps watching the charging bays on 5th; an owl keeps night watch on a lamppost
  R.tortoise(36.5, 27.4, PI / 2, 0, 0, 1); R.owl(-14.4, 4.45, 12.7, -PI / 2, 0, 1); light(-14.4, 4.8, 13.6, 9, C.gold2, 3);
  R.owl(-24, 23.9, 18, 0, 0, 1); light(-23, 24.2, 18, 12, C.gold2, 3);
  // otters smoothing the solar tarps
  R.otter(16.4, 28.5, PI, 0, 0, 0); R.otter(-36.8, 44.3, 0, 0, 0, 0);

  // ---- roofs: green roofs with planters, small trees, solar benches, pollinator beds; solar canopies; chimneys ----
  const greenRoof = (x0, x1, z0, z1, y0, bots) => { const y = y0 + .4; // sits on the parapet block
    box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 - 3, .35, z1 - z0 - 3, [.16, .2, .14], 0);
    // sedum beds: low evergreen mats, wind-swept clear on top, snow lingering round their edges; winter-red patches
    seed(x1 * 7 + z1); for (let x = x0 + 4; x < x1 - 4; x += 5.6) for (let z = z0 + 4; z < z1 - 4; z += 5.6) {
      if (abs(x - (x0 + x1) / 2) < 2.4 || abs(z - (z0 + z1) / 2) < 2.4 || rnd() < .2) continue;
      box(x, y + .35, z, 4.4 + rnd() * .6, .14, 4.4 + rnd() * .6, rnd() < .25 ? [.3, .15, .11] : [.17 + rnd() * .05, .25, .12], 18, rnd() * .2); if (rnd() < .4) sph(x + (rnd() - .5) * 2, y + .45, z + (rnd() - .5) * 2, 1.4 + rnd() * 1.6, .16, 1 + rnd() * 1.2, C.snow, 3, rnd() * 3); }
    seed(x0 * 13 + z0); for (let x = x0 + 5; x < x1 - 4; x += 9) for (let z = z0 + 5; z < z1 - 4; z += 10) { if (rnd() < .35) continue; const jx = x + (rnd() - .5) * 3, jz = z + (rnd() - .5) * 3; box(jx, y + .35, jz, 3.2, .5, 1.4, C.walnut, 9, rnd() * .3); for (let k = 0; k < 3; k++) { const s = .6 + rnd() * .3; sph(jx - 1 + k, y + .85 + s * .4, jz, s, s * .8, s, C.firL, 0); } spr(jx, y + 1.6, jz, .5, C.warm, 2, 1.6); }
    box((x0 + x1) / 2, y + .36, (z0 + z1) / 2, 1.6, .02, z1 - z0 - 6, C.pave, 17); box((x0 + x1) / 2, y + .36, (z0 + z1) / 2, x1 - x0 - 6, .02, 1.6, C.pave, 17);
    for (let x = x0 + 6; x < x1 - 4; x += 14) { box(x, y + .35, z1 - 3, 2.4, .45, .6, C.walnut, 9); box(x, y + .8, z1 - 3, 2.4, .04, .6, C.tarp, 14); }
    for (let z = z0 + 3; z < z1 - 3; z += 12) box(x1 - 3, y + .35, z, 1.4, .3, 5, [.25, .2, .15], 0);
    box(x0 + 4, y, z0 + 4, 4, 3, 3.2, C.brickL, 2, 0, 0, 0, 0); box(x0 + 4, y + 3, z0 + 4, 4.3, .2, 3.5, C.stone, 0); for (let k = 0; k < 2; k++) { const hx = x1 - 5, hz = z0 + 6 + k * 6; box(hx, y, hz, 3, 1.5, 2.4, [.5, .5, .52], 13); cyl(hx, y + 1.5, hz, .55, .3, C.metal, 13); }
    if (bots) { BY = y + .35; R.tortoise(x0 + 6, z1 - 6, .5, 0, 0, 1, 1); BY = 0; cyl(x0 + 7.4, y + .35, z1 - 6, .12, 1.1, C.metal, 13); cyl(x0 + 7.4, y + 1.45, z1 - 6, .17, .04, C.amber, 4, 0, 2.2); }
  };
  const pvRoof = (x0, x1, z0, z1, y0) => { const y = y0 + .7;
    for (let z = z0 + 3; z < z1 - 3; z += 2.6) for (let x = x0 + 3; x < x1 - 6; x += 6.4) { box(x + 2.8, y, z, 5.8, .5, .08, C.alu, 13); box(x + 2.8, y + .35, z + .2, 6, .05, 1.7, C.tarp, 14, 0, 0, 0, -.45); }
    for (let k = 0; k < 3; k++) { const hx = x1 - 4 - k * 1.3, hz = z0 + 5 + k * 5.6, hh = 1.2 + k * .5; box(hx, y, hz, 3 + k * .7, hh, 2.6 - k * .3, [.45 - k * .06, .46 - k * .05, .47 - k * .04], 13); cyl(hx - k * .4, y + hh, hz - .5, .5 - k * .08, .25, C.metal, 13); if (k !== 1) cyl(hx + .6, y + hh, hz + .6, .4, .18, C.metal, 13); else box(hx + 1, y + hh, hz, .8, .6, 1.4, C.metal, 13); }
  };
  pvRoof(-13.6, 14, -61.6, -23.2, 65.3); pvRoof(14, 60.4, -61.2, -23.2, 56);
  greenRoof(-68.4, -21.6, -62, 20.8, 23.3, 1); greenRoof(22, 59.6, -23.2, 21.6, 23, 0); greenRoof(-70, -20, 50.2, 138, 18.7, 0); greenRoof(-14, 56, 50.8, 132.4, 34, 0);
  // solar canopies over the parking deck (behind the hotel)
  { const [a, b] = M(29.5, 24.6), [c, d] = M(47, 46); for (let x = a + 6; x < c - 4; x += 10) for (let z = b + 6; z < d - 4; z += 8) { cyl(x - 3.5, 18, z, .09, 3.4, C.alu, 13); cyl(x + 3.5, 18, z, .09, 3.4, C.alu, 13); box(x, 21.3, z, 9, .1, 6, C.tarp, 14, 0, 0, 0, .2); spr(x, 21, z, 1.2, C.led, 0, .3); spr(x, 18.9, z + 2.2, .3, C.green1, 0, 2); if (z < b + 30) { CARY = 18.15; for (const k of SD2) car(x + k * 2.4, z, PI / 2, 0, (x * 3 + z + k) & 3, 0, 0); CARY = 0; } } }
  for (const [x, y, z] of [[-58, 23.3, 12], [40, 34, 66], [-40, 18.7, 70]]) { box(x, y, z, 1.4, 3.2, 1.4, C.brickL, 0); box(x, y + 3.2, z, 1.6, .25, 1.6, C.stone, 0); for (let k = 0; k < 6; k++) spr(x, y + 3.6, z, 1.4, [.16, .15, .17], 3, 1); }

  // ---- Christmas Past: silvery glow over the oldest trees and stone lanterns ----
  for (const [x, z] of [[-30, 25.4], [-48, 25.4], [-66, 25.4], [-84, 25.4], [-40, 47.4], [-62, 47.4]]) {
    const lx = x + 3.5; cyl(lx, 0, z - .9, .32, .55, C.stone, 17, .2); box(lx, .55, z - .9, .55, .6, .55, C.stone, 17); box(lx, .7, z - .9, .3, .3, .56, C.silverL, 4, 0, 0, 1.8); box(lx, 1.15, z - .9, .9, .3, .9, C.stone, 17, 0, .8);
    spr(lx, .85, z - .9, .5, C.silverL, 2, 1.5); spr(x, 6, z, 6, C.silverL, 0, .16); light(x, 5, z, 15, C.silverL, 9); light(x, 9, z, 12, C.silverL, 5);
  }
  // ---- Christmas Yet to Come: the quiet misty west edge, dim, fog-wrapped ----
  for (let x = -112; x > -200; x -= 9) for (const z of [25.4, 47.4]) treeBare(x, z, 1.2 + .2 * sin(x), C.futureL, 4, .5);
  for (const x of [-118, -150]) { box(x, 0, 22.5, 2, .45, .5, C.walnut, 9); lampV(x + 3, 22.6, C.futureL, 2.5); }

  // ---- the lantern path, winding through the whole scene, coloured by spirit ----
  const paths = [
    [[-170, 23.4], [-120, 23.5], [-90, 23.3], [-60, 23.6], [-36, 23.4], [-20, 23.5], [-8.5, 19], [-8, 8], [-7.5, -4], [-4.5, -12], [-1.2, -18.6]],
    [[1.2, -18.6], [4.5, -12], [7.5, -4], [8, 8], [8.5, 19], [9, 23.8], [30, 23.6], [62, 23.6]],
    [[-170, 48.8], [-120, 48.8], [-80, 49], [-40, 48.8], [-10, 48.9], [8, 48.9], [40, 48.9], [62, 48.8]],
  ];
  for (const P of paths) {
    const pts = trail(P, 2.3);
    pts.forEach(([x, z], i) => {
      if (i % 1) return; const c = zoneCol(x), dim = x < ZONE.future ? .45 : 1;
      box(x, 0, z, .24, .05, .24, C.iron, 13); box(x, .05, z, .16, .26, .16, c, 4, 0, .1, 1.7 * dim); box(x, .31, z, .26, .12, .26, C.iron, 13, 0, 1);
      spr(x, .22, z, .55, c, 2, 1.1 * dim); if (i % 7 === 3) light(x, .6, z, 6, c, 2.2 * dim, 1);
    });
  }
  // faint bot footprints on the snowy cobbles and sidewalks
  for (const [Rt, gap] of [[BOT.otter, .5], [BOT.fire, .9], [BOT.reindeer, .7], [BOT.mule, .7]]) for (let d = 0; d < Rt.len; d += gap) { const p = along(Rt, d); for (const k of SD2) box(p.x - p.dz * k * .14 + p.dx * k * .12, .005, p.z + p.dx * k * .14 + p.dz * k * .12, .14, .012, .1, [.5, .56, .68], 16, atan2(-p.dz, p.dx)); }
  // falling snow (animated in the vertex shader around the camera)
  seed(3); for (let k = 0; k < 4200; k++) { const s = rnd(); spr(rnd(), rnd(), rnd(), .018 + s * s * .07, [.6, .63, .72], 1, 1); }
  for (let k = 0; k < 12000; k++) { const s = rnd(); spr(rnd(), rnd(), rnd(), .014 + s * s * .045, [.66, .69, .78], 1.25, 1); } // blizzard flakes
  snowBlanket();
  for (let k = 0; k < 3; k++) if (SK.n[k] >= SK.cap[k]) console.warn('static sink ' + k + ' full'); if (SP.n * 8 >= SP.f.length) console.warn('sprites full');
  const cut = (s, k) => s.f[k].subarray(0, s.n[k] * 16);
  return { shapes: [0, 1, 2].map(k => cut(SK, k)), glass: [0, 1, 2].map(k => cut(GL, k)), sprites: SP.f.subarray(0, SP.n * 8), lights: LT.f.subarray(0, LT.n * 8), kinds: LT.k.subarray(0, LT.n) };
}
