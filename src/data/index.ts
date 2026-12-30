import type { Language } from '../i18n';
import { joinArtworks } from '../lib/artwork';
import type { About } from '../types/about';
import type { Achievement } from '../types/achievement';
import type { Artwork, ArtworkRecord } from '../types/artwork';
import type { GlossaryEntry } from '../types/glossary';
import type { DailyVerse, Route, Unit } from '../types/lesson';
import type { MapData, MapWater } from '../types/map';
import aboutEs from './about.json';
import achievementsEs from './achievements.json';
import artworks from './artworks.json';
import artworkTextsEs from './artworkTexts.json';
import dailyVersesEs from './dailyVerses.json';
import aboutEn from './en/about.json';
import achievementsEn from './en/achievements.json';
import artworkTextsEn from './en/artworkTexts.json';
import dailyVersesEn from './en/dailyVerses.json';
import glossaryEn from './en/glossary.json';
import routesEn from './en/routes.json';
import unitsEn from './en/units.json';
import glossaryEs from './glossary.json';
import aboutPt from './pt/about.json';
import achievementsPt from './pt/achievements.json';
import artworkTextsPt from './pt/artworkTexts.json';
import dailyVersesPt from './pt/dailyVerses.json';
import glossaryPt from './pt/glossary.json';
import routesPt from './pt/routes.json';
import unitsPt from './pt/units.json';
import map from './map.json';
import mapWaters from './mapWaters.json';
import routesEs from './routes.json';
import unitsEs from './units.json';

/** Los contornos del mapa y los nombres de sus aguas. Son los mismos para todos los idiomas. */
export const MAP: MapData = map;
export const MAP_WATERS = mapWaters as MapWater[];

export interface Content {
  routes: Route[];
  units: Unit[];
  dailyVerses: DailyVerse[];
  achievements: Achievement[];
  about: About;
  artworks: Artwork[];
  glossary: GlossaryEntry[];
}

/**
 * El contenido de cada idioma. Los `id` son los mismos en todos: el progreso los usa y por eso se conserva al
 * cambiar de idioma.
 *
 * TypeScript lee los JSON con tipos más amplios (string en vez de 'fill_blank'), por eso la conversión.
 * `npm run check:data`, que se ejecuta en cada build, comprueba que los datos cumplen el esquema de verdad.
 */
export const CONTENT: Record<Language, Content> = {
  es: {
    routes: routesEs as Route[],
    units: unitsEs as unknown as Unit[],
    dailyVerses: dailyVersesEs as unknown as DailyVerse[],
    achievements: achievementsEs as Achievement[],
    about: aboutEs,
    artworks: joinArtworks(artworks as ArtworkRecord[], artworkTextsEs),
    glossary: glossaryEs as GlossaryEntry[],
  },
  en: {
    routes: routesEn as Route[],
    units: unitsEn as unknown as Unit[],
    dailyVerses: dailyVersesEn as unknown as DailyVerse[],
    achievements: achievementsEn as Achievement[],
    about: aboutEn,
    artworks: joinArtworks(artworks as ArtworkRecord[], artworkTextsEn),
    glossary: glossaryEn as GlossaryEntry[],
  },
  pt: {
    routes: routesPt as Route[],
    units: unitsPt as unknown as Unit[],
    dailyVerses: dailyVersesPt as unknown as DailyVerse[],
    achievements: achievementsPt as Achievement[],
    about: aboutPt,
    artworks: joinArtworks(artworks as ArtworkRecord[], artworkTextsPt),
    glossary: glossaryPt as GlossaryEntry[],
  },
};
