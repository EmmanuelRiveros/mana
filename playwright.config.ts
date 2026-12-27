import { defineConfig } from '@playwright/test';

const PORT = 4173;

/** Usa el Chrome instalado y prueba la versión compilada, en los tamaños de pantalla más distintos. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 90_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome',
    locale: 'es-MX',
    timezoneId: 'America/Hermosillo',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'movil-chico', use: { viewport: { width: 320, height: 568 }, hasTouch: true } },
    { name: 'movil', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'movil-horizontal', use: { viewport: { width: 667, height: 375 }, hasTouch: true } },
    { name: 'escritorio', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    // Vacías: las pruebas no dependen de lo que haya en un `.env.local`.
    env: { VITE_FEEDBACK_URL: '', VITE_FEEDBACK_EMAIL: '' },
    reuseExistingServer: false,
  },
});
