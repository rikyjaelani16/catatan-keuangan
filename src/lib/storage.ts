import type { AppData } from './types';
import { createDefaultData, DEFAULT_WA } from './defaults';

const KEY = 'catatan-keuangan:v1';

/** Data disimpan di localStorage browser (tetap ada saat offline / setelah aplikasi ditutup). */
export async function loadData(): Promise<AppData> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return { ...createDefaultData(), ...parsed, wa: { ...DEFAULT_WA, ...(parsed.wa ?? {}) } };
  } catch {
    return createDefaultData();
  }
}

export async function saveData(data: AppData): Promise<void> {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export async function clearData(): Promise<void> {
  localStorage.removeItem(KEY);
}
