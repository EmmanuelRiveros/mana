import { LANGUAGES, type Language } from '../src/i18n';
import { getDistanceKm } from '../src/lib/bibleMap';
import { annotateText } from '../src/lib/glossary';
import { BOOK_NAMES, parseReference } from '../src/lib/reference';
import { UNIT_THEMES } from '../src/lib/unitThemes';
import type { Achievement } from '../src/types/achievement';
import type { ArtworkLicense, ArtworkRecord, ArtworkText } from '../src/types/artwork';
import type { GlossaryCategory, GlossaryEntry } from '../src/types/glossary';
import type { DailyVerse, Exercise, ExerciseType, Lesson, Route, Testament, Unit } from '../src/types/lesson';
import type { Coords, MapBounds, MapData, MapWater } from '../src/types/map';
import { readVerses, type Bible } from './passages';

const EXERCISE_FIELDS: Record<ExerciseType, { required: string[]; optional?: string[] }> = {
  fill_blank: { required: ['sentenceParts', 'options', 'correctAnswer'] },
  word_order: { required: ['words', 'correctOrder'], optional: ['prefilledIndexes'] },
  multiple_choice: { required: ['options', 'correctIndex'] },
  true_false: { required: ['statement', 'isTrue'] },
  timeline_order: { required: ['events', 'correctOrderIds'] },
  match_pairs: { required: ['pairs'] },
};
/** Los que puede no tener una unidad: las publicadas son anteriores a este tipo. */
const OPTIONAL_TYPES: ExerciseType[] = ['match_pairs'];
const PAIR_FIELDS = ['id', 'left', 'right'];
/** Para que la ficha se lea de un vistazo y quepa en media pantalla de 320 px. */
const MAX_PAIR_TEXT = 40;
const BASE_FIELDS = ['id', 'type', 'prompt', 'reference', 'explanation'];
/** Los del cuadro, que son opcionales. Los revisa `checkArtworks`. */
const ARTWORK_FIELDS = ['artworkId', 'artworkPlacement'];

const sameItems = (a: unknown[], b: unknown[]) =>
  JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const sameOrder = (a: unknown[], b: unknown[]) => JSON.stringify(a) === JSON.stringify(b);
/** Dos textos que solo cambian en mayúsculas, acentos, signos o espacios se leen como el mismo. */
const simplify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase();
const hasDuplicates = (list: unknown[]) => new Set(list).size !== list.length;

/** Devuelve el texto de una referencia como "Éxodo 14:13-14", o undefined si no existe. */
const readPassage = (reference: string, bible: Bible, language: Language) =>
  readVerses(reference, bible, language)
    ?.map(({ text }) => text)
    .join(' ');

/** Una cita puede llevar dentro el punto o la coma final de nuestra frase, como es costumbre en inglés. */
const isQuoted = (quote: string, passage: string) =>
  passage.includes(quote) || passage.includes(quote.replace(/[.,]$/, ''));

