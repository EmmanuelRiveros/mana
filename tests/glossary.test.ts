import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTENT } from '../src/data';
import { LANGUAGES, type Language } from '../src/i18n';
import { annotateText, searchGlossary } from '../src/lib/glossary';
import type { GlossaryEntry } from '../src/types/glossary';

const entry = (id: string, terms: string[], exceptions?: string[]): GlossaryEntry => ({
  id,
  category: 'term',
  title: id,
  terms,
  exceptions,
  shortDef: id,
});
/** Lo subrayado, como "palabra>entrada". */
const marked = (text: string, entries: GlossaryEntry[]) =>
  annotateText(text, entries)
    .filter(({ entryId }) => entryId)
    .map(({ text, entryId }) => `${text}>${entryId}`);

test('subraya solo la primera aparición de cada entrada, aunque cambie la forma', () => {
  const entries = [entry('egipto', ['Egipto', 'egipcios']), entry('jerico', ['Jericó'])];
  assert.deepEqual(marked('De Egipto a Jericó. Egipto, los egipcios y Jericó.', entries), [
    'Egipto>egipto',
    'Jericó>jerico',
  ]);
});

test('solo cuentan las palabras enteras, también junto a letras con acento', () => {
  const entries = [entry('cruz', ['cruz']), entry('mana', ['maná']), entry('arca', ['arca'])];
  assert.deepEqual(marked('cruzaron, cruzó, semana, mana, manás, barca, arcaá, éarca', entries), []);
  assert.deepEqual(marked('áarca, arcá', entries), []);
  assert.deepEqual(marked('«maná», ¿arca? (cruz)', entries), ['maná>mana', 'arca>arca', 'cruz>cruz']);
  assert.deepEqual(marked('Maná MANÁ', entries), []);
});

test('la forma más larga gana, y las excepciones se saltan', () => {
  const entries = [
    entry('noe', ['arca'], ['arca do tesouro']),
    entry('pacto', ['pacto']),
    entry('arca-pacto', ['arca del pacto']),
  ];
  assert.deepEqual(marked('El arca del pacto y el pacto.', entries), [
    'arca del pacto>arca-pacto',
    'pacto>pacto',
  ]);
  assert.deepEqual(marked('junto à arca do tesouro, e a arca', entries), ['arca>noe']);
  assert.deepEqual(marked('junto à arca do tesouro', entries), []);
});

test('sin glosario o sin coincidencias, el texto queda igual', () => {
  assert.deepEqual(annotateText('Hola (a.b)', []), [{ text: 'Hola (a.b)' }]);
  assert.deepEqual(annotateText('Hola', [entry('x', ['a.b'])]), [{ text: 'Hola' }]);
  assert.deepEqual(marked('axb a.b', [entry('x', ['a.b'])]), ['a.b>x']);
});

/**
 * Entradas que solo se ven en «Explorar»: en su lección salen en títulos o tarjetas para ordenar, que no se subrayan.
 * Si un texto nuevo nombra alguna, hay que quitarla de aquí.
 */
const ONLY_IN_EXPLORE: Record<Language, string[]> = {
  es: ['ararat'],
  en: ['ararat'],
  pt: ['ararat', 'samaritano'],
};

for (const language of LANGUAGES) {
  const { units, dailyVerses, glossary } = CONTENT[language];
  /** Los bloques que se subrayan en la app. */
  const blocks = [
    ...units
      .flatMap((unit) => unit.lessons)
      .flatMap((lesson) => [
        lesson.verseText,
        lesson.contextNote,
        ...lesson.exercises.map((e) => e.explanation),
      ]),
    ...dailyVerses.flatMap((verse) => [
      verse.text,
      verse.context,
      ...verse.exercises.map((e) => e.explanation),
    ]),
  ];

  test(`en los textos reales no se pierde ni una letra ni se repite una entrada (${language})`, () => {
    for (const block of blocks) {
      const segments = annotateText(block, glossary);
      assert.equal(segments.map(({ text }) => text).join(''), block);
      const ids = segments.flatMap(({ entryId }) => entryId ?? []);
      assert.equal(new Set(ids).size, ids.length);
    }
  });

  test(`cada entrada se puede tocar en alguna lección, salvo las previstas (${language})`, () => {
    const found = new Set(
      blocks.flatMap((block) => annotateText(block, glossary).map(({ entryId }) => entryId)),
    );
    assert.deepEqual(
      glossary.map(({ id }) => id).filter((id) => !found.has(id)),
      ONLY_IN_EXPLORE[language],
    );
  });
}

test('en portugués, el cofre de las ofrendas del templo no es el arca de Noé', () => {
  const { dailyVerses, glossary } = CONTENT.pt;
  const texts = dailyVerses.flatMap((verse) => verse.exercises.map((exercise) => exercise.explanation));
  const chest = texts.find((text) => text.includes('arca do tesouro'))!;
  assert.deepEqual(marked(chest, glossary), []);
});

test('busca sin importar acentos ni mayúsculas, en el título, el apodo y la descripción', () => {
  const { glossary } = CONTENT.es;
  const ids = (query: string, category: GlossaryEntry['category'] | null = null) =>
    searchGlossary(glossary, query, category).map(({ id }) => id);
  assert.equal(ids('').length, glossary.length);
  assert.equal(ids('   ').length, glossary.length);
  assert.ok(ids('jerico').includes('jerico'));
  assert.ok(ids('JERICÓ').includes('jerico'));
  assert.deepEqual(ids('palmeras'), ['jerico']);
  assert.deepEqual(ids('staurós'), ['cruz']);
  assert.deepEqual(ids('pan cielo'), ['mana']);
  assert.deepEqual(ids('jerico', 'note'), []);
  assert.deepEqual(ids('', 'note'), ['cruz', 'nilo', 'mar-rojo', 'belen', 'meriba', 'etiopia', 'herodes']);
  assert.deepEqual(ids('zzz'), []);
});
