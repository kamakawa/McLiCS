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
    <div style={s.grid}>
      <div style={s.panel}>
        <div style={s.title}>{t("compare")}</div>
        <div style={s.sub}>{t("compareSub")} {t("compareLimit")}</div>
        {list.status === "loading" ? <div style={s.sub}>{t("runsLoading")}</div> : null}
        {list.status === "error" ? <div style={s.warn}>{t("runsError", { error: list.error })}</div> : null}
        {list.status === "ready" && !others.length ? <div style={s.sub}>{t("compareNone")}</div> : null}
        {error ? <div style={s.warn}>{error}</div> : null}
        <div style={s.list}>
          {others.map((run) => {
            const { kind, when } = runTitle(t, lang, run);
            const checked = chosen.some((c) => c.run.workdir === run.workdir);
            const diff = differingKeys([params, run.params]);
            return (
              <label key={run.workdir} style={s.item}>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && all.length >= MAX_CURVES}
                  onChange={() => toggle(run)}
                />
                <span style={s.itemText}>
                  <b>{kind}</b>
                  <span style={s.sub}>{when}</span>
                  {diff.length ? <span style={s.sub}>{curveName(run.params, diff, 0).slice(3)}</span> : null}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div style={s.panel}>
        <div style={s.quantity}>
          <span style={s.sub}>{t("quantity")}</span>
          <Select
            value={active.id}
            onChange={setQuantity}
            options={options.map((c) => ({ value: c.id, label: quantityLabel(t, c.id) }))}
          />
        </div>
        <div style={s.sub}>{quantityHint(t, active.id)}</div>
        <LineChart curves={curves} xLabel={axisLabel(t, table)} yLabel={active.symbol} integerX={table.sweep === "block"} />

        {chosen.length ? (
          <div style={s.replicas}>
            <div style={s.title}>{t("replicasTitle")}</div>
            {otherKeys.length ? (
              <div style={s.sub}>{t("replicasNot", { keys: otherKeys.join(", ") })}</div>
            ) : !average ? (
              <div style={s.sub}>{t("replicasSame")}</div>
            ) : average.error ? (
              <div style={s.warn}>{t(average.error)}</div>
            ) : (
              <>
                <div style={s.sub}>{t("replicasSub", { n: all.length })}</div>
                {average.skipped ? <div style={s.warn}>{t("replicasSkipped", { n: average.skipped })}</div> : null}
                {averageChart ? (
                  <BandChart
                    xLabel={axisLabel(t, table)}
                    yLabel={averageChart.symbol}
                    accent="var(--red)"
                    series={averageChart.series}
                    integerX={table.sweep === "block"}
                  />
                ) : null}
                <div>
                  <button type="button" style={s.btn} onClick={() => downloadText("po_average.dat", toPoDat(average.table))}>
                    {t("replicasDownload")}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

const s = {
  grid: { display: "grid", gridTemplateColumns: "minmax(260px, 340px) minmax(0, 1fr)", gap: 14, alignItems: "start" },
  panel: {
    display: "grid",
    gap: 10,
    padding: 14,
    border: "1px solid var(--border-soft)",
    borderRadius: 18,
    background: "var(--panel)",
    boxShadow: "var(--shadow-soft)",
    minWidth: 0,
  },
  title: { fontWeight: 950, letterSpacing: -0.2 },
  sub: { color: "var(--muted)", fontWeight: 700, fontSize: 12, lineHeight: 1.45 },
  list: { display: "grid", gap: 8, maxHeight: "60vh", overflow: "auto" },
  item: {
    display: "flex",
    gap: 10,
    alignItems: "flex-start",
    padding: 10,
    border: "1px solid var(--border)",
    borderRadius: 12,
    background: "var(--bg-surface-2)",
    cursor: "pointer",
    fontSize: 13,
  },
  itemText: { display: "grid", gap: 2, minWidth: 0, overflowWrap: "anywhere" },
  quantity: { display: "flex", gap: 10, alignItems: "center" },
  replicas: { display: "grid", gap: 10, borderTop: "1px solid var(--line)", paddingTop: 12 },
  warn: {
    padding: "8px 12px",
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 800,
    background: "rgba(245,158,11,0.14)",
    border: "1px solid rgba(245,158,11,0.45)",
  },
  btn: {
    border: "1px solid var(--border)",
    background: "var(--bg-surface-2)",
    color: "var(--text-main)",
    borderRadius: 10,
    padding: "8px 12px",
    cursor: "pointer",
    fontWeight: 850,
    fontSize: 12,
  },
};
