import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AppData, Budget, Category, Transaction, WaSettings } from './types';
import { clearData, loadData, saveData } from './storage';
import { createDefaultData } from './defaults';
import { balance, budgetStatus } from './stats';
import { monthKey, uid } from './format';
import { budgetMessage, canSend, sendWa, syncToServer, transactionMessage } from './wa';

interface Store {
  data: AppData;
  ready: boolean;
  /** pesan status terakhir notifikasi WA (untuk ditampilkan di Pengaturan) */
  waStatus: string | null;
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (id: string, tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  deleteTransaction: (id: string) => void;
  addCategory: (c: Omit<Category, 'id'>) => void;
  deleteCategory: (id: string) => boolean;
  setBudget: (b: Budget) => void;
  removeBudget: (categoryId: string) => void;
  updateWa: (patch: Partial<WaSettings>) => void;
  importData: (d: AppData) => void;
  resetAll: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(createDefaultData);
  const [ready, setReady] = useState(false);
  const [waStatus, setWaStatus] = useState<string | null>(null);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadData().then((d) => {
      setData(d);
      setReady(true);
    });
  }, []);

  // simpan ke perangkat + sinkron ringkasan ke backend (debounce)
  useEffect(() => {
    if (!ready) return;
    saveData(data).catch(() => {});
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      syncToServer(data)
        .then(() => setWaStatus(null))
        .catch((e) => setWaStatus(`Sinkron gagal: ${e.message}`));
    }, 2000);
  }, [data, ready]);

  // Ref ke data terbaru: aksi dihitung di luar updater setState agar efek samping
  // (kirim WA) tidak terpanggil dua kali di React StrictMode.
  const dataRef = useRef(data);
  dataRef.current = data;

  const commit = useCallback((next: AppData) => {
    dataRef.current = next;
    setData(next);
  }, []);

  const notify = useCallback((msg: string, wa: WaSettings) => {
    if (!canSend(wa)) return;
    sendWa(wa, msg)
      .then(() => setWaStatus(null))
      .catch((e) => setWaStatus(`Kirim WA gagal: ${e.message}`));
  }, []);

  /** Cek ambang anggaran 80% dan 100%; kirim peringatan sekali per bulan per level. */
  const withBudgetAlerts = useCallback(
    (next: AppData): AppData => {
      if (!next.wa.budgetAlert || !canSend(next.wa)) return next;
      const key = monthKey(new Date());
      const sent = new Set(next.sentAlerts);
      const newAlerts: string[] = [];
      for (const b of budgetStatus(next, key)) {
        const level: 80 | 100 | null = b.ratio >= 1 ? 100 : b.ratio >= 0.8 ? 80 : null;
        if (!level) continue;
        const id = `${key}|${b.category.id}|${level}`;
        if (sent.has(id)) continue;
        newAlerts.push(id);
        notify(budgetMessage(b.category, b.spent, b.limit, level), next.wa);
      }
      if (!newAlerts.length) return next;
      const kept = next.sentAlerts.filter((s) => s.startsWith(key));
      return { ...next, sentAlerts: [...kept, ...newAlerts] };
    },
    [notify],
  );

  const addTransaction: Store['addTransaction'] = useCallback(
    (input) => {
      const prev = dataRef.current;
      const tx: Transaction = { ...input, id: uid(), createdAt: Date.now() };
      let next: AppData = { ...prev, transactions: [...prev.transactions, tx] };
      if (prev.wa.notifyEachTransaction) {
        const cat = prev.categories.find((c) => c.id === tx.categoryId);
        notify(transactionMessage(tx, cat, balance(next.transactions)), prev.wa);
      }
      if (tx.type === 'pengeluaran') next = withBudgetAlerts(next);
      commit(next);
    },
    [notify, withBudgetAlerts, commit],
  );

  const updateTransaction: Store['updateTransaction'] = useCallback(
    (id, input) => {
      const prev = dataRef.current;
      const next = { ...prev, transactions: prev.transactions.map((t) => (t.id === id ? { ...t, ...input } : t)) };
      commit(withBudgetAlerts(next));
    },
    [withBudgetAlerts, commit],
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      const prev = dataRef.current;
      commit({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) });
    },
    [commit],
  );

  const addCategory: Store['addCategory'] = useCallback(
    (c) => {
      const prev = dataRef.current;
      commit({ ...prev, categories: [...prev.categories, { ...c, id: uid() }] });
    },
    [commit],
  );

  const deleteCategory = useCallback(
    (id: string) => {
      const prev = dataRef.current;
      if (prev.transactions.some((t) => t.categoryId === id)) return false;
      commit({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
        budgets: prev.budgets.filter((b) => b.categoryId !== id),
      });
      return true;
    },
    [commit],
  );

  const setBudget = useCallback(
    (b: Budget) => {
      const prev = dataRef.current;
      commit(withBudgetAlerts({ ...prev, budgets: [...prev.budgets.filter((x) => x.categoryId !== b.categoryId), b] }));
    },
    [withBudgetAlerts, commit],
  );

  const removeBudget = useCallback(
    (categoryId: string) => {
      const prev = dataRef.current;
      commit({ ...prev, budgets: prev.budgets.filter((b) => b.categoryId !== categoryId) });
    },
    [commit],
  );

  const updateWa = useCallback(
    (patch: Partial<WaSettings>) => {
      const prev = dataRef.current;
      commit({ ...prev, wa: { ...prev.wa, ...patch } });
    },
    [commit],
  );

  const importData = useCallback(
    (d: AppData) => {
      const prev = dataRef.current;
      commit({ ...createDefaultData(), ...d, deviceId: prev.deviceId });
    },
    [commit],
  );

  const resetAll = useCallback(async () => {
    const prev = dataRef.current;
    await clearData();
    commit({ ...createDefaultData(), wa: prev.wa, deviceId: prev.deviceId });
  }, [commit]);

  const value = useMemo<Store>(
    () => ({
      data, ready, waStatus,
      addTransaction, updateTransaction, deleteTransaction,
      addCategory, deleteCategory, setBudget, removeBudget,
      updateWa, importData, resetAll,
    }),
    [data, ready, waStatus, addTransaction, updateTransaction, deleteTransaction, addCategory, deleteCategory, setBudget, removeBudget, updateWa, importData, resetAll],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFinance(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFinance harus dipakai di dalam FinanceProvider');
  return ctx;
}