/** Revisa todo el contenido de un idioma con su Biblia y devuelve la lista de errores. Vacía significa que está bien. */
export function checkContent(
  units: Unit[],
  dailyVerses: DailyVerse[],
  bible: Bible,
  language: Language,
): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();

  function expect(condition: boolean, id: string, message: string) {
    if (!condition) errors.push(`${id}: ${message}`);
  }

  function checkId(id: string) {
    expect(!ids.has(id), id, 'el id está repetido');
    ids.add(id);
  }

  function checkTexts(id: string, item: object, fields: string[]) {
    for (const field of fields) {
      const value = (item as Record<string, unknown>)[field];
      expect(typeof value === 'string' && value.trim() !== '', id, `falta el texto de «${field}»`);
    }
  }

  function checkVerse(id: string, reference: string, text: string) {
    const passage = readPassage(reference, bible, language);
    expect(passage !== undefined, id, `no existe la referencia «${reference}»`);
    expect(passage === undefined || passage === text, id, `el texto no coincide con ${reference}`);
  }

  function checkExercise(exercise: Exercise) {
    const { id, type, reference } = exercise;
    const spec = EXERCISE_FIELDS[type];
    if (!spec) return void errors.push(`${id}: no existe el tipo de ejercicio «${type}»`);
    checkId(id);
    checkTexts(id, exercise, BASE_FIELDS);

    const missing = spec.required.filter((field) => !(field in exercise));
    const allowed = [...BASE_FIELDS, ...ARTWORK_FIELDS, ...spec.required, ...(spec.optional ?? [])];
    const unknown = Object.keys(exercise).filter((field) => !allowed.includes(field));
    expect(missing.length === 0, id, `faltan campos: ${missing.join(', ')}`);
    expect(unknown.length === 0, id, `sobran campos: ${unknown.join(', ')}`);
    if (missing.length > 0) return;

    const passage = readPassage(reference, bible, language);
    if (!passage) return void errors.push(`${id}: no existe la referencia «${reference}»`);
    for (const [, quote] of exercise.explanation.matchAll(/“([^”]+)”/g)) {
      expect(isQuoted(quote, passage), id, `la cita “${quote}” no está en ${reference}`);
    }

    switch (exercise.type) {
      case 'fill_blank': {
        const { sentenceParts, options, correctAnswer } = exercise;
        expect(sentenceParts.length === 2, id, 'sentenceParts debe tener dos partes');
        expect(options.includes(correctAnswer), id, 'la respuesta correcta no está en las opciones');
        expect(
          options.length >= 2 && !hasDuplicates(options),
          id,
          'hacen falta 2 opciones o más, sin repetir',
        );
        expect(passage.includes(sentenceParts.join(correctAnswer)), id, `la frase no está en ${reference}`);
        break;
      }
      case 'word_order': {
        const { words, correctOrder, prefilledIndexes = [] } = exercise;
        const validIndexes = prefilledIndexes.every((index) => index in correctOrder);
        expect(
          validIndexes && !hasDuplicates(prefilledIndexes),
          id,
          'prefilledIndexes tiene posiciones no válidas',
        );
        const pending = correctOrder.filter((_, index) => !prefilledIndexes.includes(index));
        expect(sameItems(words, pending), id, 'las fichas no son las palabras que faltan por colocar');
        expect(
          words.length >= 2 && !sameOrder(words, pending),
          id,
          'las fichas deben ser 2 o más y estar desordenadas',
        );
        expect(passage.includes(correctOrder.join(' ')), id, `la frase no está en ${reference}`);
        break;
      }
      case 'multiple_choice': {
        const { options, correctIndex } = exercise;
        expect(correctIndex in options, id, 'correctIndex no señala ninguna opción');
        expect(
          options.length >= 2 && !hasDuplicates(options),
          id,
          'hacen falta 2 opciones o más, sin repetir',
        );
        break;
      }
      case 'true_false':
        checkTexts(id, exercise, ['statement']);
        expect(typeof exercise.isTrue === 'boolean', id, 'isTrue debe ser true o false');
        break;
      case 'timeline_order': {
        const eventIds = exercise.events.map((event) => event.id);
        const { correctOrderIds } = exercise;
        expect(eventIds.length >= 3 && eventIds.length <= 4, id, 'debe tener 3 o 4 sucesos');
        expect(!hasDuplicates(eventIds), id, 'hay sucesos repetidos');
        expect(sameItems(eventIds, correctOrderIds), id, 'correctOrderIds no contiene los mismos sucesos');
        expect(!sameOrder(eventIds, correctOrderIds), id, 'los sucesos ya salen ordenados');
        break;
      }
      case 'match_pairs': {
        const { pairs } = exercise;
        if (!Array.isArray(pairs)) return void errors.push(`${id}: «pairs» debe ser una lista`);
        expect(pairs.length >= 3 && pairs.length <= 4, id, 'debe tener 3 o 4 parejas');
        expect(!hasDuplicates(pairs.map((pair) => pair.id)), id, 'hay parejas con el mismo id');
        for (const pair of pairs) {
          checkTexts(id, pair, PAIR_FIELDS);
          const extra = Object.keys(pair).filter((field) => !PAIR_FIELDS.includes(field));
          expect(extra.length === 0, id, `sobran campos en una pareja: ${extra.join(', ')}`);
        }
        const texts = pairs
          .flatMap(({ left, right }) => [left, right])
          .filter((text) => typeof text === 'string');
        // También entre columnas: un texto repetido tendría dos parejas posibles.
        expect(!hasDuplicates(texts.map(simplify)), id, 'dos fichas dicen lo mismo');
        for (const text of texts) {
          expect(text.length <= MAX_PAIR_TEXT, id, `«${text}» pasa de ${MAX_PAIR_TEXT} letras`);
          for (const [, quote] of text.matchAll(/“([^”]+)”/g)) {
            expect(isQuoted(quote, passage), id, `la cita “${quote}” no está en ${reference}`);
          }
        }
        break;
      }
    }
  }

  function checkLesson(lesson: Lesson, unit: Unit) {
    checkId(lesson.id);
    checkTexts(lesson.id, lesson, ['title', 'subtitle', 'contextNote']);
    checkVerse(lesson.id, lesson.verseRef, lesson.verseText);
    expect(lesson.unitId === unit.id, lesson.id, `unitId debe ser «${unit.id}»`);
    expect(
      Number.isInteger(lesson.xpReward) && lesson.xpReward > 0,
      lesson.id,
      'xpReward debe ser un entero positivo',
    );
    const count = lesson.exercises.length;
    expect(count >= 3 && count <= 4, lesson.id, 'debe tener 3 o 4 ejercicios');
    lesson.exercises.forEach(checkExercise);
  }

  for (const unit of units) {
    checkId(unit.id);
    checkTexts(unit.id, unit, ['title', 'description', 'colorTheme']);
    expect(unit.colorTheme in UNIT_THEMES, unit.id, `no existe el tema de color «${unit.colorTheme}»`);
    unit.lessons.forEach((lesson) => checkLesson(lesson, unit));
    const used = new Set(unit.lessons.flatMap((lesson) => lesson.exercises.map((exercise) => exercise.type)));
    for (const type of Object.keys(EXERCISE_FIELDS) as ExerciseType[]) {
      // Con una sola lección no caben todos: tiene 4 ejercicios como mucho.
      expect(
        unit.lessons.length < 2 || used.has(type) || OPTIONAL_TYPES.includes(type),
        unit.id,
        `la unidad no usa ningún ejercicio «${type}»`,
      );
    }
  }

  for (const verse of dailyVerses) {
    checkId(verse.id);
    checkTexts(verse.id, verse, ['context']);
    checkVerse(verse.id, verse.reference, verse.text);
    expect(
      /^(default|\d{4}-\d{2}-\d{2})$/.test(verse.dateKey),
      verse.id,
      'dateKey debe ser "default" o AAAA-MM-DD',
    );
    expect(verse.exercises.length === 2, verse.id, 'debe tener 2 ejercicios');
    verse.exercises.forEach(checkExercise);
  }
  expect(
    dailyVerses.some((verse) => verse.dateKey === 'default'),
    'dailyVerses',
    'hace falta al menos un versículo "default"',
  );

  expect(
    !hasDuplicates(dailyVerses.map((verse) => verse.reference)),
    'dailyVerses',
    'hay un versículo repetido',
  );

  return errors;
}

