// Mockup entry: one fixed camera, animated snow and flicker. V is injected by tools/mock.mjs.
(async () => {
  const q = new URLSearchParams(location.search), w = +q.get('w') || 480, h = +q.get('h') || 270;
  const cv = document.querySelector('canvas'), m = document.getElementById('m');
  const R = await makeRenderer(cv, m); if (!R) return;
  R.size(w, h);
  const L = buildLayout(V); R.scene(L.boxes, L.sprites, L.lights);
  const t0 = performance.now(), f = () => R.render(V.cam, V.env, (performance.now() - t0) / 1e3 + 20);
  window.shot = () => { f(); return cv.toDataURL('image/png'); };
  const loop = () => { f(); if (!q.has('still')) requestAnimationFrame(loop); };
  loop(); window.ready = 1;
})();
