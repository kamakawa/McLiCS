import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import logoPng from "../assets/logo.png";
import { useUi } from "../components/Shell.jsx";
import Summary from "./Summary";
import BandChart from "../components/BandChart.jsx";
import CompareRuns from "../components/CompareRuns.jsx";
import DirectorFieldPanel from "../components/DirectorFieldPanel.jsx";
import Select from "../components/Select.jsx";
import { axisLabel, quantityHint, quantityLabel } from "../utils/describe.js";
import { downloadText } from "../utils/download.js";
import { sweepPoints } from "../utils/params.js";
import { availableCharts, canComputeHeatCapacity } from "../utils/poData.js";
import { buildReport, parseParamKV } from "../utils/report.js";
import { useRun } from "../utils/runData.js";

const api = window.mclics;

// Abas que dependem de haver pontos no po.dat.
const DATA_TABS = new Set(["summary", "plots", "compare"]);

export default function Results() {
  const { t, lang } = useUi();
  const nav = useNavigate();
  const { id, workdir } = useLocation().state || {};
  const run = useRun(workdir);
  const { files, params, table } = run;

  const [tab, setTab] = useState("summary"); // summary | plots | director | compare | files | notes
  const [paramText, setParamText] = useState("");
  const [exporting, setExporting] = useState(false);

  const notesKey = `mclics_notes_${id || workdir || "unknown"}`;
  const [notes, setNotes] = useState(() => localStorage.getItem(notesKey) || "");
  useEffect(() => {
    localStorage.setItem(notesKey, notes);
  }, [notesKey, notes]);

  useEffect(() => {
    if (!api || !workdir) return;
    api
      .readRunFile(workdir, "param.txt", 500_000)
      .then((r) => setParamText(r?.text || ""))
      .catch((e) => console.error(e));
  }, [workdir]);

  const paramKV = useMemo(() => parseParamKV(paramText), [paramText]);
  const total = params ? sweepPoints(params) : null;
  const done = table?.rows.length || 0;

  const startFromSnapshot = (relPath) => {
    nav("/setup", { state: { params: { ...params, ic: "ic_file", ic_file: `${workdir}/${relPath}` } } });
  };

  const exportPDF = async () => {
    setExporting(true);
    try {
      const res = await api.exportReportPDF(
        await buildReport({ t, lang, table, params, paramText, notes, logoUrl: logoPng })
      );
      if (!res?.canceled) alert(t("savedAt", { path: res.filePath }));
    } catch (e) {
      console.error(e);
      alert(t("exportError", { error: String(e) }));
    } finally {
      setExporting(false);
    }
  };

  const runLabel = id
    ? `McLiCS-${id}`
    : String(workdir || "").split(/[\\/]/).filter(Boolean).pop() || "";

  let content;
  if (!workdir) {
    content = <div style={s.message}>{t("noRunSelected")}</div>;
  } else if (run.status === "loading") {
    content = <div style={s.message} role="status">{t("loadingResults")}</div>;
  } else if (run.status === "error") {
    content = (
      <div style={s.message} role="alert">
        <div>{t("resultsError")}</div>
        <div style={s.panelSub}>{run.error}</div>
        <button style={{ ...s.btn, marginTop: 12 }} onClick={run.retry}>{t("retry")}</button>
      </div>
    );
  } else if (DATA_TABS.has(tab) && !table) {
    content = <div style={s.message}>{t("noPoints")}</div>;
  } else if (tab === "summary") {
    content = <Summary table={table} params={params} />;
  } else if (tab === "plots") {
    content = <PlotsTab table={table} params={params} paramKV={paramKV} />;
  } else if (tab === "director") {
    content = (
      <DirectorFieldPanel
        workdir={workdir}
        files={files}
        params={params}
        table={table}
        onUseAsInitialCondition={startFromSnapshot}
      />
    );
  } else if (tab === "compare") {
    content = <CompareRuns workdir={workdir} params={params} table={table} />;
  } else if (tab === "files") {
    content = <FilesTab workdir={workdir} files={files} />;
  } else {
    content = (
      <div style={s.panel}>
        <div style={s.panelTitle}>{t("notes")}</div>
        <div style={s.panelSub}>{t("notesSub")}</div>

        <textarea
          style={s.textarea}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t("notesPlaceholder")}
        />

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
          <button className="ui-hover" style={s.btnGhost} onClick={() => setNotes("")} title={t("clearNotesTitle")}>
            {t("clear")}
          </button>
          <button
            className="ui-hover"
            style={s.btnPrimary}
            onClick={exportPDF}
            disabled={!table || exporting}
            title={t("generatePdfTitle")}
          >
            {t("generatePdf")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={s.page}>
      <div style={s.top}>
        <div style={s.brand}>
          <div style={s.dot} />
          <div>
            <div style={s.brandTitle}>{t("results")}</div>
            <div
              style={{
                ...s.brandSub,
                ...(runLabel ? { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" } : null),
              }}
              title={workdir || ""}
            >
              {runLabel || t("appSubtitle")}
            </div>
          </div>
        </div>

        <div style={s.topActions}>
          <button
            style={s.btn}
            className="ui-hover"
            onClick={() => nav("/setup", { state: { params } })}
            disabled={!params}
          >
            {t("editAndRerun")}
          </button>
          <button style={s.btn} className="ui-hover" onClick={() => nav("/")}>
            {t("home")}
          </button>
          <button
            style={s.btnPrimary}
            className="ui-hover"
            onClick={() => api?.openRunFolder?.(workdir)}
            disabled={!api || !workdir}
            title={t("openRunFolder")}
          >
            {t("openFolder")}
          </button>
        </div>
      </div>

      <div style={s.headerCard}>
        <div style={s.tabsCentered}>
          {[
            ["summary", "summary"],
            ["plots", "plots"],
            ["director", "directorTab"],
            ["compare", "compare"],
            ["files", "files"],
            ["notes", "notesReport"],
          ].map(([key, label]) => (
            <Tab key={key} label={t(label)} active={tab === key} onClick={() => setTab(key)} />
          ))}
        </div>
      </div>

      {run.status === "ready" && total && done < total ? (
        <div style={s.warn}>{t("partialRun", { done, total })}</div>
      ) : null}

      {content}

      <style>{`
        .ui-hover{
          transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1);
        }
        .ui-hover:hover{
          transform: translateY(-1px);
          box-shadow: var(--shadow-soft);
        }
        .ui-hover:disabled,
        .ui-hover:disabled:hover{
          transform:none;
          box-shadow:none !important;
          cursor:not-allowed !important;
          opacity:0.45;
        }
      `}</style>
    </div>
  );
}

/* ================== tabs ================== */

function PlotsTab({ table, params, paramKV }) {
  const { t } = useUi();
  const charts = availableCharts(table, params);
  const accents = ["var(--red)", "var(--chart-2)"];

  return (
    <>
      <div style={s.charts}>
        {charts.map((c, i) => (
          <BandChart
            key={c.id}
            title={quantityLabel(t, c.id)}
            subtitle={quantityHint(t, c.id)}
            xLabel={axisLabel(t, table)}
            yLabel={c.symbol}
            series={c.series}
            accent={accents[i % accents.length]}
            integerX={table.sweep === "block"}
          />
        ))}
      </div>
      {table.sweep === "temperature" && !canComputeHeatCapacity(table, params) ? (
        <div style={s.panelSub}>{t("cvUnavailable")}</div>
      ) : null}

      <div style={s.grid2}>
        <div style={s.panel}>
          <div style={s.panelTitle}>{t("parametersParamTxt")}</div>
          {paramKV.length ? <KVTable rows={paramKV} /> : <div style={s.warn}>{t("parseParamWarn")}</div>}
        </div>
        <div style={s.panel}>
          <div style={s.panelTitle}>po.dat</div>
          <DataTable table={table} />
        </div>
      </div>
    </>
  );
}

function FilesTab({ workdir, files }) {
  const { t } = useUi();
  const names = files.map((f) => f.path);
  const [selected, setSelected] = useState(() => names.find((f) => f === "po.dat") || names[0] || "");
  const [file, setFile] = useState({ name: "", text: "", truncated: false });

  useEffect(() => {
    if (!selected) return;
    let dead = false;
    api
      .readRunFile(workdir, selected, 2_000_000)
      .then((r) => !dead && setFile({ name: selected, text: r?.text || "", truncated: !!r?.truncated }))
      .catch((e) => !dead && setFile({ name: selected, text: t("readError", { error: String(e) }), truncated: false }));
    return () => {
      dead = true;
    };
  }, [workdir, selected, t]);

  const table = useMemo(() => (/\.(dat|csv)$/i.test(file.name) ? parseTable(file.text) : null), [file]);

  return (
    <div style={s.grid2}>
      <div style={s.panel}>
        <div style={s.panelTitle}>{t("files")}</div>
        <div style={s.panelSub}>{t("filesSub")}</div>

        <div style={s.fileList}>
          {names.map((f) => (
            <button
              key={f}
              style={{ ...s.fileItem, ...(f === selected ? s.fileItemActive : null) }}
              className="ui-hover"
              onClick={() => setSelected(f)}
            >
              <span style={s.fileName}>{f}</span>
              <span style={s.fileTag}>{tagFor(f)}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={s.panel}>
        <div style={s.panelTitle}>{t("content")}</div>
        <div style={s.panelSub}>
          {selected || t("selectFile")} {file.truncated ? ` ${t("truncated")}` : ""}
        </div>
        {table ? <DataTable key={file.name} table={table} /> : <pre style={s.preTall}>{file.text || t("empty")}</pre>}
      </div>
    </div>
  );
}

/* ================== UI helpers ================== */

function Tab({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        ...s.tab,
        ...(active ? s.tabActive : null),
      }}
      className="ui-hover"
    >
      {label}
    </button>
  );
}

function KVTable({ rows, hideValues = false }) {
  const { t } = useUi();

  return (
    <div style={s.tableShell}>
      <div style={{ ...s.tableToolbar, justifyContent: "flex-start" }}>
        <div style={s.tablePill}>
          {t("paramsCount")}: <b>{rows.length}</b>
        </div>
      </div>

      <div style={s.tableWrap2}>
        <table style={s.table2}>
          <thead>
            <tr>
              <th style={{ ...s.th2, ...s.thStickyLeft }}>{t("key")}</th>
              {!hideValues ? <th style={s.th2}>{t("value")}</th> : null}
            </tr>
          </thead>

          <tbody>
            {rows.map((r, i) => (
              <tr key={i} style={i % 2 === 0 ? s.trEven2 : s.trOdd2}>
                <td style={{ ...s.td2, ...s.tdStickyLeft }}>{r.key}</td>
                {!hideValues ? <td style={s.td2}>{r.value}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ================== DataTable (NO SORT) ================== */

function DataTable({ table, maxRows = 200 }) {
  const { t } = useUi();
  const headers =
    table.headers || Array.from({ length: table.cols }, (_, i) => `col${i}`);

  const [q, setQ] = useState("");
  const [pageSize, setPageSize] = useState(100);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const base = table.rows.slice(0, Math.min(table.rows.length, 50_000));
    if (!q.trim()) return base;

    const needle = q.trim().toLowerCase();
    return base.filter((r) =>
      r.some((v) => String(formatCell(v)).toLowerCase().includes(needle))
    );
  }, [table.rows, q]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);

  const pageRows = useMemo(() => {
    const start = safePage * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const copyCSV = async () => {
    const csv = toCSV(headers, pageRows);
    await navigator.clipboard.writeText(csv);
    alert(t("csvCopied"));
  };

  const downloadCSV = () => downloadText(t("tableCsvName"), toCSV(headers, filtered), "text/csv;charset=utf-8");

  return (
    <div style={s.tableShell}>
      <div style={s.tableToolbar}>
        <div style={s.tableToolbarLeft}>
          <div style={s.tablePill}>
            {t("rows")}: <b>{filtered.length}</b>
          </div>

          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            placeholder={t("search")}
            style={s.tableSearch}
          />

          <Select
            value={String(pageSize)}
            onChange={(v) => {
              setPageSize(Number(v));
              setPage(0);
            }}
            size="sm"
            options={[
              { value: "50", label: t("perPage50") },
              { value: "100", label: t("perPage100") },
              { value: "200", label: t("perPage200") },
            ]}
          />
        </div>

        <div style={s.tableToolbarRight}>
          <button style={s.smallBtn} className="ui-hover" onClick={copyCSV}>
            {t("copyCsv")}
          </button>
          <button style={s.smallBtn} className="ui-hover" onClick={downloadCSV}>
            {t("downloadCsv")}
          </button>
        </div>
      </div>

      <div style={s.tableWrap2}>
        <table style={s.table2}>
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th
                  key={i}
                  style={{
                    ...s.th2,
                    ...(i === 0 ? s.thStickyLeft : null),
                    cursor: "default",
                  }}
                  title=""
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {pageRows.slice(0, maxRows).map((r, ri) => (
              <tr key={ri} style={ri % 2 === 0 ? s.trEven2 : s.trOdd2}>
                {r.map((v, ci) => (
                  <td
                    key={ci}
                    style={{
                      ...s.td2,
                      ...(ci === 0 ? s.tdStickyLeft : null),
                    }}
                  >
                    {formatCell(v)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={s.tableFooter}>
        <button
          style={s.smallBtn}
          className="ui-hover"
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={safePage === 0}
          title={t("directorTimelinePrev")}
        >
          ◀
        </button>

        <div style={s.tablePill}>
          <b>{safePage + 1}</b> / {totalPages}
        </div>

        <button
          style={s.smallBtn}
          className="ui-hover"
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={safePage >= totalPages - 1}
          title={t("directorTimelineNext")}
        >
          ▶
        </button>
      </div>
    </div>
  );
}

function toCSV(headers, rows) {
  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const head = headers.map(esc).join(",");
  const body = rows
    .map((r) => r.map((v) => esc(formatCell(v))).join(","))
    .join("\n");
  return `${head}\n${body}\n`;
}

function formatCell(v) {
  if (!Number.isFinite(v)) return "";
  const a = Math.abs(v);
  if (a >= 1000 || (a > 0 && a < 0.001)) return v.toExponential(3);
  return v.toFixed(6).replace(/0+$/g, "").replace(/\.$/g, "");
}

function tagFor(name) {
  const n = String(name).toLowerCase();
  if (n.endsWith(".log")) return "log";
  if (n.endsWith(".csv")) return "csv";
  if (n.endsWith(".dat")) return "dat";
  if (n.endsWith(".txt")) return "txt";
  return "file";
}

/* ================== parsing numeric tables ================== */

function parseTable(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");

  let headers = null;
  let startIdx = 0;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) continue;

    const line = raw.startsWith("#") ? raw.slice(1).trim() : raw;
    if (!line) continue;

    const hasLetter = /[A-Za-z]/.test(line);
    const hasDigit = /[0-9]/.test(line);

    if (hasLetter && !hasDigit) {
      headers = line
        .split(/[,\s]+/)
        .map((x) => x.trim())
        .filter(Boolean);
      startIdx = i + 1;
    }
    break;
  }

  const rows = [];
  let cols = 0;

  for (let i = startIdx; i < lines.length; i++) {
    const raw = lines[i].trim();
    if (!raw) continue;
    if (raw.startsWith("[") && raw.endsWith("]")) continue;
    if (raw.startsWith("#")) continue;

    const parts = raw.includes(",")
      ? raw.split(",").map((p) => p.trim())
      : raw.split(/\s+/).map((p) => p.trim());

    const nums = parts.map((p) => Number(p));
    const finiteCount = nums.filter((v) => Number.isFinite(v)).length;

    if (finiteCount >= 2) {
      cols = Math.max(cols, nums.length);
      rows.push(nums.map((v) => (Number.isFinite(v) ? v : NaN)));
    }
  }

  if (!rows.length || cols < 2) return null;

  const norm = rows.map((r) => {
    const out = r.slice();
    while (out.length < cols) out.push(NaN);
    return out;
  });

  if (headers) {
    if (headers.length < cols) {
      headers = headers.concat(
        Array.from({ length: cols - headers.length }, (_, k) => `col${headers.length + k}`)
      );
    } else if (headers.length > cols) {
      headers = headers.slice(0, cols);
    }
  }

  return { headers, rows: norm, cols };
}

/* ================= styles ================= */

const s = {
  page: { display: "grid", gap: 14, padding: 18 },

  top: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    background: "var(--panel)",
    border: "1px solid var(--border-soft)",
    borderRadius: 18,
    boxShadow: "var(--shadow)",
    padding: 14,
  },

  brand: { display: "flex", alignItems: "center", gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 999, background: "var(--red)" },
  brandTitle: { fontWeight: 950, letterSpacing: -0.3 },
  brandSub: { fontSize: 12, color: "var(--muted)", fontWeight: 700 },

  topActions: { display: "flex", gap: 10, flexWrap: "wrap" },

  btn: {
    border: "1px solid var(--border)",
    background: "var(--bg-surface-2)",
    color: "var(--black)",
    borderRadius: 14,
    padding: "10px 12px",
    cursor: "pointer",
    fontWeight: 900,
    transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)",
  },

  btnPrimary: {
    border: "1px solid rgba(230,57,70,0.30)",
    background: "linear-gradient(180deg, rgba(230,57,70,1), rgba(190,30,44,1))",
    color: "white",
    borderRadius: 14,
    padding: "10px 12px",
    cursor: "pointer",
    fontWeight: 950,
    transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)",
    boxShadow: "0 14px 30px rgba(230,57,70,0.20)",
  },

  btnGhost: {
    border: "1px solid var(--border)",
    background: "var(--bg-surface-2)",
    color: "var(--black)",
    borderRadius: 14,
    padding: "10px 12px",
    cursor: "pointer",
    fontWeight: 900,
    transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)",
  },

  headerCard: {
    background: "var(--panel)",
    border: "1px solid var(--border-soft)",
    borderRadius: 18,
    boxShadow: "var(--shadow)",
    padding: 18,
    display: "grid",
    gap: 16,
    justifyItems: "center",
  },

  tabsCentered: {
    display: "flex",
    gap: 8,
    flexWrap: "wrap",
    justifyContent: "center",
    width: "100%",
  },

  tab: {
    border: "1px solid var(--border)",
    background: "transparent",
    color: "var(--black)",
    borderRadius: 999,
    padding: "8px 12px",
    cursor: "pointer",
    fontWeight: 900,
    transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)",
  },
  tabActive: {
    border: "1px solid rgba(230,57,70,0.25)",
    boxShadow: "0 12px 26px rgba(230,57,70,0.14)",
    transform: "translateY(-1px)",
  },

  grid2: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 14,
    alignItems: "start",
  },

  panel: {
    background: "var(--panel)",
    border: "1px solid var(--border-soft)",
    borderRadius: 18,
    boxShadow: "var(--shadow)",
    padding: 16,
    display: "grid",
    gap: 10,
    minHeight: 220,
  },

  panelTitle: { fontWeight: 950, letterSpacing: -0.2 },
  panelSub: { color: "var(--muted)", fontWeight: 750, fontSize: 12, lineHeight: 1.45 },

  message: { padding: 40, textAlign: "center", color: "var(--muted)", fontWeight: 800 },
  charts: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(440px, 1fr))", gap: 14 },

  warn: {
    border: "1px solid rgba(230,57,70,0.25)",
    background: "rgba(230,57,70,0.08)",
    borderRadius: 14,
    padding: 12,
    fontWeight: 800,
    color: "var(--black)",
  },

  preTall: {
    margin: 0,
    whiteSpace: "pre-wrap",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 12,
    background: "var(--bg-surface-2)",
    border: "1px solid var(--border)",
    borderRadius: 14,
    padding: 12,
    height: "66vh",
    overflow: "auto",
  },

  fileList: { display: "grid", gap: 8, maxHeight: "66vh", overflow: "auto", paddingRight: 4 },
  fileItem: {
    textAlign: "left",
    border: "1px solid var(--border)",
    background: "var(--bg-surface-2)",
    borderRadius: 14,
    padding: "10px 12px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)",
  },
  fileItemActive: {
    border: "1px solid rgba(230,57,70,0.25)",
    boxShadow: "0 14px 30px rgba(230,57,70,0.14)",
    transform: "translateY(-1px)",
  },
  fileName: { fontWeight: 900 },
  fileTag: { fontSize: 12, fontWeight: 900, color: "var(--muted)" },

  textarea: {
    border: "1px solid var(--border-color)",
    background: "var(--bg-surface-2)",
    borderRadius: 16,
    padding: 12,
    outline: "none",
    color: "var(--black)",
    fontWeight: 750,
    minHeight: "62vh",
    resize: "vertical",
    lineHeight: 1.5,
  },

  tableShell: {
    border: "1px solid var(--border-soft)",
    background: "var(--bg-surface-2)",
    borderRadius: 16,
    overflow: "hidden",
  },

  tableToolbar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 12,
    borderBottom: "1px solid var(--border)",
    background: "var(--surface-2)",
    backdropFilter: "blur(6px)",
  },

  tableToolbarLeft: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" },
  tableToolbarRight: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" },

  tablePill: {
    border: "1px solid var(--border)",
    background: "var(--surface-2)",
    borderRadius: 999,
    padding: "6px 10px",
    fontWeight: 850,
    color: "var(--black)",
  },

  tableSearch: {
    border: "1px solid var(--border-color)",
    background: "var(--surface-2)",
    borderRadius: 12,
    padding: "8px 10px",
    outline: "none",
    fontWeight: 800,
    minWidth: 220,
    color: "var(--black)",
  },

  tableWrap2: {
    maxHeight: "60vh",
    overflow: "auto",
  },

  table2: {
    width: "100%",
    borderCollapse: "separate",
    borderSpacing: 0,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 12,
  },

  th2: {
    position: "sticky",
    top: 0,
    zIndex: 2,
    background: "var(--surface-2)",
    backdropFilter: "blur(6px)",
    borderBottom: "1px solid var(--border-color)",
    padding: "10px 10px",
    textAlign: "left",
    fontWeight: 950,
    userSelect: "none",
    whiteSpace: "nowrap",
  },

  td2: {
    padding: "8px 10px",
    borderBottom: "1px solid var(--line)",
    whiteSpace: "nowrap",
  },

  thStickyLeft: {
    left: 0,
    zIndex: 3,
    boxShadow: "6px 0 18px var(--line)",
  },

  tdStickyLeft: {
    position: "sticky",
    left: 0,
    zIndex: 1,
    background: "inherit",
    boxShadow: "6px 0 18px var(--line)",
    fontWeight: 900,
  },

  trEven2: { background: "var(--surface-2)" },
  trOdd2: { background: "var(--bg-surface-2)" },

  tableFooter: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 12,
    borderTop: "1px solid var(--border)",
    background: "var(--surface-2)",
    backdropFilter: "blur(6px)",
  },

  smallBtn: {
    border: "1px solid var(--border)",
    background: "var(--bg-surface-2)",
    color: "var(--black)",
    borderRadius: 12,
    padding: "8px 10px",
    cursor: "pointer",
    fontWeight: 900,
    fontSize: 12,
    transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1)",
  },

};