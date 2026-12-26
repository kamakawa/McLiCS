// Parâmetros da tela de configuração: padrões, texto do param.txt e as mesmas regras de validação do simulador
// (backend/src/io.cpp, validate_parameters; backend/src/geometry.cpp, Boundary_Init). Sem React, para ter testes.

export const OPTIONS = {
  potential: ["ll", "ghrl", "pear"],
  ic: ["random", "homogeneous", "cholesteric", "ic_file"],
  evol: ["thermal", "step", "quench", "electric"],
  geometry: ["bulk", "slab", "sphere", "custom"],
  xbound: ["free", "periodic"],
  ybound: ["free", "periodic"],
  zbound: ["free", "periodic"],
  radial: ["sphere", "cylinder", "both", "none"],
  anchoring_type: ["homeotropic", "rp", "rp_tangent", "fg", "homeotropic_ghrl", "rp_ghrl", "fg_ghrl"],
};

// Tipos com eixo fácil próprio; os demais ignoram theta_s e phi_s.
export const ANGLE_TYPES = new Set(["rp", "rp_tangent", "rp_ghrl"]);

export function anchoringOptions(potential) {
  // Os tipos *_ghrl usam os coeficientes que o simulador só calcula com o potencial ghrl.
  return OPTIONS.anchoring_type.filter((t) => potential === "ghrl" || !t.endsWith("_ghrl"));
}

export function defaultParams() {
  return {
    Nx: "20",
    Ny: "20",
    Nz: "10",
    MCS: "1000",
    MCT: "20000",
    MCQ: "",
    seed: "1",
    potential: "ghrl",
    A: "1",
    B1: "0.04",
    C: "0.3",
    Ti: "1.3",
    Tf: "0.5",
    dT: "-0.05",
    p0: "0",
    fn: "2",
    first_file: "",
    k11: "1",
    k22: "1",
    k33: "1",
    ic: "random",
    ic_file: "",
    phi_0: "",
    theta_0: "",
    p0_i: "",
    evol: "thermal",
    geometry: "bulk",
    boundary_file: "",
    xbound: "periodic",
    ybound: "periodic",
    zbound: "periodic",
    radial: "",
    elecX: "",
    elecY: "",
    elecZ: "",
    elecA: "",
    elecP: "",
    Ei: "",
    Ef: "",
    dE: "",
    anchoring: [],
  };
}

export function clean(v) {
  return String(v ?? "").trim();
}

export function newAnchoring(id) {
  return { id, type: "homeotropic", W: "1", phi_s: "0", theta_s: "0" };
}

export function normalizeParams(raw) {
  const p = { ...defaultParams(), ...(raw || {}) };
  p.anchoring = (Array.isArray(p.anchoring) ? p.anchoring : []).map((a, i) => ({
    id: i,
    type: clean(a?.type) || "homeotropic",
    W: clean(a?.W),
    phi_s: clean(a?.phi_s),
    theta_s: clean(a?.theta_s),
  }));
  return p;
}

// O simulador só usa cada parâmetro em parte dos casos; a tela mostra e valida apenas os que têm efeito.
export function isActive(p, key) {
  switch (key) {
    case "A":
      return p.potential !== "ghrl";
    case "B1":
    case "C":
      return p.potential === "pear";
    case "k11":
    case "k22":
    case "k33":
      return p.potential === "ghrl";
    case "p0":
      return p.potential === "ghrl" || p.ic === "cholesteric";
    case "Tf":
      return p.evol === "thermal" || p.evol === "quench";
    case "dT":
      return p.evol === "thermal";
    case "Ei":
    case "Ef":
    case "dE":
      return p.evol === "electric";
    case "MCQ":
      return p.evol === "quench";
    case "fn":
    case "first_file":
      return p.evol === "step" || p.evol === "quench";
    case "theta_0":
    case "phi_0":
      return p.ic === "homogeneous" || p.ic === "cholesteric";
    case "p0_i":
      return p.ic === "cholesteric";
    case "ic_file":
      return p.ic === "ic_file";
    case "boundary_file":
      return p.geometry === "custom";
    case "xbound":
    case "ybound":
      return p.geometry !== "sphere";
    case "zbound":
      return p.geometry === "bulk" || p.geometry === "custom";
    default:
      return true;
  }
}

