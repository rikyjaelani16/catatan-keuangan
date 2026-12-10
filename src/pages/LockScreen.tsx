import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { createPin, resetVault, unlock } from '../lib/vault';
import { PinPad } from '../components/PinPad';

const MAX_TRIES = 5;
const COOLDOWN_S = 30;

export function LockScreen() {
  const { status, setStatus } = useAuth();
  const setup = status === 'setup';
  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [pin, setPin] = useState('');
  const [first, setFirst] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const fail = (text: string) => {
    setMsg(text);
    setError(true);
    setTimeout(() => setError(false), 450);
    setPin('');
  };

  useEffect(() => {
    if (pin.length !== 6 || busy) return;
    (async () => {
      setBusy(true);
      try {
        if (setup && step === 'enter') {
          setFirst(pin);
          setPin('');
          setStep('confirm');
          setMsg('');
        } else if (setup) {
          if (pin !== first) {
            setStep('enter');
            setFirst('');
            fail('PIN tidak sama, ulangi dari awal');
          } else {
            await createPin(pin);
            setStatus('unlocked');
          }
        } else if (await unlock(pin)) {
          setStatus('unlocked');
        } else {
          const n = tries + 1;
          setTries(n);
          if (n >= MAX_TRIES) {
            setTries(0);
            setWait(COOLDOWN_S);
            fail(`Terlalu banyak percobaan. Tunggu ${COOLDOWN_S} detik.`);
          } else fail(`PIN salah. Sisa ${MAX_TRIES - n} percobaan.`);
        }
      } finally {
        setBusy(false);
      }
    })();
  }, [pin]); // eslint-disable-line react-hooks/exhaustive-deps

  const forgot = () => {
    if (!confirm('Lupa PIN? Satu-satunya cara adalah menghapus PIN beserta SEMUA data di perangkat ini. Data tidak bisa dipulihkan kecuali kamu punya file ekspor. Lanjutkan?')) return;
    resetVault();
    setStatus('setup');
    setStep('enter');
    setPin('');
    setMsg('');
  };

  const title = setup ? (step === 'enter' ? 'Buat PIN' : 'Ulangi PIN') : 'Masukkan PIN';
  const sub = setup
    ? step === 'enter'
      ? 'PIN 6 angka untuk membuka aplikasi. Datamu disimpan terenkripsi dengan PIN ini.'
      : 'Masukkan PIN yang sama sekali lagi.'
    : 'Buka Catatan Keuangan';

  return (
    <div className="lock">
      <div className="lock-head">
        <div className="lock-ic"><Lock size={22} strokeWidth={1.8} /></div>
        <h1>{title}</h1>
        <p>{sub}</p>
        <p className="lock-msg" role="alert">{wait > 0 ? `Coba lagi dalam ${wait} detik` : busy && !setup ? 'Memeriksa…' : msg}</p>
      </div>
      <PinPad value={pin} onChange={setPin} disabled={busy || wait > 0} error={error} />
      {!setup && (
        <button type="button" className="link lock-forgot" onClick={forgot}>Lupa PIN?</button>
      )}
    </div>
  );
}
