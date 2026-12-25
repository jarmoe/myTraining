import { defineConfig, devices } from '@playwright/test'

const { defaultBrowserType: _, ...iPhone } = devices['iPhone 14']
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:4173',
    ...iPhone,
    locale: 'nb-NO',
    timezoneId: 'Europe/Oslo',
    // Set BROWSER=webkit to test with the engine Safari uses.
    browserName: process.env.BROWSER === 'webkit' ? 'webkit' : 'chromium',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
})