// Número de superfícies que precisam de ancoragem; null quando só o arquivo de geometria diz e ele não foi lido.
export function surfaceCount(p, geometryInfo) {
  if (p.geometry === "slab") return 2;
  if (p.geometry === "sphere") return 1;
  if (p.geometry === "custom") return geometryInfo?.surfaces ?? null;
  return 0;
}

// Completa ou corta a lista para ter uma ancoragem por superfície.
export function fitAnchoring(anchoring, count) {
  if (count === null) return anchoring;
  return Array.from({ length: count }, (_, i) => ({ ...(anchoring[i] || newAnchoring(i)), id: i }));
}

/* ================== param.txt ================== */

const GROUPS = [
  ["Nx", "Ny", "Nz", "geometry", "boundary_file", "xbound", "ybound", "zbound"],
  ["potential", "A", "B1", "C", "k11", "k22", "k33", "p0"],
  ["evol", "Ti", "Tf", "dT", "MCT", "MCS", "MCQ", "fn", "first_file", "seed"],
  ["ic", "ic_file", "theta_0", "phi_0", "p0_i"],
  ["elecX", "elecY", "elecZ", "elecA", "elecP", "Ei", "Ef", "dE"],
  ["radial"],
];
const FILE_NAMES = { first_file: "first_file_number" };
const TEXT_KEYS = new Set([...Object.keys(OPTIONS), "ic_file", "boundary_file"]);

export function buildParamTxt(p, geometryInfo) {
  const blocks = GROUPS.map((keys) =>
    keys
      .filter((key) => {
        const v = clean(p[key]);
        // Valor inválido em campo que não aparece na tela não pode derrubar a execução.
        return v && (isActive(p, key) || TEXT_KEYS.has(key) || isNumber(v));
      })
      .map((key) => `${FILE_NAMES[key] || key}  ${clean(p[key])}`)
      .join("\n")
  );

  const anchors = fitAnchoring(p.anchoring || [], surfaceCount(p, geometryInfo));
  for (const a of anchors) {
    const lines = [`anchoring_type  ${a.id}  ${a.type}`];
    for (const key of ["W", "theta_s", "phi_s"]) {
      const v = clean(a[key]);
      if (v && (key === "W" || ANGLE_TYPES.has(a.type) || isNumber(v))) lines.push(`${key}  ${a.id}  ${v}`);
    }
    blocks.push(lines.join("\n"));
  }

  return blocks.filter(Boolean).join("\n\n") + "\n";
}

/* ================== varredura ================== */

export function isInteger(v) {
  return /^[-+]?\d+$/.test(clean(v));
}

export function isNumber(v) {
  return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(clean(v));
}

// Quantas linhas o po.dat terá no fim (backend/include/sweep.h); null se a configuração não permite saber.
export function sweepPoints(p) {
  if (p.evol === "step" || p.evol === "quench") {
    const n = Number(clean(p.fn) || 1);
    return Number.isInteger(n) && n > 0 ? n : null;
  }
  const [a, b, d] = (p.evol === "electric" ? [p.Ei, p.Ef, p.dE] : [p.Ti, p.Tf, p.dT]).map((v) => Number(clean(v)));
  if (![a, b, d].every(Number.isFinite) || d === 0 || (b - a) * d < 0) return null;
  return Math.floor((b - a) / d + 1e-3) + 1;
}

