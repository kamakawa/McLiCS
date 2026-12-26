import test from "node:test";
import assert from "node:assert/strict";
import {
  buildParamTxt,
  defaultParams,
  differingKeys,
  fitAnchoring,
  isNumber,
  runSize,
  surfaceCount,
  sweepPoints,
  validateParams,
} from "../src/utils/params.js";
import { PRESETS, presetParams } from "../src/data/presets.js";
import { buildGeometry, geometryParams } from "../src/utils/geometryFiles.js";

const make = (patch) => ({ ...defaultParams(), ...patch });
const errorKeys = (patch, files) => {
  const { errors } = validateParams(make(patch), files);
  return Object.fromEntries(Object.entries(errors).map(([k, e]) => [k, e.key]));
};

test("padrões são válidos", () => {
  assert.equal(validateParams(defaultParams()).ok, true);
});

test("números com vírgula ou texto são recusados", () => {
  for (const v of ["1", "-0.05", ".5", "1e-3", "+2"]) assert.ok(isNumber(v), v);
  for (const v of ["1,5", "abc", "", "1e", "0x10"]) assert.ok(!isNumber(v), v);
});

test("regras que o simulador recusa aparecem antes de executar", () => {
  assert.deepEqual(errorKeys({ dT: "0.05" }), { dT: "errStepSign" });
  assert.deepEqual(errorKeys({ dT: "0" }), { dT: "errStepZero" });
  assert.deepEqual(errorKeys({ Nx: "21" }), { Nx: "errOdd" });
  assert.deepEqual(errorKeys({ k11: "4" }), { k11: "errElastic" });
  assert.deepEqual(errorKeys({ ic: "cholesteric" }), { p0_i: "errPitch" });
  assert.deepEqual(errorKeys({ evol: "electric", Ei: "0", Ef: "1", dE: "0.1" }), { elecA: "errNoCoupling" });
  assert.deepEqual(errorKeys({ elecA: "0.1" }), { elecX: "errNoDirection" });
  assert.deepEqual(errorKeys({ geometry: "sphere" }), { Nz: "errSphere" });
  assert.deepEqual(errorKeys({ geometry: "custom" }), { boundary_file: "errRequired" });
  assert.deepEqual(
    errorKeys({ ic: "ic_file", ic_file: "/a.csv" }, { ic: { size: [16, 16, 16] } }),
    { ic_file: "errFileGrid" }
  );
});

test("campo sem efeito não bloqueia nem vai para o param.txt com valor inválido", () => {
  const p = make({ potential: "ll", k11: "abc" });
  assert.equal(validateParams(p).ok, true);
  assert.doesNotMatch(buildParamTxt(p), /k11/);
});

test("uma ancoragem por superfície", () => {
  assert.equal(surfaceCount(make({ geometry: "slab" })), 2);
  assert.equal(surfaceCount(make({ geometry: "custom" })), null);
  assert.equal(surfaceCount(make({ geometry: "custom" }), { surfaces: 3 }), 3);
  const extra = [0, 1, 2].map((id) => ({ id, type: "fg", W: "2" }));
  assert.equal(fitAnchoring(extra, 2).length, 2);
  assert.equal((buildParamTxt(make({ geometry: "slab" })).match(/anchoring_type/g) || []).length, 2);
  assert.doesNotMatch(buildParamTxt(make({ anchoring: extra })), /anchoring_type/);
});

test("pontos da varredura", () => {
  assert.equal(sweepPoints(make({ Ti: "1.3", Tf: "0.5", dT: "-0.05" })), 17);
  assert.equal(sweepPoints(make({ evol: "step", fn: "7" })), 7);
  assert.equal(sweepPoints(make({ dT: "0.1" })), null);
  assert.equal(runSize(make({ evol: "quench", fn: "2", MCT: "10", MCS: "5", MCQ: "" })).sweeps, 50);
});

test("réplicas diferem só na semente", () => {
  assert.deepEqual(differingKeys([make({ seed: "1" }), make({ seed: "2", Ti: "1.30" })]), ["seed"]);
  // k11 não tem efeito no potencial ll
  assert.deepEqual(differingKeys([make({ potential: "ll" }), make({ potential: "ll", k11: "9" })]), []);
});

test("exemplos do artigo passam na validação", () => {
  for (const preset of PRESETS) {
    const p = presetParams(preset);
    const files = {};
    if (preset.geometry) {
      const g = buildGeometry(preset.geometry);
      Object.assign(p, geometryParams(preset.geometry.shape, g.size), { boundary_file: "/g.csv" });
      files.geometry = { size: g.size, surfaces: g.surfaces };
    }
    const v = validateParams(p, files);
    assert.ok(v.ok, `${preset.id}: ${JSON.stringify([v.errors, v.anchorErrors])}`);
  }
});
