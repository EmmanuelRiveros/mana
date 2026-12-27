import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { getArtworkUrl } from '../../lib/artwork';
import type { Artwork } from '../../types/artwork';

interface ArtworkViewerProps {
  artwork: Artwork;
  onClose: () => void;
}

/** El cuadro entero, a pantalla completa. Se cierra con el botón o con Escape. */
export function ArtworkViewer({ artwork, onClose }: ArtworkViewerProps) {
  const t = useMessages();
  const ref = useRef<HTMLDialogElement>(null);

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
        <img
          src={getArtworkUrl(artwork)}
          alt={artwork.alt}
          width={artwork.width}
          height={artwork.height}
          className="min-h-0 w-full flex-1 object-contain"
        />
        <figcaption className="max-w-md shrink-0 text-center text-sm leading-snug">
          <cite className="font-bold">{artwork.title}</cite> · {artwork.artist} · {artwork.year}
          {artwork.note && <span className="mt-1 block text-stone-600">{artwork.note}</span>}
        </figcaption>
      </motion.figure>
    </dialog>
  );
}
