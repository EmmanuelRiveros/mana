import { defineConfig } from '@playwright/test';

const PORT = 4173;
/** La misma app con un ejercicio de prueba dentro, para lo que aún no usa ninguna lección. */
const FIXTURE_PORT = 4174;
const FIXTURE_CONFIG = 'e2e/fixtures/vite.config.ts';
/** Vacías: las pruebas no dependen de lo que haya en un `.env.local`. */
const env = { VITE_FEEDBACK_URL: '', VITE_FEEDBACK_EMAIL: '' };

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
  webServer: [
    {
      command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
      port: PORT,
      env,
      reuseExistingServer: false,
    },
    {
      command: `npx vite build --config ${FIXTURE_CONFIG} && npx vite preview --config ${FIXTURE_CONFIG} --port ${FIXTURE_PORT} --strictPort`,
      port: FIXTURE_PORT,
      env,
      reuseExistingServer: false,
    },
  ],
});
