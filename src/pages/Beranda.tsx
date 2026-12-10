import { useMemo } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, MessageCircle, Plus } from 'lucide-react';
import { useFinance } from '../lib/store';
import { balance, budgetStatus, sortTx, totals, txInMonth } from '../lib/stats';
import { monthKey, monthLabel, rupiah } from '../lib/format';
import { go } from '../lib/router';
import { Card, Empty, ProgressBar, SectionTitle, pctColor } from '../components/ui';
import { TxItem } from '../components/TxItem';
import { CategoryIcon } from '../components/icons';

export function Beranda() {
  const { data, waStatus } = useFinance();
  const key = monthKey(new Date());
  const saldo = balance(data.transactions);
  const bulanIni = useMemo(() => totals(txInMonth(data.transactions, key)), [data.transactions, key]);
  const recent = useMemo(() => sortTx(data.transactions).slice(0, 5), [data.transactions]);
  const warnings = budgetStatus(data, key).filter((b) => b.ratio >= 0.8);
  const cat = (id: string) => data.categories.find((c) => c.id === id);

  return (
    <>
      <div className="balance">
        <div className="label">Saldo total</div>
        <div className="value num">{rupiah(saldo)}</div>
      </div>

      <div className="flow">
        <div className="card">
          <div className="k">
            <span className="dot-ic" style={{ background: '#e6f1ec', color: 'var(--income)' }}><ArrowDownLeft size={13} strokeWidth={2.4} /></span>
            Pemasukan
          </div>
          <div className="v num">{rupiah(bulanIni.income)}</div>
        </div>
        <div className="card">
          <div className="k">
            <span className="dot-ic" style={{ background: '#f1eeea', color: 'var(--ink-2)' }}><ArrowUpRight size={13} strokeWidth={2.4} /></span>
            Pengeluaran
          </div>
          <div className="v num">{rupiah(bulanIni.expense)}</div>
        </div>
      </div>
      <div className="small" style={{ margin: '-4px 4px 16px' }}>{monthLabel(key)}</div>

      <button type="button" className={`status-row ${data.wa.enabled ? 'on' : ''}`} onClick={() => go('/pengaturan')}>
        <span className="ic"><MessageCircle size={18} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <div className="t">Notifikasi WhatsApp</div>
          <div className="muted" style={{ ...(waStatus ? { color: 'var(--expense)' } : {}), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {waStatus ?? (data.wa.enabled ? data.wa.phone : 'Belum diatur')}
          </div>
        </span>
        {data.wa.enabled && !waStatus ? <span className="pill income">Aktif</span> : null}
        <ChevronRight size={18} color="var(--muted)" />
      </button>

      {warnings.length > 0 && (
        <Card>
          <SectionTitle right={<button className="link" onClick={() => go('/anggaran')}>Anggaran</button>}>Perlu perhatian</SectionTitle>
          {warnings.map((w) => (
            <div key={w.category.id} className="budget">
              <div className="head">
                <CategoryIcon icon={w.category.icon} color={w.category.color} size={32} />
                <span className="n">{w.category.name}</span>
                <span className="num" style={{ color: pctColor(w.ratio), fontWeight: 600, fontSize: 14 }}>{Math.round(w.ratio * 100)}%</span>
              </div>
              <ProgressBar ratio={w.ratio} />
            </div>
          ))}
        </Card>
      )}

      <div className="section-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>Transaksi terakhir</span>
        {recent.length > 0 && <button className="link" style={{ textTransform: 'none', letterSpacing: 0 }} onClick={() => go('/transaksi')}>Lihat semua</button>}
      </div>
      <div className="card flush">
        {recent.length === 0 ? (
          <Empty text="Belum ada transaksi. Ketuk + untuk mulai mencatat." />
        ) : (
          recent.map((t) => <TxItem key={t.id} tx={t} category={cat(t.categoryId)} onClick={() => go(`/tambah/${t.id}`)} />)
        )}
      </div>

      <button className="fab" aria-label="Tambah transaksi" onClick={() => go('/tambah')}><Plus size={24} strokeWidth={2.2} /></button>
    </>
  );
}
