import { useState } from 'react';
import { useFinance } from '../lib/store';
import { formatAmountInput, isValidISODate, parseAmount, toISODate, todayISO } from '../lib/format';
import { back } from '../lib/router';
import { Field, Segmented } from '../components/ui';
import type { TxType } from '../lib/types';

export function TambahTransaksi({ id }: { id?: string }) {
  const { data, addTransaction, updateTransaction, deleteTransaction } = useFinance();
  const existing = id ? data.transactions.find((t) => t.id === id) : undefined;

  const [type, setType] = useState<TxType>(existing?.type ?? 'pengeluaran');
  const [amount, setAmount] = useState(existing ? formatAmountInput(String(existing.amount)) : '');
  const [categoryId, setCategoryId] = useState<string | null>(existing?.categoryId ?? null);
  const [note, setNote] = useState(existing?.note ?? '');
  const [date, setDate] = useState(existing?.date ?? todayISO());

  if (id && !existing) return <div className="empty">Transaksi tidak ditemukan.</div>;

  const cats = data.categories.filter((c) => c.type === type);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseAmount(amount);
    if (!n) return alert('Masukkan jumlah uang.');
    if (!categoryId || !cats.some((c) => c.id === categoryId)) return alert('Pilih kategori.');
    if (!isValidISODate(date)) return alert('Tanggal tidak valid.');
    const payload = { type, amount: n, categoryId, note: note.trim(), date };
    if (existing) updateTransaction(existing.id, payload);
    else addTransaction(payload);
    back();
  };

  const remove = () => {
    if (existing && confirm('Hapus transaksi ini? Tindakan ini tidak bisa dibatalkan.')) {
      deleteTransaction(existing.id);
      back();
    }
  };

  const quick = [
    { label: 'Hari ini', value: todayISO() },
    { label: 'Kemarin', value: toISODate(new Date(Date.now() - 86_400_000)) },
  ];

  return (
    <form onSubmit={save}>
      <Segmented<TxType>
        value={type}
        onChange={(v) => { setType(v); setCategoryId(null); }}
        options={[
          { value: 'pengeluaran', label: 'Pengeluaran', color: 'var(--expense)' },
          { value: 'pemasukan', label: 'Pemasukan', color: 'var(--income)' },
        ]}
      />
      <label className="field">
        <span>Jumlah (Rp)</span>
        <input
          className="input amount-input"
          inputMode="numeric"
          placeholder="0"
          autoFocus={!existing}
          value={amount}
          onChange={(e) => setAmount(formatAmountInput(e.target.value))}
        />
      </label>

      <div className="field"><span>Kategori</span></div>
      <div className="cat-grid" style={{ marginTop: -8 }}>
        {cats.map((c) => {
          const active = c.id === categoryId;
          return (
            <button
              type="button"
              key={c.id}
              className="cat"
              onClick={() => setCategoryId(c.id)}
              style={active ? { borderColor: c.color, background: c.color + '18' } : undefined}
            >
              <span className="e">{c.icon}</span>
              <span className="t">{c.name}</span>
            </button>
          );
        })}
      </div>

      <Field label="Catatan (opsional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="mis. makan siang bareng tim" />
      <Field label="Tanggal" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <div className="chips" style={{ marginTop: -6 }}>
        {quick.map((d) => (
          <button type="button" key={d.label} className={`chip ${date === d.value ? 'active' : ''}`} onClick={() => setDate(d.value)}>
            {d.label}
          </button>
        ))}
      </div>

      <button className="btn" type="submit">{existing ? 'Simpan perubahan' : 'Simpan'}</button>
      {existing && <button type="button" className="btn danger mt" onClick={remove}>Hapus</button>}
      {!existing && data.wa.enabled && data.wa.notifyEachTransaction && (
        <p className="muted" style={{ textAlign: 'center' }}>💬 Notifikasi akan dikirim ke WhatsApp {data.wa.phone}</p>
      )}
    </form>
  );
}
