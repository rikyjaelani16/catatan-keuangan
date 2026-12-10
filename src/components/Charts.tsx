import type { CategorySum, MonthTrend } from '../lib/stats';
import { rupiah, rupiahShort, shortMonth } from '../lib/format';

/** Grafik batang pemasukan vs pengeluaran per bulan (CSS murni, tanpa library). */
export function TrendChart({ data }: { data: MonthTrend[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  return (
    <div>
      <div className="chart">
        {data.map((d) => (
          <div className="g" key={d.key}>
            <div className="bars">
              <div className="bar" title={`Pemasukan ${rupiah(d.income)}`} style={{ height: `${(d.income / max) * 100}%`, background: 'var(--income)' }} />
              <div className="bar" title={`Pengeluaran ${rupiah(d.expense)}`} style={{ height: `${(d.expense / max) * 100}%`, background: 'var(--expense)' }} />
            </div>
          </div>
        ))}
      </div>
      <div className="chart-x">
        {data.map((d) => (
          <span key={d.key}>{shortMonth(d.key)}</span>
        ))}
      </div>
      <div className="legend">
        <span><i style={{ background: 'var(--income)' }} />Pemasukan</span>
        <span><i style={{ background: 'var(--expense)' }} />Pengeluaran</span>
        <span style={{ marginLeft: 'auto' }}>maks {rupiahShort(max)}</span>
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
          <span className="dot" style={{ background: i.category.color }} />
          <span className="n">{i.category.icon} {i.category.name}</span>
          <span className="p">{Math.round(i.share * 100)}%</span>
          <span className="a">{rupiah(i.total)}</span>
        </div>
      ))}
    </div>
  );
}
