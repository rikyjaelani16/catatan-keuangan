import type { AppData } from './types';
import { createDefaultData, DEFAULT_CATEGORIES, DEFAULT_WA } from './defaults';
import { readData, removeData, writeData } from './vault';

/** Data disimpan terenkripsi (lihat vault.ts) di localStorage browser. */
export async function loadData(): Promise<AppData> {
  const raw = await readData();
  if (!raw) return createDefaultData();
  try {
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
  await writeData(JSON.stringify(data));
}

export async function clearData(): Promise<void> {
  removeData();
}
