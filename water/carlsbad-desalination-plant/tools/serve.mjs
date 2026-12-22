// Static test server rooted at the build folder; /project/goals/world/ answers from the project's goals/world folder.
import http from "node:http";
import fs from "node:fs";
import { fileURLToPath } from "node:url"; // .pathname gives /C:/... on Windows
import path from "node:path";
const ROOT = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
const WORLD = path.resolve(ROOT, "../../../project/goals/world");
const T = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml" };
export function serve(port = 8790, opts = {}) {
  const srv = http.createServer((q, r) => {
    let u = decodeURIComponent(new URL(q.url, "http://x").pathname);
    let f;
    if (u.startsWith("/project/goals/world/")) { if (opts.noNav) { r.writeHead(404); return r.end(); } f = path.join(WORLD, u.slice(21)); }
    else f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) && !f.startsWith(WORLD)) { r.writeHead(403); return r.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "Content-Type": T[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" }); r.end(d); } });
  });
  return new Promise((res) => srv.listen(port, () => res(srv)));
}
if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const p = +(process.argv[2] || 8790); await serve(p, { noNav: process.argv.includes("--no-nav") }); console.log("http://localhost:" + p);
}
