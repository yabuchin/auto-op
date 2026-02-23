const crypto = require("crypto");

const VALID_TYPES = ["key", "mouse", "wait"];
const VALID_MODES = ["instant", "held"];
const VALID_MOUSE_ACTIONS = ["left", "right", "middle"];
const VALID_MODIFIERS = [
  "LeftShift",
  "RightShift",
  "LeftControl",
  "RightControl",
  "LeftAlt",
  "RightAlt",
  "LeftSuper",
  "RightSuper",
];

function createOperation({ type, action, modifiers, mode, durationMs }) {
  const op = {
    id: crypto.randomUUID(),
    type,
    action: action || null,
    modifiers: Array.isArray(modifiers) ? [...modifiers] : [],
    mode: mode || "instant",
    durationMs: typeof durationMs === "number" ? durationMs : 0,
    label: "",
  };
  op.label = buildLabel(op);
  return op;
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

function validateOperation(op) {
  if (!op || typeof op !== "object") return "Operation must be an object";
  if (!VALID_TYPES.includes(op.type)) return `Invalid type: ${op.type}`;
  if (op.type === "key" && (!op.action || typeof op.action !== "string")) {
    return "Key operation requires an action string";
  }
  if (op.type === "mouse" && !VALID_MOUSE_ACTIONS.includes(op.action)) {
    return `Invalid mouse action: ${op.action}`;
  }
  if (!VALID_MODES.includes(op.mode)) return `Invalid mode: ${op.mode}`;
  if (typeof op.durationMs !== "number" || op.durationMs < 0) {
    return "durationMs must be a non-negative number";
  }
  if (!Array.isArray(op.modifiers)) return "modifiers must be an array";
  for (const m of op.modifiers) {
    if (!VALID_MODIFIERS.includes(m)) return `Invalid modifier: ${m}`;
  }
  return null;
}

function validateFlow(flow) {
  if (!flow || typeof flow !== "object") return "Flow must be an object";
  if (flow.version !== 1) return "Unsupported flow version";
  if (!Array.isArray(flow.operations)) return "operations must be an array";
  for (let i = 0; i < flow.operations.length; i++) {
    const err = validateOperation(flow.operations[i]);
    if (err) return `Operation[${i}]: ${err}`;
  }
  if (!flow.repeat || typeof flow.repeat !== "object") {
    return "repeat must be an object";
  }
  if (flow.repeat.mode !== "count" && flow.repeat.mode !== "infinite") {
    return "repeat.mode must be 'count' or 'infinite'";
  }
  if (
    flow.repeat.mode === "count" &&
    (typeof flow.repeat.count !== "number" || flow.repeat.count < 1)
  ) {
    return "repeat.count must be a positive number";
  }
  return null;
}

function createFlow(name, operations, repeat) {
  return {
    version: 1,
    name: name || "Untitled Flow",
    createdAt: new Date().toISOString(),
    repeat: repeat || { mode: "count", count: 1 },
    operations: operations || [],
  };
}

module.exports = {
  createOperation,
  buildLabel,
  validateOperation,
  validateFlow,
  createFlow,
  VALID_MODIFIERS,
};
