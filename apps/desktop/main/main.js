const { app, BrowserWindow, ipcMain, shell, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn, spawnSync } = require("child_process");
const { parseParamText, prepareParamText, inspectCsv } = require("./backendParams");

let mainWindow = null;
let running = null;
const finishedRuns = new Map();
const MAX_FINISHED_RUNS = 30;

/* ================= WINDOW ================= */

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    backgroundColor: "#fafafa",
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  
  if (app.isPackaged) {
    const indexPath = path.join(process.resourcesPath, "renderer-dist", "index.html");
    mainWindow.loadFile(indexPath);
  } else {
    mainWindow.loadURL("http://localhost:5173/");
  }
}
app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

/* ================= UTIL ================= */

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function send(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function rememberFinishedRun(id, payload) {
  if (!id) return;
  finishedRuns.set(String(id), payload);

  while (finishedRuns.size > MAX_FINISHED_RUNS) {
    const firstKey = finishedRuns.keys().next().value;
    finishedRuns.delete(firstKey);
  }
}

function getFinishedRun(id) {
  if (!id) return null;
  return finishedRuns.get(String(id)) || null;
}

function projectRoot() {
  return path.resolve(__dirname, "..", "..", "..");
}

const IS_WINDOWS = process.platform === "win32";

// Mesmo nome de pasta que o Makefile usa em OUT_DIR (dist/$(PLATFORM))
function backendPlatform() {
  return IS_WINDOWS ? "win-x64" : "linux-x64";
}

function backendSourceDir() {
  return path.join(projectRoot(), "backend");
}

function devBackendDir() {
  return path.join(backendSourceDir(), "dist", backendPlatform());
}

function packagedBackendDir() {
  return path.join(process.resourcesPath, "backend", backendPlatform());
}

function backendDir() {
  return app.isPackaged ? packagedBackendDir() : devBackendDir();
}

function backendBinaryName(mode) {
  const name = mode === "cpu" ? "mc_sim_cpu" : "mc_sim";
  return IS_WINDOWS ? `${name}.exe` : name;
}

// No Windows o backend é compilado com o make/g++ do MSYS2 (MinGW64)
function msys2Root() {
  return process.env.MSYS2_ROOT || "C:\\msys64";
}

function makeCommand() {
  if (!IS_WINDOWS) {
    return { cmd: "make", env: process.env };
  }

  const root = msys2Root();
  const cmd = path.join(root, "usr", "bin", "make.exe");
  const toolPath = [path.join(root, "mingw64", "bin"), path.join(root, "usr", "bin")];

  return {
    cmd,
    env: {
      ...process.env,
      PATH: [...toolPath, process.env.PATH || ""].join(path.delimiter),
    },
    missing: !fs.existsSync(cmd)
      ? `MSYS2 não encontrado em ${root}. Instale o MSYS2 (com mingw-w64-x86_64-gcc, mingw-w64-x86_64-gsl e make) ou defina MSYS2_ROOT.`
      : "",
  };
}

function runsBaseDir() {
  return path.join(app.getPath("documents"), "McLiCSRuns");
}

function realPath(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

function safeInsideReal(parent, child) {
  const P = realPath(parent);
  const C = realPath(child);

  if (P === C) return true;

  const rel = path.relative(P, C);
  return !!rel && !rel.startsWith("..") && !path.isAbsolute(rel);
}

/* ================= RECENTS ================= */

const recentsFile = () => path.join(app.getPath("userData"), "mclics_recents.json");

function loadRecents() {
  try {
    if (!fs.existsSync(recentsFile())) return [];
    const data = JSON.parse(fs.readFileSync(recentsFile(), "utf8"));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveRecents(items) {
  try {
    fs.writeFileSync(recentsFile(), JSON.stringify(items, null, 2), "utf8");
  } catch (e) {
    console.error("saveRecents error:", e);
  }
}

function touchRecent(filePath) {
  if (!filePath) return loadRecents();

  const existing = loadRecents().filter((r) => r?.path !== filePath);

  const name = path.basename(filePath);
  const item = {
    name,
    path: filePath,
    lastOpenedAt: Date.now(),
  };

  const next = [item, ...existing].slice(0, 20);
  saveRecents(next);
  return next;
}

function removeRecent(filePath) {
  const next = loadRecents().filter((r) => r?.path !== filePath);
  saveRecents(next);
  return next;
}

ipcMain.handle("get-recents", async () => loadRecents());

ipcMain.handle("open-recent-project", async (_e, { filePath }) => {
  try {
    if (!filePath) {
      return { canceled: true };
    }

    if (!fs.existsSync(filePath)) {
      const recents = removeRecent(filePath);
      return {
        canceled: false,
        missing: true,
        recents,
      };
    }

    const text = fs.readFileSync(filePath, "utf8");
    const params = parseParamText(text, path.dirname(filePath));
    const recents = touchRecent(filePath);

    return {
      canceled: false,
      filePath,
      text,
      params,
      recents,
    };
  } catch (e) {
    console.error("open-recent-project error:", e);
    return {
      canceled: false,
      error: String(e),
    };
  }
});
/* ================= PARAM FILE DIALOGS ================= */

ipcMain.handle("open-param-file", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Open parameter file",
    properties: ["openFile"],
    filters: [
      { name: "Parameter files", extensions: ["txt", "dat", "cfg"] },
      { name: "All files", extensions: ["*"] },
    ],
  });

  if (result.canceled || !result.filePaths?.length) {
    return { canceled: true };
  }

  const filePath = result.filePaths[0];
  const text = fs.readFileSync(filePath, "utf8");
  const params = parseParamText(text, path.dirname(filePath));
  const recents = touchRecent(filePath);

  return {
    canceled: false,
    filePath,
    text,
    params,
    recents,
  };
});

ipcMain.handle("export-param-file", async (_e, { paramText }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: "Export parameter file",
    defaultPath: path.join(app.getPath("documents"), "param.txt"),
    filters: [{ name: "Text", extensions: ["txt"] }],
  });

  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }

  fs.writeFileSync(result.filePath, String(paramText || ""), "utf8");
  const recents = touchRecent(result.filePath);

  return {
    canceled: false,
    filePath: result.filePath,
    recents,
  };
});

