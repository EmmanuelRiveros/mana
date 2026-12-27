import { useEffect, useRef, useState } from 'react';
import { useLanguage, useMessages } from '../../hooks/useLanguage';
import { copyText } from '../../lib/clipboard';
import { isInstalled } from '../../lib/device';
import {
  formatReport,
  getReportMailto,
  getReportRows,
  MAX_COMMENT_LENGTH,
  readReportChannels,
  REPORT_CATEGORIES,
  type Report,
  type ReportCategory,
  type ReportDetails,
  type ReportPlace,
} from '../../lib/report';
import { Button, ButtonLink } from '../layout/Button';
import { Modal } from '../layout/Modal';

const CHANNELS = readReportChannels({
  url: import.meta.env.VITE_FEEDBACK_URL,
  email: import.meta.env.VITE_FEEDBACK_EMAIL,
});

interface ReportDialogProps {
  /** Si se abre desde una práctica, la pantalla en la que estaba. */
  place?: ReportPlace;
  onClose: () => void;
}

/** Prepara una sugerencia o el aviso de un error. No envía nada: la persona lo copia o abre su correo. */
export function ReportDialog({ place, onClose }: ReportDialogProps) {
  const messages = useMessages();
  const t = messages.report;
  const language = useLanguage();
  // Se leen al abrir: así lo que se ve es justo lo que se copia, aunque el teclado cambie el alto de la pantalla.
  const [details] = useState<ReportDetails>(() => ({
    language,
    installed: isInstalled(),
    screen: { width: window.innerWidth, height: window.innerHeight },
    time: new Date(),
    place,
  }));
  const [category, setCategory] = useState<ReportCategory>(place ? 'text' : 'idea');
  const [comment, setComment] = useState('');
  const [attached, setAttached] = useState(true);
  const report: Report = { category, comment, details: attached ? details : null };
  const text = formatReport(report, messages);
  /** El último intento de copiar. Si el mensaje cambia después, su aviso ya no vale. */
  const [attempt, setAttempt] = useState<{ text: string; copied: boolean } | null>(null);
  const result = attempt?.text === text ? attempt : null;
  const outcome = useRef<HTMLDivElement>(null);

  // En una pantalla baja, la confirmación puede quedar por debajo del borde.
  useEffect(() => {
    if (attempt) outcome.current?.scrollIntoView({ block: 'nearest' });
  }, [attempt]);

  return (
    <Modal title={t.title} onClose={onClose}>
      <fieldset>
        <legend className="font-bold">{t.category}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {REPORT_CATEGORIES.map((id) => (
            <label
              key={id}
              className="relative grid min-h-12 cursor-pointer place-items-center rounded-xl border-2 border-stone-200 bg-white px-2 py-1 text-center leading-tight font-bold text-stone-600 has-checked:border-amber-500 has-checked:bg-amber-100 has-checked:text-amber-900 has-focus-visible:ring-2 has-focus-visible:ring-amber-500"
            >
              <input
                type="radio"
                name="report-category"
                value={id}
                checked={id === category}
                onChange={() => setCategory(id)}
                className="sr-only"
              />
              {t.categories[id]}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block font-bold">
        {t.comment}
        <textarea
          value={comment}
          rows={3}
          maxLength={MAX_COMMENT_LENGTH}
          onChange={(event) => setComment(event.target.value)}
          className="mt-2 block w-full resize-none border-2 border-stone-300 bg-white px-4 py-3 text-base font-normal"
        />
      </label>

      <section className="rounded-2xl bg-stone-100 px-4 py-3 text-sm">
        <label className="flex min-h-8 cursor-pointer items-center gap-3 font-bold">
          <input
            type="checkbox"
            checked={attached}
            onChange={(event) => setAttached(event.target.checked)}
            className="size-5 shrink-0 accent-amber-600"
          />
          {t.attach}
        </label>
        <p className="mt-1 text-stone-600">{t.privacy}</p>
        {attached && (
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
            {getReportRows(details, messages).map(({ label, value }) => (
              <div key={label} className="contents">
                <dt className="text-stone-600">{label}</dt>
                <dd className="wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <div className="space-y-3">
        <Button onClick={async () => setAttempt({ text, copied: await copyText(text) })}>{t.copy}</Button>
        <div ref={outcome} className="scroll-mb-4 space-y-3">
          {/* Siempre está presente: los lectores de pantalla solo anuncian lo que entra en una región que ya existía. */}
          <p
            role="status"
            className={`rounded-xl px-4 py-3 text-sm font-bold empty:sr-only ${result?.copied === false ? 'bg-amber-100 text-amber-950' : 'bg-emerald-100 text-emerald-950'}`}
          >
            {result && (result.copied ? t.copied : t.copyFailed)}
          </p>
          {result?.copied === false && (
            <textarea
              readOnly
              aria-label={t.message}
              value={text}
              rows={6}
              onFocus={(event) => event.currentTarget.select()}
              className="block w-full resize-none border-2 border-stone-300 bg-white px-4 py-3 text-base"
            />
          )}
        </div>
        {CHANNELS.formUrl && (
          <>
            <ButtonLink tone="neutral" href={CHANNELS.formUrl} target="_blank" rel="noreferrer">
              {t.openForm}
            </ButtonLink>
            <p className="text-center text-sm text-stone-600">{t.formHint}</p>
          </>
        )}
        {CHANNELS.email && (
          <ButtonLink tone="neutral" href={getReportMailto(CHANNELS.email, report, messages)}>
            {t.sendEmail}
          </ButtonLink>
        )}
      </div>
    </Modal>
  );
}
