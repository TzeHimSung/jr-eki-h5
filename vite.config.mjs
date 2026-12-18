import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['three/addons/loaders/KTX2Loader.js'] },
  // The compat distribution of Rapier contains an inlined WebAssembly binary.
  build: { chunkSizeWarningLimit: 4500 },
})
