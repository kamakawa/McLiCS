import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useUi } from "../components/Shell.jsx";
import BandChart from "../components/BandChart.jsx";
import DirectorSlice from "../components/DirectorSlice.jsx";
import { buildDirectorFieldTimeline } from "../utils/directorField.js";
import { axisLabel, quantityLabel, runTitle, xText } from "../utils/describe.js";
import { sweepPoints } from "../utils/params.js";
import { quantitySeries } from "../utils/poData.js";
import { readSnapshot, readTable } from "../utils/runData.js";

const api = window.mclics;

export default function Running() {
  const nav = useNavigate();
  const loc = useLocation();
  const { t, lang } = useUi();

  const { runId, runMeta, setupParams } = loc.state || {};
  const meta = runMeta || {};

  const [lines, setLines] = useState([]);
  const [autoScroll, setAutoScroll] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [statusMsgIndex, setStatusMsgIndex] = useState(0);
  const [factIndex, setFactIndex] = useState(0);

  const [table, setTable] = useState(null); // po.dat até agora
  const [snapshot, setSnapshot] = useState({ path: "", parsed: null });

  const boxRef = useRef(null);
  const doneRef = useRef(false);
  const [startedAt] = useState(() => Number(runId) || Date.now()); // o id é a hora do início
  const total = useMemo(() => (setupParams ? sweepPoints(setupParams) : null), [setupParams]);

  const cancel = async () => {
    try {
      await api?.cancelSim?.();
    } catch (e) {
      console.error(e);
      alert(t("cancelError", { error: String(e) }));
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setElapsedMs(Date.now() - startedAt), 250);
    return () => clearInterval(timer);
  }, [startedAt]);

  const status = useMemo(() => {
    if (lines.some((l) => l.includes("McLics - Monte Carlo"))) {
      return "running";
    }
    if (lines.some((l) => l.includes("compilation") || l.includes("make:"))) {
      return "compiling";
    }
    return "starting";
  }, [lines]);

  const translatedStatusMessages = t("statusMessages");
  const translatedFacts = t("scienceFacts");

  const fallbackStatusMessages = {
    starting: [
      "Initializing simulation environment",
      "Loading numerical configuration",
      "Preparing lattice structure",
      "Validating simulation parameters",
    ],
    compiling: [
      "Compiling simulation core",
      "Preparing execution binaries",
      "Optimizing runtime environment",
      "Building numerical modules",
    ],
    running: [
      "Running Monte Carlo routine",
      "Processing thermal variation",
      "Sampling molecular configurations",
      "Updating system states",
    ],
  };

  const fallbackFacts = [
    "Liquid crystals exhibit properties between conventional liquids and solid crystals.",
    "The order parameter is used to quantify molecular alignment in liquid crystal systems.",
    "Small temperature changes can significantly affect phase transitions.",
    "Monte Carlo methods use stochastic sampling to explore equilibrium behavior.",
    "Liquid crystals are widely used in display technologies such as LCD screens.",
    "Thermal fluctuations play an important role in the organization of molecules.",
    "Numerical simulations help investigate systems that are difficult to solve analytically.",
    "Boundary conditions can strongly influence the final configuration of the system.",
  ];

  const STATUS_MESSAGES =
    translatedStatusMessages && typeof translatedStatusMessages === "object"
      ? translatedStatusMessages
      : fallbackStatusMessages;

  const SCIENCE_FACTS = Array.isArray(translatedFacts) ? translatedFacts : fallbackFacts;

  const statusMessages = STATUS_MESSAGES[status] || STATUS_MESSAGES.starting || fallbackStatusMessages.starting;
  const currentStatusMessage = statusMessages[statusMsgIndex % statusMessages.length];
  const currentFact = SCIENCE_FACTS[factIndex % SCIENCE_FACTS.length];

  useEffect(() => {
    setStatusMsgIndex(0);
  }, [status]);

  useEffect(() => {
    const interval = setInterval(() => {
      setStatusMsgIndex((v) => v + 1);
    }, 3200);

    return () => clearInterval(interval);
  }, [status]);

  useEffect(() => {
    const interval = setInterval(() => {
      setFactIndex((v) => v + 1);
    }, 5200);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
  if (!api) return;

  const appendLogChunk = (msg) => {
    if (runId && msg?.id !== runId) return;

    const text = String(msg?.data ?? "").replace(/\r/g, "");
    const parts = text.split("\n");

    setLines((prev) => {
      const next = [...prev];

      for (const p of parts) {
        if (!p) continue;

        next.push(p);
      }

      return next.length > 3000 ? next.slice(next.length - 3000) : next;
    });
  };

  const handleDone = (msg) => {
    if (runId && msg?.id !== runId) return;
    // O fim pode chegar pelo evento e pela consulta de status; trata uma vez só
    if (doneRef.current) return;
    doneRef.current = true;

    const failed = !msg?.canceled && (Number(msg?.code) !== 0 || msg?.error);

    if (failed) {
      const runError = String(msg?.error || "").trim() || `${t("exitCode")}: ${msg?.code}`;
      nav("/setup", { state: { params: setupParams, runError } });
      return;
    }

    nav("/results", { state: msg });
  };

  const offLog = api.onSimLog(appendLogChunk);
  const offDone = api.onSimDone(handleDone);

  (async () => {
    try {
      // O que saiu antes de esta tela abrir está no run.log, inclusive o cabeçalho que indica que o simulador começou.
      const log = await api.readRunFile(meta.workdir, "run.log", 2_000_000);
      const lines = String(log?.text || "").split(/\r?\n/).filter(Boolean);
      if (lines.length) setLines(lines.slice(-3000));

      const status = await api.getSimStatus?.(runId);
      if (status?.finished) {
        handleDone(status);
      }
    } catch (e) {
      console.error("getSimStatus error:", e);
    }
  })();

  return () => {
    offLog?.();
    offDone?.();
  };
}, [runId, meta.workdir, nav, t, setupParams]);

  useEffect(() => {
      if (!autoScroll || !boxRef.current) return;
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }, [lines, autoScroll]);

  // Lê o po.dat e o último snapshot enquanto a simulação anda.
  const workdir = meta.workdir;
  useEffect(() => {
    if (!api || !workdir) return;
    let dead = false;
    let busy = false;
    let shown = "";

    const refresh = async () => {
      if (busy) return;
      busy = true;
      try {
        const [next, { files }] = await Promise.all([readTable(workdir), api.listRunFiles(workdir)]);
        const latest = buildDirectorFieldTimeline(files, setupParams).at(-1);
        if (dead) return;
        setTable(next);
        // A data entra na chave porque o arquivo pode ter sido lido antes de terminar de ser escrito.
        const key = latest ? `${latest.path} ${latest.mtimeMs}` : "";
        if (latest && key !== shown) {
          const parsed = await readSnapshot(workdir, latest.path);
          if (dead) return;
          shown = key;
          if (parsed.ok) setSnapshot({ path: latest.path, parsed });
        }
      } catch (e) {
        console.error(e);
      } finally {
        busy = false;
      }
    };

    refresh();
    const timer = setInterval(refresh, 1800);
    return () => {
      dead = true;
      clearInterval(timer);
    };
  }, [workdir, setupParams]);

  const done = table?.rows.length || 0;
  const eta = done && total > done ? (elapsedMs / done) * (total - done) : 0;

  const copyLogs = async () => {
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
    } catch (e) {
      console.error(e);
      alert(t("copyError", { error: String(e) }));
    }
  };

  const clearLogs = () => setLines([]);

  const fmtTime = (ms) =>
    `${String(Math.floor(ms / 60000)).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

  const displayRunId = formatDisplayRunId(runId || meta?.id);

  const statusLabel =
    status === "running"
      ? t("statusRunning")
      : status === "compiling"
      ? t("statusCompiling")
      : t("statusStarting");

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t("execution")}</h1>
          <div className="muted row" style={{ gap: 16 }}>
            <span className={status === "running" ? "state running" : "state"}>{statusLabel}</span>
            {meta?.mode ? <span>{meta.mode.toUpperCase()}</span> : null}
            {setupParams ? <span>{runTitle(t, lang, { params: setupParams, startedAt }).kind}</span> : null}
            <span className="mono">{displayRunId}</span>
          </div>
        </div>
        <button type="button" className="btn danger" onClick={cancel} title={t("cancelTitle")}>
          {t("cancel")}
        </button>
      </div>

      <section className="running-now">
        <div className="line" style={{ alignItems: "baseline" }}>
          <h2>{done ? t("runPoints", { done, total: total ?? "?" }) : t("progressWaiting")}</h2>
          <h2 style={{ fontVariantNumeric: "tabular-nums" }}>{fmtTime(elapsedMs)}</h2>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-label={t("progressTitle")}
          aria-valuemin={0}
          aria-valuemax={total || 1}
          aria-valuenow={done}
        >
          <div style={{ width: `${total ? Math.min(100, (done / total) * 100) : 0}%` }} />
        </div>
        <div className="line muted">
          <span>{done ? t("progressNow", { x: xText(table, table.rows[done - 1][0]) }) : currentStatusMessage}</span>
          {eta ? <span>{t("progressEta", { time: fmtTime(eta) })}</span> : null}
        </div>
      </section>

      <div className="running-grid">
        <div className="stack" style={{ gap: 28 }}>
          {done ? (
            ["S", "E"].map((id) => (
              <BandChart
                key={id}
                title={quantityLabel(t, id)}
                xLabel={axisLabel(t, table)}
                yLabel={id}
                series={quantitySeries(table, id)}
                integerX={table.sweep === "block"}
              />
            ))
          ) : (
            <section>
              <h2>{t("scientificNote")}</h2>
              <p className="muted" style={{ maxWidth: "60ch", minHeight: "3em", marginTop: 4 }}>{currentFact}</p>
            </section>
          )}
        </div>

        <section className="stack">
          <div>
            <h2>{t("livePreview")}</h2>
            <div className="muted small">{snapshot.path || t("livePreviewWaiting")}</div>
          </div>
          {snapshot.parsed ? (
            <DirectorSlice parsed={snapshot.parsed} polar={setupParams?.potential === "pear"} height={480} />
          ) : null}
        </section>
      </div>

      <section>
        <div className="table-bar">
          <div>
            <h2>{t("console")}</h2>
            <div className="muted small">{lines.length ? t("runningTip") : t("waitingOutput")}</div>
          </div>
          <label className="check push" title={t("autoScrollTitle")}>
            <input type="checkbox" checked={autoScroll} onChange={(e) => setAutoScroll(e.target.checked)} />
            {t("autoScroll")}
          </label>
          <button type="button" className="btn small" onClick={copyLogs} title={t("copyLogsTitle")}>
            {t("copyLogs")}
          </button>
          <button type="button" className="btn small" onClick={clearLogs} title={t("clearConsoleTitle")}>
            {t("clear")}
          </button>
        </div>
        <div ref={boxRef} className="console">
          {lines.length === 0 ? (
            <span className="muted">{t("noOutputYetText")}</span>
          ) : (
            lines.map((l, i) => (
              <div key={i} className={l.toLowerCase().includes("error") ? "error" : undefined}>
                {l}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function formatDisplayRunId(id) {
  if (!id) return "";
  return `McLiCS-${id}`;
}
