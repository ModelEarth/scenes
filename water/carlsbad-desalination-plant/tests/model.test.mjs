// node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const MODEL = require("../src/model.js"), CALC = require("../src/calc.js");
const near = (a, b, e = 1e-9, msg) => assert.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${msg}: ${a} vs ${b}`);

test("baseline matches the permit's 50 MGD example", () => {
  const m = MODEL.run();
  near(m.plantIntake, 104, 1e-9, "into plant"); near(m.dilution, 195, 1e-9, "dilution"); near(m.intake, 299, 1e-9, "intake");
  near(m.discharge, 249, 1e-9, "discharge"); near(m.waste, 54, 1e-9, "waste");
  assert.ok(m.dischargeSal < 42 && m.dischargeSal > 40, "salinity " + m.dischargeSal);
});
test("water and salt balance in every scenario and across the settings", () => {
  const cases = Object.values(MODEL.SCENARIOS).map((s) => s.set);
  for (let p = 20; p <= 60; p += 10) for (let r = 0.4; r <= 0.55; r += 0.05) for (const d of [0, 60, 195, 240]) cases.push({ product: p, recovery: r, dilution: d, seaSal: 32 + p / 20 });
  for (const c of cases) {
    const m = MODEL.run(c);
    near(m.balance.water, 0, 1e-9, "water"); near(m.saltIn, m.saltOut + m.saltWater, 1e-9, "salt");
    assert.ok(m.intake <= MODEL.LIMIT.intake + 1e-9, "intake limit comes first");
    assert.ok(m.dilution >= 0);
  }
});
test("scenarios land where the facts say", () => {
  const max = MODEL.run(MODEL.SCENARIOS.max.set), low = MODEL.run(MODEL.SCENARIOS.low.set), noer = MODEL.run(MODEL.SCENARIOS.noer.set), base = MODEL.run();
  assert.ok(max.dischargeSal < 42 && max.dischargeSal > 41.5, "max just under: " + max.dischargeSal);
  assert.ok(low.over.dischargeSal, "too little dilution is over the limit");
  assert.ok(noer.energy > base.energy + 1, "no energy recovery costs more");
});
test("every calculation row re-evaluates to the model's value", () => {
  for (const set of [{}, MODEL.SCENARIOS.max.set, MODEL.SCENARIOS.low.set, MODEL.SCENARIOS.noer.set, { product: 33, recovery: 0.43, dilution: 120, seaSal: 35.1, hour: 8.5, price: 2200 }]) {
    const m = MODEL.run(set), sc = Object.assign({}, m.in, m);
    for (const r of CALC.ROWS) {
      const got = CALC.evalRow(r, m), want = r.id === "er" ? (m.in.er ? 1 : 0) : sc[r.id];
      assert.ok(typeof want === "number" || typeof want === "boolean", "model has " + r.id);
      near(got, +want, 1e-9, r.id);
      const w = CALC.worked(r, m, (v) => (+v).toFixed(3));
      assert.ok(!/[a-zA-Z]{3,}/.test(w.replace(/\b(max|min|on|off)\b/g, "")), "worked formula has numbers only: " + r.id + " " + w);
    }
  }
});
