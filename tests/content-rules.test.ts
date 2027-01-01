import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  checkArtworks,
  checkContent,
  checkGlossary,
  checkMap,
  checkTranslation,
} from '../scripts/content-rules';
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
  artworkTexts: read(`${folder}/artworkTexts.json`),
  glossary: read(`${folder}/glossary.json`),
});
const spanish = readContent('es', '../src/data');

test('el contenido actual no tiene errores en ningún idioma', () => {
  assert.deepEqual(checkContent(spanish.units, spanish.dailyVerses, bible, 'es'), []);
  assert.deepEqual(checkGlossary(spanish.glossary, spanish.units, bible, 'es'), []);
  for (const [language, source] of [
    ['en', 'bsb'],
    ['pt', 'blivre'],
  ] as const) {
    const content = readContent(language, `../src/data/${language}`);
    const itsBible = read(`../sources/${source}.json`);
    assert.deepEqual(checkContent(content.units, content.dailyVerses, itsBible, language), []);
    assert.deepEqual(checkGlossary(content.glossary, content.units, itsBible, language), []);
    assert.deepEqual(checkTranslation(spanish, content), []);
  }
});

const artFiles = readdirSync(new URL('../public/art', import.meta.url));

const map = read('../src/data/map.json');
const waters = read('../src/data/mapWaters.json');

test('el mapa es correcto en los 3 idiomas', () => {
  for (const folder of ['../src/data', '../src/data/en', '../src/data/pt'])
    assert.deepEqual(checkMap(read(`${folder}/glossary.json`), map, waters), []);
});

test('detecta un lugar o una ruta que no encajan en el mapa', () => {
  const errorsWith = (change: (glossary: any, waters: any) => void) => {
    const data = structuredClone({ glossary: spanish.glossary, waters });
    change(data.glossary, data.waters);
    return checkMap(data.glossary, map, data.waters).join('\n');
  };
  // g[0] es Jericó. El maná no es un lugar.
  const mana = (g: any) => g.find((entry: any) => entry.id === 'mana');
  const cases: [(glossary: any, waters: any) => void, RegExp][] = [
    [(g) => delete g[0].coords, /jerico: «coords» debe tener/],
    [(g) => (g[0].coords.lat = 131), /jerico: «coords» debe tener/],
    [(g) => (g[0].coords.lon = '35'), /jerico: «coords» debe tener/],
    [(g) => (g[0].coords = { lat: 35.4, lon: 31.9 }), /jerico: sus coordenadas quedan fuera/],
    [(g) => (g[0].mapRegion = 'otro'), /jerico: no existe el mapa «otro»/],
    [(g) => (mana(g).coords = g[0].coords), /mana: solo los lugares/],
    [(g) => (g[0].routeRef.placeId = 'jope'), /jerico: «routeRef» no lleva a otro lugar/],
    [(g) => (g[0].routeRef.placeId = 'jerico'), /jerico: «routeRef» no lleva a otro lugar/],
    [(g) => (g[0].routeRef.placeId = 'mana'), /jerico: «routeRef» no lleva a otro lugar/],
    [(g) => (g[0].routeRef.placeId = 'egipto'), /jerico: «egipto» está en otro mapa/],
    [(g) => (g[0].routeRef.distanceKm = 5), /jerico: 5 km no encaja/],
    [(g) => (g[0].routeRef.note = ''), /jerico: falta la nota/],
    [(g) => (g[0].routeRef.elevation.to = -250), /jerico: las alturas/],
    [(_, w) => delete w[0].names.pt, /mapWaters mediterranean: falta su nombre en «pt»/],
    [(_, w) => (w[0].coords.lat = 50), /mapWaters mediterranean: queda fuera/],
  ];
  for (const [change, expected] of cases) assert.match(errorsWith(change), expected);
});

test('los cuadros están completos en los 3 idiomas', () => {
  const artworks = read('../src/data/artworks.json');
  for (const [language, folder] of [
    ['es', '../src/data'],
    ['en', '../src/data/en'],
    ['pt', '../src/data/pt'],
  ] as const) {
    const { artworkTexts, units, dailyVerses } = readContent(language, folder);
    assert.deepEqual(checkArtworks(artworks, artworkTexts, units, dailyVerses, artFiles), []);
  }
});

