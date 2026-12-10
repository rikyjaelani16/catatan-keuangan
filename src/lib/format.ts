const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function rupiah(n: number): string {
  const sign = n < 0 ? '-' : '';
  const s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp${s}`;
}

/** Format singkat untuk sumbu grafik: 1,2jt / 350rb */
export function rupiahShort(n: number): string {
  const a = Math.abs(n);
  if (a >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  if (a >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  if (a >= 1_000) return `${Math.round(n / 1_000)}rb`;
  return `${n}`;
}

/** "150.000" -> 150000 */
export function parseAmount(s: string): number {
  const digits = s.replace(/[^0-9]/g, '');
  return digits ? parseInt(digits, 10) : 0;
}

export function formatAmountInput(s: string): string {
  const n = parseAmount(s);
  return n ? n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
}

const pad = (n: number) => n.toString().padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseISODate(s);
  return toISODate(d) === s;
}

export function monthKey(d: Date | string): string {
  const date = typeof d === 'string' ? parseISODate(d) : d;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return `${BULAN[m - 1]} ${y}`;
}

export function shortMonth(key: string): string {
  const [, m] = key.split('-').map(Number);
  return BULAN[m - 1].slice(0, 3);
}

export function addMonths(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return monthKey(d);
}

export function dateLabel(iso: string): string {
  const d = parseISODate(iso);
  const today = todayISO();
  const yesterday = toISODate(new Date(Date.now() - 86_400_000));
  if (iso === today) return 'Hari ini';
  if (iso === yesterday) return 'Kemarin';
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

export function isValidTime(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function uid(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
