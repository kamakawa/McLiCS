import { useEffect, useMemo, useState } from "react";
import { useUi } from "./Shell.jsx";
import BandChart from "./BandChart.jsx";
import LineChart, { MAX_CURVES } from "./LineChart.jsx";
import Select from "./Select.jsx";
import { axisLabel, quantityHint, quantityLabel, runTitle } from "../utils/describe.js";
import { clean, differingKeys, isActive } from "../utils/params.js";
import { availableCharts, averageReplicas, toPoDat } from "../utils/poData.js";
import { readTable } from "../utils/runData.js";
import { downloadText } from "../utils/download.js";

const api = window.mclics;

// Nome da curva: só os parâmetros que mudam entre as execuções escolhidas.
function curveName(params, keys, index) {
  const parts = keys.slice(0, 4).map((key) => {
    const [name, i] = key.split(" ");
    const value = i === undefined ? (isActive(params, name) ? params[name] : "") : params.anchoring[Number(i)]?.[name];
    return `${key} = ${clean(value) || "–"}`;
  });
  return `${index + 1}. ${parts.join(", ")}`.replace(/\. $/, "");
}

/** Sobrepõe o po.dat de várias execuções e tira a média das que são réplicas (só a semente muda). */
export default function CompareRuns({ workdir, params, table }) {
  const { t, lang } = useUi();
  const [list, setList] = useState({ status: "loading", runs: [], error: "" });
  const [chosen, setChosen] = useState([]); // [{ run, table }], além da execução aberta
  const [quantity, setQuantity] = useState("S");
  const [error, setError] = useState("");

  useEffect(() => {
    let dead = false;
    api
      .listRuns()
      .then(({ runs }) => !dead && setList({ status: "ready", runs, error: "" }))
      .catch((e) => !dead && setList({ status: "error", runs: [], error: String(e?.message || e) }));
    return () => {
      dead = true;
    };
  }, []);

  const sameKind = (evol) => (evol === "step" || evol === "quench" ? "block" : evol);
  const others = list.runs.filter(
    (r) => r.workdir !== workdir && r.points > 0 && sameKind(r.params.evol) === sameKind(params.evol)
  );

  const toggle = async (run) => {
    setError("");
    if (chosen.some((c) => c.run.workdir === run.workdir)) {
      setChosen((prev) => prev.filter((c) => c.run.workdir !== run.workdir));
      return;
    }
    try {
      const other = await readTable(run.workdir);
      if (!other) throw new Error(t("noPoints"));
      setChosen((prev) => (prev.some((c) => c.run.workdir === run.workdir) ? prev : [...prev, { run, table: other }]));
    } catch (e) {
      setError(t("readError", { error: String(e?.message || e) }));
    }
  };

  const all = useMemo(() => [{ params, table }, ...chosen.map((c) => ({ params: c.run.params, table: c.table }))], [params, table, chosen]);
  const keys = useMemo(() => differingKeys(all.map((r) => r.params)), [all]);

  const options = availableCharts(table, params);
  const active = options.find((c) => c.id === quantity) || options[0];
  const curves = all
    .map((r, i) => ({
      name: i === 0 && all.length === 1 ? t("thisRun") : curveName(r.params, keys, i),
      points: availableCharts(r.table, r.params).find((c) => c.id === active.id)?.series || [],
    }))
    .filter((c) => c.points.length);

  // Réplicas: mesma configuração, sementes todas diferentes.
  const seeds = new Set(all.map((r) => Number(clean(r.params.seed) || 1)));
  const otherKeys = keys.filter((k) => k !== "seed");
  const average = !otherKeys.length && seeds.size === all.length ? averageReplicas(all.map((r) => r.table)) : null;
  const averageChart = average?.table && availableCharts(average.table, params).find((c) => c.id === active.id);

  return (
    <div className="split">
      <section className="stack">
        <div>
          <h2>{t("compare")}</h2>
          <p className="muted small">{t("compareSub")} {t("compareLimit")}</p>
        </div>
        {list.status === "loading" ? <div className="muted">{t("runsLoading")}</div> : null}
        {list.status === "error" ? <div className="notice error">{t("runsError", { error: list.error })}</div> : null}
        {list.status === "ready" && !others.length ? <div className="muted">{t("compareNone")}</div> : null}
        {error ? <div className="notice error">{error}</div> : null}
        <div className="list file-list" style={{ marginTop: 0 }}>
          {others.map((run) => {
            const { kind, when } = runTitle(t, lang, run);
            const checked = chosen.some((c) => c.run.workdir === run.workdir);
            const diff = differingKeys([params, run.params]);
            return (
              <label key={run.workdir} className="list-row" style={{ gridTemplateColumns: "auto minmax(0, 1fr)", columnGap: 10, alignItems: "start" }}>
                <input
                  type="checkbox"
                  style={{ marginTop: 4 }}
                  checked={checked}
                  disabled={!checked && all.length >= MAX_CURVES}
                  onChange={() => toggle(run)}
                />
                <span>
                  <h3>{kind}</h3>
                  <div className="muted small">{when}</div>
                  {diff.length ? <div className="small">{curveName(run.params, diff, 0).slice(3)}</div> : null}
                </span>
              </label>
            );
          })}
        </div>
      </section>

      <section className="stack">
        <div className="field" style={{ maxWidth: 360 }}>
          <span className="field-label">{t("quantity")}</span>
          <Select
            value={active.id}
            onChange={setQuantity}
            options={options.map((c) => ({ value: c.id, label: quantityLabel(t, c.id) }))}
          />
        </div>
        <p className="muted small">{quantityHint(t, active.id)}</p>
        <LineChart curves={curves} xLabel={axisLabel(t, table)} yLabel={active.symbol} integerX={table.sweep === "block"} />

        {chosen.length ? (
          <div className="stack" style={{ marginTop: 20 }}>
            <h2>{t("replicasTitle")}</h2>
            {otherKeys.length ? (
              <div className="muted">{t("replicasNot", { keys: otherKeys.join(", ") })}</div>
            ) : !average ? (
              <div className="muted">{t("replicasSame")}</div>
            ) : average.error ? (
              <div className="notice">{t(average.error)}</div>
            ) : (
              <>
                <div className="muted">{t("replicasSub", { n: all.length })}</div>
                {average.skipped ? <div className="notice">{t("replicasSkipped", { n: average.skipped })}</div> : null}
                {averageChart ? (
                  <BandChart
                    xLabel={axisLabel(t, table)}
                    yLabel={averageChart.symbol}
                    series={averageChart.series}
                    integerX={table.sweep === "block"}
                  />
                ) : null}
                <div>
                  <button type="button" className="btn" onClick={() => downloadText("po_average.dat", toPoDat(average.table))}>
                    {t("replicasDownload")}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
