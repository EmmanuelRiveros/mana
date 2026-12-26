/**
 * Descarga la Berean Standard Bible y la guarda en sources/bsb.json, sin notas al pie ni títulos.
 * Ya viene hecho; solo hace falta repetirlo si cambia la fuente: npm run import:bsb
 */
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

/** La dirección señala una copia fija, así que el texto no cambia solo. */
const SOURCE =
  'https://raw.githubusercontent.com/Asjas/berean-standard-bible/aabb369a94299af1dad57b7bda1fb6b7702a31e4/public/bsb_usfm';
/** Huella de los 66 archivos revisados, uno tras otro. */
const SHA256 = 'f6f6453545e9ea10dcae44e5e707d4e05aaa4627a5842e00c2f661929242a2c0';

/** Un archivo por libro, con su número y su código. El Nuevo Testamento empieza en el 41. */
const OLD_TESTAMENT =
  'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL';
const NEW_TESTAMENT =
  'MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV';
const books = [
  ...OLD_TESTAMENT.split(' ').map((code, index) => ({ code, number: index + 1 })),
  ...NEW_TESTAMENT.split(' ').map((code, index) => ({ code, number: index + 41 })),
];

const files = await Promise.all(
  books.map(async ({ code, number }) => {
    const response = await fetch(`${SOURCE}/${String(number).padStart(2, '0')}${code}BSB.SFM`);
    if (!response.ok) throw new Error(`No se pudo descargar ${code}: HTTP ${response.status}`);
    return response.text();
  }),
);
const hash = createHash('sha256').update(files.join('')).digest('hex');
if (hash !== SHA256) throw new Error(`La fuente no es la revisada. Huella recibida: ${hash}`);

const verses: Record<string, string> = {};
for (const [index, { code }] of books.entries()) {
  const text = files[index]
    .replace(/\s*\\f .*?\\f\*/gs, '')
    // Encabezados, subtítulos, referencias paralelas y títulos de los salmos.
    .replace(/^\\(?:id|h|toc\d|mt\d|ms|mr|s\d|r|d|qa)\b.*$/gm, '');
  for (const [, chapter, content] of text.matchAll(/\\c (\d+)(.*?)(?=\\c |$)/gs)) {
    for (const [, verse, raw] of content.matchAll(/\\v (\d+)(.*?)(?=\\v |$)/gs)) {
      const clean = raw
        .replace(/\\\w+\*?/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (clean) verses[`${code} ${chapter}:${verse}`] = clean;
    }
  }
}

await writeFile(new URL('../sources/bsb.json', import.meta.url), JSON.stringify(verses) + '\n');
console.log(`${Object.keys(verses).length} versículos guardados.`);
