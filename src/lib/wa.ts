import type { AppData, Category, Transaction, WaSettings } from './types';
import { buildSnapshot } from './stats';
import { dateLabel, rupiah } from './format';

/**
 * Klien untuk backend notifikasi WhatsApp (folder `server/`).
 * Aplikasi tidak pernah menyimpan token WhatsApp: token hanya ada di backend (.env).
 * Aplikasi hanya tahu URL backend + APP_API_KEY untuk otentikasi sederhana.
 */

export class WaError extends Error {}

async function call(wa: WaSettings, path: string, body: unknown, timeoutMs = 15000): Promise<any> {
  if (!wa.serverUrl) throw new WaError('URL server belum diisi');
  const url = wa.serverUrl.replace(/\/+$/, '') + path;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': wa.apiKey },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.ok === false) throw new WaError(json.error ?? `Server membalas ${res.status}`);
    return json;
  } catch (e: any) {
    if (e instanceof WaError) throw e;
    if (e?.name === 'AbortError') throw new WaError('Server tidak merespons (timeout)');
    throw new WaError(`Tidak bisa terhubung ke server: ${e?.message ?? e}`);
  } finally {
    clearTimeout(timer);
  }
}

function canSend(wa: WaSettings) {
  return wa.enabled && !!wa.phone && !!wa.serverUrl;
}

export async function sendWa(wa: WaSettings, message: string) {
  return call(wa, '/api/send', { phone: wa.phone, message });
}

export async function sendTest(wa: WaSettings) {
  return sendWa(wa, '✅ *Catatan Keuangan*\nNotifikasi WhatsApp berhasil terhubung. Kamu akan menerima pengingat dan ringkasan keuangan di nomor ini.');
}

/** Sinkronkan jadwal + ringkasan terbaru ke backend (untuk pengingat & ringkasan terjadwal). */
export async function syncToServer(data: AppData) {
  const { wa } = data;
  if (!wa.serverUrl || !wa.apiKey) return;
  return call(wa, '/api/sync', {
    deviceId: data.deviceId,
    phone: wa.phone,
    enabled: wa.enabled,
    schedule: {
      dailyReminder: wa.dailyReminder,
      dailyReminderTime: wa.dailyReminderTime,
      dailySummary: wa.dailySummary,
      dailySummaryTime: wa.dailySummaryTime,
      monthlySummary: wa.monthlySummary,
    },
    snapshot: buildSnapshot(data),
  });
}

/** Minta backend mengirim ringkasan sekarang juga. */
export async function sendSummaryNow(data: AppData, kind: 'harian' | 'bulanan') {
  await syncToServer(data);
  return call(data.wa, '/api/summary-now', { deviceId: data.deviceId, kind });
}

export function transactionMessage(tx: Transaction, cat: Category | undefined, newBalance: number) {
  const isIn = tx.type === 'pemasukan';
  return [
    `${isIn ? '🟢 *Pemasukan*' : '🔴 *Pengeluaran*'} tercatat`,
    `${cat?.icon ?? ''} ${cat?.name ?? 'Tanpa kategori'}: *${rupiah(tx.amount)}*`,
    tx.note ? `📝 ${tx.note}` : null,
    `📅 ${dateLabel(tx.date)}`,
    '',
    `💰 Saldo sekarang: *${rupiah(newBalance)}*`,
  ]
    .filter((l) => l !== null)
    .join('\n');
}

export function budgetMessage(cat: Category, spent: number, limit: number, level: 80 | 100) {
  const pct = Math.round((spent / limit) * 100);
  return level === 100
    ? `🚨 *Anggaran terlampaui!*\n${cat.icon} ${cat.name}: ${rupiah(spent)} dari ${rupiah(limit)} (${pct}%).\nLebih ${rupiah(spent - limit)} dari batas bulan ini.`
    : `⚠️ *Anggaran hampir habis*\n${cat.icon} ${cat.name}: ${rupiah(spent)} dari ${rupiah(limit)} (${pct}%).\nSisa ${rupiah(limit - spent)} untuk bulan ini.`;
}

export { canSend };
