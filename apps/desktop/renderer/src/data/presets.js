import { defaultParams } from "../utils/params.js";

// Sistemas do artigo do McLics (seções 6.1, 6.2 e apêndice A). Rede, potencial, ancoragem e campo são os do artigo,
// salvo onde indicado; os passos de Monte Carlo e o número de pontos foram reduzidos para rodar em CPU.
const E7 = { potential: "ghrl", k11: "1.48", k22: "1", k33: "2.28" };
const PEAR = { potential: "pear", A: "1.5", B1: "0.09", C: "0.3" };
const planarX = (id, W, type = "rp") => ({ id, type, W, theta_s: "90", phi_s: "0" });
const homeotropic = (id, W, type = "homeotropic") => ({ id, type, W, theta_s: "0", phi_s: "0" });

export const PRESETS = [
  {
    id: "transition",
    params: {
      Nx: "16", Ny: "16", Nz: "16", potential: "ll", A: "1",
      Ti: "1.24", Tf: "1.02", dT: "-0.02", MCT: "1000", MCS: "4000",
    },
  },
  {
    id: "freedericksz",
    params: {
      Nx: "10", Ny: "10", Nz: "16", ...E7, geometry: "slab", zbound: "free",
      evol: "electric", Ti: "0.0008", Ei: "0.1", Ef: "1.2", dE: "0.05", MCT: "8000", MCS: "500",
      elecX: "0", elecY: "0", elecZ: "1", elecA: "0.25",
      ic: "homogeneous", theta_0: "90", phi_0: "0", anchoring: [planarX(0, "10"), planarX(1, "10")],
    },
  },
  {
    id: "pearPhases",
    params: {
      Nx: "20", Ny: "20", Nz: "20", ...PEAR, xbound: "free", ybound: "free", zbound: "periodic",
      Ti: "1.4", Tf: "0.1", dT: "-0.1", MCT: "1500", MCS: "500",
    },
  },
  {
    id: "pearDroplet",
    params: {
      Nx: "21", Ny: "21", Nz: "21", ...PEAR, geometry: "sphere", xbound: "free", ybound: "free", zbound: "free",
      radial: "sphere", Ti: "1.4", Tf: "0.1", dT: "-0.1", MCT: "1500", MCS: "500", anchoring: [homeotropic(0, "1.5")],
    },
  },
  {
    id: "chiralCylinder",
    geometry: { shape: "cylinder", R: 10, L: 24 },
    params: {
      ...E7, p0: "25", Ti: "1.2", Tf: "0.1", dT: "-0.1", MCT: "2000", MCS: "300",
      anchoring: [homeotropic(0, "5", "homeotropic_ghrl")],
    },
  },
  {
    id: "hybridCell",
    params: {
      Nx: "32", Ny: "32", Nz: "20", ...E7, p0: "40", geometry: "slab", zbound: "free", radial: "none",
      Ti: "1.2", Tf: "0.1", dT: "-0.1", MCT: "1000", MCS: "300",
      elecX: "0", elecY: "0", elecZ: "1", elecA: "0.05", anchoring: [homeotropic(0, "1"), planarX(1, "1")],
    },
  },
];

export function presetParams(preset) {
  return { ...defaultParams(), ...preset.params };
}
