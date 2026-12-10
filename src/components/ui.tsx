import React from 'react';
import { addMonths, monthLabel } from '../lib/format';

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="section-title">
      <span>{children}</span>
      {right}
    </div>
  );
}

export function Segmented<T extends string>({
  options, value, onChange,
}: { options: { value: T; label: string; color?: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className={o.value === value ? 'active' : ''}
          style={o.value === value ? { background: o.color ?? 'var(--primary)' } : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input className="input" {...props} />
      {hint ? <div className="hint">{hint}</div> : null}
    </label>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <span>{label}</span>
      <span className="switch">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span />
      </span>
    </label>
  );
}

export function ProgressBar({ ratio }: { ratio: number }) {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  const color = ratio >= 1 ? 'var(--expense)' : ratio >= 0.8 ? 'var(--warn)' : 'var(--primary)';
  return (
    <div className="track">
      <div className="fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function MonthSwitcher({ value, onChange }: { value: string; onChange: (k: string) => void }) {
  return (
    <div className="month">
      <button type="button" aria-label="Bulan sebelumnya" onClick={() => onChange(addMonths(value, -1))}>‹</button>
      <strong>{monthLabel(value)}</strong>
      <button type="button" aria-label="Bulan berikutnya" onClick={() => onChange(addMonths(value, 1))}>›</button>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="empty">{text}</div>;
}

export const pctColor = (r: number) => (r >= 1 ? 'var(--expense)' : r >= 0.8 ? 'var(--warn)' : 'var(--sub)');
