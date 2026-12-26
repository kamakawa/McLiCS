import { useRef, useState } from "react";
import { fmtNumber as fmt } from "../utils/poData.js";
import { axisTicks } from "../utils/ticks.js";
import { useWidth } from "../utils/useWidth.js";

/**
 * A labeled line chart with gridlines, tick labels, axis titles, an
 * optional uncertainty band (± value), and a hover crosshair/tooltip.
 * Shared by the Plots tab (po.dat), the Summary tab and the Running screen so
 * all read as the same chart system. `integerX` is for block numbers.
 */
export default function BandChart({ title, subtitle, xLabel, yLabel, series, integerX = false }) {
  const wrapRef = useRef(null);
  const W = useWidth(wrapRef);
  const H = 290;
  const padL = 64;
  const padR = 14;
  const padT = 12;
  const padB = 48;
  const accent = "var(--chart-2)";

  const [hoverIdx, setHoverIdx] = useState(null);

  const clean = series.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));

  if (!clean.length) return null;

  const xs = series.map((p) => p.x).filter(Number.isFinite);
  const ys = series.map((p) => p.y).filter(Number.isFinite);
  const los = series.map((p) => p.lo).filter(Number.isFinite);
  const his = series.map((p) => p.hi).filter(Number.isFinite);

  const xmin = Math.min(...xs);
  const xmax = Math.max(...xs);
  const ymin = Math.min(...ys, ...(los.length ? los : ys));
  const ymax = Math.max(...ys, ...(his.length ? his : ys));
  const yPad = (ymax - ymin || 1) * 0.08;

  const sx = (x) => padL + ((x - xmin) / (xmax - xmin || 1)) * (W - padL - padR);
  const sy = (y) =>
    H - padB - ((y - (ymin - yPad)) / (ymax - ymin + yPad * 2 || 1)) * (H - padT - padB);

  const xTicks = axisTicks(xmin, xmax, W > 520 ? 7 : 5, integerX);
  const yTicks = axisTicks(ymin - yPad, ymax + yPad, 6);

  const lineD = clean.map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x)} ${sy(p.y)}`).join(" ");

  const bandPtsHi = series.filter((p) => Number.isFinite(p.hi)).map((p) => [sx(p.x), sy(p.hi)]);
  const bandPtsLo = series
    .filter((p) => Number.isFinite(p.lo))
    .map((p) => [sx(p.x), sy(p.lo)])
    .reverse();

  const bandD =
    bandPtsHi.length && bandPtsLo.length
      ? `M ${bandPtsHi[0][0]} ${bandPtsHi[0][1]} ` +
        bandPtsHi.slice(1).map(([x, y]) => `L ${x} ${y}`).join(" ") +
        " " +
        bandPtsLo.map(([x, y]) => `L ${x} ${y}`).join(" ") +
        " Z"
      : "";

  const handleMove = (e) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect || !clean.length) return;

    const mx = ((e.clientX - rect.left) / rect.width) * W;

    let nearest = 0;
    let nearestDist = Infinity;
    clean.forEach((p, i) => {
      const d = Math.abs(sx(p.x) - mx);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = i;
      }
    });

    setHoverIdx(nearest);
  };

  const hovered = hoverIdx !== null ? clean[hoverIdx] : null;
  const hasBand = hovered && Number.isFinite(hovered.lo) && Number.isFinite(hovered.hi);
  const tooltipLeftPct = hovered ? (sx(hovered.x) / W) * 100 : 0;
  const tooltipTopPct = hovered ? (sy(hovered.y) / H) * 100 : 0;
  const tooltipAlignEnd = hovered ? sx(hovered.x) / W > 0.72 : false;

  return (
    <section>
      {title ? <h2>{title}</h2> : null}
      {subtitle ? <p className="muted small">{subtitle}</p> : null}

      <div ref={wrapRef} className="chart" onMouseMove={handleMove} onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} height={H}>
          {/* Grid (horizontal only, recessive) */}
          {yTicks.map((y, i) => (
            <line key={i} x1={padL} y1={sy(y)} x2={W - padR} y2={sy(y)} stroke="var(--border-soft)" strokeWidth="1" />
          ))}

          {/* Baseline */}
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="var(--muted)" strokeWidth="1" />

          {/* Ticks + labels */}
          {xTicks.map((x, i) => (
            <g key={i}>
              <line x1={sx(x)} y1={H - padB} x2={sx(x)} y2={H - padB + 5} stroke="var(--muted)" strokeWidth="1" />
              <text x={sx(x)} y={H - padB + 20} textAnchor="middle">{fmt(x)}</text>
            </g>
          ))}

          {yTicks.map((y, i) => (
            <text key={i} x={padL - 10} y={sy(y) + 4} textAnchor="end">{fmt(y)}</text>
          ))}

          {/* Axis labels */}
          <text className="axis" x={(W - padR + padL) / 2} y={H - 6} textAnchor="middle">{xLabel}</text>
          <text
            className="axis"
            x="12"
            y={(H - padB + padT) / 2}
            transform={`rotate(-90 12 ${(H - padB + padT) / 2})`}
            textAnchor="middle"
          >
            {yLabel}
          </text>

          {/* Uncertainty band */}
          {bandD && <path d={bandD} fill={accent} opacity="0.16" />}

          {/* Line, with a dot on every simulated point while they can be told apart */}
          <path d={lineD} stroke={accent} strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {clean.length * 9 < W
            ? clean.map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="3" fill={accent} />)
            : null}

          {/* Crosshair and hover marker */}
          {hovered ? (
            <>
              <line x1={sx(hovered.x)} y1={padT} x2={sx(hovered.x)} y2={H - padB} stroke="var(--muted)" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={sx(hovered.x)} cy={sy(hovered.y)} r="5.5" fill={accent} stroke="var(--bg)" strokeWidth="2" />
            </>
          ) : null}
        </svg>

        {hovered ? (
          <div
            className="tip"
            style={{
              left: `${tooltipLeftPct}%`,
              top: `${tooltipTopPct}%`,
              transform: `translate(${tooltipAlignEnd ? "calc(-100% - 12px)" : "12px"}, ${tooltipTopPct > 45 ? "calc(-100% - 10px)" : "10px"})`,
            }}
          >
            <div><span>{xLabel}</span><b>{fmt(hovered.x)}</b></div>
            <div>
              <span>{yLabel}</span>
              <b>{fmt(hovered.y)}{hasBand ? ` ± ${fmt((hovered.hi - hovered.lo) / 2)}` : ""}</b>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
