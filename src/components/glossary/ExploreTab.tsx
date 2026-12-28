import { ChevronRight, Search } from 'lucide-react';
import { useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { searchGlossary } from '../../lib/glossary';
import type { GlossaryCategory, GlossaryEntry } from '../../types/glossary';
import { PageHeader } from '../layout/PageHeader';
import { CategoryLabel } from './CategoryLabel';
import { GlossarySheet } from './GlossarySheet';

/** Lo que se está buscando. `category` es `null` en «Todo». */
export interface GlossaryFilter {
  query: string;
  category: GlossaryCategory | null;
}
export const NO_FILTER: GlossaryFilter = { query: '', category: null };

const CATEGORIES = [null, 'place', 'term', 'note'] as const;

interface ExploreTabProps {
  glossary: GlossaryEntry[];
  /** Vive fuera para que siga igual al volver a la pestaña. */
  filter: GlossaryFilter;
  onFilter: (filter: GlossaryFilter) => void;
}

/** El glosario entero, con buscador y filtros por tipo. */
export function ExploreTab({ glossary, filter, onFilter }: ExploreTabProps) {
  const t = useMessages();
  const [openId, setOpenId] = useState<string>();
  const openEntry = glossary.find(({ id }) => id === openId);
  const found = searchGlossary(glossary, filter.query, filter.category);

  return (
    <>
      <PageHeader title={t.nav.explore} />
      <main className="space-y-4 px-5 pt-5 pb-8">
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
              value={filter.query}
              onChange={(event) => onFilter({ ...filter, query: event.target.value })}
              autoComplete="off"
              enterKeyHint="search"
              className="min-h-12 w-full border-2 border-stone-300 bg-white pr-3 pl-12 text-ellipsis placeholder:text-stone-500"
            />
          </div>
          <div role="group" aria-label={t.explore.filters} className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category ?? 'all'}
                type="button"
                aria-pressed={category === filter.category}
                onClick={() => onFilter({ ...filter, category })}
                className="min-h-11 rounded-full border-2 border-stone-300 bg-white px-4 text-sm font-bold text-stone-600 aria-pressed:border-amber-500 aria-pressed:bg-amber-100 aria-pressed:text-amber-900"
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
      </main>
      {openEntry && <GlossarySheet entry={openEntry} onClose={() => setOpenId(undefined)} />}
    </>
  );
}
