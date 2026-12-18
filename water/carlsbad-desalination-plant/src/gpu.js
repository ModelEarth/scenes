/* WebGPU core: the ground draped with the aerial, lit models, water that takes its color from the aerial and reflects the sky,
   a sky with sun, moon, stars and clouds, thin flow lines with moving arrowheads, and billboards (lamp glows and gauge bars).
   Units are meters. Nothing is allocated per frame except what the WebGPU API itself returns. */
const GPU = (() => {
  const UBF = 84, MAXF = 16;
  const WGSL = /* wgsl */ `
struct U { vp: mat4x4f, rx: vec4f, ry: vec4f, fw: vec4f, pd: vec4f, eye: vec4f, sun: vec4f, sunCol: vec4f, skyTop: vec4f, skyHor: vec4f,
  gnd: vec4f, fog: vec4f, p: vec4f, ext: vec4f, w2: vec4f, moon: vec4f, sel: vec4f, ext2: vec4f };
struct F { a: vec4f, b: vec4f, c: vec4f };
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<uniform> fl: array<F, ${MAXF}>;
@group(0) @binding(2) var aer: texture_2d<f32>;
@group(0) @binding(3) var lmp: texture_2d<f32>;
@group(0) @binding(4) var smp: sampler;
@group(0) @binding(5) var lu: texture_2d<f32>;
@group(0) @binding(6) var wlt: texture_2d<f32>;
fn h2(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
fn noise(p: vec2f) -> f32 { let i = floor(p); let f = fract(p); let w = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2f(1.0, 0.0)), w.x), mix(h2(i + vec2f(0.0, 1.0)), h2(i + vec2f(1.0, 1.0)), w.x), w.y); }
fn fbm(p0: vec2f) -> f32 { var p = p0; var a = 0.5; var s = 0.0; for (var i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2f(17.0, 9.0); a *= 0.5; } return s; }
fn skyc(d: vec3f) -> vec3f {
  let h = clamp(d.y, -0.3, 1.0);
  var c = mix(u.skyHor.rgb, u.skyTop.rgb, pow(max(h, 0.0), 0.5));
  if (h < 0.0) { c = mix(u.skyHor.rgb, u.gnd.rgb * 0.5, min(-h * 4.0, 1.0)); }
  let s = max(dot(d, u.sun.xyz), 0.0);
  // the sun: a small disc (about half a degree across), a tight glow and a wide one, warmer as it nears the horizon
  let low = smoothstep(0.35, 0.0, u.sun.y);
  let sc = mix(u.sunCol.rgb, u.sunCol.rgb * vec3f(1.0, 0.72, 0.45), low);
  c += sc * (smoothstep(0.99994, 0.99997, s) * 2.4 + pow(s, 900.0) * 0.5 + pow(s, 60.0) * 0.22 + pow(s, 8.0) * 0.07) * u.sun.w * step(-0.05, u.sun.y);
  // a thin band of haze where the sky meets the sea
  c = mix(c, u.fog.rgb, exp(-abs(d.y) * 45.0) * 0.45);
  // at night, a faint warm glow over the towns along the horizon
  c += vec3f(0.15, 0.1, 0.06) * u.pd.w * exp(-max(d.y, 0.0) * 12.0) * step(-0.02, d.y);
  let m = max(dot(d, u.moon.xyz), 0.0);
  c += vec3f(0.85, 0.9, 1.0) * (smoothstep(0.99955, 0.9997, m) * 1.4 + pow(m, 40.0) * 0.06) * u.moon.w;
  return c;
}
fn uvOf(w: vec3f) -> vec2f { return vec2f((w.x - u.ext.x) * u.ext.z, (w.z - u.ext.y) * u.ext.w); }
fn inMap(uv: vec2f) -> f32 { return step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0); }
fn finish(c0: vec3f, w: vec3f) -> vec4f {
  let d = length(w - u.eye.xyz);
  var c = mix(c0, u.fog.rgb, 1.0 - exp(-d * u.fog.w));
  let l = dot(c, vec3f(0.299, 0.587, 0.114));
  c = mix(c, vec3f(l), u.p.y);
  return vec4f(c, 1.0);
}
struct VO { @builtin(position) pos: vec4f, @location(0) w: vec3f, @location(1) n: vec3f, @location(2) c: vec4f };
@vertex fn vs(@location(0) p: vec3f, @location(1) n: vec3f, @location(2) c: vec4f) -> VO {
  var o: VO; var q = p; let m = u32(c.a * 255.0 + 0.5);
  if (m == 4u) { q.y += u.pd.z; }
  o.pos = u.vp * vec4f(q, 1.0); o.w = q; o.n = n; o.c = c; return o;
}
fn light(n: vec3f) -> vec3f {
  // sky light from above, half desaturated (the full sky blue turned tan ground grey-blue), and ground bounce from below
  let sk = mix(u.skyTop.rgb, vec3f(dot(u.skyTop.rgb, vec3f(0.3333))), 0.55);
  let hemi = mix(u.gnd.rgb, sk, n.y * 0.5 + 0.5) * u.sunCol.w;
  let ds = max(dot(n, u.sun.xyz), 0.0) * u.sun.w * smoothstep(-0.02, 0.08, u.sun.y);
  let dm = max(dot(n, u.moon.xyz), 0.0) * u.moon.w * 0.34;
  return hemi * 0.55 + u.sunCol.rgb * ds * 1.1 + vec3f(0.55, 0.65, 0.9) * dm;
}
// the ground's tint: warm and darker at night so it sits below the buildings and apart from the water
fn gtint() -> vec3f { return mix(vec3f(1.04), vec3f(1.45, 1.3, 1.1), u.pd.w); }
@fragment fn fs(i: VO) -> @location(0) vec4f {
  let m = u32(i.c.a * 255.0 + 0.5);
  var n = normalize(i.n);
  let v = normalize(u.eye.xyz - i.w);
  if (dot(n, v) < 0.0 && m != 1u) { n = -n; }
  let uv = uvOf(i.w); let im = inMap(uv);
  let lp = textureSampleLevel(lmp, smp, uv, 0.0).rgb * im * u.w2.z;
  // the surrounding landscape's land-use map (mipmapped; sampled here, in uniform control flow)
  let uv2 = vec2f((i.w.x - u.ext2.x) * u.ext2.z, (i.w.z - u.ext2.y) * u.ext2.w);
  let luc = textureSample(lu, smp, uv2).rgb;
  // pools of street light across the towns around (outside the site's own lamp map), after dusk
  let wl = textureSample(wlt, smp, uv2).rgb * u.w2.z * (1.0 - im);
  // 0 at the aerial photo's edge, 1 from 4% inside it: the photo fades into the land-use map rather than ending on a seam
  let edge = smoothstep(0.0, 0.04, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y))) * im;
  // lifted roofs (the cutaway) are drawn by the translucent pass (fsg) instead, so the hall shows beneath
  if ((m == 4u || m == 7u) && u.pd.z > 2.0) { discard; }
  var c: vec3f;
  if (m == 0u || m == 8u) {
    // water: the aerial's own water color, ripples, sky reflection with Fresnel, sun and moon glints
    let t = u.p.x * (0.6 + u.w2.x * 0.08);
    let q = i.w.xz;
    // ripples calm with distance (the far water becomes a smooth sheen) and are smaller on the sheltered lagoon inside the photo
    let k = (0.35 + u.w2.x * 0.05) * mix(1.0, 0.22, smoothstep(120.0, 1600.0, length(i.w - u.eye.xyz))) * mix(1.0, 0.65, im);
    let rn = normalize(vec3f((noise(q * 0.09 + vec2f(t, t * 0.6)) - 0.5) * k + (noise(q * 0.31 - vec2f(t * 1.7, 0.0)) - 0.5) * k * 0.5, 1.0,
                             (noise(q * 0.11 + vec2f(-t * 0.8, t)) - 0.5) * k + (noise(q * 0.27 + vec2f(0.0, t * 1.3)) - 0.5) * k * 0.5));
    // outside the photo the land-use map gives the water its color and the surf line along the beach
    // material 8 is the discharge channel's water, drawn over the photo's sand bar: it takes its own color, not the photo's
    let photo = select(mix(luc, textureSampleLevel(aer, smp, uv, 0.0).rgb * 0.95, smoothstep(0.0, 0.14, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y))) * im * u.w2.w), i.c.rgb, m == 8u);
    let base = mix(photo, vec3f(0.06, 0.24, 0.3), 0.3 + u.pd.w * 0.3 + smoothstep(90.0, 20.0, length(i.w - u.eye.xyz)) * 0.45);
    let fr = 0.03 + 0.97 * pow(1.0 - max(dot(rn, v), 0.0), 5.0);
    let r = reflect(-v, rn);
    let rs = max(dot(r, u.sun.xyz), 0.0);
    // sun glints: a sharp one and a broad glitter path toward a low sun
    let rm = max(dot(r, u.moon.xyz), 0.0);
    let sp = (pow(rs, 300.0) * 4.0 + pow(rs, 40.0) * 0.5 * smoothstep(0.4, 0.05, u.sun.y)) * u.sun.w * step(0.0, u.sun.y) + (pow(rm, 500.0) * 2.0 + pow(rm, 24.0) * 0.12) * u.moon.w;
    // darker than the land at night, glossy with the sky's reflection
    c = base * light(vec3f(0.0, 1.0, 0.0)) * (0.95 - u.pd.w * 0.3) + skyc(r) * fr * (0.7 + u.pd.w * 0.35) + vec3f(0.01, 0.03, 0.04) * u.pd.w + u.sunCol.rgb * sp + lp * 0.5 + wl * 0.35;
    // at night the water keeps a little of the sky's glow, so the lagoon reads as a lighter, bluer surface than the land
    c += u.skyHor.rgb * u.pd.w * 0.4 * (0.6 + 0.4 * fr);
  } else if (m == 1u) {
    // the photo, a little more saturated and a little darker (its pale December soil otherwise reads as snow)
    // the photo, sharpened a little in the near and middle distance (an unsharp mask over its neighbors), where its
    // 0.4 m pixels would otherwise smear across the screen
    let dE = length(i.w - u.eye.xyz);
    let tx = 1.0 / vec2f(textureDimensions(aer));
    let a1 = textureSampleLevel(aer, smp, uv, 0.0).rgb;
    let bl = (textureSampleLevel(aer, smp, uv + vec2f(tx.x * 1.5, 0.0), 0.0).rgb + textureSampleLevel(aer, smp, uv - vec2f(tx.x * 1.5, 0.0), 0.0).rgb + textureSampleLevel(aer, smp, uv + vec2f(0.0, tx.y * 1.5), 0.0).rgb + textureSampleLevel(aer, smp, uv - vec2f(0.0, tx.y * 1.5), 0.0).rgb) * 0.25;
    let a2 = max(a1 + (a1 - bl) * 0.7 * smoothstep(700.0, 80.0, dE), vec3f(0.0));
    let a0 = mix(luc, a2, edge * u.w2.w);
    // fine grain in the near and middle distance: gravel, soil and scrub texture under the photo's own pixels
    let gr = mix(1.0, 0.8 + 0.4 * (noise(i.w.xz * 3.1) * 0.3 + noise(i.w.xz * 1.1) * 0.35 + noise(i.w.xz * 0.33) * 0.35), smoothstep(380.0, 25.0, dE))
           * mix(1.0, 0.86 + 0.28 * noise(i.w.xz * 9.0), smoothstep(70.0, 8.0, dE)); // pebbles and clods right by the camera
    let a = max(mix(vec3f(dot(a0, vec3f(0.299, 0.587, 0.114))), a0, 1.3), vec3f(0.0)) * 0.9 * gr;
    c = a * light(n) * gtint() + a * lp * 1.05;
  } else if (m == 6u) {
    // outer ground: the land-use map, with gentle large-scale variation so wide areas aren't one flat color
    c = luc * (0.86 + 0.28 * fbm(i.w.xz * 0.004)) * light(n) * gtint() + luc * wl * 1.8;
  } else if (m == 2u) {
    c = i.c.rgb * light(n) + vec3f(1.0, 0.8, 0.52) * u.w2.z * 0.75;
  } else if (m == 3u) {
    c = mix(i.c.rgb * light(n), vec3f(1.0, 0.88, 0.66) * 3.0, u.w2.z);
  } else if (m == 5u) {
    c = i.c.rgb * (0.6 + light(n));
  } else {
    // walls and roofs: a little darker at night so floodlit faces don't look self-lit
    c = i.c.rgb * light(n) * (1.0 - u.pd.w * 0.25) + i.c.rgb * lp * 0.7;
  }
  // selection: a soft ring on the ground around the selected part
  let sd = length(i.w.xz - u.sel.xy);
  let sw = 0.35 + length(i.w - u.eye.xyz) * u.pd.x * 0.9;
  c += vec3f(0.78, 1.0, 0.24) * u.sel.w * select(0.0, 1.0, m <= 1u) * (1.0 - smoothstep(sw * 0.5, sw, abs(sd - u.sel.z))) * 0.55;
  return finish(c, i.w);
}
// lifted roofs as translucent glass-grey, fading in as they rise
@fragment fn fsg(i: VO) -> @location(0) vec4f {
  let m = u32(i.c.a * 255.0 + 0.5);
  if (m != 4u && m != 7u) { discard; }
  var n = normalize(i.n); let v = normalize(u.eye.xyz - i.w); if (dot(n, v) < 0.0) { n = -n; }
  let c = finish(i.c.rgb * light(n) + vec3f(0.12, 0.17, 0.18), i.w).rgb;
  // the cut-away upper walls stay only as a faint outline of the hall
  let a = select(0.42, 0.14, m == 7u) * smoothstep(2.0, 14.0, u.pd.z);
  return vec4f(c * a, a);
}
// sky: one triangle over the screen
struct SO { @builtin(position) pos: vec4f, @location(0) q: vec2f };
@vertex fn vsky(@builtin(vertex_index) k: u32) -> SO {
  var o: SO; let q = vec2f(f32((k << 1u) & 2u), f32(k & 2u)) * 2.0 - 1.0; o.pos = vec4f(q, 1.0, 1.0); o.q = q; return o;
}
@fragment fn fsky(i: SO) -> @location(0) vec4f {
  let d = normalize(u.fw.xyz + u.rx.xyz * i.q.x + u.ry.xyz * i.q.y);
  var c = skyc(d);
  let sp = d.xz / max(d.y + 0.08, 0.03);
  let st = h2(floor(sp * 220.0));
  c += vec3f(smoothstep(0.993, 1.0, st)) * u.p.z * smoothstep(0.02, 0.25, d.y) * 1.5;
  // clouds on a plane above, drifting with the wind
  if (d.y > 0.0) {
    let cp = d.xz / (d.y + 0.12) * 1.6 + vec2f(u.p.x * 0.004 * (1.0 + u.w2.x * 0.2), 0.0);
    let cl = smoothstep(1.0 - u.w2.y * 0.9, 1.25 - u.w2.y * 0.7, fbm(cp)) * smoothstep(0.0, 0.18, d.y);
    let cc = mix(u.skyHor.rgb * 1.15 + u.sunCol.rgb * 0.12 * u.sun.w, vec3f(0.1, 0.12, 0.15), u.p.z * 0.6);
    c = mix(c, cc, cl * 0.85);
  }
  return vec4f(c, 1.0);
}
// flow lines: center, tangent, [distance along, side, flow, 0]
struct LO { @builtin(position) pos: vec4f, @location(0) s: f32, @location(1) d: f32, @location(2) @interpolate(flat) f: u32, @location(3) hw: f32, @location(4) fd: f32 };
const EXT = 4.0;
@vertex fn vfl(@location(0) p0: vec3f, @location(1) t: vec3f, @location(2) a: vec4f) -> LO {
  var o: LO; let f = u32(a.z); let F = fl[f];
  let p = p0 + vec3f(0.0, F.b.z, 0.0);
  let dist = length(p - u.eye.xyz);
  // screen width capped, and narrower still close to the camera, so near lines stay thin lines rather than pipes
  let px = u.pd.x * dist; let hw = clamp(F.a.x, px * 1.0, px * F.c.w * mix(0.6, 1.0, smoothstep(20.0, 160.0, dist))) * (1.0 + F.b.y * 0.6);
  var sv = cross(t, normalize(u.eye.xyz - p));
  sv = sv / max(length(sv), 1e-4);
  let w = p + sv * a.y * hw * EXT;
  o.pos = u.vp * vec4f(w, 1.0); o.s = a.y * EXT; o.d = a.x; o.f = f; o.hw = hw; o.fd = dist; return o;
}
fn flowCol(i: LO, hid: f32) -> vec4f {
  let F = fl[i.f];
  if (i.d > F.b.x) { discard; }
  let q = abs(i.s);
  let L = i.hw * 4.0;
  let gap = max(F.a.z, L * 2.6);
  let uu = fract((i.d - u.p.x * F.a.y) / gap) * gap;
  let tri = select(0.0, (1.0 - uu / L) * 3.0, uu < L);
  let aa = fwidth(i.s) * 1.2;
  let core = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, q);
  let arrow = (1.0 - smoothstep(tri - aa, tri + aa, q)) * step(0.001, tri);
  let shape = max(core, arrow);
  let edge = (1.0 - smoothstep(max(tri, 1.0) + 0.55 - aa, max(tri, 1.0) + 0.55 + aa, q)) * (1.0 - shape);
  let halo = exp(-max(q - 1.0, 0.0) * 1.3) * (1.0 - shape) * (0.05 + u.pd.w * 0.1) * (1.0 - step(EXT - 0.2, q));
  var c = F.c.rgb * (0.92 + F.b.y * 0.35);
  c = mix(c, vec3f(1.0), arrow * 0.18);
  let head = smoothstep(F.b.x - 8.0, F.b.x, i.d) * step(F.b.x, F.b.w - 0.1);
  c += head * 0.7;
  // lines right by the camera fade back, so they don't sweep across the foreground
  let al = F.a.w * hid * mix(0.3, 1.0, smoothstep(12.0, 55.0, i.fd));
  let colA = shape * al;
  let edgeA = edge * 0.62 * al;
  let haloA = halo * al;
  let rgb = c * colA + vec3f(0.02, 0.06, 0.07) * edgeA * (1.0 - colA) + F.c.rgb * haloA;
  return vec4f(rgb, max(colA, edgeA * 0.85));
}
@fragment fn ffl(i: LO) -> @location(0) vec4f { return flowCol(i, 1.0); }
@fragment fn fflh(i: LO) -> @location(0) vec4f { return flowCol(i, 0.32); }
// billboards: kind 0 lamp glow (fixed to its lamp, with only its own flicker), 1 gauge bar, 2 marker dot
struct BO { @builtin(position) pos: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec4f, @location(2) @interpolate(flat) g: vec4f };
@vertex fn vbb(@builtin(vertex_index) k: u32, @location(0) p: vec4f, @location(1) c: vec4f, @location(2) g: vec4f) -> BO {
  var o: BO;
  var cs = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let q = cs[k];
  let kind = u32(c.a + 0.5);
  var sx = p.w; var sy = p.w;
  let dist = length(p.xyz - u.eye.xyz);
  if (kind == 1u) { sx = u.pd.x * dist * p.w; sy = sx * g.z; }
  if (kind == 2u) { sx = u.pd.x * dist * p.w; sy = sx; }
  if (kind == 0u) { sx = max(p.w, u.pd.x * dist * 2.5); sy = sx; }
  let rx = normalize(u.rx.xyz); let ry = normalize(u.ry.xyz);
  let w = p.xyz + rx * q.x * sx + ry * q.y * sy;
  o.pos = u.vp * vec4f(w, 1.0); o.q = q; o.c = c; o.g = g; return o;
}
@fragment fn fbb(i: BO) -> @location(0) vec4f {
  let kind = u32(i.c.a + 0.5);
  if (kind == 0u) {
    let r = length(i.q);
    let fl = 0.92 + 0.08 * sin(u.p.x * 9.0 + i.g.x * 40.0);
    let a = (exp(-r * r * 5.0) * 0.7 + exp(-r * r * 60.0) * 0.8) * u.w2.z * fl * i.g.y;
    return vec4f(i.c.rgb * a, 0.0);
  }
  if (kind == 2u) {
    let r = length(i.q);
    let a = smoothstep(1.0, 0.8, r);
    let ring = smoothstep(0.62, 0.7, r) * (1.0 - smoothstep(0.86, 0.94, r));
    let c = mix(vec3f(0.03, 0.09, 0.1), i.c.rgb, max(ring, smoothstep(0.42, 0.3, r)));
    return vec4f(c * a * 0.95, a * 0.95);
  }
  // gauge: dark rounded bar, fill from the left, limit marker, warning color past it
  let x = i.q.x * 0.5 + 0.5; let y = i.q.y * 0.5 + 0.5;
  let fill = i.g.x; let lim = i.g.y;
  var c = vec3f(0.03, 0.09, 0.1);
  var a = 0.82;
  let inner = step(0.06, x) * step(x, 0.94) * step(0.2, y) * step(y, 0.8);
  let fx = 0.06 + fill * 0.88;
  let warn = step(lim, fill) * step(lim, 0.999);
  let fc = mix(i.c.rgb, vec3f(1.0, 0.3, 0.25), warn);
  if (inner > 0.5 && x < fx) { c = fc * (0.75 + 0.25 * y); }
  if (lim < 0.999 && abs(x - (0.06 + lim * 0.88)) < 0.022) { c = vec3f(1.0, 0.25, 0.22); a = 1.0; }
  return vec4f(c * a, a);
}
`;
  const mat = {
    persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = f / (n - f); o[11] = -1; o[14] = (n * f) / (n - f); return o; },
    look(e, c, up = [0, 1, 0], o = new Float32Array(16)) {
      let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
      let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
      const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0; o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0; o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
      o[12] = -(xx * e[0] + xy * e[1] + xz * e[2]); o[13] = -(yx * e[0] + yy * e[1] + yz * e[2]); o[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); o[15] = 1;
      return o;
    },
    mul(a, b, o = new Float32Array(16)) {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; }
      return o;
    },
  };
  function project(vp, x, y, z, w, h, out) {
    const X = vp[0] * x + vp[4] * y + vp[8] * z + vp[12], Y = vp[1] * x + vp[5] * y + vp[9] * z + vp[13], W = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    out[0] = (X / W * 0.5 + 0.5) * w; out[1] = (0.5 - Y / W * 0.5) * h; out[2] = W; return out;
  }
  // Asks for the GPU. A busy browser, or one whose GPU process is restarting, can refuse at first, so it asks again.
  // The device it gives can be lost at any time (a driver reset, the GPU process restarting, memory running out): failed(why)
  // is called then, with "lost" or "memory", and device.failed is set. Nothing drawn with that device shows any more.
  async function open({ timing = false, failed = () => {} } = {}) {
    if (!navigator.gpu) throw new Error("no-webgpu");
    for (let n = 0; ; n++) {
      try {
        const ad = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
        if (!ad) throw new Error("no-adapter");
        const ts = timing && ad.features.has("timestamp-query");
        const device = await ad.requestDevice({ requiredFeatures: ts ? ["timestamp-query"] : [] });
        const fail = (why) => { if (!device.failed) { device.failed = why; failed(why, device); } };
        device.lost.then((i) => { console.warn("GPU device lost: " + (i.message || i.reason)); fail("lost"); });
        device.addEventListener("uncapturederror", (e) => { if (e.error instanceof GPUOutOfMemoryError) { fail("memory"); device.destroy(); } });
        return { device, ts };
      } catch (err) { if (n >= 3) throw err; await new Promise((r) => setTimeout(r, 300 * 2 ** n)); }
    }
  }
  function init(canvas, { device, ts }, { samples = 4, aerial, lamps, land, landLights } = {}) {
    const ctx = canvas.getContext("webgpu"), format = navigator.gpu.getPreferredCanvasFormat();
    ctx.configure({ device, format, alphaMode: "opaque" });
    const mod = device.createShaderModule({ code: WGSL });
    const bgl = device.createBindGroupLayout({ entries: [
      { binding: 0, visibility: 3, buffer: {} }, { binding: 1, visibility: 3, buffer: {} },
      { binding: 2, visibility: 2, texture: {} }, { binding: 3, visibility: 2, texture: {} }, { binding: 4, visibility: 2, sampler: {} }, { binding: 5, visibility: 2, texture: {} }, { binding: 6, visibility: 2, texture: {} }] });
    const layout = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
    const ms = { count: samples }, ds = "depth24plus";
    const meshVB = [{ arrayStride: 28, attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }, { shaderLocation: 1, offset: 12, format: "float32x3" }, { shaderLocation: 2, offset: 24, format: "unorm8x4" }] }];
    const mesh = device.createRenderPipeline({ layout, vertex: { module: mod, entryPoint: "vs", buffers: meshVB }, fragment: { module: mod, entryPoint: "fs", targets: [{ format }] }, primitive: { topology: "triangle-list" }, depthStencil: { format: ds, depthWriteEnabled: true, depthCompare: "less" }, multisample: ms });
    const sky = device.createRenderPipeline({ layout, vertex: { module: mod, entryPoint: "vsky" }, fragment: { module: mod, entryPoint: "fsky", targets: [{ format }] }, depthStencil: { format: ds, depthWriteEnabled: false, depthCompare: "less-equal" }, multisample: ms });
    const flVB = [{ arrayStride: 40, attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }, { shaderLocation: 1, offset: 12, format: "float32x3" }, { shaderLocation: 2, offset: 24, format: "float32x4" }] }];
    const pre = { color: { srcFactor: "one", dstFactor: "one-minus-src-alpha" }, alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" } };
    const flowP = (entry, cmp) => device.createRenderPipeline({ layout, vertex: { module: mod, entryPoint: "vfl", buffers: flVB }, fragment: { module: mod, entryPoint: entry, targets: [{ format, blend: pre }] }, primitive: { topology: "triangle-list" }, depthStencil: { format: ds, depthWriteEnabled: false, depthCompare: cmp, depthBias: -8, depthBiasSlopeScale: -2 }, multisample: ms });
    const flow = flowP("ffl", "less-equal"), flowHidden = flowP("fflh", "greater");
    const ghost = device.createRenderPipeline({ layout, vertex: { module: mod, entryPoint: "vs", buffers: meshVB }, fragment: { module: mod, entryPoint: "fsg", targets: [{ format, blend: pre }] }, primitive: { topology: "triangle-list" }, depthStencil: { format: ds, depthWriteEnabled: false, depthCompare: "less" }, multisample: ms });
    const bbVB = [{ arrayStride: 48, stepMode: "instance", attributes: [{ shaderLocation: 0, offset: 0, format: "float32x4" }, { shaderLocation: 1, offset: 16, format: "float32x4" }, { shaderLocation: 2, offset: 32, format: "float32x4" }] }];
    const bbP = (cmp) => device.createRenderPipeline({ layout, vertex: { module: mod, entryPoint: "vbb", buffers: bbVB }, fragment: { module: mod, entryPoint: "fbb", targets: [{ format, blend: pre }] }, depthStencil: { format: ds, depthWriteEnabled: false, depthCompare: cmp }, multisample: ms });
    const bb = bbP("less"), bbTop = bbP("always");
    const flowBuf = device.createBuffer({ size: MAXF * 48, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const flowData = new Float32Array(MAXF * 12);
    const tex = (img, fallback) => {
      const t = device.createTexture({ size: [img ? img.width : 1, img ? img.height : 1], format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
      if (img) device.queue.copyExternalImageToTexture({ source: img }, { texture: t }, [img.width, img.height]);
      else device.queue.writeTexture({ texture: t }, new Uint8Array(fallback), {}, [1, 1]);
      return t;
    };
    const aerTex = tex(aerial, [40, 60, 60, 255]), lmpTex = tex(lamps, [0, 0, 0, 255]);
    // the land-use map with its mip levels (each halved on a canvas), so the far landscape doesn't shimmer
    const mipTex = (land, fallback) => {
      if (!land) return tex(null, fallback);
      const lv = Math.floor(Math.log2(Math.max(land.width, land.height))) + 1;
      const t = device.createTexture({ size: [land.width, land.height], mipLevelCount: lv, format: "rgba8unorm", usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
      let src = land;
      for (let l = 0; l < lv; l++) {
        const w = Math.max(1, land.width >> l), h = Math.max(1, land.height >> l);
        if (l) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(src, 0, 0, w, h); src = c; }
        device.queue.copyExternalImageToTexture({ source: src }, { texture: t, mipLevel: l }, [w, h]);
      }
      return t;
    };
    const luTex = mipTex(land, [120, 120, 100, 255]), wlTex = mipTex(landLights, [0, 0, 0, 255]);
    const sampler = device.createSampler({ magFilter: "linear", minFilter: "linear", mipmapFilter: "linear", maxAnisotropy: 8, addressModeU: "clamp-to-edge", addressModeV: "clamp-to-edge" });
    let qs, qBuf, qRead, gpuMs = 0, qBusy = false;
    if (ts) { qs = device.createQuerySet({ type: "timestamp", count: 2 }); qBuf = device.createBuffer({ size: 16, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC }); qRead = device.createBuffer({ size: 16, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }); }
    let msTex, depTex, msView, depView, W = 0, H = 0;
    const views = [];
    function view() {
      const ub = device.createBuffer({ size: UBF * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      const bg = device.createBindGroup({ layout: bgl, entries: [{ binding: 0, resource: { buffer: ub } }, { binding: 1, resource: { buffer: flowBuf } }, { binding: 2, resource: aerTex.createView() }, { binding: 3, resource: lmpTex.createView() }, { binding: 4, resource: sampler }, { binding: 5, resource: luTex.createView() }, { binding: 6, resource: wlTex.createView() }] });
      const v = { ub, bg, data: new Float32Array(UBF), vp: new Float32Array(16), V: new Float32Array(16), P: new Float32Array(16), rect: [0, 0, 1, 1] };
      views.push(v); return v;
    }
    function resize(w, h) {
      if (w === W && h === H) return; W = w; H = h; canvas.width = w; canvas.height = h;
      msTex?.destroy(); depTex?.destroy();
      if (samples > 1) { msTex = device.createTexture({ size: [w, h], sampleCount: samples, format, usage: GPUTextureUsage.RENDER_ATTACHMENT }); msView = msTex.createView(); }
      depTex = device.createTexture({ size: [w, h], sampleCount: samples, format: ds, usage: GPUTextureUsage.RENDER_ATTACHMENT }); depView = depTex.createView();
    }
    function buffer(arr, usage = GPUBufferUsage.VERTEX) { const b = device.createBuffer({ size: Math.max(16, (arr.byteLength + 3) & ~3), usage: usage | GPUBufferUsage.COPY_DST }); device.queue.writeBuffer(b, 0, arr); return b; }
    // set a view's uniforms; L: lighting; ext: [west m, north m, 1/width m, 1/height m]
    function setView(v, eye, fy, L, time, ext, extra, ext2) {
      const d = v.data, V = v.V, P = v.P;
      mat.mul(P, V, v.vp); d.set(v.vp, 0);
      const tx = 1 / P[0], ty = 1 / P[5];
      d[16] = V[0] * tx; d[17] = V[4] * tx; d[18] = V[8] * tx; d[20] = V[1] * ty; d[21] = V[5] * ty; d[22] = V[9] * ty; d[24] = -V[2]; d[25] = -V[6]; d[26] = -V[10];
      d[28] = 2 * Math.tan(fy / 2) / Math.max(1, H * v.rect[3]); d[29] = 0; d[30] = extra.lift; d[31] = L.night;
      d[32] = eye[0]; d[33] = eye[1]; d[34] = eye[2];
      d.set(L.sun, 36); d.set(L.sunCol, 40); d.set(L.skyTop, 44); d.set(L.skyHor, 48); d.set(L.gnd, 52); d.set(L.fog, 56);
      d[60] = time; d[61] = L.desat; d[62] = L.stars; d[63] = 0;
      d[64] = ext[0]; d[65] = ext[1]; d[66] = ext[2]; d[67] = ext[3];
      d[68] = L.wind; d[69] = L.cloud; d[70] = L.lamps; d[71] = extra.aerial;
      d.set(L.moon, 72); d.set(extra.sel, 76); if (ext2) d.set(ext2, 80);
      device.queue.writeBuffer(v.ub, 0, d);
    }
    function setFlow(i, f) {
      const o = i * 12, d = flowData;
      d[o] = f.half; d[o + 1] = f.speed; d[o + 2] = f.gap; d[o + 3] = f.alpha;
      d[o + 4] = f.reveal; d[o + 5] = f.hi; d[o + 6] = f.lift; d[o + 7] = f.len;
      d[o + 8] = f.col[0]; d[o + 9] = f.col[1]; d[o + 10] = f.col[2]; d[o + 11] = f.maxPx || 4;
    }
    const passDesc = {
      colorAttachments: [{ view: null, resolveTarget: undefined, loadOp: "clear", clearValue: { r: 0.02, g: 0.06, b: 0.07, a: 1 }, storeOp: "store" }],
      depthStencilAttachment: { view: null, depthLoadOp: "clear", depthClearValue: 1, depthStoreOp: "discard" },
    };
    if (ts) passDesc.timestampWrites = { querySet: qs, beginningOfPassWriteIndex: 0, endOfPassWriteIndex: 1 };
    // draw: meshes [{buf,count,hide}], flows {buf,count,hide}, billboards {buf,count,top}, for each view
    function frame(meshes, flows, bbs, clear, draw) {
      device.queue.writeBuffer(flowBuf, 0, flowData);
      const tv = ctx.getCurrentTexture().createView();
      const ca = passDesc.colorAttachments[0];
      if (samples > 1) { ca.view = msView; ca.resolveTarget = tv; ca.storeOp = "discard"; } else ca.view = tv;
      if (clear) ca.clearValue = clear;
      passDesc.depthStencilAttachment.view = depView;
      const enc = device.createCommandEncoder();
      const pass = enc.beginRenderPass(passDesc);
      for (const v of views) {
        if (v.off) continue;
        const r = v.rect; pass.setViewport(r[0] * W, r[1] * H, r[2] * W, r[3] * H, 0, 1);
        pass.setBindGroup(0, v.bg);
        pass.setPipeline(mesh);
        for (let i = 0; i < meshes.length; i++) { const m = meshes[i]; if (m.count && !m.hide) { pass.setVertexBuffer(0, m.buf); pass.draw(m.count); } }
        pass.setPipeline(sky); pass.draw(3);
        if (meshes.ghost) { pass.setPipeline(ghost); for (let i = 0; i < meshes.length; i++) { const m = meshes[i]; if (m.ghost && m.count && !m.hide) { pass.setVertexBuffer(0, m.buf); pass.draw(m.count); } } }
        if (bbs && bbs.count) { pass.setPipeline(bb); pass.setVertexBuffer(0, bbs.buf); pass.draw(6, bbs.glows); }
        if (flows && flows.count && !flows.hide) {
          pass.setVertexBuffer(0, flows.buf);
          pass.setPipeline(flowHidden); pass.draw(flows.count);
          pass.setPipeline(flow); pass.draw(flows.count);
        }
        if (bbs && bbs.count > bbs.glows && !bbs.hideTop) { pass.setPipeline(bbTop); pass.setVertexBuffer(0, bbs.buf); pass.draw(6, bbs.count - bbs.glows, 0, bbs.glows); }
      }
      if (draw) draw(pass);
      pass.end();
      if (ts && !qBusy) { enc.resolveQuerySet(qs, 0, 2, qBuf, 0); enc.copyBufferToBuffer(qBuf, 0, qRead, 0, 16); }
      device.queue.submit([enc.finish()]);
      if (ts && !qBusy) {
        qBusy = true;
        qRead.mapAsync(GPUMapMode.READ).then(() => { const a = new BigInt64Array(qRead.getMappedRange()); gpuMs = Number(a[1] - a[0]) / 1e6; qRead.unmap(); qBusy = false; }, () => { qBusy = false; });
      }
    }
    return { device, format, ctx, view, resize, buffer, setView, setFlow, frame, views, get W() { return W; }, get H() { return H; }, get gpuMs() { return gpuMs; }, timing: ts, MAXF };
  }
  return { open, init, mat, project, MAXF };
})();
