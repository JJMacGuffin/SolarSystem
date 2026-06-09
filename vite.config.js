import { defineConfig } from 'vite'

// base: './' keeps asset paths relative so the built site works behind any
// path (nginx root, sub-folder, file://) without reconfiguration.
export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
