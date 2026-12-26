import { UNIT_THEMES } from '../src/lib/unitThemes';
import type { Achievement } from '../src/types/achievement';
import type { DailyVerse, Exercise, ExerciseType, Lesson, Route, Unit } from '../src/types/lesson';

type Bible = Record<string, string>;

/** Libros que se pueden citar, por su nombre en cada idioma. Para usar uno nuevo, añade aquí su código. */
const BOOK_NAMES: Record<string, string[]> = {
  GEN: ['Génesis', 'Genesis'],
  EXO: ['Éxodo', 'Exodus'],
  JOS: ['Josué', 'Joshua'],
  '1SA': ['1 Samuel'],
  PSA: ['Salmo', 'Psalm'],
  PRO: ['Proverbios', 'Proverbs'],
  ISA: ['Isaías', 'Isaiah'],
  JER: ['Jeremías', 'Jeremiah'],
  LAM: ['Lamentaciones', 'Lamentations'],
  MIC: ['Miqueas', 'Micah'],
  HAB: ['Habacuc', 'Habakkuk'],
  MAT: ['Mateo', 'Matthew'],
  MRK: ['Marcos', 'Mark'],
  LUK: ['Lucas', 'Luke'],
  JHN: ['Juan', 'John'],
  ACT: ['Hechos', 'Acts'],
  ROM: ['Romanos', 'Romans'],
  '1CO': ['1 Corintios', '1 Corinthians'],
  EPH: ['Efesios', 'Ephesians'],
  PHP: ['Filipenses', 'Philippians'],
  '2TI': ['2 Timoteo', '2 Timothy'],
  JAS: ['Santiago', 'James'],
};
const BOOK_CODES = new Map(
  Object.entries(BOOK_NAMES).flatMap(([code, names]) => names.map((name) => [name, code] as const)),
);

const EXERCISE_FIELDS: Record<ExerciseType, { required: string[]; optional?: string[] }> = {
  fill_blank: { required: ['sentenceParts', 'options', 'correctAnswer'] },
  word_order: { required: ['words', 'correctOrder'], optional: ['prefilledIndexes'] },
  multiple_choice: { required: ['options', 'correctIndex'] },
  true_false: { required: ['statement', 'isTrue'] },
  timeline_order: { required: ['events', 'correctOrderIds'] },
};
const BASE_FIELDS = ['id', 'type', 'prompt', 'reference', 'explanation'];

const sameItems = (a: unknown[], b: unknown[]) =>
  JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const sameOrder = (a: unknown[], b: unknown[]) => JSON.stringify(a) === JSON.stringify(b);
const hasDuplicates = (list: unknown[]) => new Set(list).size !== list.length;

/** Devuelve el texto de una referencia como "Éxodo 14:13-14", o undefined si no existe. */
export function readPassage(reference: string, bible: Bible): string | undefined {
  const match = /^(.+) (\d+):(\d+)(?:-(\d+))?$/.exec(reference);
  const code = match && BOOK_CODES.get(match[1]);
  if (!code) return undefined;
  const first = Number(match[3]);
  const last = Number(match[4] ?? first);
  const verses: string[] = [];
  for (let verse = first; verse <= last; verse++) {
    const text = bible[`${code} ${match[2]}:${verse}`];
    if (!text) return undefined;
    verses.push(text);
  }
  return verses.length > 0 ? verses.join(' ') : undefined;
}

/** Una cita puede llevar dentro el punto o la coma final de nuestra frase, como es costumbre en inglés. */
const isQuoted = (quote: string, passage: string) =>
  passage.includes(quote) || passage.includes(quote.replace(/[.,]$/, ''));

/** Revisa todo el contenido de un idioma con su Biblia y devuelve la lista de errores. Vacía significa que está bien. */
export function checkContent(units: Unit[], dailyVerses: DailyVerse[], bible: Bible): string[] {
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
    const passage = readPassage(reference, bible);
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
    const allowed = [...BASE_FIELDS, ...spec.required, ...(spec.optional ?? [])];
    const unknown = Object.keys(exercise).filter((field) => !allowed.includes(field));
    expect(missing.length === 0, id, `faltan campos: ${missing.join(', ')}`);
    expect(unknown.length === 0, id, `sobran campos: ${unknown.join(', ')}`);
    if (missing.length > 0) return;

    const passage = readPassage(reference, bible);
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
      expect(used.has(type), unit.id, `la unidad no usa ningún ejercicio «${type}»`);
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

/** Revisa que las rutas repartan todas las unidades, una vez cada una y en el mismo orden que `units.json`. */
export function checkRoutes(routes: Route[], units: Unit[]): string[] {
  const errors = routes.filter(({ title }) => !title?.trim()).map(({ id }) => `${id}: falta el título`);
  for (const { id, unitIds } of routes) if (unitIds.length === 0) errors.push(`${id}: no tiene unidades`);
  if (hasDuplicates(routes.map((route) => route.id))) errors.push('routes: hay ids repetidos');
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

interface Translatable {
  routes: Route[];
  units: Unit[];
  dailyVerses: DailyVerse[];
  achievements: Achievement[];
}

/** Lo que no cambia con el idioma. El versículo se compara sin el nombre del libro. */
function getSharedData({ routes, units, dailyVerses, achievements }: Translatable): [string, unknown][] {
  const numbers = (reference: string) => reference.split(' ').at(-1);
  const exercises = (list: Exercise[]) => list.map(({ id, type }) => [id, type]);
  return [
    ...routes.map(({ id, unitIds }): [string, unknown] => [id, unitIds]),
    ...units.flatMap((unit): [string, unknown][] => [
      [unit.id, [unit.colorTheme, unit.lessons.length]],
      ...unit.lessons.map((lesson): [string, unknown] => [
        lesson.id,
        [numbers(lesson.verseRef), lesson.xpReward, exercises(lesson.exercises)],
      ]),
    ]),
    ...dailyVerses.map((verse): [string, unknown] => [
      verse.id,
      [verse.dateKey, numbers(verse.reference), exercises(verse.exercises)],
    ]),
    ...achievements.map(({ id, icon, rule }): [string, unknown] => [id, [icon, rule]]),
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
