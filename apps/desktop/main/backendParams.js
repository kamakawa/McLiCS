// Contrato do param.txt entre a interface e o simulador McLics (backend/src/io.cpp, read_input_file).
// Sem dependência do Electron, para poder ser testado com `npm test`.
const fs = require("fs");
const path = require("path");

// Mesmos padrões do simulador (backend/include/parameters.h): o que falta no arquivo aberto vale o que valeria nele.
function defaultParams() {
  return {
    Nx: "16",
    Ny: "16",
    Nz: "16",
    MCS: "100",
    MCT: "100",
    potential: "ll",
    Ti: "1.2",
    Tf: "0",
    dT: "-0.02",
    p0: "0",
    fn: "1",
    k11: "1",
    k22: "1",
    k33: "1",
    ic: "random",
    ic_file: "",
    phi_0: "",
    theta_0: "",
    p0_i: "",
    evol: "thermal",
    first_file: "",
    geometry: "bulk",
    boundary_file: "",
    xbound: "free",
    ybound: "free",
    zbound: "free",
    elecX: "",
    elecY: "",
    elecZ: "",
    elecA: "",
    Ei: "",
    Ef: "",
    dE: "",
    anchoring: [],
    // Parâmetros que o simulador aceita e a tela ainda não edita: são guardados e regravados como vieram.
    extra: {},
  };
}

// Nomes alternativos aceitos pelo simulador, e os que versões antigas da interface gravavam (elecEi, ...).
const ALIASES = {
  mode: "evol",
  first_file_number: "first_file",
  initial_output: "first_file",
  electric_field_x: "elecX",
  ef_x: "elecX",
  electric_field_y: "elecY",
  ef_y: "elecY",
  electric_field_z: "elecZ",
  ef_z: "elecZ",
  dielectric_anisotropy: "elecA",
  aniso_e: "elecA",
  initial_e: "Ei",
  elecei: "Ei",
  final_e: "Ef",
  elecef: "Ef",
  e_variation: "dE",
  elecde: "dE",
  quench_steps: "MCQ",
  dipolar_coupling: "elecP",
  polar_e: "elecP",
};

const EXTRA_KEYS = ["A", "B1", "C", "MCQ", "seed", "elecP", "radial"];
const FILE_KEYS = ["ic_file", "boundary_file"];
const ENUM_KEYS = ["potential", "ic", "evol", "geometry", "xbound", "ybound", "zbound"];

const CANONICAL = new Map(
  [...Object.keys(defaultParams()).filter((k) => k !== "anchoring" && k !== "extra"), ...EXTRA_KEYS].map(
    (k) => [k.toLowerCase(), k]
  )
);

function canonicalKey(key) {
  const k = key.toLowerCase();
  return ALIASES[k] || CANONICAL.get(k) || "";
}

// O simulador antigo tinha strong e strong_ghrl, com a mesma energia de rp: -W (n·e)^2.
function canonicalAnchoring(type) {
  const t = type.toLowerCase();
  return t === "strong" || t === "strong_ghrl" ? "rp" : t;
}

function unquote(value) {
  return value.replace(/^"(.*)"$/, "$1").trim();
}

// baseDir: pasta do arquivo aberto; caminhos relativos de ic_file/boundary_file são procurados nela.
function parseParamText(text, baseDir = "") {
  const params = defaultParams();
  const anchoringMap = new Map();

  for (const raw of String(text || "").replace(/\r/g, "").split("\n")) {
    const line = raw.replace(/(^|\s)#.*$/, "").trim();
    const parts = line.split(/\s+/);
    const key = parts[0].toLowerCase();
    if (!key || parts.length < 2) continue;

    // Ancoragem: "anchoring_type 0 homeotropic", "W 0 1", "phi_s 0 0", "theta_s 0 90"
    if (["anchoring_type", "w", "phi_s", "theta_s"].includes(key)) {
      const idx = Number(parts[1]);
      if (parts.length < 3 || Number.isNaN(idx)) continue;
      const cur = anchoringMap.get(idx) || { id: idx, type: "", W: "", phi_s: "", theta_s: "" };
      if (key === "anchoring_type") cur.type = canonicalAnchoring(parts[2]);
      else cur[key === "w" ? "W" : key] = parts[2];
      anchoringMap.set(idx, cur);
      continue;
    }

    const name = canonicalKey(key);
    if (!name) continue;

    let value = parts.slice(1).join(" ");
    if (FILE_KEYS.includes(name)) {
      value = unquote(line.slice(parts[0].length).trim());
      if (baseDir && !path.isAbsolute(value) && fs.existsSync(path.join(baseDir, value))) {
        value = path.join(baseDir, value);
      }
    }
    if (ENUM_KEYS.includes(name)) value = value.toLowerCase();
    // Quem escolhe CPU ou GPU é o botão da tela.
    if (name === "evol") value = value.replace(/gpu$/, "");

    if (EXTRA_KEYS.includes(name)) params.extra[name] = value;
    else params[name] = value;
  }

  params.anchoring = Array.from(anchoringMap.values()).sort((a, b) => a.id - b.id);
  return params;
}

// Ajusta o texto vindo da tela para ser executado em `workdir`:
//  - no modo GPU, acrescenta o sufixo GPU ao evol (no simulador é o sufixo, e não o executável, que escolhe a placa);
//  - copia ic_file e boundary_file para a pasta da execução com um nome fixo. O simulador lê um valor por linha até
//    o primeiro espaço, então um caminho como "C:\Users\Nome Sobrenome\..." nunca seria aberto.
function prepareParamText(text, { mode, workdir }) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const valueOf = (name) => {
    const line = lines.find((l) => l.trim().split(/\s+/)[0].toLowerCase() === name);
    return line ? line.trim().slice(name.length).trim() : "";
  };
  const used = {
    ic_file: valueOf("ic").toLowerCase() === "ic_file",
    boundary_file: valueOf("geometry").toLowerCase() === "custom",
  };

  const out = [];
  for (const line of lines) {
    const key = line.trim().split(/\s+/)[0].toLowerCase();

    if (key === "evol") {
      const base = valueOf("evol").replace(/gpu$/i, "");
      out.push(`evol  ${base}${mode === "gpu" ? "GPU" : ""}`);
    } else if (FILE_KEYS.includes(key)) {
      if (!used[key]) continue;
      const source = unquote(valueOf(key));
      if (!path.isAbsolute(source) || !fs.existsSync(source)) {
        throw new Error(`${key}: arquivo não encontrado (informe o caminho completo): ${source}`);
      }
      const name = `${key}.csv`;
      fs.copyFileSync(source, path.join(workdir, name));
      out.push(`${key}  ${name}`);
    } else {
      out.push(line);
    }
  }
  return out.join("\n");
}

module.exports = { defaultParams, parseParamText, prepareParamText };
