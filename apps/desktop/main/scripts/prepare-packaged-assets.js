const fs = require("fs");
const path = require("path");

const mainDir = path.resolve(__dirname, "..");
const repoRoot = path.resolve(mainDir, "..", "..", "..");

// Mesmo nome de pasta que o Makefile usa em OUT_DIR (dist/$(PLATFORM))
const isWindows = process.platform === "win32";
const platform = isWindows ? "win-x64" : "linux-x64";
const exe = isWindows ? ".exe" : "";

// ===== ORIGENS =====
const rendererDist = path.join(repoRoot, "apps", "desktop", "renderer", "dist");
const backendSource = path.join(repoRoot, "backend", "dist", platform);

// ===== DESTINOS =====
const outRenderer = path.join(mainDir, "resources", "renderer-dist");
const outBackend = path.join(mainDir, "resources", "backend", platform);

// ===== HELPERS =====
function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function rmrf(target) {
  fs.rmSync(target, { recursive: true, force: true });
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    throw new Error(`Source folder not found: ${src}`);
  }

  ensureDir(dest);

  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function assertExists(filePath, label) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing ${label}: ${filePath}`);
  }
}

function makeExecutable(filePath) {
  if (fs.existsSync(filePath)) {
    fs.chmodSync(filePath, 0o755);
  }
}

// ===== MAIN =====
function main() {
  console.log("Preparing packaged assets...");

  rmrf(outRenderer);
  rmrf(outBackend);

  // copia renderer e backend
  copyDir(rendererDist, outRenderer);
  copyDir(backendSource, outBackend);
  // O simulador é GPL-3.0: a licença e os autores acompanham o executável
  for (const name of ["LICENSE", "AUTHORS"]) {
    fs.copyFileSync(path.join(repoRoot, "backend", name), path.join(outBackend, name));
  }

  // valida renderer
  assertExists(path.join(outRenderer, "index.html"), "renderer index.html");

  // valida backend
  const cpuBin = path.join(outBackend, `mc_sim_cpu${exe}`);
  const gpuBin = path.join(outBackend, `mc_sim${exe}`);

  assertExists(cpuBin, "CPU backend binary");
  // No Windows só existe o build de CPU
  if (!isWindows) assertExists(gpuBin, "GPU backend binary");

  // permissões
  makeExecutable(cpuBin);
  makeExecutable(gpuBin);

  console.log("Packaged assets prepared successfully.");
  console.log("Renderer:", outRenderer);
  console.log("Backend :", outBackend);
}

main();