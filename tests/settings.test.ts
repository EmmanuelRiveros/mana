import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

const storage = new Map<string, string>();
Object.assign(globalThis, {
  window: {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
      removeItem: (key: string) => void storage.delete(key),
    },
  },
});
// Después de preparar `localStorage`: la tienda lo busca al crearse.
const { useSettingsStore } = await import('../src/store/useSettingsStore');
const initial = useSettingsStore.getInitialState();

/** Abre la app con esos ajustes guardados, o sin ninguno. */
async function openWith(saved?: { version: number; state: object }) {
  if (saved) storage.set('mana-settings', JSON.stringify(saved));
  await useSettingsStore.persist.rehydrate();
  return useSettingsStore.getState();
}

beforeEach(() => {
  useSettingsStore.setState(initial, true);
  storage.clear();
});

test('una persona nueva empieza con la lectura automática encendida', async () => {
  assert.equal((await openWith()).autoRead, true);
});

test('quien tenía guardada la lectura automática apagada la conserva apagada', async () => {
  const settings = await openWith({
    version: 2,
    state: { language: 'es', autoRead: false, speechRate: 1.25 },
  });
  assert.equal(settings.autoRead, false);
  assert.equal(settings.speechRate, 1.25);
  // Cambiar otro ajuste no la enciende.
  settings.setRoute('exodus');
  assert.equal(JSON.parse(storage.get('mana-settings')!).state.autoRead, false);
});

test('con ajustes anteriores a la lectura automática, empieza encendida', async () => {
  assert.equal((await openWith({ version: 2, state: { language: 'pt' } })).autoRead, true);
  assert.equal((await openWith({ version: 1, state: { language: 'es', soundOn: false } })).autoRead, true);
});

test('la guía vista se guarda, y unos ajustes anteriores no la dan por vista', async () => {
  const settings = await openWith({ version: 2, state: { language: 'es' } });
  assert.equal(settings.guideSeen, false);
  settings.markGuideSeen();
  assert.equal(JSON.parse(storage.get('mana-settings')!).state.guideSeen, true);
});
