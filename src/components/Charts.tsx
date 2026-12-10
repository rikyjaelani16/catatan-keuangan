import type { CategorySum, MonthTrend } from '../lib/stats';
import { rupiah, rupiahShort, shortMonth } from '../lib/format';
import { CategoryIcon } from './icons';

const IN = 'var(--income)';
const OUT = 'var(--bar-muted)';

/** Grafik batang pemasukan vs pengeluaran per bulan (CSS murni, tanpa library). */
export function TrendChart({ data, current }: { data: MonthTrend[]; current: string }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  return (
    <div>
      <div className="chart">
        {data.map((d) => (
          <div className={`g ${d.key === current ? 'current' : ''}`} key={d.key}>
            <div className="bar" title={`Pemasukan ${rupiah(d.income)}`} style={{ height: `${(d.income / max) * 100}%`, background: IN, opacity: d.key === current ? 1 : 0.55 }} />
            <div className="bar" title={`Pengeluaran ${rupiah(d.expense)}`} style={{ height: `${(d.expense / max) * 100}%`, background: d.key === current ? 'var(--ink)' : OUT }} />
          </div>
        ))}
      </div>
      <div className="chart-x">
        {data.map((d) => (
          <span key={d.key} className={d.key === current ? 'current' : ''}>{shortMonth(d.key)}</span>
        ))}
      </div>
      <div className="legend">
        <span><i style={{ background: IN }} />Pemasukan</span>
        <span><i style={{ background: 'var(--ink)' }} />Pengeluaran</span>
        <span className="num" style={{ marginLeft: 'auto' }}>maks {rupiahShort(max)}</span>
      </div>
    </div>
  );
}

export function CategoryBreakdown({ items }: { items: CategorySum[] }) {
  return (
    <div>
      <div className="stack">
        {items.map((i) => (
          <div key={i.category.id} style={{ flex: i.share, background: i.category.color }} title={i.category.name} />
        ))}
      </div>
      {items.map((i) => (
        <div className="cat-row" key={i.category.id}>
          <CategoryIcon icon={i.category.icon} color={i.category.color} size={32} />
          <span className="n">{i.category.name}</span>
          <span className="p num">{Math.round(i.share * 100)}%</span>
          <span className="a num">{rupiah(i.total)}</span>
        </div>
      ))}
    </div>
  );
}
