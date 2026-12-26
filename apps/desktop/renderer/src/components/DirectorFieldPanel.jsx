import { useEffect, useMemo, useState } from "react";
import { useUi } from "./Shell.jsx";
import DirectorField3DViewer from "./DirectorField3DViewer.jsx";
import DirectorSlice from "./DirectorSlice.jsx";
import { buildDirectorFieldTimeline } from "../utils/directorField.js";
import { xText } from "../utils/describe.js";
import { readSnapshot } from "../utils/runData.js";

/** Snapshots do campo diretor de uma execução: linha do tempo, vista 3D e corte plano. */
export default function DirectorFieldPanel({ workdir, files, params, table, onUseAsInitialCondition }) {
  const { t } = useUi();
  const timeline = useMemo(() => buildDirectorFieldTimeline(files, params), [files, params]);
  const [index, setIndex] = useState(() => Math.max(0, timeline.length - 1)); // abre no estado final
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState("3d");
  const [loaded, setLoaded] = useState({ path: "", parsed: null, error: "" });

  const last = timeline.length - 1;
  const path = timeline[index]?.path || "";
  const polar = params?.potential === "pear";
  // Os snapshots saem na ordem das linhas do po.dat; se faltar algum, mostra só o nome do arquivo.
  const at = table && table.rows.length === timeline.length ? xText(table, table.rows[index][0]) : "";

  useEffect(() => {
    if (!path) return;
    let dead = false;
    readSnapshot(workdir, path)
      .then((parsed) => !dead && setLoaded({ path, parsed, error: "" }))
      .catch((e) => !dead && setLoaded({ path, parsed: null, error: String(e?.message || e) }));
    return () => {
      dead = true;
    };
  }, [workdir, path]);

  // Avança só depois de o snapshot atual aparecer, para não pular quadros em redes grandes.
  useEffect(() => {
    if (!playing || loaded.path !== path) return;
    const timer = setTimeout(() => {
      if (index >= last) setPlaying(false);
      else setIndex(index + 1);
    }, 900);
    return () => clearTimeout(timer);
  }, [playing, loaded.path, path, index, last]);

  if (!timeline.length) return <div style={s.message}>{t("noSnapshots")}</div>;

  const goTo = (i) => {
    setPlaying(false);
    setIndex((i + timeline.length) % timeline.length);
  };
  const togglePlay = () => {
    if (!playing && index >= last) setIndex(0);
    setPlaying((v) => !v);
  };

  return (
    <div style={s.wrap}>
      <div style={s.bar}>
        <div style={s.group}>
          {["3d", "2d"].map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              style={{ ...s.btn, ...(view === v ? s.btnActive : null) }}
            >
              {t(v === "3d" ? "director3dView" : "director2dView")}
            </button>
          ))}
        </div>

        {timeline.length > 1 ? (
          <div style={s.timeline}>
            <button type="button" style={s.btn} onClick={() => goTo(index - 1)} title={t("directorTimelinePrev")}>◀</button>
            <button
              type="button"
              style={s.btn}
              onClick={togglePlay}
              title={playing ? t("directorTimelinePause") : t("directorTimelinePlay")}
            >
              {playing ? "⏸" : "▶"}
            </button>
            <button type="button" style={s.btn} onClick={() => goTo(index + 1)} title={t("directorTimelineNext")}>▶|</button>
            <input
              type="range"
              min={0}
              max={last}
              value={index}
              onChange={(e) => goTo(Number(e.target.value))}
              style={s.range}
              aria-label={t("directorTimelineFrame", { index: index + 1, total: timeline.length })}
            />
          </div>
        ) : null}

        <button type="button" style={s.btn} onClick={() => onUseAsInitialCondition(path)}>
          {t("useAsIc")}
        </button>
      </div>

      <div style={s.caption}>
        {[at, t("directorTimelineFrame", { index: index + 1, total: timeline.length }), path].filter(Boolean).join(" · ")}
      </div>

      {loaded.error ? <div style={s.warn}>{t("readError", { error: loaded.error })}</div> : null}
      {loaded.parsed?.truncated ? <div style={s.warn}>{t("snapshotTruncated")}</div> : null}

      {!loaded.parsed ? (
        loaded.error ? null : <div style={s.message}>{t("loadingResults")}</div>
      ) : view === "3d" ? (
        <DirectorField3DViewer parsed={loaded.parsed} polar={polar} height={540} />
      ) : (
        <DirectorSlice parsed={loaded.parsed} polar={polar} height={560} />
      )}
    </div>
  );
}

const s = {
  wrap: {
    display: "grid",
    gap: 12,
    padding: 14,
    border: "1px solid var(--border-soft)",
    borderRadius: 18,
    background: "var(--panel)",
    boxShadow: "var(--shadow-soft)",
    minWidth: 0,
  },
  bar: { display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" },
  group: { display: "flex", gap: 6 },
  timeline: { display: "flex", gap: 6, alignItems: "center", flex: 1, minWidth: 260 },
  range: { flex: 1, minWidth: 80 },
  btn: {
    border: "1px solid var(--border)",
    background: "var(--bg-surface-2)",
    color: "var(--text-main)",
    borderRadius: 10,
    padding: "7px 11px",
    cursor: "pointer",
    fontWeight: 850,
    fontSize: 12,
  },
  btnActive: { background: "var(--red)", border: "1px solid var(--red)", color: "white" },
  caption: { fontSize: 13, fontWeight: 800, color: "var(--muted)" },
  message: { padding: 30, textAlign: "center", color: "var(--muted)", fontWeight: 800 },
  warn: {
    padding: "8px 12px",
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 800,
    background: "rgba(245,158,11,0.14)",
    border: "1px solid rgba(245,158,11,0.45)",
  },
};
