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

    ctx.strokeStyle = theme === "dark" ? "#edf2f7" : "#1d1d1d";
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
    <div style={s.wrap}>
      <div style={s.toolbar}>
        <div style={s.planes}>
          {NAMES.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={plane === name}
              onClick={() => setPlane(name)}
              style={{ ...s.planeBtn, ...(plane === name ? s.planeBtnActive : null) }}
            >
              {name.toUpperCase()}
            </button>
          ))}
        </div>
        <label style={s.layer}>
          <span style={s.layerText}>{t("layer", { axis: plane, n: layer })}</span>
          <input
            type="range"
            min={first}
            max={last}
            value={layer}
            disabled={first === last}
            onChange={(e) => setLayers((prev) => ({ ...prev, [plane]: Number(e.target.value) }))}
            style={s.range}
          />
        </label>
      </div>
      <div ref={wrapRef} style={s.canvasWrap}>
        {parsed?.ok ? (
          <canvas ref={canvasRef} style={s.canvas} />
        ) : (
          <div style={s.empty}>{parsed ? t("directorInvalidTitle") : t("directorNoDataTitle")}</div>
        )}
      </div>
      <div style={s.hint}>{t("sliceHint")}</div>
    </div>
  );
}

const s = {
  wrap: { display: "grid", gap: 10, minWidth: 0 },
  toolbar: { display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" },
  planes: {
    display: "inline-flex",
    padding: 3,
    gap: 2,
    borderRadius: 10,
    border: "1px solid var(--border-soft)",
    background: "var(--bg-surface-2)",
  },
  planeBtn: {
    border: "none",
    background: "transparent",
    color: "var(--muted)",
    borderRadius: 7,
    padding: "4px 12px",
    cursor: "pointer",
    fontWeight: 900,
    fontSize: 12,
  },
  planeBtnActive: { background: "var(--red)", color: "white" },
  layer: { display: "flex", gap: 10, alignItems: "center", flex: 1, minWidth: 200 },
  layerText: { fontSize: 12, fontWeight: 800, color: "var(--muted)", whiteSpace: "nowrap", minWidth: 96 },
  range: { flex: 1, minWidth: 80 },
  canvasWrap: { width: "100%", minWidth: 0, display: "grid", justifyItems: "center" },
  canvas: { display: "block", borderRadius: 6 },
  empty: { color: "var(--muted)", fontWeight: 800, padding: 30 },
  hint: { fontSize: 11, color: "var(--muted)", fontWeight: 700 },
};
