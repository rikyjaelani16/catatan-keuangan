import { useEffect } from 'react';
import { ArrowLeft, ChartColumn, House, List, Settings, Target, type LucideIcon } from 'lucide-react';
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

const TABS: { path: string; label: string; icon: LucideIcon }[] = [
  { path: '', label: 'Beranda', icon: House },
  { path: 'transaksi', label: 'Transaksi', icon: List },
  { path: 'laporan', label: 'Laporan', icon: ChartColumn },
  { path: 'anggaran', label: 'Anggaran', icon: Target },
  { path: 'pengaturan', label: 'Pengaturan', icon: Settings },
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
    page === '' ? 'Ringkasan' :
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
        {isSub && <button className="iconbtn" aria-label="Kembali" onClick={back}><ArrowLeft size={20} /></button>}
        <h1>
          {page === '' && <span className="eyebrow">{greeting()}</span>}
          {title}
        </h1>
      </header>
      <main className="page">{content}</main>

      {!isSub && (
        <footer className="tabbar">
          <nav>
            {TABS.map((t) => (
              <a key={t.path} href={`#/${t.path}`} className={page === t.path ? 'active' : ''}>
                <t.icon size={22} strokeWidth={page === t.path ? 2.1 : 1.7} />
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

function greeting() {
  const h = new Date().getHours();
  return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam';
}
