const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { parseParamText, prepareParamText, inspectCsv } = require("../backendParams");

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "mclics com espaço "));

test("arquivos da interface antiga: elecEi/elecEf/elecdE, nk e strong", () => {
  const p = parseParamText(
    "nk 1\nelecEi 0\nelecEf 2\nelecdE 0.5\nanchoring_type 0 strong_ghrl\nW 0 3\nphi_s 0 0\ntheta_s 0 90\n"
  );
  assert.deepEqual([p.Ei, p.Ef, p.dE], ["0", "2", "0.5"]);
  assert.equal("nk" in p, false);
  assert.deepEqual(p.anchoring, [{ id: 0, type: "rp", W: "3", phi_s: "0", theta_s: "90" }]);
});

test("nomes alternativos, maiúsculas, comentários e sufixo GPU", () => {
  const p = parseParamText("NX 30 # rede\nmode quenchGPU\nfirst_file_number 4\nseed 7\nquench_steps 50\nA 2\n");
  assert.equal(p.Nx, "30");
  assert.equal(p.evol, "quench");
  assert.equal(p.first_file, "4");
  assert.deepEqual([p.seed, p.MCQ, p.A], ["7", "50", "2"]);
  assert.deepEqual(p.ignored, []);
});

test("o modo escolhido na tela define o sufixo do evol", () => {
  const workdir = tmp();
  assert.match(prepareParamText("evol  thermal\n", { mode: "gpu", workdir }), /^evol {2}thermalGPU$/m);
  assert.match(prepareParamText("evol  thermalGPU\n", { mode: "cpu", workdir }), /^evol {2}thermal$/m);
});

test("ic_file e boundary_file com espaço no caminho são copiados para a execução", () => {
  const src = tmp();
  const workdir = tmp();
  const file = path.join(src, "minha ic.csv");
  fs.writeFileSync(file, "x,y,z,nx,ny,nz\n");
  const out = prepareParamText(`ic  ic_file\nic_file  "${file}"\ngeometry  bulk\nboundary_file  sobra.csv\n`, {
    mode: "cpu",
    workdir,
  });
  assert.match(out, /^ic_file {2}ic_file\.csv$/m);
  assert.doesNotMatch(out, /boundary_file/);
  assert.ok(fs.existsSync(path.join(workdir, "ic_file.csv")));
  assert.throws(
    () => prepareParamText("geometry custom\nboundary_file nao_existe.csv\n", { mode: "cpu", workdir }),
    /boundary_file/
  );
  assert.equal(parseParamText("ic ic_file\nic_file minha ic.csv\n", src).ic_file, file);
});

test("linhas que o simulador não conhece são informadas, exceto nk", () => {
  const p = parseParamText("nk 1\nfoo 3\npotential Gruhn-Hess\nradial Sphere\n");
  assert.deepEqual(p.ignored, ["foo 3"]);
  assert.deepEqual([p.potential, p.radial], ["ghrl", "sphere"]);
});

test("inspectCsv diz a rede e o número de superfícies", () => {
  const file = path.join(tmp(), "geo.csv");
  fs.writeFileSync(file, "x,y,z,nx,ny,nz,pt\n0,0,0,0,0,0,1\n4,6,8,1,0,0,3\n");
  assert.deepEqual(inspectCsv(file), { size: [5, 7, 9], surfaces: 2 });
  assert.match(inspectCsv(`${file}x`).error, /fileNotFound/);
});
