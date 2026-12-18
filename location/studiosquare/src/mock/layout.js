// Tech Square on 5th Street, Midtown Atlanta. Footprints and heights from OpenStreetMap
// (© OpenStreetMap contributors, ODbL), via ../goals/world/energy/tech-square-map.js.
// Data units are 4 m; scene units are meters with the origin at the square's center,
// +X east, +Z south. 5th Street runs east-west along Z = 36.
const M = (ux, uz) => [(ux - 38) * 4, (uz + 8.5) * 4];
// [x0, x1, z0, z1 (data units), height (data units), kind 0 brick 1 glass 2 deck, near]
const BLD = [
  [20.9, 32.6, -24, -3.3, 5.83, 0, 1],   // TSRB, west side of the square
  [34.6, 41.5, -23.9, -14.3, 16.33, 1, 1], // Centergy One, north side
  [41.4, 53.1, -23.8, -14.3, 14, 1, 1],  // Centergy east wing
  [43.5, 52.9, -14.3, -3.1, 5.75, 1, 1], // Centergy annex, east side, storefronts
  [20.5, 33, 4, 26, 4.67, 0, 1],         // Global Learning Center, across 5th
  [34.5, 52, 4.2, 24.6, 8.5, 0, 1],      // Georgia Tech Hotel, across 5th
  [29.5, 47, 24.6, 46, 4.5, 2, 0],       // Technology Square Parking Deck
  [59, 86, 9, 25, 4.67, 0, 0],           // Scheller College of Business
  [58.8, 67, 3.2, 9, 4.67, 1, 0],        // Barnes & Noble corner
  [58.4, 86.8, -18.8, -1.1, 3.4, 1, 0],  // Scheller tower podium
  [38.1, 53.2, -34.4, -28.1, 24.5, 1, 0],// Square on 5th
  [59, 86.3, -30.2, -21.8, 8, 1, 0],     // Midcity Lofts
  [17.2, 52.9, -71.3, -43.4, 17.1, 1, 0],// NCR Global HQ
  [17.3, 31.4, -51.6, -28.3, 4.5, 2, 0], // Tech Square deck (north)
  [72.3, 86.3, -42.9, -38.3, 16, 1, 0],  // Renaissance Midtown
  [75.6, 86.8, -71.1, -50.5, 24, 1, 0],  // Alexan on 8th
  [76.9, 85.8, 29.7, 46.4, 29.73, 1, 0], // CODA tower
  [58.8, 76.9, 40.6, 45.9, 6, 1, 0],     // CODA base
  [46.5, 51.6, 29, 46, 4.67, 1, 0],      // Economic Development Building
  [74, 86.3, 50.8, 66.5, 13.5, 1, 0],    // Elevance Health
  [39, 52, 51, 80.5, 17.1, 1, 0],        // The Standard
  [98.4, 108.4, -10.9, 13, 16.25, 0, 0], // Biltmore Innovation Center
  [94.3, 122.5, -31.2, -17.9, 5.4, 1, 0],// Biltmore apartments
  [94, 117.6, 18, 46.9, 5.44, 2, 0],     // 759 West Peachtree
];
const STREET_Z = 36.4, ROAD = 7, SPRING_X = 70.8;
// palette
const P = {
  shell: [.9, .88, .84], wood: [.5, .32, .18], brass: [.78, .6, .3], silver: [.72, .74, .76],
  brick: [.42, .2, .13], glass: [.1, .13, .18], deck: [.32, .3, .3], snow: [.78, .8, .86],
  road: [.09, .09, .11], walk: [.42, .4, .4], green: [.08, .2, .12], iron: [.04, .04, .05],
  lamp: [1, .72, .38], bike: [.12, .38, .2], ice: [.55, .85, .8], red: [.55, .06, .06],
};
function buildLayout(V) {
  const bx = [], sp = [], li = [];
  const box = (x, y, z, sx, sy, sz, rot, tap, c, mat, em, seed, hh) => bx.push(x, y, z, rot || 0, sx, sy, sz, tap || 0, c[0], c[1], c[2], mat || 0, em || 0, seed || 0, hh || sy, 0);
  const glow = (x, y, z, s, c, k, i) => { i = i || 1; sp.push(x, y, z, s, c[0] * i, c[1] * i, c[2] * i, k || 0); };
  const light = (x, y, z, r, c, i) => { if (li.length < 512) li.push(x, y, z, r, c[0], c[1], c[2], i); };
  // rotated part helper for multi-box props
  const part = (ox, oz, rot) => [ox * Math.cos(rot) + oz * Math.sin(rot), -ox * Math.sin(rot) + oz * Math.cos(rot)];
  // ground, streets, sidewalks, bike lanes
  box(0, -1, 0, 900, 1, 900, 0, 0, P.snow, 3);
  box(40, -.95, STREET_Z, 520, 1, ROAD * 2, 0, 0, P.road, 5);
  box(SPRING_X, -.94, 0, 16, 1, 600, 0, 0, P.road, 5);
  for (const s of [-1, 1]) {
    box(40, -.9, STREET_Z + s * (ROAD + 1), 520, 1, 2, 0, 0, P.bike, 5);           // green bike lanes
    for (let x = -150; x < 200; x += 9) box(x, 0, STREET_Z + s * (ROAD + 2.3), 3.2, .5, .7, 0, 0, P.green, 0); // planter dividers
  }
  box(0, -.97, 0, 43, 1, 44, 0, 0, [.5, .48, .5], 3);                              // the square's paving
  // buildings
  for (const b of BLD) {
    const [x0, z0] = M(b[0], b[2]), [x1, z1] = M(b[1], b[3]), h = b[4] * 4;
    const c = b[5] === 0 ? P.brick : b[5] === 1 ? P.glass : P.deck;
    box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, h, z1 - z0, 0, 0, c, b[5] === 2 ? 0 : b[5] === 0 ? 2 : 1, 0, (x0 * 7 + z0) % 97, h);
    if (b[5] !== 2) box((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + .6, .6, z1 - z0 + .6, 0, 0, [.2, .18, .18], 0);
    if (b[5] === 2) for (let k = 1; k * 3.2 < h; k++) box((x0 + x1) / 2, k * 3.2 - .2, (z0 + z1) / 2, x1 - x0 + .4, .35, z1 - z0 + .4, 0, 0, [.5, .48, .46], 0);
  }
  // green roofs (TSRB, hotel) with planters, small trees, solar benches
  const roof = (x0, x1, z0, z1, y) => {
    box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 - 4, .5, z1 - z0 - 4, 0, 0, [.14, .22, .14], 0);
    for (let x = x0 + 5; x < x1 - 4; x += 8) for (let z = z0 + 5; z < z1 - 4; z += 9) { box(x, y + .5, z, .3, 1.4, .3, 0, 0, P.wood); box(x, y + 1.4, z, 2.2, 2.6, 2.2, 0, .7, [.1, .22, .14], 0); glow(x, y + 2.8, z, .5, P.lamp, 2, 1.5); }
  };
  { const [a, b] = M(20.9, -24), [c, d] = M(32.6, -3.3); roof(a, c, b, d, 23.3); }
  { const [a, b] = M(34.5, 4.2), [c, d] = M(52, 24.6); roof(a, c, b, d, 34); }
  // solar canopies on the parking deck roof, with charge lights
  { const [a, b] = M(29.5, 24.6), [c, d] = M(47, 46);
    for (let x = a + 6; x < c - 4; x += 9) for (let z = b + 6; z < d - 4; z += 7) { box(x, 18, z, .25, 2.6, .25, 0, 0, P.silver); box(x, 20.5, z, 8, .2, 5, .12, 0, [.08, .12, .22], 0); glow(x, 18.8, z + 2, .35, [.3, 1, .5], 0, 2); } }
  // Victorian gas lampposts
  const lamp = (x, z) => {
    box(x, 0, z, .5, .5, .5, 0, 0, P.iron); box(x, .5, z, .18, 3.4, .18, 0, 0, P.iron); box(x, 2.9, z, .7, .07, .07, 0, 0, P.iron);
    box(x, 3.9, z, .42, .55, .42, 0, .3, P.lamp, 4, 4); box(x, 4.45, z, .5, .3, .5, 0, 1, P.iron);
    glow(x, 4.15, z, 1.4, P.lamp, 2, 1.1); light(x, 4.1, z, 16, P.lamp, 14);
  };
  // street trees with frost and warm string lights, rain gardens with ice
  const tree = (x, z, s) => { s = s || 1; box(x, 0, z, .3 * s, 3.4 * s, .3 * s, 0, 0, P.wood); box(x, 2.8 * s, z, 2.6 * s, 1.2 * s, 2.6 * s, .785, -.5, [.09, .15, .1]); box(x, 4 * s, z, 3.7 * s, 1.6 * s, 3.7 * s, 0, .45, [.1, .17, .12]); box(x, 5.6 * s, z, 2 * s, 1.3 * s, 2 * s, .4, .8, [.12, .2, .14]);
    for (let k = 0; k < 6; k++) glow(x + Math.cos(k * 2.1) * 1.5 * s, (3.4 + k * .4) * s, z + Math.sin(k * 2.1) * 1.4 * s, .22, P.lamp, 2, 3); };
  const rain = (x, z) => { box(x, -.3, z, 5, .5, 2.2, 0, 0, [.25, .2, .16]); box(x, -.05, z, 4.4, .1, 1.6, 0, 0, P.ice, 0, .25); for (let k = -1; k <= 1; k++) box(x + k * 1.4, .02, z, .7, .12, .7, 0, 0, [.5, .48, .46]); };
  for (let x = -150; x < 200; x += 18) {
    for (const s of [-1, 1]) {
      const z = STREET_Z + s * (ROAD + 4.6);
      if (Math.abs(x - SPRING_X) > 12) { tree(x, z); rain(x + 9, z); }
    }
    if (V.lamps === 'street' || V.lamps === 'both') { lamp(x + 4.5, STREET_Z - ROAD - 5.6); lamp(x + 13.5, STREET_Z + ROAD + 5.6); }
  }
  // parked cars along 5th: about 60% under solar tarps, charging posts with status rings
  let ci = 0;
  for (let x = -120; x < 180; x += 7.5) for (const s of [-1, 1]) {
    if (Math.abs(x - SPRING_X) < 14 || Math.abs(x) < 10 || ((x * 13 + s * 7) & 7) === 3) continue;
    const z = STREET_Z + s * (ROAD - 1.3), tarp = (ci++ * 37 % 10) < 6;
    const cc = [[.4, .1, .08], [.2, .22, .25], [.6, .6, .62], [.1, .14, .3]][ci % 4];
    box(x, .3, z, 4.4, .8, 1.9, 0, 0, cc); box(x - .2, 1.1, z, 2.6, .6, 1.7, 0, .2, tarp ? [.07, .1, .2] : cc);
    if (tarp) { box(x, .5, z, 4.6, .95, 2.05, 0, 0, [.07, .1, .2]); glow(x + 1.5, 1.2, z, .18, [.3, 1, .6], 0, 3); }
    if ((ci & 1) === 0) { const pz = z + s * 1.7; box(x + 2.6, 0, pz, .25, 1.3, .25, 0, 0, P.silver); glow(x + 2.6, 1.15, pz, .3, ci % 3 ? [.3, 1, .5] : [1, .7, .2], 0, 3); }
  }
  // lantern path: a winding chain of small ground lanterns through the whole scene
  const path = V.path, spirit = x => x < V.futureX ? [.5, .55, .7] : x < V.pastX ? [.85, .9, 1] : [1, .7, .3];
  for (let k = 0; k + 1 < path.length; k++) {
    const [ax, az] = path[k], [bx2, bz] = path[k + 1], L = Math.hypot(bx2 - ax, bz - az);
    for (let d = 0; d < L; d += 2.4) { const t = d / L, x = ax + (bx2 - ax) * t, z = az + (bz - az) * t, c = spirit(x);
      box(x, 0, z, .3, .45, .3, 0, .2, c, 4, 1.6); glow(x, .35, z, .55, c, 2, x < V.futureX ? .5 : 1.1);
      if ((d / 2.4 | 0) % 6 === 0) light(x, .8, z, 7, c, 3); }
  }
  if (V.lamps === 'path' || V.lamps === 'both') for (let k = 0; k < path.length; k++) if (k % 2 === 0) lamp(path[k][0] + 1.5, path[k][1] + 1.5);
  // the great tree (Victorian, decorated), star topped
  { const [tx, tz] = V.tree, Ht = V.treeH;
    box(tx, 0, tz, 4.5, .8, 4.5, 0, 0, P.wood); box(tx, .8, tz, .7, Ht * .2, .7, 0, 0, P.wood);
    for (let k = 0; k < 6; k++) { const y = Ht * (.12 + k * .14), w = Ht * (.5 - k * .07); box(tx, y, tz, w, Ht * .26, w, k * .5, 1, [.06, .17, .1]); }
    for (let k = 0; k < 90; k++) { const y = Ht * (.15 + .78 * k / 90), r = Ht * .25 * (1 - k / 90) + .3, a = k * 2.4;
      glow(tx + Math.cos(a) * r, y, tz + Math.sin(a) * r, .45, k % 5 ? P.lamp : P.red.map(v => v * 1.8 + .2), 2, 2.4); }
    glow(tx, Ht * 1.02, tz, 2.6, [1, .85, .5], 0, 3); light(tx, Ht * .5, tz, 30, P.lamp, 40); light(tx, 2, tz + 6, 16, P.lamp, 14); }
  // Three Spirits: Christmas Past silvery glow over the oldest trees and stone lanterns
  for (let k = 0; k < 5; k++) { const x = V.pastX - 8 - k * 9, z = V.pastZ; tree(x, z, 1.3); box(x + 3, 0, z, .9, 1.4, .9, 0, .4, [.55, .55, .58]); box(x + 3, 1.4, z, 1.1, .5, 1.1, 0, .8, [.55, .55, .58]);
    glow(x, 6, z, 7, [.5, .55, .7], 0, .35); glow(x + 3, 1.2, z, .5, [.85, .9, 1], 2, 1.5); light(x, 5, z, 18, [.75, .8, 1], 8); }
  // chimney smoke over the hotel roof (Christmas Present workshop below)
  for (let k = 0; k < 7; k++) glow(V.smoke[0] + k * k * .25, V.smoke[1] + k * 1.6, V.smoke[2] - k * .3, 1.6 + k * .9, [.05, .05, .06], 0, 1 - k * .1);
  // feast/workshop lights in the hotel storefronts across 5th
  for (let x = -12; x < 56; x += 8) { light(x, 2.5, 49, 9, [1, .72, .4], 10); box(x, 0, 49.6, 3, 1, 1.2, 0, 0, P.wood); box(x - .6, 1, 49.6, .5, 1.6, .5, 0, 1, [.06, .17, .1]); glow(x + .6, 1.4, 49.6, .22, P.lamp, 2, 3); }
  // wreaths on doors and garland on rails
  for (let x = -18; x < 22; x += 6) { box(x, 2.2, -22.6, 1.1, 1.1, .2, 0, 0, [.08, .2, .1]); glow(x, 2.0, -22.3, .2, [1, .2, .15], 0, 2); }
  // ---- bots (ceramic white, wood, brass; thin status rings) ----
  const ring = (x, y, z, on) => glow(x, y, z, .28, on ? [.3, 1, .5] : [1, .65, .2], 0, 3);
  const BOT = {
    reindeer(x, z, r) { const p = (a, b) => part(a, b, r); box(x, .9, z, 1.5, .8, .65, r, 0, P.shell); for (const [a, b] of [[-.5, -.22], [.5, -.22], [-.5, .22], [.5, .22]]) { const [u, v] = p(a, b); box(x + u, 0, z + v, .14, .95, .14, r, 0, P.wood); }
      { const [u, v] = p(.85, 0); box(x + u, 1.5, z + v, .35, .7, .35, r, 0, P.shell); box(x + u, 2.15, z + v, .5, .32, .32, r, 0, P.shell);
        for (const s of [-1, 1]) { const [a, b] = p(.75, s * .3); box(x + a, 2.4, z + b, .06, .6, .06, r, 0, P.brass); glow(x + a, 3.05, z + b, .45, P.lamp, 2, 2); } light(x + u, 3, z + v, 8, P.lamp, 5); }
      ring(x, 1.75, z, 1); },
    penguin(x, z, r) { box(x, 0, z, .55, .95, .45, r, .35, P.shell); box(x, .95, z, .36, .32, .36, r, .3, P.shell); box(x, .55, z, .58, .12, .48, r, 0, P.red); ring(x, 1.35, z, 1); },
    bear(x, z, r) { box(x, .45, z, 1.9, 1.1, 1.05, r, .1, P.shell); const [u, v] = part(1.1, 0, r); box(x + u, .85, z + v, .6, .55, .55, r, .2, P.shell);
      glow(x + u * 1.25, 1.2, z + v * 1.25, .9, [.4, .4, .45], 0, .8); for (const [a, b] of [[-.6, -.35], [.6, -.35], [-.6, .35], [.6, .35]]) { const [c, d] = part(a, b, r); box(x + c, 0, z + d, .3, .5, .3, r, 0, P.wood); }
      const [sx, sz] = part(-2.4, 0, r); box(x + sx, .2, z + sz, 1.9, .35, 1.1, r, 0, P.wood); box(x + sx, .55, z + sz, .6, .45, .5, r, 0, P.red); box(x + sx + .4, .55, z + sz, .5, .35, .5, r, 0, [.08, .25, .12]); ring(x, 1.65, z, 1); },
    fox(x, z, r) { box(x, .45, z, .9, .45, .38, r, 0, P.shell); const [u, v] = part(.55, 0, r); box(x + u, .75, z + v, .32, .3, .3, r, .3, P.shell);
      const [a, b] = part(-.8, 0, r); box(x + a, .6, z + b, .9, .2, .2, r, .5, P.wood); box(x + a * 1.2, .6, z + b, .2, 2.6, .2, r, .2, P.wood); glow(x + a * 1.2, 3.3, z + b, .3, [1, .3, .25], 2, 3); ring(x, 1, z, 1); },
    owl(x, y, z) { box(x, y, z, .5, .6, .45, 0, .3, P.shell); glow(x - .1, y + .42, z + .24, .2, [1, .9, .6], 0, 4); glow(x + .1, y + .42, z + .24, .2, [1, .9, .6], 0, 4); light(x, y, z + 1, 12, [1, .85, .6], 4); ring(x, y + .75, z, 1); },
    heron(x, z, r) { for (const s of [-1, 1]) { const [a, b] = part(0, s * .15, r); box(x + a, 0, z + b, .06, 1.3, .06, r, 0, P.wood); } box(x, 1.3, z, .7, .4, .35, r, .2, P.shell);
      const [u, v] = part(.35, 0, r); box(x + u, 1.6, z + v, .1, .9, .1, r, 0, P.shell); box(x + u * 1.6, 2.4, z + v * 1.6, .5, .14, .14, r, .5, P.brass); box(x + u, 1.62, z + v, .22, .12, .22, r, 0, P.red); ring(x, 1.85, z, 0); },
    tortoise(x, z, r) { box(x, .15, z, 1.2, .55, 1, r, .5, P.shell); box(x, .55, z, .5, .2, .5, r, 0, P.wood); glow(x, .8, z, .3, P.brass, 0, 2); ring(x, .95, z, 0); },
    otter(x, z, r) { box(x, .1, z, 1.3, .32, .4, r, .2, P.shell); const [a, b] = part(-.9, 0, r); box(x + a, .1, z + b, .7, .12, .25, r, 0, P.wood); ring(x, .6, z, 1); },
    mule(x, z, r) { box(x, .8, z, 1.4, .75, .6, r, 0, P.shell); for (const [a, b] of [[-.45, -.2], [.45, -.2], [-.45, .2], [.45, .2]]) { const [c, d] = part(a, b, r); box(x + c, 0, z + d, .14, .85, .14, r, 0, P.wood); }
      const [u, v] = part(.8, 0, r); box(x + u, 1.25, z + v, .35, .55, .32, r, .2, P.shell);
      box(x, 1.55, z, 1.07, .13, .48, r, 0, P.silver); glow(x, 1.7, z, .2, [.3, 1, .6], 0, 2); ring(x, 1.9, z, 1); },
    courier(x, z, r) { box(x, .3, z, 1.2, .5, .7, r, 0, P.shell); for (const s of [-1, 1]) { const [a, b] = part(s * .4, .38, r), [c, d] = part(s * .4, -.38, r); box(x + a, 0, z + b, .5, .5, .1, r, 0, P.iron); box(x + c, 0, z + d, .5, .5, .1, r, 0, P.iron); }
      for (let k = 0; k < 3; k++) box(x, .8 + k * .14, z, 1.07, .13, .48, r, 0, P.silver); glow(x + .3, 1.3, z, .18, [.3, 1, .6], 0, 2); ring(x, 1.4, z, 1); },
    fireflies(x, z) { for (let k = 0; k < 2; k++) { box(x + k * .5, 0, z, .14, .12, .14, 0, 0, P.shell); glow(x + k * .5, .22, z, .16, [1, .8, .3], 2, 4); } },
  };
  for (const b of V.bots) b[0] === 'owl' ? BOT.owl(b[1], b[2], b[3]) : BOT[b[0]](b[1], b[2], b[3] || 0);
  // snow particles (animated in the vertex shader around the camera)
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < V.snow; k++) sp.push(rnd(), rnd(), rnd(), .045 + rnd() * .05, .55, .58, .65, 1);
  return { boxes: new Float32Array(bx), sprites: new Float32Array(sp), lights: new Float32Array(li) };
}
