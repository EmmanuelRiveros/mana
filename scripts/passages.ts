/** Los pasajes que citan las lecciones: qué se extrae de cada Biblia y qué debe cumplir. */
import type { Language } from '../src/i18n';
import { getPassageId, parseReference } from '../src/lib/reference';
import type { DailyVerse, Unit } from '../src/types/lesson';
import type { Passage } from '../src/types/passage';

/** Los versículos de `sources/`. Ej. la clave "EXO 14:14". */
export type Bible = Record<string, string>;

/** Los versículos que se destacan en cada pasaje, por su `id`. Son los mismos en todos los idiomas. */
export type Highlights = Record<string, number[]>;

/** El nombre de cada Biblia en la cabecera del panel. */
export const TRANSLATIONS: Record<Language, string> = { es: 'VBL', en: 'BSB', pt: 'Bíblia Livre' };

/** Un arreglo de formato en un versículo: `wrong` es lo que dice la fuente y `right`, lo que se lee en el panel. */
export interface Correction {
  verse: string;
  wrong: string;
  right: string;
}

/**
 * Lo único que cambia respecto de `sources/`, que no se toca. Solo formato: espacios que faltan o notas al pie que se
 * colaron, nunca una palabra. Los cambios del texto de la VBL se dicen en `changesNote` de src/data/about.json.
 */
export const CORRECTIONS: Record<Language, Correction[]> = {
  es: [
    { verse: 'GEN 1:8', wrong: '”.Entonces', right: '”. Entonces' },
    { verse: 'GEN 1:9', wrong: '”.Y así', right: '”. Y así' },
    { verse: 'GEN 1:10', wrong: '”.Y Dios', right: '”. Y Dios' },
    { verse: 'GEN 1:11', wrong: '”.Y así', right: '”. Y así' },
    { verse: 'GEN 1:15', wrong: '”.Y así', right: '”. Y así' },
    { verse: 'GEN 1:24', wrong: '”.Y sucedió', right: '”. Y sucedió' },
    { verse: 'GEN 1:26', wrong: 'muevensobre', right: 'mueven sobre' },
    { verse: 'GEN 8:19', wrong: 'todosagrupados', right: 'todos agrupados' },
    { verse: 'GEN 18:8', wrong: 'yleche', right: 'y leche' },
    { verse: 'GEN 18:10', wrong: '”.Y Sara', right: '”. Y Sara' },
    { verse: 'GEN 27:25', wrong: '”.Así', right: '”. Así' },
    { verse: 'GEN 27:31', wrong: 'Esaúle', right: 'Esaú le' },
    { verse: 'EXO 2:7', wrong: 'Entoncesla', right: 'Entonces la' },
    { verse: 'EXO 2:9', wrong: 'Faraóna', right: 'Faraón a' },
    { verse: 'EXO 8:16', wrong: 'enjambrede', right: 'enjambre de' },
    { verse: 'EXO 12:11', wrong: 'vestidosy', right: 'vestidos y' },
    { verse: 'EXO 12:13', wrong: 'ustedesni', right: 'ustedes ni' },
    { verse: 'EXO 12:23', wrong: 'porencima', right: 'por encima' },
    { verse: 'EXO 14:9', wrong: 'acampandojunto', right: 'acampando junto' },
    { verse: 'EXO 14:20', wrong: 'oscurapor', right: 'oscura por' },
    { verse: 'EXO 32:29', wrong: 'hanactuado', right: 'han actuado' },
    { verse: 'JOS 2:8', wrong: 'Rahabsubió', right: 'Rahab subió' },
    { verse: 'JOS 2:22', wrong: 'elcamino', right: 'el camino' },
    { verse: 'JOS 6:22', wrong: 'lehabía', right: 'le había' },
  ],
  en: [],
  pt: [
    // El final de una nota al pie: repite «perseguem», cierra unas comillas que no se abren y remite a Lucas. El versículo
    // termina en coma porque la frase sigue en el 45: «para que sejais filhos…».
    { verse: 'MAT 5:44', wrong: ' perseguem”. Comparar com Lucas 6:27,28', right: '' },
  ],
};

/** Una copia de la Biblia con sus `CORRECTIONS`. Si la fuente ya no dice lo que se esperaba, avisa en vez de seguir. */
export function correctBible(bible: Bible, corrections: Correction[]): Bible {
  const corrected = { ...bible };
  for (const { verse, wrong, right } of corrections) {
    const parts = corrected[verse]?.split(wrong) ?? [];
    if (parts.length !== 2)
      throw new Error(`${verse} no dice «${wrong}» una sola vez. Revisa esa corrección.`);
    corrected[verse] = parts.join(right);
  }
  return corrected;
}

/** Los versículos de una cita, en orden. Devuelve undefined si la cita no es válida o falta alguno. */
export function readVerses(
  reference: string,
  bible: Bible,
  language: Language,
): Passage['verses'] | undefined {
  const parsed = parseReference(reference, language);
  if (!parsed) return undefined;
  const { book, chapter, first, last } = parsed;
  const verses: Passage['verses'] = [];
  for (let verse = first; verse <= last; verse++) {
    const text = bible[`${book} ${chapter}:${verse}`];
    if (!text) return undefined;
    verses.push({ verse, text });
  }
  return verses;
}

