import { monthLabel, rupiah } from './format.js';

const list = (items) => items.map((t, i) => `${i + 1}. ${t.icon} ${t.name}: ${rupiah(t.total)}`).join('\n');

export function reminderMessage(snapshot, today) {
  const count = snapshot && snapshot.today === today ? snapshot.todayCount : 0;
  return count
    ? `📝 *Pengingat Catatan Keuangan*\nHari ini kamu sudah mencatat ${count} transaksi. Ada yang terlewat? Yuk lengkapi sebelum tidur 😊`
    : `📝 *Pengingat Catatan Keuangan*\nKamu belum mencatat transaksi hari ini. Luangkan 1 menit untuk mencatat pemasukan & pengeluaranmu ya!`;
}

export function dailySummaryMessage(s, today) {
  if (!s) return `📊 *Ringkasan Harian*\nBelum ada data dari aplikasi. Buka aplikasi sekali agar data tersinkron.`;
  const fresh = s.today === today;
  const sameMonth = s.month === today.slice(0, 7);
  const lines = [
    `📊 *Ringkasan Harian* (${today})`,
    '',
    `🟢 Pemasukan hari ini: ${rupiah(fresh ? s.todayIncome : 0)}`,
    `🔴 Pengeluaran hari ini: ${rupiah(fresh ? s.todayExpense : 0)}`,
  ];
  if (sameMonth) {
    lines.push('', `📅 ${monthLabel(s.month)}`, `Pemasukan: ${rupiah(s.monthIncome)}`, `Pengeluaran: ${rupiah(s.monthExpense)}`);
    const over = (s.budgets ?? []).filter((b) => b.limit && b.spent / b.limit >= 0.8);
    if (over.length) {
      lines.push('', '⚠️ Anggaran perlu diperhatikan:');
      for (const b of over) lines.push(`• ${b.icon} ${b.name}: ${Math.round((b.spent / b.limit) * 100)}% (${rupiah(b.spent)}/${rupiah(b.limit)})`);
    }
  }
  lines.push('', `💰 Saldo: *${rupiah(s.balance)}*`);
  if (!fresh) lines.push('', '_Data terakhir disinkron sebelum hari ini. Buka aplikasi untuk memperbarui._');
  return lines.join('\n');
}

/** Laporan bulan lalu, dikirim tanggal 1 */
export function monthlySummaryMessage(s, today) {
  if (!s) return `📈 *Laporan Bulanan*\nBelum ada data dari aplikasi.`;
  const current = today.slice(0, 7);
  // jika snapshot sudah di bulan berjalan, laporan bulan lalu ada di prev*; jika masih bulan lalu, pakai month*
  const useCurrentFields = s.month !== current;
  const key = useCurrentFields ? s.month : s.prevMonth;
  const income = useCurrentFields ? s.monthIncome : s.prevMonthIncome;
  const expense = useCurrentFields ? s.monthExpense : s.prevMonthExpense;
  const top = useCurrentFields ? s.topExpenses : s.prevTopExpenses;
  const net = income - expense;
  const rate = income ? Math.round((net / income) * 100) : 0;
  return [
    `📈 *Laporan Bulanan ${monthLabel(key)}*`,
    '',
    `🟢 Pemasukan: ${rupiah(income)}`,
    `🔴 Pengeluaran: ${rupiah(expense)}`,
    `${net >= 0 ? '✅' : '❗'} Selisih: *${rupiah(net)}* (tabungan ${rate}%)`,
    top?.length ? `\n🏷️ Pengeluaran terbesar:\n${list(top)}` : '',
    '',
    `💰 Saldo saat ini: *${rupiah(s.balance)}*`,
    net >= 0 ? '\nMantap, pertahankan bulan ini! 💪' : '\nBulan ini coba atur anggaran lebih ketat ya 🙏',
  ]
    .filter((l) => l !== '')
    .join('\n');
}
