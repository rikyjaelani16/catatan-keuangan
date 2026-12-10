import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useFinance } from './lib/store';
import { back, useRoute } from './lib/router';
import { Beranda } from './pages/Beranda';
import { Transaksi } from './pages/Transaksi';
import { Laporan } from './pages/Laporan';
import { Anggaran } from './pages/Anggaran';
import { Pengaturan } from './pages/Pengaturan';
import { TambahTransaksi } from './pages/TambahTransaksi';
import { Kategori } from './pages/Kategori';

const TABS = [
  { path: '', label: 'Beranda', icon: '🏠' },
  { path: 'transaksi', label: 'Transaksi', icon: '📋' },
  { path: 'laporan', label: 'Laporan', icon: '📊' },
  { path: 'anggaran', label: 'Anggaran', icon: '🎯' },
  { path: 'pengaturan', label: 'Pengaturan', icon: '⚙️' },
];

export function App() {
  const { ready } = useFinance();
  const [page = '', param] = useRoute();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  // pesan "siap offline" cukup tampil sebentar
  useEffect(() => {
    if (!offlineReady) return;
    const t = setTimeout(() => setOfflineReady(false), 4000);
    return () => clearTimeout(t);
  }, [offlineReady, setOfflineReady]);

  if (!ready) return null;

  const isSub = page === 'tambah' || page === 'kategori';
  const title =
    page === 'tambah' ? (param ? 'Ubah transaksi' : 'Transaksi baru') :
    page === 'kategori' ? 'Kelola kategori' :
    page === '' ? 'Catatan Keuangan' :
    TABS.find((t) => t.path === page)?.label ?? 'Catatan Keuangan';

  let content;
  switch (page) {
    case 'transaksi': content = <Transaksi />; break;
    case 'laporan': content = <Laporan />; break;
    case 'anggaran': content = <Anggaran />; break;
    case 'pengaturan': content = <Pengaturan />; break;
    case 'tambah': content = <TambahTransaksi id={param} key={param ?? 'baru'} />; break;
    case 'kategori': content = <Kategori />; break;
    default: content = <Beranda />;
  }

  return (
    <div className="app">
      <header className="topbar">
        {isSub && <button className="iconbtn" aria-label="Kembali" onClick={back}>←</button>}
        <h1>{title}</h1>
      </header>
      <main className="page">{content}</main>

      {!isSub && (
        <footer className="tabbar">
          <nav>
            {TABS.map((t) => (
              <a key={t.path} href={`#/${t.path}`} className={page === t.path ? 'active' : ''}>
                <span className="e">{t.icon}</span>
                {t.label}
              </a>
            ))}
          </nav>
        </footer>
      )}

      {(needRefresh || offlineReady) && (
        <div className="banner" role="status">
          <span style={{ flex: 1 }}>{needRefresh ? 'Versi baru tersedia.' : 'Aplikasi siap dipakai offline.'}</span>
          {needRefresh && <button onClick={() => updateServiceWorker(true)}>Perbarui</button>}
          <button onClick={() => { setNeedRefresh(false); setOfflineReady(false); }}>Tutup</button>
        </div>
      )}
    </div>
  );
}