/** Las citas que se pueden tocar: las de las intros y las de los ejercicios, sin repetir y en el orden del contenido. */
export function collectReferences(units: Unit[], dailyVerses: DailyVerse[]): string[] {
  const lessons = units.flatMap((unit) => unit.lessons);
  return [
    ...new Set([
      ...lessons.flatMap(({ verseRef, exercises }) => [verseRef, ...exercises.map((e) => e.reference)]),
      ...dailyVerses.flatMap(({ reference, exercises }) => [reference, ...exercises.map((e) => e.reference)]),
    ]),
  ];
}

/** Copia de la Biblia de un idioma los pasajes citados, y solo esos. `missing` son las citas que no se encontraron. */
export function extractPassages(
  references: string[],
  bible: Bible,
  highlights: Highlights,
  language: Language,
): { passages: Passage[]; missing: string[] } {
  const passages: Passage[] = [];
  const missing: string[] = [];
  for (const refLabel of references) {
    const id = getPassageId(refLabel, language);
    const verses = readVerses(refLabel, bible, language);
    if (!id || !verses) {
      missing.push(refLabel);
      continue;
    }
    const highlightVerses = highlights[id];
    passages.push({
      id,
      refLabel,
      translation: TRANSLATIONS[language],
      verses,
      ...(highlightVerses && { highlightVerses }),
    });
  }
  return { passages, missing };
}

const PASSAGE_FIELDS: Record<keyof Passage, true> = {
  id: true,
  refLabel: true,
  translation: true,
  verses: true,
  highlightVerses: true,
};

/** Revisa los pasajes de un idioma: su esquema, que el texto sea el de su Biblia y que estén todos los citados. */
export function checkPassages(
  passages: Passage[],
  references: string[],
  bible: Bible,
  language: Language,
): string[] {
  const errors: string[] = [];
  const expect = (condition: boolean, id: string, message: string) => {
    if (!condition) errors.push(`${id}: ${message}`);
  };

  const labels = passages.map(({ refLabel }) => refLabel);
  const ids = passages.map(({ id }) => id);
  expect(new Set(ids).size === ids.length, 'passages', 'hay ids repetidos');
  for (const reference of references) {
    expect(
      labels.includes(reference),
      'passages',
      `falta el pasaje «${reference}». Ejecuta npm run extract:passages`,
    );
  }

  for (const passage of passages) {
    const { id, refLabel, translation, verses, highlightVerses } = passage;
    const unknown = Object.keys(passage).filter((field) => !Object.hasOwn(PASSAGE_FIELDS, field));
    expect(unknown.length === 0, id, `sobran campos: ${unknown.join(', ')}`);
    expect(references.includes(refLabel), id, `ninguna lección cita «${refLabel}»`);
    expect(id === getPassageId(refLabel, language), id, `el id no es el de «${refLabel}»`);
    expect(translation === TRANSLATIONS[language], id, `translation debe ser «${TRANSLATIONS[language]}»`);

    const numbers = verses.map(({ verse }) => verse);
    const expected = readVerses(refLabel, bible, language) ?? [];
    expect(
      verses.length > 0 && numbers.join() === expected.map(({ verse }) => verse).join(),
      id,
      'no tiene exactamente los versículos de su cita',
    );
    for (const { verse, text } of verses) {
      if (!text?.trim()) errors.push(`${id}: el versículo ${verse} está vacío`);
      else {
        const original = expected.find((other) => other.verse === verse)?.text;
        expect(text === original, id, `el versículo ${verse} no coincide con su Biblia`);
      }
    }
    if (highlightVerses) {
      const isValid = highlightVerses.every(
        (verse, index) => numbers.includes(verse) && (index === 0 || verse > highlightVerses[index - 1]),
      );
      expect(
        highlightVerses.length > 0 && isValid,
        id,
        'highlightVerses debe tener versículos suyos, en orden',
      );
    }
  }
  return errors;
}

/** Revisa que un idioma tenga los mismos pasajes que el español, con los mismos versículos. */
export function checkPassageParity(original: Passage[], translated: Passage[]): string[] {
  const shape = ({ id, verses, highlightVerses }: Passage) =>
    JSON.stringify([id, verses.map(({ verse }) => verse), highlightVerses]);
  const errors: string[] = [];
  for (const passage of original) {
    const other = translated.find(({ id }) => id === passage.id);
    if (!other) errors.push(`${passage.id}: falta, y en español está`);
    else if (shape(other) !== shape(passage)) errors.push(`${passage.id}: no coincide con el español`);
  }
  for (const { id } of translated) {
    if (!original.some((passage) => passage.id === id)) errors.push(`${id}: en español no está`);
  }
  return errors;
}

/** Revisa que cada destacado sea de un pasaje citado y que ya esté en los archivos generados. */
export function checkHighlights(highlights: Highlights, passages: Passage[]): string[] {
  const errors = Object.keys(highlights)
    .filter((id) => !passages.some((passage) => passage.id === id))
    .map((id) => `passageHighlights: ninguna lección cita «${id}»`);
  for (const { id, highlightVerses } of passages) {
    if (highlightVerses?.join() !== highlights[id]?.join()) {
      errors.push(`${id}: sus destacados no están al día. Ejecuta npm run extract:passages`);
    }
  }
  return errors;
}
