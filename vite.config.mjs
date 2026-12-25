import { defineConfig } from 'vite';
import { copyFileSync } from 'fs';

// app.js and sw.js are classic (non-module) scripts loaded straight from the
// root HTML, so Vite does not bundle them — copy them into dist on build.
const copyRootScripts = () => ({
  name: 'copy-root-scripts',
  apply: 'build',
  closeBundle() {
    for (const f of ['app.js', 'sw.js']) copyFileSync(f, 'dist/' + f);
  }
});

export default defineConfig({
  plugins: [copyRootScripts()],
  server: {
    host: true,
    port: 5173,
    strictPort: true
  },
  preview: {
    host: true,
    port: 4173,
    strictPort: true
  }
});
