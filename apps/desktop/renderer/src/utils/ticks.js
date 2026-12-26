// Marcas de eixo em valores redondos (1, 2 ou 5 × 10ⁿ) dentro do intervalo. Com `integer`, só inteiros: não existe
// "bloco 2.5".
export function axisTicks(min, max, count, integer = false) {
  if (min === max) return [min];
  const raw = (max - min) / Math.max(1, count - 1);
  const power = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 5, 10].find((m) => m * power >= raw * 0.999) * power;
  if (integer) step = Math.max(1, Math.ceil(step));
  const out = [];
  for (let i = Math.ceil(min / step - 1e-6); i * step <= max + step * 1e-6; i++) out.push(Number((i * step).toPrecision(12)));
  return out;
}
