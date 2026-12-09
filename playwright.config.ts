import { defineConfig, devices } from '@playwright/test';

const isCI = process.env['CI'] === 'true';

// E2E testleri production build'e (vite preview) karşı çalışır.
// Container içinde çalıştırılır: docker compose --profile e2e run --rm e2e
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: true,
  retries: isCI ? 1 : 0,
  ...(isCI ? { workers: 1 } : {}),
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    // Testler Türkçe metinleri kontrol eder; varsayılan dil cihaz dilinden gelir.
    locale: 'tr-TR',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
