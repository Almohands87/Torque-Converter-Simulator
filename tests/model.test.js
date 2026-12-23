// Checks on the converter, heat and launch models. Run with: node --test tests/model.test.js
// Needs Node 18 or later and no packages.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = name => fs.readFileSync(path.join(__dirname, '..', 'src', name), 'utf8');
const M = new Function(['base.js', 'physics.js', 'thermal.js'].map(src).join('\n') + `
  return {RPMK, DEF, CONV, ENGS, E, V, K, JOBS, LIMC, design, metrics, solve, fluid, engFit, tFull, launch,
          uaAir, gearLoss, heatStep, settleT, sizeOf};`)();

const IMPERIAL = Math.sqrt(1.35582);              // K in rpm/√(N·m) to rpm/√(lb·ft)
const near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, `${what}: got ${got.toFixed(3)}, expected ${want} ± ${tol}`);
const useEngine = k => { M.E.c = [...M.ENGS[k].c]; M.E.red = M.ENGS[k].red; M.engFit(); };
useEngine('v6');
const converter = p => { const g = M.design(p); return [g, M.metrics(g)]; };
const slipHeat = (g, ne, nt) => { const we = ne / M.RPMK, wt = nt / M.RPMK, f = M.fluid(g, we, wt); return [(f.Tp * we - f.Tt * wt) / 1000, f.Tt * wt / 1000]; };

test('capacity follows n²D⁵: K-factor goes with diameter to the power -2.5', () => {
  const [, a] = converter({ ...M.DEF, D: 265 }), [, b] = converter({ ...M.DEF, D: 298 });
  near(b.K0 / a.K0, (265 / 298) ** 2.5, 0.002, 'K ratio');
});

test('K-factor matches published converters', () => {
  const k = D => converter({ ...M.DEF, D })[1].K0 * IMPERIAL;
  assert.ok(k(298) >= 110 && k(298) <= 142, `298 mm: ${k(298).toFixed(0)}, GM codes 110 to 142`);
  near(k(273), 135, 0.05 * 135, '273 mm against Chrysler 10.75 in');
});

test('stock converter behind the V6', () => {
  useEngine('v6');
  const [, m] = converter(M.CONV.stock);
  near(m.stall, 2263, 5, 'stall speed, rpm');
  near(m.TR0, 2.10, 0.01, 'stall torque ratio');
  near(m.srC, 0.84, 0.011, 'coupling point, speed ratio');
});

test('torque and energy balance for every preset, from stall to coupling', () => {
  for (const key in M.CONV) {
    const g = M.design(M.CONV[key]);
    for (let sr = 0; sr < 0.99; sr += 0.03) {
      const wp = 2500 / M.RPMK, f = M.fluid(g, wp, sr * wp);
      near(f.Tt + f.Ts - f.Tp, 0, 1e-6 * Math.max(1, f.Tp), `${key} at ${sr.toFixed(2)}: impeller = turbine + stator reaction`);
      assert.ok(f.Tt * sr * wp <= f.Tp * wp + 1e-6, `${key} at ${sr.toFixed(2)}: more power out than in`);
    }
  }
});

test('air cooler is within 12% of the Hayden ratings', () => {
  // plates, BTU/h at 1 and at 5 US gal/min, oil 100 °F hotter than the air
  for (const [plates, at1, at5] of [[7, 5200, 10400], [14, 7900, 18500], [21, 9600, 20800], [28, 10000, 23500]]) {
    for (const [gpm, rated] of [[1, at1], [5, at5]]) {
      const w = 0.106 * gpm, btu = w * (1 - Math.exp(-M.uaAir(plates, gpm, 1) / w)) * 55.56 * 3412.14;
      near(btu / rated, 1, 0.12, `${plates} plates at ${gpm} gpm, share of the rating`);
    }
  }
});

test('heat in equals heat out plus what warms the fluid, and nothing warms once settled', () => {
  const g = M.design(M.CONV.stock), [q, out] = slipHeat(g, 2200, 1183), qg = M.gearLoss(out, 2200);
  const step = M.heatStep({ c: 105, s: 84 }, q, qg, 2200, 43, 0.01);
  near(step.rad + step.air + step.box + step.fluid, q + qg, 1e-9, 'heat balance, kW');
  const end = M.settleT(q, qg, 2200, 43);
  near(M.heatStep({ ...end }, q, qg, 2200, 43, 0.01).fluid, 0, 1e-6, 'heat into settled fluid, kW');
});

test('no cooler size saves a long stall', () => {
  useEngine('v6');
  const [g, m] = converter(M.CONV.stock), [q, out] = slipHeat(g, m.stall, 0), qg = M.gearLoss(out, m.stall);
  for (const n of [0, 14, 28]) {
    const T = { c: 92, s: 85 }; let t = 0;
    while (T.c <= M.LIMC && t < 60) { M.heatStep(T, q, qg, m.stall, 0, 0.05, { ...M.K, n }); t += 0.05; }
    near(t, 11, 1.5, `seconds to ${M.LIMC} °C with ${n} plates`);
  }
});

test('cooler size for each converter and job, V6 example, 45 °C outside', () => {
  useEngine('v6');
  // plates for traffic, highway, towing uphill, drag strip; -1 means more than 40
  const want = { stock: [5, 0, 39, 18], tow: [9, 0, 19, 16], street: [4, 0, -1, 17], high: [4, 1, -1, 16], race: [7, 2, -1, 18] };
  for (const key in want) {
    const [g, m] = converter(M.CONV[key]);
    const got = M.JOBS.map(j => M.sizeOf(j.f(g, m), j.kmh, j.max).p);
    assert.deepEqual(got, want[key], key);
  }
});

test('quarter-mile trap speed is within 3% of the power-to-weight rule', () => {
  for (const key of ['v6', 'v8']) {
    useEngine(key);
    const [g, m] = converter(M.CONV.stock), run = M.launch(g, m);
    let hp = 0; for (let n = 1000; n <= M.E.red; n += 50) hp = Math.max(hp, M.tFull(n) * n / M.RPMK / 745.7);
    near(run.sp[4][1] / 1.609 / (234 * Math.cbrt(hp / (M.V.m * 2.2046))), 1, 0.03, `${key} trap speed, share of the rule`);
  }
});
