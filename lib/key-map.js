/**
 * Mapping from DOM KeyboardEvent.code values to @nut-tree-fork/nut-js Key enum values.
 * nut-js Key enum: https://nut-tree.github.io/apidoc/enums/key.html
 */

// We build the map at load time so we can do O(1) lookups.
// The nut-js Key enum is loaded lazily to avoid issues if nut-js isn't available in renderer.
let _nutKey = null;
function getNutKey() {
  if (!_nutKey) {
    _nutKey = require("@nut-tree-fork/nut-js").Key;
  }
  return _nutKey;
}

// DOM code → nut-js Key name (string, resolved to enum at runtime)
const CODE_TO_NUT_NAME = {
  // Letters
  KeyA: "A", KeyB: "B", KeyC: "C", KeyD: "D", KeyE: "E",
  KeyF: "F", KeyG: "G", KeyH: "H", KeyI: "I", KeyJ: "J",
  KeyK: "K", KeyL: "L", KeyM: "M", KeyN: "N", KeyO: "O",
  KeyP: "P", KeyQ: "Q", KeyR: "R", KeyS: "S", KeyT: "T",
  KeyU: "U", KeyV: "V", KeyW: "W", KeyX: "X", KeyY: "Y",
  KeyZ: "Z",

  // Digits
  Digit0: "Num0", Digit1: "Num1", Digit2: "Num2", Digit3: "Num3",
  Digit4: "Num4", Digit5: "Num5", Digit6: "Num6", Digit7: "Num7",
  Digit8: "Num8", Digit9: "Num9",

  // Function keys
  F1: "F1", F2: "F2", F3: "F3", F4: "F4", F5: "F5", F6: "F6",
  F7: "F7", F8: "F8", F9: "F9", F10: "F10", F11: "F11", F12: "F12",
  F13: "F13", F14: "F14", F15: "F15", F16: "F16", F17: "F17",
  F18: "F18", F19: "F19", F20: "F20", F21: "F21", F22: "F22",
  F23: "F23", F24: "F24",

  // Modifiers
  ShiftLeft: "LeftShift", ShiftRight: "RightShift",
  ControlLeft: "LeftControl", ControlRight: "RightControl",
  AltLeft: "LeftAlt", AltRight: "RightAlt",
  MetaLeft: "LeftSuper", MetaRight: "RightSuper",

  // Navigation
  ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right",
  Home: "Home", End: "End", PageUp: "PageUp", PageDown: "PageDown",

  // Editing
  Backspace: "Backspace", Delete: "Delete", Enter: "Return",
  Tab: "Tab", Space: "Space", Escape: "Escape",
  Insert: "Insert",

  // Punctuation / symbols
  Minus: "Minus", Equal: "Equal",
  BracketLeft: "LeftBracket", BracketRight: "RightBracket",
  Backslash: "Backslash", Semicolon: "Semicolon",
  Quote: "Quote", Backquote: "Grave",
  Comma: "Comma", Period: "Period", Slash: "Slash",

  // Lock keys
  CapsLock: "CapsLock", NumLock: "NumLock", ScrollLock: "ScrollLock",

  // Numpad
  Numpad0: "NumPad0", Numpad1: "NumPad1", Numpad2: "NumPad2",
  Numpad3: "NumPad3", Numpad4: "NumPad4", Numpad5: "NumPad5",
  Numpad6: "NumPad6", Numpad7: "NumPad7", Numpad8: "NumPad8",
  Numpad9: "NumPad9",
  NumpadAdd: "Add", NumpadSubtract: "Subtract",
  NumpadMultiply: "Multiply", NumpadDivide: "Divide",
  NumpadDecimal: "Decimal", NumpadEnter: "Return",

  // Misc
  PrintScreen: "Print", Pause: "Pause",
  ContextMenu: "Menu",
};

// Modifier DOM codes for identification
const MODIFIER_CODES = new Set([
  "ShiftLeft", "ShiftRight",
  "ControlLeft", "ControlRight",
  "AltLeft", "AltRight",
  "MetaLeft", "MetaRight",
]);

// Map modifier DOM code to our modifier name used in operation model
const CODE_TO_MODIFIER = {
  ShiftLeft: "LeftShift", ShiftRight: "RightShift",
  ControlLeft: "LeftControl", ControlRight: "RightControl",
  AltLeft: "LeftAlt", AltRight: "RightAlt",
  MetaLeft: "LeftSuper", MetaRight: "RightSuper",
};

// Resolve a nut-js Key name to the actual enum value
function resolveNutKey(name) {
  const Key = getNutKey();
  if (Key[name] !== undefined) return Key[name];
  return null;
}

// Get nut-js Key enum value from DOM code
function domCodeToNutKey(domCode) {
  const name = CODE_TO_NUT_NAME[domCode];
  if (!name) return null;
  return resolveNutKey(name);
}

// Get nut-js Key enum value from our modifier name (e.g. "LeftShift")
function modifierToNutKey(modifierName) {
  return resolveNutKey(modifierName);
}

// Get the display-friendly key name from DOM code
function domCodeToDisplayName(domCode) {
  // For letters, just return the letter
  if (domCode.startsWith("Key")) return domCode.slice(3);
  // For digits
  if (domCode.startsWith("Digit")) return domCode.slice(5);
  // Use the nut name or fallback to the code itself
  return CODE_TO_NUT_NAME[domCode] || domCode;
}

function isModifierCode(domCode) {
  return MODIFIER_CODES.has(domCode);
}

module.exports = {
  domCodeToNutKey,
  modifierToNutKey,
  domCodeToDisplayName,
  isModifierCode,
  CODE_TO_MODIFIER,
  CODE_TO_NUT_NAME,
  MODIFIER_CODES,
};
