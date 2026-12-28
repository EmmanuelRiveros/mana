import type { Language } from '../i18n';
import type { Passage } from '../types/passage';
import { getPassageId } from './reference';

/** Un archivo por idioma, que se pide una sola vez, al abrir la primera lección. */
const files = new Map<Language, Promise<Passage[]>>();

async function fetchPassages(language: Language): Promise<Passage[]> {
  const response = await fetch(`${import.meta.env.BASE_URL}passages/${language}.json`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** Los pasajes de un idioma. Si falla, por ejemplo sin conexión, la siguiente llamada lo vuelve a intentar. */
export function loadPassages(language: Language): Promise<Passage[]> {
  let file = files.get(language);
  if (!file) {
    file = fetchPassages(language);
    files.set(language, file);
    file.catch(() => files.delete(language));
  }
  return file;
}

/** El pasaje de una cita, o undefined si no está entre los extraídos. */
export function findPassage(passages: Passage[], reference: string, language: Language): Passage | undefined {
  const id = getPassageId(reference, language);
  return passages.find((passage) => passage.id === id);
}
