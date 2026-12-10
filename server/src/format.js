const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export function rupiah(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}Rp${Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return `${BULAN[m - 1]} ${y}`;
}

/** 0812-3456 7890 / +62812... / 62812... -> 62812... */
export function normalizePhone(p) {
  let d = String(p ?? '').replace(/[^0-9]/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  if (d.startsWith('8')) d = '62' + d;
  return d;
}

/** Waktu sekarang di zona waktu tertentu: { date: 'YYYY-MM-DD', time: 'HH:mm', day: 1..31 } */
export function nowIn(tz) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}`, day: Number(parts.day) };
}
