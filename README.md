# Catatan Keuangan (PWA) + Notifikasi WhatsApp

Aplikasi pencatatan keuangan pribadi berbasis **React + Vite** sebagai **PWA**:
bisa di-*install* ke layar utama HP/laptop dan tetap jalan offline.
Notifikasi WhatsApp dikirim lewat backend kecil di folder [`server/`](server/).

## Fitur

- **Login PIN 6 angka**: data keuangan disimpan **terenkripsi** (AES-GCM, kunci diturunkan dari PIN dengan PBKDF2). Terkunci otomatis setelah 5 menit di latar belakang, batas 5 percobaan lalu jeda 30 detik, bisa ganti PIN atau reset bila lupa (data terhapus).
- **Mode gelap** otomatis mengikuti pengaturan HP
- Catat **pemasukan & pengeluaran** (nominal, kategori, catatan, tanggal), ubah & hapus
- **Saldo total** dan ringkasan bulan berjalan di Beranda
- **Daftar transaksi** per bulan: filter masuk/keluar, pencarian, dikelompokkan per hari
- **Laporan**: statistik bulanan (selisih, rata-rata harian, rasio tabungan), grafik tren 6 bulan, komposisi per kategori
- **Anggaran** bulanan per kategori dengan progress bar dan peringatan 80% / 100%
- **Kategori** bisa ditambah/dihapus (ikon emoji + warna)
- **Ekspor / impor** data (file JSON) untuk cadangan
- **PWA**: installable, offline (service worker Workbox), prompt saat ada versi baru
- **Notifikasi WhatsApp**:
  - setiap transaksi baru dicatat
  - peringatan anggaran hampir habis (80%) / terlampaui (100%)
  - pengingat harian mencatat (jam bisa diatur)
  - ringkasan harian (jam bisa diatur)
  - laporan bulanan otomatis tiap tanggal 1 jam 08:00
  - tombol "Kirim tes" dan "Ringkasan sekarang"

Data keuangan disimpan terenkripsi di `localStorage` browser. File ekspor JSON **tidak** terenkripsi, simpan baik-baik. Server hanya menerima ringkasan
(total & top kategori) untuk menyusun pesan terjadwal, bukan seluruh transaksi.

## Struktur

```
├── index.html, vite.config.ts   # konfigurasi Vite + manifest PWA
├── public/                      # ikon PWA
├── src/
│   ├── App.tsx                  # kerangka aplikasi, tab bar, router hash
│   ├── pages/                   # Beranda, Transaksi, Laporan, Anggaran, Pengaturan, TambahTransaksi, Kategori
│   ├── components/              # UI, item transaksi, grafik (CSS murni)
│   └── lib/                     # tipe data, store (React context), statistik, format Rupiah, klien WA
└── server/                      # backend notifikasi WhatsApp (Node + Express)
```

## Menjalankan aplikasi (PWA)

Butuh Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:5173 (juga bisa dibuka dari HP di jaringan yang sama)
npm run build      # hasil di dist/
npm run preview    # coba hasil build, termasuk service worker
```

### Deploy ke GitHub Pages (otomatis)

Workflow `.github/workflows/deploy.yml` membangun dan men-deploy aplikasi setiap ada push ke `main`.
Aktifkan sekali di **Settings → Pages → Build and deployment → Source: GitHub Actions**.
Alamatnya: `https://<username>.github.io/<nama-repo>/`.

GitHub Pages untuk repo **private** butuh akun GitHub Pro/Team; di akun gratis repo harus public.
Isi repo tidak memuat data keuangan atau token, jadi aman dibuat public.

Bisa juga deploy folder `dist/` ke hosting statis lain (Vercel, Netlify, Cloudflare Pages).
PWA hanya bisa di-*install* bila dibuka lewat **HTTPS** (atau `localhost`).
Di Android/Chrome pilih menu ⋮ → *Install app*; di iPhone/Safari pilih *Share* → *Add to Home Screen*.

## Tes otomatis

```bash
npx playwright install chromium   # sekali saja
npm run test:e2e                  # tes end-to-end: PIN, transaksi, laporan, anggaran, notifikasi WA, PWA
cd server && npm test             # tes unit server
```

