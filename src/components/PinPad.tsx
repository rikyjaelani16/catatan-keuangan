import { useEffect } from 'react';
import { Delete } from 'lucide-react';

/** Input PIN 6 angka: titik indikator + papan angka. Keyboard fisik juga didukung. */
export function PinPad({ value, onChange, disabled, error }: { value: string; onChange: (v: string) => void; disabled?: boolean; error?: boolean }) {
  const press = (d: string) => {
    if (disabled) return;
    if (d === 'del') onChange(value.slice(0, -1));
    else if (value.length < 6) onChange(value + d);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="pinpad">
      <div className={`pin-dots ${error ? 'shake' : ''}`} aria-label={`${value.length} dari 6 angka`}>
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={i < value.length ? 'on' : ''} />
        ))}
      </div>
      <div className="keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button key={i} type="button" disabled={disabled} aria-label={k === 'del' ? 'Hapus' : k} onClick={() => press(k)}>
              {k === 'del' ? <Delete size={22} strokeWidth={1.6} /> : k}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
