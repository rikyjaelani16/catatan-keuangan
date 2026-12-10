import type { AppData, Category, WaSettings } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'gaji', name: 'Gaji', icon: '💼', type: 'pemasukan', color: '#16a34a' },
  { id: 'bonus', name: 'Bonus', icon: '🎁', type: 'pemasukan', color: '#22c55e' },
  { id: 'usaha', name: 'Usaha', icon: '🏪', type: 'pemasukan', color: '#15803d' },
  { id: 'lain-masuk', name: 'Lainnya', icon: '➕', type: 'pemasukan', color: '#4ade80' },
  { id: 'makan', name: 'Makan & Minum', icon: '🍜', type: 'pengeluaran', color: '#f97316' },
  { id: 'transport', name: 'Transportasi', icon: '🛵', type: 'pengeluaran', color: '#3b82f6' },
  { id: 'belanja', name: 'Belanja', icon: '🛒', type: 'pengeluaran', color: '#a855f7' },
  { id: 'tagihan', name: 'Tagihan & Pulsa', icon: '🧾', type: 'pengeluaran', color: '#ef4444' },
  { id: 'hiburan', name: 'Hiburan', icon: '🎮', type: 'pengeluaran', color: '#ec4899' },
  { id: 'kesehatan', name: 'Kesehatan', icon: '💊', type: 'pengeluaran', color: '#14b8a6' },
  { id: 'pendidikan', name: 'Pendidikan', icon: '📚', type: 'pengeluaran', color: '#6366f1' },
  { id: 'lain-keluar', name: 'Lainnya', icon: '📦', type: 'pengeluaran', color: '#64748b' },
];

export const DEFAULT_WA: WaSettings = {
  enabled: false,
  phone: '',
  serverUrl: '',
  apiKey: '',
  notifyEachTransaction: true,
  budgetAlert: true,
  dailyReminder: true,
  dailyReminderTime: '20:00',
  dailySummary: false,
  dailySummaryTime: '21:00',
  monthlySummary: true,
};

export function createDefaultData(): AppData {
  return {
    transactions: [],
    categories: DEFAULT_CATEGORIES,
    budgets: [],
    wa: DEFAULT_WA,
    sentAlerts: [],
    deviceId: `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
  };
}

export const CATEGORY_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#64748b',
];