test('detecta un cuadro que falta, sin textos, sin licencia o mal colocado', () => {
  const errorsWith = (change: (data: any) => void) => {
    const { artworkTexts: texts, units, dailyVerses: daily } = readContent('es', '../src/data');
    const data = { artworks: read('../src/data/artworks.json'), texts, units, daily, files: [...artFiles] };
    change(data);
    return checkArtworks(data.artworks, data.texts, data.units, data.daily, data.files).join('\n');
  };
  // units[0].lessons[3].exercises[2] es g1-l3-e3, con «paloma»; units[3].lessons[0] es u2-l1, con «mana».
  const cases: [(data: any) => void, RegExp][] = [
    [(d) => (d.units[0].lessons[3].exercises[2].artworkId = 'otro'), /g1-l3-e3: no existe el cuadro «otro»/],
    [(d) => delete d.units[0].lessons[3].exercises[2].artworkId, /g1-l3-e3: no existe el cuadro/],
    [(d) => (d.units[0].lessons[3].exercises[2].artworkPlacement = 'intro'), /debe ser «after_answer»/],
    [(d) => delete d.units[3].lessons[0].artworkPlacement, /u2-l1: artworkPlacement debe ser «intro»/],
    [(d) => (d.daily[0].exercises[0].artworkId = 'otro'), /no existe el cuadro «otro»/],
    [(d) => d.files.splice(d.files.indexOf('paloma.webp'), 1), /paloma: no existe public\/art\/paloma.webp/],
    [(d) => d.files.push('suelta.webp'), /suelta.webp: no está en artworks.json/],
    [(d) => (d.artworks[0].thumbnailSrc = '/art/otra.webp'), /paloma: thumbnailSrc debe ser/],
    [
      (d) => (d.artworks[0].thumbnailSrc = '/art/paloma-mini.webp'),
      /no existe public\/art\/paloma-mini.webp/,
    ],
    [(d) => (d.texts[0].artist = ' '), /paloma: el autor está vacío/],
    [(d) => (d.artworks[0].src = '/art/otra.webp'), /paloma: src debe ser/],
    [(d) => (d.artworks[0].license = 'cc-by-nc'), /paloma: no se admite la licencia/],
    [(d) => (d.artworks[0].sourceUrl = ''), /paloma: sourceUrl/],
    [(d) => (d.artworks[0].artist = ' '), /paloma: falta el texto de «artist»/],
    [(d) => (d.artworks[0].width = 0), /paloma: width y height/],
    [(d) => d.artworks.push(d.artworks[0]), /artworks: hay ids repetidos/],
    [(d) => delete d.texts[0].alt, /paloma: falta el texto de «alt»/],
    [(d) => (d.texts[0].scene = ' '), /paloma: falta el texto de «scene»/],
    [(d) => d.texts.pop(), /artworkTexts: los ids no son/],
  ];
  for (const [change, expected] of cases) assert.match(errorsWith(change), expected);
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
    errorsWith((en) => (en.units[2].lessons[3].xpReward = 50)),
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
    errorsWith((en) => (en.units[2].lessons[1].exercises[0].correctIndex = 1)),
    /u1-l1-e1: no coincide/,
  );
  assert.match(
    errorsWith((en) => (en.units[2].lessons[1].exercises[0].reference = 'Exodus 3:2')),
    /u1-l1-e1: no coincide/,
  );
  assert.match(
    errorsWith((en) => delete en.units[0].lessons[3].exercises[2].artworkId),
    /g1-l3-e3: no coincide/,
  );
  assert.match(
    errorsWith((en) => (en.units[3].lessons[0].artworkId = 'paloma')),
    /u2-l1: no coincide/,
  );
  assert.match(
    errorsWith((en) => delete en.artworkTexts[0].note),
    /paloma: no coincide/,
  );
  assert.match(
    errorsWith((en) => (en.achievements[0].rule.goal = 2)),
    /first-lesson: no coincide/,
  );
  assert.match(
    errorsWith((en) => en.glossary.pop()),
    /no son los mismos/,
  );
  assert.match(
    errorsWith((en) => (en.glossary[0].category = 'term')),
    /jerico: no coincide/,
  );
  assert.match(
    errorsWith((en) => delete en.glossary[0].locationNote),
    /jerico: no coincide/,
  );
  assert.match(
    errorsWith((en) => (en.glossary[0].keyMoments[1].reference = 'Joshua 6:21')),
    /jerico: no coincide/,
  );
  assert.match(
    errorsWith((en) => en.glossary[0].relatedLessons.pop()),
    /jerico: no coincide/,
  );
  for (const change of [
    (en: any) => (en.glossary[0].coords.lat += 0.1),
    (en: any) => (en.glossary[0].mapRegion = 'near_east'),
    (en: any) => (en.glossary[0].routeRef.distanceKm = 17),
    (en: any) => (en.glossary[0].routeRef.elevation.from = -820),
  ])
    assert.match(errorsWith(change), /jerico: no coincide/);
});

