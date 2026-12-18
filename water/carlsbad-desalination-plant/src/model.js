/* The water, salt and energy balance: a pure function from the settings to every number the page shows, with units.
   Formulas from the facts (builder/config/carlsbad/README.md, "A water, salt and energy balance").
   Flows in MGD (million US gallons a day), salinity in ppt. Also the site's other systems, which are illustrative. */
const MODEL = (() => {
  const DOC = { product: 50, recovery: 0.5, dilution: 195, seaSal: 33.5, er: true, price: 3000 }; // documented baseline (price is assumed)
  const RANGE = { product: [20, 60, 1], recovery: [0.4, 0.55, 0.01], dilution: [0, 240, 1], seaSal: [32, 36, 0.1], price: [1500, 4500, 50] };
  const LIMIT = { intake: 299, dischargeSal: 42, waste: 67 };
  const K = { residual: 0.2, pumpEff: 0.88, erEff: 0.95, drive: 8, tempC: 18, other: 1.6, backwash: 0.08, perMGD: 8000, m3: 3785.41, rho: 1.025, afPerMG: 3.06889 };
  const salt = (mgd, ppt) => mgd * K.m3 * K.rho * ppt / 1000; // metric tons a day
  // traffic on Carlsbad Boulevard by hour (share of the day's vehicles): a typical coastal arterial, assumed
  const DAY = [0.8, 0.5, 0.4, 0.4, 0.7, 1.6, 3.6, 6.2, 6.6, 5.4, 5.0, 5.4, 5.8, 5.8, 6.0, 6.6, 7.4, 7.8, 6.8, 5.2, 4.0, 3.2, 2.4, 1.4];
  function run(s = {}) {
    const v = Object.assign({}, DOC, s);
    const product = v.product, recovery = v.recovery;
    const feed = product / recovery;
    const brine = feed - product;
    const backwash = product * K.backwash;
    const plantIntake = feed + backwash;
    const dilution = Math.max(0, Math.min(v.dilution, LIMIT.intake - plantIntake));
    const discharge = brine + backwash + dilution;
    const intake = plantIntake + dilution;
    const waste = brine + backwash;
    const brineSal = (feed * v.seaSal - product * K.residual) / brine;
    const dischargeSal = (brine * brineSal + (backwash + dilution) * v.seaSal) / discharge;
    const pressure = 0.76 * brineSal * (K.tempC + 273.15) / 298.15 + K.drive;
    const reused = v.er ? K.erEff * (1 - recovery) : 0;
    const energy = pressure * (1 - reused) / recovery / 36 / K.pumpEff + K.other;
    const power = energy * product * K.m3 / 24 / 1000;
    const people = product * K.perMGD;
    const saltIn = salt(intake, v.seaSal), saltOut = salt(discharge, dischargeSal), saltWater = salt(product, K.residual);
    const acreFeet = product * K.afPerMG;
    const money = acreFeet * v.price;
    // other systems, by the hour (illustrative)
    const hour = ((v.hour ?? 22) % 24 + 24) % 24, h0 = Math.floor(hour), hf = hour - h0;
    const share = DAY[h0] * (1 - hf) + DAY[(h0 + 1) % 24] * hf;
    const traffic = 24000 * share / 100; // vehicles an hour, both ways, from an assumed 24,000 a day
    const trains = hour >= 5 && hour < 23 ? (hour >= 6 && hour < 20 ? 3 : 1.5) : 0.5; // trains an hour, assumed
    const trucks = 12 * product / 50; // chemical deliveries a day, assumed to scale with output
    const online = 1;
    return {
      in: v, feed, brine, backwash, plantIntake, dilution, dilutionSet: v.dilution, dilutionCut: v.dilution - dilution, discharge, intake, waste,
      brineSal, dischargeSal, pressure, reused, energy, power, people, saltIn, saltOut, saltWater, acreFeet, money, traffic, trains, trucks, online,
      over: { intake: intake > LIMIT.intake + 1e-9, dischargeSal: dischargeSal > LIMIT.dischargeSal, waste: waste > LIMIT.waste },
      balance: { water: intake - (discharge + product), salt: saltIn - (saltOut + saltWater) },
    };
  }
  const SCENARIOS = {
    baseline: { name: "Documented baseline", sym: "◎", line: "The permit's 50 MGD example", set: { product: 50, recovery: 0.5, dilution: 195, seaSal: 33.5, er: true } },
    max: { name: "Most it can make", sym: "▲", line: "60 MGD, just under the salt limit", set: { product: 60, recovery: 0.5, dilution: 178, seaSal: 33.5, er: true } },
    low: { name: "Too little dilution", sym: "!", line: "What if: saltier than allowed", set: { product: 50, recovery: 0.5, dilution: 40, seaSal: 33.5, er: true } },
    noer: { name: "No energy recovery", sym: "⚡", line: "What if: the pumps do all the work", set: { product: 50, recovery: 0.5, dilution: 195, seaSal: 33.5, er: false } },
  };
  return { run, DOC, RANGE, LIMIT, K, SCENARIOS, salt };
})();
if (typeof module !== "undefined") module.exports = MODEL;
