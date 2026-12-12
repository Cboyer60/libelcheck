import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // vite-ssg : une page HTML par route (/tarifs → tarifs/index.html), lisible par les moteurs sans JavaScript
  ssgOptions: { dirStyle: 'nested', formatting: 'minify' },
})
