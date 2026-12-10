import type { AppData } from './types';
import { createDefaultData, DEFAULT_CATEGORIES, DEFAULT_WA } from './defaults';

const KEY = 'catatan-keuangan:v1';

/** Data disimpan di localStorage browser (tetap ada saat offline / setelah aplikasi ditutup). */
export async function loadData(): Promise<AppData> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    // migrasi: kategori bawaan versi lama memakai emoji, ganti ke ikon & warna baru
    const categories = (parsed.categories ?? DEFAULT_CATEGORIES).map((c) => {
      const def = DEFAULT_CATEGORIES.find((d) => d.id === c.id);
      return def && !/^[a-z]+$/.test(c.icon) ? { ...c, icon: def.icon, color: def.color } : c;
    });
    return { ...createDefaultData(), ...parsed, categories, wa: { ...DEFAULT_WA, ...(parsed.wa ?? {}) } };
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
