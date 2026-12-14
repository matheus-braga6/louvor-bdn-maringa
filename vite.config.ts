import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // App instalável (PWA). O service worker guarda o site no aparelho: abre rápido e as
    // ferramentas (Worship Live, Afinador) funcionam sem internet. Os dados (escalas etc.)
    // continuam vindo do Supabase, então precisam de conexão.
    VitePWA({
      // "prompt": a nova versão só entra quando a pessoa clica em "Atualizar"
      // (evita recarregar a página no meio do culto, com o Worship Live tocando).
      registerType: 'prompt',
      includeAssets: ['favicon.png', 'brand/logo-bola-de-neve.png', 'pwa/apple-touch-icon.png'],
      manifest: {
        name: 'Louvor · Bola de Neve Maringá',
        short_name: 'Louvor BDN',
        description: 'Escalas, estúdio, equipes e ferramentas do ministério de louvor.',
        lang: 'pt-BR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#010a16',
        theme_color: '#010a16',
        icons: [
          { src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
          // Maior, para a splash ficar nítida em telas de alta densidade.
          // Fundo dos ícones = background_color: a splash do Android fica lisa, só com a logo.
          { src: '/pwa/icon-1024.png', sizes: '1024x1024', type: 'image/png' },
          {
            src: '/pwa/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          { name: 'Escalas', url: '/' },
          { name: 'Worship Live', url: '/ferramentas/worship-live' },
          { name: 'Afinador', url: '/ferramentas/afinador' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  build: {
    // O chunk principal é basicamente React + Supabase + Router (~175 kB gzip).
    // As telas de admin já são carregadas sob demanda (ver src/router.tsx).
    chunkSizeWarningLimit: 700,
  },
})