Tes end-to-end menjalankan aplikasi (build + preview) dan server WA dengan `WA_PROVIDER=memory`,
jadi pesan WhatsApp diperiksa tanpa benar-benar dikirim. Di GitHub Actions semua tes harus lolos sebelum deploy.

## Menjalankan server notifikasi WhatsApp

```bash
cd server
npm install
cp .env.example .env     # lalu isi
npm start                # atau: npm run dev
npm test                 # tes otomatis
```

Isi `.env`:

| Variabel | Keterangan |
|---|---|
| `APP_API_KEY` | Kunci rahasia, isi juga di aplikasi (Pengaturan → API key aplikasi). Buat acak: `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"` |
| `WA_PROVIDER` | `fonnte`, `cloud`, atau `console` (hanya mencetak pesan ke log, untuk uji coba) |
| `FONNTE_TOKEN` | Token perangkat dari dashboard [Fonnte](https://fonnte.com) |
| `WA_CLOUD_TOKEN`, `WA_CLOUD_PHONE_NUMBER_ID` | Dari Meta for Developers (WhatsApp Cloud API) |
| `WA_CLOUD_TEMPLATE_NAME` | Opsional. Nama template yang disetujui Meta dengan 1 variabel body `{{1}}` |
| `CORS_ORIGIN` | Alamat PWA kamu, mis. `https://keuangan.vercel.app` (kosong = semua origin) |
| `ALLOWED_PHONES` | Opsional, batasi nomor tujuan (pisahkan koma) |
| `TZ` | Zona waktu jadwal, default `Asia/Jakarta` |

### Memilih penyedia WhatsApp

- **Fonnte** (paling mudah): scan QR nomor WA kamu di dashboard Fonnte, salin token ke `FONNTE_TOKEN`, set `WA_PROVIDER=fonnte`. Pesan bebas teks bisa langsung dikirim kapan saja.
- **WhatsApp Cloud API (resmi Meta)**: buat app di Meta for Developers, ambil *access token* dan *Phone number ID*. Catatan: pesan bebas teks hanya bisa dikirim dalam 24 jam setelah penerima terakhir mengirim pesan ke nomor bisnis. Untuk pengingat terjadwal di luar jendela itu, buat template (kategori *utility*) dengan satu variabel `{{1}}`, lalu isi `WA_CLOUD_TEMPLATE_NAME`.

### Deploy server

Server harus bisa diakses dari HP lewat **HTTPS** (PWA di HTTPS tidak boleh memanggil server HTTP).
Pilihan: VPS + Nginx/Caddy, Railway, Render, Fly.io, dsb. Server menyimpan data jadwal di `server/data/db.json`,
jadi pakai hosting yang punya disk persisten dan biarkan proses tetap berjalan (penjadwal mengecek tiap 30 detik).

### Endpoint

Semua endpoint `/api/*` butuh header `x-api-key: <APP_API_KEY>`.

| Method | Path | Isi |
|---|---|---|
| GET | `/health` | Cek server |
| POST | `/api/send` | `{ phone, message }` kirim pesan langsung |
| POST | `/api/sync` | `{ deviceId, phone, enabled, schedule, snapshot }` simpan jadwal + ringkasan terbaru |
| POST | `/api/summary-now` | `{ deviceId, kind: "harian" \| "bulanan" }` kirim ringkasan sekarang |

## Menghubungkan aplikasi ke WhatsApp

1. Jalankan server dan pastikan `https://server-kamu/health` bisa dibuka.
2. Buka aplikasi → **Pengaturan** → aktifkan *Notifikasi WA*.
3. Isi nomor WA tujuan, URL server, dan API key → **Simpan pengaturan**.
4. Tekan **Kirim tes**. Pesan tes harus masuk ke WhatsApp.

## Keamanan

- Token WhatsApp hanya ada di `.env` server, tidak pernah di aplikasi. Jangan commit `.env`.
- API key aplikasi tidak ikut saat ekspor data.
- Server membatasi 30 permintaan/menit per IP dan bisa membatasi nomor tujuan dengan `ALLOWED_PHONES`.
