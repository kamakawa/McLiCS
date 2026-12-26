import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useUi } from "../components/Shell.jsx";
import BandChart from "../components/BandChart.jsx";
import DirectorSlice from "../components/DirectorSlice.jsx";
import { buildDirectorFieldTimeline } from "../utils/directorField.js";
import { axisLabel, quantityLabel, xText } from "../utils/describe.js";
import { sweepPoints } from "../utils/params.js";
import { quantitySeries } from "../utils/poData.js";
import { readSnapshot, readTable } from "../utils/runData.js";

const api = window.mclics;

export default function Running() {
  const nav = useNavigate();
  const loc = useLocation();
  const { t } = useUi();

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
    ensureRunningAnimations();
  }, []);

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
    <div style={s.page}>
      <div style={s.hero}>
        <div style={s.heroGlow} />

        <div style={s.heroLeft}>
          <div style={s.dotWrap}>
            <div style={s.dotPulseRing} />
            <div style={s.dot} />
          </div>

          <div style={{ display: "grid", gap: 6 }}>
            <div style={s.titleRow}>
              <div style={s.title}>{t("execution")}</div>
              <span style={badgeStyle(status)}>{statusLabel}</span>
              {meta?.mode ? (
                <span style={badgeStyle(meta.mode.toUpperCase(), true)}>{meta.mode.toUpperCase()}</span>
              ) : null}
              <span style={s.timer}>{fmtTime(elapsedMs)}</span>
            </div>

            <div style={s.subtitle}>
              {lines.length === 0 ? t("waitingOutput") : t("liveOutput")}
            </div>
          </div>
        </div>

        <div style={s.actions}>
          <button style={s.btnGhost} className="mclics-btn-hover" onClick={copyLogs} title={t("copyLogsTitle")}>
            {t("copyLogs")}
          </button>

          <button style={s.btnGhost} className="mclics-btn-hover" onClick={clearLogs} title={t("clearConsoleTitle")}>
            {t("clear")}
          </button>

          <button
            style={s.btnGhost}
            className="mclics-btn-hover"
            onClick={() => setAutoScroll((v) => !v)}
            title={t("autoScrollTitle")}
          >
            {`${t("autoScroll")}: ${autoScroll ? t("on") : t("off")}`}
          </button>

          <button style={s.btnCancel} className="mclics-btn-hover" onClick={cancel} title={t("cancelTitle")}>
            {t("cancel")}
          </button>
        </div>
      </div>

      <div style={s.dynamicGrid}>
        <div style={s.dynamicCard}>
          <div style={s.dynamicLabel}>{t("currentActivity")}</div>
          <div key={`${status}-${statusMsgIndex}`} style={s.dynamicMessage}>
            {currentStatusMessage}
          </div>
        </div>

        <div style={s.dynamicCard}>
          <div style={s.dynamicLabel}>{t("scientificNote")}</div>
          <div key={`fact-${factIndex}`} style={s.dynamicFact}>
            {currentFact}
          </div>
        </div>
      </div>

      <div style={s.dynamicCard}>
        <div style={s.progressTop}>
          <div style={s.dynamicLabel}>{t("progressTitle")}</div>
          <div style={s.consoleHint}>{displayRunId}</div>
        </div>
        <div style={s.dynamicMessage}>
          {done ? t("runPoints", { done, total: total ?? "?" }) : t("progressWaiting")}
          {done ? ` · ${t("progressNow", { x: xText(table, table.rows[done - 1][0]) })}` : ""}
          {eta ? ` · ${t("progressEta", { time: fmtTime(eta) })}` : ""}
        </div>
        <div
          style={s.progressTrack}
          role="progressbar"
          aria-label={t("progressTitle")}
          aria-valuemin={0}
          aria-valuemax={total || 1}
          aria-valuenow={done}
        >
          <div style={{ ...s.progressBar, width: `${total ? Math.min(100, (done / total) * 100) : 0}%` }} />
        </div>
      </div>

      {done ? (
        <div style={s.chartsGrid}>
          {["S", "E"].map((id) => (
            <BandChart
              key={id}
              title={quantityLabel(t, id)}
              xLabel={axisLabel(t, table)}
              yLabel={id}
              accent={id === "S" ? "var(--red)" : "var(--chart-2)"}
              series={quantitySeries(table, id)}
              integerX={table.sweep === "block"}
            />
          ))}
        </div>
      ) : null}

      <div style={s.dualPanel}>
        <div style={s.consoleCard}>
          <div style={s.consoleHeader}>
            <div>
              <div style={s.consoleTitleRow}>
                <div style={s.consoleTitle}>{t("console")}</div>
                {status === "running" ? (
                  <span style={s.liveWrap}>
                    <span style={s.liveDot} />
                    <span style={s.liveLabel}>{t("statusRunning")}</span>
                  </span>
                ) : null}
              </div>
              <div style={s.consoleHint}>{t("runningTip")}</div>
            </div>
          </div>

          <div ref={boxRef} style={s.console}>
            {lines.length === 0 ? (
              <div style={s.empty}>
                <div style={s.emptyTitle}>{t("noOutputYet")}</div>
                <div style={s.emptyText}>{t("noOutputYetText")}</div>
              </div>
            ) : (
              lines.map((l, i) => {
                const isError = l.toLowerCase().includes("error");

                return (
                  <div
                    key={i}
                    style={{
                      ...s.line,
                      color: isError ? "var(--bad)" : "var(--text)",
                      animation: "mclicsFadeSlide 260ms ease",
                    }}
                  >
                    {l}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div style={s.previewCard}>
          <div>
            <div style={s.consoleTitle}>{t("livePreview")}</div>
            <div style={s.consoleHint}>{snapshot.path || t("livePreviewWaiting")}</div>
          </div>
          {snapshot.parsed ? (
            <DirectorSlice parsed={snapshot.parsed} polar={setupParams?.potential === "pear"} height={420} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function formatDisplayRunId(id) {
  if (!id) return "";
  return `McLiCS-${id}`;
}

function ensureRunningAnimations() {
  if (document.getElementById("mclics-running-animations")) return;

  const style = document.createElement("style");
  style.id = "mclics-running-animations";
  style.innerHTML = `
    @keyframes mclicsPulse {
      0% { transform: scale(0.95); opacity: 0.55; }
      70% { transform: scale(1.45); opacity: 0; }
      100% { transform: scale(1.55); opacity: 0; }
    }

    @keyframes mclicsFloat {
      0% { transform: translateY(0px); }
      50% { transform: translateY(-2px); }
      100% { transform: translateY(0px); }
    }

    @keyframes mclicsGlow {
      0% { box-shadow: 0 0 0 rgba(230,57,70,0.00); }
      50% { box-shadow: 0 0 24px rgba(230,57,70,0.18); }
      100% { box-shadow: 0 0 0 rgba(230,57,70,0.00); }
    }

    @keyframes mclicsFadeSlide {
      0% { opacity: 0; transform: translateY(8px); }
      100% { opacity: 1; transform: translateY(0); }
    }

    @keyframes mclicsBlink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.25; }
    }

    @keyframes mclicsBadgePulseGreen {
      0%, 100% { box-shadow: 0 0 0 0 rgba(30,160,70,0); }
      50% { box-shadow: 0 0 14px 2px rgba(30,160,70,0.35); }
    }

    @keyframes mclicsBadgePulseCyan {
      0%, 100% { box-shadow: 0 0 0 0 rgba(0,200,255,0); }
      50% { box-shadow: 0 0 14px 2px rgba(0,200,255,0.35); }
    }

    .mclics-btn-hover{
      transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms ease;
    }

    .mclics-btn-hover:hover{
      transform: translateY(-2px);
    }

  `;
  document.head.appendChild(style);
}

function badgeStyle(status, accent = false) {
  return {
    ...s.badge,
    border: accent
      ? "1px solid rgba(230,57,70,0.30)"
      : status === "running"
      ? "1px solid rgba(30,160,70,0.24)"
      : status === "compiling"
      ? "1px solid rgba(0,200,255,0.24)"
      : "1px solid var(--line)",
    background: accent
      ? "rgba(230,57,70,0.12)"
      : status === "running"
      ? "rgba(30,160,70,0.10)"
      : status === "compiling"
      ? "rgba(0,200,255,0.10)"
      : "var(--surface-2)",
    color: "var(--text)",
    animation: !accent && status === "running"
      ? "mclicsBadgePulseGreen 2.2s ease-in-out infinite"
      : !accent && status === "compiling"
      ? "mclicsBadgePulseCyan 2.2s ease-in-out infinite"
      : "none",
  };
}

const s = {
  page: {
    display: "grid",
    gap: 14,
    position: "relative",
    background:
      "radial-gradient(900px 420px at 12% -10%, rgba(230,57,70,0.05), transparent 60%), " +
      "radial-gradient(700px 420px at 100% 30%, rgba(230,57,70,0.04), transparent 60%)",
  },

  hero: {
    position: "relative",
    overflow: "hidden",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    padding: 18,
    borderRadius: 24,
    border: "1px solid var(--border-soft)",
    background: "var(--panel)",
    backdropFilter: "blur(var(--glass-blur))",
    WebkitBackdropFilter: "blur(var(--glass-blur))",
    boxShadow: "var(--shadow)",
  },

  heroGlow: {
    position: "absolute",
    right: -80,
    top: -80,
    width: 220,
    height: 220,
    borderRadius: "50%",
    background: "radial-gradient(circle, rgba(230,57,70,0.12), transparent 68%)",
    pointerEvents: "none",
  },

  heroLeft: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    alignItems: "center",
    gap: 14,
  },

  dotWrap: {
    position: "relative",
    width: 52,
    height: 52,
    borderRadius: 18,
    display: "grid",
    placeItems: "center",
    background: "rgba(230,57,70,0.10)",
    border: "1px solid rgba(230,57,70,0.18)",
    animation: "mclicsGlow 2s ease-in-out infinite",
  },

  dotPulseRing: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 999,
    background: "rgba(230,57,70,0.30)",
    animation: "mclicsPulse 1.8s ease-out infinite",
  },

  dot: {
    position: "relative",
    zIndex: 1,
    width: 12,
    height: 12,
    borderRadius: 999,
    background: "var(--red)",
  },

  titleRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },

  title: {
    fontWeight: 1000,
    fontSize: 22,
    letterSpacing: "-0.04em",
  },

  subtitle: {
    color: "var(--muted)",
    fontWeight: 700,
    fontSize: 13,
  },

  timer: {
    fontWeight: 950,
    padding: "7px 10px",
    borderRadius: 999,
    background: "var(--surface-2)",
    border: "1px solid var(--line)",
    animation: "mclicsFloat 2.2s ease-in-out infinite",
  },

  badge: {
    fontSize: 12,
    fontWeight: 900,
    borderRadius: 999,
    padding: "6px 10px",
  },

  actions: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    gap: 10,
    flexWrap: "wrap",
  },

  btnGhost: {
    minHeight: 44,
    border: "1px solid var(--line)",
    background: "var(--surface-2)",
    color: "var(--text)",
    borderRadius: 14,
    padding: "0 14px",
    cursor: "pointer",
    fontWeight: 850,
    boxShadow: "var(--shadow-soft)",
  },

  btnCancel: {
    minHeight: 44,
    border: "1px solid rgba(230,57,70,0.35)",
    background: "rgba(230,57,70,0.10)",
    color: "var(--red)",
    borderRadius: 14,
    padding: "0 16px",
    cursor: "pointer",
    fontWeight: 950,
    boxShadow: "none",
  },

  dynamicGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 14,
  },

  dynamicCard: {
    display: "grid",
    gap: 10,
    padding: 16,
    borderRadius: 20,
    border: "1px solid var(--border-soft)",
    background: "var(--panel)",
    backdropFilter: "blur(var(--glass-blur))",
    WebkitBackdropFilter: "blur(var(--glass-blur))",
    boxShadow: "var(--shadow-soft)",
    minHeight: 108,
    alignContent: "start",
  },

  dynamicLabel: {
    fontSize: 12,
    fontWeight: 900,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--muted)",
  },

  dynamicMessage: {
    fontSize: 20,
    fontWeight: 950,
    lineHeight: 1.25,
    color: "var(--text)",
    letterSpacing: "-0.03em",
    animation: "mclicsFadeSlide 320ms ease",
  },

  dynamicFact: {
    fontSize: 15,
    lineHeight: 1.6,
    color: "var(--text)",
    fontWeight: 750,
    animation: "mclicsFadeSlide 320ms ease",
  },

  progressTop: { display: "flex", justifyContent: "space-between", gap: 10 },
  progressTrack: { height: 8, borderRadius: 999, background: "var(--panel-2)", overflow: "hidden" },
  progressBar: { height: "100%", borderRadius: 999, background: "var(--red)", transition: "width 400ms ease" },
  chartsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 14 },

  dualPanel: {
    display: "grid",
    gridTemplateColumns: "1.1fr 0.9fr",
    gap: 14,
    alignItems: "start",
  },

  consoleCard: {
    minHeight: 520,
    padding: 16,
    borderRadius: 22,
    border: "1px solid var(--border-soft)",
    background: "var(--panel)",
    backdropFilter: "blur(var(--glass-blur))",
    WebkitBackdropFilter: "blur(var(--glass-blur))",
    boxShadow: "var(--shadow)",
    display: "grid",
    gap: 12,
  },

  previewCard: {
    minHeight: 520,
    padding: 16,
    borderRadius: 22,
    border: "1px solid var(--border-soft)",
    background: "var(--panel)",
    boxShadow: "var(--shadow)",
    display: "grid",
    gap: 12,
    alignContent: "start",
  },

  consoleHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },

  consoleTitleRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },

  consoleTitle: {
    fontSize: 16,
    fontWeight: 950,
    letterSpacing: "-0.02em",
    color: "var(--text)",
  },

  liveWrap: {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    padding: "3px 8px",
    borderRadius: 999,
    background: "rgba(30,160,70,0.10)",
    border: "1px solid rgba(30,160,70,0.24)",
  },

  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    background: "#1ea046",
    animation: "mclicsBlink 1.4s ease-in-out infinite",
  },

  liveLabel: {
    fontSize: 10,
    fontWeight: 900,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "#1ea046",
  },

  consoleHint: {
    marginTop: 4,
    fontSize: 12,
    color: "var(--muted)",
    fontWeight: 700,
    lineHeight: 1.45,
    wordBreak: "break-word",
  },

  console: {
    minHeight: 420,
    maxHeight: "64vh",
    overflow: "auto",
    borderRadius: 18,
    border: "1px solid var(--line)",
    background: "var(--surface-2)",
    padding: 14,
    display: "grid",
    gap: 6,
  },

  line: {
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 12,
    lineHeight: 1.45,
    color: "var(--text)",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },

  empty: {
    minHeight: 240,
    display: "grid",
    placeItems: "center",
    textAlign: "center",
    padding: 18,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: 900,
    color: "var(--text)",
    marginBottom: 8,
  },

  emptyText: {
    fontSize: 13,
    color: "var(--muted)",
    lineHeight: 1.6,
    maxWidth: 520,
    whiteSpace: "pre-wrap",
  },

};