import { useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useFinance } from '../lib/store';
import { useToast } from '../lib/toast';
import { budgetStatus } from '../lib/stats';
import { formatAmountInput, monthKey, monthLabel, parseAmount, rupiah } from '../lib/format';
import { Card, Empty, Field, ProgressBar, SectionTitle, pctColor } from '../components/ui';
import { CategoryIcon } from '../components/icons';

export function Anggaran() {
  const { data, setBudget, removeBudget } = useFinance();
  const toast = useToast();
  const key = monthKey(new Date());
  const status = useMemo(() => budgetStatus(data, key), [data, key]);
  const expenseCats = data.categories.filter((c) => c.type === 'pengeluaran');
  const [catId, setCatId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');

  const totalLimit = status.reduce((a, b) => a + b.limit, 0);
  const totalSpent = status.reduce((a, b) => a + b.spent, 0);
  const editing = catId && data.budgets.some((b) => b.categoryId === catId);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const limit = parseAmount(amount);
    if (!catId) return toast('Pilih kategori pengeluaran terlebih dahulu.', 'error');
    if (!limit) return toast('Isi batas anggaran bulanan.', 'error');
    setBudget({ categoryId: catId, limit });
    setCatId(null);
    setAmount('');
  };

  return (
    <>
      <div className="balance" style={{ paddingBottom: 16 }}>
        <div className="label">Terpakai · {monthLabel(key)}</div>
        <div className="value num" style={{ fontSize: 32 }}>
          {rupiah(totalSpent)}
          <span className="muted num" style={{ fontSize: 15, fontWeight: 500, letterSpacing: 0 }}> / {rupiah(totalLimit)}</span>
        </div>
        <div style={{ marginTop: 14 }}><ProgressBar ratio={totalLimit ? totalSpent / totalLimit : 0} /></div>
      </div>

      <Card>
        <SectionTitle>Per kategori</SectionTitle>
        {status.length === 0 && <Empty text="Belum ada anggaran. Tambahkan di bawah." />}
        {status.map((b) => (
          <div key={b.category.id} className="budget">
            <div className="head">
              <CategoryIcon icon={b.category.icon} color={b.category.color} size={34} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 550 }}>{b.category.name}</div>
                <div className="small num">
                  {rupiah(b.spent)} dari {rupiah(b.limit)} ·{' '}
                  {b.limit - b.spent >= 0 ? `sisa ${rupiah(b.limit - b.spent)}` : `lebih ${rupiah(b.spent - b.limit)}`}
                </div>
              </div>
              <span className="num" style={{ color: pctColor(b.ratio), fontWeight: 600, fontSize: 14 }}>{Math.round(b.ratio * 100)}%</span>
            </div>
            <ProgressBar ratio={b.ratio} />
            <div style={{ display: 'flex', gap: 16, marginTop: 10 }}>
              <button className="link" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }} onClick={() => { setCatId(b.category.id); setAmount(formatAmountInput(String(b.limit))); }}>
                <Pencil size={13} /> Ubah
              </button>
              <button className="link" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--muted)' }} onClick={() => confirm(`Hapus anggaran ${b.category.name}?`) && removeBudget(b.category.id)}>
                <Trash2 size={13} /> Hapus
              </button>
            </div>
          </div>
        ))}
        <p className="small" style={{ margin: '4px 0 0' }}>Peringatan WhatsApp dikirim saat pemakaian mencapai 80% dan 100%.</p>
      </Card>

      <Card>
        <form onSubmit={save}>
          <SectionTitle>{editing ? 'Ubah anggaran' : 'Tambah anggaran'}</SectionTitle>
          <div className="chips">
            {expenseCats.map((c) => (
              <button key={c.id} type="button" className={`chip ${catId === c.id ? 'active' : ''}`} onClick={() => setCatId(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
          <Field label="Batas per bulan" inputMode="numeric" value={amount} onChange={(e) => setAmount(formatAmountInput(e.target.value))} placeholder="Rp 1.500.000" />
          <button className="btn" type="submit">Simpan anggaran</button>
        </form>
      </Card>
    </>
  );
}
