import { defineConfig, devices } from '@playwright/test';

const parsedPort = Number(process.env.E2E_PORT ?? 3100);
const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3100;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'tablet',
      use: { ...devices['Desktop Chrome'], viewport: { width: 900, height: 900 } },
    },
    {
      name: 'mobile-web',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    command: `npm run build && npm run start -w @akari/web -- -p ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      // El reloj de la app es real por defecto; el E2E fija una fecha
      // determinista sin depender del día en que se ejecute.
      NEXT_PUBLIC_AKARI_NOW: process.env.NEXT_PUBLIC_AKARI_NOW ?? '2026-11-29T12:00:00',
    },
  },
});
