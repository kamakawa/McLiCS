import { useEffect, useMemo, useRef, useState } from "react";
import { useUi } from "./Shell.jsx";
import { DEFECT_THRESHOLD, PT_OUTSIDE } from "../utils/directorField.js";

// Eixos desenhados na horizontal e na vertical para cada corte.
const AXES = { x: [1, 2], y: [0, 2], z: [0, 1] };
const NAMES = ["x", "y", "z"];

/**
 * Corte plano do campo diretor: um traço por sítio, com o comprimento da projeção no plano, e fundo vermelho onde
 * S < 0,65. Com moléculas polares (potencial pear) cada traço vira uma seta. `parsed` vem de parseDirectorFieldCSV.
 */
export default function DirectorSlice({ parsed, polar = false, height = 520 }) {
  const { t, theme } = useUi();
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [plane, setPlane] = useState("z");
  const [layers, setLayers] = useState({}); // camada escolhida por eixo; sem escolha, a do meio
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  const range = useMemo(() => {
    if (!parsed?.ok) return { x: [0, 0], y: [0, 0], z: [0, 0] };
    const b = parsed.bounds;
    return { x: [b.minX, b.maxX], y: [b.minY, b.maxY], z: [b.minZ, b.maxZ] };
  }, [parsed]);
  const [first, last] = range[plane];
  const layer = Math.min(last, Math.max(first, layers[plane] ?? Math.round((first + last) / 2)));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width || !parsed?.ok) return;

    const [h, v] = AXES[plane];
    const [h0, h1] = range[NAMES[h]];
    const [v0, v1] = range[NAMES[v]];
    const cell = Math.min(width / (h1 - h0 + 1), height / (v1 - v0 + 1));
    const w = cell * (h1 - h0 + 1);
    const hh = cell * (v1 - v0 + 1);
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(hh * ratio);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${hh}px`;

    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, hh);

    const fixed = NAMES.indexOf(plane);
    const { positions, directors, s: order, pt, count } = parsed;
    const points = [];
    for (let i = 0; i < count; i++) {
      if (pt[i] === PT_OUTSIDE || positions[i * 3 + fixed] !== layer) continue;
      const cx = (positions[i * 3 + h] - h0 + 0.5) * cell;
      const cy = hh - (positions[i * 3 + v] - v0 + 0.5) * cell;
      points.push([cx, cy, directors[i * 3 + h], -directors[i * 3 + v], order[i]]);
    }

    ctx.fillStyle = theme === "dark" ? "rgba(208,59,59,0.60)" : "rgba(208,59,59,0.42)";
    for (const [cx, cy, , , sValue] of points) {
      if (sValue < DEFECT_THRESHOLD) ctx.fillRect(cx - cell / 2, cy - cell / 2, cell, cell);
    }

    ctx.strokeStyle = theme === "dark" ? "#e4e8ed" : "#1c2026";
    ctx.lineWidth = Math.max(0.8, cell * 0.09);
    ctx.lineCap = "round";
    ctx.beginPath();
    const L = cell * 0.44;
    for (const [cx, cy, dx, dy] of points) {
      const [x1, y1, x2, y2] = [cx - dx * L, cy - dy * L, cx + dx * L, cy + dy * L];
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      const len = Math.hypot(dx, dy);
      if (polar && len > 0.2) {
        const a = Math.atan2(dy, dx);
        for (const side of [-0.5, 0.5]) {
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - Math.cos(a + side) * L * 0.7 * len, y2 - Math.sin(a + side) * L * 0.7 * len);
        }
      }
    }
    ctx.stroke();
  }, [parsed, plane, layer, range, width, height, polar, theme]);

  return (
    <div className="stack">
      <div className="row" style={{ gap: 16 }}>
        <div className="segmented">
          {NAMES.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={plane === name}
              onClick={() => setPlane(name)}
            >
              {name.toUpperCase()}
            </button>
          ))}
        </div>
        <label className="timeline small" style={{ minWidth: 200, gap: 12 }}>
          <span className="muted" style={{ minWidth: 96 }}>{t("layer", { axis: plane, n: layer })}</span>
          <input
            type="range"
            min={first}
            max={last}
            value={layer}
            disabled={first === last}
            onChange={(e) => setLayers((prev) => ({ ...prev, [plane]: Number(e.target.value) }))}
          />
        </label>
      </div>
      <div ref={wrapRef} style={{ display: "grid", justifyItems: "center", minWidth: 0 }}>
        {parsed?.ok ? (
          <canvas ref={canvasRef} style={{ display: "block" }} />
        ) : (
          <div className="message">{parsed ? t("directorInvalidTitle") : t("directorNoDataTitle")}</div>
        )}
      </div>
      <div className="muted small">{t("sliceHint")}</div>
    </div>
  );
}
