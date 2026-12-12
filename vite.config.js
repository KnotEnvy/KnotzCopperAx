import { defineConfig } from 'vite';
import fs from 'node:fs';

export default defineConfig({
  // film/trailer-v1: own dep cache, so this server (:5191) never rewrites the master server's node_modules/.vite
  // (node_modules is a symlink to the master tree's).
  cacheDir: '.vite-film',
  server: {
    port: 5190,
    strictPort: true,
    host: '127.0.0.1',
    // Many agents edit files concurrently; keep the overlay so errors are visible in captures.
    hmr: { overlay: true },
    // film/trailer-v1: node_modules is a symlink to the master tree's; let Vite serve files from its real path
    // (three's basis transcoder is fetched from there).
    fs: { allow: ['.', fs.realpathSync('node_modules')] },
    watch: { ignored: ['**/progress/**', '**/refs/**', '**/blender/**', '**/public/_bench/**', '**/*.blend', '**/*.blend1'] },
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
});
