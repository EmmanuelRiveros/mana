/** Licencias que admite un cuadro. Su nombre visible está en `src/i18n/`. */
export type ArtworkLicense = 'public_domain' | 'cc0';

/** Un cuadro clásico, igual en todos los idiomas. */
export interface ArtworkRecord {
  id: string;
  /** La imagen, dentro de `public/`. Siempre es `/art/{id}.webp`. */
  src: string;
  /** Un detalle cuadrado para la galería, si el recorte automático no se entiende. Siempre es `/art/{id}-mini.webp`. */
  thumbnailSrc?: string;
  /** Medidas de la imagen, para reservar su sitio mientras carga. */
  width: number;
  height: number;
  /** Si su nombre cambia con el idioma, los textos de ese idioma llevan el suyo. */
  artist: string;
  /** Un año o un intervalo. Ej. "1637–1639". */
  year: string;
  sourceName: string;
  /** Página oficial donde consta la licencia. */
  sourceUrl: string;
  license: ArtworkLicense;
  /** Por qué encaja con el pasaje. Es para quien edita: no se muestra en la app. */
  matchNote: string;
}

/** Lo que cambia con el idioma. */
export interface ArtworkText {
  id: string;
  title: string;
  /** Solo si en este idioma se le llama de otra forma. Ej. «Rafael» por «Raphael». */
  artist?: string;
  /** Qué se ve en el cuadro, para quien no puede verlo. */
  alt: string;
  /** Qué pasaje muestra, en una frase. Sale al ampliarlo. Es la versión para el público de `matchNote`. */
  scene: string;
  /** Aclaración muy corta que sale al ampliarlo. */
  note?: string;
}

export type Artwork = Omit<ArtworkRecord, 'matchNote'> & Omit<ArtworkText, 'artist'>;
