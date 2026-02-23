// ── State ─────────────────────────────────────────────────
let operations = [];
let capturing = false;
let capturedModifiers = [];
let capturedAction = null;
let capturedType = null; // "key" or "mouse" from capture
let replaying = false;

// ── DOM refs ──────────────────────────────────────────────
const elType = document.getElementById("op-type");
const elRowCapture = document.getElementById("row-capture");
const elRowMouse = document.getElementById("row-mouse");
const elRowMode = document.getElementById("row-mode");
const elRowDuration = document.getElementById("row-duration");
const elBtnCapture = document.getElementById("btn-capture");
const elCaptureDisplay = document.getElementById("capture-display");
const elMouseBtn = document.getElementById("mouse-btn");
const elMode = document.getElementById("op-mode");
const elDuration = document.getElementById("op-duration");
const elBtnAdd = document.getElementById("btn-add");
const elOpList = document.getElementById("op-list");
const elEmptyMsg = document.getElementById("empty-msg");
const elRepeatMode = document.getElementById("repeat-mode");
const elRepeatCount = document.getElementById("repeat-count");
const elBtnStart = document.getElementById("btn-start");
const elBtnStop = document.getElementById("btn-stop");
const elBtnImport = document.getElementById("btn-import");
const elBtnExport = document.getElementById("btn-export");
const elStatus = document.getElementById("status");
const elLangSelect = document.getElementById("lang-select");

// ── Modifier codes (same as key-map.js for renderer) ────
const MODIFIER_CODES = new Set([
  "ShiftLeft", "ShiftRight",
  "ControlLeft", "ControlRight",
  "AltLeft", "AltRight",
  "MetaLeft", "MetaRight",
]);
const CODE_TO_MODIFIER = {
  ShiftLeft: "LeftShift", ShiftRight: "RightShift",
  ControlLeft: "LeftControl", ControlRight: "RightControl",
  AltLeft: "LeftAlt", AltRight: "RightAlt",
  MetaLeft: "LeftSuper", MetaRight: "RightSuper",
};

function domCodeToDisplayName(code) {
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  const names = {
    Space: "Space", Enter: "Enter", Tab: "Tab", Escape: "Esc",
    Backspace: "Backspace", Delete: "Delete", Insert: "Insert",
    ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right",
    Home: "Home", End: "End", PageUp: "PageUp", PageDown: "PageDown",
    Minus: "-", Equal: "=", BracketLeft: "[", BracketRight: "]",
    Backslash: "\\", Semicolon: ";", Quote: "'", Backquote: "`",
    Comma: ",", Period: ".", Slash: "/",
    CapsLock: "CapsLock", NumLock: "NumLock", ScrollLock: "ScrollLock",
  };
  if (names[code]) return names[code];
  if (code.startsWith("Numpad")) return "Num" + code.slice(6);
  if (code.startsWith("F") && !isNaN(code.slice(1))) return code;
  return code;
}

// ── Type selector changes ────────────────────────────────
elType.addEventListener("change", () => {
  updateBuilderVisibility();
  resetCapture();
});

function updateBuilderVisibility() {
  const type = elType.value;
  elRowCapture.classList.toggle("hidden", type === "wait");
  elRowMouse.classList.toggle("hidden", type !== "mouse");
  elRowMode.classList.toggle("hidden", type === "wait");
  // Show duration for wait and held mode
  elRowDuration.classList.toggle("hidden", type !== "wait" && elMode.value !== "held");
}

elMode.addEventListener("change", updateBuilderVisibility);

// ── Key/Mouse Capture ────────────────────────────────────
elBtnCapture.addEventListener("click", () => {
  if (capturing) {
    stopCapture();
  } else {
    startCapture();
  }
});

function startCapture() {
  capturing = true;
  capturedModifiers = [];
  capturedAction = null;
  capturedType = null;
  elBtnCapture.textContent = t("capture.listening");
  elBtnCapture.classList.add("active");
  elCaptureDisplay.textContent = t("capture.pressKey");
  document.addEventListener("keydown", onCaptureKeyDown, true);
  document.addEventListener("keyup", onCaptureKeyUp, true);
  document.addEventListener("mousedown", onCaptureMouseDown, true);
}

function stopCapture() {
  capturing = false;
  elBtnCapture.textContent = t("builder.capture");
  elBtnCapture.classList.remove("active");
  document.removeEventListener("keydown", onCaptureKeyDown, true);
  document.removeEventListener("keyup", onCaptureKeyUp, true);
  document.removeEventListener("mousedown", onCaptureMouseDown, true);
}

