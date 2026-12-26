// Leitura e análise do po.dat (formato: backend/README.md, "po.dat"). Sem React, para ter testes.

// Primeira coluna -> tipo de varredura. step e quench gravam as duas "ii".
const SWEEP_BY_HEADER = { t: "temperature", field: "field", ii: "block" };
const DEFAULT_HEADER = ["T", "S", "varS", "E", "varE"];

export function parsePoDat(text) {
  let headers = null;
  const rows = [];
  for (const raw of String(text || "").split(/\r?\n/)) {
    const parts = raw.trim().split(/\s+/);
    if (!parts[0]) continue;
    if (!headers && !rows.length && !Number.isFinite(Number(parts[0]))) {
      headers = parts;
      continue;
    }
    const nums = parts.map((v) => (v === "" ? NaN : Number(v)));
    // Durante a execução a última linha pode estar pela metade.
    if (nums.length < (headers || DEFAULT_HEADER).length || !nums.slice(0, 5).every(Number.isFinite)) continue;
    rows.push(nums);
  }
  if (!rows.length) return null;
  headers = headers || DEFAULT_HEADER;
  return { headers, rows, cols: headers.length, sweep: SWEEP_BY_HEADER[headers[0].toLowerCase()] || "temperature" };
}

export const SWEEP_SYMBOL = { temperature: "T", field: "E₀", block: "#" };

function column(table, name) {
  return table.headers.findIndex((h) => h.toLowerCase() === name.toLowerCase());
}

// Colunas com gráfico, na ordem do arquivo. A faixa vem da variância, quando existe.
const QUANTITIES = [
  { id: "S", band: "varS", symbol: "S" },
  { id: "E", band: "varE", symbol: "E" },
  { id: "P", symbol: "P" },
  { id: "dtheta", symbol: "|⟨Δθ⟩|" },
  { id: "divn", symbol: "⟨∇·n⟩" },
  { id: "Sr_sph", symbol: "Sr" },
  { id: "Pr_sph", symbol: "Pr" },
  { id: "Sr_cyl", symbol: "Sr" },
  { id: "Pr_cyl", symbol: "Pr" },
];

export function quantitySeries(table, id) {
  const col = column(table, id);
  if (col < 0) return [];
  const q = QUANTITIES.find((x) => x.id === id);
  const band = q?.band ? column(table, q.band) : -1;
  return table.rows
    .map((r) => {
      const sd = band >= 0 && Number.isFinite(r[band]) ? Math.sqrt(Math.max(0, r[band])) : null;
      return { x: r[0], y: r[col], lo: sd === null ? null : r[col] - sd, hi: sd === null ? null : r[col] + sd };
    })
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .sort((a, b) => a.x - b.x);
}

// Calor específico por sítio, C_V = N var(e)/T², como no artigo (seção 6.1.2). O E do po.dat conta cada ligação duas
// vezes, então e = E/2 e var(e) = var(E)/4. Ancoragem e campo entram uma vez só em E: com eles a conversão não vale.
export function heatCapacitySeries(table, params) {
  if (!canComputeHeatCapacity(table, params)) return [];
  const n = Number(params.Nx) * Number(params.Ny) * Number(params.Nz);
  const varE = column(table, "varE");
  return table.rows
    .filter((r) => r[0] > 0 && Number.isFinite(r[varE]))
    .map((r) => ({ x: r[0], y: (n * Math.max(0, r[varE])) / 4 / (r[0] * r[0]), lo: null, hi: null }))
    .sort((a, b) => a.x - b.x);
}

export function canComputeHeatCapacity(table, params) {
  if (!table || !params || table.sweep !== "temperature" || column(table, "varE") < 0) return false;
  const n = Number(params.Nx) * Number(params.Ny) * Number(params.Nz);
  return params.geometry === "bulk" && n > 0 && !Number(params.elecA || 0) && !Number(params.elecP || 0);
}

