import type { Category, Transaction } from '../lib/types';
import { rupiah } from '../lib/format';

export function TxItem({ tx, category, onClick }: { tx: Transaction; category?: Category; onClick?: () => void }) {
  const isIn = tx.type === 'pemasukan';
  return (
    <button type="button" className="tx" onClick={onClick}>
      <span className="ic" style={{ background: (category?.color ?? '#94a3b8') + '22' }}>{category?.icon ?? '❔'}</span>
      <span className="body">
        <div className="name">{category?.name ?? 'Tanpa kategori'}</div>
        {tx.note ? <div className="note">{tx.note}</div> : null}
      </span>
      <span className={`amt ${isIn ? 'income' : 'expense'}`}>
        {isIn ? '+' : '-'}
        {rupiah(tx.amount)}
      </span>
    </button>
  );
}
