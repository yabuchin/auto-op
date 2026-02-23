const { app, BrowserWindow, globalShortcut, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const { ReplayEngine } = require("./lib/replay-engine");
const { validateFlow } = require("./lib/operation-model");

let mainWindow = null;
let engine = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 820,
    height: 700,
    minWidth: 600,
    minHeight: 500,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: "Auto-Op",
    autoHideMenuBar: true,
    backgroundColor: "#1e1e2e",
  });

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  // Global stop hotkey: F6
  globalShortcut.register("F6", () => {
    if (engine && engine.running) {
      engine.abort();
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  app.quit();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

// ── IPC Handlers ──────────────────────────────────────────

ipcMain.handle("replay:start", async (_event, operations, repeat) => {
  if (engine && engine.running) return { error: "Already running" };

  engine = new ReplayEngine();

  engine.onProgress((round, index) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("replay:progress", round, index);
    }
  });

  engine.onStopped(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("replay:stopped");
    }
  });

  // Run async – don't await so we can return immediately
  engine.start(operations, repeat).catch((err) => {
    console.error("Replay error:", err);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("replay:stopped");
    }
  });

  return { ok: true };
});

ipcMain.handle("replay:stop", async () => {
  if (engine && engine.running) {
    engine.abort();
  }
  return { ok: true };
});

ipcMain.handle("flow:export", async (_event, flowJson) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: "Export Flow",
    defaultPath: "flow.json",
    filters: [{ name: "JSON Files", extensions: ["json"] }],
  });
  if (canceled || !filePath) return { canceled: true };

  fs.writeFileSync(filePath, JSON.stringify(flowJson, null, 2), "utf-8");
  return { ok: true, filePath };
});

// ── Settings ─────────────────────────────────────────────
const settingsPath = path.join(app.getPath("userData"), "settings.json");
const defaultSettings = { language: "ja" };

function loadSettings() {
  try {
    const raw = fs.readFileSync(settingsPath, "utf-8");
    const parsed = JSON.parse(raw);
    return { ...defaultSettings, ...parsed };
  } catch {
    return { ...defaultSettings };
  }
}

ipcMain.handle("settings:load", async () => {
  return loadSettings();
});

ipcMain.handle("settings:save", async (_event, settings) => {
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), "utf-8");
    return { ok: true };
  } catch (err) {
    return { error: err.message };
  }
});

ipcMain.handle("flow:import", async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: "Import Flow",
    filters: [{ name: "JSON Files", extensions: ["json"] }],
    properties: ["openFile"],
  });
  if (canceled || filePaths.length === 0) return { canceled: true };

  const raw = fs.readFileSync(filePaths[0], "utf-8");
  let flow;
  try {
    flow = JSON.parse(raw);
  } catch {
    return { error: "Invalid JSON file" };
  }

  const err = validateFlow(flow);
  if (err) return { error: err };

  return { ok: true, flow };
});
