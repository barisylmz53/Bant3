/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Docker Desktop + Windows bind mount (C:\...) dosya olaylarını container'a
// iletemeyebilir. O durumda .env içinde DEV_WATCH_POLLING=true yapılır.
const usePolling = process.env['DEV_WATCH_POLLING'] === 'true';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    watch: usePolling ? { usePolling: true, interval: 300 } : {},
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
    // Geçici paylaşım linki (compose "share" profili, ADR-0013) bu alan adından gelir.
    allowedHosts: ['.trycloudflare.com'],
  },
  build: {
    target: 'es2023',
    sourcemap: true,
    // Three.js ile tek paket ~830 kB (gzip ~230 kB); telefon için kabul edilebilir (ADR-0017).
    chunkSizeWarningLimit: 1000,
  },
  test: {
    environment: 'node',
    // CALIBRATE=1 yalnızca kalibrasyon raporunu çalıştırır (npm run calibrate).
    include:
      process.env['CALIBRATE'] === '1'
        ? ['tests/calibration/**/*.test.ts']
        : ['src/**/*.test.ts', 'tests/unit/**/*.test.ts', 'tests/integration/**/*.test.ts'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
    // Yanlışlıkla bırakılan .only CI'da başarısız olur.
    allowOnly: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/main.tsx'],
      reportsDirectory: 'coverage',
    },
  },
});
