/** Reglas de «Emparejar parejas»: qué pasa al tocar cada ficha. Las dos fichas de una pareja llevan el mismo `id`. */
import type { Exercise } from '../types/lesson';
import { shuffle } from './shuffle';

export type Side = 'left' | 'right';

export interface Tile {
  side: Side;
  id: string;
}

export interface MatchState {
  matchedIds: string[];
  /** La ficha que espera a su pareja. */
  selected?: Tile;
  /** Las dos fichas que se acaban de juntar por error, en el orden en que se tocaron, mientras se ve el aviso. */
  mismatch?: [Tile, Tile];
}

/** `ignored`: el toque no cambia nada, por ejemplo un doble toque sin querer. */
export type TapResult = 'ignored' | 'selected' | 'match' | 'mismatch';

export const INITIAL_MATCH: MatchState = { matchedIds: [] };

/** Se comprueba solo con cada toque, así que no lleva el botón «Comprobar». */
export const isSelfChecking = ({ type }: Exercise) => type === 'match_pairs';

export const isSameTile = (tile: Tile | undefined, other: Tile) =>
  tile?.side === other.side && tile.id === other.id;

/**
 * El resultado de tocar una ficha. Tocar otra de la misma columna cambia la elección. Volver a tocar la elegida, una ya
 * emparejada o la última que se falló no hace nada: así un doble toque nunca cuenta como otro intento.
 */
export function tapTile(state: MatchState, tile: Tile): { state: MatchState; result: TapResult } {
  const { matchedIds, selected, mismatch } = state;
  if (matchedIds.includes(tile.id) || isSameTile(selected ?? mismatch?.[1], tile))
    return { state, result: 'ignored' };
  if (!selected || selected.side === tile.side) {
    return { state: { matchedIds, selected: tile }, result: 'selected' };
  }
  return selected.id === tile.id
    ? { state: { matchedIds: [...matchedIds, tile.id] }, result: 'match' }
    : { state: { matchedIds, mismatch: [selected, tile] }, result: 'mismatch' };
}

/** El orden de la segunda columna. Nunca es el de la primera: las parejas saldrían ya enfrentadas. */
export function mixPairIds(ids: string[], random?: () => number): string[] {
  const mixed = shuffle(ids, random);
  return mixed.every((id, index) => id === ids[index]) ? [...ids.slice(1), ids[0]] : mixed;
}
