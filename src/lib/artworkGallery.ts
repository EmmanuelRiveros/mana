import type { Artwork } from '../types/artwork';
import type { Lesson, Route, Unit } from '../types/lesson';
import { getRouteUnits } from './routes';

/**
 * Galería de cuadros de «Explorar». No guarda nada: un cuadro está descubierto si se completó alguna lección que lo
 * tenga. Así vale también para lo completado antes de que hubiera galería y para las copias importadas.
 */

export interface GalleryItem {
  artwork: Artwork;
  /** La lección donde se descubre o donde se descubrió. */
  lesson: Lesson;
  route: Route;
  unlocked: boolean;
}

/** Los cuadros de una lección, estén en la intro o en un ejercicio. */
export function getLessonArtworkIds({ artworkId, exercises }: Lesson): string[] {
  const ids = [artworkId, ...exercises.map((exercise) => exercise.artworkId)];
  return [...new Set(ids.filter((id) => id !== undefined))];
}

/** Los cuadros que tienen lección, en el orden de las rutas. Si un cuadro está en varias, basta con completar una. */
export function getGallery(
  artworks: Artwork[],
  routes: Route[],
  units: Unit[],
  completedLessonIds: string[],
): GalleryItem[] {
  const items = new Map<string, GalleryItem>();
  for (const route of routes) {
    for (const lesson of getRouteUnits(route, units).flatMap((unit) => unit.lessons)) {
      const unlocked = completedLessonIds.includes(lesson.id);
      for (const id of getLessonArtworkIds(lesson)) {
        const artwork = artworks.find((other) => other.id === id);
        const previous = items.get(id);
        if (artwork && (!previous || (unlocked && !previous.unlocked)))
          items.set(id, { artwork, lesson, route, unlocked });
      }
    }
  }
  return [...items.values()];
}

/** Cuántos cuadros se descubren al completar esa lección. Es 0 si ya se habían descubierto todos los suyos. */
export function countNewArtworks(units: Unit[], lesson: Lesson, completedLessonIds: string[]): number {
  const known = units
    .flatMap((unit) => unit.lessons)
    .filter(({ id }) => completedLessonIds.includes(id))
    .flatMap(getLessonArtworkIds);
  return getLessonArtworkIds(lesson).filter((id) => !known.includes(id)).length;
}
