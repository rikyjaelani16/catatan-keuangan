import { expect, type Page } from '@playwright/test';

export const SERVER = 'http://localhost:3999';
export const API_KEY = 'e2e-key';
export const PIN = '246810';

export async function typePin(page: Page, pin: string) {
  for (const d of pin) await page.getByRole('button', { name: d, exact: true }).click();
}

/** Buka aplikasi baru (storage kosong) lalu buat PIN. */
export async function setupApp(page: Page, pin = PIN) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Buat PIN' })).toBeVisible();
  await typePin(page, pin);
  await expect(page.getByRole('heading', { name: 'Ulangi PIN' })).toBeVisible();
  await typePin(page, pin);
  await expect(page.getByText('Saldo total')).toBeVisible();
}

export async function addTransaction(
  page: Page,
  opts: { type?: 'pemasukan' | 'pengeluaran'; amount: string; category: string; note?: string },
) {
  await page.getByRole('button', { name: 'Tambah transaksi' }).click();
  await expect(page.getByRole('heading', { name: 'Transaksi baru' })).toBeVisible();
  if (opts.type === 'pemasukan') await page.getByRole('tab', { name: 'Pemasukan' }).click();
  await page.getByLabel('Jumlah').fill(opts.amount);
  await page.locator('.cat', { hasText: opts.category }).click();
  if (opts.note) await page.getByLabel('Catatan').fill(opts.note);
  await page.getByRole('button', { name: 'Simpan transaksi' }).click();
  await expect(page.getByText('Transaksi dicatat')).toBeVisible();
}

export async function goTab(page: Page, name: 'Beranda' | 'Transaksi' | 'Laporan' | 'Anggaran' | 'Pengaturan') {
  if (name === 'Pengaturan') await page.getByRole('link', { name: 'Pengaturan', exact: true }).click();
  else await page.locator('.tabbar').getByRole('link', { name }).click();
}

export async function outbox(page: Page): Promise<{ to: string; message: string }[]> {
  const res = await page.request.get(`${SERVER}/test/outbox`);
  return res.json();
}

export async function clearOutbox(page: Page) {
  await page.request.delete(`${SERVER}/test/outbox`);
}
