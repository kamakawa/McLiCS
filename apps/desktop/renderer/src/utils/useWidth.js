import { useEffect, useState } from "react";

/** Largura de um elemento em pixels, para desenhar gráficos com texto do mesmo tamanho em qualquer janela. */
export function useWidth(ref, initial = 600) {
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return width;
}
