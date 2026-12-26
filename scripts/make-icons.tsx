/**
 * Dibuja los íconos de la app y la imagen para compartir a partir de la paloma de `Mascot.tsx`.
 * Ya están hechos en public/; solo hace falta repetirlo si cambia la paloma o el fondo: npm run make:icons
 */
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { Mascot } from '../src/components/Mascot';

/** amber-700, el mismo color de la primera unidad. */
const BACKGROUND = '#b45309';
const PUBLIC = new URL('../public/', import.meta.url);

const dove = renderToStaticMarkup(<Mascot mood="neutral" />)
  .replace(/^<svg[^>]*>/, '')
  .replace(/<\/svg>$/, '');

/**
 * Ícono cuadrado de 120 unidades de lado. `scale` es el tamaño de la paloma, y `radius`, el de las esquinas.
 * La paloma ocupa de x 5 a 115 y de y 15 a 112: se mueve un poco para que quede centrada a la vista.
 */
function icon(scale: number, radius: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="${radius}" fill="${BACKGROUND}"/><g transform="translate(60 60) scale(${scale}) translate(-60 -63)">${dove}</g></svg>`;
}

/** Vista previa de los enlaces compartidos, de 1200 x 630. */
const shareImage = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#faf9f6"/>
  <rect y="606" width="1200" height="24" fill="${BACKGROUND}"/>
  <g transform="translate(110 125) scale(3.1)">${dove}</g>
  <g font-family="Inter, system-ui, sans-serif">
    <text x="540" y="310" font-size="150" font-weight="800" fill="#7b3306">Maná</text>
    <text x="546" y="385" font-size="42" fill="#44403b">Historias de la Biblia</text>
    <text x="546" y="440" font-size="42" fill="#44403b">en ratos cortos</text>
  </g>
</svg>`;

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();

async function savePng(file: string, svg: string, width: number, height = width) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<style>body { margin: 0 } svg { display: block }</style>${svg}`);
  await page.screenshot({ path: fileURLToPath(new URL(file, PUBLIC)), omitBackground: true });
}

await writeFile(new URL('favicon.svg', PUBLIC), `${icon(0.88, 26)}\n`);
await savePng('icon-192.png', icon(0.82, 26), 192);
await savePng('icon-512.png', icon(0.82, 26), 512);
// Android recorta los «maskable» con su propia forma: la paloma va dentro del círculo central del 80 %.
await savePng('icon-maskable-512.png', icon(0.66, 0), 512);
// iOS redondea las esquinas y pone en negro lo transparente: el fondo llega hasta el borde.
await savePng('apple-touch-icon.png', icon(0.78, 0), 180);
await savePng('share.png', shareImage, 1200, 630);
await browser.close();
console.log('Íconos guardados en public/.');
