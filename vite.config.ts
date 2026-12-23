import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'logo-dakota.svg'],
      manifest: {
        name: 'Dakota Registro de Obras',
        short_name: 'Dakota Obras',
        description: 'Bitácora de prescripciones de obra para comerciales de Dakota',
        theme_color: '#1b293d',
        background_color: '#1b293d',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Las llamadas a Supabase (auth + datos) NO deben pasar por el service worker en absoluto:
        // ni para cachearlas (la clave de Workbox es solo la URL, sin distinguir el header Authorization —
        // puede servir datos de otro token/sesión, p. ej. tras un logout+login rápido sin recargar) ni
        // para nada más — se comprobó que interceptarlas (incluso con NetworkOnly, sin caché real) ya
        // bastaba para que un logout+login en la misma pestaña dejara la sesión en un estado inconsistente.
        runtimeCaching: [],
      },
    }),
  ],
})
