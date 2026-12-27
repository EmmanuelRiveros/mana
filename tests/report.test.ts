import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANGUAGES, MESSAGES } from '../src/i18n';
import {
  formatReport,
  getReportMailto,
  MAX_COMMENT_LENGTH,
  readReportChannels,
  REPORT_CATEGORIES,
  type Report,
  type ReportDetails,
} from '../src/lib/report';

const { es, en, pt } = MESSAGES;
const DETAILS: ReportDetails = {
  language: 'es',
  installed: false,
  screen: { width: 393, height: 851 },
  time: new Date(2026, 11, 27, 9, 5),
};
const EXERCISE = { id: 'g1-l1-e3', index: 2, total: 4 };
const LESSON = { routeId: 'genesis', lessonId: 'g1-l1' };

test('sin contexto lleva el tipo, el comentario y los datos del dispositivo', () => {
  const report: Report = { category: 'idea', comment: '  Más salmos.\nGracias  ', details: DETAILS };
  assert.equal(
    formatReport(report, es),
    `Aviso sobre Maná: Idea / sugerencia

Más salmos.
Gracias

Datos técnicos
Idioma: es
Abierta en: Navegador
Pantalla: 390 × 850
Fecha y hora: 2026-12-27 09:05`,
  );
});

test('desde una lección dice la ruta, la lección y el ejercicio, en el idioma activo', () => {
  const report = (language: 'en' | 'pt'): Report => ({
    category: 'text',
    comment: '',
    details: { ...DETAILS, language, installed: true, place: { source: LESSON, exercise: EXERCISE } },
  });
  assert.equal(
    formatReport(report('en'), en),
    `Maná feedback: Text or answer

Technical details
Language: en
Opened in: Installed app
Screen: 390 × 850
Date and time: 2026-12-27 09:05
Route: genesis
Lesson: g1-l1
Exercise: 3 of 4 (g1-l1-e3)`,
  );
  assert.match(
    formatReport(report('pt'), pt),
    /\nRota: genesis\nLição: g1-l1\nExercício: 3 de 4 \(g1-l1-e3\)$/,
  );
});

test('la intro no lleva ejercicio, y el versículo del día lleva su id en lugar de la lección', () => {
  const withPlace = (place: ReportDetails['place']) =>
    formatReport({ category: 'media', comment: '', details: { ...DETAILS, place } }, es);
  assert.match(withPlace({ source: LESSON }), /\nLección: g1-l1$/);
  const verse = withPlace({ source: { verseId: 'dv-salmo-23-1' }, exercise: EXERCISE });
  assert.match(verse, /\nVersículo del día: dv-salmo-23-1\nEjercicio: /);
  assert.doesNotMatch(verse, /Lección|Ruta/);
  // La práctica de recuperación mezcla ejercicios: solo se sabe cuál es.
  assert.match(withPlace({ exercise: EXERCISE }), /09:05\nEjercicio: 3 de 4 \(g1-l1-e3\)$/);
});

test('sin datos técnicos ni comentario queda solo el tipo', () => {
  for (const language of LANGUAGES)
    for (const category of REPORT_CATEGORIES) {
      const t = MESSAGES[language];
      const text = formatReport({ category, comment: ' \n ', details: null }, t);
      assert.equal(text, t.report.subject(t.report.categories[category]));
    }
});

test('sin variables de entorno, o con valores que no sirven, no hay formulario ni correo', () => {
  const none = { formUrl: null, email: null };
  assert.deepEqual(readReportChannels({}), none);
  assert.deepEqual(readReportChannels({ url: ' ', email: '' }), none);
  for (const url of ['forms.gle/abc', 'javascript:alert(1)', 'https://', '#'])
    assert.equal(readReportChannels({ url }).formUrl, null, url);
  for (const email of [
    'avisos',
    'avisos@',
    '@example.com',
    'a@example.com?bcc=b@example.com',
    'a b@example.com',
  ])
    assert.equal(readReportChannels({ email }).email, null, email);
});

test('cada variable de entorno activa solo su botón', () => {
  const url = 'https://tally.so/r/ejemplo?origen=mana';
  const email = 'avisos@example.com';
  assert.deepEqual(readReportChannels({ url: ` ${url} ` }), { formUrl: url, email: null });
  assert.deepEqual(readReportChannels({ email }), { formUrl: null, email });
  assert.deepEqual(readReportChannels({ url, email }), { formUrl: url, email });
});

test('el correo lleva el asunto y el mensaje completo, también con símbolos', () => {
  const report: Report = { category: 'other', comment: '¿50 % & más?\n#1 + «ñ»', details: DETAILS };
  const link = new URL(getReportMailto('avisos+mana@example.com', report, es));
  assert.equal(link.protocol, 'mailto:');
  assert.equal(decodeURIComponent(link.pathname), 'avisos+mana@example.com');
  assert.deepEqual([...link.searchParams.keys()], ['subject', 'body']);
  assert.equal(link.searchParams.get('subject'), 'Aviso sobre Maná: Otro');
  assert.equal(link.searchParams.get('body'), formatReport(report, es).replaceAll('\n', '\r\n'));
});

test('un comentario largo con acentos no hace un correo desmedido', () => {
  const report: Report = { category: 'text', comment: 'á'.repeat(MAX_COMMENT_LENGTH), details: DETAILS };
  assert.ok(getReportMailto('avisos@example.com', report, es).length < 4000);
});
