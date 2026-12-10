import { useState } from 'react';
import { useFinance } from '../lib/store';
import { CATEGORY_COLORS } from '../lib/defaults';
import { Card, Field, SectionTitle, Segmented } from '../components/ui';
import type { TxType } from '../lib/types';

export function Kategori() {
  const { data, addCategory, deleteCategory } = useFinance();
  const [type, setType] = useState<TxType>('pengeluaran');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const list = data.categories.filter((c) => c.type === type);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return alert('Isi nama kategori.');
    addCategory({ name: name.trim(), icon: icon.trim() || '🏷️', type, color });
    setName('');
    setIcon('');
  };

  const remove = (id: string, label: string) => {
    if (!confirm(`Hapus kategori ${label}?`)) return;
    if (!deleteCategory(id)) alert('Kategori ini masih dipakai oleh transaksi, jadi tidak bisa dihapus.');
  };

  return (
    <>
      <Segmented<TxType>
        value={type}
        onChange={setType}
        options={[
          { value: 'pengeluaran', label: 'Pengeluaran', color: 'var(--expense)' },
          { value: 'pemasukan', label: 'Pemasukan', color: 'var(--income)' },
        ]}
      />
      <Card>
        {list.map((c) => (
          <div className="list-row" key={c.id}>
            <span className="dot" style={{ width: 8, height: 8, borderRadius: 4, background: c.color }} />
            <span style={{ fontSize: 18 }}>{c.icon}</span>
            <span>{c.name}</span>
            <button className="x" aria-label={`Hapus ${c.name}`} onClick={() => remove(c.id, c.name)}>✕</button>
          </div>
        ))}
      </Card>
      <Card>
        <form onSubmit={add}>
          <SectionTitle>Tambah kategori {type}</SectionTitle>
          <Field label="Nama" value={name} onChange={(e) => setName(e.target.value)} placeholder="mis. Kopi" />
          <Field label="Ikon (emoji)" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="☕" maxLength={4} />
          <div className="field"><span>Warna</span></div>
          <div className="swatches" style={{ marginTop: -8 }}>
            {CATEGORY_COLORS.map((c) => (
              <button type="button" key={c} aria-label={c} className={`swatch ${color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setColor(c)} />
            ))}
          </div>
          <button className="btn" type="submit">Tambah</button>
        </form>
      </Card>
    </>
  );
}
