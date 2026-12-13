// Minimal browser globals for importing game modules in node (tools/test/unit/*.test.mjs).
// Must be imported BEFORE any src/ module: src/core/config.js parses `location` at import time, and
// src/core/Input.js attaches its keyboard listeners to `window` on the first KeyboardDevice.
//   location.search = '?capture=1' keeps config.js deterministic (no saved-quality / slow-GPU check, no slowHint import).
const listeners = new Map();
export const win = {
  addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
  removeEventListener(type, fn) { const s = listeners.get(type); if (s) s.delete(fn); },
  /** Fire a synthetic event at every listener of `type` (e.g. dispatch('keydown', { code: 'KeyJ' })). */
  dispatch(type, ev = {}) {
    const e = { type, target: null, preventDefault() {}, stopPropagation() {}, ...ev };
    for (const fn of [...(listeners.get(type) || [])]) fn(e);
    return e;
  },
  listenerCount(type) { return (listeners.get(type) || new Set()).size; },
};
win.window = win;

/** In-memory localStorage (Node 24 also ships a global one that warns without --localstorage-file; replace it). */
export class MemStorage {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
const def = (k, v) => Object.defineProperty(globalThis, k, { value: v, writable: true, configurable: true });
def('window', win);
def('location', { search: '?capture=1', href: 'http://localhost/?capture=1' });
def('localStorage', new MemStorage());
export const setStorage = (init) => { def('localStorage', new MemStorage(init)); return globalThis.localStorage; };
