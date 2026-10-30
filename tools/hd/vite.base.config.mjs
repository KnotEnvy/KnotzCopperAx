// HD r34 lowproof: a second dev server (:5191) that serves a BASE checkout (git worktree of the base commit) with its own
// public/ — so base captures and the base asset ledger see the base's exact files. Started/stopped by
// tools/hd/lowproof.mjs (by PID). Env: HD_BASE_ROOT (the worktree), HD_BASE_PORT (default 5191).
// Its own cacheDir (never the :5190 server's node_modules/.vite), no HMR, no file watching.
import { defineConfig } from 'vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const WT = path.resolve(process.env.HD_BASE_ROOT || '');
export default defineConfig({
  root: WT,
  cacheDir: path.join(WT, '.vite-hd-base'),
  logLevel: 'warn',
  server: {
    port: Number(process.env.HD_BASE_PORT || 5191), strictPort: true, host: '127.0.0.1',
    hmr: false, watch: { ignored: ['**/*'] },
    fs: { allow: [WT, path.join(ROOT, 'node_modules')] },
  },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
});
