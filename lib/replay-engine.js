const { keyboard, mouse, Button, Key } = require("@nut-tree-fork/nut-js");
const { domCodeToNutKey, modifierToNutKey, CODE_TO_NUT_NAME } = require("./key-map");

class ReplayEngine {
  constructor() {
    this._aborted = false;
    this._running = false;
    this._heldKeys = [];
    this._onProgress = null;
    this._onStopped = null;
  }

  get running() {
    return this._running;
  }

  onProgress(fn) {
    this._onProgress = fn;
  }

  onStopped(fn) {
    this._onStopped = fn;
  }

  abort() {
    this._aborted = true;
  }

  async start(operations, repeat) {
    if (this._running) return;
    this._running = true;
    this._aborted = false;
    this._heldKeys = [];

    // Configure nut-js for speed
    keyboard.config.autoDelayMs = 0;
    mouse.config.autoDelayMs = 0;

    try {
      const count =
        repeat.mode === "infinite" ? Infinity : (repeat.count || 1);

      for (let round = 0; round < count; round++) {
        for (let i = 0; i < operations.length; i++) {
          if (this._aborted) return;
          if (this._onProgress) this._onProgress(round, i);
          await this._executeOperation(operations[i]);
        }
      }
    } finally {
      await this._releaseAllKeys();
      this._running = false;
      if (this._onStopped) this._onStopped();
    }
  }

  async _executeOperation(op) {
    switch (op.type) {
      case "key":
        await this._executeKey(op);
        break;
      case "mouse":
        await this._executeMouse(op);
        break;
      case "wait":
        await this._abortableSleep(op.durationMs);
        break;
    }
  }

  async _executeKey(op) {
    // Resolve modifier keys
    const modKeys = [];
    for (const m of op.modifiers) {
      const k = modifierToNutKey(m);
      if (k !== null) modKeys.push(k);
    }

    // Resolve the main key
    const nutName = CODE_TO_NUT_NAME[`Key${op.action}`]
      || CODE_TO_NUT_NAME[op.action]
      || op.action;
    let mainKey = null;
    if (Key[nutName] !== undefined) {
      mainKey = Key[nutName];
    } else {
      // Try direct lookup with the action as nut-js Key name
      mainKey = domCodeToNutKey(`Key${op.action}`) || domCodeToNutKey(op.action);
    }

    if (mainKey === null) {
      console.warn(`Cannot resolve key: ${op.action}`);
      return;
    }

    if (op.mode === "held" && op.durationMs > 0) {
      // Press modifiers + key, hold, then release
      try {
        for (const mk of modKeys) {
          await keyboard.pressKey(mk);
          this._heldKeys.push(mk);
        }
        await keyboard.pressKey(mainKey);
        this._heldKeys.push(mainKey);

        await this._abortableSleep(op.durationMs);
      } finally {
        await keyboard.releaseKey(mainKey);
        this._heldKeys = this._heldKeys.filter((k) => k !== mainKey);
        for (const mk of [...modKeys].reverse()) {
          await keyboard.releaseKey(mk);
          this._heldKeys = this._heldKeys.filter((k) => k !== mk);
        }
      }
    } else {
      // Instant: press modifiers, tap key, release modifiers
      try {
        for (const mk of modKeys) {
          await keyboard.pressKey(mk);
          this._heldKeys.push(mk);
        }
        await keyboard.pressKey(mainKey);
        await keyboard.releaseKey(mainKey);
      } finally {
        for (const mk of [...modKeys].reverse()) {
          await keyboard.releaseKey(mk);
          this._heldKeys = this._heldKeys.filter((k) => k !== mk);
        }
      }
    }
  }

  async _executeMouse(op) {
    const buttonMap = {
      left: Button.LEFT,
      right: Button.RIGHT,
      middle: Button.MIDDLE,
    };
    const btn = buttonMap[op.action];
    if (!btn) {
      console.warn(`Unknown mouse button: ${op.action}`);
      return;
    }

    // Resolve modifier keys
    const modKeys = [];
    for (const m of op.modifiers) {
      const k = modifierToNutKey(m);
      if (k !== null) modKeys.push(k);
    }

    try {
      for (const mk of modKeys) {
        await keyboard.pressKey(mk);
        this._heldKeys.push(mk);
      }

      if (op.mode === "held" && op.durationMs > 0) {
        await mouse.pressButton(btn);
        await this._abortableSleep(op.durationMs);
        await mouse.releaseButton(btn);
      } else {
        await mouse.click(btn);
      }
    } finally {
      for (const mk of [...modKeys].reverse()) {
        await keyboard.releaseKey(mk);
        this._heldKeys = this._heldKeys.filter((k) => k !== mk);
      }
    }
  }

  async _abortableSleep(ms) {
    const CHUNK = 50;
    let remaining = ms;
    while (remaining > 0 && !this._aborted) {
      const sleepTime = Math.min(remaining, CHUNK);
      await new Promise((resolve) => setTimeout(resolve, sleepTime));
      remaining -= sleepTime;
    }
  }

  async _releaseAllKeys() {
    for (const k of [...this._heldKeys].reverse()) {
      try {
        await keyboard.releaseKey(k);
      } catch (e) {
        console.warn("Failed to release key:", e);
      }
    }
    this._heldKeys = [];
  }
}

module.exports = { ReplayEngine };
