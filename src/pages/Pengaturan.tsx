import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Download, KeyRound, Lock, Send, Tags, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { changePin, isValidPin } from '../lib/vault';
import { useFinance } from '../lib/store';
import { useToast } from '../lib/toast';
import { isValidTime, todayISO } from '../lib/format';
import { sendSummaryNow, sendTest } from '../lib/wa';
import { go } from '../lib/router';
import { Card, Field, SectionTitle, Toggle } from '../components/ui';
import type { AppData, WaSettings } from '../lib/types';

export function Pengaturan() {
  const { data, updateWa, importData, resetAll, waStatus } = useFinance();
  const toast = useToast();
  const { lock } = useAuth();
  const [pinForm, setPinForm] = useState<{ old: string; next: string } | null>(null);

  const submitPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinForm) return;
    if (!isValidPin(pinForm.next)) return toast('PIN baru harus 6 angka', 'error');
    setBusy(true);
    try {
      if (await changePin(pinForm.old, pinForm.next)) {
        setPinForm(null);
        toast('PIN berhasil diganti');
      } else toast('PIN lama salah', 'error');
    } finally {
      setBusy(false);
    }
  };
  const [form, setForm] = useState<WaSettings>(data.wa);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => setForm(data.wa), [data.wa]);

  const set = <K extends keyof WaSettings>(k: K, v: WaSettings[K]) => setForm((f) => ({ ...f, [k]: v }));
  const cleanPhone = (p: string) => p.replace(/[\s-]/g, '');

  const validate = (needServer = form.enabled): string | null => {
    if (needServer && !/^(\+?62|0)8\d{7,12}$/.test(cleanPhone(form.phone))) return 'Nomor WhatsApp tidak valid. Contoh: 081234567890';
    if (needServer && !/^https?:\/\//.test(form.serverUrl)) return 'URL server harus diawali http:// atau https://';
    if (!isValidTime(form.dailyReminderTime) || !isValidTime(form.dailySummaryTime)) return 'Format jam tidak valid.';
    return null;
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) return toast(err, 'error');
    updateWa({ ...form, phone: cleanPhone(form.phone) });
    toast('Pengaturan disimpan');
  };

  const run = async (fn: () => Promise<unknown>, okMsg: string) => {
    const err = validate(true);
    if (err) return toast(err, 'error');
    setBusy(true);
    try {
      await fn();
      toast(okMsg);
    } catch (e: any) {
      toast(`Gagal: ${e?.message ?? e}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ ...data, wa: { ...data.wa, apiKey: '' } }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `catatan-keuangan-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importFile = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as AppData;
      if (!Array.isArray(parsed.transactions) || !Array.isArray(parsed.categories)) throw new Error('Format file tidak dikenali');
      if (!confirm(`${parsed.transactions.length} transaksi akan menggantikan data sekarang. Lanjutkan?`)) return;
      importData({ ...parsed, wa: { ...data.wa, ...parsed.wa, apiKey: data.wa.apiKey } });
      toast('Data berhasil diimpor.');
    } catch (e: any) {
      toast(`Gagal impor: ${e?.message ?? 'file tidak valid'}`, 'error');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const testForm = { ...form, phone: cleanPhone(form.phone), enabled: true };

  return (
    <>
      <Card>
        <form onSubmit={save}>
          <SectionTitle>Notifikasi WhatsApp</SectionTitle>
          <Toggle label="Aktifkan notifikasi WA" checked={form.enabled} onChange={(v) => set('enabled', v)} />
          <Field label="Nomor WhatsApp tujuan" type="tel" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="081234567890" />
          <Field
            label="URL server notifikasi"
            type="url"
            autoCapitalize="none"
            value={form.serverUrl}
            onChange={(e) => set('serverUrl', e.target.value.trim())}
            placeholder="https://wa-server-kamu.com"
            hint="Alamat backend di folder server/. Token WhatsApp disimpan di server, bukan di aplikasi."
          />
          <Field label="API key aplikasi" type="password" autoComplete="off" value={form.apiKey} onChange={(e) => set('apiKey', e.target.value.trim())} placeholder="sama dengan APP_API_KEY di server" />

          <div className="group-label">Kirim pesan saat</div>
          <Toggle label="Setiap transaksi baru dicatat" checked={form.notifyEachTransaction} onChange={(v) => set('notifyEachTransaction', v)} />
          <Toggle label="Anggaran mencapai 80% / 100%" checked={form.budgetAlert} onChange={(v) => set('budgetAlert', v)} />

          <div className="group-label">Terjadwal (dikirim oleh server)</div>
          <Toggle label="Pengingat harian mencatat" checked={form.dailyReminder} onChange={(v) => set('dailyReminder', v)} />
          {form.dailyReminder && <Field label="Jam pengingat" type="time" value={form.dailyReminderTime} onChange={(e) => set('dailyReminderTime', e.target.value)} />}
          <Toggle label="Ringkasan harian" checked={form.dailySummary} onChange={(v) => set('dailySummary', v)} />
          {form.dailySummary && <Field label="Jam ringkasan" type="time" value={form.dailySummaryTime} onChange={(e) => set('dailySummaryTime', e.target.value)} />}
          <Toggle label="Laporan bulanan (tgl 1, 08:00)" checked={form.monthlySummary} onChange={(v) => set('monthlySummary', v)} />

          {waStatus && <p className="small" style={{ color: 'var(--expense)' }}>{waStatus}</p>}

          <button className="btn mt" type="submit">Simpan pengaturan</button>
          <div className="btn-row">
            <button type="button" className="btn secondary" disabled={busy} onClick={() => run(() => sendTest(testForm), 'Pesan tes dikirim. Cek WhatsApp kamu.')}>
              <Send size={15} /> Kirim tes
            </button>
            <button type="button" className="btn secondary" disabled={busy} onClick={() => run(() => sendSummaryNow({ ...data, wa: testForm }, 'harian'), 'Ringkasan dikirim ke WhatsApp.')}>
              Kirim ringkasan
            </button>
          </div>
        </form>
      </Card>

      <div className="section-label">Keamanan</div>
      <div className="card flush">
        <button className="menu-row" onClick={() => setPinForm(pinForm ? null : { old: '', next: '' })}>
          <KeyRound size={18} className="ic" /><span className="t">Ganti PIN</span><ChevronRight size={18} color="var(--muted)" style={{ transform: pinForm ? 'rotate(90deg)' : undefined, transition: 'transform .2s' }} />
        </button>
        {pinForm && (
          <form onSubmit={submitPin} style={{ padding: '4px 0 16px' }}>
            <Field label="PIN lama" type="password" inputMode="numeric" maxLength={6} autoComplete="current-password" value={pinForm.old} onChange={(e) => setPinForm({ ...pinForm, old: e.target.value.replace(/\D/g, '') })} />
            <Field label="PIN baru (6 angka)" type="password" inputMode="numeric" maxLength={6} autoComplete="new-password" value={pinForm.next} onChange={(e) => setPinForm({ ...pinForm, next: e.target.value.replace(/\D/g, '') })} />
            <button className="btn" type="submit" disabled={busy}>Simpan PIN baru</button>
          </form>
        )}
        <button className="menu-row" onClick={lock}>
          <Lock size={18} className="ic" /><span className="t">Kunci sekarang</span>
        </button>
      </div>
      <p className="small" style={{ margin: '0 4px' }}>Aplikasi terkunci otomatis setelah 5 menit tidak dibuka.</p>

      <div className="section-label">Data</div>
      <div className="card flush">
        <button className="menu-row" onClick={() => go('/kategori')}>
          <Tags size={18} className="ic" /><span className="t">Kelola kategori</span><ChevronRight size={18} color="var(--muted)" />
        </button>
        <button className="menu-row" onClick={exportData}>
          <Download size={18} className="ic" /><span className="t">Ekspor data (JSON)</span>
        </button>
        <button className="menu-row" onClick={() => fileRef.current?.click()}>
          <Upload size={18} className="ic" /><span className="t">Impor data</span>
        </button>
        <button
          className="menu-row danger"
          onClick={() => confirm('Hapus semua transaksi, kategori buatan, dan anggaran? Pengaturan WA tetap.') && resetAll()}
        >
          <Trash2 size={18} className="ic" /><span className="t">Hapus semua data</span>
        </button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
      <p className="small" style={{ margin: '0 4px' }}>Data tersimpan di browser perangkat ini. Ekspor secara berkala sebagai cadangan.</p>
    </>
  );
}
