import { useUi } from "../components/Shell.jsx";
import BandChart from "../components/BandChart.jsx";
import { availableCharts } from "../utils/poData.js";
import { axisLabel, quantityLabel, runCards, runInsights } from "../utils/describe.js";

export default function Summary({ table, params }) {
  const { t } = useUi();
  const cards = runCards(t, table, params);
  const charts = availableCharts(table, params).filter((c) => c.id === "S" || c.id === "E");

  return (
    <>
      <dl className="stats">
        {cards.map((c) => (
          <div key={c.label}>
            <dt>{c.label}</dt>
            <dd className="value">{c.value}</dd>
            <dd className="sub">{c.sub}</dd>
          </div>
        ))}
      </dl>

      <div className="charts">
        {charts.map((c) => (
          <BandChart
            key={c.id}
            title={quantityLabel(t, c.id)}
            xLabel={axisLabel(t, table)}
            yLabel={c.symbol}
            series={c.series}
            integerX={table.sweep === "block"}
          />
        ))}
      </div>

      <section>
        <h2>{t("summaryKeyInsights")}</h2>
        <ul className="insights">
          {runInsights(t, table, params).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
