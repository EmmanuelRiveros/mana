import { Maximize2 } from 'lucide-react';
import { useState } from 'react';
import { useContent, useMessages } from '../../hooks/useLanguage';
import { getArtworkUrl } from '../../lib/artwork';
import { ArtworkViewer } from './ArtworkViewer';

/** Cómo se coloca: a lo ancho, con el pie debajo, o en una fila baja con el pie al lado. */
const LAYOUTS = {
  wide: {
    figure: 'space-y-2 p-2',
    button: 'block w-full',
    image: 'h-[clamp(6rem,24dvh,14rem)] w-full',
    caption: 'px-1 pb-0.5 text-center text-sm',
  },
  row: {
    figure: 'flex items-center gap-3 p-1.5',
    button: 'max-w-3/5 shrink-0',
    image: 'h-[clamp(4rem,17dvh,9rem)] w-auto',
    caption: 'min-w-0 text-sm',
  },
} as const;

interface ArtworkPlateProps {
  artworkId: string;
  layout: keyof typeof LAYOUTS;
}

/** Un cuadro con su marco y su pie. Al tocarlo se amplía. Si la imagen no carga, no se muestra nada. */
export function ArtworkPlate({ artworkId, layout }: ArtworkPlateProps) {
  const t = useMessages();
  const { artworks } = useContent();
  const [failed, setFailed] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  const artwork = artworks.find(({ id }) => id === artworkId);
  if (!artwork || failed) return null;
  const styles = LAYOUTS[layout];
  return (
    <figure
      data-artwork={artwork.id}
      className={`rounded-2xl border border-amber-300 bg-amber-50 text-stone-700 shadow-sm ${styles.figure}`}
    >
      <button type="button" onClick={() => setEnlarged(true)} className={`relative ${styles.button}`}>
        <span className="sr-only">{t.artwork.enlarge}</span>
        <img
          src={getArtworkUrl(artwork)}
          alt={artwork.alt}
          width={artwork.width}
          height={artwork.height}
          onError={() => setFailed(true)}
          className={`max-w-full rounded-xl bg-amber-100 object-cover ${styles.image}`}
        />
        <span
          aria-hidden
          className="absolute right-1.5 bottom-1.5 grid size-6 place-items-center rounded-full bg-stone-900/60 text-white"
        >
          <Maximize2 className="size-3.5" />
        </span>
      </button>
      <figcaption className={`leading-snug ${styles.caption}`}>
        <cite className="font-bold">{artwork.title}</cite> · {artwork.artist} · {artwork.year}
      </figcaption>
      {enlarged && <ArtworkViewer artwork={artwork} onClose={() => setEnlarged(false)} />}
    </figure>
  );
}
