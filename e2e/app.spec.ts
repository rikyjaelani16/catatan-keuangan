import { expect, test } from '@playwright/test';
import { PIN, SERVER, addTransaction, clearOutbox, goTab, outbox, setupApp, typePin } from './helpers';

test.describe('Login PIN', () => {
  test('buat PIN, data terenkripsi, kunci lalu buka lagi', async ({ page }) => {
    await setupApp(page);
    await addTransaction(page, { type: 'pemasukan', amount: '5000000', category: 'Gaji', note: 'Gaji Desember' });
    await expect(page.locator('.balance .value')).toHaveText('Rp5.000.000');

    // data di localStorage tidak boleh terbaca tanpa PIN
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    expect(stored).not.toContain('Gaji Desember');
    expect(stored).toContain('catatan-keuangan:vault');

    // muat ulang -> terkunci
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Masukkan PIN' })).toBeVisible();
    await typePin(page, '111111');
    await expect(page.getByText(/PIN salah\. Sisa 4 percobaan/)).toBeVisible();
    await typePin(page, PIN);
    await expect(page.locator('.balance .value')).toHaveText('Rp5.000.000');
    await expect(page.getByText('Gaji Desember')).toBeVisible();
  });

  test('PIN konfirmasi yang berbeda ditolak', async ({ page }) => {
    await page.goto('/');
    await typePin(page, '123456');
    await typePin(page, '654321');
    await expect(page.getByText('PIN tidak sama, ulangi dari awal')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Buat PIN' })).toBeVisible();
  });

  test('ganti PIN dan kunci manual', async ({ page }) => {
    await setupApp(page);
    await goTab(page, 'Pengaturan');
    await page.getByRole('button', { name: 'Ganti PIN' }).click();
    await page.getByLabel('PIN lama').fill('000000');
    await page.getByLabel('PIN baru (6 angka)').fill('135790');
    await page.getByRole('button', { name: 'Simpan PIN baru' }).click();
    await expect(page.getByText('PIN lama salah')).toBeVisible();
    await page.getByLabel('PIN lama').fill(PIN);
    await page.getByRole('button', { name: 'Simpan PIN baru' }).click();
    await expect(page.getByText('PIN berhasil diganti')).toBeVisible();

    await page.getByRole('button', { name: 'Kunci sekarang' }).click();
    await expect(page.getByRole('heading', { name: 'Masukkan PIN' })).toBeVisible();
    await typePin(page, PIN);
    await expect(page.getByText(/PIN salah/)).toBeVisible();
    await typePin(page, '135790');
    await expect(page.getByRole('heading', { name: 'Pengaturan' })).toBeVisible();
  });

  test('lupa PIN menghapus semua data', async ({ page }) => {
    await setupApp(page);
    await addTransaction(page, { amount: '20000', category: 'Transportasi' });
    await page.reload();
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Lupa PIN?' }).click();
    await expect(page.getByRole('heading', { name: 'Buat PIN' })).toBeVisible();
    await setupApp(page);
    await expect(page.locator('.balance .value')).toHaveText('Rp0');
  });
});

test.describe('Pencatatan & laporan', () => {
  test('catat, ubah, cari, hapus transaksi dan cek laporan', async ({ page }) => {
    await setupApp(page);
    await addTransaction(page, { type: 'pemasukan', amount: '8000000', category: 'Gaji' });
    await addTransaction(page, { amount: '150000', category: 'Makan & Minum', note: 'Makan siang' });
    await addTransaction(page, { amount: '50000', category: 'Transportasi', note: 'Ojek' });

    await expect(page.locator('.balance .value')).toHaveText('Rp7.800.000');
    await expect(page.locator('.flow .v').nth(1)).toHaveText('Rp200.000');

    // validasi form
    await page.getByRole('button', { name: 'Tambah transaksi' }).click();
    await page.getByRole('button', { name: 'Simpan transaksi' }).click();
    await expect(page.getByText('Masukkan jumlah uang.')).toBeVisible();
    await page.getByRole('button', { name: 'Kembali' }).click();

    // ubah transaksi
    await page.getByRole('button', { name: /Ojek/ }).click();
    await expect(page.getByRole('heading', { name: 'Ubah transaksi' })).toBeVisible();
    await page.getByLabel('Jumlah').fill('75000');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.locator('.balance .value')).toHaveText('Rp7.775.000');

    // daftar + filter + cari
    await goTab(page, 'Transaksi');
    await expect(page.locator('.tx')).toHaveCount(3);
    await page.getByRole('tab', { name: 'Keluar' }).click();
    await expect(page.locator('.tx')).toHaveCount(2);
    await page.getByPlaceholder('Cari catatan atau kategori').fill('makan');
    await expect(page.locator('.tx')).toHaveCount(1);
    await page.getByPlaceholder('Cari catatan atau kategori').fill('zzz');
    await expect(page.getByText('Tidak ada yang cocok dengan pencarian.')).toBeVisible();
    await page.getByPlaceholder('Cari catatan atau kategori').fill('');

    // hapus
    await page.getByRole('button', { name: /Ojek/ }).click();
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Hapus transaksi' }).click();
    await expect(page.getByText('Transaksi dihapus')).toBeVisible();
    await expect(page.locator('.tx')).toHaveCount(2);
    await expect(page.getByText('Ojek')).toHaveCount(0);

    // laporan
    await goTab(page, 'Laporan');
    const stats = page.locator('.stats');
    await expect(stats).toContainText('Rp8.000.000');
    await expect(stats).toContainText('Rp150.000');
    await expect(stats).toContainText('Rp7.850.000');
    await expect(page.locator('.cat-row')).toHaveCount(1);
    await expect(page.locator('.cat-row')).toContainText('Makan & Minum');
    await expect(page.locator('.cat-row')).toContainText('100%');
  });

  test('kategori baru bisa dibuat dan dipakai', async ({ page }) => {
    await setupApp(page);
    await goTab(page, 'Pengaturan');
    await page.getByRole('button', { name: 'Kelola kategori' }).click();
    await page.getByLabel('Nama kategori').fill('Kopi');
    await page.getByRole('button', { name: 'coffee' }).click();
    await page.getByRole('button', { name: 'Tambah kategori' }).click();
    await expect(page.locator('.list-row', { hasText: 'Kopi' })).toBeVisible();
    await page.getByRole('button', { name: 'Kembali' }).click();
    await goTab(page, 'Beranda');
    await addTransaction(page, { amount: '25000', category: 'Kopi' });
    await expect(page.locator('.tx', { hasText: 'Kopi' })).toBeVisible();
  });
});