export function availableCharts(table, params) {
  if (!table) return [];
  const charts = QUANTITIES.map((q) => ({ id: q.id, symbol: q.symbol, series: quantitySeries(table, q.id) }));
  const cv = heatCapacitySeries(table, params);
  if (cv.length > 1) charts.splice(2, 0, { id: "Cv", symbol: "C_V", series: cv });
  return charts.filter((c) => c.series.length);
}

/* ================== resumo ================== */

// Usa a ordem em que o simulador gravou os pontos: primeira linha = início da varredura.
export function summarize(table, params) {
  if (!table?.rows?.length) return null;
  const [iS, iVarS, iE, iVarE, iP] = ["S", "varS", "E", "varE", "P"].map((n) => column(table, n));
  if (iS < 0 || iE < 0) return null;
  const first = table.rows[0];
  const last = table.rows[table.rows.length - 1];
  const sd = (row, i) => (i >= 0 && Number.isFinite(row[i]) ? Math.sqrt(Math.max(0, row[i])) : null);
  const extreme = (i, better) => {
    const r = table.rows.reduce((a, b) => (better(b[i], a[i]) ? b : a));
    return { x: r[0], value: r[i] };
  };

  let jump = null;
  for (let i = 1; i < table.rows.length; i++) {
    const [a, b] = [table.rows[i - 1], table.rows[i]];
    const delta = b[iS] - a[iS];
    if (!jump || Math.abs(delta) > Math.abs(jump.delta)) jump = { from: a[0], to: b[0], delta };
  }

  const cv = heatCapacitySeries(table, params);
  // Pico na borda da varredura não é um máximo: a transição ficou fora do intervalo.
  const peak = cv.length > 2 ? cv.reduce((a, b) => (b.y > a.y ? b : a)) : null;
  const inside = peak && peak !== cv[0] && peak !== cv[cv.length - 1];

  return {
    sweep: table.sweep,
    direction: table.rows.length < 2 ? "single" : last[0] < first[0] ? "down" : "up",
    n: table.rows.length,
    xFirst: first[0],
    xLast: last[0],
    S: { first: first[iS], last: last[iS], sd: sd(last, iVarS), max: extreme(iS, (a, b) => a > b), min: extreme(iS, (a, b) => a < b) },
    E: { first: first[iE], last: last[iE], sd: sd(last, iVarE), max: extreme(iE, (a, b) => a > b), min: extreme(iE, (a, b) => a < b) },
    P: iP >= 0 ? { first: first[iP], last: last[iP] } : null,
    jump,
    cvPeak: inside ? { x: peak.x, value: peak.y } : null,
  };
}

/* ================== réplicas ================== */

// Mesma estatística de backend/tools/average_replicas.py: média das réplicas, com a lei da variância total em S e E.
export function averageReplicas(tables) {
  if (tables.length < 2) return { error: "replicasFew" };
  const header = tables[0].headers.join(" ");
  if (tables.some((t) => t.headers.join(" ") !== header)) return { error: "replicasColumns" };

  const n = Math.min(...tables.map((t) => t.rows.length));
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const rows = [];
  let skipped = Math.max(...tables.map((t) => t.rows.length)) - n;
  for (let i = 0; i < n; i++) {
    const at = (c) => tables.map((t) => t.rows[i][c]);
    const x = at(0);
    if (Math.max(...x) - Math.min(...x) > 1e-3) {
      skipped++;
      continue;
    }
    const row = tables[0].headers.map((_, c) => mean(at(c)));
    for (const [value, variance] of [[1, 2], [3, 4]]) {
      row[variance] += mean(at(value).map((v) => (v - row[value]) ** 2));
    }
    rows.push(row);
  }
  if (!rows.length) return { error: "replicasPoints" };
  return { table: { ...tables[0], rows }, skipped };
}

export function toPoDat(table) {
  const g = (v) => String(Number(v.toPrecision(6)));
  return [table.headers.join(" "), ...table.rows.map((r) => r.map(g).join(" "))].join("\n") + "\n";
}

export function fmtNumber(v, digits = 4) {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return "—";
  const n = Number(v);
  const a = Math.abs(n);
  if (a >= 100000 || (a > 0 && a < 0.001)) return n.toExponential(2);
  return String(Number(n.toFixed(digits)));
}
