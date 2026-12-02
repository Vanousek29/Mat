import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// base './' => appka funguje z kořene domény i z podsložky (GitHub Pages /Mat/)
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'engine/stockfish.js', 'engine/stockfish.wasm'],
      manifest: {
        name: 'Mat. – šachy',
        short_name: 'Mat.',
        description: 'Šachy, které fungují i bez internetu. Boti, úlohy, analýza a spousta stylů.',
        lang: 'cs',
        theme_color: '#23262A',
        background_color: '#23262A',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // celý build včetně enginu a fontů se uloží do cache => plný offline režim
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,wasm}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
});
