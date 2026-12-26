const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("mclics", {
  platform: process.platform,

  // recents + files
  getRecents: () => ipcRenderer.invoke("get-recents"),
  openParamFile: () => ipcRenderer.invoke("open-param-file"),
  openRecentProject: (filePath) =>
    ipcRenderer.invoke("open-recent-project", { filePath }),
  exportParamFile: (paramText) =>
    ipcRenderer.invoke("export-param-file", { paramText }),

  // run / cancel / status
  runSim: (payload) => ipcRenderer.invoke("run-sim", payload),
  cancelSim: () => ipcRenderer.invoke("cancel-sim"),
  getSimStatus: (id) => ipcRenderer.invoke("get-sim-status", { id }),

  // run folder + io
  openRunFolder: (workdir) =>
    ipcRenderer.invoke("open-run-folder", { workdir }),
  listRunFiles: (workdir) =>
    ipcRenderer.invoke("list-run-files", { workdir }),
  readRunFile: (workdir, relPath, maxBytes) =>
    ipcRenderer.invoke("read-run-file", { workdir, relPath, maxBytes }),

  // previous runs
  listRuns: () => ipcRenderer.invoke("list-runs"),
  readRunParams: (workdir) => ipcRenderer.invoke("read-run-params", { workdir }),

  // geometry and initial condition files
  pickCsvFile: () => ipcRenderer.invoke("pick-csv-file"),
  inspectCsv: (filePath) => ipcRenderer.invoke("inspect-csv", { filePath }),
  writeGeometryFile: (name, text) =>
    ipcRenderer.invoke("write-geometry-file", { name, text }),

  // report
  exportReportPDF: (payload) =>
    ipcRenderer.invoke("export-report-pdf", payload),

  // events
  onSimLog: (cb) => {
    const handler = (_e, msg) => cb(msg);
    ipcRenderer.on("sim-log", handler);
    return () => ipcRenderer.removeListener("sim-log", handler);
  },

  onSimDone: (cb) => {
    const handler = (_e, msg) => cb(msg);
    ipcRenderer.on("sim-done", handler);
    return () => ipcRenderer.removeListener("sim-done", handler);
  },
});