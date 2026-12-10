import { useState } from 'react';
import { MessageCircle, Trash2 } from 'lucide-react';
import { useFinance } from '../lib/store';
import { useToast } from '../lib/toast';
import { formatAmountInput, isValidISODate, parseAmount, toISODate, todayISO } from '../lib/format';
import { back } from '../lib/router';
import { Field, Segmented } from '../components/ui';
import { CategoryIcon } from '../components/icons';
import type { TxType } from '../lib/types';

export function TambahTransaksi({ id }: { id?: string }) {
  const { data, addTransaction, updateTransaction, deleteTransaction } = useFinance();
  const toast = useToast();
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
    if (!n) return toast('Masukkan jumlah uang.', 'error');
    if (!categoryId || !cats.some((c) => c.id === categoryId)) return toast('Pilih kategori.', 'error');
    if (!isValidISODate(date)) return toast('Tanggal tidak valid.', 'error');
    const payload = { type, amount: n, categoryId, note: note.trim(), date };
    if (existing) updateTransaction(existing.id, payload);
    else addTransaction(payload);
    toast(existing ? 'Perubahan disimpan' : 'Transaksi dicatat');
    back();
  };

  const remove = () => {
    if (existing && confirm('Hapus transaksi ini? Tindakan ini tidak bisa dibatalkan.')) {
      deleteTransaction(existing.id);
      toast('Transaksi dihapus');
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
          { value: 'pengeluaran', label: 'Pengeluaran' },
          { value: 'pemasukan', label: 'Pemasukan' },
        ]}
      />
      <label className="amount">
        <span className="cur">Rp</span>
        <input
          inputMode="numeric"
          placeholder="0"
          aria-label="Jumlah"
          autoFocus={!existing}
          value={amount}
          onChange={(e) => setAmount(formatAmountInput(e.target.value))}
        />
      </label>

      <div className="field"><span>Kategori</span></div>
      <div className="cat-grid" style={{ marginTop: -10 }}>
        {cats.map((c) => (
          <button type="button" key={c.id} className={`cat ${c.id === categoryId ? 'active' : ''}`} onClick={() => setCategoryId(c.id)}>
            <CategoryIcon icon={c.icon} color={c.color} size={36} />
            <span className="t">{c.name}</span>
          </button>
        ))}
      </div>

      <Field label="Catatan" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Opsional, mis. makan siang bareng tim" />
      <Field label="Tanggal" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      <div className="chips" style={{ marginTop: -6, marginBottom: 24 }}>
        {quick.map((d) => (
          <button type="button" key={d.label} className={`chip ${date === d.value ? 'active' : ''}`} onClick={() => setDate(d.value)}>
            {d.label}
          </button>
        ))}
      </div>

      <button className="btn" type="submit">{existing ? 'Simpan perubahan' : 'Simpan transaksi'}</button>
      {existing && (
        <button type="button" className="btn danger-ghost mt" onClick={remove}>
          <Trash2 size={16} /> Hapus transaksi
        </button>
      )}
      {!existing && data.wa.enabled && data.wa.notifyEachTransaction && (
        <p className="small" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14 }}>
          <MessageCircle size={13} /> Notifikasi dikirim ke {data.wa.phone}
        </p>
      )}
    </form>
  );
}
