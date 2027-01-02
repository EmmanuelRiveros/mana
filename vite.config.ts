import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * Las redes sociales solo muestran la imagen de un enlace si su dirección está completa.
 * Vercel da el dominio de producción al compilar; fuera de Vercel se comparte sin imagen.
 */
function shareImage(domain = process.env.VERCEL_PROJECT_PRODUCTION_URL): Plugin {
  const og = (property: string, content: string): HtmlTagDescriptor => ({
    tag: 'meta',
    attrs: { property: `og:${property}`, content },
    injectTo: 'head',
  });
  return {
    name: 'mana-share-image',
    transformIndexHtml: () =>
      domain
        ? [
            og('url', `https://${domain}/`),
            og('image', `https://${domain}/share.png`),
            og('image:width', '1200'),
            og('image:height', '630'),
            og('image:alt', 'Maná, historias de la Biblia en ratos cortos'),
          ]
        : [],
  };
}

export default defineConfig({
  // Rutas relativas: funciona tanto en la raíz de un dominio como en una subcarpeta.
  base: './',
  build: {
    rolldownOptions: {
      // Las librerías y el contenido van en su propio archivo: así el de la app no crece con ellos.
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor', test: /node_modules/ },
            // Las lecciones son lo que más crece: separadas del resto, ningún archivo pasa de 500 kB.
            { name: 'lessons', test: /src[\\/]data[\\/](.+[\\/])?units\.json/ },
            { name: 'content', test: /src[\\/]data[\\/].+\.json/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    shareImage(),
    VitePWA({
      // La versión nueva espera a que `src/lib/appUpdate.ts` la active: con 'autoUpdate' cortaría una lección.
      registerType: 'prompt',
      injectRegister: false,
      manifestFilename: 'manifest.json',
      // El resto de public/ que hace falta sin conexión. Los íconos del manifest ya se incluyen solos.
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: {
        // Los audios y los cuadros pesan mucho para descargarlos al instalar: cada uno se guarda al usarlo. Los pasajes, igual.
        globIgnores: ['**/node_modules/**/*', 'audio/**', 'art/**', 'passages/**'],
        // Sin esto, los que se usan en la primera visita no se guardarían.
        clientsClaim: true,
        runtimeCaching: [
          {
            urlPattern: /\/audio\/.*\.mp3$/,
            handler: 'CacheFirst',
            options: {
              // Al rehacer audios ya publicados hay que cambiar el número, o se seguirían oyendo los guardados.
              cacheName: 'mana-audio-2',
              expiration: { maxAgeSeconds: 90 * 24 * 60 * 60, purgeOnQuotaError: true },
              // El tipo evita guardar la página principal si un servidor la envía en lugar de un audio que falta.
              cacheableResponse: { statuses: [200], headers: { 'Content-Type': 'audio/mpeg' } },
            },
          },
          {
            urlPattern: /\/art\/.*\.webp$/,
            handler: 'CacheFirst',
            options: {
              // Al cambiar una imagen ya publicada hay que subir el número, igual que con los audios.
              cacheName: 'mana-art-1',
              expiration: { maxAgeSeconds: 90 * 24 * 60 * 60, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [200], headers: { 'Content-Type': 'image/webp' } },
            },
          },
          {
            urlPattern: /\/passages\/\w+\.json$/,
            handler: 'CacheFirst',
            options: {
              // Al cambiar los pasajes ya publicados hay que subir el número, igual que con los audios.
              cacheName: 'mana-passages-3',
              expiration: { maxAgeSeconds: 90 * 24 * 60 * 60, purgeOnQuotaError: true },
              // Como con los audios, pero el tipo puede llevar detrás el juego de caracteres.
              plugins: [
                {
                  cacheWillUpdate: async ({ response }) =>
                    response.status === 200 &&
                    response.headers.get('Content-Type')?.startsWith('application/json')
                      ? response
                      : null,
                },
              ],
            },
          },
        ],
      },
      manifest: {
        name: 'Maná',
        short_name: 'Maná',
        description: 'Aprende la Biblia en sesiones de 2 a 5 minutos.',
        lang: 'es',
        id: './',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FAF9F6',
        theme_color: '#FAF9F6',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
