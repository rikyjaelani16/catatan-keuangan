import { Fragment, useEffect } from 'react';
import { ArrowLeft, ChartColumn, House, List, Plus, Settings, Target, type LucideIcon } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useFinance } from './lib/store';
import { back, go, useRoute } from './lib/router';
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
    page === 'pengaturan' ? 'Pengaturan' :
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
        {!isSub && page !== 'pengaturan' && (
          <a className="iconbtn round" href="#/pengaturan" aria-label="Pengaturan"><Settings size={19} strokeWidth={1.8} /></a>
        )}
        {page === 'pengaturan' && (
          <a className="iconbtn round" href="#/" aria-label="Tutup pengaturan"><House size={19} strokeWidth={1.8} /></a>
        )}
      </header>
      <main className="page">{content}</main>

      {!isSub && (
        <footer className="tabbar">
          <nav>
            {TABS.map((t, i) => (
              <Fragment key={t.path}>
                {i === 2 && (
                  <button type="button" className="tab-add" aria-label="Tambah transaksi" onClick={() => go('/tambah')}>
                    <Plus size={24} strokeWidth={2.3} />
                  </button>
                )}
                <a href={`#/${t.path}`} className={page === t.path ? 'active' : ''}>
                  <t.icon size={21} strokeWidth={page === t.path ? 2.1 : 1.7} />
                  <span>{t.label}</span>
                </a>
              </Fragment>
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
