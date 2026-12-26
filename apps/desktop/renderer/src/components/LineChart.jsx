import { useRef, useState } from "react";
import { useUi } from "./Shell.jsx";
import { fmtNumber as fmt } from "../utils/poData.js";
import { axisTicks } from "../utils/ticks.js";

export const MAX_CURVES = 8;

const CHART_PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
];

/** Several curves on the same axes, with a legend and a hover readout. `points` are sorted by x. */
export default function LineChart({ curves, xLabel = "x", yLabel = "", integerX = false }) {
  const { t } = useUi();
  const W = 980;
  const H = 360;
  const padL = 72;
  const padR = 20;
  const padT = 20;
  const padB = 44;

  const wrapRef = useRef(null);
  const [hoverIdx, setHoverIdx] = useState(null);

  const all = curves.flatMap((c) => c.points);
  const xs = all.map((p) => p.x).filter((v) => Number.isFinite(v));
  const ys = all.map((p) => p.y).filter((v) => Number.isFinite(v));

  if (!xs.length || !ys.length) return <div style={s.chartEmpty}>{t("noPlotData")}</div>;

  const xmin = Math.min(...xs);
  const xmax = Math.max(...xs);
  const ymin = Math.min(...ys);
  const ymax = Math.max(...ys);

  const sx = (x) => padL + ((x - xmin) / (xmax - xmin || 1)) * (W - padL - padR);
  const sy = (y) => H - padB - ((y - ymin) / (ymax - ymin || 1)) * (H - padT - padB);

  const yTicks = axisTicks(ymin, ymax, 6);

  const xTicks = axisTicks(xmin, xmax, 8, integerX);

  const referenceCurve = curves.reduce((a, b) => (b.points.length > a.points.length ? b : a), curves[0]);
  const referenceXs = referenceCurve.points.map((p) => p.x).filter(Number.isFinite);

  const handleMove = (e) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect || !referenceXs.length) return;

    const mx = ((e.clientX - rect.left) / rect.width) * W;

    let nearest = 0;
    let nearestDist = Infinity;
    referenceXs.forEach((x, i) => {
      const d = Math.abs(sx(x) - mx);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = i;
      }
    });

    setHoverIdx(nearest);
  };

  const hoverX = hoverIdx !== null ? referenceXs[hoverIdx] : null;
  // As curvas podem ter pontos em x diferentes: usa o mais próximo de cada uma, se estiver a menos de um passo.
  const step = (xmax - xmin || 1) / Math.max(1, referenceXs.length - 1);
  const pointAt = (c) => {
    const near = c.points.reduce((a, b) => (Math.abs(b.x - hoverX) < Math.abs(a.x - hoverX) ? b : a), c.points[0]);
    return near && Number.isFinite(near.y) && Math.abs(near.x - hoverX) <= step / 2 + 1e-9 ? near : null;
  };
  const tooltipLeftPct = hoverX !== null ? (sx(hoverX) / W) * 100 : 0;
  const tooltipAlignEnd = hoverX !== null ? sx(hoverX) / W > 0.7 : false;

  return (
    <div style={{ width: "100%", overflow: "auto" }}>
      <div ref={wrapRef} style={s.bandChartWrap} onMouseMove={handleMove} onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
          {/* Grid (horizontal only, recessive) */}
          {yTicks.map((y, i) => (
            <line key={i} x1={padL} y1={sy(y)} x2={W - padR} y2={sy(y)} stroke="var(--line)" strokeWidth="1" />
          ))}

          {/* Baseline */}
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="var(--line)" strokeWidth="1" />

          {yTicks.map((y, i) => (
            <text key={i} x={padL - 10} y={sy(y) + 4} fontSize="12" fontWeight="700" textAnchor="end" fill="var(--muted)">
              {fmt(y)}
            </text>
          ))}

          {xTicks.map((x, i) => (
            <text key={i} x={sx(x)} y={H - padB + 18} fontSize="12" fontWeight="700" textAnchor="middle" fill="var(--muted)">
              {fmt(x)}
            </text>
          ))}

          <text x={(W - padR + padL) / 2} y={H - 6} textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--muted)">
            {xLabel}
          </text>
          <text
            x="12"
            y={(H - padB + padT) / 2}
            transform={`rotate(-90 12 ${(H - padB + padT) / 2})`}
            textAnchor="middle"
            fontSize="13"
            fontWeight="800"
            fill="var(--muted)"
          >
            {yLabel}
          </text>

          {curves.map((c, idx) => {
            const d = c.points
              .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
              .map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x).toFixed(2)} ${sy(p.y).toFixed(2)}`)
              .join(" ");

            const stroke = CHART_PALETTE[idx % CHART_PALETTE.length];

            return (
              <path
                key={c.name}
                d={d}
                fill="none"
                stroke={stroke}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            );
          })}

          {/* Crosshair */}
          {hoverX !== null ? (
            <line
              x1={sx(hoverX)}
              y1={padT}
              x2={sx(hoverX)}
              y2={H - padB}
              stroke="var(--muted)"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.5"
            />
          ) : null}

          {/* Hover markers per series */}
          {hoverX !== null
            ? curves.map((c, idx) => {
                const pt = pointAt(c);
                if (!pt) return null;
                return (
                  <circle
                    key={c.name}
                    cx={sx(pt.x)}
                    cy={sy(pt.y)}
                    r="4.5"
                    fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                    stroke="var(--bg-surface-2)"
                    strokeWidth="2"
                  />
                );
              })
            : null}
        </svg>

        {hoverX !== null ? (
          <div
            style={{
              ...s.chartTooltip,
              left: `${tooltipLeftPct}%`,
              top: 0,
              transform: `translate(${tooltipAlignEnd ? "-100%" : "0%"}, 6px)`,
            }}
          >
            <div style={s.chartTooltipRow}>
              <span style={s.chartTooltipLabel}>{xLabel}</span>
              <span style={s.chartTooltipValue}>{fmt(hoverX)}</span>
            </div>
            {curves.map((c, idx) => {
              const pt = pointAt(c);
              if (!pt) return null;
              return (
                <div key={c.name} style={s.chartTooltipRow}>
                  <span style={s.chartTooltipSeriesLabel}>
                    <span
                      style={{ ...s.legendLine, background: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                    />
                    <span>{c.name}</span>
                  </span>
                  <span style={s.chartTooltipValue}>{fmt(pt.y)}</span>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      <div style={s.legend}>
        {curves.map((c, idx) => (
          <div key={c.name} style={s.legendItem}>
            <span
              style={{ ...s.legendLine, background: CHART_PALETTE[idx % CHART_PALETTE.length] }}
            />
            {c.name}
          </div>
        ))}
      </div>
    </div>
  );
}

const s = {
  chartEmpty: { color: "var(--muted)", fontWeight: 800, padding: 10 },
  legend: { display: "flex", gap: 14, flexWrap: "wrap", paddingTop: 10 },
  legendItem: {
    fontSize: 13,
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontWeight: 850,
    color: "var(--black)",
  },
  legendLine: { width: 14, height: 3, borderRadius: 2, flexShrink: 0, display: "inline-block" },
  bandChartWrap: { position: "relative" },
  chartTooltip: {
    position: "absolute",
    pointerEvents: "none",
    background: "var(--panel)",
    border: "1px solid var(--border-soft)",
    borderRadius: 10,
    padding: "6px 10px",
    boxShadow: "var(--shadow)",
    display: "grid",
    gap: 2,
    whiteSpace: "nowrap",
    zIndex: 2,
  },
  chartTooltipRow: {
    display: "flex",
    alignItems: "baseline",
    gap: 8,
    justifyContent: "space-between",
  },
  chartTooltipLabel: {
    fontSize: 10,
    fontWeight: 800,
    color: "var(--muted)",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
  },
  chartTooltipSeriesLabel: {
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
    fontSize: 11,
    fontWeight: 800,
    color: "var(--muted)",
  },
  chartTooltipValue: {
    fontSize: 12,
    fontWeight: 900,
    color: "var(--text-main)",
  },
};
