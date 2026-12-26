import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkContent, checkTranslation } from '../scripts/content-rules';
import type { Language } from '../src/i18n';

const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const bible = read('../sources/vbl.json');

function errorsAfter(change: (units: any, daily: any) => void): string {
  const units = read('../src/data/units.json');
  const daily = read('../src/data/dailyVerses.json');
  change(units, daily);
  return checkContent(units, daily, bible, 'es').join('\n');
}

const readContent = (language: Language, folder: string) => ({
  language,
  routes: read(`${folder}/routes.json`),
  units: read(`${folder}/units.json`),
  dailyVerses: read(`${folder}/dailyVerses.json`),
  achievements: read(`${folder}/achievements.json`),
});
const spanish = readContent('es', '../src/data');

test('el contenido actual no tiene errores en ningún idioma', () => {
  assert.deepEqual(checkContent(spanish.units, spanish.dailyVerses, bible, 'es'), []);
  for (const [language, source] of [
    ['en', 'bsb'],
    ['pt', 'blivre'],
  ] as const) {
    const content = readContent(language, `../src/data/${language}`);
    const itsBible = read(`../sources/${source}.json`);
    assert.deepEqual(checkContent(content.units, content.dailyVerses, itsBible, language), []);
    assert.deepEqual(checkTranslation(spanish, content), []);
  }
});

test('detecta una traducción que no encaja con el español', () => {
  const errorsWith = (change: (english: any) => void) => {
    const english = readContent('en', '../src/data/en');
    change(english);
    return checkTranslation(spanish, english).join('\n');
  };
  assert.match(
    errorsWith((en) => en.dailyVerses.reverse()),
    /no van en el mismo orden/,
  );
  assert.match(
    errorsWith((en) => en.units[2].lessons.pop()),
    /no son los mismos/,
  );
  assert.match(
    errorsWith((en) => (en.units[2].lessons[1].xpReward = 50)),
    /u1-l2: no coincide/,
  );
  assert.match(
    errorsWith((en) => (en.dailyVerses[0].reference = 'Psalm 23:2')),
    /dv-salmo-23-1: no/,
  );
  assert.match(
    errorsWith((en) => (en.dailyVerses[0].reference = 'Proverbs 23:1')),
    /dv-salmo-23-1: no/,
  );
  assert.match(
    errorsWith((en) => (en.units[2].lessons[0].exercises[0].correctIndex = 1)),
    /u1-l1-e1: no coincide/,
  );
  assert.match(
    errorsWith((en) => (en.units[2].lessons[0].exercises[0].reference = 'Exodus 3:2')),
    /u1-l1-e1: no coincide/,
  );
  assert.match(
    errorsWith((en) => (en.achievements[0].rule.goal = 2)),
    /first-lesson: no coincide/,
  );
});

// u[2] es «El Éxodo y la Libertad».
const cases: [string, Parameters<typeof errorsAfter>[0], RegExp][] = [
  ['un versículo alterado', (u) => (u[2].lessons[0].verseText += ' x'), /no coincide con Éxodo 3:12/],
  ['un libro en otro idioma', (_, d) => (d[0].reference = 'Psalm 23:1'), /no existe la referencia/],
  ['una referencia inexistente', (_, d) => (d[0].reference = 'Salmo 23:99'), /no existe la referencia/],
  [
    'una cita inventada',
    (u) => (u[2].lessons[0].exercises[0].explanation = 'Dijo “hola”.'),
    /“hola” no está/,
  ],
  [
    'una respuesta fuera de las opciones',
    (u) => (u[2].lessons[0].exercises[1].options = ['a', 'b']),
    /no está en las opciones/,
  ],
  ['un tipo desconocido', (u) => (u[2].lessons[0].exercises[0].type = 'otro'), /no existe el tipo/],
  ['un id repetido', (_, d) => (d[1].id = d[0].id), /id está repetido/],
  ['un versículo del día repetido', (_, d) => (d[1].reference = d[0].reference), /versículo repetido/],
  ['fichas que no encajan', (u) => u[2].lessons[0].exercises[3].words.push('de'), /fichas no son/],
  [
    'un índice fuera de rango',
    (u) => (u[2].lessons[0].exercises[0].correctIndex = 9),
    /no señala ninguna opción/,
  ],
  [
    'una cronología incompleta',
    (u) => u[2].lessons[1].exercises[3].correctOrderIds.pop(),
    /los mismos sucesos/,
  ],
  ['un campo mal escrito', (u) => (u[2].lessons[0].exercises[3].prefiled = [1]), /sobran campos: prefiled/],
  ['un tema de color inexistente', (u) => (u[2].colorTheme = 'azul'), /no existe el tema/],
];
for (const [name, change, expected] of cases) {
  test(`detecta ${name}`, () => assert.match(errorsAfter(change), expected));
}