/* ================= RUN FILES ================= */

function walkFiles(dir, out = [], base = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === ".git" || ent.name === "node_modules") continue;
      walkFiles(full, out, base);
    } else {
      out.push(path.relative(base, full));
    }
  }
  return out;
}

ipcMain.handle("list-run-files", async (_e, { workdir }) => {
  if (!workdir) return { files: [] };
  if (!fs.existsSync(workdir)) return { files: [] };

  const base = runsBaseDir();

  if (!safeInsideReal(base, workdir)) {
    const msg =
      `Invalid workdir (outside McLiCSRuns).\n` +
      `base=${base}\n` +
      `workdir=${workdir}\n` +
      `baseReal=${realPath(base)}\n` +
      `workdirReal=${realPath(workdir)}\n`;
    throw new Error(msg);
  }

  const relFiles = walkFiles(workdir).sort((a, b) => a.localeCompare(b));

  const files = relFiles.map((relPath) => {
    const abs = path.join(workdir, relPath);
    let mtimeMs = 0;

    try {
      mtimeMs = fs.statSync(abs).mtimeMs;
    } catch {}

    return {
      path: relPath,
      mtimeMs,
    };
  });

  return { files };
});

ipcMain.handle("read-run-file", async (_e, { workdir, relPath, maxBytes = 2_000_000 }) => {
  if (!workdir || !relPath) return { text: "", truncated: false };

  const base = runsBaseDir();

  if (!safeInsideReal(base, workdir)) {
    throw new Error(
      `Invalid workdir (outside McLiCSRuns).\nbase=${base}\nworkdir=${workdir}`
    );
  }

  // Sem isto o path.resolve trataria um "/" ou "\" inicial como raiz do disco.
  const cleanRel = String(relPath).replace(/^[\\/]+/, "");
  const abs = path.resolve(workdir, cleanRel);

  if (!safeInsideReal(workdir, abs)) {
    throw new Error(`Invalid file path.\nworkdir=${workdir}\nabs=${abs}`);
  }

  if (!fs.existsSync(abs)) {
    return { text: "", truncated: false, error: "File not found." };
  }

  const stat = fs.statSync(abs);
  const limit = Math.max(1_000, Number(maxBytes) || 2_000_000);

  const fd = fs.openSync(abs, "r");
    try {
      const size = Math.min(stat.size, limit);
      const buf = Buffer.alloc(size);
      fs.readSync(fd, buf, 0, size, 0);

      const truncated = stat.size > limit;
      let text = buf.toString("utf8");

      if (truncated) {
        text += `\n\n--- TRUNCATED: showing first ${size} bytes of ${stat.size} ---\n`;
      }

      return { text, truncated };
    } finally {
      fs.closeSync(fd);
    }
});

