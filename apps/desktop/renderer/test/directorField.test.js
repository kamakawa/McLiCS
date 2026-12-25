import test from "node:test";
import assert from "node:assert/strict";
import { buildDirectorFieldTimeline, parseDirectorFieldCSV } from "../src/utils/directorField.js";

const files = ["po.dat", "director_field_90.csv", "director_field_120.csv", "director_field_-5.csv", "ic.csv"].map((path) => ({ path, mtimeMs: 1 }));
const order = (params) => buildDirectorFieldTimeline(files, params).map((f) => f.path.match(/-?\d+/)[0]);

test("snapshots na ordem da simulação, sem depender da data dos arquivos", () => {
  assert.deepEqual(order({ evol: "thermal", Ti: "1.2", Tf: "-0.05" }), ["120", "90", "-5"]);
  assert.deepEqual(order({ evol: "electric", Ei: "0", Ef: "1.2", Ti: "1", Tf: "0" }), ["-5", "90", "120"]);
  assert.deepEqual(order({ evol: "step", Ti: "1", Tf: "0" }), ["-5", "90", "120"]);
});

test("snapshot lido pela metade não quebra", () => {
  const r = parseDirectorFieldCSV("x,y,z,nx,ny,nz,S,pt\n0,0,0,0,0,1,0.9,1\n1,0,0,0,");
  assert.equal(r.ok, true);
  assert.equal(r.count, 1);
});
