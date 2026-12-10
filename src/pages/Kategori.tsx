import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useFinance } from '../lib/store';
import { useToast } from '../lib/toast';
import { CATEGORY_COLORS } from '../lib/defaults';
import { Card, SectionTitle, Segmented } from '../components/ui';
import { CATEGORY_ICONS, CategoryIcon } from '../components/icons';
import type { TxType } from '../lib/types';

export function Kategori() {
  const { data, addCategory, deleteCategory } = useFinance();
  const toast = useToast();
  const [type, setType] = useState<TxType>('pengeluaran');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('tag');
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const list = data.categories.filter((c) => c.type === type);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast('Isi nama kategori.', 'error');
    addCategory({ name: name.trim(), icon, type, color });
    setName('');
  };

  const remove = (id: string, label: string) => {
    if (!confirm(`Hapus kategori ${label}?`)) return;
    if (!deleteCategory(id)) toast('Kategori ini masih dipakai oleh transaksi, jadi tidak bisa dihapus.', 'error');
  };

  return (
    <>
      <Segmented<TxType>
        value={type}
        onChange={setType}
        options={[
          { value: 'pengeluaran', label: 'Pengeluaran' },
          { value: 'pemasukan', label: 'Pemasukan' },
        ]}
      />
      <div className="card flush">
        {list.map((c) => (
          <div className="list-row" key={c.id}>
            <CategoryIcon icon={c.icon} color={c.color} size={34} />
            <span style={{ fontWeight: 500 }}>{c.name}</span>
            <button className="x" aria-label={`Hapus ${c.name}`} onClick={() => remove(c.id, c.name)}><Trash2 size={16} /></button>
          </div>
        ))}
      </div>
      <Card>
        <form onSubmit={add}>
          <SectionTitle>Kategori baru</SectionTitle>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <CategoryIcon icon={icon} color={color} size={44} />
            <div style={{ flex: 1 }}>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama kategori" aria-label="Nama kategori" />
            </div>
          </div>
          <div className="field"><span>Ikon</span></div>
          <div className="icon-grid" style={{ marginTop: -10 }}>
            {Object.entries(CATEGORY_ICONS).map(([k, Ico]) => (
              <button type="button" key={k} aria-label={k} className={icon === k ? 'active' : ''} onClick={() => setIcon(k)}>
                <Ico size={17} strokeWidth={1.8} />
              </button>
            ))}
          </div>
          <div className="field"><span>Warna</span></div>
          <div className="swatches" style={{ marginTop: -10 }}>
            {CATEGORY_COLORS.map((c) => (
              <button type="button" key={c} aria-label={c} className={`swatch ${color === c ? 'active' : ''}`} style={{ background: c }} onClick={() => setColor(c)} />
            ))}
          </div>
          <button className="btn" type="submit">Tambah kategori</button>
        </form>
      </Card>
    </>
  );
}
