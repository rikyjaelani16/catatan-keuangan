import crypto from 'node:crypto';
import express from 'express';
import { normalizePhone, nowIn } from './format.js';
import { dailySummaryMessage, monthlySummaryMessage } from './messages.js';

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/** Batas sederhana: maks `limit` request per menit per IP */
function rateLimit(limit = 30) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const arr = (hits.get(req.ip) || []).filter((t) => now - t < 60_000);
    arr.push(now);
    hits.set(req.ip, arr);
    if (arr.length > limit) return res.status(429).json({ ok: false, error: 'Terlalu banyak permintaan, coba lagi sebentar' });
    next();
  };
}

export function createApp({ db, send, env = process.env, outbox = null }) {
  const app = express();
  app.use(express.json({ limit: '200kb' }));

  // CORS: PWA berjalan di domain lain, jadi browser butuh izin ini.
  // Isi CORS_ORIGIN dengan alamat PWA kamu (mis. https://keuangan.vercel.app). Kosong = semua origin.
  const origins = (env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
  app.use((req, res, next) => {
    const origin = req.get('origin');
    if (origin && (!origins.length || origins.includes(origin))) {
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Vary', 'Origin');
      res.set('Access-Control-Allow-Headers', 'Content-Type, x-api-key');
      res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  const tz = env.TZ || 'Asia/Jakarta';
  const allowed = (env.ALLOWED_PHONES || '').split(',').map((p) => p.trim()).filter(Boolean).map(normalizePhone);

  // Hanya untuk tes end-to-end: lihat & kosongkan pesan yang "terkirim" (WA_PROVIDER=memory).
  if ((env.WA_PROVIDER || '').toLowerCase() === 'memory' && outbox) {
    app.get('/test/outbox', (_req, res) => res.json(outbox));
    app.delete('/test/outbox', (_req, res) => { outbox.length = 0; res.json({ ok: true }); });
    app.get('/test/devices', (_req, res) => res.json(db.state.devices));
  }

  app.get('/health', (_req, res) => res.json({ ok: true, provider: env.WA_PROVIDER || 'console', time: nowIn(tz) }));

  app.use('/api', rateLimit(), (req, res, next) => {
    if (!env.APP_API_KEY) return res.status(500).json({ ok: false, error: 'APP_API_KEY belum diatur di server' });
    if (!safeEqual(req.get('x-api-key') || '', env.APP_API_KEY)) return res.status(401).json({ ok: false, error: 'API key salah' });
    next();
  });

  const checkPhone = (phone) => {
    const p = normalizePhone(phone);
    if (!/^62\d{8,13}$/.test(p)) return 'Nomor WhatsApp tidak valid';
    if (allowed.length && !allowed.includes(p)) return 'Nomor tidak ada di ALLOWED_PHONES';
    return null;
  };

  app.post('/api/send', async (req, res) => {
    const { phone, message } = req.body || {};
    if (typeof message !== 'string' || !message.trim()) return res.status(400).json({ ok: false, error: 'Pesan kosong' });
    const err = checkPhone(phone);
    if (err) return res.status(400).json({ ok: false, error: err });
    try {
      const r = await send(phone, message.slice(0, 4000));
      res.json({ ok: true, ...r });
    } catch (e) {
      res.status(502).json({ ok: false, error: e.message });
    }
  });

  app.post('/api/sync', (req, res) => {
    const { deviceId, phone, enabled, schedule, snapshot } = req.body || {};
    if (typeof deviceId !== 'string' || !/^[\w-]{4,64}$/.test(deviceId)) return res.status(400).json({ ok: false, error: 'deviceId tidak valid' });
    if (enabled) {
      const err = checkPhone(phone);
      if (err) return res.status(400).json({ ok: false, error: err });
    }
    db.upsertDevice(deviceId, { phone: phone ? normalizePhone(phone) : '', enabled: !!enabled, schedule: schedule || {}, snapshot: snapshot || null });
    res.json({ ok: true });
  });

  app.post('/api/summary-now', async (req, res) => {
    const { deviceId, kind } = req.body || {};
    const device = db.state.devices[deviceId];
    if (!device || !device.phone) return res.status(404).json({ ok: false, error: 'Perangkat belum tersinkron atau nomor kosong' });
    const today = nowIn(tz).date;
    const msg = kind === 'bulanan' ? monthlySummaryMessage(device.snapshot, today) : dailySummaryMessage(device.snapshot, today);
    try {
      const r = await send(device.phone, msg);
      res.json({ ok: true, ...r });
    } catch (e) {
      res.status(502).json({ ok: false, error: e.message });
    }
  });

  return app;
}
