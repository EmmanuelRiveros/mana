import { MAP } from '../../data';
import { useWidth } from '../../hooks/useWidth';
import { getViewAround } from '../../lib/bibleMap';
import type { Place } from '../../lib/glossary';
import type { MapRegion } from '../../types/map';
import { BibleMap } from './BibleMap';

/** Cuántos grados de ancho muestra, para que se reconozca la zona y quepan los dos nombres de una ruta. */
const LON_SPAN: Record<MapRegion, number> = { holy_land: 1.6, near_east: 19 };
const HEIGHT = 200;

interface MiniMapProps {
  place: Place;
  /** El otro extremo de su ruta. */
  target?: Place;
  /** Lo que dice a los lectores de pantalla. */
  label: string;
  onOpen?: () => void;
}

/** Un mapa pequeño y quieto, centrado en un lugar. */
export function MiniMap({ place, target, label, onOpen }: MiniMapProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const places = target ? [place, target] : [place];
  const { mapRegion: region } = place;
  const view =
    width > 0 &&
    getViewAround(
      places.map(({ coords }) => coords),
      MAP[region].bounds,
      LON_SPAN[region],
      width / HEIGHT,
    );
  return (
    // Tocarlo es un atajo del botón «Ver en el mapa», que es el que se usa con el teclado.
    <div
      ref={ref}
      role="img"
      aria-label={label}
      data-mini-map={place.id}
      onClick={onOpen}
      style={{ height: HEIGHT }}
      className={`overflow-hidden rounded-xl bg-map-water ${onOpen ? 'cursor-pointer' : ''}`}
    >
      {view && <BibleMap region={region} view={view} width={width} places={places} selectedId={place.id} />}
    </div>
  );
}
