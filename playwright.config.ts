import { defineConfig } from '@playwright/test'

/**
 * Smoke test E2E — memakai APIRequestContext (tanpa browser), sehingga
 * cepat dan tidak perlu mengunduh binary browser.
 * Target: halaman publik hidup, proteksi /admin, dan 404 untuk slug tak ada.
 *
 * Jalankan: npm run test:e2e
 * Bila server dev belum berjalan, Playwright menyalakannya otomatis
 * (butuh env Supabase agar halaman bisa dirender).
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:3000',
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: 'npm run dev -- --hostname 127.0.0.1 --port 3000',
        url: 'http://127.0.0.1:3000',
        reuseExistingServer: true,
        timeout: 120_000,
      },
})
