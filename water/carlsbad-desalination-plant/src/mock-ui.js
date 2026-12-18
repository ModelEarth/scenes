/* Mockup overlays: a scaled sketch of the Technical Layout's controls over the scene (480 x 270), arranged by MOCK.ui. */
(() => {
  const C = window.MOCK, U = C.ui || {};
  const css = `
*{box-sizing:border-box}body{margin:0;width:480px;height:270px;overflow:hidden;background:#06161a;font:6px/1.25 system-ui,-apple-system,Segoe UI,sans-serif;color:#dce9e6;font-variant-numeric:tabular-nums}
#c{position:absolute;left:0;top:0;width:480px;height:270px;display:block}
.hd{position:absolute;left:0;right:0;top:0;height:13px;display:flex;align-items:center;gap:6px;padding:0 7px;background:rgba(4,18,22,.86);border-bottom:1px solid rgba(255,255,255,.08);z-index:3}
.hd b{font-weight:600}.hd .bc{opacity:.6}.hd .tg{margin-left:auto;letter-spacing:.14em;font-size:5px;color:#c6ff3d;border:1px solid rgba(198,255,61,.4);padding:1px 4px;border-radius:6px}.hd .bk{opacity:.75}
.g{background:rgba(8,30,34,.58);backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,.12);border-radius:6px}
.ab{position:absolute;z-index:2}
.badge{left:7px;top:19px;padding:4px 6px;max-width:92px}.badge .n{font-weight:700;letter-spacing:.13em;font-size:5.6px;display:flex;align-items:center;gap:3px}.badge .n i{width:4px;height:4px;border-radius:50%;background:#c6ff3d;box-shadow:0 0 0 2px rgba(198,255,61,.25)}
.badge .s{opacity:.65;font-size:5px;margin-top:1px}.sw{display:flex;margin-top:3px;border:1px solid rgba(255,255,255,.15);border-radius:5px;overflow:hidden;width:max-content}.sw span{padding:1px 4px;font-size:5px}.sw .on{background:#c6ff3d;color:#08201a;font-weight:700}
.pills{left:106px;right:64px;justify-content:center;flex-wrap:wrap;top:19px;display:flex;gap:2px}.pills span{padding:2px 4px;border-radius:8px;font-size:5px;white-space:nowrap}.pills span em{font-style:normal;color:#c6ff3d;margin-right:2px}.pills .on{background:rgba(198,255,61,.9);color:#08201a}.pills .on em{color:#08201a}
.rb{right:40px;top:19px;display:flex;gap:3px}.rb span{width:13px;height:13px;border-radius:50%;display:grid;place-items:center;font-size:6px}
.cap{left:7px;bottom:46px;padding:4px 6px;max-width:130px}.cap .e,.ip .e{letter-spacing:.14em;font-size:4.6px;opacity:.7;text-transform:uppercase}.cap .t,.ip .t{font-family:Georgia,serif;font-size:8.5px;margin:1px 0}.cap p,.ip p{margin:0;opacity:.8;font-size:5px}
.ip{left:7px;bottom:46px;padding:4px 6px;width:140px}.ip .kv{display:flex;justify-content:space-between;font-size:5px;border-top:1px solid rgba(255,255,255,.08);padding-top:1px;margin-top:1px}.ip .kv b{font-weight:600}
.sq{display:inline-block;width:4px;height:4px;margin-right:2px;vertical-align:middle}
.views{left:7px;right:118px;bottom:5px;display:flex;gap:2px;flex-wrap:wrap}.views span{padding:2px 4px;font-size:5px;border-radius:5px;white-space:nowrap}.views .on{border-color:#c6ff3d;color:#c6ff3d}
.time{left:7px;bottom:20px;display:flex;align-items:center;gap:3px;padding:2px 5px;font-size:5px}.time .pl{width:9px;height:9px;border-radius:50%;background:#c6ff3d;color:#08201a;display:grid;place-items:center;font-size:5px}.time .bar{width:60px;height:2px;background:rgba(255,255,255,.2);border-radius:2px;position:relative}.time .bar i{position:absolute;left:62%;top:-2px;width:5px;height:5px;border-radius:50%;background:#fff}.time .ch{padding:0 3px;border:1px solid rgba(255,255,255,.15);border-radius:4px}
.help{left:7px;bottom:33px;font-size:4.4px;letter-spacing:.15em;opacity:.55;text-shadow:0 0 3px #000}
.leg{right:7px;bottom:5px;width:104px;padding:4px 5px}.leg .h{display:flex;justify-content:space-between;letter-spacing:.14em;font-size:4.6px;opacity:.75;margin-bottom:2px}.leg .r{display:flex;align-items:center;gap:3px;font-size:5px;margin:1px 0}.leg .r i{width:9px;height:2px;border-radius:1px}.leg .r b{margin-left:auto;font-weight:600}.leg .chips{display:flex;gap:2px;margin-top:2px}.leg .chips span{border:1px solid rgba(255,255,255,.18);border-radius:5px;padding:0 3px;font-size:4.6px}.leg .chips .on{border-color:#c6ff3d;color:#c6ff3d}
.leg .k{display:flex;gap:3px;margin-top:2px;border-top:1px solid rgba(255,255,255,.1);padding-top:2px}.leg .k div{flex:1;font-size:4.4px;opacity:.85}.leg .k b{display:block;font-size:6.5px;color:#fff}
.legmin{right:7px;bottom:5px;padding:3px 6px;font-size:5px;letter-spacing:.12em}
#tags{position:absolute;inset:0;pointer-events:none;z-index:1}.tag{position:absolute;left:0;top:0;padding:1px 3px;font-size:5px;background:rgba(5,16,19,.86);border:1px solid var(--c);border-radius:3px;white-space:nowrap}.tag:after{content:"";position:absolute;left:50%;top:100%;width:1px;height:var(--l);background:var(--c);opacity:.8}
.mapb{left:calc(var(--sx) + 6px);top:19px;font-size:5px;padding:2px 5px;letter-spacing:.12em}
.note{position:absolute;left:0;right:0;top:120px;text-align:center}
`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const SH = ["Intake", "Pumps", "Filters", "RO", "Product", "Dilution", "Discharge"];
  const h = [];
  h.push(`<div class="hd"><b>model.earth</b><span class="bc">Goals › Water › Desalination</span><span class="tg">06 · CLEAN WATER</span><span class="bk">← Back</span></div>`);
  if (!U.noBadge) h.push(`<div class="ab g badge"><div class="n"><i></i>CARLSBAD DESALINATION<br>PLANT</div><div class="s">San Diego County · Illustrative model</div><div class="sw"><span class="${U.map ? "" : "on"}">3D model</span><span class="${U.map ? "on" : ""}">2D map</span></div></div>`);
  if (!U.noPills) h.push(`<div class="ab pills" style="${U.rail ? "right:150px" : ""}">${SH.map((s, i) => `<span class="g ${U.step === i + 1 ? "on" : ""}"><em>${i + 1}</em>${s}</span>`).join("")}</div>`);
  h.push(`<div class="ab rb" style="${U.rail ? "right:126px" : ""}"><span class="g">⚌</span><span class="g">⤢</span></div>`);
  if (!U.noCap) h.push(`<div class="ab g cap"><div class="e">Agua Hedionda Lagoon · Carlsbad</div><div class="t">${U.capTitle || "Seawater to drinking water"}</div><p>Click any part or line to see what it does and where its numbers come from.</p></div>`);
  if (!U.noTime) h.push(`<div class="ab g time"><span class="pl">▶</span><span>${U.clock || "16:40"}</span><span class="bar"><i></i></span><span class="ch">Sunrise</span><span class="ch">Noon</span><span class="ch">Sunset</span><span class="ch">Midnight</span></div>`);
  if (!U.noTime) h.push(`<div class="ab help">DRAG TO TURN · SHIFT-DRAG TO MOVE · SCROLL TO ZOOM</div>`);
  const V = ["Reset view", "Top-down", "Isometric", "Intake", "RO hall", "Outfall", "Turn", "Cutaway", "First person", "Follow the water", "Technical view"];
  h.push(`<div class="ab views" style="${U.rail ? "right:126px" : ""}">${V.map((v) => `<span class="g ${U.view === v ? "on" : ""}">${v}</span>`).join("")}</div>`);
  const FL = [["#2ec5ff", "Seawater", "104"], ["#7a7dff", "Filtered", "100"], ["#3fe0a0", "Drinking water", "50"], ["#ff8a3d", "Brine", "50"], ["#f2d14b", "Dilution", "195"], ["#ff5f9e", "Discharge", "249"]];
  const leg = `<div class="h"><span>FLOWS · MGD</span><span>▾</span></div>${FL.map((f) => `<div class="r"><i style="background:${f[0]}"></i>${f[1]}<b>${f[2]}</b></div>`).join("")}<div class="chips"><span class="on">All</span><span>Drinking</span><span>Brine</span><span>Ocean</span></div><div class="k"><div><b>41.6</b>ppt discharge</div><div><b>3.5</b>kWh/m³</div><div><b>400k</b>people</div></div>`;
  if (U.rail) {
    h.push(`<div class="ab g leg" style="right:auto;left:7px;bottom:46px;width:96px">${leg}</div>`);
  } else if (U.legMin) h.push(`<div class="ab g legmin">LEGEND · 6 FLOWS ▸</div>`);
  else h.push(`<div class="ab g leg">${leg}</div>`);
  if (U.mapLabel) h.push(`<div class="ab g mapb" style="--sx:${U.mapLabel}px">2D MAP · NORTH UP</div>`);
  h.push(`<div id="tags"></div><div class="note" id="note"></div>`);
  document.body.insertAdjacentHTML("beforeend", h.join(""));
})();
