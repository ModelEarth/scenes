// Builds the four layout mockups (mockups/mockup-N.html, each one self-contained and under 15 KB),
// renders a 640x360 PNG of each in Chrome, and writes mockups/mockups.json and mockups.html.
//   node tools/mock.mjs            build + capture
//   node tools/mock.mjs --nocap    build only
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), webroot = path.resolve(dir, '../../..');
const require = createRequire(import.meta.url);
const pnpm = path.join(webroot, 'chat/node_modules/.pnpm');
const find = name => { const d = fs.readdirSync(pnpm).filter(d => d.startsWith(name + '@')).sort().pop(); return require(path.join(pnpm, d, 'node_modules', name)); };
const esbuild = find('esbuild'), pw = find('playwright-core');
const src = f => fs.readFileSync(path.join(dir, 'src/mock', f), 'utf8');
const out = path.join(dir, 'mockups'); fs.mkdirSync(out, { recursive: true });

const PI = Math.PI;
const NIGHT = { sun: [-.9, -.16, .4], sunc: [.06, .05, .08, 1.5], top: [.006, .01, .03, 1], hor: [.04, .05, .1, 0], fog: [.022, .024, .05, .0017],
  moon: [.35, .55, -.75, .14], zone: [-95, 1.4, 1, .62], gr: [.22, .2, .4, 1] };
const DUST = { sun: [-.92, -.035, .38], sunc: [1.5, .78, .4, 1.25], top: [.03, .045, .12, .5], hor: [.42, .22, .12, 0], fog: [.1, .085, .16, .0048],
  moon: [.35, .55, -.75, .08], zone: [-95, 1.1, 1, .66], gr: [.26, .22, .42, .85] };
const loopPath = [[-150, 26], [-60, 27], [-24, 23], [-17, -14], [0, -19], [17, -14], [17, 10], [6, 17], [-4, 22], [-4, 31], [-2, 45], [30, 46.5], [68, 46], [74, 28], [120, 26], [190, 27]];
const streetPath = [[-150, 26], [-105, 46], [-65, 26], [-30, 46], [0, 26], [30, 46], [62, 26], [95, 46], [140, 26], [190, 46]];
const bots = tree => {
  const [tx, tz] = tree;
  return [['reindeer', -9, 26.5, PI / 2], ['penguin', tx + 4, tz + 3, .5], ['penguin', tx + 5.2, tz + 2.2, 2], ['penguin', tx - 4, tz + 3.5, -1], ['fox', tx - 3, tz - 3, 1.2],
    ['bear', 22, 46, PI], ['owl', 0, 4.6, 0], ['heron', 9, 47.6, 0], ['tortoise', 33, 42.6, 0], ['otter', 8, 23, .2], ['mule', 12, 26.3, PI / 2], ['courier', 40, 26.5, PI / 2], ['fireflies', -12, 25]]
    .map(b => b[0] === 'owl' ? ['owl', tx - 8.5, 4.75, tz + 9.5] : b);
};
const base = { pastX: -25, futureX: -95, pastZ: 24.5, smoke: [44, 37, 14], snow: 1600, treeH: 17 };
const MOCKS = [
  { title: 'Tree in the square', tests: 'Arrangement: the festival centered in the square, a lantern loop around a tall Victorian tree, seen from across 5th Street',
    note: 'The great tree stands in the middle of the Tech Square courtyard with Centergy One behind it. The lantern path loops the square, then crosses 5th Street to the hotel storefronts.',
    V: { ...base, tree: [0, -2], path: loopPath, lamps: 'both', env: NIGHT, cam: { x: 3, y: 6.5, z: 46.5, yaw: -.03, pitch: -.04, fov: 1.1 } } },
  { title: 'Festival down 5th Street', tests: 'Arrangement and scale: the celebration strung along 5th Street at eye level, the tree at the square\'s mouth',
    note: 'Eye level on the 5th Street sidewalk, looking east toward Spring Street and the Midtown towers. Gas lamps, tarped cars, bike lanes and storefronts line both sides; the lantern path zigzags across the street.',
    V: { ...base, tree: [0, 18], path: streetPath, lamps: 'street', env: NIGHT, cam: { x: -84, y: 1.8, z: 36, yaw: PI / 2 - .09, pitch: .05, fov: 1.0 } } },
  { title: 'Three Spirits districts', tests: 'Focal point: Christmas Past, Present and Yet to Come as three districts, seen from above',
    note: 'An aerial overview from above the hotel, looking northwest over 5th Street into the square. Present (gold) fills the square and the hotel; Past (silver) glows over old trees in front of TSRB; Yet to Come is the fog-wrapped west edge, hiding the campus beyond.',
    V: { ...base, tree: [0, -2], path: loopPath, lamps: 'both', env: NIGHT, cam: { x: 30, y: 118, z: 100, yaw: -.42, pitch: -.84, fov: 1.0 } } },
  { title: 'Into the afterglow', tests: 'Color balance: the rust and butterscotch dust palette, looking west into the just-set sun with blue-violet haze',
    note: 'Eye level looking west down 5th Street into the afterglow: a blue core and orange halo at the horizon, rust brick and butterscotch light, cool blue-violet haze and pale blue-green ice in the rain gardens.',
    V: { ...base, tree: [0, 18], path: streetPath, lamps: 'street', env: DUST, cam: { x: 64, y: 1.8, z: 37, yaw: -PI / 2 + .06, pitch: .06, fov: 1.0 } } },
];
MOCKS.forEach(m => { m.V.bots = bots(m.V.tree); });

