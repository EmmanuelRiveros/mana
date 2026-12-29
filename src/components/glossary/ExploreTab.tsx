import { ChevronRight, Search } from 'lucide-react';
import { useEffect, useRef, useState, type Ref } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import type { GalleryItem } from '../../lib/artworkGallery';
import { isPlace, searchGlossary, type Place } from '../../lib/glossary';
import type { GlossaryCategory, GlossaryEntry } from '../../types/glossary';
import type { MapRegion } from '../../types/map';
import { ArtworkGallery } from '../art/ArtworkGallery';
import { MapExplorer } from '../atlas/MapExplorer';
import { PageHeader } from '../layout/PageHeader';
import { SegmentedControl } from '../layout/SegmentedControl';
import { CategoryLabel } from './CategoryLabel';
import { GlossarySheet } from './GlossarySheet';

const VIEWS = ['list', 'map', 'gallery'] as const;

/** Lo que se está viendo en «Explorar». */
export interface ExploreState {
  view: (typeof VIEWS)[number];
  query: string;
  /** `null` en «Todo». */
  category: GlossaryCategory | null;
  region: MapRegion;
  /** El lugar elegido en el mapa. */
  placeId?: string;
}
export const INITIAL_EXPLORE: ExploreState = {
  view: 'list',
  query: '',
  category: null,
  region: 'holy_land',
};

const CATEGORIES = [null, 'place', 'term', 'note'] as const;

interface ExploreTabProps {
  glossary: GlossaryEntry[];
  gallery: GalleryItem[];
  /** Para llevar el foco a los cuadros al llegar desde una lección. */
  galleryRef: Ref<HTMLElement>;
  /** Vive fuera para que siga igual al volver a la pestaña. */
  explore: ExploreState;
  onChange: (explore: ExploreState) => void;
}

/** El glosario, en una lista con buscador y filtros o en un mapa con sus lugares, y la galería de cuadros. */
export function ExploreTab({ glossary, gallery, galleryRef, explore, onChange }: ExploreTabProps) {
  const t = useMessages();
  const [openId, setOpenId] = useState<string>();
  const openEntry = glossary.find(({ id }) => id === openId);
  const found = searchGlossary(glossary, explore.query, explore.category);
  const mapRef = useRef<HTMLDivElement>(null);
  /** Cuenta las veces que una ficha lleva al mapa, también si ya se estaba en él. */
  const [mapVisits, setMapVisits] = useState(0);

  // Después de cerrarse la ficha, que devuelve el foco a donde estaba.
  useEffect(() => {
    if (mapVisits === 0) return;
    window.scrollTo(0, 0);
    mapRef.current?.focus({ preventScroll: true });
  }, [mapVisits]);

  function showOnMap({ id, mapRegion }: Place) {
    setOpenId(undefined);
    onChange({ ...explore, view: 'map', region: mapRegion, placeId: id });
    setMapVisits(mapVisits + 1);
  }

  return (
    <>
      <PageHeader title={t.nav.explore} />
      <main className="space-y-4 px-5 pt-5 pb-8">
        <SegmentedControl
          size="large"
          label={t.explore.viewAs}
          options={VIEWS.map((id) => ({ id, label: t.explore.view[id] }))}
          value={explore.view}
          onChange={(view) => onChange({ ...explore, view })}
        />
        {explore.view === 'gallery' && <ArtworkGallery ref={galleryRef} items={gallery} />}
        {explore.view === 'map' && (
          <MapExplorer
            places={glossary.filter(isPlace)}
            region={explore.region}
            selectedId={explore.placeId}
            mapRef={mapRef}
            onRegion={(region) => onChange({ ...explore, region, placeId: undefined })}
            onSelect={(placeId) => onChange({ ...explore, placeId })}
            onReadMore={({ id }) => setOpenId(id)}
          />
        )}
        {explore.view === 'list' && (
          <>
            <search className="space-y-3">
              <div className="relative">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-stone-500"
                />
                <input
                  type="search"
                  aria-label={t.explore.search}
                  placeholder={t.explore.placeholder}
                  value={explore.query}
                  onChange={(event) => onChange({ ...explore, query: event.target.value })}
                  autoComplete="off"
                  enterKeyHint="search"
                  className="min-h-12 w-full border-2 border-stone-300 bg-white pr-3 pl-12 text-ellipsis placeholder:text-stone-500"
                />
              </div>
              <div
                role="group"
                aria-label={t.explore.filters}
                className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]"
              >
                {CATEGORIES.map((category) => (
                  <button
                    key={category ?? 'all'}
                    type="button"
                    aria-pressed={category === explore.category}
                    onClick={(event) => {
                      onChange({ ...explore, category });
                      // Si estaba a medias en el borde, se ve entera.
                      event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                    }}
                    className="min-h-11 shrink-0 rounded-full border-2 border-stone-300 bg-white px-3.5 whitespace-nowrap text-sm font-bold text-stone-600 aria-pressed:border-amber-500 aria-pressed:bg-amber-100 aria-pressed:text-amber-900"
                  >
                    {category ? t.explore.category[category] : t.explore.all}
                  </button>
                ))}
              </div>
            </search>
            <p aria-live="polite" className="text-sm text-stone-600">
              {t.explore.results(found.length)}
            </p>
            {found.length === 0 && (
              <div className="space-y-1 pt-6 text-center">
                <h3 className="text-xl font-bold">{t.explore.emptyTitle}</h3>
                <p>{t.explore.emptyDetail}</p>
              </div>
            )}
            <ul className="space-y-3">
              {found.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onClick={() => setOpenId(entry.id)}
                    className="flex w-full items-center gap-3 border-2 border-b-4 border-stone-200 bg-white p-4 text-left active:mb-0.5 active:translate-y-0.5 active:border-b-2"
                  >
                    <span className="min-w-0 flex-1 space-y-1">
                      <CategoryLabel category={entry.category} />
                      <span className="block text-lg leading-tight font-bold">{entry.title}</span>
                      {entry.nickname && (
                        <span className="block text-sm font-bold text-stone-600">{entry.nickname}</span>
                      )}
                      <span className="line-clamp-2 leading-snug">{entry.shortDef}</span>
                    </span>
                    <ChevronRight aria-hidden className="size-5 shrink-0 text-stone-500" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
      {openEntry && (
        <GlossarySheet
          entry={openEntry}
          onClose={() => setOpenId(undefined)}
          onShowOnMap={isPlace(openEntry) ? () => showOnMap(openEntry) : undefined}
        />
      )}
    </>
  );
}
