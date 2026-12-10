import type { Category, Transaction } from '../lib/types';
import { rupiah } from '../lib/format';
import { CategoryIcon } from './icons';

export function TxItem({ tx, category, onClick }: { tx: Transaction; category?: Category; onClick?: () => void }) {
  const isIn = tx.type === 'pemasukan';
  return (
    <button type="button" className="tx" onClick={onClick}>
      <CategoryIcon icon={category?.icon ?? 'tag'} color={category?.color ?? '#7a8794'} />
      <span className="body">
        <div className="name">{category?.name ?? 'Tanpa kategori'}</div>
        {tx.note ? <div className="note">{tx.note}</div> : null}
      </span>
      <span className={`amt num ${isIn ? 'income' : ''}`}>
        {isIn ? '+' : '−'}
        {rupiah(tx.amount)}
      </span>
    </button>
  );
}