/* ================= PREVIOUS RUNS ================= */

function countPoints(workdir) {
  try {
    const lines = fs.readFileSync(path.join(workdir, "po.dat"), "utf8").split("\n").filter((l) => l.trim());
    return lines.filter((l) => /^\s*[-+.\d]/.test(l)).length;
  } catch {
    return 0;
  }
}

function readRunParams(workdir) {
  try {
    // A cópia de ic_file e boundary_file fica na própria pasta da execução.
    return parseParamText(fs.readFileSync(path.join(workdir, "param.txt"), "utf8"), workdir);
  } catch {
    return null;
  }
}

ipcMain.handle("list-runs", async () => {
  const base = runsBaseDir();
  if (!fs.existsSync(base)) return { runs: [] };

  const runs = fs
    .readdirSync(base, { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^run_\d+$/.test(e.name))
    .map((e) => {
      const workdir = path.join(base, e.name);
      return {
        id: e.name.slice(4),
        workdir,
        startedAt: Number(e.name.slice(4)),
        params: readRunParams(workdir),
        points: countPoints(workdir),
        running: running?.workdir === workdir,
      };
    })
    .filter((r) => r.params)
    .sort((a, b) => b.startedAt - a.startedAt);
  return { runs };
});

ipcMain.handle("read-run-params", async (_e, { workdir }) => {
  if (!workdir || !safeInsideReal(runsBaseDir(), workdir)) throw new Error("Invalid workdir (outside McLiCSRuns).");
  return { params: readRunParams(workdir) };
});

/* ================= GEOMETRY / INITIAL CONDITION FILES ================= */

ipcMain.handle("pick-csv-file", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile"],
    filters: [
      { name: "CSV", extensions: ["csv"] },
      { name: "All files", extensions: ["*"] },
    ],
  });
  if (result.canceled || !result.filePaths?.length) return { canceled: true };
  return { canceled: false, filePath: result.filePaths[0], info: inspectCsv(result.filePaths[0]) };
});

ipcMain.handle("inspect-csv", async (_e, { filePath }) => inspectCsv(String(filePath || "")));

ipcMain.handle("write-geometry-file", async (_e, { name, text }) => {
  const dir = path.join(runsBaseDir(), "geometries");
  ensureDir(dir);
  const filePath = path.join(dir, `${String(name).replace(/[^\w.-]/g, "_")}.csv`);
  fs.writeFileSync(filePath, String(text || ""), "utf8");
  return { filePath, info: inspectCsv(filePath) };
});

ipcMain.handle("open-run-folder", async (_e, { workdir }) => {
  if (!workdir) return { ok: false };
  if (!fs.existsSync(workdir)) return { ok: false };

  const base = runsBaseDir();
  if (!safeInsideReal(base, workdir)) {
    throw new Error("Invalid workdir (outside McLiCSRuns).");
  }

  await shell.openPath(workdir);
  return { ok: true };
});

ipcMain.handle("get-sim-status", async (_event, { id }) => {
  const rid = String(id || "");

  if (!rid) return { found: false };

  if (running?.id === rid) {
    return {
      found: true,
      finished: false,
      id: rid,
      workdir: running.workdir,
      paramPath: running.paramPath,
      exePath: running.exePath,
      mode: running.mode,
    };
  }

  const done = getFinishedRun(rid);
  if (done) {
    return {
      found: true,
      finished: true,
      ...done,
    };
  }

  return { found: false };
});

