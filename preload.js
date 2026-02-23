const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  // Replay
  replayStart: (operations, repeat) =>
    ipcRenderer.invoke("replay:start", operations, repeat),
  replayStop: () => ipcRenderer.invoke("replay:stop"),
  onReplayStopped: (cb) =>
    ipcRenderer.on("replay:stopped", (_e) => cb()),
  onReplayProgress: (cb) =>
    ipcRenderer.on("replay:progress", (_e, round, index) => cb(round, index)),

  // Flow import/export
  flowExport: (flowJson) => ipcRenderer.invoke("flow:export", flowJson),
  flowImport: () => ipcRenderer.invoke("flow:import"),

  // Settings
  settingsLoad: () => ipcRenderer.invoke("settings:load"),
  settingsSave: (settings) => ipcRenderer.invoke("settings:save", settings),
});
