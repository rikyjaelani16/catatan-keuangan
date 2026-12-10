import { useMemo, useState } from 'react';
import { useFinance } from '../lib/store';
import { budgetStatus } from '../lib/stats';
import { formatAmountInput, monthKey, monthLabel, parseAmount, rupiah } from '../lib/format';
import { Card, Empty, Field, ProgressBar, SectionTitle, pctColor } from '../components/ui';

export function Anggaran() {
  const { data, setBudget, removeBudget } = useFinance();
  const key = monthKey(new Date());
  const status = useMemo(() => budgetStatus(data, key), [data, key]);
  const expenseCats = data.categories.filter((c) => c.type === 'pengeluaran');
  const [catId, setCatId] = useState<string | null>(null);
  const [amount, setAmount] = useState('');

  const totalLimit = status.reduce((a, b) => a + b.limit, 0);
  const totalSpent = status.reduce((a, b) => a + b.spent, 0);
  const editing = catId && data.budgets.some((b) => b.categoryId === catId);

  const save = () => {
    const limit = parseAmount(amount);
    if (!catId) return alert('Pilih kategori pengeluaran terlebih dahulu.');
    if (!limit) return alert('Isi batas anggaran bulanan.');
    setBudget({ categoryId: catId, limit });
    setCatId(null);
    setAmount('');
  };

  return (
    <>
      <Card>
        <div className="muted">Anggaran {monthLabel(key)}</div>
        <div style={{ fontSize: 22, fontWeight: 800, margin: '4px 0' }}>
          {rupiah(totalSpent)} <span className="muted" style={{ fontSize: 15 }}>/ {rupiah(totalLimit)}</span>
        </div>
        <ProgressBar ratio={totalLimit ? totalSpent / totalLimit : 0} />
        <div className="small" style={{ marginTop: 8 }}>Peringatan WhatsApp dikirim saat pemakaian mencapai 80% dan 100%.</div>
      </Card>

      <Card>
        <SectionTitle>Anggaran per kategori</SectionTitle>
        {status.length === 0 && <Empty text="Belum ada anggaran. Tambahkan di bawah." />}
        {status.map((b) => (
          <div key={b.category.id} style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <strong style={{ fontWeight: 600 }}>{b.category.icon} {b.category.name}</strong>
              <strong style={{ color: pctColor(b.ratio) }}>{Math.round(b.ratio * 100)}%</strong>
            </div>
            <ProgressBar ratio={b.ratio} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <span className="small">
                {rupiah(b.spent)} dari {rupiah(b.limit)} ·{' '}
                {b.limit - b.spent >= 0 ? `sisa ${rupiah(b.limit - b.spent)}` : `lebih ${rupiah(b.spent - b.limit)}`}
              </span>
              <span>
                <button className="link" onClick={() => { setCatId(b.category.id); setAmount(formatAmountInput(String(b.limit))); }}>Ubah</button>
                <button className="link" style={{ color: 'var(--expense)' }} onClick={() => confirm(`Hapus anggaran ${b.category.name}?`) && removeBudget(b.category.id)}>Hapus</button>
              </span>
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <SectionTitle>{editing ? 'Ubah anggaran' : 'Tambah anggaran'}</SectionTitle>
        <div className="chips">
          {expenseCats.map((c) => (
            <button key={c.id} type="button" className={`chip ${catId === c.id ? 'active' : ''}`} onClick={() => setCatId(c.id)}>
              {c.icon} {c.name}
            </button>
          ))}
        </div>
        <Field label="Batas per bulan (Rp)" inputMode="numeric" value={amount} onChange={(e) => setAmount(formatAmountInput(e.target.value))} placeholder="mis. 1.500.000" />
        <button className="btn" onClick={save}>Simpan anggaran</button>
      </Card>
    </>
  );
}
