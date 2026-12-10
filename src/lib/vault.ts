/**
 * Brankas data terenkripsi.
 * - PIN tidak pernah disimpan. Dari PIN + salt diturunkan kunci AES-GCM 256-bit (PBKDF2-SHA256, 310.000 iterasi).
 * - Seluruh data keuangan disimpan terenkripsi di localStorage; tanpa PIN data tidak bisa dibaca.
 * - Cek PIN = mencoba mendekripsi nilai uji ("check").
 */
const VAULT_KEY = 'catatan-keuangan:vault';
const DATA_KEY = 'catatan-keuangan:data';
const LEGACY_KEY = 'catatan-keuangan:v1'; // data lama (belum terenkripsi)
const ITERATIONS = 310_000;
const CHECK_TEXT = 'catatan-keuangan-ok';

interface Box { iv: string; ct: string }
interface VaultMeta { v: 1; salt: string; iter: number; check: Box }

let key: CryptoKey | null = null;

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function deriveKey(pin: string, salt: Uint8Array, iter: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function seal(k: CryptoKey, text: string): Promise<Box> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, enc.encode(text));
  return { iv: b64(iv), ct: b64(ct) };
}

async function open(k: CryptoKey, box: Box): Promise<string> {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) as BufferSource }, k, unb64(box.ct) as BufferSource);
  return dec.decode(pt);
}

function readMeta(): VaultMeta | null {
  try {
    return JSON.parse(localStorage.getItem(VAULT_KEY) || 'null');
  } catch {
    return null;
  }
}

export const isValidPin = (pin: string) => /^\d{6}$/.test(pin);
export const hasPin = () => readMeta() !== null;
export const isUnlocked = () => key !== null;

/** Buat PIN baru. Data lama yang belum terenkripsi ikut dienkripsi. */
export async function createPin(pin: string): Promise<void> {
  if (!isValidPin(pin)) throw new Error('PIN harus 6 angka');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const k = await deriveKey(pin, salt, ITERATIONS);
  const meta: VaultMeta = { v: 1, salt: b64(salt), iter: ITERATIONS, check: await seal(k, CHECK_TEXT) };
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (legacy) localStorage.setItem(DATA_KEY, JSON.stringify(await seal(k, legacy)));
  localStorage.setItem(VAULT_KEY, JSON.stringify(meta));
  if (legacy) localStorage.removeItem(LEGACY_KEY);
  key = k;
}

/** Coba buka dengan PIN. true bila benar. */
export async function unlock(pin: string): Promise<boolean> {
  const meta = readMeta();
  if (!meta) return false;
  const k = await deriveKey(pin, unb64(meta.salt), meta.iter);
  try {
    if ((await open(k, meta.check)) !== CHECK_TEXT) return false;
  } catch {
    return false;
  }
  key = k;
  return true;
}

export function lock() {
  key = null;
}

export async function changePin(oldPin: string, newPin: string): Promise<boolean> {
  if (!isValidPin(newPin)) throw new Error('PIN harus 6 angka');
  if (!(await unlock(oldPin))) return false;
  const plain = await readData();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const k = await deriveKey(newPin, salt, ITERATIONS);
  const meta: VaultMeta = { v: 1, salt: b64(salt), iter: ITERATIONS, check: await seal(k, CHECK_TEXT) };
  const box = plain ? await seal(k, plain) : null;
  localStorage.setItem(VAULT_KEY, JSON.stringify(meta));
  if (box) localStorage.setItem(DATA_KEY, JSON.stringify(box));
  key = k;
  return true;
}

/** Lupa PIN: hapus PIN dan seluruh data (tidak bisa dipulihkan). */
export function resetVault() {
  key = null;
  localStorage.removeItem(VAULT_KEY);
  localStorage.removeItem(DATA_KEY);
  localStorage.removeItem(LEGACY_KEY);
}

export async function readData(): Promise<string | null> {
  if (!key) throw new Error('Aplikasi terkunci');
  const raw = localStorage.getItem(DATA_KEY);
  if (!raw) return null;
  return open(key, JSON.parse(raw));
}

export async function writeData(text: string): Promise<void> {
  if (!key) throw new Error('Aplikasi terkunci');
  localStorage.setItem(DATA_KEY, JSON.stringify(await seal(key, text)));
}

export function removeData() {
  localStorage.removeItem(DATA_KEY);
}