export function runSize(p) {
  const points = sweepPoints(p);
  const sites = Number(p.Nx) * Number(p.Ny) * Number(p.Nz);
  const mct = Number(p.MCT);
  const mcq = p.evol === "quench" ? Number(clean(p.MCQ) || mct) : 0;
  const sweeps = mct + mcq + Number(p.MCS);
  if (!points || ![sites, sweeps].every(Number.isFinite)) return null;
  return { points, sites, sweeps: points * sweeps };
}

/* ================== validação ================== */

const INTEGERS = ["Nx", "Ny", "Nz", "MCS", "MCT", "MCQ", "fn", "first_file", "seed"];
const NUMBERS = [
  "A", "B1", "C", "k11", "k22", "k33", "p0", "Ti", "Tf", "dT",
  "theta_0", "phi_0", "p0_i", "elecX", "elecY", "elecZ", "elecA", "elecP", "Ei", "Ef", "dE",
];
// Vazio = padrão do simulador.
const OPTIONAL = new Set([
  "MCQ", "first_file", "seed", "A", "B1", "C", "p0", "theta_0", "phi_0", "p0_i",
  "elecX", "elecY", "elecZ", "elecA", "elecP",
]);

// Devolve chaves de i18n (não textos): { errors: {campo: {key, vars}}, anchorErrors: [{campo: ...}], warnings: [...] }.
// files.geometry e files.ic trazem o que o processo principal leu dos CSVs, quando houver.
export function validateParams(p, files = {}) {
  const errors = {};
  const warnings = [];
  const set = (field, key, vars = {}) => {
    if (!errors[field]) errors[field] = { key, vars: { field: FILE_NAMES[field] || field, ...vars } };
  };
  const num = (k) => (isNumber(p[k]) ? Number(p[k]) : 0);
  const ok = (...keys) => keys.every((k) => !errors[k]);

  for (const key of [...INTEGERS, ...NUMBERS]) {
    if (!isActive(p, key)) continue;
    const v = clean(p[key]);
    if (!v) {
      if (!OPTIONAL.has(key)) set(key, "errRequired");
    } else if (INTEGERS.includes(key) ? !isInteger(v) : !isNumber(v)) {
      set(key, INTEGERS.includes(key) ? "errInteger" : "errNumber");
    }
  }

  for (const key of ["Nx", "Ny", "Nz", "MCS", "fn"]) {
    if (isActive(p, key) && ok(key) && num(key) < 1) set(key, "errMin", { min: 1 });
  }
  for (const key of ["MCT", "MCQ", "Ti", "Tf"]) {
    if (isActive(p, key) && ok(key) && num(key) < 0) set(key, "errMin", { min: 0 });
  }

  for (const key of ["potential", "ic", "evol", "geometry", "xbound", "ybound", "zbound", "radial"]) {
    const v = clean(p[key]);
    if (key === "radial" && !v) continue;
    if (!OPTIONS[key].includes(v)) set(key, "errOption", { options: OPTIONS[key].join(", ") });
  }

  // Varreduras
  if (p.evol === "thermal" && ok("Ti", "Tf", "dT")) {
    if (num("dT") === 0) set("dT", "errStepZero");
    else if ((num("Tf") - num("Ti")) * num("dT") < 0) set("dT", "errStepSign", { from: "Ti", to: "Tf" });
  }
  if (p.evol === "electric" && ok("Ei", "Ef", "dE")) {
    if (num("dE") === 0) set("dE", "errStepZero");
    else if ((num("Ef") - num("Ei")) * num("dE") < 0) set("dE", "errStepSign", { from: "Ei", to: "Ef" });
  }

  // Campo
  const coupled = num("elecA") !== 0 || num("elecP") !== 0;
  if (p.evol === "electric" && !coupled && ok("elecA", "elecP")) set("elecA", "errNoCoupling");
  if (coupled && ok("elecX", "elecY", "elecZ") && !num("elecX") && !num("elecY") && !num("elecZ")) {
    set("elecX", "errNoDirection");
  }

  // Potencial
  if (p.potential === "ghrl" && ok("k11", "k22", "k33")) {
    for (const key of ["k11", "k22", "k33"]) if (num(key) <= 0) set(key, "errPositive");
    if (ok("k11", "k22", "k33") && num("k11") - 3 * num("k22") - num("k33") >= -1e-6 * num("k22")) {
      set("k11", "errElastic");
    }
    if (num("p0") !== 0 && Math.abs(num("p0")) < 2 * Math.PI) warnings.push({ key: "warnPitch", vars: {} });
  }
  if (p.ic === "cholesteric" && ok("p0", "p0_i") && !num("p0") && !num("p0_i")) set("p0_i", "errPitch");

  // Rede e geometria
  for (const [size, bound] of [["Nx", "xbound"], ["Ny", "ybound"], ["Nz", "zbound"]]) {
    if (isActive(p, bound) && p[bound] === "periodic" && ok(size) && num(size) % 2 !== 0) set(size, "errOdd", { bound });
  }
  if (p.geometry === "sphere" && ok("Nx", "Ny", "Nz") && (num("Nx") !== num("Nz") || num("Ny") !== num("Nz"))) {
    set("Nz", "errSphere");
  }
  if (p.potential === "pear" && p.geometry === "bulk" && ["xbound", "ybound", "zbound"].every((k) => p[k] === "periodic")) {
    warnings.push({ key: "warnPearPeriodic", vars: {} });
  }

  // Arquivos
  for (const [field, info] of [["boundary_file", files.geometry], ["ic_file", files.ic]]) {
    if (!isActive(p, field)) continue;
    if (!clean(p[field])) set(field, "errRequired");
    else if (info?.error) set(field, "errFile", { error: info.error });
    else if (info?.size && ok("Nx", "Ny", "Nz")) {
      const grid = [num("Nx"), num("Ny"), num("Nz")];
      const wrong = field === "ic_file" ? info.size.some((n, i) => n !== grid[i]) : info.size.some((n, i) => n > grid[i]);
      if (wrong) set(field, "errFileGrid", { size: info.size.join(" × ") });
    }
  }

  // Ancoragem
  const anchors = fitAnchoring(p.anchoring || [], surfaceCount(p, files.geometry));
  const allowed = anchoringOptions(p.potential);
  const anchorErrors = anchors.map((a) => {
    const e = {};
    if (!OPTIONS.anchoring_type.includes(a.type)) {
      e.type = { key: "errOption", vars: { field: "anchoring_type", options: allowed.join(", ") } };
    } else if (!allowed.includes(a.type)) {
      e.type = { key: "errGhrlAnchoring", vars: {} };
    }
    for (const key of ANGLE_TYPES.has(a.type) ? ["W", "theta_s", "phi_s"] : ["W"]) {
      if (!clean(a[key])) e[key] = { key: "errRequired", vars: { field: key } };
      else if (!isNumber(a[key])) e[key] = { key: "errNumber", vars: { field: key } };
    }
    return e;
  });

  const valid = !Object.keys(errors).length && anchorErrors.every((e) => !Object.keys(e).length);
  return { ok: valid, errors, anchorErrors, warnings };
}

// Parâmetros que mudam entre execuções: identifica réplicas (só a semente muda) e dá nome às curvas da comparação.
export function differingKeys(list) {
  const flat = list.map((p) => {
    const { anchoring = [], ...rest } = p || {};
    const out = Object.fromEntries(Object.entries(rest).filter(([k]) => k !== "ignored" && isActive(p, k)));
    anchoring.forEach((a) => {
      for (const k of ["type", "W", "theta_s", "phi_s"]) out[`${k} ${a.id}`] = a[k];
    });
    return out;
  });
  const same = (a, b) => {
    const [x, y] = [clean(a), clean(b)];
    return x === y || (isNumber(x) && isNumber(y) && Number(x) === Number(y));
  };
  const keys = [...new Set(flat.flatMap((f) => Object.keys(f)))];
  return keys.filter((k) => flat.some((f) => !same(f[k], flat[0]?.[k])));
}
