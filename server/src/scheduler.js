import { nowIn } from './format.js';
import { dailySummaryMessage, monthlySummaryMessage, reminderMessage } from './messages.js';

/**
 * Cek setiap 30 detik. Setiap jenis pesan hanya dikirim sekali per hari per perangkat
 * (dicatat di db.sent), jadi aman bila server restart di menit yang sama.
 */
export function jobsDue(device, now) {
  const s = device.schedule || {};
  const jobs = [];
  if (!device.enabled || !device.phone) return jobs;
  if (s.dailyReminder && s.dailyReminderTime === now.time) jobs.push(['reminder', () => reminderMessage(device.snapshot, now.date)]);
  if (s.dailySummary && s.dailySummaryTime === now.time) jobs.push(['daily', () => dailySummaryMessage(device.snapshot, now.date)]);
  if (s.monthlySummary && now.day === 1 && now.time === '08:00') jobs.push(['monthly', () => monthlySummaryMessage(device.snapshot, now.date)]);
  return jobs;
}

export function startScheduler(db, send, tz) {
  const tick = async () => {
    const now = nowIn(tz);
    for (const [id, device] of Object.entries(db.state.devices)) {
      for (const [kind, build] of jobsDue(device, now)) {
        const key = `${id}|${kind}|${now.date}`;
        if (db.wasSent(key)) continue;
        db.markSent(key);
        try {
          await send(device.phone, build());
          console.log(`[jadwal] ${kind} terkirim ke perangkat ${id}`);
        } catch (e) {
          console.error(`[jadwal] gagal ${kind} untuk ${id}: ${e.message}`);
        }
      }
    }
  };
  tick();
  return setInterval(tick, 30_000);
}
