import { MapPinned } from 'lucide-react';
import { useContent, useMessages } from '../../hooks/useLanguage';
import { getRouteTarget, type Place } from '../../lib/glossary';
import { ElevationProfile } from './ElevationProfile';
import { MiniMap } from './MiniMap';

interface PlaceLocationProps {
  place: Place;
  /** Falta dentro de una lección: ir al mapa la cerraría. */
  onShowOnMap?: () => void;
}

/** Dónde está un lugar: su mini-mapa y, si tiene ruta, la distancia y el desnivel. */
export function PlaceLocation({ place, onShowOnMap }: PlaceLocationProps) {
  const t = useMessages();
  const { glossary } = useContent();
  const { title, coordsNote, routeRef } = place;
  const target = getRouteTarget(place, glossary);
  const distance = routeRef && t.glossary.distance(routeRef.distanceKm);
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <MiniMap
          place={place}
          target={target}
          label={
            target && distance
              ? t.glossary.routeMapOf(title, target.title, distance)
              : t.glossary.mapOf(title)
          }
          onOpen={onShowOnMap}
        />
        {target && (
          <p className="font-bold">
            {title} <span aria-hidden>⋯</span> {target.title} · {distance}
          </p>
        )}
        {routeRef && (
          <p className="text-sm text-stone-600">
            {routeRef.note} {t.glossary.routeLine}
          </p>
        )}
        {coordsNote && <p className="text-sm text-stone-600">{coordsNote}</p>}
      </div>
      {onShowOnMap && (
        <button
          type="button"
          onClick={onShowOnMap}
          className="flex min-h-11 w-full items-center justify-center gap-2 bg-stone-100 px-4 font-bold text-stone-800 hover:bg-stone-200 active:bg-stone-200"
        >
          <MapPinned aria-hidden className="size-5 shrink-0" />
          {t.glossary.showOnMap}
        </button>
      )}
      {target && distance && routeRef?.elevation && (
        <ElevationProfile
          from={{ title, metres: routeRef.elevation.from }}
          to={{ title: target.title, metres: routeRef.elevation.to }}
          distance={distance}
        />
      )}
    </div>
  );
}
