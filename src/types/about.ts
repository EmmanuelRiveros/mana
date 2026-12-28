/** Contenido de la pantalla «Acerca de». */
export interface About {
  appName: string;
  summary: string;
  bible: {
    name: string;
    /** Va junto a cada referencia. Ej. "VBL". */
    abbreviation: string;
    /** Por qué usamos esta versión, en palabras sencillas. */
    description: string;
    /** Qué cambia la app respecto del texto original. Las licencias de la VBL y la BLIVRE obligan a decirlo. */
    changesNote: string;
    /** Derechos, autores y versión del texto, uno por línea. */
    credits: string[];
    licenseName: string;
    licenseUrl: string;
    sourceUrl: string;
    noEndorsementNote: string;
  };
  /** Presenta la lista de cuadros, que sale de `artworks.json`. */
  artworksNote: string;
  /** De dónde salen los contornos del mapa de «Explorar». */
  map: { note: string; sourceName: string; sourceUrl: string; licenseName: string };
}
