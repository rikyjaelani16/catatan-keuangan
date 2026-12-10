import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Eye, EyeOff, MessageCircle, ReceiptText } from 'lucide-react';
import { useCountUp } from '../lib/useCountUp';
import { useFinance } from '../lib/store';
import { balance, budgetStatus, last7Days, sortTx, totals, txInMonth } from '../lib/stats';
import { monthKey, monthLabel, parseISODate, rupiah, todayISO } from '../lib/format';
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
  const week = useMemo(() => last7Days(data.transactions), [data.transactions]);
  const weekMax = Math.max(1, ...week.map((d) => d.total));
  const weekTotal = week.reduce((a, d) => a + d.total, 0);
  const today = todayISO();
  const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const shownSaldo = useCountUp(saldo);
  const [hidden, setHidden] = useState(() => localStorage.getItem('catatan-keuangan:hide') === '1');
  const toggleHidden = () => {
    localStorage.setItem('catatan-keuangan:hide', hidden ? '0' : '1');
    setHidden(!hidden);
  };

  return (
    <>
      <section className="hero">
        <div className="hero-top">
          <span className="hero-label">Saldo total</span>
          <button type="button" className="hero-eye" aria-label={hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'} onClick={toggleHidden}>
            {hidden ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        <div className="balance">
          <div className={`value num ${hidden ? 'masked' : ''}`}>{hidden ? 'Rp•••••••' : rupiah(shownSaldo)}</div>
        </div>
        <div className="hero-month">{monthLabel(key)}</div>
        <div className="flow">
          <div>
            <div className="k"><span className="dot-ic in"><ArrowDownLeft size={13} strokeWidth={2.4} /></span>Pemasukan</div>
            <div className="v num">{hidden ? '•••••' : rupiah(bulanIni.income)}</div>
          </div>
          <div>
            <div className="k"><span className="dot-ic out"><ArrowUpRight size={13} strokeWidth={2.4} /></span>Pengeluaran</div>
            <div className="v num">{hidden ? '•••••' : rupiah(bulanIni.expense)}</div>
          </div>
        </div>
      </section>

      <Card className="mt-card">
        <SectionTitle right={<span className="muted num">{rupiah(weekTotal)}</span>}>Pengeluaran 7 hari</SectionTitle>
        <div className="week">
          {week.map((d) => (
            <div key={d.date} className={`d ${d.date === today ? 'today' : ''}`} title={rupiah(d.total)}>
              <div className="b" style={{ height: `${Math.max(4, (d.total / weekMax) * 70)}px` }} />
              <span className="l">{HARI[parseISODate(d.date).getDay()]}</span>
            </div>
          ))}
        </div>
      </Card>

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
          <Empty icon={ReceiptText} title="Belum ada transaksi" text="Ketuk tombol + untuk mulai mencatat." />
        ) : (
          recent.map((t) => <TxItem key={t.id} tx={t} category={cat(t.categoryId)} onClick={() => go(`/tambah/${t.id}`)} />)
        )}
      </div>
    </>
  );
}
