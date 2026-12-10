import type { AppData, Category, WaSettings } from './types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'gaji', name: 'Gaji', icon: 'briefcase', type: 'pemasukan', color: '#3f7d64' },
  { id: 'bonus', name: 'Bonus', icon: 'gift', type: 'pemasukan', color: '#5b7db1' },
  { id: 'usaha', name: 'Usaha', icon: 'store', type: 'pemasukan', color: '#b08446' },
  { id: 'lain-masuk', name: 'Lainnya', icon: 'banknote', type: 'pemasukan', color: '#7a8794' },
  { id: 'makan', name: 'Makan & Minum', icon: 'utensils', type: 'pengeluaran', color: '#c0714f' },
  { id: 'transport', name: 'Transportasi', icon: 'bus', type: 'pengeluaran', color: '#5b7db1' },
  { id: 'belanja', name: 'Belanja', icon: 'bag', type: 'pengeluaran', color: '#8a72b0' },
  { id: 'tagihan', name: 'Tagihan & Pulsa', icon: 'receipt', type: 'pengeluaran', color: '#b4675f' },
  { id: 'hiburan', name: 'Hiburan', icon: 'film', type: 'pengeluaran', color: '#a8708f' },
  { id: 'kesehatan', name: 'Kesehatan', icon: 'health', type: 'pengeluaran', color: '#4f8f86' },
  { id: 'pendidikan', name: 'Pendidikan', icon: 'school', type: 'pengeluaran', color: '#6a74b0' },
  { id: 'lain-keluar', name: 'Lainnya', icon: 'package', type: 'pengeluaran', color: '#7a8794' },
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
  '#c0714f', '#b08446', '#3f7d64', '#4f8f86', '#5b7db1',
  '#6a74b0', '#8a72b0', '#a8708f', '#b4675f', '#7a8794',
];
