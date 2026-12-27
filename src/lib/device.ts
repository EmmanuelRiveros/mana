/** Si la app está abierta desde su ícono y no en una pestaña del navegador. */
export function isInstalled(): boolean {
  // `standalone` solo existe en iOS.
  const isOnHomeScreen = 'standalone' in navigator && navigator.standalone === true;
  return isOnHomeScreen || matchMedia('(display-mode: standalone)').matches;
}
