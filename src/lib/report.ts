import type { Language, Messages } from '../i18n';
import { toDateKey } from './date';

/** El aviso que una persona copia o envía: una sugerencia o un error. La app no lo manda ni lo guarda. */

export const REPORT_CATEGORIES = ['text', 'media', 'idea', 'other'] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

/** Con más texto, algunos programas de correo cortan los enlaces `mailto:`. */
export const MAX_COMMENT_LENGTH = 500;

/** De dónde salen los ejercicios que se están haciendo. La práctica de recuperación los mezcla y no tiene origen. */
export type StudySource = { routeId: string; lessonId: string } | { verseId: string };

/** En qué pantalla de una práctica se abrió el aviso. */
export interface ReportPlace {
  source?: StudySource;
  /** Falta en la intro. `index` es su posición en la práctica, desde 0. */
  exercise?: { id: string; index: number; total: number };
}

/** Datos técnicos del aviso. Aquí no entran el nombre ni el progreso. */
export interface ReportDetails {
  language: Language;
  installed: boolean;
  screen: { width: number; height: number };
  time: Date;
  place?: ReportPlace;
}

export interface Report {
  category: ReportCategory;
  comment: string;
  /** Null si la persona prefiere no adjuntarlos. */
  details: ReportDetails | null;
}

/** Basta con saber si es un teléfono chico o una computadora, no la medida exacta. */
const roundSize = (pixels: number) => Math.round(pixels / 10) * 10;

function formatTime(time: Date): string {
  const [hours, minutes] = [time.getHours(), time.getMinutes()].map((part) => String(part).padStart(2, '0'));
  return `${toDateKey(time)} ${hours}:${minutes}`;
}

/** Los datos técnicos, tal como se enseñan en el panel y se escriben en el mensaje. */
export function getReportRows(details: ReportDetails, { report: t }: Messages) {
  const { language, installed, screen, time, place } = details;
  const { source, exercise } = place ?? {};
  const rows = [
    { label: t.data.language, value: language },
    { label: t.data.openedIn, value: installed ? t.data.installed : t.data.browser },
    { label: t.data.screen, value: `${roundSize(screen.width)} × ${roundSize(screen.height)}` },
    { label: t.data.time, value: formatTime(time) },
  ];
  if (source && 'lessonId' in source)
    rows.push(
      { label: t.data.route, value: source.routeId },
      { label: t.data.lesson, value: source.lessonId },
    );
  if (source && 'verseId' in source) rows.push({ label: t.data.verse, value: source.verseId });
  if (exercise)
    rows.push({
      label: t.data.exercise,
      value: t.data.exercisePosition(exercise.index + 1, exercise.total, exercise.id),
    });
  return rows;
}

export function formatReportSubject(category: ReportCategory, { report: t }: Messages): string {
  return t.subject(t.categories[category]);
}

/** El mensaje completo, en texto sin formato para que se lea igual en cualquier chat. */
export function formatReport({ category, comment, details }: Report, messages: Messages): string {
  const parts = [formatReportSubject(category, messages)];
  const trimmed = comment.trim();
  if (trimmed) parts.push(trimmed);
  if (details) {
    const rows = getReportRows(details, messages).map(({ label, value }) => `${label}: ${value}`);
    parts.push([messages.report.dataTitle, ...rows].join('\n'));
  }
  return parts.join('\n\n');
}

export interface ReportChannels {
  formUrl: string | null;
  email: string | null;
}

/** Lee la configuración opcional. Un valor vacío o mal escrito vale como si no estuviera, para no dar un enlace roto. */
export function readReportChannels(env: { url?: string; email?: string }): ReportChannels {
  const url = env.url?.trim() ?? '';
  const email = env.email?.trim() ?? '';
  return {
    formUrl: /^https?:\/\//i.test(url) && URL.canParse(url) ? url : null,
    email: /^[^\s@?&,;:<>"]+@[^\s@?&,;:<>"]+\.[^\s@?&,;:<>"]+$/.test(email) ? email : null,
  };
}

/** Enlace que abre el correo con el aviso ya escrito. */
export function getReportMailto(email: string, report: Report, messages: Messages): string {
  const subject = encodeURIComponent(formatReportSubject(report.category, messages));
  // Un enlace `mailto:` separa las líneas con CRLF.
  const body = encodeURIComponent(formatReport(report, messages).replace(/\r?\n/g, '\r\n'));
  return `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${subject}&body=${body}`;
}