const TESTAMENTS: Record<Testament, true> = { old: true, new: true };

/**
 * Revisa la regla «1 ruta = 1 libro»: cada ruta es de un libro distinto y todas sus lecciones tienen el versículo
 * principal en ese libro. Además, las rutas reparten todas las unidades, una vez cada una y en el mismo orden que
 * `units.json`: así ninguna lección queda sin ruta ni sale en dos.
 */
export function checkRoutes(routes: Route[], units: Unit[], language: Language): string[] {
  const errors: string[] = [];
  for (const { id, title, book, testament, unitIds } of routes) {
    if (!title?.trim()) errors.push(`${id}: falta el título`);
    if (!Object.hasOwn(BOOK_NAMES, book)) errors.push(`${id}: no existe el libro «${book}»`);
    if (!Object.hasOwn(TESTAMENTS, testament)) errors.push(`${id}: no existe el testamento «${testament}»`);
    const lessons = units.filter((unit) => unitIds.includes(unit.id)).flatMap((unit) => unit.lessons);
    if (lessons.length === 0) errors.push(`${id}: no tiene lecciones`);
    for (const { id: lessonId, verseRef } of lessons) {
      if (parseReference(verseRef, language)?.book !== book)
        errors.push(`${lessonId}: está en la ruta «${id}», pero su versículo es ${verseRef}`);
    }
  }
  if (hasDuplicates(routes.map((route) => route.id))) errors.push('routes: hay ids repetidos');
  if (hasDuplicates(routes.map((route) => route.book))) errors.push('routes: hay dos rutas del mismo libro');
  const testaments = routes.map((route) => route.testament);
  if (testaments.lastIndexOf('old') > testaments.indexOf('new') && testaments.includes('new'))
    errors.push('routes: el Antiguo Testamento va antes que el Nuevo');
  const inRoutes = routes.flatMap((route) => route.unitIds);
  const all = units.map((unit) => unit.id);
  if (!sameItems(inRoutes, all)) errors.push('routes: cada unidad debe estar en una ruta, y solo en una');
  else if (!sameOrder(inRoutes, all)) errors.push('routes: las unidades no van en el orden de units.json');
  return errors;
}

