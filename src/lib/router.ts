import { useEffect, useState } from 'react';

/** Router hash sederhana (#/transaksi, #/tambah/abc) — cocok untuk PWA statis tanpa konfigurasi server. */
export function useRoute(): string[] {
  const get = () => (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean);
  const [parts, setParts] = useState(get);
  useEffect(() => {
    const on = () => {
      setParts(get());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return parts;
}

export function go(path: string) {
  location.hash = path.startsWith('/') ? path : `/${path}`;
}

export function back() {
  if (history.length > 1) history.back();
  else go('/');
}
