import { useEffect, useRef, type Ref } from 'react';
import { MAP } from '../../data';
import { useMessages } from '../../hooks/useLanguage';
import { useWidth } from '../../hooks/useWidth';
import { getMapHeight } from '../../lib/bibleMap';
import type { Place } from '../../lib/glossary';
import { MAP_REGIONS, type MapRegion } from '../../types/map';
import { SegmentedControl } from '../layout/SegmentedControl';
import { BibleMap } from './BibleMap';

interface MapExplorerProps {
  places: Place[];
  region: MapRegion;
  selectedId?: string;
  /** Recibe el foco al llegar desde una ficha. */
  mapRef: Ref<HTMLDivElement>;
  onRegion: (region: MapRegion) => void;
  onSelect: (id: string) => void;
  onReadMore: (place: Place) => void;
}

/** El mapa completo de «Explorar», con sus dos escalas y el resumen del lugar que se toca. */
export function MapExplorer(props: MapExplorerProps) {
  const { places, region, selectedId, mapRef, onRegion, onSelect, onReadMore } = props;
  const t = useMessages();
  const [frameRef, width] = useWidth<HTMLDivElement>();
  const { bounds } = MAP[region];
  const shown = places.filter(({ mapRegion }) => mapRegion === region);
  const selected = shown.find(({ id }) => id === selectedId);
  const cardRef = useRef<HTMLDivElement>(null);
  const wasTapped = useRef(false);

  // En una pantalla baja, la tarjeta queda más abajo que el mapa: al tocar un lugar, se acerca lo justo para verla.
  useEffect(() => {
    if (wasTapped.current) cardRef.current?.scrollIntoView({ block: 'nearest' });
    wasTapped.current = false;
  }, [selectedId]);

  return (
    <div className="space-y-3">
      <SegmentedControl
        label={t.explore.chooseRegion}
        options={MAP_REGIONS.map((id) => ({ id, label: t.explore.region[id] }))}
        value={region}
        onChange={onRegion}
      />
      <div
        ref={mapRef}
        role="group"
        tabIndex={-1}
        aria-label={`${t.explore.view.map}: ${t.explore.region[region]}`}
        className="outline-hidden"
      >
        <div
          ref={frameRef}
          data-map={region}
          // El hueco está desde el principio: nada salta cuando se dibuja.
          style={{ aspectRatio: 1 / getMapHeight(bounds, 1) }}
          className="overflow-hidden rounded-2xl bg-map-water"
        >
          {width > 0 && (
            <BibleMap
              region={region}
              view={bounds}
              width={width}
              places={shown}
              selectedId={selected?.id}
              onSelect={(id) => {
                wasTapped.current = id !== selectedId;
                onSelect(id);
              }}
            />
          )}
        </div>
      </div>
      <div ref={cardRef} aria-live="polite">
        {selected ? (
          <div
            data-place-card={selected.id}
            className="flex items-center gap-3 rounded-2xl border-2 border-stone-200 bg-white p-3"
          >
            <div className="min-w-0 flex-1">
              <h3 className="leading-tight font-bold">{selected.title}</h3>
              {selected.nickname && <p className="text-sm font-bold text-stone-600">{selected.nickname}</p>}
              <p className="truncate text-sm">{selected.shortDef}</p>
            </div>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => onReadMore(selected)}
              className="min-h-11 shrink-0 bg-stone-100 px-4 font-bold text-stone-800 hover:bg-stone-200 active:bg-stone-200"
            >
              {t.glossary.readMore}
            </button>
          </div>
        ) : (
          <p className="py-3 text-center text-sm text-stone-600">{t.explore.mapHint}</p>
        )}
      </div>
    </div>
  );
}