/** Revisa que cada logro esté completo y que se pueda conseguir con el contenido que hay. */
export function checkAchievements(
  achievements: Achievement[],
  units: Unit[],
  dailyVerses: DailyVerse[],
): string[] {
  const errors: string[] = [];
  const lessonCount = units.reduce((sum, unit) => sum + unit.lessons.length, 0);
  const isGoal = (goal: number, max: number) => Number.isInteger(goal) && goal > 0 && goal <= max;

  for (const { id, title, description, rule } of achievements) {
    if (!title?.trim() || !description?.trim()) errors.push(`${id}: falta el título o la descripción`);
    const isReachable =
      (rule.type === 'lessons' && isGoal(rule.goal, lessonCount)) ||
      (rule.type === 'daily_verses' && isGoal(rule.goal, dailyVerses.length)) ||
      (rule.type === 'best_streak' && isGoal(rule.goal, Infinity)) ||
      (rule.type === 'unit' && units.some((unit) => unit.id === rule.unitId));
    if (!isReachable) errors.push(`${id}: la meta no se puede conseguir`);
  }
  if (hasDuplicates(achievements.map((achievement) => achievement.id))) {
    errors.push('achievements: hay ids repetidos');
  }
  return errors;
}

const ARTWORK_LICENSES: Record<ArtworkLicense, true> = { public_domain: true, cc0: true };

/**
 * Revisa los cuadros en un idioma: que su ficha y sus textos estén completos, que la imagen exista y que las lecciones
 * los usen bien. `files` son los nombres de los archivos de `public/art/`.
 */
export function checkArtworks(
  artworks: ArtworkRecord[],
  texts: ArtworkText[],
  units: Unit[],
  dailyVerses: DailyVerse[],
  files: string[],
): string[] {
  const errors: string[] = [];
  const expect = (condition: boolean, id: string, message: string) => {
    if (!condition) errors.push(`${id}: ${message}`);
  };
  const isText = (value: unknown) => typeof value === 'string' && value.trim() !== '';
  const isSize = (value: number) => Number.isInteger(value) && value > 0;

  const ids = artworks.map(({ id }) => id);
  expect(!hasDuplicates(ids), 'artworks', 'hay ids repetidos');
  for (const artwork of artworks) {
    const { id, src, thumbnailSrc, width, height, sourceUrl, license } = artwork;
    for (const field of ['artist', 'year', 'sourceName', 'matchNote'] as const) {
      expect(isText(artwork[field]), id, `falta el texto de «${field}»`);
    }
    expect(src === `/art/${id}.webp`, id, `src debe ser «/art/${id}.webp»`);
    expect(files.includes(`${id}.webp`), id, `no existe public/art/${id}.webp`);
    if (thumbnailSrc !== undefined) {
      expect(thumbnailSrc === `/art/${id}-mini.webp`, id, `thumbnailSrc debe ser «/art/${id}-mini.webp»`);
      expect(files.includes(`${id}-mini.webp`), id, `no existe public/art/${id}-mini.webp`);
    }
    expect(isSize(width) && isSize(height), id, 'width y height deben ser enteros positivos');
    expect(/^https:\/\/\S+$/.test(sourceUrl), id, 'sourceUrl debe ser una dirección https');
    expect(Object.hasOwn(ARTWORK_LICENSES, license), id, `no se admite la licencia «${license}»`);
  }
  const used = artworks.flatMap(({ src, thumbnailSrc = src }) => [src, thumbnailSrc]);
  for (const file of files) {
    expect(used.includes(`/art/${file}`), `public/art/${file}`, 'no está en artworks.json');
  }

  expect(
    sameOrder(
      ids,
      texts.map(({ id }) => id),
    ),
    'artworkTexts',
    'los ids no son los de artworks.json, o no van en el mismo orden',
  );
  for (const { id, title, artist, alt, scene, note } of texts) {
    expect(isText(title), id, 'falta el texto de «title»');
    expect(isText(alt), id, 'falta el texto de «alt»');
    expect(isText(scene), id, 'falta el texto de «scene»');
    expect(note === undefined || isText(note), id, 'la nota está vacía');
    expect(artist === undefined || isText(artist), id, 'el autor está vacío');
  }

  function checkUse(item: Lesson | Exercise, placement: string) {
    const { id, artworkId, artworkPlacement } = item;
    if (artworkId === undefined && artworkPlacement === undefined) return;
    expect(artworkId !== undefined && ids.includes(artworkId), id, `no existe el cuadro «${artworkId}»`);
    expect(artworkPlacement === placement, id, `artworkPlacement debe ser «${placement}»`);
  }
  const lessons = units.flatMap((unit) => unit.lessons);
  for (const lesson of lessons) checkUse(lesson, 'intro');
  for (const { exercises } of [...lessons, ...dailyVerses]) {
    for (const exercise of exercises) checkUse(exercise, 'after_answer');
  }
  return errors;
}

