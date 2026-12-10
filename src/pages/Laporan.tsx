import { useMemo, useState } from 'react';
import { useFinance } from '../lib/store';
import { byCategory, monthlyTrend, totals, txInMonth } from '../lib/stats';
import { monthKey, rupiah } from '../lib/format';
import { Card, Empty, MonthSwitcher, SectionTitle, Segmented } from '../components/ui';
import { CategoryBreakdown, TrendChart } from '../components/Charts';

type Kind = 'pengeluaran' | 'pemasukan';

export function Laporan() {
  const { data } = useFinance();
  const [month, setMonth] = useState(monthKey(new Date()));
  const [kind, setKind] = useState<Kind>('pengeluaran');

  const monthTx = useMemo(() => txInMonth(data.transactions, month), [data.transactions, month]);
  const t = totals(monthTx);
  const trend = useMemo(() => monthlyTrend(data.transactions, month, 6), [data.transactions, month]);
  const breakdown = useMemo(() => byCategory(monthTx, data.categories, kind), [monthTx, data.categories, kind]);

  const [y, m] = month.split('-').map(Number);
  const now = new Date();
  const isCurrent = y === now.getFullYear() && m === now.getMonth() + 1;
  const days = isCurrent ? now.getDate() : new Date(y, m, 0).getDate();
  const avgDaily = days ? t.expense / days : 0;
  const savingRate = t.income ? (t.net / t.income) * 100 : 0;

  return (
    <>
      <MonthSwitcher value={month} onChange={setMonth} />
      <Card>
        <div className="stats">
          <Stat label="Pemasukan" value={rupiah(t.income)} cls="income" />
          <Stat label="Pengeluaran" value={rupiah(t.expense)} />
          <Stat label="Selisih" value={rupiah(t.net)} cls={t.net < 0 ? 'expense' : ''} />
          <Stat label="Rata-rata keluar/hari" value={rupiah(avgDaily)} />
          <Stat label="Rasio tabungan" value={`${Math.round(savingRate)}%`} />
          <Stat label="Jumlah transaksi" value={`${monthTx.length}`} />
        </div>
      </Card>
      <Card>
        <SectionTitle>Tren 6 bulan</SectionTitle>
        <TrendChart data={trend} current={month} />
      </Card>
      <Card>
        <SectionTitle>Per kategori</SectionTitle>
        <Segmented<Kind>
          value={kind}
          onChange={setKind}
          options={[
            { value: 'pengeluaran', label: 'Pengeluaran' },
            { value: 'pemasukan', label: 'Pemasukan' },
          ]}
        />
        {breakdown.length ? <CategoryBreakdown items={breakdown} label={kind === 'pengeluaran' ? 'Total keluar' : 'Total masuk'} /> : <Empty text="Belum ada data." />}
      </Card>
    </>
  );
}

function Stat({ label, value, cls = '' }: { label: string; value: string; cls?: string }) {
  return (
    <div>
      <div className="l">{label}</div>
      <div className={`v num ${cls}`}>{value}</div>
    </div>
  );
}
