import { registerSW } from 'virtual:pwa-register';

/** Cada cuánto se comprueba si ya se puede recargar. */
const RETRY_MS = 1000;

/** Recargar con una lección, u otro panel, a medias haría perder lo que se lleva hecho. */
function whenNoDialogIsOpen(action: () => void) {
  if (!document.querySelector('dialog[open]')) action();
  else setTimeout(() => whenNoDialogIsOpen(action), RETRY_MS);
}

/** Guarda la app para usarla sin conexión y la actualiza sola cuando hay una versión nueva. */
export function keepAppUpdated() {
  const activateNewVersion = registerSW({
    onNeedRefresh: () => whenNoDialogIsOpen(() => void activateNewVersion()),
    // También llega cuando la activa otra pestaña, que no sabe si en esta hay una lección abierta.
    onNeedReload: () => whenNoDialogIsOpen(() => window.location.reload()),
    onRegisteredSW: (_url, registration) => {
      // Una app instalada puede pasar días sin recargarse: se busca versión nueva cada vez que se vuelve a ella.
      document.addEventListener('visibilitychange', () => {
        // Sin conexión falla, y se vuelve a intentar la próxima vez.
        if (document.visibilityState === 'visible') registration?.update().catch(() => {});
      });
    },
  });
}
