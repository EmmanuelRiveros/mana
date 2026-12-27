/**
 * Descarga la Bíblia Livre de eBible.org y la guarda en sources/blivre.json, sin notas al pie ni títulos.
 * Ya viene hecho; solo hace falta repetirlo si cambia la fuente: npm run import:blivre [-- archivo-local.zip]
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';

const SOURCE = 'https://ebible.org/Scriptures/porbr2018_usfm.zip';
/**
 * Huella de los 66 libros revisados, uno tras otro. No es la del .zip, que eBible.org vuelve a crear a menudo con el
 * mismo texto. Si no coincide, el texto ha cambiado: revísalo antes de actualizarla.
 */
const SHA256 = 'd77102f887521fbbd4bc884df1eb3876a53ba5f74735849461be8381b232127e';

/**
 * Erratas evidentes de la fuente, que se corrigen al importar. La licencia obliga a indicar los cambios: cada una debe
 * estar también en `changesNote` de src/data/pt/about.json y en la sección 9 del SPEC.
 */
const CORRECTIONS: { verse: string; wrong: string; right: string }[] = [
  { verse: 'JOS 6:20', wrong: 'Logo obedecemos povo subiu', right: 'Logo o povo subiu' },
];

async function readSource(localPath: string | undefined): Promise<Buffer> {
  if (localPath) return readFile(localPath);
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`No se pudo descargar la fuente: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

/** Los archivos .usfm de un .zip, en orden. Lee su índice, que está al final. */
function readBooks(zip: Buffer): string[] {
  const books: { name: string; text: string }[] = [];
  const end = zip.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (end < 0) throw new Error('La fuente no es un archivo .zip.');
  let entry = zip.readUInt32LE(end + 16);
  for (let left = zip.readUInt16LE(end + 10); left > 0; left--) {
    const nameLength = zip.readUInt16LE(entry + 28);
    const name = zip.toString('utf8', entry + 46, entry + 46 + nameLength);
    if (name.endsWith('.usfm')) {
      const header = zip.readUInt32LE(entry + 42);
      const start = header + 30 + zip.readUInt16LE(header + 26) + zip.readUInt16LE(header + 28);
      const data = zip.subarray(start, start + zip.readUInt32LE(entry + 20));
      const isCompressed = zip.readUInt16LE(entry + 10) !== 0;
      books.push({ name, text: (isCompressed ? inflateRawSync(data) : data).toString('utf8') });
    }
    entry += 46 + nameLength + zip.readUInt16LE(entry + 30) + zip.readUInt16LE(entry + 32);
  }
  return books.sort((a, b) => (a.name < b.name ? -1 : 1)).map(({ text }) => text);
}

const books = readBooks(await readSource(process.argv[2]));
const hash = createHash('sha256').update(books.join('')).digest('hex');
if (hash !== SHA256) throw new Error(`La fuente no es la revisada. Huella recibida: ${hash}`);

const verses: Record<string, string> = {};
for (const book of books) {
  const code = /^\W*\\id (\w+)/.exec(book)![1];
  const text = book
    // Notas al pie y referencias cruzadas.
    .replace(/\s*\\f .*?\\f\*/gs, '')
    .replace(/\s*\\rq .*?\\rq\*/gs, '')
    // Encabezados y títulos de los salmos.
    .replace(/^\\(?:id|ide|h|toc\d|mt\d|d)\b.*$/gm, '');
  for (const [, chapter, content] of text.matchAll(/\\c (\d+)(.*?)(?=\\c |$)/gs)) {
    for (const [, verse, raw] of content.matchAll(/\\v (\d+)(.*?)(?=\\v |$)/gs)) {
      const clean = raw
        .replace(/\\\w+\*?/g, '')
        .replace(/\s+/g, ' ')
        // Al quitar marcas y notas puede quedar un espacio antes de la puntuación.
        .replace(/ (?=[,.;:?!)])/g, '')
        // Y otro antes del pronombre de un verbo: "Ensina -nos".
        .replace(/(?<=\p{L}) (?=-(?:me|te|se|nos|vos|lhes?|l?[oa]s?)(?!\p{L}))/gu, '')
        // Las letras hebreas del Salmo 119 son títulos: "(Nun): Tua palavra…".
        .replace(/^ ?\(\p{L}+\): (?=\p{Lu})/u, '')
        .trim();
      if (clean) verses[`${code} ${chapter}:${verse}`] = clean;
    }
  }
}

for (const { verse, wrong, right } of CORRECTIONS) {
  if (!verses[verse]?.includes(wrong)) {
    throw new Error(`${verse} ya no dice «${wrong}». Si la fuente lo corrigió, quita esa corrección.`);
  }
  verses[verse] = verses[verse].replace(wrong, right);
}

await writeFile(new URL('../sources/blivre.json', import.meta.url), JSON.stringify(verses) + '\n');
console.log(`${Object.keys(verses).length} versículos guardados.`);