function onCaptureKeyDown(e) {
  e.preventDefault();
  e.stopPropagation();

  const code = e.code;

  // Skip F5/F6 during capture
  if (code === "F5" || code === "F6") return;

  if (MODIFIER_CODES.has(code)) {
    const mod = CODE_TO_MODIFIER[code];
    if (!capturedModifiers.includes(mod)) {
      capturedModifiers.push(mod);
    }
    updateCaptureDisplay();
    return;
  }

  // Non-modifier key pressed → finalize
  capturedAction = domCodeToDisplayName(code);
  capturedType = "key";
  // Store the DOM code for reconstruction
  capturedAction = domCodeToDisplayName(code);
  capturedAction._domCode = code; // won't work on string, use separate var
  window._lastCapturedDomCode = code;
  updateCaptureDisplay();
  stopCapture();
}

function onCaptureKeyUp(e) {
  e.preventDefault();
  e.stopPropagation();
}

function onCaptureMouseDown(e) {
  // Only capture if not clicking on our own UI buttons
  if (e.target.closest(".builder")) return;

  e.preventDefault();
  e.stopPropagation();

  const btnNames = { 0: "left", 1: "middle", 2: "right" };
  capturedAction = btnNames[e.button] || "left";
  capturedType = "mouse";
  updateCaptureDisplay();
  stopCapture();
}

function updateCaptureDisplay() {
  const parts = capturedModifiers.map((m) =>
    m.replace("Left", "").replace("Right", "R-")
  );
  if (capturedAction) parts.push(capturedAction);
  elCaptureDisplay.textContent = parts.join(" + ") || "...";
}

// ── Add Operation ────────────────────────────────────────
elBtnAdd.addEventListener("click", () => {
  const type = elType.value;
  let op;

  if (type === "wait") {
    op = makeOp({
      type: "wait",
      action: null,
      modifiers: [],
      mode: "instant",
      durationMs: parseInt(elDuration.value, 10) || 1000,
    });
  } else if (type === "mouse") {
    op = makeOp({
      type: "mouse",
      action: elMouseBtn.value,
      modifiers: [...capturedModifiers],
      mode: elMode.value,
      durationMs: elMode.value === "held" ? parseInt(elDuration.value, 10) || 1000 : 0,
    });
  } else {
    // key
    if (!capturedAction) {
      elCaptureDisplay.textContent = t("capture.pleaseCapture");
      return;
    }
    op = makeOp({
      type: "key",
      action: capturedAction,
      modifiers: [...capturedModifiers],
      mode: elMode.value,
      durationMs: elMode.value === "held" ? parseInt(elDuration.value, 10) || 1000 : 0,
    });
  }

  operations.push(op);
  renderList();
  resetCapture();
});

function makeOp({ type, action, modifiers, mode, durationMs }) {
  const id = crypto.randomUUID();
  const label = buildLabel({ type, action, modifiers, mode, durationMs });
  return { id, type, action, modifiers, mode, durationMs, label };
}

function buildLabel(op) {
  const parts = [];
  for (const m of op.modifiers) {
    parts.push(m.replace("Left", "").replace("Right", "R-"));
  }
  if (op.type === "key" && op.action) {
    parts.push(op.action);
  } else if (op.type === "mouse" && op.action) {
    parts.push(`${op.action}-click`);
  } else if (op.type === "wait") {
    return `Wait ${op.durationMs}ms`;
  }
  let label = parts.join("+");
  if (op.mode === "held" && op.durationMs > 0) {
    label += ` (hold ${op.durationMs}ms)`;
  }
  return label;
}

function resetCapture() {
  capturedModifiers = [];
  capturedAction = null;
  capturedType = null;
  elCaptureDisplay.textContent = "—";
}