/* ================= RUN ================= */

ipcMain.handle("run-sim", async (_event, { mode, paramText }) => {
  if (running?.child) {
    throw new Error("A simulation is already running.");
  }

  const id = `${Date.now()}`;

  ensureDir(runsBaseDir());
  const workdir = path.join(runsBaseDir(), `run_${id}`);
  ensureDir(workdir);

  const paramPath = path.join(workdir, "param.txt");

  const backend = backendDir();
  const exePath = path.join(backend, backendBinaryName(mode));

  // Tudo o que o simulador escreve também fica na pasta da execução.
  const log = (type, data) => {
    try {
      fs.appendFileSync(path.join(workdir, "run.log"), data);
    } catch {
      // Sem o arquivo de log a simulação continua valendo.
    }
    send("sim-log", { id, type, data });
  };

  const finishRun = (payload) => {
    const donePayload = {
      id,
      workdir,
      paramPath,
      exePath,
      mode,
      ...payload,
    };

    rememberFinishedRun(id, donePayload);
    send("sim-done", donePayload);

    if (running?.id === id) {
      running = null;
    }
  };

  try {
    if (IS_WINDOWS && mode !== "cpu") {
      const msg = "O modo GPU ainda não é suportado no Windows. Use o modo CPU.";
      finishRun({ code: -1, error: msg, stage: "platform" });
      throw new Error(msg);
    }

    try {
      fs.writeFileSync(paramPath, prepareParamText(paramText, { mode, workdir }), "utf8");
    } catch (e) {
      finishRun({ code: -1, error: e.message, stage: "params" });
      throw e;
    }

    if (!app.isPackaged) {
      console.log("===== COMPILING BACKEND (DEV MODE) =====");
      console.log("Mode:", mode);
      console.log("Backend:", backend);

      const make = makeCommand();
      if (make.missing) {
        finishRun({ code: -1, error: make.missing, stage: "compile" });
        throw new Error(make.missing);
      }

      const makeArgs = mode === "cpu" ? ["CPU"] : [];
      const compile = spawnSync(make.cmd, makeArgs, {
        cwd: backendSourceDir(),
        env: make.env,
        encoding: "utf8",
      });

      if (compile.stdout) log("stdout", compile.stdout);
      if (compile.stderr) log("stderr", compile.stderr);

      if (compile.status !== 0) {
        const compileError = compile.stderr || compile.stdout || "Compilation failed.";
        finishRun({
          code: compile.status ?? -1,
          error: compileError,
          stage: "compile",
        });
        throw new Error("Compilation failed. Check logs in Running screen / terminal.");
      }

      console.log("Compilation OK");
    } else {
      console.log("===== PACKAGED MODE =====");
      console.log("Using bundled backend from:", backend);
    }

    if (!fs.existsSync(exePath)) {
      const msg = `Binary not found: ${exePath}`;
      finishRun({
        code: -1,
        error: msg,
        stage: "binary",
      });
      throw new Error(msg);
    }

    console.log("===== STARTING SIMULATION =====");
    console.log("Executable:", exePath);
    console.log("Param:", paramPath);
    console.log("Workdir:", workdir);

    const child = spawn(exePath, ["param.txt"], {
      cwd: workdir,
      env: {
        ...process.env,
        PATH: `${backend}${path.delimiter}${process.env.PATH || ""}`,
      },
    });

    running = {
      id,
      child,
      workdir,
      paramPath,
      exePath,
      mode,
      canceled: false,
      lastError: "",
      lastOutput: "",
    };

    child.stdout.on("data", (d) => {
      const text = d.toString();

      if (running?.id === id) {
        running.lastOutput = `${running.lastOutput || ""}${text}`.slice(-1200);
      }

      log("stdout", text);
    });

    child.stderr.on("data", (d) => {
      const text = d.toString();

      if (running?.id === id) {
        running.lastError = `${running.lastError || ""}${text}`.slice(-12000);
      }

      log("stderr", text);
    });

    child.on("close", (code, signal) => {
      const wasCanceled = !!running?.canceled;
      // Alguns erros de ancoragem saem no stdout do simulador
      const errorText = (running?.lastError || "").trim() || (running?.lastOutput || "").trim();

      finishRun({
        code,
        signal: signal || null,
        canceled: wasCanceled,
        error:
          Number(code) === 0 || wasCanceled
            ? ""
            : errorText || `Backend exited with code ${code}.`,
      });
    });

    child.on("error", (err) => {
      finishRun({
        code: -1,
        error: err?.message || "Failed to start backend process.",
        stage: "spawn",
      });
    });

    return { id, workdir, paramPath, exePath, mode };
  } catch (err) {
    if (!getFinishedRun(id)) {
      finishRun({
        code: -1,
        error: err?.message || String(err),
        stage: "unexpected",
      });
    }
    throw err;
  }
});

