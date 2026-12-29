/** Compila la app con el ejercicio de prueba dentro, en su propia carpeta. Solo la usa Playwright. */
import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig, type Plugin } from 'vite';
import type { Language } from '../../src/i18n';
import base from '../../vite.config';
import { withMatchPairs } from './matchPairs';

const addMatchPairs: Plugin = {
  name: 'mana-match-pairs-fixture',
  enforce: 'pre',
  transform(code, id) {
    const file = /\/src\/data\/(?:(en|pt)\/)?units\.json$/.exec(id.replaceAll('\\', '/'));
    if (!file) return null;
    const language = (file[1] ?? 'es') as Language;
    return { code: JSON.stringify(withMatchPairs(JSON.parse(code), language)), map: null };
  },
};

export default mergeConfig(
  base,
  defineConfig({
    root: fileURLToPath(new URL('../..', import.meta.url)),
    plugins: [addMatchPairs],
    build: { outDir: 'e2e/fixtures/dist', emptyOutDir: true },
  }),
);
