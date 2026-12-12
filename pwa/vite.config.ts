import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Chemins relatifs : le même build marche sur GitHub Pages (sous-dossier) comme à la racine d'un domaine.
  base: './',
  server: { port: 5180, strictPort: true },
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'libelcheck-icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'LibelCheck',
        short_name: 'LibelCheck',
        description: 'Chaîne de preuve photo certifiée entre acheteur et vendeur',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0B192C',
        theme_color: '#0B192C',
        icons: [
          // Icônes de la charte (charte/favicons_pwa), déclarées comme dans charte/integration/manifest.webmanifest.
          { src: 'icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: 'icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          { src: 'libelcheck-icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
    }),
  ],
})
