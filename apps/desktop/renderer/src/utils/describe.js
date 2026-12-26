import { SWEEP_SYMBOL, fmtNumber, summarize } from "./poData.js";

// Textos sobre uma execução, compartilhados pelo resumo, pelos gráficos e pelo relatório em PDF.
// `t` é a função de tradução da tela.

export function axisLabel(t, table) {
  return t(`axis_${table.sweep}`);
}

export function quantityLabel(t, id) {
  return t(`q_${id}`);
}

export function quantityHint(t, id) {
  return t(`d_${id.replace(/_(sph|cyl)$/, "")}`);
}

export function xText(table, x) {
  return `${SWEEP_SYMBOL[table.sweep]} = ${fmtNumber(x)}`;
}

export function runCards(t, table, params) {
  const d = summarize(table, params);
  if (!d) return [];
  const withSd = (v, sd) => (sd === null ? fmtNumber(v) : `${fmtNumber(v)} ± ${Number(sd.toPrecision(2))}`);
  const at = (x) => t("atX", { x: xText(table, x) });
  return [
    {
      label: t("sumRange"),
      value: `${fmtNumber(d.xFirst)} → ${fmtNumber(d.xLast)}`,
      sub: `${axisLabel(t, table)} · ${t("sumPoints")}: ${d.n}`,
    },
    { label: t("sumFinalS"), value: withSd(d.S.last, d.S.sd), sub: at(d.xLast) },
    { label: t("sumFinalE"), value: withSd(d.E.last, d.E.sd), sub: at(d.xLast) },
    d.P ? { label: t("sumFinalP"), value: fmtNumber(d.P.last), sub: at(d.xLast) } : null,
    d.cvPeak ? { label: t("sumCvPeak"), value: fmtNumber(d.cvPeak.value, 2), sub: at(d.cvPeak.x) } : null,
  ].filter(Boolean);
}

export function runInsights(t, table, params) {
  const d = summarize(table, params);
  if (!d) return [];
  if (d.direction === "single") return [t("insSingle", { s: fmtNumber(d.S.last), e: fmtNumber(d.E.last) })];

  const sweep = t(`sweep_${d.sweep}_${d.direction}`, { a: fmtNumber(d.xFirst), b: fmtNumber(d.xLast) });
  const change = (q, v) => t("insChange", { sweep, q, from: fmtNumber(v.first), to: fmtNumber(v.last) });
  const out = [change("S", d.S), change("E", d.E)];
  if (d.P) out.push(change("P", d.P));
  if (d.jump) {
    out.push(
      t("insJump", {
        delta: fmtNumber(d.jump.delta),
        a: xText(table, d.jump.from),
        b: xText(table, d.jump.to),
      })
    );
  }
  if (d.cvPeak) out.push(t("insCv", { x: fmtNumber(d.cvPeak.x) }));
  return out;
}

// Nome curto de uma execução: o que ela simula e quando começou.
export function runTitle(t, lang, run) {
  const p = run.params;
  const kind = p ? `${p.potential} · ${p.geometry} · ${p.evol} · ${p.Nx}×${p.Ny}×${p.Nz}` : run.id;
  const when = new Date(run.startedAt).toLocaleString(lang, { dateStyle: "short", timeStyle: "short" });
  return { kind, when };
}
