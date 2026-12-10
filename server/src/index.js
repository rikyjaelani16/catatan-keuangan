import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createDb } from './db.js';
import { outbox, sendWhatsApp } from './providers.js';
import { startScheduler } from './scheduler.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try {
  process.loadEnvFile(path.join(root, '.env'));
} catch {
  console.warn('File .env tidak ditemukan, memakai environment yang ada.');
}

const env = process.env;
const tz = env.TZ || 'Asia/Jakarta';
const db = createDb(env.DB_FILE || path.join(root, 'data', 'db.json'));
const send = (phone, msg) => sendWhatsApp(phone, msg, env);

createApp({ db, send, env, outbox }).listen(Number(env.PORT) || 3000, () => {
  console.log(`Server notifikasi WA jalan di port ${env.PORT || 3000} (penyedia: ${env.WA_PROVIDER || 'console'}, zona waktu: ${tz})`);
  if (!env.APP_API_KEY) console.warn('⚠️  APP_API_KEY belum diisi, semua request /api akan ditolak.');
});
startScheduler(db, send, tz);
