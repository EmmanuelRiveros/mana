import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useLayoutEffect, useRef, type SyntheticEvent } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { getArtworkUrl } from '../../lib/artwork';
import type { Artwork } from '../../types/artwork';

interface ArtworkViewerProps {
  artwork: Artwork;
  onClose: () => void;
}

/** Si se tocó el espacio libre, y no el cuadro, su texto o un botón. */
const isOutside = ({ target }: SyntheticEvent) =>
  target instanceof Element && !target.closest('img, figcaption, button');

/** El cuadro entero, a pantalla completa, con su ficha. Se cierra con el botón, tocando fuera o con Escape. */
export function ArtworkViewer({ artwork, onClose }: ArtworkViewerProps) {
  const t = useMessages();
  const ref = useRef<HTMLDialogElement>(null);
  /** Si el toque empezó y terminó fuera. Seleccionar texto, hacia fuera o desde fuera, no debe cerrarlo. */
  const pressedOutside = useRef(false);
  const releasedOutside = useRef(false);

  // Como en `Modal`: se cierra antes de salir de la página para que el foco vuelva al cuadro.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={artwork.title}
      data-artwork-viewer
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // El navegador puede cerrarlo sin preguntar si se pulsa Escape varias veces seguidas.
      onClose={(event) => !event.currentTarget.open && onClose()}
      onPointerDown={(event) => {
        pressedOutside.current = isOutside(event);
      }}
      onPointerUp={(event) => {
        releasedOutside.current = isOutside(event);
      }}
      onClick={(event) => {
        if (pressedOutside.current && releasedOutside.current && isOutside(event)) onClose();
      }}
      className="h-dvh max-h-none w-full max-w-none bg-cream text-stone-800 backdrop:bg-cream"
    >
      <motion.figure
        // Solo un fundido: nada se desplaza, tampoco con «reducir movimiento».
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="flex h-full flex-col items-center gap-2 px-3 pt-2 pb-safe-4"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="grid size-11 shrink-0 place-items-center self-end text-stone-600 hover:bg-stone-100"
        >
          <X aria-hidden className="size-6" />
        </button>
        {/* En horizontal, el cuadro y su ficha van lado a lado: apilados, el cuadro quedaría diminuto. */}
        <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-2 short:flex-row short:gap-4">
          <div className="flex min-h-0 w-full flex-1 items-center justify-center short:h-full short:w-auto">
            <img
              src={getArtworkUrl(artwork)}
              alt={artwork.alt}
              width={artwork.width}
              height={artwork.height}
              className="h-auto max-h-full w-auto max-w-full object-contain"
            />
          </div>
          <figcaption className="max-h-1/2 max-w-md shrink-0 space-y-1 overflow-y-auto text-center text-sm leading-snug text-stone-600 short:max-h-full short:w-2/5">
            <p className="text-stone-800">
              <cite className="font-bold">{artwork.title}</cite> · {artwork.artist} · {artwork.year}
            </p>
            <p>{artwork.scene}</p>
            {artwork.note && <p>{artwork.note}</p>}
            <p>
              <a
                href={artwork.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center text-amber-800 underline underline-offset-2"
              >
                {artwork.sourceName}, {t.artwork.licenses[artwork.license]}
              </a>
            </p>
          </figcaption>
        </div>
      </motion.figure>
    </dialog>
  );
}