// ── Render Operation List ────────────────────────────────
function renderList() {
  elOpList.innerHTML = "";
  elEmptyMsg.classList.toggle("hidden", operations.length > 0);

  operations.forEach((op, i) => {
    const li = document.createElement("li");
    li.className = "op-item";
    li.draggable = true;
    li.dataset.index = i;

    li.innerHTML = `
      <span class="op-index">${i + 1}</span>
      <span class="op-type-badge ${op.type}">${op.type}</span>
      <span class="op-label">${escapeHtml(op.label)}</span>
      <span class="op-actions">
        <button class="btn btn-sm" data-action="delete" data-index="${i}">Del</button>
      </span>
    `;

    // Drag events
    li.addEventListener("dragstart", onDragStart);
    li.addEventListener("dragover", onDragOver);
    li.addEventListener("dragleave", onDragLeave);
    li.addEventListener("drop", onDrop);
    li.addEventListener("dragend", onDragEnd);

    elOpList.appendChild(li);
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ── Delete ───────────────────────────────────────────────
elOpList.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  const idx = parseInt(btn.dataset.index, 10);

  if (action === "delete") {
    operations.splice(idx, 1);
    renderList();
  }
});

// ── Drag & Drop ──────────────────────────────────────────
let dragIndex = null;

function onDragStart(e) {
  dragIndex = parseInt(e.currentTarget.dataset.index, 10);
  e.currentTarget.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  e.currentTarget.classList.add("drag-over");
}

function onDragLeave(e) {
  e.currentTarget.classList.remove("drag-over");
}

function onDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.remove("drag-over");
  const dropIndex = parseInt(e.currentTarget.dataset.index, 10);

  if (dragIndex !== null && dragIndex !== dropIndex) {
    const [moved] = operations.splice(dragIndex, 1);
    operations.splice(dropIndex, 0, moved);
    renderList();
  }
}

function onDragEnd(e) {
  e.currentTarget.classList.remove("dragging");
  dragIndex = null;
}

// ── Repeat mode ──────────────────────────────────────────
elRepeatMode.addEventListener("change", () => {
  elRepeatCount.classList.toggle("hidden", elRepeatMode.value === "infinite");
});

// ── Start / Stop ─────────────────────────────────────────
elBtnStart.addEventListener("click", startReplay);
elBtnStop.addEventListener("click", stopReplay);

// F5 local shortcut for start
document.addEventListener("keydown", (e) => {
  if (e.code === "F5") {
    e.preventDefault();
    if (!replaying) startReplay();
  }
});

async function startReplay() {
  if (replaying || operations.length === 0) return;

  replaying = true;
  elBtnStart.disabled = true;
  elBtnStop.disabled = false;
  elStatus.textContent = t("status.running");

  const repeat = {
    mode: elRepeatMode.value,
    count: parseInt(elRepeatCount.value, 10) || 1,
  };

  await window.api.replayStart(operations, repeat);
}

async function stopReplay() {
  await window.api.replayStop();
}

window.api.onReplayProgress((round, index) => {
  elStatus.textContent = `${t("status.round")} ${round + 1} — ${t("status.step")} ${index + 1}/${operations.length}`;
  // Highlight current operation
  document.querySelectorAll(".op-item").forEach((el, i) => {
    el.classList.toggle("highlight", i === index);
  });
});

window.api.onReplayStopped(() => {
  replaying = false;
  elBtnStart.disabled = false;
  elBtnStop.disabled = true;
  elStatus.textContent = t("status.stopped");
  document.querySelectorAll(".op-item").forEach((el) => {
    el.classList.remove("highlight");
  });
});

// ── Import / Export ──────────────────────────────────────
elBtnExport.addEventListener("click", async () => {
  if (operations.length === 0) return;

  const flow = {
    version: 1,
    name: "My Flow",
    createdAt: new Date().toISOString(),
    repeat: {
      mode: elRepeatMode.value,
      count: parseInt(elRepeatCount.value, 10) || 1,
    },
    operations,
  };

  const result = await window.api.flowExport(flow);
  if (result.ok) {
    elStatus.textContent = t("status.exported");
  }
});

elBtnImport.addEventListener("click", async () => {
  const result = await window.api.flowImport();
  if (result.error) {
    elStatus.textContent = `${t("status.importError")}${result.error}`;
    return;
  }
  if (result.ok && result.flow) {
    operations = result.flow.operations;
    elRepeatMode.value = result.flow.repeat.mode;
    elRepeatCount.value = result.flow.repeat.count || 1;
    elRepeatCount.classList.toggle("hidden", result.flow.repeat.mode === "infinite");
    renderList();
    elStatus.textContent = `${t("status.imported")} "${result.flow.name}" (${operations.length} ops)`;
  }
});

// ── Language selector ────────────────────────────────────
elLangSelect.addEventListener("change", async () => {
  const lang = elLangSelect.value;
  setLanguage(lang);
  await window.api.settingsSave({ language: lang });
});

// ── Init ─────────────────────────────────────────────────
(async () => {
  try {
    const settings = await window.api.settingsLoad();
    if (settings && settings.language) {
      setLanguage(settings.language);
      elLangSelect.value = settings.language;
    }
  } catch {
    // use default (ja)
  }
  updateBuilderVisibility();
  renderList();
})();
