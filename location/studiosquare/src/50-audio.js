// Sound, made as it plays by one audio worklet (after Heritage Grove's): winter wind, a low city hum, the rain-garden
// streams, soft bot chirps and servo whirs, sleigh bells near the polar bear, an owl now and then, and the carol
// "God Rest Ye Merry Gentlemen" (public domain) on soft bells over a warm pad. The page sets a few numbers each frame.
const AU = { ctx: null, node: null, on: true, p: null, started: false };
const WORKLET = `
class CH extends AudioWorkletProcessor {
  static get parameterDescriptors() { return ['wind', 'water', 'bots', 'bells', 'music', 'vol'].map(name => ({ name, defaultValue: 0, minValue: 0, maxValue: 1, automationRate: 'k-rate' })); }
  constructor() {
    super(); this.s = 7777; this.t = 0; this.w1 = 0; this.w2 = 0; this.b1 = 0; this.b2 = 0; this.h1 = 0; this.h2 = 0; this.gust = 0; this.vol = 0;
    this.dr = new Float32Array(24); this.cp = 0; this.ct = 1; this.cf = 0; this.ce = 1; this.cd = .1; this.cpz = 0; this.cpan = .5;
    this.jt = 0; this.jn = 0; this.jf = new Float32Array(12); this.ja = new Float32Array(12); this.jp = new Float32Array(12); this.jk = 0; this.ot = 9; this.oe = 1;
    this.vf = new Float32Array(8); this.va = new Float32Array(8); this.vp = new Float32Array(8); this.vd = new Float32Array(8); this.vn = 0; this.beat = 0; this.step = 0;
    this.pp = new Float32Array(3); this.iv = [0, 3, 7]; this.pa = 0; this.chord = 0;
    this.dl = new Float32Array(32768); this.dr2 = new Float32Array(32768); this.di = 0;
    // God Rest Ye Merry Gentlemen, in semitones above A3 (C sharp minor), -1 a rest, with a bass root per bar
    this.carol = [4,4,11,11,9,7,6,4,2,4,6,7,9,11,-1,-1,4,4,11,11,9,7,6,4,2,4,6,7,9,11,-1,-1,11,12,9,11,12,14,16,11,9,7,4,6,7,9,-1,-1,7,9,11,12,9,11,7,6,4,-1,-1,-1];
    this.roots = [4, 4, 9, 11, 4, 4, 9, 11, 9, 4, 9, 11, 4, 9, 11, 4];
  }
  r() { let s = this.s; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.s = s; return (s >>> 0) / 4294967296; }
  note(semi, amp, dec) { const i = this.vn = (this.vn + 1) % 8; this.vf[i] = 220 * Math.pow(2, semi / 12) * 6.2831853 / sampleRate; this.va[i] = amp; this.vd[i] = dec; this.vp[i] = 0; }
  process(inp, out, p) {
    const L = out[0][0], R = out[0][1] || L, n = L.length, sr = sampleRate, wind = p.wind[0], water = p.water[0], bots = p.bots[0], bells = p.bells[0], music = p.music[0], vt = p.vol[0];
    for (let i = 0; i < n; i++) {
      this.vol += (vt - this.vol) * .0004;
      const x = this.r() * 2 - 1, x2 = this.r() * 2 - 1, t = this.t += 1 / sr;
      this.gust += ((.5 + .5 * Math.sin(t * .19) * Math.sin(t * .063 + 1)) - this.gust) * .00005;
      const k = .01 + .028 * this.gust; this.w1 += (x - this.w1) * k; this.w2 += (this.w1 - this.w2) * k;
      let l = this.w2 * wind * (1.4 + 2.6 * this.gust), r = l * .9;
      // city hum: a deep rumble with slow swells of distant traffic
      this.h1 += (x2 - this.h1) * .004; this.h2 += (this.h1 - this.h2) * .004; const hum = this.h2 * (2.2 + Math.sin(t * .05) * .8) * .5; l += hum; r += hum;
      // rain-garden streams: hiss and small ringing drops
      this.b1 += (x2 - this.b1) * .28; this.b2 += (this.b1 - this.b2) * .035; let wa = (this.b1 - this.b2) * .12;
      if (this.r() < 20 / sr * (.3 + water)) { const j = (this.cp = (this.cp + 1) % 8) * 3; this.dr[j] = (600 + 1500 * this.r() * this.r()) * 6.2831853 / sr; this.dr[j + 1] = .05 + .08 * this.r(); this.dr[j + 2] = 0; }
      for (let j = 0; j < 24; j += 3) if (this.dr[j + 1] > .0005) { this.dr[j + 2] += this.dr[j]; this.dr[j] *= 1.00012; wa += Math.sin(this.dr[j + 2]) * this.dr[j + 1]; this.dr[j + 1] *= .9984; }
      l += wa * water; r += wa * water * .85;
      // bots: two-tone chirps and short servo whirs
      if ((this.ct -= 1 / sr) < 0) { this.ct = .5 + 3 * this.r(); this.cf = (900 + 900 * this.r()) * 6.2831853 / sr; this.ce = 0; this.cd = .06 + .1 * this.r(); this.cpan = this.r(); }
      if (this.ce < this.cd) { this.ce += 1 / sr; const u = this.ce / this.cd; this.cpz += this.cf * (u < .5 ? 1 : 1.26); const s = Math.sin(this.cpz) * Math.sin(u * 3.14159) * .035 * bots; l += s * (1 - this.cpan); r += s * this.cpan; }
      // sleigh bells: jingles in a trotting rhythm
      if ((this.jt -= 1 / sr) < 0) { this.jt = .21 + (this.jn++ % 4 === 3 ? .2 : 0); for (let q = 0; q < 3; q++) { const j = this.jk = (this.jk + 1) % 12; this.jf[j] = (2600 + 2400 * this.r()) * 6.2831853 / sr; this.ja[j] = .03 * (.5 + this.r()); } }
      let jb = 0; for (let j = 0; j < 12; j++) if (this.ja[j] > .0003) { this.jp[j] += this.jf[j]; jb += Math.sin(this.jp[j]) * Math.sin(this.jp[j] * 1.41) * this.ja[j]; this.ja[j] *= .9993; }
      l += jb * bells; r += jb * bells * .8;
      // an owl, now and then
      if ((this.ot -= 1 / sr) < 0) { this.ot = 14 + 12 * this.r(); this.oe = 0; }
      if (this.oe < 1.4) { this.oe += 1 / sr; const u = this.oe, env = (u < .35 ? Math.sin(u / .35 * 3.14159) : u > .55 && u < 1.3 ? Math.sin((u - .55) / .75 * 3.14159) : 0); const o = Math.sin(t * 6.2831853 * (370 - u * 25)) * env * .02 * bots; l += o * .6; r += o; }
      // music: the carol on soft bells, a pad on the bar's root
      if ((this.beat -= 1 / sr) < 0) {
        const m = this.carol[this.step % this.carol.length]; this.beat = .52;
        if (this.step % 4 === 0) { const root = this.roots[(this.step / 4 | 0) % this.roots.length]; this.chord = root; this.note(root - 24, .05, .99998); }
        if (m >= 0) this.note(m, .085, .99993); this.step++;
      }
      let mu = 0; for (let j = 0; j < 8; j++) if (this.va[j] > .0004) { this.vp[j] += this.vf[j]; mu += (Math.sin(this.vp[j]) + .25 * Math.sin(this.vp[j] * 2.76) * this.va[j] * 6 + .12 * Math.sin(this.vp[j] * 5.4)) * this.va[j]; this.va[j] *= this.vd[j]; }
      for (let q = 0; q < 3; q++) { const f = 110 * Math.pow(2, (this.chord + this.iv[q]) / 12); this.pp[q] += f * 6.2831853 / sr; mu += Math.sin(this.pp[q]) * Math.sin(this.pp[q] * .5 + t) * .012; }
      mu *= music; const di = this.di = (this.di + 1) & 32767, e1 = this.dl[(di + 32768 - 15000) & 32767], e2 = this.dr2[(di + 32768 - 21000) & 32767];
      this.dl[di] = mu + e2 * .42; this.dr2[di] = mu + e1 * .42;
      L[i] = (l + mu + e1 * .45) * this.vol; R[i] = (r + mu + e2 * .45) * this.vol;
    }
    return true;
  }
}
registerProcessor('ch', CH);`;
async function audioStart() {
  if (AU.started) { if (AU.ctx && AU.on) AU.ctx.resume(); return; }
  AU.started = true;
  try {
    const ctx = AU.ctx = new AudioContext(), url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    await ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url);
    AU.node = new AudioWorkletNode(ctx, 'ch', { numberOfInputs: 0, outputChannelCount: [2] }); AU.node.connect(ctx.destination);
    AU.p = {}; for (const k of ['wind', 'water', 'bots', 'bells', 'music', 'vol']) AU.p[k] = AU.node.parameters.get(k);
    if (!AU.on) ctx.suspend();
  } catch (e) { console.warn('sound is off: ' + e.message); }
}
function audioToggle() { AU.on = !AU.on; if (AU.ctx) AU.on ? AU.ctx.resume() : AU.ctx.suspend(); if (!AU.started && AU.on) audioStart(); return AU.on; }
// how loud each part is from where the camera stands
function stepAudio(cam, bear, botNear) {
  const p = AU.p; if (!p) return;
  let dw = 99; for (let i = 0; i < RAIN.length; i++) dw = min(dw, hypot(cam.x - RAIN[i][0], cam.z - RAIN[i][1]));
  const h = max(0, cam.y - 2);
  p.water.value = nearA(dw + h) * .9; p.wind.value = min(1, .3 + h * .012); p.bots.value = min(1, .2 + nearA(botNear) * .8);
  p.bells.value = nearA(hypot(cam.x - bear.x, cam.z - bear.z) * .6 + h) * .8; p.music.value = .7; p.vol.value = AU.on ? .85 : 0;
}
const RAIN = [[-58.5, 25.4], [-40.5, 25.4], [13.5, 25.4], [31.5, 25.4], [49.5, 25.4], [-49.5, 47.4], [-31.5, 47.4], [22.5, 47.4], [40.5, 47.4]];
function nearA(d) { return 1 / (1 + d * d * .015); }
