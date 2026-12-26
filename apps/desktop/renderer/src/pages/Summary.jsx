import { useUi } from "../components/Shell.jsx";
import BandChart from "../components/BandChart.jsx";
import { availableCharts } from "../utils/poData.js";
import { axisLabel, quantityLabel, runCards, runInsights } from "../utils/describe.js";

export default function Summary({ table, params }) {
  const { t } = useUi();
  const cards = runCards(t, table, params);
  const charts = availableCharts(table, params).filter((c) => c.id === "S" || c.id === "E");

  return (
    <div style={s.container}>
      <div style={s.cards}>
        {cards.map((c) => (
          <div key={c.label} style={s.metric}>
            <div style={s.metricLabel}>{c.label}</div>
            <div style={s.metricValue}>{c.value}</div>
            <div style={s.metricLabel}>{c.sub}</div>
          </div>
        ))}
      </div>

      <div style={s.card}>
        <div style={s.cardTitle}>{t("summaryKeyInsights")}</div>
        <ul style={s.list}>
          {runInsights(t, table, params).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div style={s.grid2}>
        {charts.map((c) => (
          <BandChart
            key={c.id}
            title={quantityLabel(t, c.id)}
            xLabel={axisLabel(t, table)}
            yLabel={c.symbol}
            accent={c.id === "S" ? "var(--red)" : "var(--chart-2)"}
            series={c.series}
            integerX={table.sweep === "block"}
          />
        ))}
      </div>
    </div>
  );
}

const s = {
  container: { display: "grid", gap: 14 },
  cards: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 },
  grid2: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 12 },

  metric: {
    padding: 12,
    border: "1px solid var(--border-soft)",
    borderRadius: 12,
    background: "var(--panel)",
    boxShadow: "var(--shadow-soft)",
  },
  metricLabel: { fontSize: 12, color: "var(--muted)" },
  metricValue: { fontSize: 18, fontWeight: 900, color: "var(--text-main)" },

  card: {
    padding: 14,
    border: "1px solid var(--border-soft)",
    borderRadius: 14,
    background: "var(--panel)",
    boxShadow: "var(--shadow-soft)",
    color: "var(--text-main)",
  },
  cardTitle: { fontWeight: 900, marginBottom: 8, color: "var(--text-main)" },
  list: { paddingLeft: 18, margin: 0, fontSize: 14 },
};
