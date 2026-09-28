// Build config for tools/perfbench.mjs (perf-1650): production bundle WITHOUT copying public/ (513 MB) — the bench's
// static server serves public/ straight from the source tree. PB_OUT = output dir (absolute).
import { defineConfig } from 'vite';
export default defineConfig({
  publicDir: false,
  logLevel: 'warn',
  build: { target: 'es2022', chunkSizeWarningLimit: 8000, outDir: process.env.PB_OUT || 'progress/tmp/perf/bench/dist', emptyOutDir: true, minify: process.env.PB_MINIFY !== '0', reportCompressedSize: false },
});
