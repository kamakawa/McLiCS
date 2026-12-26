import { useRef, useState } from "react";
import { useUi } from "./Shell.jsx";
import { fmtNumber as fmt } from "../utils/poData.js";
import { axisTicks } from "../utils/ticks.js";
import { useWidth } from "../utils/useWidth.js";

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
  const wrapRef = useRef(null);
  const W = useWidth(wrapRef, 800);
  const H = 380;
  const padL = 64;
  const padR = 14;
  const padT = 12;
  const padB = 48;

  const [hoverIdx, setHoverIdx] = useState(null);

  const all = curves.flatMap((c) => c.points);
  const xs = all.map((p) => p.x).filter((v) => Number.isFinite(v));
  const ys = all.map((p) => p.y).filter((v) => Number.isFinite(v));

  if (!xs.length || !ys.length) return <div ref={wrapRef} className="message">{t("noPlotData")}</div>;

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
    <div>
      <div ref={wrapRef} className="chart" onMouseMove={handleMove} onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} height={H}>
          {/* Grid (horizontal only, recessive) */}
          {yTicks.map((y, i) => (
            <line key={i} x1={padL} y1={sy(y)} x2={W - padR} y2={sy(y)} stroke="var(--border-soft)" strokeWidth="1" />
          ))}

          {/* Baseline */}
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="var(--muted)" strokeWidth="1" />

          {yTicks.map((y, i) => (
            <text key={i} x={padL - 10} y={sy(y) + 4} textAnchor="end">
              {fmt(y)}
            </text>
          ))}

          {xTicks.map((x, i) => (
            <text key={i} x={sx(x)} y={H - padB + 20} textAnchor="middle">
              {fmt(x)}
            </text>
          ))}

          <text className="axis" x={(W - padR + padL) / 2} y={H - 6} textAnchor="middle">
            {xLabel}
          </text>
          <text
            className="axis"
            x="12"
            y={(H - padB + padT) / 2}
            transform={`rotate(-90 12 ${(H - padB + padT) / 2})`}
            textAnchor="middle"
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
                    stroke="var(--bg)"
                    strokeWidth="2"
                  />
                );
              })
            : null}
        </svg>

        {hoverX !== null ? (
          <div
            className="tip"
            style={{
              left: `${tooltipLeftPct}%`,
              top: 0,
              transform: `translate(${tooltipAlignEnd ? "calc(-100% - 12px)" : "12px"}, 6px)`,
            }}
          >
            <div><span>{xLabel}</span><b>{fmt(hoverX)}</b></div>
            {curves.map((c, idx) => {
              const pt = pointAt(c);
              if (!pt) return null;
              return (
                <div key={c.name}>
                  <span className="row">
                    <i className="swatch" style={{ background: CHART_PALETTE[idx % CHART_PALETTE.length] }} />
                    {c.name}
                  </span>
                  <b>{fmt(pt.y)}</b>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="legend">
        {curves.map((c, idx) => (
          <div key={c.name}>
            <i className="swatch" style={{ background: CHART_PALETTE[idx % CHART_PALETTE.length] }} />
            {c.name}
          </div>
        ))}
      </div>
    </div>
  );
}
