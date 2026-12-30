import { readLastLesson, type LastLesson } from './continueLesson';
import { toDateKey } from './date';
import { migrateProgress, PROGRESS_VERSION } from './migrateProgress';
import { MAX_HEARTS, type Progress } from './progress';
import { updateLessonRoutes } from './routes';
import { CONTENT } from '../data';
import { AVATAR_IDS, MAX_NAME_LENGTH, type AvatarId, type Profile } from '../types/profile';

/** Copia del progreso en un archivo JSON, para guardarla o llevarla a otro dispositivo. */

const APP_ID = 'mana';
/** Una copia real pesa unos pocos KB. Así no se lee entero un archivo enorme elegido por error. */
export const MAX_FILE_BYTES = 1_000_000;

/** El nombre y el avatar solo vienen si el archivo los trae. */
export type SavedProgress = Progress & LastLesson & Partial<Profile>;

export type ImportError = 'not_mana' | 'newer_version' | 'damaged';
export type ImportResult =
  { ok: true; progress: SavedProgress; exportedAt: Date | null } | { ok: false; error: ImportError };

/** Ej. "mana-progreso-2026-12-27.json", con la fecha local. */
export const getExportFileName = (now: Date) => `mana-progreso-${toDateKey(now)}.json`;

/** Elige los datos uno a uno: el estado de la tienda también trae sus acciones. */
function pickProgress(state: Progress): Progress {
  return {
    xp: state.xp,
    streak: state.streak,
    bestStreak: state.bestStreak,
    lastStudyDate: state.lastStudyDate,
    hearts: state.hearts,
    heartsUpdatedAt: state.heartsUpdatedAt,
    completedLessonIds: state.completedLessonIds,
    lastDailyVerseDate: state.lastDailyVerseDate,
    completedVerseIds: state.completedVerseIds,
  };
}

export function serializeProgress(state: Progress & LastLesson & Profile, now: Date): string {
  const progress = {
    ...pickProgress(state),
    lastRouteId: state.lastRouteId,
    lastLessonId: state.lastLessonId,
    inProgressLesson: state.inProgressLesson,
    name: state.name,
    avatarId: state.avatarId,
  };
  return JSON.stringify(
    { app: APP_ID, version: PROGRESS_VERSION, exportedAt: now.toISOString(), progress },
    null,
    2,
  );
}

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((id) => typeof id === 'string' && id !== '');

/** Un día que existe, como AAAA-MM-DD. "2026-02-31" no vale. */
function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}
const isDateKeyOrNull = (value: unknown) => value === null || isDateKey(value);

/** Lo que guardan todas las versiones. Se comprueba antes de migrar, que da por buenos estos datos. */
const hasCommonFields = (data: Fields) =>
  isCount(data.xp) &&
  isCount(data.streak) &&
  isDateKeyOrNull(data.lastStudyDate) &&
  isCount(data.hearts) &&
  data.hearts <= MAX_HEARTS &&
  isCount(data.heartsUpdatedAt) &&
  isIdList(data.completedLessonIds) &&
  isDateKeyOrNull(data.lastDailyVerseDate);

/** El nombre y el avatar son opcionales, pero si vienen tienen que ser válidos. */
function readProfile({ name, avatarId }: Fields): Partial<Profile> | null {
  if (name !== undefined && typeof name !== 'string') return null;
  if (avatarId !== undefined && !AVATAR_IDS.includes(avatarId as AvatarId)) return null;
  return {
    ...(name !== undefined && { name: name.trim().slice(0, MAX_NAME_LENGTH) }),
    ...(avatarId !== undefined && { avatarId: avatarId as AvatarId }),
  };
}

function parseJson(text: string): unknown {
  try {
    // Algunos editores añaden una marca invisible al principio al guardar.
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return undefined;
  }
}

/** Lee una copia sin fiarse de ella: o devuelve un progreso que la app puede usar, o dice qué falla. */
export function parseProgressFile(text: string, now: Date): ImportResult {
  const fail = (error: ImportError): ImportResult => ({ ok: false, error });
  const file = parseJson(text);
  if (file === undefined) return fail('damaged');
  if (!isObject(file) || file.app !== APP_ID) return fail('not_mana');

  const { version, progress: data } = file;
  if (!isCount(version) || version === 0) return fail('damaged');
  if (version > PROGRESS_VERSION) return fail('newer_version');
  if (!isObject(data) || !hasCommonFields(data)) return fail('damaged');

  const migrated = migrateProgress(data, version);
  if (!isCount(migrated.bestStreak) || !isIdList(migrated.completedVerseIds)) return fail('damaged');
  const profile = readProfile(data);
  if (!profile) return fail('damaged');

  const exportedAt = typeof file.exportedAt === 'string' ? new Date(file.exportedAt) : null;
  return {
    ok: true,
    exportedAt: exportedAt && !Number.isNaN(exportedAt.getTime()) ? exportedAt : null,
    progress: {
      ...pickProgress(migrated),
      bestStreak: Math.max(migrated.bestStreak, migrated.streak),
      // Con una hora futura, por un reloj mal puesto, las vidas no se recuperarían hasta entonces.
      heartsUpdatedAt: Math.min(migrated.heartsUpdatedAt, now.getTime()),
      // Los repetidos contarían de más en las estadísticas y los logros.
      completedLessonIds: [...new Set(migrated.completedLessonIds)],
      completedVerseIds: [...new Set(migrated.completedVerseIds)],
      ...updateLessonRoutes(CONTENT.es.routes, CONTENT.es.units, readLastLesson(data)),
      ...profile,
    },
  };
}
