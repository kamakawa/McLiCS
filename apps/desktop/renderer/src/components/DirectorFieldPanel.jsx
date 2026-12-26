import { useEffect, useMemo, useState } from "react";
import { useUi } from "./Shell.jsx";
import DirectorField3DViewer from "./DirectorField3DViewer.jsx";
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from "./Icons.jsx";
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

  if (!timeline.length) return <div className="message">{t("noSnapshots")}</div>;

  const goTo = (i) => {
    setPlaying(false);
    setIndex((i + timeline.length) % timeline.length);
  };
  const togglePlay = () => {
    if (!playing && index >= last) setIndex(0);
    setPlaying((v) => !v);
  };

  return (
    <div className="stack">
      <div className="row" style={{ gap: 20 }}>
        <div className="segmented">
          {["3d", "2d"].map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
            >
              {t(v === "3d" ? "director3dView" : "director2dView")}
            </button>
          ))}
        </div>

        {timeline.length > 1 ? (
          <div className="timeline">
            <button type="button" className="btn small icon" onClick={() => goTo(index - 1)} title={t("directorTimelinePrev")}><ChevronLeftIcon /></button>
            <button
              type="button"
              className="btn small icon"
              onClick={togglePlay}
              title={playing ? t("directorTimelinePause") : t("directorTimelinePlay")}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button type="button" className="btn small icon" onClick={() => goTo(index + 1)} title={t("directorTimelineNext")}><ChevronRightIcon /></button>
            <input
              type="range"
              min={0}
              max={last}
              value={index}
              onChange={(e) => goTo(Number(e.target.value))}
              aria-label={t("directorTimelineFrame", { index: index + 1, total: timeline.length })}
            />
          </div>
        ) : null}

        <button type="button" className="btn small" onClick={() => onUseAsInitialCondition(path)}>
          {t("useAsIc")}
        </button>
      </div>

      <div className="row" style={{ gap: 18 }}>
        {at ? <h2>{at}</h2> : null}
        <span className="muted">{t("directorTimelineFrame", { index: index + 1, total: timeline.length })}</span>
        <span className="muted mono">{path}</span>
      </div>

      {loaded.error ? <div className="notice">{t("readError", { error: loaded.error })}</div> : null}
      {loaded.parsed?.truncated ? <div className="notice">{t("snapshotTruncated")}</div> : null}

      {!loaded.parsed ? (
        loaded.error ? null : <div className="message">{t("loadingResults")}</div>
      ) : view === "3d" ? (
        <DirectorField3DViewer parsed={loaded.parsed} polar={polar} height="clamp(400px, calc(100vh - 318px), 760px)" />
      ) : (
        <DirectorSlice parsed={loaded.parsed} polar={polar} height={560} />
      )}
    </div>
  );
}