test('detecta una entrada del glosario incompleta o que no encaja', () => {
  const errorsWith = (change: (glossary: any) => void) => {
    const glossary = structuredClone(spanish.glossary);
    change(glossary);
    return checkGlossary(glossary, spanish.units, bible, 'es').join('\n');
  };
  const cases: [(glossary: any) => void, RegExp][] = [
    [(g) => (g[1].id = g[0].id), /hay ids repetidos/],
    [(g) => (g[0].category = 'otra'), /jerico: no existe la categoría «otra»/],
    [(g) => delete g[0].shortDef, /jerico: falta el texto de «shortDef»/],
    [(g) => (g[0].etymology = ' '), /jerico: el texto de «etymology» está vacío/],
    [(g) => (g[0].etimology = 'x'), /jerico: sobran campos: etimology/],
    [(g) => (g[0].terms = []), /jerico: hace falta al menos una forma/],
    [(g) => (g[0].terms = ['Jericó'.normalize('NFD')]), /está mal escrito/],
    [(g) => g[1].terms.push('Jericó'), /«Jericó» está repetido/],
    [(g) => (g[0].exceptions = ['otra cosa']), /«otra cosa» no contiene ninguna/],
    [(g) => (g[0].keyMoments[0].reference = 'Josué 99:1'), /no existe la referencia «Josué 99:1»/],
    [(g) => (g[0].relatedLessons = ['x9-l9']), /jerico: no existe la lección «x9-l9»/],
    [(g) => (g[0].relatedLessons = ['g1-l1']), /jerico: no aparece en la lección «g1-l1»/],
  ];
  for (const [change, expected] of cases) assert.match(errorsWith(change), expected);
});

// u[2] es «El Éxodo y la Libertad». Su lección 1 es la de la zarza y la 3, la de la Pascua.
const cases: [string, Parameters<typeof errorsAfter>[0], RegExp][] = [
  ['un versículo alterado', (u) => (u[2].lessons[1].verseText += ' x'), /no coincide con Éxodo 3:12/],
  ['un libro en otro idioma', (_, d) => (d[0].reference = 'Psalm 23:1'), /no existe la referencia/],
  ['una referencia inexistente', (_, d) => (d[0].reference = 'Salmo 23:99'), /no existe la referencia/],
  [
    'una cita inventada',
    (u) => (u[2].lessons[1].exercises[0].explanation = 'Dijo “hola”.'),
    /“hola” no está/,
  ],
  [
    'una respuesta fuera de las opciones',
    (u) => (u[2].lessons[1].exercises[1].options = ['a', 'b']),
    /no está en las opciones/,
  ],
  ['un tipo desconocido', (u) => (u[2].lessons[1].exercises[0].type = 'otro'), /no existe el tipo/],
  ['un id repetido', (_, d) => (d[1].id = d[0].id), /id está repetido/],
  ['un versículo del día repetido', (_, d) => (d[1].reference = d[0].reference), /versículo repetido/],
  ['fichas que no encajan', (u) => u[2].lessons[1].exercises[3].words.push('de'), /fichas no son/],
  [
    'un índice fuera de rango',
    (u) => (u[2].lessons[1].exercises[0].correctIndex = 9),
    /no señala ninguna opción/,
  ],
  [
    'una cronología incompleta',
    (u) => u[2].lessons[3].exercises[3].correctOrderIds.pop(),
    /los mismos sucesos/,
  ],
  ['un campo mal escrito', (u) => (u[2].lessons[1].exercises[3].prefiled = [1]), /sobran campos: prefiled/],
  ['un tema de color inexistente', (u) => (u[2].colorTheme = 'azul'), /no existe el tema/],
];
for (const [name, change, expected] of cases) {
  test(`detecta ${name}`, () => assert.match(errorsAfter(change), expected));
}
