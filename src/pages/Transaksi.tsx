import { useMemo, useState } from 'react';
import { Inbox, Plus, Search } from 'lucide-react';
import { useFinance } from '../lib/store';
import { sortTx, totals, txInMonth } from '../lib/stats';
import { dateLabel, monthKey, rupiah } from '../lib/format';
import { go } from '../lib/router';
import { Empty, MonthSwitcher, Segmented } from '../components/ui';
import { TxItem } from '../components/TxItem';
import type { Transaction } from '../lib/types';

type Filter = 'semua' | 'pemasukan' | 'pengeluaran';

export function Transaksi() {
  const { data } = useFinance();
  const [month, setMonth] = useState(monthKey(new Date()));
  const [filter, setFilter] = useState<Filter>('semua');
  const [q, setQ] = useState('');
  const cat = (id: string) => data.categories.find((c) => c.id === id);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return sortTx(txInMonth(data.transactions, month)).filter((t) => {
      if (filter !== 'semua' && t.type !== filter) return false;
      if (!query) return true;
      const c = data.categories.find((x) => x.id === t.categoryId);
      return t.note.toLowerCase().includes(query) || (c?.name.toLowerCase().includes(query) ?? false);
    });
  }, [data.transactions, data.categories, month, filter, q]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const t of list) map.set(t.date, [...(map.get(t.date) ?? []), t]);
    return [...map.entries()].map(([date, items]) => ({ date, items, net: totals(items).net }));
  }, [list]);

  const sum = totals(list);

  return (
    <>
      <MonthSwitcher value={month} onChange={setMonth} />
      <Segmented<Filter>
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'semua', label: 'Semua' },
          { value: 'pemasukan', label: 'Masuk' },
          { value: 'pengeluaran', label: 'Keluar' },
        ]}
      />
      <div className="search">
        <Search size={16} />
        <input className="input" type="search" placeholder="Cari catatan atau kategori" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="summary">
        <div><div className="k">Masuk</div><div className="v num income">{rupiah(sum.income)}</div></div>
        <div><div className="k">Keluar</div><div className="v num">{rupiah(sum.expense)}</div></div>
        <div><div className="k">Selisih</div><div className={`v num ${sum.net < 0 ? 'expense' : ''}`}>{rupiah(sum.net)}</div></div>
      </div>
      {groups.length === 0 && <Empty icon={Inbox} title="Kosong" text={q ? 'Tidak ada yang cocok dengan pencarian.' : 'Belum ada transaksi di bulan ini.'} />}
      {groups.map((g) => (
        <section key={g.date}>
          <div className="day-head">
            <span>{dateLabel(g.date)}</span>
            <span className="num" style={{ textTransform: 'none' }}>{g.net >= 0 ? '+' : '−'}{rupiah(Math.abs(g.net))}</span>
          </div>
          <div className="card flush" style={{ marginBottom: 0 }}>
            {g.items.map((t) => (
              <TxItem key={t.id} tx={t} category={cat(t.categoryId)} onClick={() => go(`/tambah/${t.id}`)} />
            ))}
          </div>
        </section>
      ))}
      <button className="fab" aria-label="Tambah transaksi" onClick={() => go('/tambah')}>
        <Plus size={24} strokeWidth={2.2} />
      </button>
    </>
  );
}
