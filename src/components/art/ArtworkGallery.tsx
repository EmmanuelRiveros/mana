import { Image, Maximize2 } from 'lucide-react';
import { useState, type Ref } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { getThumbnailUrl } from '../../lib/artwork';
import type { GalleryItem } from '../../lib/artworkGallery';
import { ArtworkViewer } from './ArtworkViewer';

interface ArtworkGalleryProps {
  items: GalleryItem[];
  ref?: Ref<HTMLElement>;
}

/** Los cuadros descubiertos, que se amplían al tocarlos, y el sitio de los que faltan, sin enseñar cuáles son. */
export function ArtworkGallery({ items, ref }: ArtworkGalleryProps) {
  const t = useMessages();
  const [openId, setOpenId] = useState<string>();
  const open = items.find(({ artwork }) => artwork.id === openId);
  return (
    <section ref={ref} tabIndex={-1} aria-label={t.explore.view.gallery} className="space-y-4 outline-hidden">
      <p className="text-stone-600">
        {t.gallery.discovered(items.filter(({ unlocked }) => unlocked).length, items.length)}
      </p>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.artwork.id}>
            {item.unlocked ? (
              <ArtworkCard item={item} onOpen={() => setOpenId(item.artwork.id)} />
            ) : (
              <LockedCard item={item} />
            )}
          </li>
        ))}
      </ul>
      {open && <ArtworkViewer artwork={open.artwork} onClose={() => setOpenId(undefined)} />}
    </section>
  );
}

/** El hueco de la miniatura cuando no hay imagen que enseñar. */
function EmptyFrame() {
  return (
    <span className="grid size-[clamp(4rem,24vw,6rem)] shrink-0 place-items-center rounded-xl bg-amber-100/60 text-amber-800/60">
      <Image aria-hidden className="size-9" />
    </span>
  );
}

function ArtworkCard({ item, onOpen }: { item: GalleryItem; onOpen: () => void }) {
  const t = useMessages();
  const { artwork, lesson, route } = item;
  /** Sin conexión, un cuadro que aún no se había visto en este dispositivo no carga. */
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      data-gallery-artwork={artwork.id}
      aria-haspopup="dialog"
      disabled={failed}
      onClick={onOpen}
      className="flex w-full items-center gap-3 border-2 border-b-4 border-amber-300 bg-white p-2.5 text-left enabled:active:mb-0.5 enabled:active:translate-y-0.5 enabled:active:border-b-2"
    >
      <span className="sr-only">{t.artwork.enlarge}</span>
      {failed ? (
        <EmptyFrame />
      ) : (
        <span className="relative shrink-0">
          {/* Sin texto alternativo: el título va al lado, y la descripción, al ampliarlo. En los verticales, las caras quedan arriba. */}
          <img
            src={getThumbnailUrl(artwork)}
            alt=""
            width={artwork.width}
            height={artwork.height}
            loading="lazy"
            onError={() => setFailed(true)}
            className="size-[clamp(4rem,24vw,6rem)] rounded-xl bg-amber-100 object-cover object-[50%_20%]"
          />
          <span
            aria-hidden
            className="absolute right-1 bottom-1 grid size-6 place-items-center rounded-full bg-stone-900/60 text-white"
          >
            <Maximize2 className="size-3.5" />
          </span>
        </span>
      )}
      <span className="min-w-0 flex-1 space-y-1 leading-snug wrap-anywhere">
        <cite className="block leading-tight font-bold">{artwork.title}</cite>
        <span className="block text-sm">
          {artwork.artist} · {artwork.year}
        </span>
        <span className="block text-sm text-stone-600">
          {lesson.title}&nbsp;· {route.title}
        </span>
        {failed && <span className="block text-sm font-bold text-amber-900">{t.gallery.failed}</span>}
      </span>
    </button>
  );
}

function LockedCard({ item }: { item: GalleryItem }) {
  const t = useMessages();
  return (
    <div
      data-gallery-locked
      className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-amber-200 bg-amber-50 p-2.5"
    >
      <EmptyFrame />
      <p className="min-w-0 flex-1 space-y-1 leading-snug wrap-anywhere">
        <span className="block font-bold">{t.gallery.locked}</span>
        <span className="block text-sm text-stone-600">
          {t.gallery.foundIn(item.lesson.title, item.route.title)}
        </span>
      </p>
    </div>
  );
}
