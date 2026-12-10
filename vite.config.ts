import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Di GitHub Pages aplikasi ada di sub-folder (https://user.github.io/nama-repo/),
// jadi base path diambil dari env BASE_PATH (diisi oleh workflow deploy). Default '/'.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Catatan Keuangan',
        short_name: 'Keuangan',
        description: 'Catat pemasukan & pengeluaran, pantau anggaran, dan terima notifikasi WhatsApp.',
        lang: 'id',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#f6f6f3',
        theme_color: '#f6f6f3',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}', '**/inter-latin-wght-normal*.woff2'],
        navigateFallback: `${base}index.html`,
      },
    }),
  ],
});
