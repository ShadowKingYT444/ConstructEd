import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:5187',
    launchOptions: existsSync('/usr/bin/google-chrome')
      ? { executablePath: '/usr/bin/google-chrome' }
      : {},
    viewport: { width: 1366, height: 820 },
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 5187 --strictPort',
    url: 'http://127.0.0.1:5187',
    reuseExistingServer: false,
  },
  timeout: 12000,
  workers: 2,
})
