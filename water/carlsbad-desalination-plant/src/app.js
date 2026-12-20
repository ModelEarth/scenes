/* The page: state and selection, the simulation's numbers in every panel, the 3D scene, the 2D map, camera, tour, time of
   day, sound, and window.CarlsbadDesal for other scripts. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const M = WORLD.M, hex = WORLD.hex, E = SITE.extents;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
  const nf = (v, d = 0) => (Number.isFinite(v) ? v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }) : "–");
  const UNITS = { MGD: [1, "MGD"], ppt: [1, "ppt"], bar: [1, "bar"], "kWh/m³": [2, "kWh/m³"], MW: [1, "MW"], people: [0, ""], "t/day": [0, "t/day"], "acre-feet/day": [0, "acre-ft/day"], "$/day": [0, "$/day"], "vehicles/h": [0, "veh/h"], "trains/h": [1, "trains/h"], "trucks/day": [0, "trucks/day"], "$/acre-foot": [0, "$/acre-ft"], "": [2, ""] };
  const fmtU = (v, u) => { const [d, s] = UNITS[u] || [1, u]; return u === "$/day" ? "$" + nf(v, 0) + "/day" : u === "$/acre-foot" ? "$" + nf(v, 0) + " per acre-ft" : nf(v, d) + (s ? " " + s : ""); };
  const ROW = Object.fromEntries(CALC.ROWS.map((r) => [r.id, r]));
  const query = new URLSearchParams(location.search), BENCH = query.has("bench"), SHOT = query.has("shot");

  // ================= state =================
  // the time now at the plant, on the Pacific Coast, wherever the visitor is: the time of day the scene starts at (the test renders keep to one time)
  function nowHour() { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((q) => [q.type, +q.value])); return (p.hour % 24) + p.minute / 60; }
  const S = {
    legShut: true, legAuto: false, set: Object.assign({}, MODEL.DOC), scenario: "baseline", sel: null, view: "3d", pathway: "all", tech: true, design: "built",
    hour: +(query.get("hour") ?? (query.has("shot") || query.has("bench") ? 22.17 : nowHour())), wind: 3, cloud: 0.25, playing: false, flowsPaused: false, cut: false, turn: false, m: MODEL.run(MODEL.DOC),
  };
  S.m = MODEL.run(Object.assign({}, S.set, { hour: S.hour }));
  const listeners = [];
  const changed = (what) => { for (const f of listeners) f(what); };
  function recompute() { S.m = MODEL.run(Object.assign({}, S.set, { hour: S.hour })); changed("model"); }
  const kindOf = (id) => { const r = ROW[id]; if (r && r.kind === "set") return S.set[id] === MODEL.DOC[id] ? "doc" : "assumed"; return r ? (r.kind === "sim" ? "sim" : r.kind) : "sim"; };
  const val = (id) => (id === "dilutionSet" ? S.set.dilution : id in S.m ? S.m[id] : S.set[id]);
  const valText = (id) => { const r = ROW[id]; if (!r) return ""; if (id === "er") return S.set.er ? "On" : "Off"; if (id === "seaSal") return fmtU(S.set.seaSal, "ppt"); return fmtU(val(id), r.unit); };
  const sq = (k) => `<i class="k ${k}"></i>`;

  // ================= flows: amounts, widths, speeds =================
  const flowAmt = (f) => (f.key === "online" ? 1 : S.m[f.key] ?? S.set[f.key] ?? 0);
  const flowNorm = (f) => { const a = flowAmt(f); if (f.kind === "water") return a / 250; if (f.key === "power") return a / 40; if (f.key === "traffic") return a / 1900; if (f.key === "trucks") return a / 15; if (f.key === "trains") return a / 3; if (f.key === "money") return 0.45; return 0.3; };
  const flowSpeed = (f) => { const n = flowNorm(f); return f.kind === "water" ? 6 + n * 32 : 7 + n * 16; };
  const flowGap = (f) => 26 - 12 * Math.min(1, flowNorm(f));
  const flowHalf = (f) => (f.kind === "water" ? 0.32 : 0.24) + 0.42 * Math.sqrt(Math.min(1.3, flowNorm(f)));

  // ================= the overlays and panels =================
  const PATH_FLOWS = (p) => (p === "all" ? FLOWS.map((f) => f.id) : FLOWS.filter((f) => f.paths.includes(p)).map((f) => f.id));
  function stagePills() {
    const SHORT = ["Intake", "Pumps", "Filters", "RO", "Product", "Dilution", "Discharge"];
    $("#stages").innerHTML = STAGES.map((s, i) => `<button data-sel="${s.id}" data-fly="1" title="${s.name}"><em>${s.step}</em>${SHORT[i]}</button>`).join("") +
      // where the buttons don't fit, the same steps as a dropdown (page.html's styles show one or the other)
      `<select id="stageSel" class="pick" aria-label="Go to a step"><option value="">Steps</option>${STAGES.map((s, i) => `<option value="${s.id}">${s.step} ${SHORT[i]}</option>`).join("")}</select>`;
  }
  const VIEWBTNS = [["reset", "Reset view"], ["top", "Top-down"], ["iso", "Isometric"], ["intake", "Intake"], ["hall", "RO hall"], ["outfall", "Outfall"], ["turn", "⟳ Turn"], ["cut", "Cutaway"], ["fp", "First person"], ["tour", "▷ Follow the water"], ["tech", "Technical view"]];
  function viewButtons() { $("#views").innerHTML = VIEWBTNS.map(([k, n]) => `<button class="btn" data-view="${k}" aria-pressed="false">${n}</button>`).join(""); }
  const CHIP = { all: "All", drink: "Drinking water", brine: "Brine", systems: "Systems" };
  // Folded at first, to its title and the pathway buttons, with the arrow that opens it to their right. Once opened, it folds
  // again when the 2D map shows or a part's panel opens on a screen under 1500 px, and the arrow still opens it then (legAuto).
  function legendFold(force) {
    const lg = $("#legend"), want = !swapped && (S.legShut || (!S.legAuto && !inBelow() && (S.view === "2d" || (!!S.sel && $("#scene").clientWidth < 1500))));
    if (force || want !== lg.classList.contains("shut")) { lg.classList.toggle("shut", want); legend(); obstAge = 99; tagsDirty = true; }
  }
  function legend() {
    const L = $("#legend"), shut = L.classList.contains("shut"), sysOpen = $("#sysD")?.open || S.pathway === "systems";
    const row = (f) => `<button class="lrow" data-sel="${f.id}" style="--c:${f.color}"><span class="sw2" style="background:${f.color}"></span><span class="nm">${f.name}</span><b data-amt="${f.id}"></b></button>`;
    L.innerHTML = `<div class="hd" title="Drag to move"><span class="eyebrow" title="Purple marks amounts this page simulates. Nothing is live plant data.">Flows · ${sq("sim")}simulated</span><button class="x" id="legX" aria-label="Close the flows panel" title="Close">✕</button></div>
      <div class="crow"><div class="chips" role="group" aria-label="Pathways">${Object.entries(PATHWAYS).map(([k, n]) => `<button data-path="${k}" title="${n}" aria-pressed="${S.pathway === k}">${CHIP[k] || n}</button>`).join("")}</div><button id="legT" title="${shut ? "Show" : "Hide"} the amounts and controls" aria-label="${shut ? "Show" : "Hide"} the flows' amounts and controls" aria-expanded="${!shut}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${shut ? "M6 9l6 6 6-6" : "M6 15l6-6 6 6"}"/></svg></button></div><div class="bd">
      <div class="lgrp">Water</div>${FLOWS.filter((f) => f.kind === "water").map(row).join("")}
      <details class="fcd" id="sysD"${sysOpen ? " open" : ""}><summary class="lgrp">Power, traffic, data and money</summary>${FLOWS.filter((f) => f.kind !== "water").map(row).join("")}</details>
      <div class="keyn"><div id="kSal"><b></b>ppt discharge (limit 42)</div><div id="kEn"><b></b>kWh per m³</div><div id="kPe"><b></b>people supplied</div></div>
      <div class="lbtns"><button class="btn" id="fPause" aria-pressed="false">❚❚ Pause</button><button class="btn" id="fRestart">↺ Restart</button>
        <span class="sw" role="group" aria-label="Intake design"><button data-design="built" aria-pressed="${S.design === "built"}">As built, 2024</button><button data-design="design" aria-pressed="${S.design === "design"}">2020 design</button></span></div>
      <details class="fcd"><summary class="lgrp">The process, as a flowchart</summary>${flowchart()}</details></div>`;
    updateLegend();
  }
  // The process with its branches: the intake splits into the plant's seawater and the dilution water, reverse osmosis splits it into
  // drinking water and brine, and the brine joins the dilution water at the pond. Chemicals, power and energy recovery feed in from the
  // side. Every box and side tag is a part or flow, so a click selects it and flies there, as the step buttons do.
  function flowchart() {
    const IC = {
      waves: '<path d="M2 9c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0M2 15c2.5-2 4.5-2 7 0s4.5 2 7 0 4.5-2 6 0"/>',
      pump: '<circle cx="11" cy="13" r="6"/><path d="M11 7V3h6M17 13h5M8 13h6"/>',
      filter: '<path d="M3 4h18l-7 8v6l-4 2v-8z"/>',
      membrane: '<path d="M5 3v18M9.7 3v18M14.3 3v18M19 3v18"/>',
      drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
      basin: '<path d="M3 7v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7M6 13c2-1.5 4-1.5 6 0s4 1.5 6 0"/>',
      outfall: '<path d="M3 8h12M11 4l4 4-4 4M3 18c2.5-1.6 4.5-1.6 7 0s4.5 1.6 7 0 3-1.6 4-1"/>',
      bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
      recycle: '<path d="M20 12a8 8 0 0 1-14 5M4 12a8 8 0 0 1 14-5M18 3v4h-4M6 21v-4h4"/>',
      flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>',
      home: '<path d="M3 11l9-7 9 7M5 10v10h14V10"/>',
    };
    const col = (id) => (findPart(id) || findFlow(id)).color, svg = (ic) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[ic]}</svg>`;
    const box = (id, ic, step, name, sub) => `<button class="n" data-sel="${id}" data-fly="1" style="--c:${col(id)}">${svg(ic)}<em>${step}</em><span>${name}${sub ? `<small>${sub}</small>` : ""}</span></button>`;
    const tag = (id, ic, name) => `<button class="t" data-sel="${id}" data-fly="1" style="--c:${col(id)}">${svg(ic)}${name}</button>`;
    const arrow = (txt, flow) => `<div class="a" style="color:${col(flow)}">${txt}</div>`, trunk = `<div class="vl" style="--c:${col("dil")}"></div>`;
    return `<div class="fcb">
      ${box("intake", "waves", 1, "Intake", "lagoon seawater")}<div></div>
      ${arrow("↓ seawater", "sea")}${arrow("↘ extra seawater", "dil")}
      ${box("pumps", "pump", 2, "Pumping")}${box("dilutionPumps", "pump", 6, "Dilution pumps")}
      ${arrow("↓", "sea")}${trunk}
      <div>${box("pretreat", "filter", 3, "Pretreatment")}<div class="ts">${tag("deliv", "flask", "chemicals in")}</div></div>${trunk}
      ${arrow("↓ filtered", "filt")}${trunk}
      <div>${box("ro", "membrane", 4, "Reverse osmosis")}<div class="ts">${tag("power", "bolt", "power in")}${tag("erd", "recycle", "energy recovery")}</div></div>${trunk}
      <div class="a2"><span style="color:${col("drink")}">↓ fresh, about half</span><span style="color:${col("brine")}">brine ↘</span></div>${trunk}
      ${box("product", "drop", 5, "Drinking water")}${box("pond", "basin", 6, "Dilution pond", "brine meets seawater")}
      ${arrow("↓ pipeline inland", "drink")}${arrow("↓ diluted", "out")}
      <div class="end" style="--c:${col("drink")}">${svg("home")}<span>Regional supply<small>San Diego County</small></span></div>${box("outfall", "outfall", 7, "Discharge", "to the Pacific")}
    </div>`;
  }
  // Dragged by its title or any empty part of it (by the title only with a finger, so the rest can scroll), and kept inside the
  // scene. On small screens it's below the model, and doesn't move. Closing it shows the
  // flows button beside the speaker, which brings it back to its usual place. Small screens start with it closed.
  let legPos = null;
  function placeLegend() {
    const L = $("#legend"), sc = $("#scene"), st = L.style; if (L.hidden) return;
    if (!legPos || small() || swapped) { st.left = st.top = st.right = st.bottom = st.width = st.maxHeight = ""; return; }
    st.width = legPos.w + "px"; st.right = st.bottom = "auto"; st.maxHeight = sc.clientHeight - 16 + "px";
    st.left = clamp(legPos.x, 8, Math.max(8, sc.clientWidth - L.offsetWidth - 8)) + "px"; st.top = clamp(legPos.y, 8, Math.max(8, sc.clientHeight - L.offsetHeight - 8)) + "px";
    obstAge = 99; tagsDirty = true;
  }
  // Small screens have room for one panel at a time: opening one (the flows, a part's, the menu or the controls) closes the others
  const small = () => innerWidth <= 820;
  // On small screens the panels go below the model instead of over it (#below; the styles make the model shorter while one is
  // open). In full screen only the scene shows, so they go back over it.
  const inBelow = () => small() && !document.fullscreenElement;
  const HOME = {};
  // the flows icon: beside the speaker on mobile (a touch device with a small screen, as in page.html), otherwise left of the full screen button
  const MOBILE = matchMedia("(hover:none) and (pointer:coarse) and (max-width:820px),(hover:none) and (pointer:coarse) and (max-height:500px)");
  function flowsIconHome() { const b = $("#bLeg"); if (MOBILE.matches) { if (!b.closest(".tb")) $(".tb").append(b); } else if (!b.closest(".rb")) $("#bFull").before(b); }
  // While the controls are over the scene, the flows panel takes their place beside the text below it, opened out. It returns
  // as it was (closed or not, and where it had been dragged) when the controls go back. Small screens show one panel at a time instead.
  let swapped = null;
  function swapPanels() {
    const L = $("#legend"), on = $("#controls").classList.contains("onscene") && !small(); if (on === !!swapped) return;
    if (on) { swapped = { closed: L.hidden }; L.hidden = false; $("#bLeg").hidden = true; }
    else { const closed = swapped.closed || small(); swapped = null; L.hidden = closed; $("#bLeg").hidden = !closed; }
    legendFold(true);
  }
  function panelHome() {
    flowsIconHome(); swapPanels();
    const on = inBelow(), box = $("#below");
    for (const id of ["menu", "legend", "info"]) {
      const el = $("#" + id); if (!HOME[id]) el.before(HOME[id] = document.createComment(id));
      const to = on ? box : id === "legend" && swapped ? $(".work") : HOME[id].parentNode;
      if (el.parentNode !== to) { if (to === HOME[id].parentNode) HOME[id].after(el); else to.appendChild(el); }
    }
    const c = $("#controls"); if (c.classList.contains("onscene") && c.parentNode !== (on ? box : $("#scene"))) (on ? box : $("#scene")).appendChild(c);
    placeLegend(); fitMenu(); fitInfo();
  }
  // a panel opened or changed below: bring the model and the panel's top into view if they aren't
  function reveal() { if (!inBelow()) return; requestAnimationFrame(() => { const sc = $("#scene"), t = sc.getBoundingClientRect().top; if (t < -60 || t > innerHeight * 0.4) sc.scrollIntoView({ block: "start", behavior: "smooth" }); }); }
  function onlyPanel(k) {
    if (!small()) return;
    reveal();
    if (k !== "info" && S.sel) select(null);
    if (k !== "flows" && !$("#legend").hidden) closeLegend(true, true);
    if (k !== "menu" && menuOpen) hideMenu();
    if (k !== "controls" && $("#controls").classList.contains("onscene")) controlsOnScene();
  }
  function closeLegend(on, quiet) {
    if (!on) { onlyPanel("flows"); if (inBelow()) { S.legShut = false; legendFold(true); } }
    legPos = null; placeLegend(); $("#legend").hidden = on; $("#bLeg").hidden = !on; obstAge = 99; tagsDirty = true; if (!quiet) $(on ? "#bLeg" : "#legT").focus({ preventScroll: true });
  }
  function dragLegend() {
    const L = $("#legend"); let d = null;
    L.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button, summary, a, input") || (e.pointerType === "touch" && !e.target.closest(".hd")) || small() || swapped) return;
      const b = L.getBoundingClientRect(); if (e.clientX > b.left + L.clientWidth + 1) return; // its scroll bar
      const s = $("#scene").getBoundingClientRect(); d = { x: e.clientX - b.left + s.left, y: e.clientY - b.top + s.top, w: b.width, sx: e.clientX, sy: e.clientY }; L.setPointerCapture(e.pointerId);
    });
    L.addEventListener("pointermove", (e) => {
      if (!d || (!d.on && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4)) return;
      d.on = true; L.classList.add("drag"); legPos = { x: e.clientX - d.x, y: e.clientY - d.y, w: d.w }; placeLegend();
    });
    const end = () => { if (d && d.on) legPos = { x: L.offsetLeft, y: L.offsetTop, w: d.w }; d = null; L.classList.remove("drag"); };
    L.addEventListener("pointerup", end); L.addEventListener("pointercancel", end);
    if (small()) { L.hidden = true; $("#bLeg").hidden = false; }
    panelHome(); addEventListener("resize", panelHome); MOBILE.addEventListener("change", panelHome); document.addEventListener("fullscreenchange", panelHome);
    const ro = new ResizeObserver(placeLegend); ro.observe($("#scene")); ro.observe(L);
  }
  function updateLegend() {
    for (const f of FLOWS) { const b = $(`[data-amt="${f.id}"]`); if (!b) continue; b.innerHTML = f.key === "online" ? "illustrative" : f.kind === "water" ? `${nf(flowAmt(f), 0)}<small>MGD</small>` : fmtU(flowAmt(f), ROW[f.key]?.unit || f.unit).replace(/ (\S+)$/, "<small>$1</small>"); }
    const m = S.m, ks = $("#kSal"); if (!ks) return;
    ks.querySelector("b").textContent = nf(m.dischargeSal, 1); ks.classList.toggle("warn", m.over.dischargeSal);
    $("#kEn b").textContent = nf(m.energy, 2); $("#kPe b").textContent = nf(m.people / 1000, 0) + "k";
    for (const b of $$("#legend [data-path]")) b.setAttribute("aria-pressed", String(b.dataset.path === S.pathway));
    for (const b of $$("#legend [data-design]")) b.setAttribute("aria-pressed", String(b.dataset.design === S.design));
    $("#fPause") && ($("#fPause").setAttribute("aria-pressed", String(S.flowsPaused)), ($("#fPause").textContent = S.flowsPaused ? "▶ Play" : "❚❚ Pause"));
  }
  // ---- the information panel
  const srcLink = (k, page) => { const s = CALC.SRC[k]; return s ? `<a href="${s.url}" target="_blank" rel="noopener">${s.name}${page ? ", " + page : ""}</a>` : ""; };
  const BASIS = { mapped: ["Mapped position", "Its place and outline come from OpenStreetMap, the ground heights or the aerial."], approx: ["Approximate position", "Placed from the documents' descriptions and the 2020 schematic, which isn't to scale."], illustrative: ["Illustrative", "Its existence is documented, but not its place, size or shape."] };
  const KINDKEY = `<div class="kk"><span>${sq("sim")}simulated</span><span>${sq("doc")}documented</span><span>${sq("meas")}measured</span><span>${sq("lim")}limit</span><span>${sq("assumed")}assumed</span></div>`;
  function info() {
    const id = S.sel, box = $("#info");
    if (!id) { box.hidden = true; $("#caption").hidden = S.view === "2d"; return; }
    const p = findPart(id), f = findFlow(id);
    $("#caption").hidden = true; box.hidden = false;
    let h = `<button class="x" id="infoX" aria-label="Close">✕</button>`;
    if (p) {
      const d = p.byDesign ? Object.assign({}, p, p.byDesign[S.design]) : p;
      h += `<div class="st">${p.step ? `Step ${p.step} of 7 · ${p.stage}` : "Landmark · " + p.stage}</div><h3>${p.name}</h3><p>${d.about}</p>`;
      const ins = (p.in || []).map(findFlow), outs = (p.out || []).map(findFlow);
      if (ins.length || outs.length) h += `<div class="ft">${ins.map((x) => `<button data-sel="${x.id}" style="--c:${x.color}">← ${x.name}</button>`).join("")}${outs.map((x) => `<button data-sel="${x.id}" style="--c:${x.color}">${x.name} →</button>`).join("")}</div>`;
      if ((d.live || []).length) h += `<h4>Simulated in this scenario</h4>` + d.live.map((k) => `<div class="row"><span>${sq(kindOf(k))}${ROW[k]?.name || k}</span><b data-live="${k}">${valText(k)}</b></div>`).join("");
      if ((d.specs || []).length) h += `<h4>Documented specifications</h4>` + d.specs.map((s) => `<div class="row sp"><span>${sq(/limit/i.test(s[0]) ? "lim" : /measured/i.test(s[0]) ? "meas" : "doc")}${s[0]}</span><b>${s[1]}</b></div><div class="src">${srcLink(s[2], s[3])}</div>`).join("");
      const B = BASIS[p.basis];
      const hh = p.way ? `<br>Height: ${(HEIGHTS[p.way] || DEFAULT_H)[0]} m, ${(HEIGHTS[p.way] || DEFAULT_H)[1]}.` : "";
      h += KINDKEY;
      h += `<div class="basis"><b>${B[0]}.</b> ${B[1]} ${d.note || ""}${hh}</div>`;
    } else if (f) {
      const from = findPart(f.from), to = findPart(f.to), r = ROW[f.key];
      h += `<div class="st">${f.kind === "water" ? "Water flow" : "Illustrative · " + f.kind}</div><h3>${f.name}</h3><p>${f.about}</p>
        <div class="ft"><button data-sel="${from.id}" style="--c:${f.color}">From: ${from.name}</button><button data-sel="${to.id}" style="--c:${f.color}">To: ${to.name}</button></div>
        <h4>Simulated in this scenario</h4><div class="row"><span>${sq(r ? (r.kind === "sim" ? "sim" : "assumed") : "assumed")}Amount</span><b data-live="${f.key}">${f.key === "online" ? "illustrative" : r ? valText(f.key) : ""}</b></div>`;
      if (f.id === "brine") h += `<div class="row"><span>${sq("sim")}Salinity</span><b data-live="brineSal">${valText("brineSal")}</b></div>`;
      if (f.id === "out") h += `<div class="row"><span>${sq("sim")}Salinity</span><b data-live="dischargeSal">${valText("dischargeSal")}</b></div><div class="row"><span>${sq("lim")}Limit</span><b>42 ppt, daily average</b></div><div class="src">${srcLink("order")}</div>`;
      if ((f.specs || []).length) h += `<h4>Documented specifications</h4>` + f.specs.map((s) => `<div class="row sp"><span>${sq("doc")}${s[0]}</span><b>${s[1]}</b></div><div class="src">${srcLink(s[2], s[3])}</div>`).join("");
      h += KINDKEY;
      h += `<div class="basis"><b>${f.kind === "water" ? "Illustrative route." : "Illustrative."}</b> ${f.hidden || "Drawn along an illustrative route."}</div>`;
    }
    box.innerHTML = h; fitInfo();
  }
  function fitInfo() { const box = $("#info"); if (box.hidden) return; if (inBelow()) { box.style.maxHeight = ""; return; } box.style.maxHeight = "none"; const sc = $("#scene").clientHeight, bl = $("#bl").offsetHeight - box.offsetHeight; const top = $(".tl").getBoundingClientRect().bottom - $("#scene").getBoundingClientRect().top; box.style.maxHeight = Math.max(140, sc - top - 24 - bl) + "px"; } // clear of the buttons under the title
  addEventListener("resize", fitInfo);
  function liveRefresh() { for (const b of $$("[data-live]")) b.textContent = b.dataset.live === "online" ? "illustrative" : valText(b.dataset.live); }
  // ---- scenarios, controls, story
  function scenarios() {
    $("#scenarios").innerHTML = Object.entries(MODEL.SCENARIOS).map(([k, s]) => `<button data-scen="${k}" aria-pressed="${S.scenario === k}" class="${k === "low" ? "warn" : ""}"><span class="sy">${s.sym}</span><span><b>${s.name}</b><span>${s.line}</span></span></button>`).join("");
  }
  const SLIDERS = [["product", "Drinking water made"], ["recovery", "Recovery"], ["dilution", "Dilution"], ["seaSal", "Sea salinity"], ["price", "Price of the water (assumed)"]];
  function controls() {
    const c = $("#controls");
    c.innerHTML = `<div class="ch"><span class="eyebrow">Change how it runs</span><span class="tagsim">SIMULATED</span><button id="ctlX" aria-label="Close the controls" title="Close">✕</button></div><h2>Settings</h2>
      ${SLIDERS.map(([k, n]) => { const [a, b, st] = MODEL.RANGE[k]; return `<div class="sl"><div class="l"><span>${sq(kindOf(k === "dilution" ? "dilutionSet" : k))}<label for="s_${k}">${n}</label></span><b id="o_${k}"></b></div><input type="range" id="s_${k}" data-set="${k}" min="${a}" max="${b}" step="${st}" value="${S.set[k]}"></div>`; }).join("")}
      <label class="cb"><input type="checkbox" id="s_er" ${S.set.er ? "checked" : ""}>${sq(kindOf("er"))}Energy recovery devices</label>
      <div class="gauge" id="gauge"><div class="gt"><span>${sq("sim")}Discharge salinity</span><b id="gV"></b></div><div class="gb"><i id="gI"></i><s id="gS"></s></div><div class="gm" id="gM"></div></div>
      <div class="outs" id="outs"></div>
      <div class="cbtns"><button id="howBtn">How these numbers are calculated</button><button id="resetBtn">Reset</button></div>`;
    updateControls();
  }
  const OUTS = [["intake", "estimate"], ["product", ""], ["brine", ""], ["discharge", ""], ["brineSal", ""], ["pressure", "estimate"], ["energy", "estimate"], ["power", "estimate"], ["people", ""], ["money", "assumed price"]];
  function updateControls() {
    for (const [k] of SLIDERS) { const o = $("#o_" + k); if (!o) continue; o.textContent = k === "recovery" ? nf(S.set.recovery, 2) : k === "price" ? "$" + nf(S.set.price) : k === "seaSal" ? nf(S.set.seaSal, 1) + " ppt" : nf(S.set[k]) + " MGD"; $("#s_" + k).value = S.set[k]; const sqEl = o.parentElement.querySelector(".k"); sqEl.className = "k " + kindOf(k === "dilution" ? "dilutionSet" : k); }
    const er = $("#s_er"); if (er) { er.checked = S.set.er; er.nextElementSibling.className = "k " + kindOf("er"); }
    const m = S.m, lo = 33.5, hi = 46, frac = (v) => clamp((v - lo) / (hi - lo), 0, 1);
    $("#gV").textContent = nf(m.dischargeSal, 1) + " ppt"; $("#gI").style.width = frac(m.dischargeSal) * 100 + "%"; $("#gS").style.left = frac(42) * 100 + "%";
    $("#gauge").classList.toggle("over", m.over.dischargeSal);
    $("#gM").innerHTML = m.over.dischargeSal ? `Over the 42 ppt limit ${sq("lim")}: add dilution or make less water.` : `${sq("lim")}Limit 42 ppt, daily average at the pond (draft permit).` + (m.dilutionCut > 0.05 ? ` Dilution held to ${nf(m.dilution)} MGD by the 299 MGD intake limit.` : "");
    $("#outs").innerHTML = OUTS.map(([k, note]) => `<div><span>${sq(kindOf(k))}${ROW[k].name}</span><b>${valText(k)}</b>${note ? `<small>${note}</small>` : ""}</div>`).join("");
  }
  function share(parts) { const tot = parts.reduce((s, p) => s + p[2], 0) || 1; return `<div class="share" role="img" aria-label="${parts.map((p) => p[0] + " " + nf(p[2])).join(", ")}">${parts.map((p) => `<i style="width:${(p[2] / tot) * 100}%;background:${p[3]}"></i>`).join("")}</div><div class="skey">${parts.map((p) => `<span class="nm">${sq("sim").replace("k sim", "k").replace("<i", `<i style="background:${p[3]}"`)}${p[0]}</span><small>${p[1]}</small><b>${p[4]}</b>`).join("")}</div>`; }
  function story() {
    const m = S.m, sc = MODEL.SCENARIOS[S.scenario];
    const now = m.over.dischargeSal ? `With only ${nf(m.dilution)} MGD of dilution, the discharge reaches ${nf(m.dischargeSal, 1)} ppt, over the 42 ppt limit. The plant would have to add seawater or make less drinking water.`
      : `${sc ? sc.name + ": " : "Your settings: "}the plant takes in ${nf(m.intake)} MGD of seawater and makes ${nf(m.product ?? S.set.product)} MGD of drinking water for about ${nf(m.people / 1000)}k people. The brine leaves at ${nf(m.brineSal, 1)} ppt and, diluted, reaches the ocean at ${nf(m.dischargeSal, 1)} ppt${m.dischargeSal > 41.5 ? ", just under the limit" : ""}.${S.set.er ? "" : " Without energy recovery the pumps use " + nf(m.energy, 1) + " kWh for each cubic meter."}`;
    const pr = S.set.product;
    $("#story").innerHTML = `<div class="eyebrow">Clean water · Carlsbad, San Diego County</div>
      <h1>How does the Pacific become <em>drinking water?</em></h1>
      <p class="lead">The Claude "Bud" Lewis Carlsbad Desalination Plant pushes lagoon seawater through membranes at high pressure. About half comes out fresh; the other half carries the salt back to the ocean.</p>
      <p class="now" id="now">${now}</p>
      <div class="q"><h3>How much of the seawater becomes drinking water?</h3><p>Of the ${nf(m.intake)} MGD taken from the lagoon, ${nf((pr / m.intake) * 100)}% becomes drinking water. Most of the rest only dilutes the brine.</p>
        ${share([["Drinking water", "to the regional supply", pr, "#8ff0e0", nf(pr) + " MGD"], ["Brine", "from the membranes", m.brine, "#ff8a3d", nf(m.brine) + " MGD"], ["Backwash", "from the filters", m.backwash, "#8f88ff", nf(m.backwash, 1) + " MGD"], ["Dilution", "around the plant", m.dilution, "#f2d14b", nf(m.dilution) + " MGD"]])}</div>
      <div class="q"><h3>Where does the salt go?</h3><p>Nearly all of it goes back to the sea: ${nf(m.saltIn)} metric tons a day come in, and only ${nf(m.saltWater, 1)} tons stay in the drinking water.</p>
        ${share([["Back to the ocean", "in the diluted discharge", m.saltOut, "#ff6fae", nf(m.saltOut) + " t/day"], ["In the drinking water", "0.2 ppt, assumed", m.saltWater, "#8ff0e0", nf(m.saltWater, 1) + " t/day"]])}</div>
      <div class="q"><h3>What does it take in energy?</h3><p>The membranes need ${nf(m.pressure)} bar. ${S.set.er ? "Energy recovery hands back " + nf(m.reused * 100) + "% of the pressure energy, so the" : "With no energy recovery, the"} plant draws about ${nf(m.power, 1)} MW, ${nf(m.energy, 2)} kWh for each cubic meter.</p>
        ${share([["Membrane pumps", "pressure ÷ recovery, estimate", m.energy - 1.6, "#ffd24a", nf(m.energy - 1.6, 2) + " kWh/m³"], ["Everything else", "intake, filters, pumping out (assumed)", 1.6, "#8a9a9c", "1.60 kWh/m³"]])}</div>
      <div class="q"><h3>How close is it to the limit?</h3><p>The draft permit allows ${sq("lim")}42 ppt at the pond and ${sq("lim")}67 MGD of brine waste. Now: ${nf(m.dischargeSal, 1)} ppt and ${nf(m.waste, 1)} MGD. ${sq("meas")}The highest measured, July 2019 to July 2025, was 41.9 ppt.</p>
        ${share([["Sea salinity", "33.5 ppt documented", S.set.seaSal, "#2f8fb8", nf(S.set.seaSal, 1) + " ppt"], ["Added by the brine", "", Math.max(0, m.dischargeSal - S.set.seaSal), m.over.dischargeSal ? "#ff5a4d" : "#ff6fae", "+" + nf(m.dischargeSal - S.set.seaSal, 1) + " ppt"], ["Room to the limit", "", Math.max(0, 42 - m.dischargeSal), "#2a3a3c", nf(Math.max(0, 42 - m.dischargeSal), 1) + " ppt"]])}</div>`;
  }
  function calcSection() {
    const groups = [...new Set(CALC.ROWS.map((r) => r.group))];
    const KN = { set: "setting", sim: "simulated", assumed: "assumed", doc: "documented" };
    $("#calcIn").innerHTML = `<p>${sq("sim")}simulated or calculated · ${sq("doc")}documented · ${sq("meas")}measured · ${sq("lim")}permitted limit · ${sq("assumed")}assumed. Each formula is worked with the current numbers; the page's tests work every number out again from these formulas and compare it with the model.</p>` +
      groups.map((g) => `<h4>${g}</h4>` + CALC.ROWS.filter((r) => r.group === g).map((r) => `<details data-row="${r.id}"><summary>${sq(r.kind === "set" ? kindOf(r.id) : r.kind === "sim" ? "sim" : r.kind)}<span>${r.name}</span><b data-cv="${r.id}"></b></summary><div class="cd"><div>Kind: ${r.kind === "set" ? (kindOf(r.id) === "doc" ? "documented setting" : "assumed setting (you changed it)") : KN[r.kind]}${r.unit ? " · units: " + r.unit : ""}</div><div>${r.words}</div><code data-cw="${r.id}"></code>${r.src.length ? "<div>Sources: " + r.src.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.name}</a>${s.page ? " (" + s.page + ")" : ""}`).join("; ") + "</div>" : ""}${r.note ? `<div>Notes: ${r.note}</div>` : ""}</div></details>`).join("")).join("");
    updateCalc();
  }
  function updateCalc() {
    const m = S.m;
    for (const r of CALC.ROWS) {
      const b = $(`[data-cv="${r.id}"]`); if (!b) continue;
      const v = CALC.evalRow(r, m); b.textContent = r.id === "er" ? (S.set.er ? "On" : "Off") : fmtU(v, r.unit);
      $(`[data-cw="${r.id}"]`).textContent = `${r.id} = ${r.expr}\n     = ${CALC.worked(r, m, (x) => nf(x, Math.abs(x) < 10 ? 3 : 2).replace(/,/g, ""))}\n     = ${r.id === "er" ? (S.set.er ? "on" : "off") : fmtU(v, r.unit)}`;
    }
  }
  function places() {
    const cards = PARTS.filter((p) => p.id !== "barrier" && p.id !== "erd").map((p) => `<button data-sel="${p.id}" data-fly="1" style="--c:${p.color}"><span class="nt">${p.step ? String(p.step).padStart(2, "0") + " / " + p.stage.toUpperCase() : "LANDMARK"}</span><b>${p.name}</b><span>${(p.byDesign ? p.byDesign[S.design].about : p.about).split(/(?<=\.)\s/)[0]}</span></button>`);
    $("#places").innerHTML = cards.join("");
  }
  function docs() {
    $("#docs").innerHTML = `<p><b>Mapped.</b> The coastline, lagoon, discharge pond, jetties, the plant's boundary, the former power station's grounds and 25 building outlines (© OpenStreetMap contributors, ODbL), the measured ground heights (USGS 3DEP), the roads, footways and rail line (fetched from OpenStreetMap at build time), and the aerial (USDA NAIP, north-up, taken before the 2024 intake was built). The aerial lines up with the map within about 1 to 2 m at the jetty tips, a road junction and a building corner, so it is used as delivered.</p>
      <p><b>The landscape around.</b> Beyond the mapped site, a 7.2 × 6.4 km area comes from OpenStreetMap (© OpenStreetMap contributors, ODbL): the coastline and the rest of Agua Hedionda Lagoon, land use (neighborhoods, shops, parks, golf, woods, scrub, farms and the flower fields, beaches, wetlands), about 2,000 roads and the rail line, their bridges, and about 2,800 buildings. Ground heights come from the Terrarium elevation tiles (Mapzen / AWS Open Data, from USGS 3DEP and NED) on a 40 m grid. Building heights use OpenStreetMap's height or levels where a building has them (about a dozen do), and otherwise an estimate from its type and footprint: homes 3.4 m to the eaves for one story or 6 m for two, apartments 8.5 m, shops and offices 6.5 m, hotels 10 m, schools 5 m, garages 2.8 m. Homes and apartments get hipped clay-tile or shingle roofs 2 to 3 m high; shops, offices and schools get flat roofs. Trees are placed by land use and kept off roads, buildings and the beach. The bridge carrying Carlsbad Boulevard over the discharge channel is placed from OpenStreetMap's bridge ways; its deck, piers and parapets are illustrative.</p>
      <p><b>From public documents.</b> Which components there are and how the water moves between them, the design flows, the permit's limits, the 2024 intake, the reverse osmosis building's height, and the numbers of pressure vessels, membranes and energy recovery devices (San Diego Water Board, 2020; draft permit R9-2026-0007; San Diego County Water Authority; Pumps &amp; Systems; Coastal Commission, 2008).</p>
      <p><b>Approximate.</b> Where the intake screens, the intake pumps and the dilution pumps are, from the documents' descriptions and the 2020 schematic, which isn't to scale.</p>
      <p><b>Illustrative.</b> Equipment sizes, shapes and arrangement; pipe routes, which are drawn above the ground so they can be seen; the product water tanks; the heights of the other buildings, estimated from their shadows in the aerial (each estimate is in its panel); trees, reeds, boats, lamps and vehicles; the train, which follows the mapped tracks across the whole landscape but runs on the scene's own time, more often than a timetable would; the surf's foam lines; the water drawn over the sand bar the photo shows in the discharge channel; and the power, traffic, rail, data and payment lines. The chemical delivery line and its truck follow the plant's mapped service roads (OpenStreetMap); which roads the trucks really use is assumed.</p>
      <p><b>Simulated.</b> Every changing number comes from a small water, salt and energy balance with stated assumptions. Nothing here is live data from the plant. The draft permit was to be considered on December 9, 2026; check whether it was adopted before calling it a permit.</p>`;
  }
  function compareFig() {
    const W = E.east - E.west, Hh = E.south - E.north, ring = (r) => r.map((p) => p.join(",")).join(" ");
    // each outline: a wide invisible stroke to click, then the drawn one
    const cmpK = (tag, pts, name, col, sw) => `<g data-n="${name}"><${tag} class="k" points="${ring(pts)}"/><${tag} points="${ring(pts)}" fill="none" stroke="${col}" stroke-width="${sw}"/></g>`;
    $("#cmpFig").innerHTML = `<img alt="Aerial photo of the site, north up" src="${AERIAL}"><svg viewBox="${E.west} ${E.north} ${W} ${Hh}" preserveAspectRatio="none" id="cmpSvg" hidden>${SITE.buildings.map(([w, f]) => cmpK("polygon", f, PARTS.find((p) => p.way === w)?.name || `Building (OpenStreetMap way ${w})`, "#c6ff3d", 0.6)).join("")}${SITE.jetties.map((j) => cmpK("polygon", j, "Jetty (OpenStreetMap)", "#3fb6ff", 0.6)).join("")}${SITE.roads.map((r) => cmpK("polyline", r.pts, `${r.name || (r.cls === "service" ? "Service road" : "Road")}${r.bridge ? ", bridge" : ""} (OpenStreetMap way ${r.id})`, "#ff6fae", 0.5)).join("")}</svg>
      <figcaption>USDA NAIP aerial, north up, from USGS The National Map (public domain), exported in Web Mercator for exactly the model's extents: about 780 m west to east and 500 m north to south. Taken before the 2024 intake was built. <label><input type="checkbox" id="cmpOn"> Overlay the model's building outlines, jetties and roads</label> <b id="cmpN" role="status"></b></figcaption>`;
    // each outline on the overlay names itself when clicked
    $("#cmpSvg").addEventListener("click", (e) => { const k = e.target.closest("[data-n]"); for (const o of $$("#cmpSvg .on")) o.classList.remove("on"); if (k) k.classList.add("on"); $("#cmpN").textContent = k ? k.dataset.n : ""; });
  }

  // ================= selection =================
  const showStep = (step) => { const el = $("#stageSel"); if (el) el.value = (step && STAGES.find((s) => s.step === step)?.id) || ""; }; // the dropdown says which step shows
  function select(id, opt = {}) {
    if (id && !findPart(id) && !findFlow(id)) return;
    S.sel = id || null; if (id) onlyPanel("info");
    // a line picked while its pathway chip is off: switch to that line's pathway so it shows at full strength
    const fl = id && findFlow(id); if (fl && !PATH_FLOWS(S.pathway).includes(id)) { S.pathway = fl.paths[0] || "all"; updateLegend(); tagsDirty = true; }
    if (id) S.legAuto = false; info(); legendFold(); fitInfo();
    showStep(S.sel && findPart(S.sel)?.step);
    for (const b of $$("[data-sel]")) b.classList.toggle("on", b.dataset.sel === S.sel || (S.sel && findPart(S.sel)?.step && STAGES.find((s) => s.id === b.dataset.sel)?.step === findPart(S.sel).step && b.closest("#stages,.fc,.fcb")));
    for (const t of tagEls) t.el.classList.toggle("on", t.p.id === S.sel);
    map2d.show();
    if (opt.fly && S.sel) { const p = findPart(S.sel), f = findFlow(S.sel); const pose = p ? p.view : f ? findPart(f.from).view : null; if (pose && S.view === "3d") fly(pose); if (S.view === "2d" && p) map2d.center(p.at); }
    if (opt.fly && S.sel === "ro") setCut(true);
    changed("sel");
  }

  // ================= the 2D map =================
  const map2d = (() => {
    const box = $("#map2d"), W = E.east - E.west, Hh = E.south - E.north, ring = (r) => r.map((p) => p.join(",")).join(" ");
    let svg, vb = { x: E.west, y: E.north, w: W };
    const marker = (f) => `<marker id="tip-${f.id}" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L6 3L0 6z" fill="${f.color}" stroke="#06151c" stroke-width=".5"/></marker>`;
    function arrows(f) {
      const pts = f.pts, out = [], every = 24; let carry = every / 2;
      for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = carry; for (; d < l - 1; d += every) { const t = d / l, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; out.push(`<path d="M${(x - ux).toFixed(1)} ${(z - uz).toFixed(1)}L${x.toFixed(1)} ${z.toFixed(1)}" marker-end="url(#tip-${f.id})" stroke="none"/>`); } carry = Math.max(1, d - l); }
      return out.join("");
    }
    // name tags: placed from each part's tag point, nudged so they clear each other and the lines
    // labels are drawn in screen pixels (scaled by k, map units per pixel) so they stay 13.5 px at every zoom
    let k0 = 1;
    function names() {
      const k = k0, placed = [], out = [], lines = [];
      for (const f of FLOWS) for (let i = 1; i < f.pts.length; i++) for (let t = 0; t <= 1; t += 0.2) lines.push([lerp(f.pts[i - 1][0], f.pts[i][0], t), lerp(f.pts[i - 1][1], f.pts[i][1], t)]);
      for (const p of PARTS) {
        const wp = p.name.length * 7.6 + 16, hp = 22, w = wp * k, h = hp * k, [x, z] = p.at;
        let best = null;
        for (const [dx0, dz0] of [[0, -26], [0, 26], [46, -18], [-46, -18], [46, 18], [-46, 18], [0, -46], [0, 46], [74, 0], [-74, 0], [0, -68], [86, -36], [-86, -36]]) {
          const dx = dx0 * k, dz = dz0 * k, cx = x + dx, cz = z + dz, r = [cx - w / 2, cz - h / 2, cx + w / 2, cz + h / 2];
          if (r[0] < E.west + 1 || r[2] > E.east - 1 || r[1] < E.north + 1 || r[3] > E.south - 1) continue;
          const hit = placed.some((q) => r[0] < q[2] + 1 && r[2] > q[0] - 1 && r[1] < q[3] + 1 && r[3] > q[1] - 1);
          const ln = lines.filter((l) => l[0] > r[0] && l[0] < r[2] && l[1] > r[1] && l[1] < r[3]).length;
          const score = (hit ? 100 : 0) + ln * 3 + Math.hypot(dx0, dz0) * 0.04;
          if (!best || score < best[0]) best = [score, cx, cz, r];
        }
        placed.push(best[3]);
        const cx = best[1].toFixed(1), cz = best[2].toFixed(1);
        out.push(`<g class="nm" data-sel="${p.id}" role="button" tabindex="0" aria-label="${p.name}" style="--c:${p.color}"><path d="M${x} ${z}L${cx} ${cz}" stroke="${p.color}"/><g class="lb" data-at="${cx} ${cz}" transform="translate(${cx} ${cz}) scale(${k})"><rect x="${-wp / 2}" y="${-hp / 2}" width="${wp}" height="${hp}" rx="6" stroke="${p.color}"/><text y="4.6" text-anchor="middle">${p.name}</text></g></g>`);
      }
      return out.join("");
    }
    let labels = [];
    const kNow = () => Math.max(vb.w / (box.clientWidth || 1), (vb.w * Hh / W) / (box.clientHeight || 1));
    function build() {
      k0 = Math.max(W / (box.clientWidth || 1), Hh / (box.clientHeight || 1));
      const fps = PARTS.filter((p) => p.way).map((p) => `<polygon class="fp" data-sel="${p.id}" points="${ring(SITE.buildings.find((b) => b[0] === p.way)[1])}"/>`).join("");
      box.innerHTML = `<svg viewBox="${E.west} ${E.north} ${W} ${Hh}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Map of the plant from above, north up">
        <defs>${FLOWS.map(marker).join("")}</defs>
        <image href="${AERIAL}" x="${E.west}" y="${E.north}" width="${W}" height="${Hh}" preserveAspectRatio="none" opacity=".92"/>
        <rect x="${E.west}" y="${E.north}" width="${W}" height="${Hh}" fill="#04161a" opacity=".28"/>
        <g class="bd" role="button" tabindex="0" aria-label="Plant boundary"><polygon class="grab" points="${ring(SITE.boundary)}"/><polygon points="${ring(SITE.boundary)}" fill="none" stroke="#c6ff3d" stroke-width=".45" stroke-dasharray="2 1.5" opacity=".8"/></g>
        ${fps}
        ${FLOWS.map((f) => `<g class="fl" data-sel="${f.id}" role="button" tabindex="0" aria-label="${f.name}"><polyline class="grab" points="${ring(f.pts)}"/><polyline class="under" points="${ring(f.pts)}"/><polyline class="ln" points="${ring(f.pts)}" stroke="${f.color}"/><polyline class="mv" points="${ring(f.pts)}"/>${arrows(f)}</g>`).join("")}
        ${names()}</svg>
        <div class="mt"><span class="north g" aria-label="North is up"><svg viewBox="0 0 12 16"><path d="M6 1l4.5 13L6 11l-4.5 3z"/></svg>N</span><span class="scale g"><i id="sBar"></i><b id="sTxt">50 m</b></span><button class="btn" data-mz=".7" aria-label="Zoom in">+</button><button class="btn" data-mz="1.43" aria-label="Zoom out">−</button><button class="btn" data-mz="0">Reset map</button></div>
        <div class="credit">© OpenStreetMap contributors · USGS 3DEP · USDA NAIP</div><div class="mnote g" role="status" hidden></div>`;
      svg = box.querySelector("svg"); labels = [...svg.querySelectorAll(".lb")];
      let drag = null;
      svg.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, m: false, id: e.pointerId }; });
      svg.addEventListener("pointermove", (e) => { if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.m && Math.hypot(dx, dy) < 5) return; if (!drag.m) { drag.m = true; svg.setPointerCapture(e.pointerId); } const s = svg.getScreenCTM().a; vb.x -= dx / s; vb.y -= dy / s; drag.x = e.clientX; drag.y = e.clientY; apply(); });
      // the dashed plant boundary isn't a part: clicking it shows a short note and frames the plant
      const note = box.querySelector(".mnote"); let noteT = 0;
      const boundary = () => { select(null); note.textContent = "Plant boundary (OpenStreetMap): the desalination plant's grounds, beside the former Encina power station."; note.hidden = false; clearTimeout(noteT); noteT = setTimeout(() => { note.hidden = true; }, 5000); const xs = SITE.boundary.map((p) => p[0]), zs = SITE.boundary.map((p) => p[1]), w = (Math.max(...xs) - Math.min(...xs)) * 1.25; vb = { x: (Math.max(...xs) + Math.min(...xs)) / 2 - w / 2, y: (Math.max(...zs) + Math.min(...zs)) / 2 - w * Hh / W / 2, w }; apply(); };
      svg.addEventListener("pointerup", (e) => { const d = drag; drag = null; if (d && !d.m) { const g = e.target.closest("[data-sel]"); if (!g && e.target.closest(".bd")) return boundary(); note.hidden = true; select(g ? g.dataset.sel : null); } });
      svg.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { const g = e.target.closest("[data-sel]"); if (g) { e.preventDefault(); select(g.dataset.sel); } else if (e.target.closest(".bd")) { e.preventDefault(); boundary(); } } });
      svg.addEventListener("wheel", (e) => { e.preventDefault(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); zoom(Math.exp(e.deltaY * 0.0012), p.x, p.y); }, { passive: false });
      box.querySelector(".mt").addEventListener("click", (e) => { const b = e.target.closest("[data-mz]"); if (!b) return; const k = +b.dataset.mz; if (!k) { vb = { x: E.west, y: E.north, w: W }; apply(); } else zoom(k); });
      show(); apply();
      addEventListener("resize", () => { if (S.view === "2d") apply(); });
    }
    function apply() { vb.w = clamp(vb.w, 60, W); const h = vb.w * Hh / W; vb.x = clamp(vb.x, E.west, E.east - vb.w); vb.y = clamp(vb.y, E.north, E.south - h); svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${h}`);
      const k = kNow(); for (const l of labels) l.setAttribute("transform", `translate(${l.dataset.at}) scale(${k})`);
      // scale bar: the longest round length under 130 px
      const mPx = 1 / (k * M), len = [10, 20, 50, 100, 200].reverse().find((m) => m * mPx <= 130) || 10;
      $("#sBar").style.width = len * mPx + "px"; $("#sTxt").textContent = len + " m";
    }
    function zoom(k, x = vb.x + vb.w / 2, y = vb.y + vb.w * Hh / W / 2) { const w = clamp(vb.w * k, 60, W), r = w / vb.w; vb.x = x - (x - vb.x) * r; vb.y = y - (y - vb.y) * r; vb.w = w; apply(); }
    function center(at) { const w = Math.min(vb.w, 240), h = w * Hh / W; vb = { x: at[0] - w / 2, y: at[1] - h / 2, w }; apply(); }
    function show() {
      if (!svg) return;
      const on = PATH_FLOWS(S.pathway), sel = S.sel, p = findPart(sel), linked = p ? [...(p.in || []), ...(p.out || [])] : null;
      for (const g of svg.querySelectorAll(".fl")) { g.classList.toggle("on", g.dataset.sel === sel); g.classList.toggle("faded", !on.includes(g.dataset.sel) || (!!linked && linked.length > 0 && !linked.includes(g.dataset.sel))); g.style.display = S.tech ? "" : "none"; }
      for (const g of svg.querySelectorAll(".nm, .fp")) g.classList.toggle("on", g.dataset.sel === sel);
      for (const g of svg.querySelectorAll(".nm")) { const c = findPart(g.dataset.sel).color; g.querySelector("rect").style.fill = g.dataset.sel === sel ? c : ""; }
      box.classList.toggle("still", S.flowsPaused);
    }
    return { build, show, center, get svg() { return svg; } };
  })();

  // ================= the 3D scene =================
  let g = null, nav = null, view = null, tagEls = [], meshes = [], flowB = null, bbs = null, G = null, site = null, wide = null, ext2 = null, flowList = [];
  const cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0 }, FOV = 0.78; let zoomK = 1;
  const camLook = [0, 0, 0], eye = [0, 0, 0];
  let lift = 0, liftT = 0, flowT = 0, revealT = 0, simT = 0, last = 0, hover = null, menuOpen = false;
  const L = { sun: new Float32Array(4), sunCol: new Float32Array(4), skyTop: new Float32Array(4), skyHor: new Float32Array(4), gnd: new Float32Array(4), fog: new Float32Array(4), moon: new Float32Array(4), desat: 0, stars: 0, night: 0, lamps: 0, wind: 3, cloud: 0.25 };
  const extra = { lift: 0, aerial: 1, sel: new Float32Array(4) };
  // Placing the aerial: the photo (USDA NAIP, north-up, 2048 x 1313 px, re-encoded as WebP) was exported for exactly the map's
  // extents (x -262..128, z -125..125 map units of 2 m, equirectangular about 33.1388 N, 117.33695 W), so its corners sit on the
  // extents' corners with no rotation, scale or shift. Checked by drawing the OpenStreetMap jetties, Carlsbad Boulevard, the plant's
  // boundary and building outlines over it: the residual is about 1 m at the jetty tips and at the Boulevard / service road
  // junction (-75, 60), and 1 to 2 m at the product water building's ground corner (120, 50), where roof lean adds to it.
  const ext = new Float32Array([E.west * M, E.north * M, 1 / ((E.east - E.west) * M), 1 / ((E.south - E.north) * M)]);
  function setPose(p) { cam.x = p[0]; cam.y = p[1]; cam.z = p[2]; const dx = p[3] - p[0], dy = p[4] - p[1], dz = p[5] - p[2]; cam.yaw = Math.atan2(dx, -dz); cam.pitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -1.5, 1.5); }
  // ground or water height anywhere (meters): the site's detailed ground, else the landscape around it
  const groundAt = (x, z) => (wide ? wide.ground(x, z) : G ? Math.max(G.top(x / M, z / M), 0.15) : 0.15);
  function limit(c) { c.x = clamp(c.x, -2600, 2600); c.z = clamp(c.z, -2600, 2600); c.y = clamp(c.y, groundAt(c.x, c.z) + 1.6, 1600); }
  // ---- light from the time of day: the sun's path on December 17 at 33.14° N; the moon; lamps after dusk
  const LAT = 33.14 * Math.PI / 180, DEC = -23.3 * Math.PI / 180;
  const mix3 = (o, a, b, t) => { o[0] = lerp(a[0], b[0], t); o[1] = lerp(a[1], b[1], t); o[2] = lerp(a[2], b[2], t); };
  const PRE = { day: { top: [0.2, 0.42, 0.7], hor: [0.7, 0.8, 0.86], gnd: [0.42, 0.4, 0.34], sun: [1, 0.95, 0.88], fog: [0.74, 0.79, 0.82] }, dusk: { top: [0.22, 0.3, 0.48], hor: [1, 0.66, 0.42], gnd: [0.36, 0.29, 0.24], sun: [1, 0.7, 0.42], fog: [0.72, 0.56, 0.46] }, night: { top: [0.015, 0.035, 0.085], hor: [0.1, 0.15, 0.23], gnd: [0.19, 0.21, 0.22], sun: [0.5, 0.6, 0.9], fog: [0.07, 0.1, 0.15] } };
  function lightAt(hour) {
    const H = (hour - 11.88) * 15 * Math.PI / 180;
    const el = Math.asin(Math.sin(LAT) * Math.sin(DEC) + Math.cos(LAT) * Math.cos(DEC) * Math.cos(H));
    const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(LAT) - Math.tan(DEC) * Math.cos(LAT)) + Math.PI;
    const ce = Math.cos(el); L.sun[0] = Math.sin(az) * ce; L.sun[1] = Math.sin(el); L.sun[2] = -Math.cos(az) * ce;
    const e = el * 180 / Math.PI, day = clamp((e + 1.5) / 9, 0, 1), dusk = clamp(1 - Math.abs(e - 2) / 8, 0, 1), night = clamp((-e - 1) / 8, 0, 1);
    const a = PRE.day, d = PRE.dusk, n = PRE.night, t1 = [0, 0, 0], t2 = [0, 0, 0];
    const blend = (k, out) => { mix3(t1, n[k], a[k], day); mix3(t2, t1, d[k], dusk * 0.85); out[0] = t2[0]; out[1] = t2[1]; out[2] = t2[2]; };
    blend("top", L.skyTop); blend("hor", L.skyHor); blend("gnd", L.gnd); blend("sun", L.sunCol); blend("fog", L.fog);
    L.sun[3] = clamp((e + 0.5) / 4, 0, 1) * (1 - S.cloud * 0.55) * 1.15;
    L.sunCol[3] = lerp(2.7, 1.1, day); // ambient strength (the ground takes back some at night in the shader, so walls don't glow)
    // haze: light at midday so the landscape keeps its color for a few kilometers, thicker at dusk and at night
    L.fog[3] = 0.00016 + (1 - day) * 0.00012 + S.cloud * 0.00016 + night * 0.0001;
    L.moon[0] = 0.45; L.moon[1] = 0.62; L.moon[2] = 0.64; L.moon[3] = night * (1 - S.cloud * 0.6);
    L.night = night; L.stars = night * (1 - S.cloud); L.desat = lerp(0.05, 0.38, night); L.lamps = clamp((4 - e) / 6, 0, 1); L.wind = S.wind; L.cloud = S.cloud;
  }
  // ---- picking: lines first (on screen), then parts (a ray against their boxes)
  const tmp3 = [0, 0, 0];
  function pick(px, py) {
    if (!view) return null;
    const W = g.W / devicePixelRatio, H = g.H / devicePixelRatio;
    // every drawn line can be picked: full-strength ones within 12 px, faded ones (off the pathway, stopped, unlinked) within 8 px
    let best = null, bd = 1e9;
    if (S.tech) for (const f of flowList) {
      const reach = f.p.alpha >= 0.4 ? 12 : 8, pen = f.p.alpha >= 0.4 ? 0 : 4;
      for (const q of f.tr.P) { GPU.project(view.vp, q[0], q[1], q[2], W, H, tmp3); if (tmp3[2] <= 0) continue; const d = Math.hypot(tmp3[0] - px, tmp3[1] - py); if (d < reach && d + pen < bd) { bd = d + pen; best = f.id; } }
    }
    if (best) return best;
    // ray
    const ndx = (px / W) * 2 - 1, ndy = 1 - (py / H) * 2, d = view.data;
    const dir = [d[24] + d[16] * ndx + d[20] * ndy, d[25] + d[17] * ndx + d[21] * ndy, d[26] + d[18] * ndx + d[22] * ndy];
    let bt = 1e9, land = null, lt = 1e9;
    for (const p of PARTS) {
      const [x, z, hx, hz] = p.pick, y0 = (G.top(x, z)) - 1, y1 = y0 + (p.way ? 22 : 10);
      const b0 = [(x - hx) * M, y0, (z - hz) * M], b1 = [(x + hx) * M, y1, (z + hz) * M];
      let t0 = 0, t1 = 1e9;
      for (let k = 0; k < 3; k++) { const o = eye[k], dd = dir[k] || 1e-9, a = (b0[k] - o) / dd, b = (b1[k] - o) / dd; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); }
      if (t0 > t1) continue;
      if (p.step || p.id === "substation") { if (t0 < bt) { bt = t0; best = p.id; } } else if (t0 < lt) { lt = t0; land = p.id; }
    }
    return best || land;
  }
  // ---- name tags over the 3D model, kept clear of each other and of the lines
  function makeTags() {
    const box = $("#tags"); box.innerHTML = "";
    tagEls = PARTS.map((p) => { const el = document.createElement("div"); el.className = "tag"; el.style.setProperty("--c", p.color); el.innerHTML = `${p.name}<i></i>${GAUGE_OF[p.id] ? '<span class="gg"><b></b><s></s></span>' : ""}`; el.dataset.sel = p.id; box.appendChild(el); el.hidden = true; return { p, el, leg: el.querySelector("i"), x: -1, y: -1, ax: -1, ay: -1, w: 0, vis: false }; });
    box.addEventListener("click", (e) => { const t = e.target.closest(".tag"); if (t) { e.stopPropagation(); select(t.dataset.sel); } }); // not on to the page's own click handler, which would close it again
  }
  const placed = new Float32Array(PARTS.length * 4), legs = new Float32Array(PARTS.length * 4), linePts = new Float32Array(4000), lastVP = new Float32Array(16);
  let tagsDirty = true, obstN = 0, obstAge = 99, obst = new Float32Array(48);
  const MINOR = { barrier: 1, erd: 1, dilutionPumps: 1, pond: 1 };
  const CAND = [[0, -34], [0, -52], [0, -70], [-1, -40], [1, -40], [0, -88], [-1, -62], [1, -62], [0, -106], [-1, -84], [1, -84], [0, 30]];
  function obstacles() {
    const sr = $("#scene").getBoundingClientRect(); obstN = 0;
    obst[obstN++] = sr.width - 110; obst[obstN++] = 0; obst[obstN++] = sr.width; obst[obstN++] = 70;
    obst[obstN++] = sr.width - 110; obst[obstN++] = sr.height - 110; obst[obstN++] = sr.width; obst[obstN++] = sr.height;
    for (const el of $$(".badge, .tb, #stages, .rb, #legend, #bl > *, #menu, #controls.onscene")) {
      if (el.hidden || el.offsetParent === null) continue; const r = el.getBoundingClientRect(); if (!r.width || obstN > 44) continue;
      obst[obstN++] = r.left - sr.left - 4; obst[obstN++] = r.top - sr.top - 4; obst[obstN++] = r.right - sr.left + 4; obst[obstN++] = r.bottom - sr.top + 4;
    }
  }
  function placeOne(t, W, H, show, nl, n) {
    const p = t.p, gy = G.top(p.tag[0], p.tag[1]) + p.tag[2];
    GPU.project(view.vp, p.tag[0] * M, gy, p.tag[1] * M, W, H, tmp3);
    const dist = Math.hypot(p.tag[0] * M - eye[0], gy - eye[1], p.tag[1] * M - eye[2]), sel = p.id === S.sel;
    let ok = show && tmp3[2] > 0 && tmp3[0] > 0 && tmp3[0] < W && tmp3[1] > 0 && tmp3[1] < H && !(p.id === "erd" && lift < 0.5);
    if (ok && touring) ok = p.id === tourStage;
    else if (ok && !sel) ok = p.step ? !(MINOR[p.id] && dist > 520) : p.id === "lagoon" || p.id === "ocean" || (dist < 650 && !(S.sel && findPart(S.sel)?.step));
    // a tag whose anchor is under a panel or the caption stays hidden, so no leader line runs through text
    if (ok && !sel) for (let j = 8; j < obstN; j += 4) if (tmp3[0] > obst[j] && tmp3[0] < obst[j + 2] && tmp3[1] > obst[j + 1] && tmp3[1] < obst[j + 3]) { ok = false; break; }
    if (!ok) { if (t.vis) { t.el.hidden = true; t.vis = false; } return n; }
    if (!t.w) { t.el.hidden = false; t.w = t.el.offsetWidth || p.name.length * 7.5 + 18; t.h = t.el.offsetHeight || 24; t.el.hidden = true; }
    const w = t.w, h = t.h, ax = tmp3[0], ay = tmp3[1];
    let best = 1e9, bx = 0, by = 0;
    for (let c = 0; c < CAND.length; c++) {
      const x = ax + CAND[c][0] * (w / 2 + 10), y = ay + CAND[c][1], x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2;
      let s = Math.abs(CAND[c][1]) * 0.25 + Math.abs(CAND[c][0]) * 6;
      if (x0 < 4 || x1 > W - 4 || y0 < 4 || y1 > H - 4) s += 1000;
      for (let j = 0; j < obstN; j += 4) if (x1 > obst[j] && x0 < obst[j + 2] && y1 > obst[j + 1] && y0 < obst[j + 3]) s += 1000;
      for (let j = 0; j < n; j++) {
        const o = j * 4; if (Math.abs(placed[o] - x) < (placed[o + 2] + w) / 2 + 14 && Math.abs(placed[o + 1] - y) < (placed[o + 3] + h) / 2 + 12) s += 1000;
        for (let q = 1; q < 6; q++) { const u = q / 6, lx = lerp(legs[o], legs[o + 2], u), ly = lerp(legs[o + 1], legs[o + 3], u); if (lx > x0 - 3 && lx < x1 + 3 && ly > y0 - 3 && ly < y1 + 3) { s += 300; break; } }
        for (let q = 1; q < 6; q++) { const u = q / 6, lx = lerp(ax, x, u), ly = lerp(ay, y, u); if (Math.abs(placed[o] - lx) < placed[o + 2] / 2 + 3 && Math.abs(placed[o + 1] - ly) < placed[o + 3] / 2 + 3) { s += 300; break; } }
      }
      for (let q = 1; q < 5; q++) { const u = q / 5, lx = lerp(ax, x, u), ly = lerp(ay, y, u); for (let j = 0; j < obstN; j += 4) if (lx > obst[j] && lx < obst[j + 2] && ly > obst[j + 1] && ly < obst[j + 3]) { s += 300; q = 9; break; } }
      if (s >= best) continue;
      for (let j = 0; j < nl; j += 2) if (linePts[j] > x0 - 2 && linePts[j] < x1 + 2 && linePts[j + 1] > y0 - 2 && linePts[j + 1] < y1 + 2) s += 5;
      if (s < best) { best = s; bx = x; by = y; }
    }
    if (best >= 1000 && !sel) { if (t.vis) { t.el.hidden = true; t.vis = false; } return n; }
    placed[n * 4] = bx; placed[n * 4 + 1] = by; placed[n * 4 + 2] = w; placed[n * 4 + 3] = h; legs[n * 4] = ax; legs[n * 4 + 1] = ay; legs[n * 4 + 2] = bx; legs[n * 4 + 3] = by; n++;
    if (!t.vis) { t.el.hidden = false; t.vis = true; }
    if (Math.abs(t.x - bx) > 0.4 || Math.abs(t.y - by) > 0.4 || Math.abs(t.ax - ax) > 0.4 || Math.abs(t.ay - ay) > 0.4) {
      t.x = bx; t.y = by; t.ax = ax; t.ay = ay; t.el.style.transform = `translate(${(bx - w / 2) | 0}px,${(by - h / 2) | 0}px)`;
      const below = ay > by, ex = ax - bx, ey = below ? ay - (by + h / 2) : (by - h / 2) - ay, len = Math.max(0, Math.hypot(ex, ey) - 2);
      t.leg.style.top = below ? "100%" : "0"; t.leg.style.height = len + "px";
      t.leg.style.transform = below ? `rotate(${-Math.atan2(ex, ey)}rad)` : `translateY(-100%) rotate(${Math.atan2(ex, ey)}rad)`;
      t.leg.style.transformOrigin = below ? "50% 0" : "50% 100%";
    }
    return n;
  }
  function placeTags(force) {
    if (!view) return;
    let same = !force && !tagsDirty; for (let i = 0; i < 16 && same; i++) if (Math.abs(lastVP[i] - view.vp[i]) > 1e-6) same = false;
    if (same) return; lastVP.set(view.vp); tagsDirty = false;
    if (++obstAge > 30 || force) { obstAge = 0; obstacles(); }
    const W = g.W / devicePixelRatio, H = g.H / devicePixelRatio, show = S.tech && S.view === "3d";
    let nl = 0;
    if (show) for (const f of flowList) { if (f.p.alpha < 0.5) continue; const P = f.tr.P; for (let i = 0; i < P.length && nl < 3996; i += 2) { GPU.project(view.vp, P[i][0], P[i][1], P[i][2], W, H, tmp3); if (tmp3[2] > 0) { linePts[nl++] = tmp3[0]; linePts[nl++] = tmp3[1]; } } }
    let n = 0;
    for (const t of tagEls) if (t.p.id === S.sel) n = placeOne(t, W, H, show, nl, n);
    for (const t of tagEls) if (t.p.id !== S.sel) n = placeOne(t, W, H, show, nl, n);
  }
  // ---- vehicles: cars on Carlsbad Boulevard, a delivery truck, trains; written into a preallocated buffer each frame
  const VMAX = 200, vBuf = new Float32Array(VMAX * 2 * 36 * 7), vU = new Uint32Array(vBuf.buffer); let vN = 0, vGPU = null;
  const CARCOL = [0xffd8d8d8, 0xff2a2a2e, 0xff8a1f1f, 0xff2f4f8a, 0xffb8b8b8, 0xff3a5a3a, 0xff6a6a6a].map((c) => c >>> 0);
  const FN = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]];
  function vbox(x, y, z, hx, h, hz, ca, sa, col) {
    const px = (dx, dz) => x + dx * ca - dz * sa, pz = (dx, dz) => z + dx * sa + dz * ca;
    const C = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
    const put = (X, Y, Z, nx, ny, nz) => { const o = vN; vBuf[o] = X; vBuf[o + 1] = Y; vBuf[o + 2] = Z; vBuf[o + 3] = nx; vBuf[o + 4] = ny; vBuf[o + 5] = nz; vU[o + 6] = col; vN += 7; };
    for (let i = 0; i < 4; i++) {
      const a = C[i], b = C[(i + 1) % 4], n = FN[i], nx = n[0] * ca - n[2] * sa, nz = n[0] * sa + n[2] * ca;
      const ax = px(a[0], a[1]), az = pz(a[0], a[1]), bx = px(b[0], b[1]), bz = pz(b[0], b[1]);
      put(ax, y, az, nx, 0, nz); put(bx, y, bz, nx, 0, nz); put(bx, y + h, bz, nx, 0, nz); put(ax, y, az, nx, 0, nz); put(bx, y + h, bz, nx, 0, nz); put(ax, y + h, az, nx, 0, nz);
    }
    const t = (i) => [px(C[i][0], C[i][1]), pz(C[i][0], C[i][1])]; const t0 = t(0), t1 = t(1), t2 = t(2), t3 = t(3);
    put(t0[0], y + h, t0[1], 0, 1, 0); put(t1[0], y + h, t1[1], 0, 1, 0); put(t2[0], y + h, t2[1], 0, 1, 0); put(t0[0], y + h, t0[1], 0, 1, 0); put(t2[0], y + h, t2[1], 0, 1, 0); put(t3[0], y + h, t3[1], 0, 1, 0);
  }
  const q5 = [0, 0, 0, 0, 0];
  let glowN = 0, glowStatic = 0;
  function glow(x, y, z, r, cr, cg, cb, k, seed) { const o = glowN * 12, b = bbData; b[o] = x; b[o + 1] = y; b[o + 2] = z; b[o + 3] = r; b[o + 4] = cr; b[o + 5] = cg; b[o + 6] = cb; b[o + 7] = 0; b[o + 8] = seed; b[o + 9] = k; b[o + 10] = 0; b[o + 11] = 0; glowN++; }
  let bbData = null, BB_GLOW_MAX = 0;
  function vehicles(t) {
    vN = 0; glowN = glowStatic;
    const m = S.m, lamps = L.lamps;
    // each direction on its own mapped carriageway, the slower third in its right-hand lane
    for (let dir = 0; dir < 2; dir++) {
      const len = site.lanes[dir][0].len, sp = 14 + dir, per = clamp(Math.round(m.traffic / 70 * len / 520), 3, 60);
      for (let i = 0; i < per; i++) {
        const slow = i % 3 === 0, tr = site.lanes[dir][slow ? 1 : 0];
        WORLD.along(tr, ((i / per) * tr.len + t * sp * (slow ? 0.92 : 1) + dir * 37) % tr.len, q5); const ca = q5[3], sa = q5[4];
        const col = CARCOL[(i * 5 + dir * 3) % CARCOL.length], big = i % 11 === 5;
        vbox(q5[0], q5[1] - 0.05, q5[2], big ? 5.5 : 2.3, big ? 3.2 : 0.9, big ? 1.25 : 0.95, ca, sa, col);
        if (!big) vbox(q5[0] - ca * 0.3, q5[1] + 0.85, q5[2] - sa * 0.3, 1.2, 0.6, 0.85, ca, sa, 0xff303438);
        if (lamps > 0.05 && glowN < BB_GLOW_MAX - 2) { glow(q5[0] + ca * 2.4, q5[1] + 0.7, q5[2] + sa * 2.4, 1.6, 1, 0.95, 0.8, 0.8, i); glow(q5[0] - ca * 2.4, q5[1] + 0.7, q5[2] - sa * 2.4, 1.0, 1, 0.15, 0.1, 0.7, i + 50); }
      }
    }
    // delivery truck on the service roads
    if (m.trucks > 0) { const tr = site.traces.deliv, s = (t * 9) % (tr.len * 2), d = s < tr.len ? s : tr.len * 2 - s; WORLD.along(tr, d, q5); const sg = s < tr.len ? 1 : -1; const gy = G.top(q5[0] / M, q5[2] / M) + 0.6; vbox(q5[0], gy, q5[2], 4.2, 3, 1.25, q5[3] * sg, q5[4] * sg, 0xffe8e8e0); vbox(q5[0] + q5[3] * sg * 5.2, gy, q5[2] + q5[4] * sg * 5.2, 1.1, 2.6, 1.2, q5[3] * sg, q5[4] * sg, 0xff2f6fa8); }
    trainRun(clamp(t - trainT, 0, 0.1), m.trains, lamps); trainT = t;
    g.device.queue.writeBuffer(vGPU.buf, 0, vBuf, 0, vN);
    vGPU.count = vN / 7;
  }
  // The train crosses the whole landscape, edge to edge, on the mapped main tracks: south on the west track, then north on the
  // east one, as US double track usually runs. It moves by the scene's time, so it runs while the clock is paused too. After each
  // run it waits a while, longer when the model has fewer trains an hour. A locomotive at the front and a cab car at the back.
  // TRAIN.near is the camera's distance to the closest car this frame and TRAIN.loco to the locomotive (Infinity when off the map), and TRAIN.seen whether any car is on screen, for its sound
  const COACH = 26, COACHES = 6, TRAIN = { dir: 0, head: 2500, wait: 0, near: Infinity, loco: Infinity, seen: false, at: -1 }, qS = [0, 0, 0], qA = [0, 0, 0, 0, 0], qB = [0, 0, 0, 0, 0]; let trainT = 0;
  function trainRun(dt, perHour, lamps) {
    TRAIN.near = TRAIN.loco = Infinity; TRAIN.seen = false; TRAIN.at = trainT;
    const tr = site.rail && site.rail[TRAIN.dir]; if (!tr) return;
    if (TRAIN.wait > 0) { TRAIN.wait -= dt * perHour / 3; return; }
    TRAIN.head += dt * 36; // 80 mph, where the limit is 90
    if (TRAIN.head - COACH * COACHES > tr.len) { TRAIN.dir = 1 - TRAIN.dir; TRAIN.head = 0; TRAIN.wait = 12; return; }
    for (let k = 0; k < COACHES; k++) {
      const c = TRAIN.head - COACH * (k + 0.5); if (c < 9 || c > tr.len - 9) continue; // beyond the edge
      // each car stands on its two ends, so it turns smoothly through the curves; the traces run north to south
      WORLD.along(tr, TRAIN.dir ? tr.len - c - 9 : c + 9, qA); WORLD.along(tr, TRAIN.dir ? tr.len - c + 9 : c - 9, qB);
      const dx = qA[0] - qB[0], dz = qA[2] - qB[2], l = Math.hypot(dx, dz) || 1, ca = dx / l, sa = dz / l, x = (qA[0] + qB[0]) / 2, y = (qA[1] + qB[1]) / 2, z = (qA[2] + qB[2]) / 2;
      const dc = Math.hypot(cam.x - x, cam.y - y, cam.z - z); TRAIN.near = Math.min(TRAIN.near, dc); if (k === 0) TRAIN.loco = dc;
      if (!TRAIN.seen && view) { GPU.project(view.vp, x, y + 2, z, 1, 1, qS); TRAIN.seen = qS[2] > 0 && qS[0] > -0.03 && qS[0] < 1.03 && qS[1] > -0.03 && qS[1] < 1.03; }
      const loco = k === 0, end = loco || k === COACHES - 1;
      vbox(x, y, z, 12, 0.9, 1.1, ca, sa, 0xff2c2c2e); // wheels and underframe
      vbox(x, y + 0.9, z, 12.6, loco ? 3.4 : 3.7, 1.55, ca, sa, end ? 0xffa85a24 : 0xffc6c2bc);
      if (!loco) vbox(x, y + 2.5, z, 11.6, 0.9, 1.6, ca, sa, 0x02a0d9ff); // windows, lit after dusk
      if (loco && glowN < BB_GLOW_MAX) glow(x + ca * 12.9, y + 2.6, z + sa * 12.9, 3, 1, 0.95, 0.8, 0.35 + 0.65 * lamps, 3);
    }
  }
  // ---- gauges on the parts: how hard each is working, a marker at any limit
  const GAUGE_OF = {};
  const GAUGES = [
    ["intake", () => S.m.intake / 330, 299 / 330], ["pumps", () => S.m.plantIntake / 140, 127 / 140], ["pretreat", () => S.m.feed / 140, 1], ["ro", () => S.m.pressure / 80, 1],
    ["product", () => S.set.product / 66, 60 / 66], ["pond", () => clamp((S.m.dischargeSal - 33.5) / 12.5, 0, 1), (42 - 33.5) / 12.5], ["outfall", () => S.m.discharge / 300, 1],
  ];
  for (const g0 of GAUGES) GAUGE_OF[g0[0]] = g0;
  function tagGauges() {
    for (const t of tagEls) { const gg = GAUGE_OF[t.p.id]; if (!gg) continue; const f = clamp(gg[1](), 0, 1), b = t.el.querySelector(".gg"); b.firstChild.style.width = f * 100 + "%"; b.lastChild.style.left = gg[2] * 100 + "%"; b.lastChild.hidden = gg[2] >= 0.999; b.classList.toggle("over", f >= gg[2] && gg[2] < 0.999); }
  }
  function gauges() {
    let o = BB_GLOW_MAX * 12; const b = bbData;
    for (const [id, f, lim] of GAUGES) {
      const p = findPart(id), col = hex(p.color);
      b[o] = p.tag[0] * M; b[o + 1] = G.top(p.tag[0], p.tag[1]) + p.tag[2] - 3.2; b[o + 2] = p.tag[1] * M; b[o + 3] = S.tech && S.view === "3d" ? 26 : 0;
      b[o + 4] = col[0]; b[o + 5] = col[1]; b[o + 6] = col[2]; b[o + 7] = 1; b[o + 8] = clamp(f(), 0, 1); b[o + 9] = lim; b[o + 10] = 0.24; b[o + 11] = 0;
      o += 12;
    }
  }
  // ---- flows: reveal in order on start and Restart; widths and speeds from the model
  function beginTimes() {
    const at = {}, REV = 90;
    const find = (id) => { if (id in at) return at[id]; const f = findFlow(id); at[id] = Math.max(0, ...f.after.map((a) => find(a) + (flowList.find((x) => x.id === a)?.tr.len || 0) / REV)); return at[id]; };
    for (const f of FLOWS) find(f.id); return at;
  }
  let begins = {};
  function restartFlows() { revealT = 0; begins = beginTimes(); }
  function updateFlows() {
    const on = PATH_FLOWS(S.pathway), sel = S.sel, p = findPart(sel), linked = p ? [...(p.in || []), ...(p.out || [])] : null;
    flowList.forEach((f, i) => {
      const P = f.p, a = flowAmt(f);
      P.half = flowHalf(f); P.speed = flowSpeed(f); P.gap = flowGap(f); P.maxPx = f.kind === "water" ? 1.1 + 1.1 * Math.sqrt(Math.min(1.3, flowNorm(f))) : 0.85 + 0.8 * Math.sqrt(Math.min(1.3, flowNorm(f)));
      P.alpha = !on.includes(f.id) ? 0.12 : linked && linked.length && !linked.includes(f.id) ? 0.3 : a <= 0.01 ? 0.15 : f.kind === "water" ? 1 : 0.42;
      P.hi = f.id === sel ? 1 : f.id === hover ? 0.6 : 0;
      P.reveal = (revealT - (begins[f.id] || 0)) * 90; if (SHOT || BENCH) P.reveal = 1e6;
      g.setFlow(i, P);
    });
  }
  // ---- camera: flights between views, the tour, turning
  let flight = null, touring = false, tourT = 0, tourPts = null;
  const curPose = (o) => { const cp = Math.cos(cam.pitch); o[0] = cam.x; o[1] = cam.y; o[2] = cam.z; o[3] = cam.x + Math.sin(cam.yaw) * cp * 100; o[4] = cam.y + Math.sin(cam.pitch) * 100; o[5] = cam.z - Math.cos(cam.yaw) * cp * 100; return o; };
  // the 2020 design's view: the Intake view turned 14 degrees to the left, toward that design's screens and debris barrier, and 40% farther back
  function design2020Pose() { const p = VIEWS.intake.pose, a = -14 * Math.PI / 180, dx = p[3] - p[0], dz = p[5] - p[2]; const t = [p[0] + dx * Math.cos(a) - dz * Math.sin(a), p[4], p[2] + dx * Math.sin(a) + dz * Math.cos(a)]; const e = [0, 1, 2].map((i) => p[i] - t[i]); return [p[0] + e[0] * 0.4, p[1] + e[1] * 0.4, p[2] + e[2] * 0.4, ...t]; }
  // the caption: the scene's own text, or the 2020 design's while its view shows (captionAt: where that view is)
  const CAPTION = ["eyebrow", "t"].map((c) => $("#caption ." + c).textContent).concat($("#caption p").innerHTML);
  const CAPTION_2020 = ['2020 intake design · Replaced in <button class="linkbtn" id="cap2024" title="Back to the intake as built in 2024">2024</button>', "Screens out in the lagoon", "This design had wedgewire screens in the lagoon, inside a debris barrier, with pipes to the shore. The traveling screens built in 2024 on the south shore replaced it."];
  let captionAt = null, before2020 = null; // before2020: the view to go back to
  function caption(at = null) { captionAt = at; const c = at ? CAPTION_2020 : CAPTION; $("#caption .eyebrow").innerHTML = c[0]; $("#caption .t").textContent = c[1]; $("#caption p").innerHTML = c[2]; }
  function captionStep() { if (captionAt && !flight && Math.hypot(cam.x - captionAt[0], cam.y - captionAt[1], cam.z - captionAt[2]) > 120) caption(); } // gone elsewhere, with the keys or a numbered view
  function fly(pose, dur = 1.8) { touring = false; document.body.classList.remove("cine"); caption(); if (S.cut) setCut(false); flight = { a: curPose([0, 0, 0, 0, 0, 0]), b: pose, t: 0, dur }; S.turn = false; viewState(); }
  // the tour: 40 s at its default pace (the benchmark runs it at twice that, so its scripted fly-through stays 20 s)
  const TOUR0 = [
    [6, [-72, 22, -44], [-114, 2, 14], "intake"], [11.2, [-62, 28, 92], [-112, 4, 34], "pumps"], [16.2, [82, 62, -176], [158, 6, -74], "pretreat"],
    [21.6, [58, 78, 96], [138, 4, 2], "ro"], [26.4, [178, 62, 196], [208, 6, 70], "product"], [30.8, [-104, 46, 64], [-174, 0, -10], "pond"],
    [35.2, [-350, 48, 128], [-252, 0, 40], "outfall"], [40, null, null, null],
  ];
  const TOUR = TOUR0.map((k) => [k[0], [0, 0, 0], [0, 0, 0], k[3]]);
  const TOUR_LEN = 40, TOUR_RATE = BENCH ? 2 : 1;
  // The horizon about 80 px below the top of the view: the pitch that puts it there for the scene's height, applied to the
  // oblique viewpoints and the tour's keyframes (each keeps what it looks at and its distance; the top-down and walking views keep theirs)
  const HZ_VIEWS = ["reset", "iso", "intake", "hall", "outfall", "lagoon"], HZ_BASE = Object.fromEntries(HZ_VIEWS.map((k) => [k, VIEWS[k].pose.slice()]));
  let hzH = 0;
  function horizonPose(p, pitch, out) {
    const dx = p[3] - p[0], dy = p[4] - p[1], dz = p[5] - p[2], D = Math.hypot(dx, dy, dz), yaw = Math.atan2(dx, -dz), cp = Math.cos(pitch);
    out[0] = p[3] - D * Math.sin(yaw) * cp; out[1] = p[4] - D * Math.sin(pitch); out[2] = p[5] + D * Math.cos(yaw) * cp; out[3] = p[3]; out[4] = p[4]; out[5] = p[5]; return out;
  }
  function applyHorizon(h) {
    if (Math.abs(h - hzH) < 2) return; hzH = h;
    const pitch = -Math.atan(clamp(1 - 160 / Math.max(240, h), 0.25, 1) * Math.tan(FOV / 2));
    for (const k of HZ_VIEWS) horizonPose(HZ_BASE[k], pitch, VIEWS[k].pose);
    const q = [0, 0, 0, 0, 0, 0];
    // the reverse osmosis stop keeps its steeper look down into the opened hall
    // the tour ends back on the default view
    TOUR0.forEach((k, i) => { const p = k[1] ? [...k[1], ...k[2]] : HZ_BASE.reset; if (k[3] === "ro") q.splice(0, 6, ...p); else horizonPose(p, pitch, q); TOUR[i][1].splice(0, 3, q[0], q[1], q[2]); TOUR[i][2].splice(0, 3, q[3], q[4], q[5]); });
  }
  function tour(on = !touring) {
    touring = on; flight = null; S.turn = false; tourHold = false; obstAge = 99; tagsDirty = true;
    document.body.classList.toggle("cine", touring);
    if (on) { onlyPanel("tour"); const c = curPose([0, 0, 0, 0, 0, 0]); tourPts = [[0, c.slice(0, 3), c.slice(3), null], ...TOUR]; tourT = 0; hideMenu(); if (S.view !== "3d") setView("3d"); }
    else setCut(false);
    caption(); viewState();
  }
  const cr = (p0, p1, p2, p3, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
  const tE = [0, 0, 0], tL = [0, 0, 0];
  function tourStep(dt) {
    if (!tourHold) tourT += dt * TOUR_RATE; const T = Math.min(tourT, TOUR_LEN), K = tourPts;
    let i = 0; while (i < K.length - 2 && K[i + 1][0] < T) i++;
    const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)];
    const u = clamp((T - b[0]) / (c[0] - b[0]), 0, 1), s = i === 0 ? ease(u) : u;
    for (let k = 0; k < 3; k++) { tE[k] = cr(a[1][k], b[1][k], c[1][k], d[1][k], s); tL[k] = cr(a[2][k], b[2][k], c[2][k], d[2][k], s); }
    cam.x = tE[0]; cam.y = Math.max(tE[1], groundAt(tE[0], tE[2]) + 3); cam.z = tE[2];
    const dx = tL[0] - tE[0], dy = tL[1] - tE[1], dz = tL[2] - tE[2]; cam.yaw = Math.atan2(dx, -dz); cam.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    const stage = (u > 0.33 || !b[3] ? c[3] : b[3]) || null;
    if (stage && stage !== tourStage) { tourStage = stage; tagsDirty = true; const stp = findPart(stage).step; showStep(stp); for (const btn of $$("#stages button")) btn.classList.toggle("on", STAGES.find((s) => s.id === btn.dataset.sel)?.step === stp); const p = findPart(stage); $("#caption .t").textContent = (p.step ? p.step + " · " : "") + p.name; $("#caption .eyebrow").textContent = "Follow the water · " + p.stage; }
    setCut(T > 19.4 && T < 24.2);
    if (tourT >= TOUR_LEN) { touring = false; obstAge = 99; tagsDirty = true; document.body.classList.remove("cine"); caption(); for (const btn of $$("#stages button")) btn.classList.remove("on"); showStep(0); tourStage = null; viewState(); if (BENCH) window.__benchDone = true; }
  }
  let tourStage = null, tourHold = false;
  function setCut(on) { S.cut = on; viewState(); }
  function setView(v) {
    if (v === "3d" && !$("#nogpu").hidden) v = "2d"; // it can be chosen while the model is still being built
    S.view = v; $("#map2d").hidden = v !== "2d"; $("#tags").hidden = v !== "3d";
    $("#v3").setAttribute("aria-pressed", String(v === "3d")); $("#v2").setAttribute("aria-pressed", String(v === "2d"));
    for (const el of $$(".time, .help, #views")) el.style.visibility = v === "2d" && !g ? "hidden" : "";
    // the map needs the whole width: fold the legend while it shows, and restore it after
    if (v === "2d") S.legAuto = false; S.view = v; legendFold();
    if (v === "2d" && !map2d.svg) map2d.build();
    $("#views").hidden = v === "2d"; { const el = $("#viewSel"); if (el) el.hidden = v === "2d"; } $("#caption").hidden = v === "2d" || !!S.sel; $(".time").hidden = v === "2d"; $(".help").hidden = v === "2d";
    tagsDirty = true; changed("view");
  }
  function viewState() {
    $("#bTech").setAttribute("aria-pressed", String(S.tech));
    for (const b of $$("#views [data-view]")) { const k = b.dataset.view; b.setAttribute("aria-pressed", String(k === "turn" ? S.turn : k === "cut" ? S.cut : k === "tour" ? touring : k === "tech" ? S.tech : false)); }
  }
  function technical(on = !S.tech) { S.tech = on; if (flowB) flowB.hide = !on; tagsDirty = true; map2d.show(); viewState(); for (const t of tagEls) if (!on) { t.el.hidden = true; t.vis = false; } }

  // ================= sound: soft nature music (a slow pad and kalimba-like notes), surf, wind, birds by day, crickets at
  // night, and the plant's hum only close to the pumps, kept low. Off until the visitor turns it on (M, the speaker button, or the menu) ========
  const audio = (() => {
    let ac = null, master, muted = true, surf, wind, hum, pad, pl, crick, rail, railTone, trainB, clk, clackBuf, eng, engO, hornB, hornDone = false, lastLoco = Infinity, lastLocoT = 0, dop = 1, chord = -1, nextNote = 2, nextBird = 3, nextClack = 0;
    // D major pentatonic: pad chords (D, Bm, G, A) and the notes the plucks choose from
    const CH = [[146.8, 220, 293.7, 370], [123.5, 185, 246.9, 293.7], [98, 146.8, 196, 246.9], [110, 164.8, 220, 277.2]];
    const NOTES = [293.7, 329.6, 370, 440, 493.9, 587.3, 659.3, 740];
    function noise(ctx) { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; return s; }
    function start() {
      if (ac) { ac.resume(); return; }
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      ac = new C(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ac.destination);
      const mk = (fType, f, q, gain) => { const n = noise(ac), fl = ac.createBiquadFilter(); fl.type = fType; fl.frequency.value = f; fl.Q.value = q; const gn = ac.createGain(); gn.gain.value = gain; n.connect(fl); fl.connect(gn); gn.connect(master); n.start(); return gn; };
      surf = mk("lowpass", 420, 0.5, 0.2); wind = mk("bandpass", 800, 0.6, 0.03);
      // the plant's hum: low and only within about 200 m of the pumps
      hum = ac.createGain(); hum.gain.value = 0; hum.connect(master);
      for (const f of [59.7, 120.3]) { const o = ac.createOscillator(); o.frequency.value = f; const gg = ac.createGain(); gg.gain.value = f < 100 ? 0.05 : 0.012; o.connect(gg); gg.connect(hum); o.start(); }
      // a soft echo shared by the pad and the plucks
      const dl = ac.createDelay(); dl.delayTime.value = 0.53; const fb = ac.createGain(); fb.gain.value = 0.38; const dlp = ac.createBiquadFilter(); dlp.type = "lowpass"; dlp.frequency.value = 1800;
      dl.connect(dlp); dlp.connect(fb); fb.connect(dl); dlp.connect(master);
      pad = ac.createGain(); pad.gain.value = 0.045; const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700; pad.connect(lp); lp.connect(master); lp.connect(dl);
      pl = ac.createGain(); pl.gain.value = 0.11; pl.connect(master); pl.connect(dl);
      // crickets: a 4.4 kHz tone trilled at 30 Hz, chirping on and off (gain set each frame)
      // the train. Wheels on rail: a rumble, a roar and a hiss, through a lowpass that opens as the train comes near (distance takes
      // the highs off first; laptop and phone speakers drop most of what's below 150 Hz, so the roar carries the rumble there).
      rail = ac.createGain(); rail.gain.value = 0; railTone = ac.createBiquadFilter(); railTone.type = "lowpass"; railTone.frequency.value = 600; railTone.Q.value = 0.5; rail.connect(railTone);
      // everything the train makes goes through trainB, which fades it out within about a second of the train leaving the screen
      trainB = ac.createGain(); trainB.gain.value = 0; trainB.connect(master); railTone.connect(trainB);
      { const n = noise(ac), part = (type, f, q, gain) => { const fl = ac.createBiquadFilter(), gg = ac.createGain(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; gg.gain.value = gain; n.connect(fl); fl.connect(gg); gg.connect(rail); };
        part("lowpass", 150, 0.7, 0.7); part("bandpass", 380, 0.9, 0.9); part("bandpass", 1300, 0.7, 0.45); n.start(); }
      // the diesel locomotive: a low, throbbing drone of two detuned saws (its pitch follows the Doppler shift, set each frame)
      eng = ac.createGain(); eng.gain.value = 0; eng.connect(railTone);
      { const lp = ac.createBiquadFilter(), am = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(); lp.type = "lowpass"; lp.frequency.value = 650; lp.Q.value = 1.2; am.gain.value = 0.75; lfo.frequency.value = 9; lg.gain.value = 0.25; lfo.connect(lg); lg.connect(am.gain); lp.connect(am); am.connect(eng);
        engO = [52, 78.4, 104.6].map((f, i) => { const o = ac.createOscillator(), og = ac.createGain(); o.type = "sawtooth"; o.frequency.value = f; og.gain.value = [0.5, 0.35, 0.2][i]; o.connect(og); og.connect(lp); o.start(); return [o, f]; }); lfo.start(); }
      // the horn: its own bus, so it isn't muffled with the rumble; each blast sets its own lowpass from the distance
      hornB = ac.createGain(); hornB.gain.value = 1; hornB.connect(trainB);
      // the wheels' clacks at the rail joints; a short burst of white noise makes each knock
      clk = ac.createGain(); clk.gain.value = 1; clk.connect(trainB);
      clackBuf = ac.createBuffer(1, Math.round(ac.sampleRate * 0.08), ac.sampleRate); { const d = clackBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      crick = ac.createGain(); crick.gain.value = 0; crick.connect(master);
      const co = ac.createOscillator(); co.frequency.value = 4400; const am = ac.createGain(); am.gain.value = 0; const lfo = ac.createOscillator(); lfo.type = "square"; lfo.frequency.value = 30; const lg = ac.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain); co.connect(am); am.connect(crick); co.start(); lfo.start();
    }
    // a kalimba-like note: a sine with a quick attack and a long decay, plus a faint bright partial
    function pluck(f, when, k = 1) {
      for (const [m, gn, dec] of [[1, 0.5 * k, 1.8], [4.02, 0.06 * k, 0.4]]) { const o = ac.createOscillator(), gg = ac.createGain(); o.frequency.value = f * m; gg.gain.setValueAtTime(0, when); gg.gain.linearRampToValueAtTime(gn, when + 0.008); gg.gain.exponentialRampToValueAtTime(0.0005, when + dec); o.connect(gg); gg.connect(pl); o.start(when); o.stop(when + dec + 0.05); }
    }
    // a songbird phrase: two to four quick rising and falling whistles
    function bird(when, g) {
      const base = 2600 + Math.random() * 1400, n = 2 + ((Math.random() * 3) | 0);
      for (let i = 0; i < n; i++) { const t0 = when + i * (0.11 + Math.random() * 0.05), o = ac.createOscillator(), gg = ac.createGain(); o.frequency.setValueAtTime(base, t0); o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.3), t0 + 0.05); o.frequency.exponentialRampToValueAtTime(base * 0.9, t0 + 0.09); gg.gain.setValueAtTime(0, t0); gg.gain.linearRampToValueAtTime(g, t0 + 0.01); gg.gain.linearRampToValueAtTime(0, t0 + 0.09); o.connect(gg); gg.connect(master); o.start(t0); o.stop(t0 + 0.1); }
    }
    // a wheel set over a rail joint: a knock of filtered noise, a short low thump and the rail's brief ring
    function clack(when, g) {
      const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), gg = ac.createGain(); s.buffer = clackBuf; bp.type = "bandpass"; bp.frequency.value = 900 + Math.random() * 300; bp.Q.value = 1.4;
      gg.gain.setValueAtTime(0, when); gg.gain.linearRampToValueAtTime(g, when + 0.003); gg.gain.exponentialRampToValueAtTime(0.0005, when + 0.05); s.connect(bp); bp.connect(gg); gg.connect(clk); s.start(when); s.stop(when + 0.08);
      for (const [f, k, dec] of [[160, 0.6, 0.07], [2300 + Math.random() * 400, 0.18, 0.09]]) { const o = ac.createOscillator(), go = ac.createGain(); o.frequency.setValueAtTime(f, when); if (f < 300) o.frequency.exponentialRampToValueAtTime(85, when + dec); go.gain.setValueAtTime(0, when); go.gain.linearRampToValueAtTime(g * k, when + 0.003); go.gain.exponentialRampToValueAtTime(0.0005, when + dec); o.connect(go); go.connect(clk); o.start(when); o.stop(when + dec + 0.02); }
    }
    // the grade-crossing signal on a five-chime horn (D#, F#, G#, B, D#): long, long, short, long
    function horn(when, d, k) {
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400 + 2600 * clamp(150 / d, 0, 1); lp.Q.value = 0.6; lp.connect(hornB);
      for (const [s0, len] of [[0, 1.1], [1.4, 1.1], [2.8, 0.45], [3.55, 1.7]]) for (const f of [311.1, 370, 415.3, 493.9, 622.3]) {
        const o = ac.createOscillator(), gg = ac.createGain(), t0 = when + s0, t1 = t0 + len; o.type = "sawtooth"; o.frequency.value = f * dop; o.detune.value = (Math.random() - 0.5) * 10;
        gg.gain.setValueAtTime(0, t0); gg.gain.linearRampToValueAtTime(k / 5, t0 + 0.06); gg.gain.setValueAtTime(k / 5, t1 - 0.1); gg.gain.linearRampToValueAtTime(0, t1); o.connect(gg); gg.connect(lp); o.start(t0); o.stop(t1 + 0.02);
      }
    }
    // called each frame with the scene's clock: the chords (every 12 s), notes and birdsong follow it, so holding the clock holds the music
    function step(t, held) {
      if (!ac) return;
      if (held || muted) { if (ac.state === "running") ac.suspend(); return; } else if (ac.state === "suspended") ac.resume();
      const near = (x, z) => Math.hypot(cam.x - x, cam.z - z);
      const now = ac.currentTime, day = clamp(L.sun[1] * 8 + 0.3, 0, 1), night = L.night;
      surf.gain.setTargetAtTime(0.07 + 0.16 * clamp(1 - (near(-360, 0) - 150) / 900, 0, 1) * (0.6 + 0.4 * Math.sin(t * 0.55)), now, 0.4);
      wind.gain.setTargetAtTime(0.01 + S.wind * 0.004, now, 0.6);
      hum.gain.setTargetAtTime(0.35 * clamp(1 - (near(-110, 30) - 30) / 170, 0, 1) * (S.set.product / 50), now, 0.5);
      crick.gain.setTargetAtTime((t * 1.7) % 1 < 0.32 ? night * 0.018 : 0, now, 0.012);
      // the train: louder and brighter as it nears (about 1/distance from 70 m), gone past 2.5 km, off the map or with the 3D model not
      // drawn. Close by, each 26 m car passing at 36 m/s swells the wheels' sound a little (1.4 a second).
      const fresh = Math.abs(t - TRAIN.at) < 0.5, td = fresh ? TRAIN.near : Infinity, tl = fresh ? TRAIN.loco : Infinity, seen = fresh && TRAIN.seen;
      trainB.gain.setTargetAtTime(seen ? 1 : 0, now, seen ? 0.15 : 0.3); // heard only while some car is on screen
      const fall = (d) => (70 / Math.max(d, 70)) * clamp(1 - (d - 1500) / 1000, 0, 1), tk = fall(td), lk = fall(tl);
      rail.gain.setTargetAtTime(0.8 * tk * (1 + 0.35 * tk * Math.sin(t * 2 * Math.PI * 36 / 26)), now, 0.06);
      railTone.frequency.setTargetAtTime(600 + 3500 * Math.max(tk, lk), now, 0.3);
      // the locomotive's drone and horn shift up in pitch as it comes and down as it goes: 343 / (343 + its speed away from the camera)
      if (isFinite(tl) && isFinite(lastLoco) && t > lastLocoT) dop += (343 / (343 + clamp((tl - lastLoco) / (t - lastLocoT), -40, 40)) - dop) * 0.15;
      lastLoco = tl; lastLocoT = t;
      eng.gain.setTargetAtTime(0.45 * lk, now, 0.2); for (const [o, f] of engO) o.frequency.setTargetAtTime(f * dop, now, 0.1);
      // the horn once a run, as the locomotive comes within 900 m
      if (seen && isFinite(tl) && tl < 900 && dop > 1 && !hornDone) { hornDone = true; horn(now + 0.05, tl, 0.5 * clamp(300 / tl, 0.35, 1)); }
      if (!isFinite(tl) || tl > 1500) hornDone = false;
      // the joints, within about 450 m: per car, the trucks at the end of one car and the start of the next, two axles each:
      // da-da da-da ... da-da da-da
      const tc = clamp(1 - td / 450, 0, 1);
      if (tc > 0.02 && t >= nextClack) { const g = 0.45 * tc * tc; clack(now, g); clack(now + 0.07, g * 0.8); clack(now + 0.24, g * 0.9); clack(now + 0.31, g * 0.75); nextClack = t + 26 / 36; }
      const c = Math.floor(t / 12) % CH.length;
      if (c !== chord) { chord = c; for (const f of CH[c]) { const o = ac.createOscillator(), gg = ac.createGain(); o.type = "sine"; o.frequency.value = f; o.detune.value = (Math.random() - 0.5) * 8; gg.gain.setValueAtTime(0, now); gg.gain.linearRampToValueAtTime(0.16, now + 4); gg.gain.linearRampToValueAtTime(0, now + 13); o.connect(gg); gg.connect(pad); o.start(now); o.stop(now + 13.2); } }
      if (t >= nextNote) { const i = (Math.random() * NOTES.length) | 0; pluck(NOTES[i], now); if (Math.random() < 0.3) pluck(NOTES[Math.min(NOTES.length - 1, i + 2)], now + 0.18, 0.7); nextNote = t + 1.4 + Math.random() * 2.6; }
      if (t >= nextBird) { if (day > 0.3) bird(now, 0.022 * day); nextBird = t + 3 + Math.random() * 7; }
    }
    return { start, step, mute(on = !muted) { muted = on; if (!muted) start(); if (master) master.gain.value = muted ? 0 : 0.7; const b = $("#bSound"); b.setAttribute("aria-pressed", String(!muted)); b.title = (muted ? "Turn sound on" : "Turn sound off") + " (M)"; }, muted: () => muted };
  })();

  // ================= menu =================
  // hidden at first: the icon under the title panel opens it, as Esc does
  function hideMenu() { const had = $("#menu").contains(document.activeElement); menuOpen = false; obstAge = 99; tagsDirty = true; $("#menu").hidden = true; $("#bMenu").setAttribute("aria-expanded", "false"); document.body.classList.remove("m"); if (had) $("#bMenu").focus({ preventScroll: true }); }
  function showMenu() { onlyPanel("menu"); menuOpen = true; $("#menu").hidden = false; $("#bMenu").setAttribute("aria-expanded", "true"); document.body.classList.add("m"); fitMenu(); $("#d").focus({ preventScroll: true }); }
  // Under the info button, in the room above what's at the lower left (the caption, or a part's panel): as that room shrinks the
  // menu gets tighter and wider, and past that its text scrolls. It's never under 180 px, so it can cover a tall panel's top.
  function fitMenu() {
    if (!menuOpen) return;
    if (inBelow()) { const st = $("#menu").style; st.top = ""; st.removeProperty("--mh"); st.removeProperty("--k"); return; }
    const el = $("#menu"), mi = $("#menu .mi"), sc = $("#scene").getBoundingClientRect(), top = $("#bMenu").getBoundingClientRect().bottom - sc.top + 8;
    const low = Math.min($("#bl").getBoundingClientRect().top - sc.top, sc.height), room = Math.max(180, low - top - 10);
    el.style.top = top + "px"; el.style.setProperty("--mh", room + "px");
    for (let k = 1; k > 0.69; k -= 0.05) { el.style.setProperty("--k", k.toFixed(2)); if (mi.scrollHeight + 2 <= room) break; }
    obstAge = 99; tagsDirty = true;
  }
  // the icon row's place, which the dropdowns beside it and the flows panel under it follow on small screens
  const rowTop = () => { const st = $("#scene").style; st.setProperty("--row", $(".tl").offsetTop + $(".tb").offsetTop + "px"); st.setProperty("--rb", $("#scene").clientWidth - $(".rb").offsetLeft + "px"); }; // where the icon row is, and where the round buttons start
  { const ro = new ResizeObserver(() => { rowTop(); fitMenu(); }); for (const q of ["#scene", "#bl", ".tl", ".rb"]) ro.observe($(q)); }

  function setDesign(d) { S.design = d; for (const m of meshes) if (m.design) m.hide = m.design !== d; updateLegend(); info(); places(); }

  // ================= events =================
  function wire() {
    document.addEventListener("click", (e) => {
      const b = e.target.closest("button, [data-sel]"); if (!b) return;
      if (b.dataset.sel && !b.closest("#map2d")) { select(b.dataset.sel === S.sel && b.closest(".ft") === null && !b.dataset.fly ? null : b.dataset.sel, { fly: !!b.dataset.fly || !!b.closest(".ft") }); if (b.closest("#places") || (b.dataset.fly && b.closest(".work #legend"))) $("#scene").scrollIntoView({ behavior: "smooth" }); return; }
      if (b.dataset.scen) return preset(b.dataset.scen);
      if (b.dataset.path) { S.pathway = b.dataset.path; updateLegend(); map2d.show(); tagsDirty = true; return; }
      if (b.dataset.design) { setDesign(b.dataset.design); if (S.design === "design") { if (!captionAt) before2020 = curPose([0, 0, 0, 0, 0, 0]); if (S.view !== "3d") setView("3d"); const p = design2020Pose(); fly(p); caption(p); if (b.closest(".work")) $("#scene").scrollIntoView({ behavior: "smooth" }); } else caption(); return; } // the 2020 design is a different intake: go and see it (the 2D map draws neither)
      if (b.dataset.h) { S.hour = +b.dataset.h; $("#hour").value = S.hour; clockText(); recompute(); return; }
      if (b.dataset.view) {
        const k = b.dataset.view;
        if (k === "tour") return tour();
        if (k === "turn") { S.turn = !S.turn; touring = false; flight = null; viewState(); return; }
        if (k === "cut") { if (S.cut) return setCut(false); fly(VIEWS.cut.pose); return setCut(true); } // fly() drops the cut, so lift after it
        if (k === "tech") return technical();
        return fly(VIEWS[k].pose);
      }
      switch (b.id) {
        case "infoX": return select(null);
        case "v3": return setView("3d");
        case "v2": return setView("2d");
        case "legX": return closeLegend(true);
        case "bLeg": return closeLegend(false);
        case "legT": S.legAuto = $("#legend").classList.contains("shut"); S.legShut = !S.legAuto; legendFold(true); return $("#legT").focus({ preventScroll: true });
        case "fPause": S.flowsPaused = !S.flowsPaused; updateLegend(); map2d.show(); return;
        case "fRestart": restartFlows(); return;
        case "play": S.playing = !S.playing; b.textContent = S.playing ? "❚❚" : "▶"; return;
        case "cap2024": setDesign("built"); return fly(before2020 || VIEWS.intake.pose); // back to the 2024 intake, and the view and text from before
        case "capLegend": // the flows panel, opened out (the link is hidden while it already is)
          if ($("#legend").hidden) closeLegend(false, true);
          S.legAuto = true; S.legShut = false; legendFold(true); return $("#legT").focus({ preventScroll: true });
        case "bCtl": case "ctlX": return controlsOnScene();
        case "bTech": return technical();
        case "bFull": { const sc = $("#scene"); if (document.fullscreenElement) document.exitFullscreen(); else sc.requestFullscreen?.(); return; }
        case "own": case "howBtn": {
          if (b.id === "own") { if (!$("#controls").classList.contains("onscene")) controlsOnScene(); return; }
          $("#calc").open = true; $("#calc").scrollIntoView({ behavior: "smooth" }); return;
        }
        case "resetBtn": return preset("baseline");
        case "bMenu": return menuOpen ? hideMenu() : showMenu();
        case "d": case "menuX": return hideMenu();
        case "mTour": return tour(true);
        case "bSound": return audio.mute();
      }
    });
    $("#stageSel").addEventListener("change", (e) => { select(e.target.value || null, { fly: true }); e.target.blur(); });
    document.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.set) { S.set[t.dataset.set] = +t.value; S.scenario = null; scenarios(); recompute(); }
      else if (t.id === "s_er") { S.set.er = t.checked; S.scenario = null; scenarios(); recompute(); }
      else if (t.id === "hour") { S.hour = +t.value; clockText(); recompute(); }
      else if (t.id === "cmpOn") $("#cmpSvg").hidden = !t.checked;
    });
    $("#views").addEventListener("pointerdown", (e) => e.stopPropagation());
  }
  function controlsOnScene() {
    const c = $("#controls"), on = !c.classList.contains("onscene");
    if (on) onlyPanel("controls");
    c.classList.toggle("onscene", on); $("#bCtl").setAttribute("aria-pressed", String(on));
    if (on) (inBelow() ? $("#below") : $("#scene")).appendChild(c); else $(".work").appendChild(c);
    panelHome(); obstAge = 99; tagsDirty = true;
  }
  function preset(k) { const s = MODEL.SCENARIOS[k]; if (!s) return; Object.assign(S.set, s.set); S.scenario = k; scenarios(); recompute(); }
  function clockText() { for (const c of $$(".time .ch")) { const d = Math.abs(((S.hour - +c.dataset.h + 36) % 24) - 12); c.setAttribute("aria-pressed", String(d <= 0.5)); } const h = Math.floor(S.hour) % 24, mm = Math.floor((S.hour % 1) * 60); $("#clk").textContent = String(h).padStart(2, "0") + ":" + String(mm).padStart(2, "0"); }
  listeners.push((what) => {
    if (what === "model") { if (tagEls.length) tagGauges(); updateLegend(); updateControls(); story(); updateCalc(); liveRefresh(); }
    if (what === "sel" || what === "model") tagsDirty = true;
  });

  // ================= start =================
  function buildUI() {
    stagePills(); viewButtons(); legendFold(true); scenarios(); controls(); story(); calcSection(); places(); docs(); compareFig(); $("#hour").value = S.hour; clockText(); wire(); dragLegend(); viewState();
  }
  // Everything the GPU holds is made in build3d, so it can be made again when the device is lost (bring3d, lost3d): without
  // that, the 3D model would be gone until the page is reloaded, while the labels and panels carry on.
  let samples = 4, losses = [], fresh = false, hookDev = null;
  const waiting = (on) => { $("#wait").hidden = !on; }; // the GPU can take several seconds the first time a browser uses it
  async function build3d(again) {
    const canvas = $("#c");
    // asked for first: it can take a second or more, and the model is built meanwhile
    const opening = GPU.open({ timing: BENCH || query.has("timing"), failed: (why, dev) => { if (why === "memory") samples = 1; if (g && g.device === dev) lost3d(); } });
    opening.catch(() => {});
    if (again) await opening; // after a loss the GPU process may still be restarting: what's painted has to be in the new one
    WORLD.rnd.restart(); WIDE_BUILD.restart(); // the same trees and windows each time
    const img = new Image(); img.src = AERIAL; await img.decode();
    const bmp = await createImageBitmap(img);
    // pixels for the trees, and the lamp light map
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = Math.round(512 * img.height / img.width);
    const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(img, 0, 0, cv.width, cv.height);
    const px = { data: cx.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
    G = WORLD.groundFn(SITE);
    site = SITE_BUILD.build(SITE, G, px);
    wide = WIDE_BUILD.build(WIDE, G, { x0: E.west * M, x1: E.east * M, z0: E.north * M, z1: E.south * M }); ext2 = new Float32Array(wide.ext);
    const lm = document.createElement("canvas"); lm.width = 1024; lm.height = Math.round(1024 * img.height / img.width);
    const lx = lm.getContext("2d"); lx.fillStyle = "#000"; lx.fillRect(0, 0, lm.width, lm.height); lx.globalCompositeOperation = "lighter";
    for (const [x, , z, warm] of site.lamps) { const u = (x / M - E.west) / (E.east - E.west) * lm.width, v = (z / M - E.north) / (E.south - E.north) * lm.height, r = (warm ? 13 : 20) / ((E.east - E.west) * M) * lm.width; const gr = lx.createRadialGradient(u, v, 0, u, v, r); gr.addColorStop(0, warm ? "rgba(255,190,110,.55)" : "rgba(220,230,255,.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); lx.fillStyle = gr; lx.beginPath(); lx.arc(u, v, r, 0, 7); lx.fill(); }
    const lbmp = await createImageBitmap(lm);
    const gp = GPU.init(canvas, await opening, { samples, aerial: bmp, lamps: lbmp, land: wide.tex, landLights: wide.lights });
    const mk = (m, extraProps) => Object.assign({ buf: gp.buffer(m.out()), count: m.count() }, extraProps);
    meshes = [mk(wide.mesh), mk(site.base, { ghost: true }), mk(site.built, { design: "built" }), mk(site.design, { design: "design" })];
    for (const m of meshes) if (m.design) m.hide = m.design !== S.design;
    // once on the GPU, the vertex arrays and the painted maps aren't needed in memory any more
    wide.mesh = wide.tex = wide.lights = site.base = site.built = site.design = null;
    vGPU = { buf: gp.device.createBuffer({ size: vBuf.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }), count: 0 }; meshes.push(vGPU);
    // the cars' lanes, from the mapped one-way carriageways in their direction of travel (OpenStreetMap ways): southbound, then
    // northbound, a left and a right lane on each. They run on past the mapped site, as far as these ways go.
    const roadPts = (ids) => ids.reduce((o, id) => o.concat(SITE.roads.find((r) => r.id === id).pts.slice(o.length ? 1 : 0)), []);
    const onLand = { top: (x, z) => wide.surface(x * M, z * M) };
    site.lanes = [[436429114, 157272816, 436429098, 436429112, 157272810], [34116874, 1374012470, 34116793, 157272823]].map(roadPts).map((p) => [-1.6, 1.6].map((o) => WORLD.trace(WORLD.offset(p, o), onLand, 0.25)));
    // traffic crosses the discharge channel on the bridge's deck, not down at the water
    for (const ln of site.lanes.flat()) for (const p of ln.P) if (site.onBridge(p[0] / M, p[2] / M)) p[1] = Math.max(p[1], site.bridgeY + 0.15);
    site.rail = wide.rail;
    const was = flowList; // after a lost device the lines go on from where they were
    flowList = FLOWS.map((f, i) => Object.assign({}, f, { tr: site.traces[f.id], p: was[i] ? was[i].p : { half: 0.5, speed: 10, gap: 20, alpha: 1, reveal: 0, hi: 0, lift: 0, len: site.traces[f.id].len, col: hex(f.color) } }));
    const fl = WORLD.flowLines(flowList); flowB = { buf: gp.buffer(fl), count: fl.length / 10 };
    BB_GLOW_MAX = site.lamps.length + wide.glows.length + 320; bbData = new Float32Array((BB_GLOW_MAX + GAUGES.length) * 12);
    glowN = 0; for (const [x, y, z, warm] of site.lamps) glow(x, y, z, warm ? 3.2 : 4, warm ? 0.8 : 0.6, warm ? 0.6 : 0.65, warm ? 0.38 : 0.72, 0.75, x * 0.13 + z * 0.07);
    // street lights through the neighborhoods around (sodium-warm on the main roads)
    for (const [x, y, z, main] of wide.glows) glow(x, y, z, 3.5, 1, main ? 0.72 : 0.82, main ? 0.42 : 0.6, 0.55, x * 0.011 + z * 0.017);
    glowStatic = glowN;
    bbs = { buf: gp.device.createBuffer({ size: bbData.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }), count: BB_GLOW_MAX + GAUGES.length, glows: BB_GLOW_MAX };
    if (gp.device.failed) throw new Error("GPU device lost while building");
    g = gp; view = g.view(); lastVP.fill(0); tagsDirty = true; fresh = true;
    if (hookDev && window.SceneHook && SceneHook.gpu) { SceneHook.gpu({ device: g.device }); hookDev = g.device; } // the Goals plugin makes what it draws again
  }
  // A busy browser, or one whose GPU process is restarting, can refuse the GPU at first, so it tries again. It builds everything
  // again each time: canvases painted before the GPU process ended went with it, and uploading one blocks the page.
  async function bring3d() {
    waiting(true); const again = losses.length > 0;
    for (let n = 0; ; n++) { try { return await build3d(again || n > 0); } catch (err) { if (n >= 3 || !navigator.gpu) throw err; await new Promise((r) => setTimeout(r, 300 * 2 ** n)); } }
  }
  function lost3d() {
    g = view = null; // the frame loop goes on, without drawing
    const now = performance.now(); losses = losses.filter((t) => now - t < 60000); losses.push(now);
    (losses.length > 3 ? Promise.reject(new Error("The GPU device keeps being lost")) : bring3d()).catch(no3d);
  }
  function no3d(err) {
    console.warn(err); g = view = null; waiting(false); document.body.classList.add("e"); $("#menu").hidden = true; document.body.classList.remove("m");
    if (navigator.gpu) { $("#nogpu").innerHTML = 'The 3D model couldn\'t start, so the 2D map is shown instead. Every control and number still works. <button class="linkbtn">Try again</button>'; $("#nogpu button").onclick = () => location.reload(); }
    $("#nogpu").hidden = false; $("#c").hidden = true; setView("2d");
  }
  async function start3d() {
    const canvas = $("#c");
    await bring3d();
    makeTags(); tagGauges();
    applyHorizon($("#scene").clientHeight);
    setPose(VIEWS.reset.pose);
    const keys = { KeyT: (e) => (e.shiftKey ? null : tour()), KeyM: () => audio.mute(), KeyH: () => ($("#stats").hidden = !$("#stats").hidden), Escape: () => (engaged ? letGo() : menuOpen ? hideMenu() : showMenu()), KeyV: () => technical() };
    const opts = { canvas, cam, poses: POSES, speed: 40, fast: 3.5, limit, zoom: (k) => { zoomK = k; }, moved: () => { if (touring) tour(false); flight = null; if (S.turn) { S.turn = false; viewState(); } }, paused: () => menuOpen && !touring && !inBelow(), menu: $("#menu"), keys, unlocked: () => letGo() };
    // A click on open ground or water starts mouse look, in which the wheel zooms; the next click anywhere on the scene stops it,
    // and any turning, tour or flight, and gives the wheel back to the page, so it scrolls on down. The wheel never zooms just
    // because the scene was clicked once: that would hold the visitor on the scene.
    let engaged = false;
    const engage = (on) => { engaged = on; document.body.classList.toggle("look", on); };
    function letGo() { engage(false); if (document.pointerLockElement === canvas) document.exitPointerLock(); canvas.blur(); }
    function halt() { const was = touring || S.turn || !!flight; if (touring) tour(false); flight = null; if (S.turn) { S.turn = false; viewState(); } return was; }
    document.addEventListener("pointerlockchange", () => { if (document.pointerLockElement !== canvas) return; if (engaged || window.SceneHook) engage(true); else document.exitPointerLock(); }); // not if it was let go meanwhile
    // While the view moves by itself, a click anywhere on the scene stops it, labels included, and does nothing else. It goes by
    // the press and the release, since a label slides from under the pointer in between, and then no click reaches it.
    let press = null, swallow = false;
    $("#scene").addEventListener("pointerdown", (e) => { press = !window.SceneHook && !e.button && !document.pointerLockElement && (touring || S.turn || engaged) && (e.target === canvas || e.target.closest("#tags")) ? [e.clientX, e.clientY] : null; }, true);
    addEventListener("pointerup", (e) => { const d = press; press = null; if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 4) return; halt(); letGo(); swallow = true; setTimeout(() => { swallow = false; }); }, true);
    addEventListener("click", (e) => { if (swallow) { swallow = false; down = null; e.stopImmediatePropagation(); } }, true);
    // the page's own mouse: a click on a part or line selects it (and doesn't start mouse look); shift-drag moves; the wheel dollies
    let down = null;
    canvas.addEventListener("pointerdown", (e) => { canvas.focus({ preventScroll: true }); down = { x: e.clientX, y: e.clientY, shift: e.shiftKey, id: e.pointerId }; if (e.shiftKey) { e.stopImmediatePropagation(); canvas.setPointerCapture(e.pointerId); } });
    canvas.addEventListener("pointermove", (e) => {
      if (down && down.shift && down.id === e.pointerId) { const dx = e.clientX - down.x, dy = e.clientY - down.y; down.x = e.clientX; down.y = e.clientY; const k = Math.max(0.15, cam.y / 500), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw); cam.x -= (cy * dx - sy * dy) * k; cam.z -= (sy * dx + cy * dy) * k; limit(cam); opts.moved(); tagsDirty = true; return; }
      if (!down && !document.pointerLockElement && g) { const r = canvas.getBoundingClientRect(); const h = S.tech ? pick(e.clientX - r.left, e.clientY - r.top) : null; const fh = h && findFlow(h) ? h : null; if (fh !== hover) hover = fh; canvas.style.cursor = h ? "pointer" : ""; }
    });
    canvas.addEventListener("pointerup", () => { if (down && down.shift) down = null; });
    canvas.addEventListener("click", (e) => {
      const d = down; down = null; if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4 || (menuOpen && !inBelow())) return;
      if (document.pointerLockElement) { halt(); letGo(); e.stopImmediatePropagation(); return; }
      const r = canvas.getBoundingClientRect(), id = pick(e.clientX - r.left, e.clientY - r.top);
      if (id) { e.stopImmediatePropagation(); select(id); canvas.blur(); } else if (S.sel || flight) { e.stopImmediatePropagation(); flight = null; select(null); canvas.blur(); }
      else if (e.detail < 2 && e.pointerType !== "touch" && matchMedia("(pointer: fine)").matches) engage(true); // and scene-nav.js starts mouse look
    });
    canvas.addEventListener("wheel", (e) => { if (window.SceneHook && document.pointerLockElement) return; if (!engaged && !e.ctrlKey) return; e.preventDefault(); e.stopImmediatePropagation(); const k = Math.exp(-e.deltaY * 0.0015), cp = Math.cos(cam.pitch); const step = (1 - k) * Math.max(20, cam.y * 1.4); cam.x -= Math.sin(cam.yaw) * cp * step; cam.y -= Math.sin(cam.pitch) * step; cam.z += Math.cos(cam.yaw) * cp * step; limit(cam); opts.moved(); }, { passive: false });
    nav = window.SceneNav ? SceneNav.start(opts) : fallbackNav(opts);
    // small screens: the viewpoints of keys 1 to 8 as a dropdown. It goes back to its title, so the same view can be chosen again
    $("#viewSel")?.remove(); $("#stages").insertAdjacentHTML("beforeend", `<select id="viewSel" class="pick" aria-label="Go to a view"><option value="">Views</option>${POSES.map((p, i) => `<option value="${i}">${i + 1} ${Object.values(VIEWS).find((v) => v.pose === p).name}</option>`).join("")}</select>`);
    $("#viewSel").addEventListener("change", (e) => { const i = e.target.value; e.target.value = ""; e.target.blur(); if (i !== "") fly(POSES[+i]); });
    restartFlows();
    if (window.SceneHook) hook();
    requestAnimationFrame(loop);
  }
  // fallback navigation when scene-nav.js isn't there: arrows move, Q/E, W A S D turn and tilt, drag to look, viewpoints
  function fallbackNav(o) {
    const held = new Set(), c = o.cam; let drag = null;
    const pose = (i) => { const p = o.poses[i]; if (!p) return false; setPose(p); o.limit(c); return true; };
    addEventListener("keydown", (e) => { if (e.target.closest?.("input,select,textarea")) return; if (o.keys[e.code]) { if (!e.repeat) o.keys[e.code](e); return; } if (/^Arrow/.test(e.code)) e.preventDefault(); held.add(e.code); const d = /^Digit(\d)$/.exec(e.code); if (d && pose(d[1] === "0" ? 9 : +d[1] - 1)) o.moved(); });
    addEventListener("keyup", (e) => held.delete(e.code)); addEventListener("blur", () => held.clear());
    o.canvas.addEventListener("pointerdown", (e) => { if (!e.shiftKey) drag = [e.clientX, e.clientY]; });
    addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag = [e.clientX, e.clientY]; c.yaw += dx * 0.0022; c.pitch = clamp(c.pitch - dy * 0.0022, -1.45, 1.45); o.moved(); });
    addEventListener("pointerup", () => (drag = null));
    return {
      step(dt) {
        if (o.paused()) return; const h = (k) => (held.has(k) ? 1 : 0), sh = h("ShiftLeft") || h("ShiftRight");
        const f = h("ArrowUp") - h("ArrowDown"), r = h("ArrowRight") - h("ArrowLeft"), u = h("KeyE") - h("KeyQ"), yw = h("KeyD") - h("KeyA"), tl = h("KeyW") - h("KeyS");
        if (yw || tl) { c.yaw += yw * dt * (sh ? 2 : 1); c.pitch = clamp(c.pitch + tl * 0.7 * dt, -1.45, 1.45); o.moved(); }
        if (f || r || u) { const d = o.speed * dt * (sh ? o.fast : 1), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); c.x += (sy * f + cy * r) * d; c.z += (-cy * f + sy * r) * d; c.y += u * d; o.limit(c); o.moved(); }
      },
      pose, held: (k) => held.has(k), locked: false, zoomed: 1, stop() {},
    };
  }
  // the Goals plugin's shared controls
  function hook() {
    const H = window.SceneHook; hookDev = g.device;
    H.sdp = (x, y, z) => { const gy = G.top(x / M, z / M); return clamp(gy - y, -1, 1); };
    H.ready({ F: cam, X: "x", Y: "y", Z: "z", YAW: "yaw", PITCH: "pitch", V: ["vx", "vy", "vz"], poses: POSES, look: (x, y, z, ax, ay, az) => setPose([x, y, z, ax, ay, az]), canvas: $("#c"), get U() { return hookU; }, device: g.device, format: g.format, depth: "depth24plus", samples: () => samples, zoom: (k) => { zoomK = k; }, tan0: Math.tan(FOV / 2), menu: () => menuOpen, cine: () => touring, bounds: { r: 2600, y0: -9, y1: 1600 }, sound: { muted: audio.muted, mute: () => audio.mute() } });
  }
  const hookU = new Float32Array(36), hookDraw = (pass) => { if (g.device === hookDev) SceneHook.draw(pass); }; // not with what was made for a device that was lost

  // ================= the frame =================
  const stats = { n: 0, acc: 0, frames: [], gpu: [] };
  let heldT = 0, prevT = 0;
  let frameN = 0;
  function loop(ts) {
    frameN++;
    const t = ts / 1000, rawDt = last ? t - last : 0; last = t;
    const dt = Math.min(0.05, rawDt);
    const held = rawDt === 0 && prevT === ts; prevT = ts; heldT = dt === 0 ? heldT + 1 : 0;
    if (BENCH && stats.frames.length < 4000 && touring) { stats.frames.push(rawDt * 1000); if (g && g.gpuMs) stats.gpu.push(g.gpuMs); }
    simT += dt; if (!S.flowsPaused) flowT += dt; revealT += dt;
    if (S.playing && dt) { S.hour = (S.hour + dt * (2 / 60)) % 24; $("#hour").value = S.hour.toFixed(2); if (((simT * 10) | 0) % 5 === 0) clockText(); if (Math.floor(S.hour * 30) !== Math.floor((S.hour - dt * 2 / 60) * 30)) recompute(); }
    const hooked = window.SceneHook && SceneHook.step(dt);
    if (!hooked) {
      if (touring) tourStep(dt);
      else if (flight) { flight.t += dt; const u = ease(clamp(flight.t / flight.dur, 0, 1)), a = flight.a, b = flight.b; setPose([lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u), lerp(a[4], b[4], u), lerp(a[5], b[5], u)]); if (u >= 1) flight = null; }
      else { if (S.turn) { const cx = -80, cz = -10, r = Math.hypot(cam.x - cx, cam.z - cz), a = Math.atan2(cam.z - cz, cam.x - cx) + dt * 0.06; cam.x = cx + Math.cos(a) * r; cam.z = cz + Math.sin(a) * r; cam.yaw = Math.atan2(cx - cam.x, -(cz - cam.z)); } nav.step(dt); }
    }
    captionStep();
    lift = clamp(lift + ((S.cut ? 1 : 0) - lift) * Math.min(1, dt * 3), 0, 1);
    lightAt(S.hour);
    // camera matrices
    const cp = Math.cos(cam.pitch); eye[0] = cam.x; eye[1] = cam.y; eye[2] = cam.z;
    camLook[0] = cam.x + Math.sin(cam.yaw) * cp; camLook[1] = cam.y + Math.sin(cam.pitch); camLook[2] = cam.z - Math.cos(cam.yaw) * cp;
    const W = Math.max(1, Math.round($("#scene").clientWidth * devicePixelRatio)), H = Math.max(1, Math.round($("#scene").clientHeight * devicePixelRatio));
    if (S.view === "3d" && g) {
      g.resize(W, H); applyHorizon(H / devicePixelRatio);
      GPU.mat.look(eye, camLook, undefined, view.V);
      // far enough for the sea's horizon; the near plane moves out with height above the ground, which keeps depth precise far away
      const fy = 2 * Math.atan(Math.tan(FOV / 2) / zoomK), far = 24000, near = clamp((cam.y - groundAt(cam.x, cam.z)) * 0.02, 0.4, 5);
      const P = view.P, tt = 1 / Math.tan(fy / 2), asp = W / H; P.fill(0); P[0] = tt / asp; P[5] = tt; P[10] = far / (near - far); P[11] = -1; P[14] = (near * far) / (near - far);
      extra.lift = lift * 16; meshes.ghost = extra.lift > 2;
      const sp = S.sel && findPart(S.sel); if (sp && !touring) { extra.sel[0] = sp.at[0] * M; extra.sel[1] = sp.at[1] * M; extra.sel[2] = Math.max(sp.pick[2], sp.pick[3]) * M * 0.75 + 3; extra.sel[3] = 1; } else extra.sel[3] = 0;
      g.setView(view, eye, fy, L, flowT, ext, extra, ext2);
      hookU.set(view.vp, 0); hookU[32] = eye[0]; hookU[33] = eye[1]; hookU[34] = eye[2];
      updateFlows(); vehicles(simT);
      g.device.queue.writeBuffer(bbs.buf, 0, bbData);
      bbs.hideTop = true;
      g.frame(meshes, flowB, bbs, undefined, window.SceneHook && SceneHook.draw ? hookDraw : undefined);
      if (fresh) { fresh = false; g.device.queue.onSubmittedWorkDone().then(() => { if (g) waiting(false); }, () => {}); }
      placeTags();
    }
    audio.step(simT, heldT > 6);
    if (!$("#stats").hidden) { stats.n++; stats.acc += rawDt; if (stats.acc > 0.5) { $("#stats").textContent = `${(stats.n / stats.acc).toFixed(0)} fps · GPU ${g && g.timing ? g.gpuMs.toFixed(2) + " ms" : "n/a"}`; stats.n = 0; stats.acc = 0; } }
    requestAnimationFrame(loop);
  }

  // ================= for other scripts =================
  window.CarlsbadDesal = {
    select: (id) => select(id, { fly: true }), view: (v) => setView(v === "2d" ? "2d" : "3d"), pathway: (p) => { if (PATHWAYS[p]) { S.pathway = p; updateLegend(); map2d.show(); } },
    set: (o) => { for (const k in o) if (k in MODEL.DOC) S.set[k] = k === "er" ? !!o[k] : clamp(+o[k], ...(MODEL.RANGE[k] || [-1e9, 1e9])); S.scenario = null; scenarios(); updateControls(); recompute(); },
    preset, setWeather: (o) => { if (o.hour != null) { S.hour = ((+o.hour % 24) + 24) % 24; $("#hour").value = S.hour; clockText(); } if (o.wind != null) S.wind = clamp(+o.wind, 0, 20); if (o.cloud != null) S.cloud = clamp(+o.cloud, 0, 1); recompute(); },
    camera: (n) => { if (VIEWS[n]) fly(VIEWS[n].pose); }, tour: (on = true) => tour(!!on), technical: (on = true) => technical(!!on), design: (d) => { const b = $(`[data-design="${d}"]`); if (b) b.click(); },
    get state() { const m = S.m; return JSON.parse(JSON.stringify({ settings: S.set, scenario: S.scenario, selected: S.sel, view: S.view, pathway: S.pathway, technical: S.tech, design: S.design, hour: S.hour, wind: S.wind, cloud: S.cloud, units: { flows: "MGD", salinity: "ppt", pressure: "bar", energy: "kWh/m³", power: "MW", salt: "t/day" }, model: Object.fromEntries(Object.entries(m).filter(([k]) => k !== "in")) })); },
    _bench: () => ({ frames: stats.frames, gpu: stats.gpu, done: !!window.__benchDone, timing: g?.timing }),
    _pose: (i) => { nav.pose(i); }, _cam: () => ({ x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch }), _frames: () => frameN, _menu: () => menuOpen, _touring: () => touring, _train: (o) => Object.assign(TRAIN, o), _sound: () => !audio.muted(), _routes: () => ({ rail: site.rail.map((t) => ({ from: [t.P[0][0], t.P[0][2]], to: [t.P[t.P.length - 1][0], t.P[t.P.length - 1][2]] })), lanes: site.lanes.flat().map((t) => t.P.map((p) => [p[0], p[2]])) }),
    _tourAt: (T) => { if (!touring) tour(true); tourHold = true; tourT = T; tourStep(0); }, _shotPose: (p) => { flight = null; touring = false; setCut(false); setPose(p); }, _cut: setCut,
    // for the click checks: where a line's trace points fall on screen (CSS px within the canvas)
    _flowPts: (id) => { const f = flowList.find((x) => x.id === id); if (!f || !view) return []; const W = g.W / devicePixelRatio, H = g.H / devicePixelRatio; return f.tr.P.map((q) => { GPU.project(view.vp, q[0], q[1], q[2], W, H, tmp3); return tmp3[2] > 0 ? [tmp3[0], tmp3[1]] : null; }).filter(Boolean); },
  };

  buildUI();
  if (SHOT) hideMenu();
  start3d().catch(no3d);
  if (BENCH) { hideMenu(); setTimeout(() => tour(true), 1500); }
})();
