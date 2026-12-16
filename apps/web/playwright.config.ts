import { defineConfig, devices } from '@playwright/test'

// e2e checks what a user does and gets, not how it looks. Merges run the
// desktop project; a release also runs phones (the flows only phones have,
// and the landing) and WebKit (the landing and a build and run), where an
// engine or a touch layout could differ, and the few tests tagged @polish,
// which do check how it looks: nothing past the screen's edge, nothing
// moving once shown.
const POLISH = /@polish/
const PHONE = /\/(smoke|landing|player|heap)\.spec\.ts$/
const ACROSS_BROWSERS = /\/(landing|smoke|player)\.spec\.ts$/

// The preview's own port: Vite's default (4173) is what every other Vite
// project on this machine uses too, and a server left running there would
// be reused. The global setup checks that the server answering is this app.
const PORT = 4273
const ORIGIN = `http://localhost:${PORT}`

// End-to-end tests against the production build (vite preview, which sends
// the production headers). The same everywhere, with no switch for CI: a committed .only always fails,
// a test gets no retries, and a pass prints dots while a failure prints in
// full.
export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: 'dot',
  use: {
    baseURL: ORIGIN,
    // no retries, so a failure keeps its trace (show it with playwright show-trace)
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', grepInvert: POLISH, use: { ...devices['Desktop Chrome'] } },
    // looks and stillness, at a release only
    { name: 'polish', grep: POLISH, use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', testMatch: PHONE, use: { ...devices['Pixel 7'] } },
    { name: 'webkit', testMatch: ACROSS_BROWSERS, use: { ...devices['Desktop Safari'] } },
    // Firefox on request (E2E_FIREFOX=1): Playwright's build doesn't start on
    // every macOS ("Could not find profile folder")
    ...(process.env['E2E_FIREFOX']
      ? [{ name: 'firefox', testMatch: ACROSS_BROWSERS, use: { ...devices['Desktop Firefox'] } }]
      : []),
    { name: 'iphone', testMatch: ACROSS_BROWSERS, use: { ...devices['iPhone 15'] } },
  ],
  webServer: {
    command: `pnpm preview --port ${PORT} --strictPort`,
    url: ORIGIN,
    reuseExistingServer: true,
  },
})
