import {defineConfig} from 'vite';

// The reader is injected with chrome.scripting.executeScript({files}), which runs classic scripts
// only, so bundle src/reader.js and its imports into one IIFE at dist/reader.js.
// executeScript reports the value of the script's last statement; the footer makes that the
// IIFE's default export (true = opened or closed, false = nothing to read, which shows the "!" badge).
// Runs after vite.config.js, so it must not empty dist/ or copy public/ again.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    target: 'chrome116',
    minify: false,
    lib: {
      entry: 'src/reader.js',
      name: 'TextViewResult',
      formats: ['iife'],
      fileName: () => 'reader.js'
    },
    rollupOptions: {
      output: {footer: 'TextViewResult;'}
    }
  }
});
