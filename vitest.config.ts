import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts', 'tests/rls/**/*.test.ts'],
    exclude: ['tests/e2e/**', 'node_modules/**'],
    // Uji RLS butuh Supabase asli (NEXT_PUBLIC_SUPABASE_URL + anon key +
    // SUPABASE_SERVICE_ROLE_KEY). Tanpa env, suite-nya otomatis dilewati.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
})
