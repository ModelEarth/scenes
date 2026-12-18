/* "How these numbers are calculated": each number's kind, formula in words, the same formula as an expression (shown worked
   with the current numbers, and re-evaluated by the tests against the model), sources with pages, and assumptions. */
const CALC = (() => {
  const SRC = {
    pdf: { name: "San Diego Water Board, February 2020 maps and process schematic", url: "https://www.waterboards.ca.gov/sandiego/board_info/agendas/2020/feb/item5/Item5_SD2_Map.pdf" },
    order: { name: "Tentative Order R9-2026-0007 (draft permit)", url: "https://www.waterboards.ca.gov/sandiego/board_info/agendas/2026/december/item5/item5_sd1_revised_tentative_order.pdf" },
    sdcwa: { name: "San Diego County Water Authority, desalination", url: "https://www.sdcwa.org/?p=950" },
    pumps: { name: "Pumps & Systems, energy recovery devices", url: "https://www.pumpsandsystems.com/western-hemispheres-largest-seawater-desalination-plant-open-business" },
    coastal: { name: "Coastal Commission, 2008 (building size as proposed)", url: "https://documents.coastal.ca.gov/reports/2008/6/Th17a-6-2008.pdf" },
    petersen: { name: "Petersen et al., 2019, Water 11(2), 208", url: "https://www2.mdpi.com/2073-4441/11/2/208" },
    osm: { name: "OpenStreetMap contributors (ODbL 1.0)", url: "https://www.openstreetmap.org/copyright" },
  };
  const s = (k, page) => Object.assign({ page }, SRC[k]);
  // kind: set (a setting), sim (simulated/calculated), doc, measured, limit, assumed
  const ROWS = [
    // ---- settings
    { id: "product", group: "What you can set", name: "Drinking water made", unit: "MGD", kind: "set", expr: "product", words: "Set with the slider, from 20 to 60 MGD.", src: [s("order", "Attachment H.1, the 50 MGD example; Fact Sheet 2.1, up to 60 MGD")], note: "Documented while it's 50; assumed once you change it." },
    { id: "recovery", group: "What you can set", name: "Recovery", unit: "", kind: "set", expr: "recovery", words: "The share of filtered seawater that becomes drinking water.", src: [s("order", "Figure C-1: 100 MGD to the membranes makes 50 MGD")], note: "0.50 follows from Figure C-1." },
    { id: "dilutionSet", group: "What you can set", name: "Dilution asked for", unit: "MGD", kind: "set", expr: "dilutionSet", words: "Seawater sent around the plant to the discharge pond.", src: [s("order", "Figure C-1: 195 MGD")], note: "" },
    { id: "seaSal", group: "What you can set", name: "Sea salinity", unit: "ppt", kind: "set", expr: "seaSal", words: "How salty the lagoon's seawater is.", src: [s("pdf", "page 3: 33.5 ppt")], note: "Scripps Pier monthly means were 33.42 to 33.66 ppt, 2005 to 2025 (Order, Fact Sheet)." },
    { id: "er", group: "What you can set", name: "Energy recovery", unit: "", kind: "set", expr: "er ? 1 : 0", words: "On: 144 devices hand the brine's pressure back to incoming seawater.", src: [s("pumps", "")], note: "" },
    { id: "price", group: "What you can set", name: "Price of the water", unit: "$/acre-foot", kind: "assumed", expr: "price", words: "An assumed price, to illustrate the payments for the water.", src: [], note: "Assumed. The real price under the Water Authority's purchase agreement changes each year and isn't modeled here." },
    // ---- water
    { id: "feed", group: "Water", name: "Filtered seawater to the membranes", unit: "MGD", kind: "sim", expr: "product / recovery", words: "Drinking water ÷ recovery.", src: [s("order", "Figure C-1")], note: "" },
    { id: "brine", group: "Water", name: "Brine (concentrate)", unit: "MGD", kind: "sim", expr: "feed - product", words: "Filtered seawater − drinking water.", src: [s("pdf", "page 3: up to 67 MGD at 65 ppt")], note: "" },
    { id: "backwash", group: "Water", name: "Filter backwash", unit: "MGD", kind: "sim", expr: "product * 0.08", words: "Drinking water × 0.08.", src: [s("order", "Figure C-1: 4 MGD with 50 MGD made")], note: "The 0.08 ratio is from one example, assumed to hold at other rates." },
    { id: "plantIntake", group: "Water", name: "Seawater into the plant", unit: "MGD", kind: "sim", expr: "feed + backwash", words: "Filtered seawater + backwash.", src: [s("pdf", "page 3: up to 127 MGD")], note: "" },
    { id: "dilution", group: "Water", name: "Dilution water", unit: "MGD", kind: "sim", expr: "Math.max(0, Math.min(dilutionSet, 299 - plantIntake))", words: "The dilution asked for, but no more than 299 − seawater into the plant: the intake limit comes first.", src: [s("order", "intake limit 299 MGD")], note: "" },
    { id: "intake", group: "Water", name: "Seawater taken in", unit: "MGD", kind: "sim", expr: "plantIntake + dilution", words: "Seawater into the plant + dilution.", src: [s("order", "limit 299 MGD")], note: "" },
    { id: "discharge", group: "Water", name: "Returned to the ocean", unit: "MGD", kind: "sim", expr: "brine + backwash + dilution", words: "Brine + backwash + dilution.", src: [s("pdf", "page 3: up to 249 MGD")], note: "" },
    { id: "waste", group: "Water", name: "Brine waste", unit: "MGD", kind: "sim", expr: "brine + backwash", words: "Brine + backwash.", src: [s("order", "limit 67 MGD on any day")], note: "" },
    // ---- salt
    { id: "brineSal", group: "Salt", name: "Brine salinity", unit: "ppt", kind: "sim", expr: "(feed * seaSal - product * 0.2) / brine", words: "(Filtered seawater × sea salinity − drinking water × 0.2) ÷ brine.", src: [s("pdf", "page 3: 65 ppt")], note: "Assumes 0.2 ppt of salt is left in the drinking water." },
    { id: "dischargeSal", group: "Salt", name: "Discharge salinity", unit: "ppt", kind: "sim", expr: "(brine * brineSal + (backwash + dilution) * seaSal) / discharge", words: "(Brine × brine salinity + (backwash + dilution) × sea salinity) ÷ returned to the ocean.", src: [s("order", "limit 42 ppt daily average at M-002; highest measured 41.9 ppt, Table F-2")], note: "Backwash is taken as seawater salinity." },
    { id: "saltIn", group: "Salt", name: "Salt taken in", unit: "t/day", kind: "sim", expr: "intake * 3785.41 * 1.025 * seaSal / 1000", words: "Seawater taken in × 3,785.41 m³ per MG × 1.025 t/m³ × salinity ÷ 1,000.", src: [], note: "" },
    { id: "saltOut", group: "Salt", name: "Salt returned to the ocean", unit: "t/day", kind: "sim", expr: "discharge * 3785.41 * 1.025 * dischargeSal / 1000", words: "Returned to the ocean × 3,785.41 × 1.025 × discharge salinity ÷ 1,000.", src: [], note: "Salt in = salt returned + salt in the drinking water (the tests check this balance)." },
    // ---- energy
    { id: "pressure", group: "Energy", name: "Membrane pressure", unit: "bar", kind: "sim", expr: "0.76 * brineSal * (18 + 273.15) / 298.15 + 8", words: "0.76 × brine salinity × (18 + 273.15) ÷ 298.15 + 8.", src: [], note: "Osmotic pressure of the brine at 18 °C, plus 8 bar of driving pressure (assumed)." },
    { id: "reused", group: "Energy", name: "Pressure energy reused", unit: "", kind: "sim", expr: "er ? 0.95 * (1 - recovery) : 0", words: "0.95 × (1 − recovery) with energy recovery on, or 0 with it off.", src: [s("pumps", "")], note: "95% device efficiency, assumed." },
    { id: "energy", group: "Energy", name: "Energy per cubic meter", unit: "kWh/m³", kind: "sim", expr: "pressure * (1 - reused) / recovery / 36 / 0.88 + 1.6", words: "Pressure × (1 − reused) ÷ recovery ÷ 36 ÷ 0.88 + 1.6.", src: [], note: "88% pump efficiency and 1.6 kWh/m³ for everything besides the membrane pumps, assumed." },
    { id: "power", group: "Energy", name: "Electric power", unit: "MW", kind: "sim", expr: "energy * product * 3785.41 / 24 / 1000", words: "Energy × drinking water × 3,785.41 ÷ 24 ÷ 1,000.", src: [], note: "The plant runs around the clock, so time of day doesn't change it here." },
    // ---- people and money
    { id: "people", group: "People and payments", name: "People supplied", unit: "people", kind: "sim", expr: "product * 8000", words: "Drinking water × 8,000 people for each MGD.", src: [s("sdcwa", "about 400,000 people at 50 MGD")], note: "" },
    { id: "acreFeet", group: "People and payments", name: "Water sold", unit: "acre-feet/day", kind: "sim", expr: "product * 3.06889", words: "Drinking water × 3.06889 acre-feet per million gallons.", src: [], note: "" },
    { id: "money", group: "People and payments", name: "Payments for the water", unit: "$/day", kind: "assumed", expr: "acreFeet * price", words: "Acre-feet a day × the assumed price.", src: [], note: "Illustrative: the price is assumed." },
    // ---- other systems
    { id: "traffic", group: "The site's other systems", name: "Carlsbad Boulevard traffic", unit: "vehicles/h", kind: "assumed", expr: "24000 * share / 100", words: "An assumed 24,000 vehicles a day × this hour's share of a typical day.", src: [s("osm", "Carlsbad Boulevard is mapped as a primary road")], note: "Illustrative. No count for this stretch is used; it follows the time of day." },
    { id: "trucks", group: "The site's other systems", name: "Chemical deliveries", unit: "trucks/day", kind: "assumed", expr: "12 * product / 50", words: "An assumed 12 trucks a day at 50 MGD, in proportion to the water made.", src: [], note: "Illustrative." },
    { id: "trains", group: "The site's other systems", name: "Trains on the San Diego Subdivision", unit: "trains/h", kind: "assumed", expr: "trains", words: "About 3 an hour by day, fewer in the evening and at night (assumed).", src: [s("osm", "the rail line")], note: "Illustrative. Not a timetable." },
  ];
  // variables available to an expression: the model's outputs, the settings, and this hour's traffic share
  function scope(m) { const o = Object.assign({}, m.in, m, { er: !!m.in.er, share: m.traffic / 240 }); delete o.in; delete o.over; delete o.balance; return o; }
  function evalRow(r, m) { const sc = scope(m); return Function(...Object.keys(sc), "return (" + r.expr + ")")(...Object.values(sc)); }
  // the expression with its names replaced by the current numbers
  function worked(r, m, fmt) {
    const sc = scope(m);
    return r.expr.replace(/Math\.max|Math\.min|\b[a-zA-Z_]\w*\b/g, (w) => (w.startsWith("Math.") ? w.slice(5) : w in sc ? (typeof sc[w] === "boolean" ? (sc[w] ? "on" : "off") : fmt(sc[w])) : w)).replace(/\?/g, " ? ").replace(/ : /g, " : ");
  }
  return { SRC, ROWS, evalRow, worked };
})();
if (typeof module !== "undefined") module.exports = CALC;