const GLOSSARY_CATEGORIES: Record<GlossaryCategory, true> = { place: true, term: true, note: true };
const GLOSSARY_FIELDS: Record<keyof GlossaryEntry, true> = {
  id: true,
  category: true,
  title: true,
  nickname: true,
  terms: true,
  exceptions: true,
  shortDef: true,
  etymology: true,
  locationNote: true,
  coords: true,
  mapRegion: true,
  coordsNote: true,
  routeRef: true,
  keyMoments: true,
  relatedLessons: true,
  disclaimer: true,
};

/** Todo lo que se lee en una lección, también en sus ejercicios. */
const readLesson = ({ title, subtitle, verseText, contextNote, exercises }: Lesson) =>
  [
    title,
    subtitle,
    verseText,
    contextNote,
    ...exercises.flatMap((exercise) => [
      exercise.prompt,
      exercise.explanation,
      ...(exercise.type === 'true_false' ? [exercise.statement] : []),
      ...(exercise.type === 'timeline_order' ? exercise.events.map((event) => event.label) : []),
      ...(exercise.type === 'match_pairs' ? exercise.pairs.flatMap(({ left, right }) => [left, right]) : []),
    ]),
  ].join('\n');

/** Revisa el glosario de un idioma: campos, formas que se subrayan, pasajes y lecciones relacionadas. */
export function checkGlossary(
  glossary: GlossaryEntry[],
  units: Unit[],
  bible: Bible,
  language: Language,
): string[] {
  const errors: string[] = [];
  const expect = (condition: boolean, id: string, message: string) => {
    if (!condition) errors.push(`${id}: ${message}`);
  };
  const isText = (value: unknown) => typeof value === 'string' && value.trim() !== '';
  /** Con espacios de más o con los acentos separados de su letra, una forma no se encontraría nunca. */
  const isTerm = (term: string) => isText(term) && term === term.trim().normalize('NFC');
  const lessons = units.flatMap((unit) => unit.lessons);

  expect(!hasDuplicates(glossary.map(({ id }) => id)), 'glossary', 'hay ids repetidos');
  const allTerms = glossary.flatMap(({ terms = [], exceptions = [] }) => [...terms, ...exceptions]);
  for (const term of new Set(allTerms.filter((term, index) => allTerms.indexOf(term) !== index))) {
    errors.push(`glossary: «${term}» está repetido`);
  }

  for (const entry of glossary) {
    const { id, category, terms = [], exceptions = [], keyMoments, relatedLessons } = entry;
    expect(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id), id, 'el id debe ir en minúsculas, sin acentos y con guiones');
    expect(Object.hasOwn(GLOSSARY_CATEGORIES, category), id, `no existe la categoría «${category}»`);
    const unknown = Object.keys(entry).filter((field) => !Object.hasOwn(GLOSSARY_FIELDS, field));
    expect(unknown.length === 0, id, `sobran campos: ${unknown.join(', ')}`);
    for (const field of ['title', 'shortDef'] as const) {
      expect(isText(entry[field]), id, `falta el texto de «${field}»`);
    }
    for (const field of ['nickname', 'etymology', 'locationNote', 'coordsNote', 'disclaimer'] as const) {
      expect(!(field in entry) || isText(entry[field]), id, `el texto de «${field}» está vacío`);
    }
    expect(terms.length > 0, id, 'hace falta al menos una forma en «terms»');
    for (const term of [...terms, ...exceptions]) expect(isTerm(term), id, `«${term}» está mal escrito`);
    for (const exception of exceptions) {
      const hasTerm = annotateText(exception, [{ ...entry, exceptions: [] }]).some(({ entryId }) => entryId);
      expect(hasTerm, id, `la excepción «${exception}» no contiene ninguna de sus formas`);
    }

    expect(keyMoments?.length !== 0, id, '«keyMoments» está vacío');
    for (const { reference, text } of keyMoments ?? []) {
      expect(isText(text), id, `falta el texto de ${reference}`);
      const exists = readPassage(reference, bible, language) !== undefined;
      expect(exists, id, `no existe la referencia «${reference}»`);
    }
    expect(!hasDuplicates((keyMoments ?? []).map(({ reference }) => reference)), id, 'repite un pasaje');

    expect(relatedLessons?.length !== 0, id, '«relatedLessons» está vacío');
    expect(!hasDuplicates(relatedLessons ?? []), id, 'repite una lección');
    for (const lessonId of relatedLessons ?? []) {
      const lesson = lessons.find((other) => other.id === lessonId);
      if (!lesson) {
        errors.push(`${id}: no existe la lección «${lessonId}»`);
        continue;
      }
      const appears = annotateText(readLesson(lesson), glossary).some(({ entryId }) => entryId === id);
      expect(appears, id, `no aparece en la lección «${lessonId}»`);
    }
  }
  return errors;
}

