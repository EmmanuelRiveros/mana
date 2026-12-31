import type { Artwork, ArtworkRecord, ArtworkText } from '../types/artwork';

/** Une cada cuadro con sus textos. Que no falte ninguno lo comprueba `npm run check:data`. */
export function joinArtworks(records: ArtworkRecord[], texts: ArtworkText[]): Artwork[] {
  return records.flatMap(({ matchNote: _, ...record }) => {
    const text = texts.find(({ id }) => id === record.id);
    return text ? [{ ...record, ...text }] : [];
  });
}

/** Relativa a donde esté publicada la app, que puede ser una subcarpeta. */
const toUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

export const getArtworkUrl = ({ src }: Pick<Artwork, 'src'>) => toUrl(src);

/** La de la galería: su detalle, si lo tiene, o el cuadro entero. */
export const getThumbnailUrl = ({ src, thumbnailSrc }: Pick<Artwork, 'src' | 'thumbnailSrc'>) =>
  toUrl(thumbnailSrc ?? src);
