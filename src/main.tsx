import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { FinanceProvider } from './lib/store';
import { AuthProvider, useAuth } from './lib/auth';
import { ToastProvider } from './lib/toast';
import { LockScreen } from './pages/LockScreen';
import '@fontsource-variable/inter';
import './styles.css';

function Gate() {
  const { status } = useAuth();
  if (status !== 'unlocked') return <LockScreen />;
  return (
    <FinanceProvider>
      <App />
    </FinanceProvider>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ToastProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ToastProvider>
  </React.StrictMode>,
);
