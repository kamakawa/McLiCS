import test from "node:test";
import assert from "node:assert/strict";
import {
  availableCharts,
  averageReplicas,
  heatCapacitySeries,
  parsePoDat,
  quantitySeries,
  summarize,
  toPoDat,
} from "../src/utils/poData.js";
import { axisTicks } from "../src/utils/ticks.js";

const COOLING = "T S varS E varE\n1.2 0.1 0.01 -1 0.04\n1.1 0.4 0.01 -2 0.40\n1.0 0.7 0.01 -3 0.04\n";
const BULK = { Nx: "10", Ny: "10", Nz: "10", geometry: "bulk" };

test("lê po.dat com um ponto só e ignora a linha pela metade", () => {
  assert.equal(parsePoDat("ii S varS E varE\n0 0.5 0 -3 0\n").rows.length, 1);
  assert.equal(parsePoDat(COOLING + "0.9 0.8").rows.length, 3);
  assert.equal(parsePoDat("T S varS E varE\n"), null);
});

test("o tipo de varredura vem da primeira coluna", () => {
  assert.equal(parsePoDat(COOLING).sweep, "temperature");
  assert.equal(parsePoDat("field S varS E varE\n0 1 0 1 0").sweep, "field");
  assert.equal(parsePoDat("ii S varS E varE\n0 1 0 1 0").sweep, "block");
});

test("resfriamento: o resumo segue a ordem da simulação, não a do eixo", () => {
  const d = summarize(parsePoDat(COOLING), BULK);
  assert.equal(d.direction, "down");
  assert.deepEqual([d.S.first, d.S.last], [0.1, 0.7]);
  assert.deepEqual([d.E.first, d.E.last], [-1, -3]);
  assert.equal(d.cvPeak.x, 1.1);
});

test("C_V = N var(e)/T², com e = E/2, só em bulk sem campo", () => {
  const table = parsePoDat(COOLING);
  const at = heatCapacitySeries(table, BULK).find((p) => p.x === 1);
  assert.ok(Math.abs(at.y - (1000 * 0.04) / 4) < 1e-9);
  assert.equal(heatCapacitySeries(table, { ...BULK, geometry: "slab" }).length, 0);
  assert.equal(heatCapacitySeries(table, { ...BULK, elecA: "0.1" }).length, 0);
});

test("gráficos para as colunas extras", () => {
  const table = parsePoDat("T S varS E varE P dtheta divn Sr_sph Pr_sph\n1 .1 0 -1 0 .2 .3 -.1 .5 .6\n.9 .1 0 -1 0 .2 .3 -.1 .5 .6");
  assert.deepEqual(
    availableCharts(table, { ...BULK, geometry: "sphere" }).map((c) => c.id),
    ["S", "E", "P", "dtheta", "divn", "Sr_sph", "Pr_sph"]
  );
  assert.equal(quantitySeries(table, "P")[0].lo, null);
});

test("média de réplicas: lei da variância total", () => {
  const a = parsePoDat("T S varS E varE\n1 0.2 0.01 -1 0.1\n");
  const b = parsePoDat("T S varS E varE\n1 0.4 0.03 -3 0.3\n");
  const { table } = averageReplicas([a, b]);
  const expected = [1, 0.3, 0.03, -2, 1.2];
  table.rows[0].forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 1e-12));
  assert.equal(toPoDat(table), "T S varS E varE\n1 0.3 0.03 -2 1.2\n");
  assert.equal(averageReplicas([a]).error, "replicasFew");
  assert.equal(averageReplicas([a, parsePoDat("T S varS E varE\n2 0 0 0 0")]).error, "replicasPoints");
});

test("marcas dos eixos: valores redondos, e inteiras para blocos", () => {
  assert.deepEqual(axisTicks(0, 3, 5, true), [0, 1, 2, 3]);
  assert.deepEqual(axisTicks(2, 2, 5), [2]);
  assert.deepEqual(axisTicks(1.02, 1.24, 5), [1.1, 1.2]);
  assert.deepEqual(axisTicks(-0.03, 0.58, 6), [0, 0.2, 0.4]);
});
