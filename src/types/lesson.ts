export type ExerciseType =
  | 'fill_blank' // Completar la palabra que falta en un versículo
  | 'word_order' // Ordenar palabras para formar la frase (con parte ya colocada)
  | 'multiple_choice' // Pregunta de historia o contexto bíblico
  | 'true_false' // Mito o realidad bíblica
  | 'timeline_order' // Ordenar 3 o 4 sucesos cronológicamente
  | 'match_pairs'; // Emparejar 3 o 4 parejas

export interface BaseExercise {
  id: string;
  type: ExerciseType;
  prompt: string;
  /** Pasaje que respalda la respuesta. Ej. "Éxodo 14:14" o "Éxodo 14:21-22". */
  reference: string;
  /** Explicación breve que aparece tras responder. Lo que va entre “ ” es cita literal de `reference`. */
  explanation: string;
  /** Cuadro de `src/data/artworks.json` que ilustra la escena. Va siempre con `artworkPlacement`. */
  artworkId?: string;
  /** El cuadro sale solo después de responder, para no dar pistas. */
  artworkPlacement?: 'after_answer';
}

export interface FillBlankExercise extends BaseExercise {
  type: 'fill_blank';
  /** Texto antes y después del hueco. */
  sentenceParts: [string, string];
  options: string[];
  correctAnswer: string;
}

export interface WordOrderExercise extends BaseExercise {
  type: 'word_order';
  /** Fichas desordenadas que coloca la persona. No incluye las que ya salen puestas. */
  words: string[];
  /** La frase completa, en orden. */
  correctOrder: string[];
  /** Posiciones de `correctOrder` (desde 0) que ya salen colocadas. Sin este campo, se ordena todo. */
  prefilledIndexes?: number[];
}

export interface MultipleChoiceExercise extends BaseExercise {
  type: 'multiple_choice';
  options: string[];
  /** Posición de la respuesta correcta en `options`, desde 0. */
  correctIndex: number;
}

export interface TrueFalseExercise extends BaseExercise {
  type: 'true_false';
  statement: string;
  isTrue: boolean;
}

export interface TimelineOrderExercise extends BaseExercise {
  type: 'timeline_order';
  /** Sucesos en el orden en que se muestran (desordenados). */
  events: { id: string; label: string }[];
  correctOrderIds: string[];
}

export interface MatchPairsExercise extends BaseExercise {
  type: 'match_pairs';
  /** 3 o 4 parejas de textos cortos. La app desordena la segunda columna. */
  pairs: { id: string; left: string; right: string }[];
}

export type Exercise =
  | FillBlankExercise
  | WordOrderExercise
  | MultipleChoiceExercise
  | TrueFalseExercise
  | TimelineOrderExercise
  | MatchPairsExercise;

export interface Lesson {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  verseRef: string;
  /** Texto literal de la Biblia de su idioma: VBL en español, BSB en inglés y BLIVRE en portugués. */
  verseText: string;
  /** 2 o 3 líneas de contexto histórico antes de empezar. */
  contextNote: string;
  xpReward: number;
  /** Cuadro de `src/data/artworks.json` que ilustra la escena. Va siempre con `artworkPlacement`. */
  artworkId?: string;
  /** El cuadro sale en la intro, bajo el versículo. */
  artworkPlacement?: 'intro';
  exercises: Exercise[];
}

export interface Unit {
  id: string;
  title: string;
  description: string;
  colorTheme: string; // Ej. "amber", "emerald", "indigo"
  lessons: Lesson[];
}

/** En qué parte de la Biblia está un libro. Agrupa las rutas en el panel que las elige. */
export type Testament = 'old' | 'new';

/** Un libro de la Biblia. Su primera lección siempre está abierta, sin depender de las otras rutas. */
export interface Route {
  id: string;
  title: string;
  /** Código del libro en `src/lib/reference.ts`. Ej. "GEN". El `verseRef` de todas sus lecciones es de ese libro. */
  book: string;
  testament: Testament;
  /** Las unidades de la ruta, en orden. Cada unidad está en una sola ruta. */
  unitIds: string[];
}

export interface DailyVerse {
  id: string;
  /** Una fecha YYYY-MM-DD, o "default" para entrar en la rotación diaria. */
  dateKey: string;
  reference: string;
  /** Texto literal de la Biblia de su idioma: VBL en español, BSB en inglés y BLIVRE en portugués. */
  text: string;
  context: string;
  exercises: Exercise[];
}
