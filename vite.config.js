import { defineConfig } from 'vite';
import fs from 'node:fs';

// film/trailer-v1: a film worktree (e.g. ../KCA_film) symlinks node_modules to the main tree's. Only there does the
// config take its own dep cache (so its server never rewrites the main server's node_modules/.vite) and allow serving
// from the symlink's real path (three's basis transcoder is fetched from there). In the main tree node_modules is a
// real directory, so the :5190 server, npm test and builds keep Vite's defaults.
let nmReal = null;
try { if (fs.lstatSync('node_modules').isSymbolicLink()) nmReal = fs.realpathSync('node_modules'); } catch { /* no node_modules */ }

export default defineConfig({
  ...(nmReal ? { cacheDir: '.vite-film' } : {}),
  server: {
    port: 5190,
    strictPort: true,
    host: '127.0.0.1',
    // Many agents edit files concurrently; keep the overlay so errors are visible in captures.
    hmr: { overlay: true },
    ...(nmReal ? { fs: { allow: ['.', nmReal] } } : {}),
    watch: { ignored: ['**/progress/**', '**/refs/**', '**/blender/**', '**/public/_bench/**', '**/*.blend', '**/*.blend1'] },
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
});
