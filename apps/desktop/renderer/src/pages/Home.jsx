import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import logoDark from "../assets/logo-dark.png";
import DefectField from "../components/DefectField.jsx";
import { ThemeAndLanguage, useUi } from "../components/Shell.jsx";
import { PRESETS, presetParams } from "../data/presets.js";
import { runTitle } from "../utils/describe.js";
import { buildGeometry, geometryParams } from "../utils/geometryFiles.js";
import { defaultParams, sweepPoints } from "../utils/params.js";

const api = window.mclics;
const RUNS_SHOWN = 10;

export default function Home() {
  const nav = useNavigate();
  const { theme, lang, t } = useUi();

  const [recents, setRecents] = useState([]);
  const [openingRecentPath, setOpeningRecentPath] = useState("");

  const [runs, setRuns] = useState({ status: api ? "loading" : "ready", list: [], error: "" });
  const [allRuns, setAllRuns] = useState(false);

  useEffect(() => {
    loadRecents();
    api
      ?.listRuns()
      .then(({ runs: list }) => setRuns({ status: "ready", list, error: "" }))
      .catch((e) => setRuns({ status: "error", list: [], error: String(e?.message || e) }));
  }, []);

  const loadRecents = async () => {
    try {
      if (!api) return;
      const r = await api.getRecents();
      setRecents((r || []).slice(0, 5));
    } catch (e) {
      console.error(e);
    }
  };

  const newProject = () => {
    nav("/setup", { state: { mode: "new", params: defaultParams() } });
  };

  const openPreset = async (preset) => {
    try {
      const params = presetParams(preset);
      if (preset.geometry) {
        const file = buildGeometry(preset.geometry);
        const { filePath } = await api.writeGeometryFile(file.name, file.text);
        Object.assign(params, geometryParams(preset.geometry.shape, file.size), { boundary_file: filePath });
      }
      nav("/setup", { state: { params } });
    } catch (e) {
      console.error(e);
      alert(api ? String(e?.message || e) : t("electronOnlyFeature"));
    }
  };

  const openProject = async () => {
    try {
      const res = await api?.openParamFile?.();
      if (res?.canceled) return;
      nav("/setup", { state: { mode: "open", filePath: res.filePath, params: res.params } });
      setRecents((res?.recents || []).slice(0, 5));
    } catch (e) {
      console.error(e);
      alert(
        lang?.startsWith("pt")
          ? "Não foi possível abrir o arquivo selecionado."
          : "Could not open the selected file."
      );
    }
  };

  const openRecent = async (item) => {
    if (!api || !item?.path) return;

    try {
      setOpeningRecentPath(item.path);
      const res = await api.openRecentProject(item.path);

      if (res?.canceled) return;

      if (res?.missing) {
        setRecents((res?.recents || []).slice(0, 5));
        alert(
          lang?.startsWith("pt")
            ? "Esse arquivo não foi encontrado. Ele foi removido da lista de recentes."
            : "This file was not found. It has been removed from the recent list."
        );
        return;
      }

      if (!res?.params) {
        alert(
          lang?.startsWith("pt")
            ? "Não foi possível abrir este projeto recente."
            : "Could not open this recent project."
        );
        return;
      }

      nav("/setup", {
        state: {
          mode: "open",
          filePath: res.filePath,
          params: res.params,
        },
      });

      setRecents((res?.recents || []).slice(0, 5));
    } catch (e) {
      console.error(e);
      alert(
        lang?.startsWith("pt")
          ? "Ocorreu um erro ao abrir este projeto recente."
          : "An error occurred while opening this recent project."
      );
    } finally {
      setOpeningRecentPath("");
    }
  };

  const niceRecents = useMemo(
    () =>
      recents.map((r) => ({
        ...r,
        when: r.lastOpenedAt ? new Date(r.lastOpenedAt).toLocaleDateString(lang) : "",
        short: shrinkPath(r.path || ""),
      })),
    [recents, lang]
  );

  return (
    <>
      <section className="hero">
        <DefectField />
        <div className="hero-controls">
          <ThemeAndLanguage />
        </div>
        <div className="hero-inner">
          <div className="hero-text">
            <h1
              className="wordmark"
              role="img"
              aria-label="McLiCS"
              style={{ backgroundImage: `url(${theme === "dark" ? logoDark : logo})` }}
            />
            <p>{t("welcomeSub")}</p>
            <div className="row">
              <button type="button" className="btn primary large" onClick={newProject}>
                {t("newSimulation")}
              </button>
              <button type="button" className="btn large" onClick={openProject}>
                {t("openProject")}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="home">
        <div className="stack" style={{ gap: 32 }}>
          <section>
            <h2>{t("runsTitle")}</h2>
            <p className="muted">{t("runsSub")}</p>
            <div className="list">
              {runs.status === "loading" ? <div className="list-empty">{t("runsLoading")}</div> : null}
              {runs.status === "error" ? <div className="list-empty">{t("runsError", { error: runs.error })}</div> : null}
              {runs.status === "ready" && !runs.list.length ? <div className="list-empty">{t("runsEmpty")}</div> : null}

              {(allRuns ? runs.list : runs.list.slice(0, RUNS_SHOWN)).map((run) => {
                const { kind, when } = runTitle(t, lang, run);
                return (
                  <button
                    key={run.workdir}
                    type="button"
                    className="list-row run"
                    onClick={() =>
                      run.running
                        ? nav("/running", { state: { runId: run.id, runMeta: run, setupParams: run.params } })
                        : nav("/results", { state: { id: run.id, workdir: run.workdir } })
                    }
                  >
                    <h3>{kind}</h3>
                    <span className="muted">
                      {run.running ? <span className="state running">{t("statusRunning")}, </span> : null}
                      {run.points
                        ? t("runPoints", { done: run.points, total: sweepPoints(run.params) ?? "?" })
                        : t("runsNoData")}
                    </span>
                    <span className="muted">{when}</span>
                  </button>
                );
              })}
            </div>
            {!allRuns && runs.list.length > RUNS_SHOWN ? (
              <button type="button" className="btn quiet" style={{ marginTop: 8 }} onClick={() => setAllRuns(true)}>
                {t("runsMore", { n: runs.list.length })}
              </button>
            ) : null}
          </section>

          <section>
            <h2>{t("recentProjects")}</h2>
            <div className="list">
              {niceRecents.length === 0 ? <div className="list-empty">{t("noRecentProjects")}</div> : null}
              {niceRecents.map((r) => (
                <button
                  key={r.path}
                  type="button"
                  disabled={openingRecentPath === r.path}
                  className="list-row recent"
                  onClick={() => openRecent(r)}
                  title={r.path}
                >
                  <h3>{r.name}</h3>
                  <span className="muted small">{r.when}</span>
                  <span className="muted small path">{r.short}</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <section>
          <h2>{t("presetsTitle")}</h2>
          <p className="muted">{t("presetsSub")}</p>
          <div className="list">
            {PRESETS.map((preset) => (
              <button key={preset.id} type="button" className="list-row preset" onClick={() => openPreset(preset)}>
                <h3>{t(`preset_${preset.id}`)}</h3>
                <span className="muted small">{t(`preset_${preset.id}_sub`)}</span>
              </button>
            ))}
          </div>
        </section>

        <p className="muted small field full">{t("homeTip")}</p>
      </div>
    </>
  );
}

function shrinkPath(p) {
  if (!p) return "";
  const normalized = p.replace(/\\/g, "/");
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length <= 3) return p;
  return `…/${parts.slice(-3).join("/")}`;
}