test.describe('Anggaran & notifikasi WhatsApp', () => {
  test('pengaturan WA, kirim tes, notifikasi transaksi, peringatan anggaran, ringkasan', async ({ page }) => {
    await clearOutbox(page);
    await setupApp(page);

    await goTab(page, 'Pengaturan');
    await page.getByText('Aktifkan notifikasi WA').click();
    await page.getByLabel('Nomor WhatsApp tujuan').fill('0812-3456-7890');
    await page.getByLabel('URL server notifikasi').fill(SERVER);
    await page.getByLabel('API key aplikasi').fill('e2e-key');
    await page.getByRole('button', { name: 'Simpan pengaturan' }).click();
    await expect(page.getByText('Pengaturan disimpan')).toBeVisible();

    await page.getByRole('button', { name: 'Kirim tes' }).click();
    await expect(page.getByText('Pesan tes dikirim')).toBeVisible();
    await expect.poll(async () => (await outbox(page)).length).toBe(1);
    expect((await outbox(page))[0]).toMatchObject({ to: '6281234567890' });

    // anggaran makan 100rb
    await goTab(page, 'Anggaran');
    await page.locator('.chip', { hasText: 'Makan & Minum' }).click();
    await page.getByLabel('Batas per bulan').fill('100000');
    await page.getByRole('button', { name: 'Simpan anggaran' }).click();
    await expect(page.locator('.budget', { hasText: 'Makan & Minum' })).toContainText('0%');

    await goTab(page, 'Beranda');
    await addTransaction(page, { amount: '85000', category: 'Makan & Minum', note: 'Makan malam' });

    // pesan transaksi + peringatan 80%
    await expect.poll(async () => (await outbox(page)).map((m) => m.message).join('\n---\n')).toContain('Anggaran hampir habis');
    const msgs = (await outbox(page)).map((m) => m.message);
    expect(msgs.some((m) => m.includes('Pengeluaran') && m.includes('Rp85.000') && m.includes('Makan malam'))).toBe(true);
    expect(msgs.find((m) => m.includes('Anggaran hampir habis'))).toContain('85%');
    await expect(page.getByText('Perlu perhatian')).toBeVisible();

    // lewat 100% -> peringatan terlampaui, dikirim sekali saja
    await addTransaction(page, { amount: '30000', category: 'Makan & Minum' });
    await expect.poll(async () => (await outbox(page)).filter((m) => m.message.includes('Anggaran terlampaui')).length).toBe(1);
    await addTransaction(page, { amount: '5000', category: 'Makan & Minum' });
    await page.waitForTimeout(1500);
    expect((await outbox(page)).filter((m) => m.message.includes('Anggaran terlampaui')).length).toBe(1);

    // jadwal & ringkasan tersinkron ke server
    await expect.poll(async () => {
      const devices = await (await page.request.get(`${SERVER}/test/devices`)).json();
      const d: any = Object.values(devices)[0];
      return d?.snapshot?.monthExpense;
    }).toBe(120000);

    await clearOutbox(page);
    await goTab(page, 'Pengaturan');
    await page.getByRole('button', { name: 'Kirim ringkasan' }).click();
    await expect(page.getByText('Ringkasan dikirim ke WhatsApp.')).toBeVisible();
    const summary = (await outbox(page))[0].message;
    expect(summary).toContain('Ringkasan Harian');
    expect(summary).toContain('Rp120.000');
  });

  test('API key salah memunculkan pesan gagal', async ({ page }) => {
    await setupApp(page);
    await goTab(page, 'Pengaturan');
    await page.getByLabel('Nomor WhatsApp tujuan').fill('081234567890');
    await page.getByLabel('URL server notifikasi').fill(SERVER);
    await page.getByLabel('API key aplikasi').fill('salah');
    await page.getByRole('button', { name: 'Kirim tes' }).click();
    await expect(page.getByText('Gagal: API key salah')).toBeVisible();
  });
});

test.describe('PWA', () => {
  test('manifest dan service worker tersedia', async ({ page }) => {
    await page.goto('/');
    const href = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(href).toBeTruthy();
    const manifest = await (await page.request.get(href!)).json();
    expect(manifest).toMatchObject({ name: 'Catatan Keuangan', display: 'standalone', lang: 'id' });
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);
    expect((await page.request.get('/sw.js')).ok()).toBe(true);
  });
});
