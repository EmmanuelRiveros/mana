import { Image } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';

interface NewArtworkNoteProps {
  count: number;
  onOpen: () => void;
}

/** Aviso del resumen: la lección descubrió un cuadro. Abrir la galería es opcional. */
export function NewArtworkNote({ count, onOpen }: NewArtworkNoteProps) {
  const t = useMessages();
  return (
    <div data-new-artwork className="rounded-2xl border border-amber-300 bg-amber-50 p-3">
      <div className="flex items-start gap-3">
        <Image aria-hidden className="mt-0.5 size-6 shrink-0 text-amber-800" />
        <p className="leading-snug">
          <strong>{t.gallery.newTitle(count)}</strong> {t.gallery.newDetail(count)}
        </p>
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="mt-1 min-h-11 w-full px-3 font-bold text-amber-900 underline underline-offset-4 hover:bg-amber-100"
      >
        {t.gallery.open}
      </button>
    </div>
  );
}
