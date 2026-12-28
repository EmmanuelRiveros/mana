import type { Language } from '../i18n';

/** Las dos escalas del mapa: de cerca, Judea y Galilea; de lejos, el Oriente Próximo antiguo. */
export const MAP_REGIONS = ['holy_land', 'near_east'] as const;
export type MapRegion = (typeof MAP_REGIONS)[number];

/** Un punto real de la Tierra, en grados. */
export interface Coords {
  lat: number;
  lon: number;
}

/** Un recorte del mapa, en grados. */
export interface MapBounds {
  west: number;
  east: number;
  south: number;
  north: number;
}

/** Los contornos de una escala. Cada línea es una lista seguida de números: lon, lat, lon, lat… */
export interface MapRegionData {
  bounds: MapBounds;
  /** Contornos cerrados de la tierra firme, con sus huecos. Lo demás es mar. */
  land: number[][];
  lakes: number[][];
  rivers: number[][];
}

export type MapData = Record<MapRegion, MapRegionData>;

/** El nombre de un mar, un lago o un río. Solo orienta: no se toca. */
export interface MapWater {
  id: string;
  region: MapRegion;
  /** Dónde va el texto, no el agua: suele ir al lado para no taparla. */
  coords: Coords;
  align: 'start' | 'middle' | 'end';
  names: Record<Language, string>;
}
