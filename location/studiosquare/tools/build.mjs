// Joins src/*.js into src/page.html, minifies, and writes index.html (one self-contained file).
//   node tools/build.mjs          index.html, sizes into report/size.json
//   node tools/build.mjs --dev    also dev.html, unminified
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), webroot = path.resolve(dir, '../../..');
const require = createRequire(import.meta.url), pnpm = path.join(webroot, 'chat/node_modules/.pnpm');
const esbuild = require(path.join(pnpm, fs.readdirSync(pnpm).filter(d => d.startsWith('esbuild@')).sort().pop(), 'node_modules/esbuild'));
const files = fs.readdirSync(path.join(dir, 'src')).filter(f => /^\d\d-.*\.js$/.test(f)).sort();
const shrinkWgsl = s => s.replace(/(const (?:UDECL|WCOMMON|WSCENE|WPOST) = (?:\w+ \+ )?)`([\s\S]*?)`/g, (_, h, w) => h + '`' + w.replace(/\n\s*/g, '\n').replace(/[ \t]*([{}(),;:=<>+\-*/&|!?])[ \t]*/g, '$1') + '`');
const src = files.map(f => `// ---- ${f} ----\n` + fs.readFileSync(path.join(dir, 'src', f), 'utf8')).join('\n');
const page = fs.readFileSync(path.join(dir, 'src/page.html'), 'utf8');
const LICENSE = '<!-- City Holiday Celebrations: Tech Square, Atlanta. Procedural WebGPU scene. Building footprints © OpenStreetMap contributors (ODbL). -->\n';
const wrap = js => `(()=>{${js}\n})();`;
const put = (name, js) => { const html = LICENSE + page.replace('<script>/*SCRIPT*/</script>', () => `<script>${js}</script>`); fs.writeFileSync(path.join(dir, name), html); return html; };
if (process.argv.includes('--dev')) put('dev.html', wrap(src));
const min = (await esbuild.transform(wrap(shrinkWgsl(src)), { minify: true, target: 'es2022', legalComments: 'none' })).code;
const html = put('index.html', min);
const raw = Buffer.byteLength(LICENSE + page.replace('/*SCRIPT*/', src)), mn = Buffer.byteLength(html), gz = zlib.gzipSync(html, { level: 9 }).length;
const report = { sourceBytes: raw, minifiedBytes: mn, gzipBytes: gz, minifiedKB: +(mn / 1024).toFixed(1), gzipKB: +(gz / 1024).toFixed(1), budgetKB: 300 };
fs.mkdirSync(path.join(dir, 'report'), { recursive: true }); fs.writeFileSync(path.join(dir, 'report/size.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`index.html: source ${(raw / 1024).toFixed(1)} KB, minified ${report.minifiedKB} KB, gzip ${report.gzipKB} KB (budget 300 KB)`);