const isInside = ({ lat, lon }: Coords, { west, east, south, north }: MapBounds) =>
  lat >= south && lat <= north && lon >= west && lon <= east;
const isCoords = (coords: Coords | undefined): coords is Coords =>
  Number.isFinite(coords?.lat) &&
  Number.isFinite(coords?.lon) &&
  Math.abs(coords!.lat) <= 90 &&
  Math.abs(coords!.lon) <= 180;
/** Alturas posibles en tierra firme, de la orilla del Mar Muerto al Everest. */
const isElevation = (metres: number) => Number.isInteger(metres) && metres >= -450 && metres <= 8850;

/** Revisa lo que sale en el mapa: que cada lugar caiga dentro del suyo y que las rutas unan lugares que existen. */
export function checkMap(glossary: GlossaryEntry[], map: MapData, waters: MapWater[]): string[] {
  const errors: string[] = [];
  const expect = (condition: boolean, id: string, message: string) => {
    if (!condition) errors.push(`${id}: ${message}`);
  };

  for (const entry of glossary) {
    const { id, category, coords, mapRegion, coordsNote, routeRef } = entry;
    if (category !== 'place') {
      const extra = [coords, mapRegion, coordsNote, routeRef].some((value) => value !== undefined);
      expect(!extra, id, 'solo los lugares van en el mapa');
      continue;
    }
    expect(isCoords(coords), id, '«coords» debe tener lat (de -90 a 90) y lon (de -180 a 180)');
    const hasRegion = mapRegion !== undefined && Object.hasOwn(map, mapRegion);
    expect(hasRegion, id, `no existe el mapa «${mapRegion}»`);
    if (!isCoords(coords) || !hasRegion) continue;
    expect(
      isInside(coords, map[mapRegion].bounds),
      id,
      `sus coordenadas quedan fuera del mapa «${mapRegion}»`,
    );
    if (!routeRef) continue;

    const { placeId, distanceKm, note, elevation } = routeRef;
    expect(typeof note === 'string' && note.trim() !== '', id, 'falta la nota de «routeRef»');
    const target = glossary.find((other) => other.id === placeId);
    if (target?.category !== 'place' || target === entry) {
      errors.push(`${id}: «routeRef» no lleva a otro lugar del glosario («${placeId}»)`);
      continue;
    }
    expect(target.mapRegion === mapRegion, id, `«${placeId}» está en otro mapa`);
    expect(Number.isFinite(distanceKm) && distanceKm > 0, id, '«distanceKm» debe ser un número positivo');
    if (isCoords(target.coords)) {
      // Un camino nunca es más corto que la línea recta. Se deja un 10 % porque las distancias son aproximadas.
      const straight = getDistanceKm(coords, target.coords);
      const isPossible = distanceKm >= straight * 0.9 && distanceKm <= straight * 3;
      expect(isPossible, id, `${distanceKm} km no encaja con los ${straight.toFixed(1)} km en línea recta`);
    }
    if (elevation) {
      const { from, to } = elevation;
      expect(isElevation(from) && isElevation(to) && from !== to, id, 'las alturas de «routeRef» no valen');
    }
  }

  for (const { id, region, coords, names } of waters) {
    const key = `mapWaters ${id}`;
    if (!Object.hasOwn(map, region)) errors.push(`${key}: no existe el mapa «${region}»`);
    else expect(isCoords(coords) && isInside(coords, map[region].bounds), key, 'queda fuera de su mapa');
    for (const language of LANGUAGES)
      expect(!!names[language]?.trim(), key, `falta su nombre en «${language}»`);
  }
  return errors;
}

