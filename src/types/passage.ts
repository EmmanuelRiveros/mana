/** Un pasaje citado en una lección, para leerlo sin salir de ella. Sale de `public/passages/{idioma}.json`. */
export interface Passage {
  /** La referencia sin idioma, igual en todos. Ej. "LUK 23:33-53". La calcula `getPassageId`. */
  id: string;
  /** La cita tal como aparece en la lección. Ej. "Lucas 23:33-53". */
  refLabel: string;
  /** La Biblia de la que sale, como se muestra en el panel. */
  translation: string;
  /** Todos los versículos del rango, en orden y con su texto literal. */
  verses: { verse: number; text: string }[];
  /** Los versículos que se destacan en un rango largo. Se configuran en `src/data/passageHighlights.json`. */
  highlightVerses?: number[];
}
