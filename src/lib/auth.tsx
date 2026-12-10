import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { hasPin, lock as lockVault } from './vault';

type Status = 'setup' | 'locked' | 'unlocked';
interface Auth {
  status: Status;
  setStatus: (s: Status) => void;
  lock: () => void;
}

const Ctx = createContext<Auth | null>(null);
const AUTO_LOCK_MS = 5 * 60 * 1000; // kunci otomatis setelah 5 menit di latar belakang

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>(() => (hasPin() ? 'locked' : 'setup'));
  const hiddenAt = useRef<number | null>(null);

  const lock = useCallback(() => {
    lockVault();
    setStatus(hasPin() ? 'locked' : 'setup');
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now();
      else if (hiddenAt.current && Date.now() - hiddenAt.current > AUTO_LOCK_MS) lock();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [lock]);

  return <Ctx.Provider value={{ status, setStatus, lock }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth di luar AuthProvider');
  return c;
}