interface Translatable {
  language: Language;
  routes: Route[];
  units: Unit[];
  dailyVerses: DailyVerse[];
  achievements: Achievement[];
  artworkTexts: ArtworkText[];
  glossary: GlossaryEntry[];
}

/** Lo que no cambia con el idioma. */
function getSharedData(content: Translatable): [string, unknown][] {
  const { language, routes, units, dailyVerses, achievements, artworkTexts, glossary } = content;
  const artwork = ({ artworkId, artworkPlacement }: Lesson | Exercise) => [artworkId, artworkPlacement];
  const passage = (reference: string) => parseReference(reference, language) ?? reference;
  /** La respuesta, sin sus palabras: qué opción es, si es verdad, en qué orden van los sucesos o qué parejas hay. */
  function answer(exercise: Exercise): unknown {
    switch (exercise.type) {
      case 'fill_blank':
        return [exercise.options.length, exercise.options.indexOf(exercise.correctAnswer)];
      case 'word_order':
        return exercise.words.length;
      case 'multiple_choice':
        return [exercise.options.length, exercise.correctIndex];
      case 'true_false':
        return exercise.isTrue;
      case 'timeline_order':
        return [exercise.events.map((event) => event.id), exercise.correctOrderIds];
      case 'match_pairs':
        return exercise.pairs.map((pair) => pair.id);
    }
  }
  const exercises = (list: Exercise[]): [string, unknown][] =>
    list.map((exercise) => [
      exercise.id,
      [exercise.type, passage(exercise.reference), answer(exercise), artwork(exercise)],
    ]);
  return [
    ...routes.map(({ id, book, testament, unitIds }): [string, unknown] => [id, [book, testament, unitIds]]),
    ...units.flatMap((unit): [string, unknown][] => [
      [unit.id, [unit.colorTheme, unit.lessons.length]],
      ...unit.lessons.flatMap((lesson): [string, unknown][] => [
        [lesson.id, [lesson.unitId, passage(lesson.verseRef), lesson.xpReward, artwork(lesson)]],
        ...exercises(lesson.exercises),
      ]),
    ]),
    ...dailyVerses.flatMap((verse): [string, unknown][] => [
      [verse.id, [verse.dateKey, passage(verse.reference)]],
      ...exercises(verse.exercises),
    ]),
    ...achievements.map(({ id, icon, rule }): [string, unknown] => [id, [icon, rule]]),
    ...artworkTexts.map(({ id, note }): [string, unknown] => [id, note !== undefined]),
    ...glossary.map((entry): [string, unknown] => [
      entry.id,
      [
        entry.category,
        // Las formas y las excepciones dependen de cada idioma. El resto de campos opcionales va a la par.
        ['nickname', 'etymology', 'locationNote', 'coordsNote', 'disclaimer'].map((field) => field in entry),
        entry.keyMoments?.map(({ reference }) => passage(reference)),
        entry.relatedLessons,
        entry.coords && [entry.coords.lat, entry.coords.lon],
        entry.mapRegion,
        entry.routeRef && [
          entry.routeRef.placeId,
          entry.routeRef.distanceKm,
          entry.routeRef.elevation && [entry.routeRef.elevation.from, entry.routeRef.elevation.to],
        ],
      ],
    ]),
  ];
}

/**
 * Revisa que un idioma tenga lo mismo que el español y en el mismo orden. Si no, al cambiar de idioma se perdería
 * progreso o saldría otro versículo del día.
 */
export function checkTranslation(original: Translatable, translated: Translatable): string[] {
  const expected = getSharedData(original);
  const actual = getSharedData(translated);
  if (
    !sameOrder(
      expected.map(([id]) => id),
      actual.map(([id]) => id),
    )
  ) {
    return ['los ids no son los mismos que en español, o no van en el mismo orden'];
  }
  return expected
    .filter((item, index) => !sameOrder(item, actual[index]))
    .map(([id]) => `${id}: no coincide con su versión en español`);
}
