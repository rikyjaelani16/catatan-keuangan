import fs from 'node:fs';
import path from 'node:path';

/** Penyimpanan JSON sederhana (cukup untuk pemakaian pribadi). */
export function createDb(file) {
  let state = { devices: {}, sent: {} };
  try {
    state = { ...state, ...JSON.parse(fs.readFileSync(file, 'utf8')) };
  } catch {}
  let timer = null;
  const persist = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const tmp = file + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
      fs.renameSync(tmp, file);
    }, 200);
  };
  return {
    get state() { return state; },
    upsertDevice(id, patch) {
      state.devices[id] = { ...(state.devices[id] || {}), ...patch, updatedAt: new Date().toISOString() };
      persist();
      return state.devices[id];
    },
    wasSent(key) { return !!state.sent[key]; },
    markSent(key) {
      state.sent[key] = Date.now();
      // buang penanda lebih dari 40 hari
      const cutoff = Date.now() - 40 * 86_400_000;
      for (const [k, t] of Object.entries(state.sent)) if (t < cutoff) delete state.sent[k];
      persist();
    },
  };
}
