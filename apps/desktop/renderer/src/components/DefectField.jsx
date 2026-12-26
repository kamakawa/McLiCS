import { useEffect, useRef } from "react";
import { useUi } from "./Shell.jsx";

const CELL = 23;

/**
 * O símbolo do McLiCS desenhado como o simulador vê: um diretor por sítio da rede em volta de um defeito +1/2
 * (o ângulo do diretor é metade do ângulo polar), em vermelho perto do núcleo. O defeito segue o ponteiro.
 */
export default function DefectField() {
  const { theme } = useUi();
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const area = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue("--text-main").trim();
    const red = css.getPropertyValue("--red").trim();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let core = null;
    let target = null;
    let frame = 0;

    const rest = () => ({ x: w * 0.74, y: h * 0.52 });

    const draw = () => {
      const ratio = window.devicePixelRatio || 1;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineCap = "round";
      ctx.lineWidth = 1.9;
      const left = w * 0.42; // o texto fica à esquerda daqui
      for (let y = CELL / 2; y < h; y += CELL) {
        for (let x = w - CELL / 2; x > left; x -= CELL) {
          const dx = x - core.x;
          const dy = y - core.y;
          const r = Math.hypot(dx, dy);
          const angle = Math.atan2(dy, dx) / 2;
          const L = CELL * 0.39 * Math.min(1, 0.35 + r / 60);
          const heat = Math.max(0, 1 - r / 92);
          const fade = Math.min(1, (x - left) / (w * 0.2));
          for (const [color, alpha] of [[ink, 0.62 * (1 - heat)], [red, heat]]) {
            if (alpha <= 0) continue;
            ctx.globalAlpha = alpha * fade;
            ctx.strokeStyle = color;
            ctx.beginPath();
            ctx.moveTo(x - Math.cos(angle) * L, y - Math.sin(angle) * L);
            ctx.lineTo(x + Math.cos(angle) * L, y + Math.sin(angle) * L);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const step = () => {
      core.x += (target.x - core.x) * 0.07;
      core.y += (target.y - core.y) * 0.07;
      draw();
      frame = Math.hypot(target.x - core.x, target.y - core.y) > 0.3 ? requestAnimationFrame(step) : 0;
    };
    const moveTo = (point) => {
      target = point;
      if (!frame) frame = requestAnimationFrame(step);
    };
    const onMove = (e) => {
      const box = canvas.getBoundingClientRect();
      const x = e.clientX - box.left;
      moveTo(x > w * 0.5 ? { x, y: e.clientY - box.top } : rest());
    };
    const onLeave = () => moveTo(rest());

    const ro = new ResizeObserver(() => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      core = rest();
      target = rest();
      draw();
    });
    ro.observe(canvas);
    if (!still) {
      area.addEventListener("pointermove", onMove);
      area.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerleave", onLeave);
    };
  }, [theme]);

  return <canvas ref={ref} aria-hidden="true" />;
}
