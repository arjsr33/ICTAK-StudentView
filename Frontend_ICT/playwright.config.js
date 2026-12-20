import { defineConfig } from '@playwright/test'
import { randomUUID } from 'node:crypto'

process.env.ICTAK_TEST_PASSWORD ||= randomUUID()
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.js',
  workers: 1,
  timeout: 120000,
  use: { baseURL: 'http://127.0.0.1:31901', screenshot: 'only-on-failure', timezoneId: 'Asia/Kolkata' },
  webServer: {
    command: 'node tests/serve.cjs',
    url: 'http://127.0.0.1:31901/api/health',
    timeout: 60000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 8000 },
  },
})