/* ================= CANCEL ================= */

ipcMain.handle("cancel-sim", async () => {
  if (!running?.child) return { ok: false };

  try {
    running.canceled = true;
    running.child.kill("SIGTERM");
  } catch {}

  return { ok: true };
});

/* ================= REPORT (PDF) ================= */

ipcMain.handle("export-report-pdf", async (_event, payload) => {
  try {
    const {
      logoDataUrl = "",
      lang = "en",
      labels = {},
      cards = [],
      insights = [],
      paramGroups = [],
      notes = "",
      poPlots = [],
      poTable = null,
    } = payload || {};

    const { canceled, filePath } = await dialog.showSaveDialog({
      title: "Save report",
      defaultPath: path.join(app.getPath("documents"), "mclics-report.pdf"),
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });

    if (canceled || !filePath) return { canceled: true };

    const esc = (s) =>
      String(s ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");

    const notesTrimmed = String(notes || "").trim();
    const showNotes = notesTrimmed.length > 0;

    // Todos os textos chegam prontos da tela, no idioma dela.
    const L = (key) => esc(labels[key] || "");
    const sectionHeader = (title) => `<div class="section-header"><div class="h2">${title}</div></div>`;

    const plotsHtml = Array.isArray(poPlots)
      ? poPlots
          .filter((p) => p?.dataUrl)
          .map(
            (p) => `
              <div class="section keep-together">
                ${sectionHeader(esc(p.title))}
                <div class="plot">
                  <img src="${p.dataUrl}" />
                </div>
              </div>
            `
          )
          .join("")
      : "";

    const summaryHtml = cards.length
      ? `
        <div class="section keep-together">
          ${sectionHeader(L("summary"))}
          <div class="summary-grid">
            ${cards
              .map(
                (c) => `
                  <div class="metric-card">
                    <div class="metric-label">${esc(c.label)}</div>
                    <div class="metric-value">${esc(c.value)}</div>
                    ${c.sub ? `<div class="metric-sub">${esc(c.sub)}</div>` : ""}
                  </div>
                `
              )
              .join("")}
          </div>
          ${
            insights.length
              ? `<div class="insight-box">${insights.map((line) => `<p>${esc(line)}</p>`).join("")}</div>`
              : ""
          }
        </div>
      `
      : "";

    const notesHtml = showNotes
      ? `
        <div class="section keep-together">
          ${sectionHeader(L("notes"))}
          <pre>${esc(notesTrimmed)}</pre>
        </div>
      `
      : "";

    const paramsHtml = paramGroups.length
      ? `
        <div class="section">
          ${sectionHeader(L("params"))}

          <div class="param-groups">
            ${paramGroups
              .map(
                ({ title, rows }) => `
                  <div class="param-card keep-together">
                    <div class="param-card-title">${esc(title)}</div>
                    <div class="param-list">
                      ${rows
                        .map(
                          (row) => `
                            <div class="param-row">
                              <div class="param-key">${esc(row.key)}</div>
                              <div class="param-value">${esc(row.value || "—")}</div>
                            </div>
                          `
                        )
                        .join("")}
                    </div>
                  </div>
                `
              )
              .join("")}
          </div>
        </div>
      `
      : "";

    const tableHtml = (() => {
      if (!poTable || !Array.isArray(poTable.rows) || !poTable.rows.length) return "";

      const headers =
        Array.isArray(poTable.headers) && poTable.headers.length
          ? poTable.headers
          : poTable.rows[0].map((_, i) => `col${i}`);

      const maxRows = 500;
      const rows = poTable.rows.slice(0, maxRows);

      return `
        <div class="section">
          ${sectionHeader(L("table"))}

          <div class="hint">${L("rows").replace("{n}", rows.length).replace("{total}", poTable.rows.length)}</div>

          <div class="tableWrap">
            <table>
              <thead>
                <tr>
                  ${headers.map((h) => `<th>${esc(h)}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                ${rows
                  .map(
                    (r, i) => `
                      <tr class="${i % 2 === 0 ? "even" : "odd"}">
                        ${r.map((v) => `<td>${esc(v)}</td>`).join("")}
                      </tr>
                    `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    })();

    const exportDate = new Date();
    const exportDateText = exportDate.toLocaleString(lang, {
      year: "numeric",
      month: "long",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    const html = `
      <!doctype html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>McLiCS Report</title>
        <style>
          @page { margin: 26px; }

          body{
            font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;
            color:#111;
            background:#fff;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .report-shell{
            display:block;
          }

          .header{
            display:flex;
            align-items:center;
            justify-content:space-between;
            gap:24px;
            padding: 0 0 16px 0;
            border-bottom: 2px solid rgba(0,0,0,0.08);
            margin-bottom: 20px;
          }

          .header-left{
            display:flex;
            align-items:center;
            gap:18px;
          }

          .logo{
            height: 120px;
            max-width: 280px;
            object-fit: contain;
            display:block;
          }

          .header-copy{
            display:grid;
            gap:4px;
          }

          .report-kicker{
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: rgba(0,0,0,0.52);
          }

          .report-title{
            font-size: 28px;
            font-weight: 950;
            letter-spacing: -0.6px;
            line-height: 1.05;
            margin:0;
          }

          .report-subtitle{
            font-size: 13px;
            color: rgba(0,0,0,0.68);
            font-weight: 600;
            margin-top: 2px;
          }

          .header-meta{
            text-align:right;
            display:grid;
            gap:5px;
            align-self:flex-start;
            padding-top: 6px;
          }

          .meta-label{
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: rgba(0,0,0,0.48);
            font-weight: 800;
          }

          .meta-value{
            font-size: 12px;
            font-weight: 700;
            color: rgba(0,0,0,0.78);
          }

          .section{
            margin: 0 0 22px 0;
          }

          .keep-together{
            break-inside: avoid;
          }

          .section-header{
            display:flex;
            justify-content:space-between;
            align-items:flex-end;
            gap:12px;
            margin-bottom: 10px;
          }

          .h2{
            font-size: 16px;
            font-weight: 950;
            margin: 0;
            letter-spacing: -0.25px;
          }

          .hint{
            font-size: 11px;
            color: rgba(0,0,0,0.55);
            margin-bottom: 8px;
            font-weight: 600;
          }

          .summary-grid{
            display:grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
            margin-top: 8px;
          }

          .metric-card{
            border: 1px solid rgba(0,0,0,0.10);
            border-radius: 14px;
            padding: 12px;
            background: linear-gradient(180deg, rgba(248,248,248,0.95), rgba(255,255,255,1));
          }

          .metric-label{
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: rgba(0,0,0,0.50);
            font-weight: 800;
            margin-bottom: 6px;
          }

          .metric-value{
            font-size: 20px;
            font-weight: 950;
            letter-spacing: -0.35px;
          }

          .metric-sub{
            margin-top: 4px;
            font-size: 11px;
            color: rgba(0,0,0,0.58);
            font-weight: 700;
          }

          .insight-box{
            margin-top: 14px;
            border-left: 4px solid rgba(0,0,0,0.16);
            background: rgba(0,0,0,0.025);
            padding: 12px 14px;
            border-radius: 0 12px 12px 0;
          }

          .insight-box p{
            margin: 6px 0;
            font-size: 12px;
            line-height: 1.55;
          }

          .param-groups{
            display:grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
          }

          .param-card{
            border: 1px solid rgba(0,0,0,0.10);
            border-radius: 14px;
            padding: 12px;
            background: rgba(250,250,250,0.85);
          }

          .param-card-title{
            font-size: 12px;
            font-weight: 950;
            margin-bottom: 8px;
            letter-spacing: -0.2px;
          }

          .param-list{
            display:grid;
            gap: 7px;
          }

          .param-row{
            display:grid;
            grid-template-columns: 1fr auto;
            gap: 12px;
            align-items:start;
            padding-bottom: 6px;
            border-bottom: 1px solid rgba(0,0,0,0.05);
          }

          .param-row:last-child{
            border-bottom:none;
            padding-bottom:0;
          }

          .param-key{
            font-size: 11px;
            color: rgba(0,0,0,0.58);
            font-weight: 800;
          }

          .param-value{
            font-size: 11px;
            color: rgba(0,0,0,0.90);
            font-weight: 800;
            text-align:right;
            word-break: break-word;
          }

          pre{
            margin:0;
            padding: 12px 14px;
            background: rgba(0,0,0,0.03);
            border: 1px solid rgba(0,0,0,0.10);
            border-radius: 12px;
            white-space: pre-wrap;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 11px;
            line-height: 1.5;
          }

          .plot{
            box-sizing: border-box;
            width: 100%;
            border: 1px solid rgba(0,0,0,0.10);
            border-radius: 14px;
            padding: 12px;
            background: rgba(0,0,0,0.015);
          }

          .plot img{
            width: 100%;
            height: auto;
            display:block;
          }

          .tableWrap{
            border: 1px solid rgba(0,0,0,0.10);
            border-radius: 12px;
            overflow:hidden;
          }

          table{
            width: 100%;
            border-collapse: collapse;
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 10.5px;
          }

          thead th{
            text-align:left;
            padding: 8px 8px;
            background: rgba(0,0,0,0.045);
            border-bottom: 1px solid rgba(0,0,0,0.10);
            font-weight: 900;
          }

          tbody td{
            padding: 6px 8px;
            border-bottom: 1px solid rgba(0,0,0,0.06);
            white-space: nowrap;
          }

          tr.even { background: rgba(255,255,255,1); }
          tr.odd  { background: rgba(0,0,0,0.015); }

          .footer{
            margin-top: 18px;
            padding-top: 10px;
            border-top: 1px solid rgba(0,0,0,0.08);
            font-size: 10px;
            color: rgba(0,0,0,0.45);
            display:flex;
            justify-content:space-between;
            gap:12px;
          }
        </style>
      </head>
      <body>
        <div class="report-shell">
          <div class="header">
            <div class="header-left">
              ${logoDataUrl ? `<img class="logo" src="${logoDataUrl}" />` : ""}
              <div class="header-copy">
                <div class="report-kicker">${L("kicker")}</div>
                <h1 class="report-title">${L("title")}</h1>
                <div class="report-subtitle">${L("subtitle")}</div>
              </div>
            </div>

            <div class="header-meta">
              <div>
                <div class="meta-label">${L("generated")}</div>
                <div class="meta-value">${esc(exportDateText)}</div>
              </div>
              <div>
                <div class="meta-label">${L("dataset")}</div>
                <div class="meta-value">po.dat</div>
              </div>
            </div>
          </div>

          ${summaryHtml}
          ${plotsHtml}
          ${notesHtml}
          ${paramsHtml}
          ${tableHtml}

          <div class="footer">McLiCS</div>
        </div>
      </body>
      </html>
    `;

    const win = new BrowserWindow({
      show: false,
      webPreferences: { sandbox: false },
    });

    await win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(html));

    const pdf = await win.webContents.printToPDF({
      printBackground: true,
      pageSize: "A4",
      marginsType: 0,
    });

    fs.writeFileSync(filePath, pdf);
    win.destroy();

    return { canceled: false, filePath };
  } catch (e) {
    console.error(e);
    throw e;
  }
});