const css = 'html,body{margin:0;height:100%;background:#05060c;overflow:hidden}canvas{display:block;width:100%;height:100%}#m{position:absolute;inset:0;display:grid;place-items:center;color:#cfd3e6;font:13px system-ui;text-align:center;padding:12px}';
const shrinkWgsl = s => s.replace(/\/\* wgsl \*\/`([\s\S]*?)`/g, (_, w) => '`' + w.replace(/\n\s*/g, '\n').replace(/[ \t]*([{}(),;:=<>+\-*/&|!?])[ \t]*/g, '$1') + '`');
const core = shrinkWgsl(src('core.js')) + src('layout.js');
const sizes = [];
for (let i = 0; i < MOCKS.length; i++) {
  const m = MOCKS[i];
  const js = (await esbuild.transform(`const V=${JSON.stringify(m.V)};\n${core}\n${src('main-mock.js')}`, { minify: true, target: 'es2022' })).code;
  const packed = zlib.deflateRawSync(js, { level: 9 }).toString('base64');
  const loader = `(async()=>{const s=new Blob([Uint8Array.from(atob('${packed}'),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'));(0,eval)(await new Response(s).text())})()`;
  const html = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Mockup ${i + 1}: ${m.title}</title><style>${css}</style><canvas></canvas><div id=m></div><script>${loader}</script>`;
  const f = path.join(out, `mockup-${i + 1}.html`); fs.writeFileSync(f, html);
  sizes.push({ id: i + 1, bytes: html.length, gzip: zlib.gzipSync(html).length });
}
console.log(sizes.map(s => `mockup-${s.id}.html ${(s.bytes / 1024).toFixed(1)} KB (gzip ${(s.gzip / 1024).toFixed(1)} KB)`).join('\n'));
fs.writeFileSync(path.join(out, 'mockups.json'), JSON.stringify(MOCKS.map((m, i) => ({ id: i + 1, file: `mockups/mockup-${i + 1}.png`, title: m.title, tests: m.tests })), null, 2) + '\n');

// the side-by-side page
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
fs.writeFileSync(path.join(dir, 'mockups.html'), `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>City Holiday Celebrations mockups</title>
<style>
:root{--bg:#0b0d16;--card:#141827;--ink:#e6e8f2;--dim:#9aa1bd;--accent:#e8a956}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.5 system-ui,-apple-system,sans-serif;padding:24px 16px}
h1{font-size:20px;margin:0 0 4px}p.lead{color:var(--dim);margin:0 0 20px;max-width:70ch}
.grid{display:flex;flex-wrap:wrap;gap:18px}
figure{margin:0;background:var(--card);border-radius:10px;padding:10px;width:480px;max-width:100%;box-sizing:border-box}
iframe,img{display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:6px;background:#05060c}
figcaption b{display:block;margin-top:8px;font-size:15px}figcaption .t{color:var(--accent);font-size:12.5px}figcaption .n{color:var(--dim);font-size:13px;margin-top:4px}
</style>
<h1>City Holiday Celebrations: Tech Square, Atlanta</h1>
<p class="lead">Four 480×270 layout mockups, each a live flat-shaded WebGPU render from the same renderer the full build will use. Each one varies one big decision. Pick one or more: the first pick sets the layout, and the others add what they explore.</p>
<div class="grid">
${MOCKS.map((m, i) => `<figure><iframe src="mockups/mockup-${i + 1}.html" width="480" height="270" loading="lazy" title="${esc(m.title)}"></iframe>
<figcaption><b>${i + 1}. ${esc(m.title)}</b><div class="t">Tests: ${esc(m.tests)}</div><div class="n">${esc(m.note)}</div></figcaption></figure>`).join('\n')}
</div>
`);

if (!process.argv.includes('--nocap')) {
  const server = http.createServer((q, s) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': 'text/html' }); s.end(fs.readFileSync(f)); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await pw.chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu', '--enable-features=WebGPU', '--use-angle=metal'] });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('console', m => m.type() === 'error' || m.type() === 'warning' ? console.log('[page]', m.text().slice(0, 1500)) : 0);
  page.on('pageerror', e => console.log('[page error]', String(e).slice(0, 800)));
  for (let i = 1; i <= MOCKS.length; i++) {
    await page.goto(`http://127.0.0.1:${server.address().port}/mockups/mockup-${i}.html?w=640&h=360&still`);
    await page.waitForFunction(() => window.ready || document.getElementById('m').textContent, null, { timeout: 30000 });
    const url = await page.evaluate(() => window.shot ? window.shot() : null);
    if (!url) { console.log('mockup', i, 'did not render:', await page.evaluate(() => document.getElementById('m').textContent)); continue; }
    const f = path.join(out, `mockup-${i}.png`); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log(f);
  }
  await browser.close(); server.close();
}
