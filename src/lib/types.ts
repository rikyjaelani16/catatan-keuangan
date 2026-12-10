export type TxType = 'pemasukan' | 'pengeluaran';

export interface Category {
  id: string;
  name: string;
  icon: string; // emoji
  type: TxType;
  color: string;
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  categoryId: string;
  note: string;
  date: string; // ISO yyyy-mm-dd
  createdAt: number;
}

/** Anggaran bulanan per kategori pengeluaran */
export interface Budget {
  categoryId: string;
  limit: number;
}

export interface WaSettings {
  enabled: boolean;
  phone: string; // nomor WA tujuan, mis. 08123... / 628123...
  serverUrl: string; // URL backend notifikasi
  apiKey: string; // APP_API_KEY yang sama dengan di backend
  notifyEachTransaction: boolean;
  budgetAlert: boolean;
  dailyReminder: boolean;
  dailyReminderTime: string; // HH:mm
  dailySummary: boolean;
  dailySummaryTime: string; // HH:mm
  monthlySummary: boolean; // tanggal 1 jam 08:00
}

export interface AppData {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  wa: WaSettings;
  /** penanda peringatan anggaran yang sudah dikirim, kunci: yyyy-mm|categoryId|level */
  sentAlerts: string[];
  deviceId: string;
}
