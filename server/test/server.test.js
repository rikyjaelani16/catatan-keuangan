import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../src/app.js';
import { createDb } from '../src/db.js';
import { normalizePhone } from '../src/format.js';
import { jobsDue } from '../src/scheduler.js';
import { dailySummaryMessage, monthlySummaryMessage } from '../src/messages.js';

const snapshot = {
  today: '2026-12-10', todayIncome: 0, todayExpense: 50000, todayCount: 2,
  month: '2026-12', monthIncome: 5000000, monthExpense: 1200000, balance: 3800000,
  topExpenses: [{ name: 'Makan', icon: '🍜', total: 800000 }],
  budgets: [{ name: 'Makan', icon: '🍜', limit: 900000, spent: 800000 }],
  prevMonth: '2026-11', prevMonthIncome: 4000000, prevMonthExpense: 4500000, prevTopExpenses: [],
};

async function setup() {
  const sent = [];
  const db = createDb(path.join(os.tmpdir(), `ck-${Date.now()}-${Math.random()}.json`));
  const app = createApp({ db, send: async (p, m) => { sent.push([p, m]); return { provider: 'fake' }; }, env: { APP_API_KEY: 'rahasia', TZ: 'Asia/Jakarta' } });
  const server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (p, body, key = 'rahasia') =>
    fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key }, body: JSON.stringify(body) });
  return { sent, db, server, post };
}

test('normalizePhone', () => {
  assert.equal(normalizePhone('0812-3456-7890'), '6281234567890');
  assert.equal(normalizePhone('+62 812 3456 7890'), '6281234567890');
});

test('API menolak key salah dan mengirim pesan dengan key benar', async () => {
  const { sent, server, post } = await setup();
  assert.equal((await post('/api/send', { phone: '081234567890', message: 'hai' }, 'salah')).status, 401);
  const ok = await post('/api/send', { phone: '081234567890', message: 'hai' });
  assert.equal(ok.status, 200);
  assert.deepEqual(sent[0], ['081234567890', 'hai']);
  assert.equal((await post('/api/send', { phone: '123', message: 'x' })).status, 400);
  server.close();
});

test('CORS preflight dijawab', async () => {
  const { server } = await setup();
  const base = `http://127.0.0.1:${server.address().port}`;
  const r = await fetch(base + '/api/send', { method: 'OPTIONS', headers: { origin: 'https://pwa.test' } });
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://pwa.test');
  server.close();
});

test('sync lalu summary-now mengirim ringkasan', async () => {
  const { sent, server, post } = await setup();
  const r = await post('/api/sync', { deviceId: 'dev-abc', phone: '081234567890', enabled: true, schedule: {}, snapshot });
  assert.equal(r.status, 200);
  const s = await post('/api/summary-now', { deviceId: 'dev-abc', kind: 'harian' });
  assert.equal(s.status, 200);
  assert.equal(sent[0][0], '6281234567890');
  assert.match(sent[0][1], /Ringkasan Harian/);
  server.close();
});

test('jadwal hanya jalan di jam yang cocok', () => {
  const device = { enabled: true, phone: '628123', schedule: { dailyReminder: true, dailyReminderTime: '20:00', monthlySummary: true }, snapshot };
  assert.deepEqual(jobsDue(device, { date: '2026-12-10', time: '20:00', day: 10 }).map((j) => j[0]), ['reminder']);
  assert.deepEqual(jobsDue(device, { date: '2027-01-01', time: '08:00', day: 1 }).map((j) => j[0]), ['monthly']);
  assert.equal(jobsDue({ ...device, enabled: false }, { date: '2026-12-10', time: '20:00', day: 10 }).length, 0);
});

test('isi pesan ringkasan', () => {
  const d = dailySummaryMessage(snapshot, '2026-12-10');
  assert.match(d, /Rp50\.000/);
  assert.match(d, /Makan: 89%/);
  const m = monthlySummaryMessage(snapshot, '2027-01-01');
  assert.match(m, /Desember 2026/);
  assert.match(m, /Rp3\.800\.000/);
});
