import { normalizePhone } from './format.js';

/** Kotak keluar untuk WA_PROVIDER=memory (dipakai tes end-to-end, pesan tidak benar-benar dikirim). */
export const outbox = [];

/** Kirim pesan teks WhatsApp lewat penyedia yang dipilih di WA_PROVIDER. */
export async function sendWhatsApp(phone, message, env = process.env) {
  const to = normalizePhone(phone);
  if (!/^62\d{8,13}$/.test(to)) throw new Error('Nomor WhatsApp tidak valid');
  const provider = (env.WA_PROVIDER || 'console').toLowerCase();
  if (provider === 'fonnte') return sendFonnte(to, message, env);
  if (provider === 'cloud') return sendCloud(to, message, env);
  if (provider === 'memory') {
    outbox.push({ to, message, at: new Date().toISOString() });
    return { provider: 'memory', to };
  }
  console.log(`[WA:console] ke ${to}:\n${message}\n`);
  return { provider: 'console', to };
}

async function sendFonnte(to, message, env) {
  if (!env.FONNTE_TOKEN) throw new Error('FONNTE_TOKEN belum diisi di .env');
  const body = new URLSearchParams({ target: to, message, countryCode: '62' });
  const res = await fetch('https://api.fonnte.com/send', {
    method: 'POST',
    headers: { Authorization: env.FONNTE_TOKEN },
    body,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.status === false) throw new Error(`Fonnte: ${json.reason || res.status}`);
  return { provider: 'fonnte', to, id: json.id };
}

async function sendCloud(to, message, env) {
  const { WA_CLOUD_TOKEN, WA_CLOUD_PHONE_NUMBER_ID } = env;
  if (!WA_CLOUD_TOKEN || !WA_CLOUD_PHONE_NUMBER_ID) throw new Error('WA_CLOUD_TOKEN / WA_CLOUD_PHONE_NUMBER_ID belum diisi di .env');
  const version = env.WA_CLOUD_API_VERSION || 'v26.0';
  const payload = env.WA_CLOUD_TEMPLATE_NAME
    ? {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: env.WA_CLOUD_TEMPLATE_NAME,
          language: { code: env.WA_CLOUD_TEMPLATE_LANG || 'id' },
          // variabel template tidak boleh berisi baris baru
          components: [{ type: 'body', parameters: [{ type: 'text', text: message.replace(/\s*\n+\s*/g, ' · ').slice(0, 1000) }] }],
        },
      }
    : { messaging_product: 'whatsapp', recipient_type: 'individual', to, type: 'text', text: { body: message.slice(0, 4096) } };
  const res = await fetch(`https://graph.facebook.com/${version}/${WA_CLOUD_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${WA_CLOUD_TOKEN}` },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`WhatsApp Cloud: ${json?.error?.message || res.status}`);
  return { provider: 'cloud', to, id: json?.messages?.[0]?.id };
}
