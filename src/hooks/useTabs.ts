import { useLayoutEffect, useRef, useState } from 'react';
import type { Tab } from '../components/layout/BottomNav';

/** Pestaña abierta. Al volver a una, la página queda a la altura en la que se dejó. */
export function useTabs() {
  const [tab, setTab] = useState<Tab>('learn');
  const scrollByTab = useRef<Partial<Record<Tab, number>>>({});

  // Con llaves: en los navegadores recientes scrollTo devuelve una promesa, y React solo admite funciones.
  useLayoutEffect(() => {
    window.scrollTo(0, scrollByTab.current[tab] ?? 0);
  }, [tab]);

  function openTab(next: Tab) {
    scrollByTab.current[tab] = window.scrollY;
    setTab(next);
  }

  /** Vuelve al principio de Aprender y olvida las alturas guardadas. */
  function restart() {
    scrollByTab.current = {};
    setTab('learn');
  }

  return { tab, openTab, restart };
}
