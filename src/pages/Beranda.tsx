import { useMemo } from 'react';
import { useFinance } from '../lib/store';
import { balance, budgetStatus, sortTx, totals, txInMonth } from '../lib/stats';
import { monthKey, monthLabel, rupiah } from '../lib/format';
import { go } from '../lib/router';
import { Card, Empty, ProgressBar, SectionTitle } from '../components/ui';
import { TxItem } from '../components/TxItem';

export function Beranda() {
  const { data, waStatus } = useFinance();
  const key = monthKey(new Date());
  const saldo = balance(data.transactions);
  const bulanIni = useMemo(() => totals(txInMonth(data.transactions, key)), [data.transactions, key]);
  const recent = useMemo(() => sortTx(data.transactions).slice(0, 6), [data.transactions]);
  const warnings = budgetStatus(data, key).filter((b) => b.ratio >= 0.8);
  const cat = (id: string) => data.categories.find((c) => c.id === id);

  return (
    <>
      <div className="hero">
        <div className="label">Saldo total</div>
        <div className="value">{rupiah(saldo)}</div>
        <div className="sub">{monthLabel(key)}</div>
        <div className="row">
          <div>
            <div className="label">⬇️ Pemasukan</div>
            <div className="amt">{rupiah(bulanIni.income)}</div>
          </div>
          <div>
            <div className="label">⬆️ Pengeluaran</div>
            <div className="amt">{rupiah(bulanIni.expense)}</div>
          </div>
        </div>
      </div>

      <button type="button" className={`card wa-card ${data.wa.enabled ? 'on' : ''}`} onClick={() => go('/pengaturan')}>
        <span style={{ fontSize: 22 }}>💬</span>
        <span style={{ flex: 1 }}>
          <div style={{ fontWeight: 700 }}>Notifikasi WhatsApp {data.wa.enabled ? 'aktif' : 'nonaktif'}</div>
          <div className="muted" style={waStatus ? { color: 'var(--expense)' } : undefined}>
            {waStatus ?? (data.wa.enabled ? `Terkirim ke ${data.wa.phone}` : 'Ketuk untuk mengatur')}
          </div>
        </span>
      </button>

      {warnings.length > 0 && (
        <Card>
          <SectionTitle>⚠️ Perhatian anggaran</SectionTitle>
          {warnings.map((w) => (
            <div key={w.category.id} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span>{w.category.icon} {w.category.name}</span>
                <strong className={w.ratio >= 1 ? 'expense' : 'warn'}>{Math.round(w.ratio * 100)}%</strong>
              </div>
              <ProgressBar ratio={w.ratio} />
            </div>
          ))}
        </Card>
      )}

      <Card>
        <SectionTitle right={<button className="link" onClick={() => go('/transaksi')}>Lihat semua</button>}>Transaksi terakhir</SectionTitle>
        {recent.length === 0 ? (
          <Empty text="Belum ada transaksi. Ketuk + untuk mulai mencatat." />
        ) : (
          recent.map((t) => <TxItem key={t.id} tx={t} category={cat(t.categoryId)} onClick={() => go(`/tambah/${t.id}`)} />)
        )}
      </Card>

      <button className="fab" aria-label="Tambah transaksi" onClick={() => go('/tambah')}>+</button>
    </>
  );
}
