import type { Coords, MapRegion } from './map';

export type GlossaryCategory =
  | 'place' // Lugar
  | 'term' // Palabra clave
  | 'note'; // Nota histórica

/** Un hecho relacionado con la entrada y el pasaje que lo cuenta. */
export interface KeyMoment {
  /** Ej. "Josué 6:20" o "2 Reyes 2:19-22". */
  reference: string;
  /** Resumen propio, no una cita. */
  text: string;
}

/** El camino hasta otro lugar del mismo mapa. */
export interface RouteRef {
  /** `id` de la entrada del otro lugar. */
  placeId: string;
  /** Distancia aproximada a pie, no en línea recta. */
  distanceKm: number;
  /** De dónde sale la distancia o cómo es el camino. */
  note: string;
  /** Altura aproximada de cada extremo, en metros sobre el nivel del mar. Solo si el desnivel está documentado. */
  elevation?: { from: number; to: number };
}

/** Una entrada del glosario. Sus textos son redacción propia: no copian ninguna obra. */
export interface GlossaryEntry {
  id: string;
  category: GlossaryCategory;
  title: string;
  /** Otro nombre por el que se la conoce. Ej. "Ciudad de las palmeras". */
  nickname?: string;
  /**
   * Las formas que se subrayan en las lecciones, tal como se escriben: con sus acentos y sus mayúsculas. Si dos
   * coinciden en el mismo sitio, gana la más larga: «Arca del Pacto» no se confunde con «arca».
   */
  terms: string[];
  /** Frases que contienen una de las formas, pero hablan de otra cosa. Ej. "arca do tesouro". */
  exceptions?: string[];
  /** 1 o 2 frases, para el globo que sale dentro de la lección. */
  shortDef: string;
  etymology?: string;
  /** Dónde está, con rutas o distancias aproximadas. */
  locationNote?: string;
  /** Punto en el mapa. Solo los lugares, y siempre junto a `mapRegion`. */
  coords?: Coords;
  /** El mapa donde se ve bien: de cerca o de lejos. */
  mapRegion?: MapRegion;
  /** Qué marca el punto, si el sitio exacto se discute o es más grande que un punto. */
  coordsNote?: string;
  routeRef?: RouteRef;
  keyMoments?: KeyMoment[];
  /** `id` de lecciones donde aparece alguna de sus formas. */
  relatedLessons?: string[];
  /** Lo que no se sabe con certeza o tiene distintas posturas. */
  disclaimer?: string;
}
