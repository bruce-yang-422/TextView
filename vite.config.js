import {readFileSync} from 'node:fs';
import vue from '@vitejs/plugin-vue';
import {defineConfig} from 'vite';

// dist/ is the complete unpacked extension (load it via chrome://extensions → 載入未封裝項目).
// This config builds everything except the injected reader:
//   options.html + src/options/  → dist/options.html, dist/options/*   (後台, Vue 3 + Naive UI)
//   public/manifest.json, assets → copied as-is
//   src/background.js            → copied as-is (service worker, no imports)
// vite.reader.config.js then adds dist/reader.js. `npm run build` runs both.
function copyBackground() {
  return {
    name: 'textview-copy-background',
    buildStart() {
      this.addWatchFile('src/background.js');
    },
    generateBundle() {
      this.emitFile({type: 'asset', fileName: 'background.js', source: readFileSync('src/background.js', 'utf8')});
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [vue(), copyBackground()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // public/assets holds the extension icons, so keep the page's bundles in their own folder.
    assetsDir: 'options',
    target: 'chrome116',
    // Naive UI makes the admin page ~800 kB; it is loaded from disk inside the extension, not over the network.
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {options: 'options.html'}
    }
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js']
  }
});
