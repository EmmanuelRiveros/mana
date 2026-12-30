import type { Language } from '../i18n';

/** Libros que se pueden citar, por su nombre en cada idioma. Para usar uno nuevo, añade aquí su código. */
export const BOOK_NAMES: Record<string, Record<Language, string>> = {
  GEN: { es: 'Génesis', en: 'Genesis', pt: 'Gênesis' },
  EXO: { es: 'Éxodo', en: 'Exodus', pt: 'Êxodo' },
  NUM: { es: 'Números', en: 'Numbers', pt: 'Números' },
  DEU: { es: 'Deuteronomio', en: 'Deuteronomy', pt: 'Deuteronômio' },
  JOS: { es: 'Josué', en: 'Joshua', pt: 'Josué' },
  JDG: { es: 'Jueces', en: 'Judges', pt: 'Juízes' },
  '1SA': { es: '1 Samuel', en: '1 Samuel', pt: '1 Samuel' },
  '2SA': { es: '2 Samuel', en: '2 Samuel', pt: '2 Samuel' },
  '1KI': { es: '1 Reyes', en: '1 Kings', pt: '1 Reis' },
  '2KI': { es: '2 Reyes', en: '2 Kings', pt: '2 Reis' },
  PSA: { es: 'Salmo', en: 'Psalm', pt: 'Salmo' },
  PRO: { es: 'Proverbios', en: 'Proverbs', pt: 'Provérbios' },
  ISA: { es: 'Isaías', en: 'Isaiah', pt: 'Isaías' },
  JER: { es: 'Jeremías', en: 'Jeremiah', pt: 'Jeremias' },
  LAM: { es: 'Lamentaciones', en: 'Lamentations', pt: 'Lamentações' },
  MIC: { es: 'Miqueas', en: 'Micah', pt: 'Miqueias' },
  HAB: { es: 'Habacuc', en: 'Habakkuk', pt: 'Habacuque' },
  MAT: { es: 'Mateo', en: 'Matthew', pt: 'Mateus' },
  MRK: { es: 'Marcos', en: 'Mark', pt: 'Marcos' },
  LUK: { es: 'Lucas', en: 'Luke', pt: 'Lucas' },
  JHN: { es: 'Juan', en: 'John', pt: 'João' },
  ACT: { es: 'Hechos', en: 'Acts', pt: 'Atos' },
  ROM: { es: 'Romanos', en: 'Romans', pt: 'Romanos' },
  '1CO': { es: '1 Corintios', en: '1 Corinthians', pt: '1 Coríntios' },
  GAL: { es: 'Gálatas', en: 'Galatians', pt: 'Gálatas' },
  EPH: { es: 'Efesios', en: 'Ephesians', pt: 'Efésios' },
  PHP: { es: 'Filipenses', en: 'Philippians', pt: 'Filipenses' },
  '2TI': { es: '2 Timoteo', en: '2 Timothy', pt: '2 Timóteo' },
  JAS: { es: 'Santiago', en: 'James', pt: 'Tiago' },
};

/** Una cita ya entendida. En las de un solo versículo, `first` y `last` son el mismo. */
export interface BibleReference {
  /** Código del libro, igual en todos los idiomas. Ej. "EXO". */
  book: string;
  chapter: number;
  first: number;
  last: number;
}

/**
 * Entiende citas como "Éxodo 14:14" y "Éxodo 14:13-14", con el nombre del libro en ese idioma. Da igual que lleve
 * espacios de más o un guion largo. Devuelve undefined si no es una cita válida.
 */
export function parseReference(reference: string, language: Language): BibleReference | undefined {
  const clean = reference.normalize('NFC').trim().replace(/\s+/g, ' ');
  const match = /^(.+) (\d+):(\d+)(?: ?[-–—] ?(\d+))?$/.exec(clean);
  if (!match) return undefined;
  const [, name, chapter, first, last = first] = match;
  const book = Object.keys(BOOK_NAMES).find((code) => BOOK_NAMES[code][language] === name);
  if (!book || Number(last) < Number(first)) return undefined;
  return { book, chapter: Number(chapter), first: Number(first), last: Number(last) };
}

/** La cita sin idioma: "Lucas 23:33-53" y "Luke 23:33-53" son "LUK 23:33-53". */
export function getPassageId(reference: string, language: Language): string | undefined {
  const parsed = parseReference(reference, language);
  if (!parsed) return undefined;
  const { book, chapter, first, last } = parsed;
  return `${book} ${chapter}:${first}${last > first ? `-${last}` : ''}`;
}
