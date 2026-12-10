import type { AppData, Category, Transaction } from './types';
import { addMonths, monthKey, toISODate, todayISO } from './format';

export interface Totals {
  income: number;
  expense: number;
  net: number;
}

export function totals(txs: Transaction[]): Totals {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (t.type === 'pemasukan') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, net: income - expense };
}

export function balance(txs: Transaction[]): number {
  return totals(txs).net;
}

export function txInMonth(txs: Transaction[], key: string): Transaction[] {
  return txs.filter((t) => t.date.startsWith(key));
}

export function sortTx(txs: Transaction[]): Transaction[] {
  return [...txs].sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

export interface CategorySum {
  category: Category;
  total: number;
  share: number; // 0..1
}

export function byCategory(txs: Transaction[], categories: Category[], type: 'pemasukan' | 'pengeluaran'): CategorySum[] {
  const map = new Map<string, number>();
  for (const t of txs) if (t.type === type) map.set(t.categoryId, (map.get(t.categoryId) ?? 0) + t.amount);
  const sum = [...map.values()].reduce((a, b) => a + b, 0);
  return [...map.entries()]
    .map(([id, total]) => ({
      category: categories.find((c) => c.id === id) ?? { id, name: 'Tanpa kategori', icon: 'tag', type, color: '#7a8794' },
      total,
      share: sum ? total / sum : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export interface MonthTrend {
  key: string;
  income: number;
  expense: number;
}

/** Tren n bulan terakhir, diakhiri bulan `endKey` */
export function monthlyTrend(txs: Transaction[], endKey: string, n = 6): MonthTrend[] {
  const out: MonthTrend[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const key = addMonths(endKey, -i);
    const t = totals(txInMonth(txs, key));
    out.push({ key, income: t.income, expense: t.expense });
  }
  return out;
}

export interface BudgetStatus {
  category: Category;
  limit: number;
  spent: number;
  ratio: number;
}

export function budgetStatus(data: AppData, key = monthKey(new Date())): BudgetStatus[] {
  const monthTx = txInMonth(data.transactions, key);
  return data.budgets
    .map((b) => {
      const category = data.categories.find((c) => c.id === b.categoryId);
      if (!category) return null;
      const spent = monthTx
        .filter((t) => t.type === 'pengeluaran' && t.categoryId === b.categoryId)
        .reduce((a, t) => a + t.amount, 0);
      return { category, limit: b.limit, spent, ratio: b.limit ? spent / b.limit : 0 };
    })
    .filter((x): x is BudgetStatus => x !== null)
    .sort((a, b) => b.ratio - a.ratio);
}

/** Ringkasan yang dikirim ke backend agar bisa menyusun pesan WA terjadwal */
export interface Snapshot {
  generatedAt: string;
  today: string;
  todayIncome: number;
  todayExpense: number;
  todayCount: number;
  month: string;
  monthIncome: number;
  monthExpense: number;
  balance: number;
  topExpenses: { name: string; icon: string; total: number }[];
  budgets: { name: string; icon: string; limit: number; spent: number }[];
  /** ringkasan bulan sebelumnya, untuk laporan bulanan tanggal 1 */
  prevMonth: string;
  prevMonthIncome: number;
  prevMonthExpense: number;
  prevTopExpenses: { name: string; icon: string; total: number }[];
}

export function buildSnapshot(data: AppData): Snapshot {
  const today = todayISO();
  const month = monthKey(new Date());
  const prevMonth = addMonths(month, -1);
  const todayTx = data.transactions.filter((t) => t.date === today);
  const monthTx = txInMonth(data.transactions, month);
  const prevTx = txInMonth(data.transactions, prevMonth);
  const tt = totals(todayTx);
  const mt = totals(monthTx);
  const pt = totals(prevTx);
  const top = (txs: Transaction[]) =>
    byCategory(txs, data.categories, 'pengeluaran')
      .slice(0, 3)
      .map((c) => ({ name: c.category.name, icon: c.category.icon, total: c.total }));
  return {
    generatedAt: new Date().toISOString(),
    today,
    todayIncome: tt.income,
    todayExpense: tt.expense,
    todayCount: todayTx.length,
    month,
    monthIncome: mt.income,
    monthExpense: mt.expense,
    balance: balance(data.transactions),
    topExpenses: top(monthTx),
    budgets: budgetStatus(data, month).map((b) => ({ name: b.category.name, icon: b.category.icon, limit: b.limit, spent: b.spent })),
    prevMonth,
    prevMonthIncome: pt.income,
    prevMonthExpense: pt.expense,
    prevTopExpenses: top(prevTx),
  };
}

/** Pengeluaran per hari untuk 7 hari terakhir (hari ini paling kanan). */
export function last7Days(txs: Transaction[]): { date: string; total: number }[] {
  const out: { date: string; total: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = toISODate(d);
    out.push({ date: iso, total: txs.filter((t) => t.type === 'pengeluaran' && t.date === iso).reduce((a, t) => a + t.amount, 0) });
  }
  return out;
}
