// Gera arquivos para `geometry custom` (formato: backend/README.md, "Geometries"). A regra das camadas é a do cilindro
// do artigo (backend/tests/regression/make_cylinder.py): bulk até o raio R e uma casca de superfície até R + 2.

export const SHAPES = ["cylinder", "cylinder_shell", "sphere_shell"];

// Raio externo R, raio interno Ri (só nas cascas) e comprimento L (só nos cilindros).
export function geometryError({ shape, R, Ri, L }) {
  if (!Number.isInteger(R) || R < 3 || R > 100) return "geoErrRadius";
  if (shape !== "cylinder" && (!Number.isInteger(Ri) || Ri < 3 || Ri >= R)) return "geoErrInner";
  if (shape !== "sphere_shell" && (!Number.isInteger(L) || L < 2 || L > 400 || L % 2)) return "geoErrLength";
  return "";
}

export function buildGeometry({ shape, R, Ri, L }) {
  const sphere = shape === "sphere_shell";
  const hollow = shape !== "cylinder";
  const n = 2 * R + 3; // ímpar: o centro cai em um sítio, o mesmo usado nas colunas radiais do po.dat
  const nz = sphere ? n : L;
  const c = R + 1;
  const lines = ["x,y,z,nx,ny,nz,pt"];
  const f = (v) => String(Number(v.toFixed(6)));

  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const [x, y, z] = [i - c, j - c, sphere ? k - c : 0];
        const r = Math.hypot(x, y, z);
        let pt = 0;
        let sign = 0;
        if (hollow && r < Ri) {
          // Superfície interna: a normal aponta para fora da amostra, isto é, para o centro.
          if (r >= Ri - 2) [pt, sign] = [3, -1];
        } else if (r <= R) pt = 1;
        else if (r <= R + 2) [pt, sign] = [2, 1];
        const s = sign && r > 0 ? sign / r : 0;
        lines.push(`${i},${j},${k},${f(x * s)},${f(y * s)},${f(z * s)},${pt}`);
      }
    }
  }

  const name = [shape, `R${R}`, hollow ? `Ri${Ri}` : "", sphere ? "" : `L${L}`].filter(Boolean).join("_");
  return { name, text: lines.join("\n") + "\n", size: [n, n, nz], surfaces: hollow ? 2 : 1 };
}

// Parâmetros que acompanham a geometria gerada: rede, contornos e as colunas radiais que fazem sentido nela.
export function geometryParams(shape, size) {
  const sphere = shape === "sphere_shell";
  return {
    geometry: "custom",
    Nx: String(size[0]),
    Ny: String(size[1]),
    Nz: String(size[2]),
    xbound: "free",
    ybound: "free",
    zbound: sphere ? "free" : "periodic",
    radial: sphere ? "sphere" : "cylinder",
  };
}
