interface PageHeaderProps {
  title: string;
  /** Dato breve a la derecha. Ej. "4 de 12". */
  detail?: string;
}

/** Cabecera fija de las pestañas que no muestran el HUD. */
export function PageHeader({ title, detail }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-10 flex min-h-15 items-center justify-between gap-3 border-b-2 border-stone-200 bg-cream px-5">
      <h2 className="text-xl font-bold">{title}</h2>
      {detail && <p className="font-bold text-stone-600">{detail}</p>}
    </header>
  );
}
