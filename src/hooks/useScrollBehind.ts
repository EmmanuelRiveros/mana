import { useEffect, type RefObject } from 'react';

/** Píxeles que hay que moverse para que sea un desplazamiento. Por debajo, un dedo que tiembla sigue siendo un toque. */
const SCROLL_DISTANCE = 6;

/** Si algo dentro del panel, como una explicación larga, aún puede moverse hacia ese lado. */
function canScrollInside(target: EventTarget | null, panel: HTMLElement, delta: number) {
  for (
    let element = target as Element | null;
    element && element !== panel;
    element = element.parentElement
  ) {
    if (!/auto|scroll/.test(getComputedStyle(element).overflowY)) continue;
    const room = element.scrollHeight - element.clientHeight;
    if (delta > 0 ? element.scrollTop < room - 1 : element.scrollTop > 0) return true;
  }
  return false;
}

/**
 * Deslizar el dedo o la rueda sobre un panel fijo desplaza el contenido de la lección, que queda detrás. En una
 * pantalla pequeña el panel ocupa la mitad, y el gesto suele empezar ahí. Lo que se desplaza dentro del panel va primero.
 */
export function useScrollBehind(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const panel = ref.current;
    const screen = panel?.closest('dialog');
    if (!panel || !screen) return;

    const scrollBehind = (delta: number) => {
      const scroller = screen.querySelector('[data-scroller]');
      if (scroller) scroller.scrollTop += delta;
    };
    /** El visor de un cuadro se abre dentro del panel, pero es otra pantalla. */
    const isOnPanel = ({ target }: Event) => (target as Element).closest('dialog') === screen;

    /** El dedo que se sigue. `scrolling` falta hasta saber si el gesto mueve el contenido de detrás. */
    let finger: { x: number; y: number; scrolling?: boolean } | undefined;

    function onTouchStart(event: TouchEvent) {
      const [touch] = event.touches;
      // Con dos dedos se amplía la pantalla.
      finger =
        event.touches.length === 1 && isOnPanel(event) ? { x: touch.clientX, y: touch.clientY } : undefined;
    }

    function onTouchMove(event: TouchEvent) {
      if (!finger) return;
      const { clientX, clientY } = event.touches[0];
      const delta = finger.y - clientY;
      if (finger.scrolling === undefined) {
        const sideways = Math.abs(clientX - finger.x);
        if (Math.max(Math.abs(delta), sideways) < SCROLL_DISTANCE) return;
        finger.scrolling = Math.abs(delta) > sideways && !canScrollInside(event.target, panel!, delta);
      }
      if (!finger.scrolling) return;
      // Así el navegador no recarga la página al tirar hacia abajo, ni pulsa el botón al levantar el dedo.
      if (event.cancelable) event.preventDefault();
      scrollBehind(delta);
      finger.y = clientY;
    }

    function onWheel(event: WheelEvent) {
      // Con Ctrl se amplía la pantalla.
      if (event.ctrlKey || !isOnPanel(event) || canScrollInside(event.target, panel!, event.deltaY)) return;
      const isInLines = event.deltaMode === WheelEvent.DOM_DELTA_LINE;
      scrollBehind(event.deltaY * (isInLines ? 16 : 1));
    }

    panel.addEventListener('touchstart', onTouchStart, { passive: true });
    // React lo registra como pasivo, y entonces no se puede cancelar.
    panel.addEventListener('touchmove', onTouchMove, { passive: false });
    panel.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      panel.removeEventListener('touchstart', onTouchStart);
      panel.removeEventListener('touchmove', onTouchMove);
      panel.removeEventListener('wheel', onWheel);
    };
  }, [ref]);
}
