import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import logoPng from "../assets/logo.png";
import { useUi } from "../components/Shell.jsx";
import Summary from "./Summary";
import BandChart from "../components/BandChart.jsx";
import CompareRuns from "../components/CompareRuns.jsx";
import DirectorFieldPanel from "../components/DirectorFieldPanel.jsx";
import { ChevronLeftIcon, ChevronRightIcon } from "../components/Icons.jsx";
import Select from "../components/Select.jsx";
import { axisLabel, quantityHint, quantityLabel, runTitle } from "../utils/describe.js";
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
    content = <div className="message">{t("noRunSelected")}</div>;
  } else if (run.status === "loading") {
    content = <div className="message" role="status">{t("loadingResults")}</div>;
  } else if (run.status === "error") {
    content = (
      <div className="message" role="alert">
        <div>{t("resultsError")}</div>
        <div className="small">{run.error}</div>
        <button className="btn" style={{ marginTop: 12 }} onClick={run.retry}>{t("retry")}</button>
      </div>
    );
  } else if (DATA_TABS.has(tab) && !table) {
    content = <div className="message">{t("noPoints")}</div>;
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
      <section className="stack" style={{ maxWidth: 960 }}>
        <div>
          <h2>{t("notes")}</h2>
          <p className="muted">{t("notesSub")}</p>
        </div>

        <textarea
          className="input"
          style={{ minHeight: "46vh" }}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t("notesPlaceholder")}
        />

        <div className="row">
          <button
            type="button"
            className="btn primary"
            onClick={exportPDF}
            disabled={!table || exporting}
            title={t("generatePdfTitle")}
          >
            {t("generatePdf")}
          </button>
          <button type="button" className="btn quiet" onClick={() => setNotes("")} title={t("clearNotesTitle")}>
            {t("clear")}
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t("results")}</h1>
          <div className="muted row" title={workdir || ""}>
            {params ? <span>{runTitle(t, lang, { params, startedAt: 0 }).kind}</span> : null}
            <span className="mono">{runLabel}</span>
          </div>
        </div>

        <div className="row">
          <button type="button" className="btn quiet" onClick={() => nav("/")}>
            {t("home")}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => api?.openRunFolder?.(workdir)}
            disabled={!api || !workdir}
            title={t("openRunFolder")}
          >
            {t("openFolder")}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => nav("/setup", { state: { params } })}
            disabled={!params}
          >
            {t("editAndRerun")}
          </button>
        </div>
      </div>

      <nav className="tabs">
        {[
          ["summary", "summary"],
          ["plots", "plots"],
          ["director", "directorTab"],
          ["compare", "compare"],
          ["files", "files"],
          ["notes", "notesReport"],
        ].map(([key, label]) => (
          <button key={key} type="button" aria-current={tab === key ? "page" : undefined} onClick={() => setTab(key)}>
            {t(label)}
          </button>
        ))}
      </nav>

      {run.status === "ready" && total && done < total ? (
        <div className="notice">{t("partialRun", { done, total })}</div>
      ) : null}

      {content}
    </div>
  );
}

/* ================== tabs ================== */

function PlotsTab({ table, params, paramKV }) {
  const { t } = useUi();
  const charts = availableCharts(table, params);

  return (
    <>
      <div className="charts">
        {charts.map((c) => (
          <BandChart
            key={c.id}
            title={quantityLabel(t, c.id)}
            subtitle={quantityHint(t, c.id)}
            xLabel={axisLabel(t, table)}
            yLabel={c.symbol}
            series={c.series}
            integerX={table.sweep === "block"}
          />
        ))}
      </div>
      {table.sweep === "temperature" && !canComputeHeatCapacity(table, params) ? (
        <div className="muted">{t("cvUnavailable")}</div>
      ) : null}

      <div className="split data">
        <section className="stack">
          <h2>{t("parametersParamTxt")}</h2>
          {paramKV.length ? <KVTable rows={paramKV} /> : <div className="notice">{t("parseParamWarn")}</div>}
        </section>
        <section className="stack">
          <h2>po.dat</h2>
          <DataTable table={table} />
        </section>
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
    <div className="split">
      <section>
        <h2>{t("files")}</h2>
        <p className="muted small">{t("filesSub")}</p>
        <div className="list file-list">
          {names.map((f) => (
            <button
              key={f}
              type="button"
              className="list-row"
              aria-current={f === selected || undefined}
              onClick={() => setSelected(f)}
            >
              <span>{f}</span>
              <span className="muted small">{tagFor(f)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="stack">
        <div>
          <h2>{t("content")}</h2>
          <p className="muted small">
            {selected || t("selectFile")} {file.truncated ? ` ${t("truncated")}` : ""}
          </p>
        </div>
        {table ? <DataTable key={file.name} table={table} /> : <pre className="pre">{file.text || t("empty")}</pre>}
      </section>
    </div>
  );
}

/* ================== UI helpers ================== */

function KVTable({ rows }) {
  const { t } = useUi();

  return (
    <div>
      <div className="table-bar">
        <span className="muted">{t("paramsCount")}: {rows.length}</span>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t("key")}</th>
              <th>{t("value")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>{r.key}</td>
                <td>{r.value}</td>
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
    <div>
      <div className="table-bar">
        <span className="muted">{t("rows")}: {filtered.length}</span>
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder={t("search")}
          aria-label={t("search")}
          className="input"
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
        <button type="button" className="btn small push" onClick={copyCSV}>
          {t("copyCsv")}
        </button>
        <button type="button" className="btn small" onClick={downloadCSV}>
          {t("downloadCsv")}
        </button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.slice(0, maxRows).map((r, ri) => (
              <tr key={ri}>
                {r.map((v, ci) => (
                  <td key={ci}>{formatCell(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 ? (
        <div className="row" style={{ justifyContent: "center", marginTop: 10 }}>
          <button
            type="button"
            className="btn small icon"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            title={t("directorTimelinePrev")}
          >
            <ChevronLeftIcon />
          </button>
          <span>
            {safePage + 1} / {totalPages}
          </span>
          <button
            type="button"
            className="btn small icon"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
            title={t("directorTimelineNext")}
          >
            <ChevronRightIcon />
          </button>
        </div>
      ) : null}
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
