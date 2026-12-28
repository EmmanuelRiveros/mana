import type { ReactNode } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import type { About } from '../../types/about';
import type { Artwork } from '../../types/artwork';
import { Modal } from '../layout/Modal';

interface AboutDialogProps {
  about: About;
  artworks: Artwork[];
  onClose: () => void;
}

export function AboutDialog({ about, artworks, onClose }: AboutDialogProps) {
  const { bible } = about;
  const t = useMessages();
  return (
    <Modal title={t.about.title(about.appName)} onClose={onClose}>
      <p>{about.summary}</p>

      <Section title={t.about.bible}>
        <p>
          <strong>
            {bible.name} ({bible.abbreviation}).
          </strong>{' '}
          {bible.description}
        </p>
        <p>{bible.changesNote}</p>
      </Section>

      <Section title={t.about.credits}>
        {bible.credits.map((line) => (
          <p key={line} className="wrap-anywhere">
            {line}
          </p>
        ))}
        <p>
          {t.about.license} <ExternalLink href={bible.licenseUrl}>{bible.licenseName}</ExternalLink>
        </p>
        <p>
          <ExternalLink href={bible.sourceUrl}>{t.about.readBible(bible.abbreviation)}</ExternalLink>
        </p>
        <p>{bible.noEndorsementNote}</p>
      </Section>

      <Section title={t.about.artworks}>
        <p>{about.artworksNote}</p>
        <ul className="space-y-2">
          {artworks.map(({ id, title, artist, year, sourceName, sourceUrl, license }) => (
            <li key={id}>
              <cite className="font-bold">{title}</cite> · {artist} · {year}.{' '}
              <ExternalLink href={sourceUrl}>
                {sourceName}, {t.artwork.licenses[license]}
              </ExternalLink>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t.about.maps}>
        <p>{about.map.note}</p>
        <p>
          <ExternalLink href={about.map.sourceUrl}>
            {about.map.sourceName}, {about.map.licenseName}
          </ExternalLink>
        </p>
      </Section>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 border-t-2 border-stone-200 pt-4">
      <h3 className="font-bold">{title}</h3>
      {children}
    </section>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-amber-800 underline underline-offset-2">
      {children}
    </a>
  );
}
