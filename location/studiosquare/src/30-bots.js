// Animal bots in the Heritage Grove finish: softly glossy white ceramic (mat 7), warm wood panels and
// trim, small brushed brass details (mat 8), big eyes and a thin status ring (green active, amber charging).
// Each rig draws itself in the current local frame; the same rigs fill the static scene (bots resting at
// their chargers) and the dynamic buffer each frame (bots at work).
// constant tables used every frame (no per-frame allocation)
const LEG0 = [[.42, .17, 0], [.42, -.17, PI], [-.42, .17, PI], [-.42, -.17, 0]], LEG1 = [[.3, .12, 0], [.3, -.12, PI], [-.28, .12, PI], [-.28, -.12, 0]], LEG2 = [[.55, .3, 0], [.55, -.3, PI], [-.55, .3, PI], [-.55, -.3, 0]], LEG3 = [[.42, .18, 0], [.42, -.18, PI], [-.42, .18, PI], [-.42, -.18, 0]], LEG4 = [[.42, .42], [-.42, .42], [.42, -.52], [-.42, -.52]], LEG5 = [[.35, .32], [.35, -.32], [-.35, .32], [-.35, -.32]], MIST0 = [.55, .56, .6], MIST1 = [.7, .75, .8], MIST2 = [.6, .62, .7], MIST3 = [.75, .85, .9];
const STEEL = [.3, .31, .34];
const CER = 7, BR = 8; let BY = 0, RING_ON = 1;
// a rod between two world points
function rod(x0, y0, z0, x1, y1, z1, r, c, mat = 0, tap = 0) {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = hypot(dx, dy, dz) || 1e-3;
  E(1, x0, y0, z0, atan2(dx, dz), r * 2, l, r * 2, tap, c, mat, 0, 0, l, Math.acos(clamp(dy / l, -1, 1)));
}
const lrod = (ax, ay, az, bx, by, bz, r, c, mat = 0, tap = 0) => rod(fx(ax, az), F.y + ay, fz(ax, az), fx(bx, bz), F.y + by, fz(bx, bz), r, c, mat, tap);
function eyes(lx, ly, lz, sep, s, lid = 0) {
  for (const k of SD2) {
    lsph(lx, ly, lz + k * sep, s * .8, s, s, C.eye, CER);
    lsph(lx + s * .3, ly + s * .22, lz + k * sep - s * .12, s * .28, s * .28, s * .28, C.white, 4, 0, 3);
    if (lid > 0) lsph(lx + s * .05, ly + s * (.55 - lid * .5), lz + k * sep, s * .95, s * .7, s * 1.1, C.shell, CER);
  }
}
const ring = (ly, rx, rz, on = RING_ON) => lcyl(0, ly, 0, rx * 1.03, .052, rz * 1.03, on ? C.green1 : C.amber, 4, 0, 0, on ? 2 : 2.2);
const ringGlow = (ly, on = RING_ON) => lspr(0, ly, 0, .5, on ? C.green1 : C.amber, 0, .14);
// a battery pack, 5 in x 42 in x 19 in (0.127 x 1.067 x 0.483 m), brushed aluminium, recessed handles, charge bar
function battery(lx, ly, lz, dy, charge = 1, along = 0) {
  const sx = along ? .483 : 1.067, sz = along ? 1.067 : .483;
  lbox(lx, ly, lz, sx, .127, sz, C.alu, 13, dy);
  for (const k of SD2) { const ox = along ? 0 : k * .515, oz = along ? k * .515 : 0; lbox(lx + ox, ly + .035, lz + oz, along ? .2 : .04, .05, along ? .04 : .2, C.dark, 0, dy); }
  const c = charge > .5 ? C.green1 : charge > .2 ? C.amber : C.redB;
  lbox(lx, ly + .127, lz, along ? .04 : .28 * max(.25, charge), .008, along ? .28 * max(.25, charge) : .04, c, 4, dy, 0, 3);
}
// ---------------- rigs ----------------
const R = {
  reindeer(x, z, r, t, v, lit = 1) {
    frame(x, BY, z, r); const ph = t * 5.5;
    for (const [lx, lz, o] of LEG0) lfwd(lx, 1, lz, .05, 1, C.wood, PI + sin(ph + o) * .3 * v, 0, .2);
    lsph(0, 1.18, 0, 1.3, .7, .6, C.shell, CER); lsph(-.05, 1.33, 0, .78, .34, .63, C.wood, CER);
    lfwd(.48, 1.22, 0, .11, .72, C.shell, .42, CER, .1);
    const hy = 1.92 + sin(t * 1.3) * .03 * (1 - v);
    lsph(.86, hy, 0, .5, .34, .3, C.shell, CER); lsph(1.1, hy - .06, 0, .24, .18, .2, C.shellW, CER); lsph(1.22, hy - .04, 0, .07, .07, .07, C.brass, BR);
    eyes(.97, hy + .05, 0, .11, .11);
    lsph(.74, hy + .12, .17, .1, .16, .05, C.wood, CER, 0, 0, .6); lsph(.74, hy + .12, -.17, .1, .16, .05, C.wood, CER, 0, 0, -.6);
    lcyl(.58, 1.48, 0, .15, .12, .15, C.redB, 0, 0, 0, 0, .42); lbox(.62, 1.2, .14, .06, .3, .1, C.redB, 0, 0, 0, 0, .3);
    for (const k of SD2) {
      lcyl(.8, hy + .1, k * .1, .025, .55, .025, C.brass, BR, 0, .2, 0, k * .38);
      const ax = .8, ay = hy + .1 + cos(.38) * .55, az = k * (.1 + sin(.38) * .55);
      lfwd(.8, hy + .3, k * .2, .018, .28, C.brass, .8, BR);
      lcyl(ax, ay - .04, az, .012, .06, .012, C.brass, BR);
      lbox(ax, ay, az, .12, .16, .12, C.warm, 4, 0, -.15, 3.5 * lit);
      lspr(ax, ay + .08, az, .45, C.warm, 2, 1.4 * lit);
    }
    lsph(-.66, 1.32, 0, .14, .14, .14, C.shellW, CER);
    ring(1.18, .66, .31); ringGlow(1.2);
  },
  penguin(x, z, r, t, v, parcel = 0) {
    frame(x, BY, z, r); const roll = sin(t * 7) * .1 * v, flap = sin(t * 9) * .3 * v;
    for (const k of SD2) lbox(.08, 0, k * .1, .16, .04, .1, C.brass, BR);
    lsph(0, .46, 0, .46, .78, .44, C.shell, CER, 0, 0, roll); lsph(-.07, .5, 0, .4, .74, .42, C.wood, CER, 0, 0, roll);
    lsph(.02, .96, 0, .34, .32, .33, C.shell, CER); lfwd(.15, .95, 0, .04, .16, C.brass, PI / 2, BR, 1);
    eyes(.13, 1, 0, .08, .085);
    for (const k of SD2) lsph(-.02, .62, k * .23, .14, .38, .06, C.wood, CER, 0, 0, k * (.15 + flap));
    lcyl(.02, .76, 0, .18, .07, .18, C.redB, 0, 0, 0, 0, roll);
    if (parcel) { const pc = parcel > 1 ? C.fir : C.redB; lbox(.24, .45, 0, .28, .22, .28, pc); lbox(.24, .45, 0, .29, .225, .05, C.gold, BR); lbox(.24, .45, 0, .05, .225, .29, C.gold, BR); }
    ring(.47, .24, .23); ringGlow(.5);
  },
  fox(x, z, r, t, v, tailDir = 0, tail = 1, tailUp = .75) {
    frame(x, BY, z, r); const ph = t * 7;
    for (const [lx, lz, o] of LEG1) lfwd(lx, .42, lz, .035, .42, C.wood, PI + sin(ph + o) * .35 * v);
    lsph(0, .52, 0, .82, .36, .32, C.shell, CER); lsph(-.02, .62, 0, .55, .16, .3, C.wood, CER);
    lsph(.5, .72, 0, .3, .26, .26, C.shell, CER); lfwd(.6, .68, 0, .06, .2, C.shellW, PI / 2 + .15, CER, .8);
    eyes(.6, .76, 0, .07, .075);
    for (const k of SD2) lcyl(.48, .82, k * .07, .05, .16, .04, C.wood, CER, 0, 1, 0, k * .25);
    lsph(-.42, .58, 0, .3, .16, .16, C.wood, CER);
    const tx = -.5, ty = .6;
    // telescoping tail: three nested segments, aimed toward tailDir (local angle), extended by tail
    const L = .5 + 2.4 * tail, dyw = tailDir; const dx = cos(dyw) * sin(tailUp), dz = -sin(dyw) * sin(tailUp), dyy = cos(tailUp);
    for (let s = 0; s < 3; s++) { const a = s / 3 * L, b = (s + 1) / 3 * L + .05; lrod(tx + dx * a, ty + dyy * a, dz * a, tx + dx * b, ty + dyy * b, dz * b, .05 - s * .012, s ? C.brass : C.wood, s ? BR : CER); }
    const ex = tx + dx * L, ey = ty + dyy * L, ez = dz * L;
    lsph(ex, ey - .08, ez, .16, .16, .16, C.redB, BR, 0, .5); lspr(ex, ey - .08, ez, .3, C.redB, 0, .6);
    ring(.52, .42, .17); ringGlow(.55);
  },
  owlDrone(x, y, z, r, t, star = 0) {
    frame(x, y, z, r); const f = sin(t * 18) * .5;
    lsph(0, 0, 0, .46, .52, .44, C.shellW, CER); lsph(-.06, .02, 0, .36, .4, .42, C.wood, CER);
    for (const k of SD2) lsph(-.05, .05, k * .3, .3, .07, .42, C.shellW, CER, 0, 0, k * f);
    eyes(.17, .1, 0, .09, .1); lfwd(.21, .02, 0, .025, .06, C.brass, PI / 2 + .4, BR, 1);
    for (const k of SD2) lspr(.24, .1, k * .09, .14, C.gold2, 0, 1.2);
    lcyl(0, -.28, 0, .06, .1, .06, C.brass, BR);
    if (star) lspr(0, -.4, 0, .5, C.gold2, 2, 1);
    ring(-.02, .24, .23); ringGlow(0);
  },
  bear(x, z, r, t, v) {
    frame(x, BY, z, r); const ph = t * 4.2;
    for (const [lx, lz, o] of LEG2) { // jointed legs: wood thigh, brass knee, ceramic shin with a brass cuff, broad paw
      const sw = sin(ph + o) * .25 * v, a1 = PI + sw, kx = tipX(lx, .42, a1), ky = tipY(.82, .42, a1), a2 = PI - sw * .7 - (lx > 0 ? .08 : -.08), sl = (ky - .08) / -cos(a2);
      lfwd(lx, .82, lz, .17, .42, C.wood, a1, CER, .2); lsph(kx, ky, lz, .2, .2, .2, C.brass, BR);
      lfwd(kx, ky, lz, .13, sl, C.shell, a2, CER, -.15); const px = tipX(kx, sl, a2);
      lcyl(px, .09, lz, .145, .05, .145, C.brass, BR); lsph(px + .05, .07, lz, .3, .14, .24, C.shellW, CER);
    }
    lsph(0, .85, 0, 1.75, .98, 1, C.shell, CER); lsph(-.1, 1.05, 0, 1.0, .5, .9, C.wood, CER);
    lsph(1, 1.0, 0, .55, .46, .46, C.shell, CER); lsph(1.26, .94, 0, .26, .22, .26, C.shellW, CER); lsph(1.38, .96, 0, .08, .06, .08, C.eye, CER);
    eyes(1.18, 1.1, 0, .13, .1);
    for (const k of SD2) lsph(.92, 1.26, k * .17, .12, .12, .07, C.wood, CER);
    lcyl(.55, .85, 0, .04, .7, .53, C.brass, BR, 0, 0, 0, PI / 2);
    lcyl(.62, .72, 0, .38, .12, .38, C.redB, 0, 0, 0, 0, .9);
    for (const k of SD2) lrod(-.7, .75, k * .35, -1.6, .35, k * .4, .025, C.brass, BR);
    // the sled
    for (const k of SD2) { lbox(-2.45, .03, k * .42, 1.9, .07, .07, C.brass, BR); lsph(-1.55, .1, k * .42, .14, .14, .07, C.brass, BR); }
    lbox(-2.45, .12, 0, 1.6, .28, .92, C.wood); lbox(-2.45, .4, .46, 1.6, .1, .04, C.woodD); lbox(-2.45, .4, -.46, 1.6, .1, .04, C.woodD);
    lbox(-2.7, .4, .18, .42, .34, .38, C.redB); lbox(-2.7, .4, .18, .43, .345, .06, C.gold, BR);
    lbox(-2.2, .4, -.2, .36, .28, .34, C.fir); lbox(-2.2, .4, -.2, .06, .285, .35, C.gold, BR);
    lbox(-2.5, .68, -.05, .3, .24, .3, C.cream); lbox(-2.5, .68, -.05, .31, .245, .05, C.redB);
    if (((t * .7) % 1) < .5) lspr(1.48, .98, 0, .18, MIST0, 4, .5);
    ring(.85, .88, .51); ringGlow(.88);
  },
  heron(x, z, r, t, v) {
    frame(x, BY, z, r); const st = sin(t * 2.2) * v;
    for (const k of SD2) { const lift = max(0, st * k) * .15; lcyl(0, lift, k * .12, .035, .58, .035, C.brass, BR); lsph(0, lift + .58, k * .12, .09, .09, .09, C.brass, BR); lcyl(0, lift + .58, k * .12, .05, .6 - lift * .2, .05, C.wood, CER, 0, .3); for (let j = -1; j <= 1; j++) lbox(.08, lift, k * .12 + j * .05, .3, .03, .05, C.brass, BR, j * .45); lsph(0, lift + .03, k * .12, .1, .08, .1, C.brass, BR); }
    lsph(0, 1.28, 0, .72, .42, .36, C.shell, CER, 0, 0, 0); lsph(-.2, 1.32, 0, .45, .28, .34, C.wood, CER);
    const b = sin(t * .9) * .15;
    lfwd(.26, 1.36, 0, .05, .5, C.shell, .25, CER);
    const nx = tipX(.26, .5, .25), ny = tipY(1.36, .5, .25);
    lfwd(nx, ny, 0, .045, .42, C.shell, -.35 + b, CER);
    const hx = tipX(nx, .42, -.35 + b), hy = tipY(ny, .42, -.35 + b);
    lsph(hx + .04, hy + .02, 0, .26, .17, .16, C.shell, CER); eyes(hx + .09, hy + .06, 0, .06, .055);
    lfwd(hx + .14, hy, 0, .022, .34, C.brass, PI / 2 + .6, BR, .9);
    const mx = hx + .14 + sin(PI / 2 + .6) * .34, my = hy + cos(PI / 2 + .6) * .34;
    for (let i = 0; i < 3; i++) { const p = ((t * .8 + i / 3) % 1); lspr(mx + p * .4, my - p * .5, 0, .12 + p * .25, MIST1, 0, .25 * (1 - p)); }
    // knit scarf, red and green stripes, with a trailing end
    lcyl(nx - .02, ny - .1, 0, .09, .07, .09, C.redB, 0, 0, 0, 0, .25); lcyl(nx - .04, ny - .17, 0, .09, .07, .09, C.fir, 0, 0, 0, 0, .25);
    lbox(nx - .14, ny - .38, .06, .05, .3, .09, C.redB, 0, 0, 0, 0, .15);
    ring(1.28, .37, .19, 0); ringGlow(1.3, 0);
  },
  firefly(x, z, r, t, blink = 1) {
    frame(x, BY, z, r);
    lsph(0, .1, 0, .16, .1, .13, C.shell, CER); lsph(-.02, .13, 0, .1, .05, .11, C.wood, CER);
    for (let k = 0; k < 3; k++) for (const s of SD2) lcyl(-.05 + k * .05, .1, s * .05, .008, .13, .008, C.brass, BR, 0, 0, 0, s * 2.2 + sin(t * 20 + k) * .15);
    lfwd(.07, .1, .02, .006, .06, C.brass, PI / 2 + .3, BR); lfwd(.07, .1, -.02, .006, .06, C.brass, PI / 2 + .3, BR);
    const g = .5 + .5 * sin(t * 6 + x * 3);
    lspr(0, .2, 0, .22, C.gold2, 0, (1.2 + 1.5 * g) * blink); lsph(0, .16, 0, .06, .05, .06, C.gold2, 4, 0, 2 + 2 * g);
    if (((t * 2 + x) % 1) < .4) lspr(-.25, .12, 0, .15, MIST2, 4, .5);
  },
  otter(x, z, r, t, v, sweep = 1) {
    frame(x, BY, z, r);
    lsph(0, .22, 0, 1.15, .34, .4, C.shell, CER); lsph(-.05, .27, 0, .75, .2, .38, C.wood, CER);
    lsph(.58, .32, 0, .32, .27, .28, C.shell, CER); lsph(.74, .3, 0, .12, .1, .13, C.shellW, CER); eyes(.68, .38, 0, .08, .075);
    for (const k of SD2) lsph(.32, .08, k * .2, .2, .06, .1, C.wood, CER);
    const sw = sin(t * 5) * .5 * sweep;
    lbox(-.72, .12, 0, .3, .08, .14, C.wood, 0, sw);
    const bx = -.72 - cos(sw) * .3, bz = sin(sw) * .3; lbox(bx, .02, bz, .35, .1, .4, C.woodD, 0, sw);
    if (sweep && ((t * 3) % 1) < .5) lspr(bx - .2, .1, bz, .22, MIST2, 4, .5);
    ring(.22, .52, .21); ringGlow(.25);
  },
  mule(x, z, r, t, v, charge = 1) {
    frame(x, BY, z, r); const ph = t * 5;
    for (const [lx, lz, o] of LEG3) lfwd(lx, .88, lz, .06, .88, C.wood, PI + sin(ph + o) * .3 * v, 0, .2);
    lsph(0, 1.02, 0, 1.3, .66, .62, C.shell, CER);
    lfwd(.48, 1.12, 0, .13, .55, C.shell, .55, CER, .1);
    lsph(.86, 1.5, 0, .5, .3, .3, C.shell, CER); lsph(1.06, 1.43, 0, .2, .2, .24, C.shellW, CER); eyes(.95, 1.57, 0, .11, .1);
    for (const k of SD2) lcyl(.78, 1.6, k * .1, .05, .38, .03, C.wood, CER, 0, .3, 0, k * .4);
    lbox(0, 1.3, 0, .86, .09, .66, C.wood); for (const k of SD2) lbox(0, 1.0, k * .33, .7, .32, .04, C.woodD);
    battery(0, 1.39, 0, 0, charge);
    lsph(-.64, 1.1, 0, .12, .25, .1, C.wood, CER);
    ring(1.02, .66, .32); ringGlow(1.05);
  },
  courier(x, z, r, t, v, n = 3, charge = 1) {
    frame(x, BY, z, r); // its wheels stay still: it glides
    for (const [lx, lz] of LEG4) { lcyl(lx, .19, lz, .19, .1, .19, C.dark, 13, 0, 0, 0, PI / 2); lcyl(lx, .19, lz + (lz > 0 ? .02 : .08), .08, .02, .08, C.brass, BR, 0, 0, 0, PI / 2); }
    lbox(0, .24, 0, 1.15, .5, .78, C.shell, CER); lsph(0, .74, 0, 1.15, .22, .78, C.shell, CER);
    for (const k of SD2) lbox(0, .34, k * .395, .95, .24, .02, C.wood);
    // a badger face at the front
    lsph(.6, .56, 0, .34, .34, .5, C.shell, CER); lbox(.68, .66, 0, .2, .1, .14, C.woodD, 0, 0, 0, 0, 0); eyes(.74, .6, 0, .12, .09);
    for (const k of SD2) lsph(.55, .76, k * .18, .1, .12, .05, C.wood, CER);
    for (const k of SD2) for (const j of SD2) lcyl(j * .48, .78, k * .24, .018, .5, .018, C.brass, BR);
    for (let i = 0; i < n; i++) battery(0, .82 + i * .14, 0, 0, charge, 1);
    lspr(.85, .45, 0, .3, C.led, 0, .5);
    ring(.5, .59, .4); ringGlow(.52);
  },
  beaver(x, z, r, t, v, carry = 1) {
    frame(x, BY, z, r); const ph = t * 6;
    for (const k of SD2) lfwd(.05, .22, k * .16, .06, .22, C.wood, PI + sin(ph + (k > 0 ? 0 : PI)) * .3 * v);
    lsph(0, .5, 0, .62, .66, .55, C.shell, CER); lsph(-.08, .55, 0, .46, .56, .55, C.wood, CER);
    lsph(.14, .98, 0, .4, .36, .38, C.shell, CER); lbox(.33, .88, 0, .06, .08, .1, C.cream); eyes(.28, 1.04, 0, .1, .09);
    for (const k of SD2) lsph(.06, 1.14, k * .15, .1, .1, .05, C.wood, CER);
    lbox(-.55, .04, 0, .6, .05, .32, C.woodD, 0, 0, 0, 0, 0);
    if (carry) battery(.42, .58, 0, 0, carry > .5 ? 1 : .15, 1);
    for (const k of SD2) lfwd(.2, .7, k * .2, .045, .3, C.shell, 1.9, CER);
    ring(.5, .32, .28); ringGlow(.52);
  },
  harvester(x, z, r, t, v) {
    frame(x, BY, z, r); const hy = 2.25 + sin(t * 3) * .04 * v;
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU + .3, lift = max(0, sin(t * 2.6 + k * 2.1)) * .25 * v, fx0 = cos(a) * .95 + sin(t * 2.6 + k * 2.1) * .2 * v, fz0 = sin(a) * .95;
      const kx = cos(a) * .7, kz = sin(a) * .7;
      lrod(fx0, lift, fz0, kx, 1.3, kz, .045, C.wood); lrod(kx, 1.3, kz, cos(a) * .2, hy, sin(a) * .2, .05, C.shell, CER);
      lsph(kx, 1.3, kz, .11, .11, .11, C.brass, BR); lsph(fx0, lift + .04, fz0, .1, .08, .1, C.brass, BR);
    }
    lsph(0, hy + .1, 0, .7, .52, .6, C.shell, CER); lsph(-.05, hy + .22, 0, .5, .28, .58, C.wood, CER);
    lfwd(.3, hy + .25, 0, .06, .8, C.shell, .25, CER);
    const nx = tipX(.3, .8, .25), ny = tipY(hy + .25, .8, .25);
    lsph(nx + .05, ny + .03, 0, .26, .16, .16, C.shell, CER); eyes(nx + .1, ny + .07, 0, .06, .055); lfwd(nx + .16, ny, 0, .02, .3, C.brass, PI / 2 + .2, BR, .9);
    lcyl(nx - .06, ny - .14, 0, .08, .08, .08, C.redB, 0, 0, 0, 0, .25);
    // woven-basket arms with evergreen boughs and wrapped parcels
    for (const k of SD2) {
      lrod(.1, hy + .05, k * .32, .5, hy - .6, k * .55, .035, C.wood);
      lbox(.5, hy - 1.0, k * .55, .42, .36, .36, C.wood, 0, 0, -.2); lbox(.5, hy - .98, k * .55, .44, .04, .38, C.woodD);
      lcyl(.45, hy - .66, k * .55, .2, .45, .12, C.fir, 0, 0, 1, 0, k * .5); lcyl(.58, hy - .66, k * .5, .16, .38, .1, C.firL, 0, 0, 1, 0, -k * .3);
      lbox(.52, hy - .66, k * .62, .16, .14, .16, k > 0 ? C.redB : C.gold, k > 0 ? 0 : BR);
    }
    ring(hy + .1, .36, .31); ringGlow(hy + .12);
  },
  tortoise(x, z, r, t, on = 0, sleepy = 1, dibber = 0) {
    frame(x, BY, z, r);
    for (const [lx, lz] of LEG5) lsph(lx, .1, lz, .2, .2, .2, C.shell, CER);
    lsph(0, .38, 0, 1.1, .62, .9, C.shell, CER); lsph(0, .5, 0, .86, .44, .72, C.wood, CER);
    for (let k = 0; k < 6; k++) lsph(cos(k * 1.05) * .26, .66, sin(k * 1.05) * .22, .2, .1, .18, C.walnut, CER);
    lcyl(0, .7, 0, .16, .12, .16, C.brass, BR); for (let k = 0; k < 6; k++) lsph(cos(k + t * .3) * .12, .84, sin(k + t * .3) * .12, .06, .06, .06, C.brass, BR);
    const nod = sleepy ? sin(t * .5) * .05 - .06 : 0;
    lsph(.62, .3 + nod, 0, .3, .24, .26, C.shell, CER); eyes(.72, .36 + nod, 0, .08, .07, sleepy ? .8 : 0);
    if (dibber) lcyl(.3, .05, 0, .02, .3 + .2 * dibber, .02, C.brass, BR);
    ring(.38, .56, .46, on); ringGlow(.4, on);
  },
  owl(x, y, z, r, t, eye = 1) {
    frame(x, y, z, r);
    lsph(0, .3, 0, .42, .56, .4, C.shell, CER); for (const k of SD2) lsph(-.04, .3, k * .2, .3, .42, .06, C.wood, CER, 0, 0, k * .15);
    lsph(.05, .68, 0, .4, .34, .38, C.shell, CER);
    for (const k of SD2) lcyl(.02, .8, k * .12, .04, .12, .03, C.wood, CER, 0, 1, 0, k * .4);
    for (const k of SD2) { lsph(.2, .7, k * .09, .07, .13, .13, C.gold2, 4, 0, 2.6 * eye); lspr(.24, .7, k * .09, .18, C.gold2, 0, .9 * eye); }
    lfwd(.22, .62, 0, .02, .06, C.brass, PI / 2 + .5, BR, 1);
    for (const k of SD2) lbox(.08, 0, k * .08, .14, .03, .06, C.brass, BR);
    ring(.3, .22, .21, 1); ringGlow(.3);
  },
  beetle(x, y, z, r, t) {
    frame(x, y, z, r);
    lsph(0, 0, 0, .62, .28, .5, C.shell, CER); lsph(-.04, .05, 0, .5, .2, .48, C.wood, CER); lbox(-.04, .15, 0, .02, .02, .5, C.brass, BR);
    lsph(.3, 0, 0, .2, .16, .22, C.shell, CER); eyes(.37, .03, 0, .07, .06);
    lcyl(-.04, .14, 0, .14, .2, .14, C.brass, BR, 0, .1); lsph(-.04, .25, 0, .2, .18, .2, C.wood, 0);
    for (let k = 0; k < 3; k++) for (const s of SD2) lcyl(-.15 + k * .15, -.05, s * .2, .01, .16, .01, C.brass, BR, 0, 0, 0, s * 2.4);
    const p = (t * 1.2) % 1; lspr(0, -.2 - p * .5, 0, .1, C.cream, 0, .3 * (1 - p));
    ring(0, .32, .26); ringGlow(.02);
  },
  humming(x, y, z, r, t) {
    frame(x, y, z, r);
    lsph(0, 0, 0, .2, .1, .1, C.shell, CER); lsph(.1, .04, 0, .09, .08, .08, C.shell, CER); lsph(-.02, .03, 0, .1, .04, .09, C.wood, CER);
    lfwd(.14, .04, 0, .006, .14, C.brass, PI / 2 + .3, BR); eyes(.13, .06, 0, .03, .03);
    lspr(0, .06, .09, .14, MIST1, 0, .2); lspr(0, .06, -.09, .14, MIST1, 0, .2);
    const p = (t * 1.5) % 1; lspr(.27, .0 - p * .6, 0, .05, MIST3, 0, .6 * (1 - p));
    lcyl(0, -.02, 0, .055, .01, .055, C.green1, 4, 0, 0, 2.6);
  },
};
// ---------------- the working bots: routes and timing ----------------
const LOBBY_ELEV = [[-6.2, -37.6], [-2.1, -37.6], [2.1, -37.6], [6.2, -37.6]];
const BOT = {};
function setupBots() {
  BOT.reindeer = route([[-10, 23.4], [4, 23.6], [16, 23.5], [30, 23.6]], .5);
  BOT.bear = route([[-30, 27.5], [0, 27.5], [24, 27.5], [44, 27.5]], .5);
  BOT.harv = route([[-10, 48.6], [20, 48.4], [48, 48.6]], .5);
  BOT.mule = route([[63, 23.4], [40, 23.6], [16, 23.2], [12, 16], [10, 2], [6, -12], [2.9, -18], [2.9, -26], [2.4, -32], [2.1, -36.2]], .4);
  BOT.cour = route([[-17, 90], [-17, 60], [-14, 47.8], [-2, 47.6], [6.6, 45], [6.6, 27], [9, 18], [8.5, 4], [5, -10], [-2.9, -18], [-2.9, -26], [-2.4, -32], [-2.1, -36.2]], .4);
  BOT.otter = route([[-8.5, 18], [-8.6, 8], [-8, -6], [-5, -13], [0, -16], [5, -13], [8, -6], [8.6, 8], [8.5, 18], [0, 19.5], [-8.5, 18]], .4);
  BOT.fire = route([[-14.5, -19], [-14.5, 19], [14.5, 19], [14.5, -19], [-14.5, -19]], .4);
  BOT.beaver = route([[41, 28.2], [43.5, 25], [46, 22.4]], .3);
}
// the turnstile wings, the elevator doors and the moving cars also live here
// where the tour finds the bots it turns to (see FEATS in 60-app.js)
const P3 = () => ({ x: 0, y: 0, z: 0, hide: 0 });
const DYN = { at: { owl: P3(), pen: P3(), fox: P3(), lob: P3(), hum: P3(), beetle: P3(), otter: P3(), rein: P3(), bear: P3() }, bear: { x: 0, z: 0 }, elev: [0, 0, 0, 0], turn: 0, mule: { x: 0, z: 0, hide: 0 }, cour: { x: 0, z: 0, hide: 0 }, lights: new Float32Array(16 * 8), ln: 0, movers: new Float32Array(32), mn: 0 };
function dlight(x, y, z, r, c, i) { if (DYN.ln >= 16) return; const o = DYN.ln++ * 8, f = DYN.lights; f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = r; f[o + 4] = c[0]; f[o + 5] = c[1]; f[o + 6] = c[2]; f[o + 7] = i; }
function at(k, x, y, z) { const p = DYN.at[k]; p.x = x; p.y = y; p.z = z; }
function mover(x, z) { if (DYN.mn < 16) { DYN.movers[DYN.mn * 2] = x; DYN.movers[DYN.mn * 2 + 1] = z; DYN.mn++; } }
// a ping-pong walker along a route: returns distance, with smooth turnarounds and pauses at each end
let PPD = 0; // direction of the last pingpong call
function pingpong(R, t, speed, pause) { const L = R.len, T = L / speed, cyc = 2 * (T + pause), u = ((t % cyc) + cyc) % cyc; if (u < T) { PPD = 1; return u * speed; } if (u < T + pause) { PPD = 0; return L; } if (u < 2 * T + pause) { PPD = -1; return L - (u - T - pause) * speed; } PPD = 0; return 0; }
// a delivery run: walk the route in, wait at the elevator, ride up (hidden), come back down and walk out
const DM = { d: 0, dir: 0, stage: 0, k: 0 }, DC = { d: 0, dir: 0, stage: 0, k: 0 };
function delivery(R, t, speed, o, out) {
  const T = R.len / speed, cyc = 2 * T + 16, u = ((t + o) % cyc + cyc) % cyc;
  out.d = R.len; out.dir = 0; out.k = 0;
  if (u < T) { out.d = u * speed; out.dir = 1; out.stage = 0; out.k = u / T; }
  else if (u < T + 3) { out.stage = 1; out.k = (u - T) / 3; }
  else if (u < T + 11) { out.stage = 2; out.k = (u - T - 3) / 8; }
  else if (u < T + 16) { out.stage = 3; out.k = (u - T - 11) / 5; }
  else { out.d = R.len - (u - T - 16) * speed; out.dir = -1; out.stage = 4; }
  return out;
}
const yawOf = (dx, dz) => atan2(-dz, dx);
// A gift-wrapping penguin's trip: load up at the table, waddle to a new spot just outside the presents round the
// tree (anywhere within 60 degrees either side of the table's side, so the straight walk never cuts through them), set
// the present down and go back empty. Each trip picks a new spot.
const PT = { x: 0, z: 0, yaw: 0, v: 0, parcel: 0 }, PEN0 = [0, 6.1], PEN_R = 5.3, PEN_WALK = 12, PEN_WAIT = 1.8;
function penTrip(t, i) {
  const P = 2 * (PEN_WALK + PEN_WAIT), n = floor(t / P), u = t - n * P;
  const f = atan2(PEN0[1] - TREE.z, PEN0[0] - TREE.x) + (fract(sin(n * 12.9898 + i * 78.233) * 43758.5453) - .5) * 2.1;
  const x0 = PEN0[0] + (i - 1) * .8, qx = TREE.x + cos(f) * PEN_R, qz = TREE.z + sin(f) * PEN_R, dx = qx - x0, dz = qz - PEN0[1], out = yawOf(dx, dz);
  const go = s => { const k = s * s * (3 - 2 * s); PT.x = x0 + dx * k; PT.z = PEN0[1] + dz * k; };
  if (u < PEN_WAIT) { go(0); PT.yaw = out; PT.v = 0; PT.parcel = 1; }
  else if (u < PEN_WAIT + PEN_WALK) { go((u - PEN_WAIT) / PEN_WALK); PT.yaw = out; PT.v = 1; PT.parcel = 1; }
  else if (u < 2 * PEN_WAIT + PEN_WALK) { go(1); PT.yaw = out; PT.v = 0; PT.parcel = u < 1.5 * PEN_WAIT + PEN_WALK ? 1 : 0; }
  else { go(1 - (u - 2 * PEN_WAIT - PEN_WALK) / PEN_WALK); PT.yaw = out + PI; PT.v = 1; PT.parcel = 0; }
}
function drawBots(t) {
  DYN.ln = 0; DYN.mn = 0;
  // lamplighter reindeer: walks the north sidewalk from lamp to lamp
  { const d = pingpong(BOT.reindeer, t * .6, .55, 4), dir = PPD, p = along(BOT.reindeer, d); const y = yawOf(p.dx * (dir || 1), p.dz * (dir || 1)); R.reindeer(p.x, p.z, y, t, dir ? 1 : 0); at('rein', p.x, 1.4, p.z); dlight(p.x, 2.6, p.z, 7, C.warm, 3); mover(p.x, p.z); }
  // gift-wrapping penguins shuttle between the table and the tree
  for (let i = 0; i < 3; i++) { penTrip(t + i * 9.2, i); R.penguin(PT.x, PT.z, PT.yaw, t + i, PT.v, PT.parcel ? 1 + (i & 1) : 0); if (i === 1) at('pen', PT.x, .7, PT.z); }
  // ornament-hanging fox circles the tree, its telescoping tail reaching up to the boughs
  { const a = t * .12, x = sin(a) * 6.3, z = -2 + cos(a) * 6.3, yaw = yawOf(cos(a), -sin(a)); const toTree = atan2(-(-2 - z), -x) - yaw; const ext = .5 + .5 * sin(t * .7); R.fox(x, z, yaw, t, 1, toTree, ext, .55 + .2 * ext); at('fox', x, .7, z); }
  // snowy owl drone adjusting the star
  { const a = t * .5, y = 18.2 + sin(t * 1.4) * .15; R.owlDrone(sin(a) * 1.1, y, -2 + cos(a) * 1.1, a + PI, t, 1); dlight(0, y, -2, 6, C.gold2, 3); at('owl', sin(a) * 1.1, y, -2 + cos(a) * 1.1); }
  // polar bear hauling a sled of parcels along the south bike lane
  { const d = pingpong(BOT.bear, t + 20, .8, 3), dir = PPD, p = along(BOT.bear, d); R.bear(p.x, p.z, yawOf(p.dx * (dir || 1), p.dz * (dir || 1)), t, dir ? 1 : 0); mover(p.x, p.z); DYN.bear.x = p.x; DYN.bear.z = p.z; at('bear', p.x, 1, p.z); }
  // harvester tripod with boughs and parcels along the hotel windows
  { const d = pingpong(BOT.harv, t + 60, .45, 5), dir = PPD, p = along(BOT.harv, d); R.harvester(p.x, p.z, yawOf(p.dx * (dir || 1), p.dz * (dir || 1)), t, dir ? 1 : 0); }
  // heron waterer in its knit scarf, misting the rain garden
  { const u = sin(t * .25); R.heron(30 + u * 1.4, 25.7, u > 0 ? PI : 0, t, abs(cos(t * .25))); }
  // otter sweeping the icy path; firefly pair clearing snow (blinking warm gold)
  { const d = (t * .9) % BOT.otter.len, p = along(BOT.otter, d); R.otter(p.x, p.z, yawOf(p.dx, p.dz), t, 1); at('otter', p.x, .45, p.z); }
  for (let i = 0; i < 2; i++) { const d = (t * .5 + i * .6) % BOT.fire.len, p = along(BOT.fire, d); R.firefly(p.x + i * .25, p.z + i * .2, yawOf(p.dx, p.dz), t + i); }
  // pack mule and courier: battery deliveries through the turnstile doors to the Centergy elevators
  const dm = delivery(BOT.mule, t, .7, 0, DM), dc = delivery(BOT.cour, t, .9, 18, DC);
  DYN.elev[2] = dm.stage === 1 ? min(1, dm.k * 3) : dm.stage === 2 ? max(0, 1 - dm.k * 4) : dm.stage === 3 ? (dm.k < .7 ? min(1, dm.k * 4) : max(0, (1 - dm.k) * 3)) : 0;
  DYN.elev[1] = dc.stage === 1 ? min(1, dc.k * 3) : dc.stage === 2 ? max(0, 1 - dc.k * 4) : dc.stage === 3 ? (dc.k < .7 ? min(1, dc.k * 4) : max(0, (1 - dc.k) * 3)) : 0;
  for (let rig = 0; rig < 2; rig++) {
    const D = rig ? dc : dm, key = rig ? 'cour' : 'mule';
    const Rt = rig ? BOT.cour : BOT.mule, p = along(Rt, D.d), back = D.stage >= 3, hide = D.stage === 2 || (D.stage === 1 && D.k > .7) || (D.stage === 3 && D.k < .3);
    let x = p.x, z = p.z; if (D.stage === 1) z -= D.k * 1.2; if (D.stage === 3) z -= (1 - D.k) * 1.2;
    const y = D.dir < 0 ? yawOf(-p.dx, -p.dz) : D.dir > 0 ? yawOf(p.dx, p.dz) : (back ? PI / 2 : -PI / 2);
    DYN[key].x = x; DYN[key].z = z; DYN[key].hide = hide;
    if (!hide) { if (rig) R.courier(x, z, y, t, D.dir ? 1 : 0, 3, back ? .1 : 1); else R.mule(x, z, y, t, D.dir ? 1 : 0, back ? .1 : 1); mover(x, z); }
  }
  { const m = DYN.mule, c = DYN.cour, q = !m.hide && m.z < -23 ? m : !c.hide && c.z < -23 ? c : null; if (q) at('lob', q.x, 1.1, q.z); DYN.at.lob.hide = q ? 0 : 1; }
  // beaver carrying packs between a tarped car and the Charge Bar
  { const d = pingpong(BOT.beaver, t, .5, 3), dir = PPD, p = along(BOT.beaver, d); R.beaver(p.x, p.z, yawOf(p.dx * (dir || 1), p.dz * (dir || 1)), t, dir ? 1 : 0, dir > 0 ? 1 : dir < 0 ? .1 : 0); }
  // night-watch owl on the lamppost and a hovering beetle feeder and hummingbird
  R.beetle(-11.5, 1.6 + sin(t * 2) * .06, 2.5 + 1.8, -PI / 2 + sin(t * .4) * .3, t); at('beetle', -11.5, 1.5, 4.3);
  R.humming(-1.6 + sin(t * .9) * .5, .9 + sin(t * 3) * .05, -20.2, sin(t * .9) > 0 ? 0 : PI, t); at('hum', -1.6 + sin(t * .9) * .5, .9, -20.2);
  // turnstile wings turn steadily, a little faster while a bot passes through
  const near = (D) => hypot(D.x - 0, D.z + 23.2) < 4 && !D.hide;
  DYN.turn += (near(DYN.mule) || near(DYN.cour) ? .03 : .008);
  turnstile(DYN.turn); elevatorDoors();
  // and two along the lower road under the buildings, at the foot of the stair down from the northwest corner
  for (let i = 0; i < 2; i++) { const east = i === 0, x = east ? ((t * 6 + 30) % 130) + LOW.x0 : LOW.x1 - ((t * 5.5 + 85) % 130), z = east ? -41.6 : -45.2;
    if (x > LOW.x0 + 3 && x < LOW.x1 - 3) { CARY = LOW.y + .15; car(x, z, east ? 0 : PI, 1, i + 4); CARY = 0; dlight(x + (east ? 3.2 : -3.2), LOW.y + .8, z, 12, C.led, 5); } }
  // two cars drive slowly along 5th, with the smart streetlights brightening as they pass
  for (let i = 0; i < 2; i++) { const east = i === 0, x = east ? ((t * 5.5 + 60) % 420) - 210 : 210 - ((t * 5 + 150) % 420), z = east ? 39 : 33.8; car(x, z, east ? 0 : PI, 1, i + 2); dlight(x + (east ? 3.2 : -3.2), .8, z, 14, C.led, 6); mover(x, z); }
}
// revolving glass turnstile at the Centergy One main entrance (wings are drawn every frame)
function turnstile(a) {
  for (let k = 0; k < 3; k++) { const w = a + k * TAU / 3; box(0 + cos(w) * .78, .05, -23.2 + sin(w) * .78, 1.5, 2.3, .03, C.metal, 13, -w); box(cos(w) * 1.5, .05, -23.2 + sin(w) * 1.5, .05, 2.3, .06, C.brass, BR, -w); }
}
function elevatorDoors() {
  for (let i = 0; i < 4; i++) { const [x, z] = LOBBY_ELEV[i], o = DYN.elev[i] * .62; for (const k of SD2) box(x + k * (.31 + o), 0, z + .08, .62, 2.4, .06, STEEL, 13); }
}
// ---- modern cars: a real car's lines from a few clean pieces ----
// The lower body is a rounded rectangle in plan (two crossed slabs and four corner posts) from the sill to the waist.
// Above the waist a cap of the same plan narrows as it rises, so the nose and tail slope back and the sides roll in;
// flattened domes round its corners, so no edge is left square. A thin hood slopes down to the nose and a short deck
// runs back to the tail. The greenhouse has a flat roof: a raked windshield and rear window (thick tilted slabs whose
// outer faces run from the belt to the roof edges), side glass between them, slim body-coloured pillars lying along the
// glass edges, and a thin roof panel whose edges roll over.
// Body types: [length, half wheelbase, wheel radius, belt, roof, cowl x, roof front x, roof rear x, rear glass base x,
//              width, pickup bed]
// Proportions: a solid lower body and a low glasshouse. The glass and roof take about a third of the height; the
// large pickup keeps its tall body, with only its cab kept low.
const CAR_TYPES = [
  [4.05, 1.27, .31, .95, 1.37, .72, .13, -1.38, -1.8, 1.78, 0],  // compact hatchback
  [4.75, 1.42, .32, .93, 1.33, .95, .28, -1.2, -1.62, 1.84, 0],  // sedan
  [4.6, 1.38, .36, 1.07, 1.58, .98, .39, -1.9, -2.1, 1.88, 0],   // crossover SUV
  [4.85, 1.5, .33, 1.05, 1.85, 1.55, 1.07, -2.24, -2.34, 1.86, 0], // small electric van
  [5.3, 1.68, .36, 1.04, 1.71, 1.15, .63, -.62, -.7, 1.9, 1],    // large pickup
  [4.75, 1.42, .33, .98, 1.48, .95, .54, -.64, -.72, 1.8, 1],    // small pickup
];
// pearl white, silver, graphite, deep blue, red, sage, sand, slate
const PAINTS = [[.86, .86, .83], [.6, .62, .64], [.17, .18, .2], [.05, .11, .3], [.55, .05, .05], [.36, .4, .34], [.52, .48, .4], [.28, .34, .4]];
const TIRE = [.025, .025, .03], RIM = [.55, .57, .6], UNDER = [.03, .03, .035], CARGLASS = [.015, .02, .03], LEDW = [1, .95, .88], LEDR = [1, .08, .05];
const SHADOW = [.012, .013, .02], PAINT = 19, FABRIC = 20, TARPC = [.05, .075, .18], TARPD = [.03, .035, .06], TARPW = [.12, .15, .26], TARPG = [.025, .04, .11];
let CARY = 0; // base height for cars (raised on the parking deck)
const WAIST = .26; // the cap above the waist: from belt - WAIST up to belt - .1
// A raked glass slab: outer face from (xb, belt) up to (xt, top), thick enough to meet the side glass. SL.x and SL.y
// place it; at(t) places a thinner piece (a pillar) of thickness t lying on the same outer face.
const SL = { x: 0, y: 0, len: 0, d: 0, tl: 0, bx: 0, by: 0, nx: 0, ny: 0, at(t) { this.px = this.bx - this.nx * t / 2; this.py = this.by - this.ny * t / 2; }, px: 0, py: 0 };
function slab(xb, xt, belt, top) {
  const dx = xt - xb, dy = top - belt, len = hypot(dx, dy), ux = dx / len, uy = dy / len, d = abs(dx) * dy / len + .03, sg = dx < 0 ? 1 : -1;
  SL.bx = xb - ux * .1; SL.by = belt - uy * .1;                         // start a little inside the body
  SL.nx = sg * uy; SL.ny = abs(ux); SL.at(d); SL.x = SL.px; SL.y = SL.py; SL.len = len + .1; SL.d = d; SL.tl = atan2(dx, dy);
  return SL;
}
// the shell of a car, drawn in paint and glass, or as a stretch cover lying e metres off the paint
function carShell(T, P, G, mat, gmat, e) {
  const [L, , wr, belt, roof, A, B, D, Cg, W, bed] = T, s0 = wr * .8, e2 = 2 * e, hl = L / 2, rc = .3, y1 = belt - WAIST, hb = y1 - s0, hc = WAIST - .1;
  lbox(0, s0, 0, L - 2 * rc + e2, hb, W + e2, P, mat);                                             // lower body, crossed slabs
  lbox(0, s0, 0, L + e2, hb, W - 2 * rc + e2, P, mat);
  for (const i of SD2) for (const k of SD2) lcyl(i * (hl - rc), s0, k * (W / 2 - rc), rc + e, hb, rc + e, P, mat); // rounded corners
  // the cap: nose and tail slope back about 20 cm, the sides roll in 6 cm, domes round the corners
  lbox(0, y1, 0, L + e2, hc + e, W - 2 * rc + e2, P, mat, 0, .4 / L);
  lbox(0, y1, 0, L - 2 * rc + e2, hc + e, W + e2, P, mat, 0, .12 / W);
  for (const i of SD2) for (const k of SD2) lsph(i * (hl - rc), y1, k * (W / 2 - rc), 2 * (rc + e), 2 * (hc + e), 2 * (rc + e), P, mat);
  const r0 = A + .1, r1 = bed ? -hl + .22 : Cg - .1;
  lbox((r0 + r1) / 2, belt - .1, 0, r0 - r1 + e2, .1 + e, W - .12 + e2, P, mat, 0, .06);          // shoulder band, rolling in
  const hn = hl - .16, hlen = hn - A;                                                              // hood, falling 9 cm to the nose
  lbox((A + hn) / 2, belt - .165, 0, W - .2 + e2, .08 + e, hlen + e2, P, mat, PI / 2, .14, 0, atan2(.09, hlen));
  const dt = -hl + .18, dk = Cg - dt;
  if (!bed && dk > .12) lbox((Cg + dt) / 2, belt - .12, 0, dk + e2, .12 + e, W - .2 + e2, P, mat, 0, .1); // rear deck
  if (bed) lbox((Cg - .12 + dt + .1) / 2, belt - .02, 0, Cg - .22 - dt, .028 + e, W - .34, e ? TARPC : UNDER, mat); // pickup bed (covered flat)
  const gw = W * .9 + e2, rt = roof - .04;
  lbox((B + D) / 2, belt - .06, 0, B - D + e2, rt - belt + .06, gw, G, gmat);                       // side glass
  let s = slab(A, B, belt, rt); const fx0 = s.x, fy0 = s.y, fl = s.len, fd = s.d, ft = s.tl; s.at(.07); const ax = s.px, ay = s.py;
  lbox(fx0, fy0, 0, gw, fl, fd + e, G, gmat, PI / 2, 0, 0, ft);                                     // windshield
  s = slab(Cg, D, belt, rt); const bx0 = s.x, by0 = s.y, bl = s.len, bd = s.d, bt = s.tl; s.at(.07); const cx = s.px, cy = s.py;
  lbox(bx0, by0, 0, gw, bl, bd + e, G, gmat, PI / 2, 0, 0, bt);                                     // rear window
  lbox((B + D) / 2, rt - .01, 0, B - D + .06 + e2, .06 + e, gw + .01, P, mat, 0, .3);               // roof panel, edges rolling over
  if (!e) {
    for (const k of SD2) {
      lbox(ax, ay, k * (gw / 2 - .035), .08, fl, .085, P, mat, PI / 2, 0, 0, ft);                    // A-pillars, along the windshield edge
      lbox(cx, cy, k * (gw / 2 - .06), .13, bl, .085, P, mat, PI / 2, 0, 0, bt);                     // C-pillars, along the rear glass edge
    }
    lbox(B - (B - D) * .46, belt - .02, 0, .08, rt - belt + .02, gw + .008, P, mat);   // B-pillar
  }
  const mx = A - .14;
  for (const k of SD2) { lbox(mx + .02, belt - .02, k * (W / 2 - .02), .1, .06, .12, P, mat); lsph(mx, belt + .02, k * (W / 2 + .06), .2 + e2, .13 + e2, .15 + e2, P, mat); } // mirrors on short arms
  return mx;
}
// snow that builds on a parked car in a blizzard (mat 21 rises with the snow depth): on each panel a flat slab
// that narrows toward its top, so its edges slope like settled snow
const lsnow = (k, lx, ly, lz, sx, f, sz, tap = 0, dy = 0, tilt = 0) => E(k, fx(lx, lz), F.y + ly, fz(lx, lz), F.r + dy, sx, f, sz, tap, C.snow, 21, 0, 0, f, tilt);
function carSnow(T) {
  const [L, , , belt, roof, A, B, D, Cg, W, bed] = T, hl = L / 2, hn = hl - .16, hlen = hn - A, ha = atan2(.09, hlen), gw = W * .9;
  const pile = (x, y, len, w, f, dy = 0, tilt = 0) => {
    const sl = dy ? w : len, sw = dy ? len : w;
    lsnow(0, x, y, 0, sl - .04, f, sw - .04, .18, dy, tilt);
  };
  pile((B + D) / 2, roof - .035, B - D + .04, gw, .7);                                              // roof
  pile((A + hn) / 2, belt - .08, hlen, W - .4, .5, PI / 2, ha);                                     // hood
  const dk = Cg - (-hl + .1);
  if (bed || dk > .3) { const x1 = bed ? Cg - .12 : Cg, x0 = -hl + .2; pile((x0 + x1) / 2, belt - .04, x1 - x0, W - .3, .55); } // deck or bed
}
function car(x, z, r, moving = 0, ci = 0, cover = 0, charge = 0) {
  frame(x, CARY - .15, z, r);
  const T = CAR_TYPES[(ci * 7 + 3) % CAR_TYPES.length], P = PAINTS[(ci * 5 + 1) % 8], [L, wb, wr, belt, , , , , , W] = T, ys = belt - .18, hl = L / 2;
  lbox(0, .004, 0, L - .2, .01, W - .5, SHADOW, 50); lbox(0, .004, 0, L - .7, .01, W + .02, SHADOW, 50);           // contact shadow, rounded at the corners
  lbox(0, wr * .35, 0, L - .7, wr * .45, W - .16, UNDER, 0);                                       // underbody between the wheels
  const oz = W / 2 + (cover ? .03 : .014), az = W / 2 + (cover ? .016 : .002), ar = min(wr + .07, belt - WAIST + .02 - wr), y1 = belt - WAIST;
  for (let w = 0; w < 4; w++) {
    const wx = w & 1 ? -wb : wb, s = w & 2 ? -1 : 1;
    lcyl(wx, wr, s > 0 ? oz - .24 : -oz, wr, .24, wr, TIRE, 0, 0, 0, 0, PI / 2);                    // tire
    lcyl(wx, wr, s > 0 ? oz : -oz - .012, wr * .64, .012, wr * .64, RIM, 13, 0, 0, 0, PI / 2);     // alloy face
    lcyl(wx, wr, s > 0 ? oz + .012 : -oz - .02, wr * .3, .008, wr * .3, UNDER, 13, 0, 0, 0, PI / 2); // hub
    lcyl(wx, wr, s > 0 ? az : -az - .006, ar, .006, ar, C.eye, 0, 0, 0, 0, PI / 2);                 // dark wheel arch
  }
  if (!cover) {
    carShell(T, P, CARGLASS, PAINT, 16, 0);
    lbox(hl - .02, y1 - .07, 0, .05, .045, W - .66, LEDW, 4, 0, 0, moving ? 3.5 : .12);            // slim LED bar, front
    lbox(-hl + .02, y1 - .07, 0, .05, .05, W - .66, LEDR, 4, 0, 0, moving ? 2.2 : .3);           // light bar, rear
    lbox(hl - .01, wr * .8 + .06, 0, .04, .14, W - .84, UNDER, 0);                                  // lower intake
    for (const k of SD2) for (const hx of [.3, -.7]) lbox(hx, y1 - .06, k * (W / 2 + .002), .17, .025, .008, RIM, 13); // flush handles
    if (moving) for (const k of SD2) { lspr(hl + .05, y1 - .05, k * .6, .22, C.led, 0, 1.4); lspr(-hl - .02, y1 - .045, k * (W / 2 - .42), .13, C.redB, 0, 2.6); } // headlight and tail-light glows, on the car's own light bars
  } else {
    // a tight stretch cover: the same shell 1.2 cm out, a hem tucked just under the sill, tension wrinkles
    const mx = carShell(T, TARPC, TARPG, FABRIC, FABRIC, .012), s0 = wr * .8;
    lbox(0, s0 - .045, 0, L - .58, .04, W - .02, TARPD, FABRIC); lbox(0, s0 - .045, 0, L - .02, .04, W - .58, TARPD, FABRIC);
    for (let w = 0; w < 4; w++) {                                                                  // fans of wrinkles over each arch
      const wx = w & 1 ? -wb : wb, s = w & 2 ? -1 : 1;
      for (let j = -1; j <= 1; j++) lbox(wx + j * .16, wr + ar - .05, s * (W / 2 + .014), .008, .14 + .04 * (1 - abs(j)), .012, TARPW, FABRIC, PI / 2, 0, 0, j * .45);
    }
    for (const k of SD2) for (let j = 0; j < 3; j++) lbox(mx - .12 - j * .1, ys - .24, k * (W / 2 + .014), .008, .2, .012, TARPW, FABRIC, PI / 2, 0, 0, -.5 - j * .25); // wrinkles below the mirrors
    const lc = charge > .5 ? C.green1 : C.amber;
    lbox(hl - .75, y1 - .1, W / 2 + .016, .08, .05, .008, lc, 4, 0, 0, 2.4); lspr(hl - .75, y1 - .08, W / 2 + .06, .1, lc, 0, 1.4);
  }
  if (!moving) carSnow(T);
}
