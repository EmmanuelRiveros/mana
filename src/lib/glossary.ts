import type { GlossaryCategory, GlossaryEntry } from '../types/glossary';

/** Un trozo de un texto. Lleva `entryId` si es una palabra del glosario. */
export interface TextSegment {
  text: string;
  entryId?: string;
}

const LETTER = String.raw`[\p{L}\p{M}\p{N}]`;
const escapeForPattern = (text: string) => text.replace(/[\\^$.*+?()[\]{}|]/g, String.raw`\$&`);

/**
 * Parte un texto para subrayar la primera aparición de cada entrada del glosario. Solo cuentan las palabras enteras,
 * escritas igual que en `terms`. Los trozos, unidos, dan siempre el texto original.
 */
export function annotateText(text: string, entries: GlossaryEntry[]): TextSegment[] {
  /** Cada forma y su entrada. Las excepciones también se buscan, para saltárselas, pero no son de ninguna. */
  const owners = new Map<string, string | undefined>();
  for (const { id, terms, exceptions = [] } of entries) {
    for (const term of terms) owners.set(term, id);
    for (const exception of exceptions) owners.set(exception, undefined);
  }
  if (owners.size === 0) return [{ text }];

  const longestFirst = [...owners.keys()].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(
    `(?<!${LETTER})(?:${longestFirst.map(escapeForPattern).join('|')})(?!${LETTER})`,
    'gu',
  );
  const segments: TextSegment[] = [];
  const seen = new Set<string>();
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    const entryId = owners.get(match[0]);
    if (!entryId || seen.has(entryId)) continue;
    seen.add(entryId);
    if (match.index > end) segments.push({ text: text.slice(end, match.index) });
    segments.push({ text: match[0], entryId });
    end = match.index + match[0].length;
  }
  if (end < text.length) segments.push({ text: text.slice(end) });
  return segments;
}

/** Sin acentos ni mayúsculas: «Jericó» y «jerico» son lo mismo al buscar. */
const simplify = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Las entradas de una categoría (o de todas, con `null`) que contienen todas las palabras buscadas. */
export function searchGlossary(
  entries: GlossaryEntry[],
  query: string,
  category: GlossaryCategory | null,
): GlossaryEntry[] {
  const words = simplify(query).split(/\s+/).filter(Boolean);
  return entries.filter((entry) => {
    if (category !== null && entry.category !== category) return false;
    const { title, nickname = '', terms, shortDef } = entry;
    const searchable = simplify([title, nickname, ...terms, shortDef].join(' '));
    return words.every((word) => searchable.includes(word));
  });
}

/** Una entrada que se puede poner en el mapa. */
export type Place = GlossaryEntry & Required<Pick<GlossaryEntry, 'coords' | 'mapRegion'>>;

export const isPlace = (entry: GlossaryEntry): entry is Place =>
  entry.coords !== undefined && entry.mapRegion !== undefined;

/** El otro extremo de la ruta de un lugar, si tiene. */
export function getRouteTarget(entry: GlossaryEntry, glossary: GlossaryEntry[]): Place | undefined {
  const { routeRef } = entry;
  return routeRef && glossary.filter(isPlace).find(({ id }) => id === routeRef.placeId);
}
