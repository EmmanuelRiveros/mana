import { registerSW } from 'virtual:pwa-register';

/** Cada cuánto se comprueba si ya se puede recargar. */
const RETRY_MS = 1000;

/** Recargar con una lección, u otro panel, a medias haría perder lo que se lleva hecho. */
function whenNoDialogIsOpen(action: () => void) {
  if (!document.querySelector('dialog[open]')) action();
  else setTimeout(() => whenNoDialogIsOpen(action), RETRY_MS);
}

/**
 * Recarga la página cuando la app pasa a otra versión, la active esta pestaña u otra, que no sabe si aquí
 * hay una lección abierta. Se escucha al navegador porque `registerSW` solo avisa si esta pestaña llegó a
 * ver la versión nueva en espera, y otra puede activarla antes.
 */
function reloadOnNewVersion() {
  // Sin conexión segura el navegador no lo ofrece.
  if (!('serviceWorker' in navigator)) return;
  let hasVersion = navigator.serviceWorker.controller !== null;
  let isReloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // En la primera visita la app solo queda guardada: la página ya es la última versión.
    if (hasVersion && !isReloading) {
      isReloading = true;
      whenNoDialogIsOpen(() => window.location.reload());
    }
    hasVersion = true;
  });
}

/** Guarda la app para usarla sin conexión y la actualiza sola cuando hay una versión nueva. */
export function keepAppUpdated() {
  reloadOnNewVersion();
  const activateNewVersion = registerSW({
    onNeedRefresh: () => whenNoDialogIsOpen(() => void activateNewVersion()),
    // Sin esto recargaría al momento, aunque hubiera una lección abierta. Ya lo hace `reloadOnNewVersion`.
    onNeedReload: () => {},
    onRegisteredSW: (_url, registration) => {
      // Una app instalada puede pasar días sin recargarse: se busca versión nueva cada vez que se vuelve a ella.
      document.addEventListener('visibilitychange', () => {
        // Sin conexión falla, y se vuelve a intentar la próxima vez.
        if (document.visibilityState === 'visible') registration?.update().catch(() => {});
      });
    },
  });
}
