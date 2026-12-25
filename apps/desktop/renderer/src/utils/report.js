import { axisTicks } from "./ticks.js";
import { availableCharts, fmtNumber } from "./poData.js";
import { axisLabel, quantityHint, quantityLabel, runCards, runInsights } from "./describe.js";

// Grupos da tabela de parâmetros do relatório; o que sobrar vai para "outros".
const PARAM_GROUPS = [
  ["secLattice", ["Nx", "Ny", "Nz", "geometry", "boundary_file", "xbound", "ybound", "zbound"]],
  ["secSurfaces", ["anchoring_type", "W", "theta_s", "phi_s"]],
  ["secPotential", ["potential", "A", "B1", "C", "k11", "k22", "k33", "p0"]],
  ["secEvolution", ["evol", "Ti", "Tf", "dT", "MCT", "MCS", "MCQ", "fn", "first_file_number", "seed"]],
  ["secField", ["elecX", "elecY", "elecZ", "elecA", "elecP", "Ei", "Ef", "dE"]],
  ["secIc", ["ic", "ic_file", "theta_0", "phi_0", "p0_i"]],
  ["secOutput", ["radial"]],
];

export function parseParamKV(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/))
    .filter((parts) => parts.length >= 2 && !parts[0].startsWith("#"))
    .map(([key, ...rest]) => ({ key, value: rest.join(" ") }));
}

function paramGroups(t, text) {
  const rows = parseParamKV(text);
  const known = new Set(PARAM_GROUPS.flatMap(([, keys]) => keys));
  return [
    ...PARAM_GROUPS.map(([title, keys]) => ({ title: t(title), rows: rows.filter((r) => keys.includes(r.key)) })),
    { title: t("rep_other"), rows: rows.filter((r) => !known.has(r.key)) },
  ].filter((g) => g.rows.length);
}

function escapeXml(v) {
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Gráfico de fundo branco para o PDF, independente do tema da tela.
export function chartSvg({ series, xLabel, yLabel, color, integerX }) {
  const [W, H, L, R, T, B] = [980, 340, 76, 20, 16, 52];
  const xs = series.map((p) => p.x);
  const ys = series.flatMap((p) => [p.y, p.lo, p.hi]).filter((v) => v !== null && Number.isFinite(v));
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  let [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const pad = (y1 - y0 || 1) * 0.08;
  [y0, y1] = [y0 - pad, y1 + pad];
  const sx = (x) => (x1 === x0 ? (L + W - R) / 2 : L + ((x - x0) / (x1 - x0)) * (W - L - R));
  const sy = (y) => H - B - ((y - y0) / (y1 - y0)) * (H - T - B);
  const path = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const text = (x, y, value, attrs) =>
    `<text x="${x}" y="${y}" font-family="sans-serif" font-size="15" fill="#444" ${attrs}>${escapeXml(value)}</text>`;

  const banded = series.filter((p) => p.lo !== null && p.hi !== null);
  const band = banded.length > 1
    ? `<path d="${path([
        ...banded.map((p) => [sx(p.x), sy(p.hi)]),
        ...banded.map((p) => [sx(p.x), sy(p.lo)]).reverse(),
      ])}Z" fill="${color}" opacity="0.15"/>`
    : "";
  const midY = (T + H - B) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${axisTicks(y0, y1, 6)
      .map((y) => `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}" stroke="#ddd"/>` +
        text(L - 8, sy(y) + 5, fmtNumber(y), 'text-anchor="end"'))
      .join("")}
    ${axisTicks(x0, x1, 8, integerX).map((x) => text(sx(x), H - B + 20, fmtNumber(x), 'text-anchor="middle"')).join("")}
    <line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" stroke="#888"/>
    ${text((L + W - R) / 2, H - 8, xLabel, 'text-anchor="middle" font-weight="bold"')}
    ${text(16, midY, yLabel, `text-anchor="middle" font-weight="bold" transform="rotate(-90 16 ${midY})"`)}
    ${band}
    <path d="${path(series.map((p) => [sx(p.x), sy(p.y)]))}" fill="none" stroke="${color}" stroke-width="2.4"/>
    ${series.length <= 60 ? series.map((p) => `<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="3" fill="${color}"/>`).join("") : ""}
  </svg>`;
}

function svgToPng(svg) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width * 2;
      canvas.height = img.height * 2;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("chart image"));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

async function assetToDataUrl(url) {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.readAsDataURL(blob);
  });
}

export async function buildReport({ t, lang, table, params, paramText, notes, logoUrl }) {
  const charts = availableCharts(table, params);
  const poPlots = [];
  for (const [i, chart] of charts.entries()) {
    const svg = chartSvg({
      series: chart.series,
      xLabel: axisLabel(t, table),
      yLabel: chart.symbol,
      color: i % 2 ? "#2a78d6" : "#E63946",
      integerX: table.sweep === "block",
    });
    poPlots.push({
      title: `${quantityLabel(t, chart.id)}. ${quantityHint(t, chart.id)}`,
      dataUrl: await svgToPng(svg),
    });
  }
  return {
    lang,
    logoDataUrl: await assetToDataUrl(logoUrl),
    labels: {
      kicker: t("rep_kicker"),
      title: t("rep_title"),
      subtitle: t("rep_subtitle"),
      generated: t("rep_generated"),
      dataset: t("rep_dataset"),
      summary: t("summary"),
      notes: t("notes"),
      params: t("parameters"),
      table: t("rep_table"),
      // {n} e {total} são preenchidos pelo processo principal, que corta a tabela.
      rows: t("rep_rows", { n: "{n}", total: "{total}" }),
    },
    cards: runCards(t, table, params),
    insights: runInsights(t, table, params),
    paramGroups: paramGroups(t, paramText),
    notes,
    poPlots,
    poTable: { headers: table.headers, rows: table.rows.map((r) => r.map((v) => fmtNumber(v, 6))) },
  };
}
