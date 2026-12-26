/**
 * Descarga la Versión Biblia Libre y la guarda en sources/vbl.json, sin notas al pie ni títulos.
 * Ya viene hecho; solo hace falta repetirlo si cambia la fuente: npm run import:vbl [-- archivo-local.xml]
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const SOURCE = 'https://raw.githubusercontent.com/seven1m/open-bibles/master/spa-vbl.usfx.xml';
/** Huella del archivo revisado. Si no coincide, la fuente ha cambiado: revísala antes de actualizarla. */
const SHA256 = '51372a9bc58b97718bfa52dad601f77bda1eed0373f7cd00d6ae670ff3875cad';

async function readSource(localPath: string | undefined): Promise<Buffer> {
  if (localPath) return readFile(localPath);
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`No se pudo descargar la fuente: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const bytes = await readSource(process.argv[2]);
const hash = createHash('sha256').update(bytes).digest('hex');
if (hash !== SHA256) throw new Error(`La fuente no es la revisada. Huella recibida: ${hash}`);

const verses: Record<string, string> = {};
// Algunos versículos no llevan la marca de cierre <ve/>: se cortan donde empieza el siguiente.
const VERSE = /<v id="[^"]+" bcv="(\w+)\.(\d+)\.(\d+)" ?\/>(.*?)(?=<ve ?\/>|<v id=|<c id=|<\/book>)/gs;
for (const [, book, chapter, verse, raw] of bytes.toString('utf8').matchAll(VERSE)) {
  const text = raw
    .replace(/<(f|x|d|h)\b.*?<\/\1>/gs, '')
    .replace(/<p sfm="(?:s|ms|r|mt|sp)\d?".*?<\/p>/gs, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text) verses[`${book} ${chapter}:${verse}`] = text;
}

await writeFile(new URL('../sources/vbl.json', import.meta.url), JSON.stringify(verses, null, 0) + '\n');
console.log(`${Object.keys(verses).length} versículos guardados.`);
