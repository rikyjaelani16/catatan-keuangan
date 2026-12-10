import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { FinanceProvider } from './lib/store';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <FinanceProvider>
      <App />
    </FinanceProvider>
  </React.StrictMode>,
);
