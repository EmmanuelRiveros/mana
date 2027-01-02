# SPEC.md — App de Aprendizaje Bíblico Gamificado (MVP)

## 1. Visión del Producto

Aplicación web mobile-first (PWA instalable) estilo Duolingo enfocada en aprender la Biblia en sesiones de 2 a 5 minutos. Combina dos pilares:

1. **Versículo del día:** Memorización activa y contexto histórico breve.
2. **Rutas de Historia Bíblica:** Una por libro de la Biblia, con un mapa progresivo de unidades con datos históricos, cronología y comprensión del texto.

**Texto bíblico base:** Versión Biblia Libre (VBL), escrita en español actual para que la entienda también quien lee la Biblia por primera vez. En inglés se usa la Berean Standard Bible (BSB) y en portugués, la Bíblia Livre (BLIVRE). Las licencias y los créditos están en la sección 9.

**Público:** Por ahora, jóvenes y adultos. Más adelante también gente mayor, con lectura en voz alta (TTS) y otras ayudas.

**Idiomas:** Español, inglés y portugués brasileño. La app sigue el idioma del dispositivo hasta que se elige otro en Perfil, y cambia la interfaz, las lecciones, los versículos y los créditos. El código no mezcla lógica con textos visibles: compara siempre por `id`, posición o tipo.

---

## 2. Stack Tecnológico (MVP)

- **Framework:** React + TypeScript + Vite
- **Estilos:** Tailwind CSS (diseño mobile-first, contenedor centrado `max-w-md` en escritorio para simular app móvil)
- **Estado y persistencia:** Zustand + `localStorage` (funcionamiento 100% offline-first)
- **Iconos:** `lucide-react`
- **Animaciones:** `framer-motion`, con transiciones nativas de Tailwind donde basten
- **Sonidos:** Web Audio API, sin archivos de audio
- **Lectura en voz alta:** archivos `.mp3` generados con Qwen3-TTS 1.7B Base y, donde falten, la voz del dispositivo (`speechSynthesis`)
- **PWA:** `vite-plugin-pwa`. Toda la app se guarda para usarla sin conexión, menos los audios de lectura, los cuadros y los pasajes, que se guardan al usarlos. Una versión nueva se instala sola, pero nunca con una lección u otro panel abierto (`src/lib/appUpdate.ts`)
- **Alojamiento:** Vercel (`vercel.json`)

---

## 3. Arquitectura Dirigida por Datos (Data-Driven Design)

Regla estricta: **Nunca hardcodear contenido de lecciones dentro de los componentes React.** La UI actúa únicamente como un motor que interpreta archivos JSON en `src/data/`.

### Esquema de Tipos (`src/types/lesson.ts`)

```ts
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
```

### Reglas de los datos

- **`match_pairs` lleva 3 o 4 parejas sin ambigüedad.** Sirve para _Personaje ↔ Hecho_, _Lugar ↔ Acontecimiento_ o _Término ↔ Significado_. `check:data` comprueba los `id` únicos, los textos (ninguno vacío ni de más de 40 letras), que dos fichas no digan lo mismo aunque cambien las mayúsculas, los acentos o los signos, y que las parejas tengan los mismos `id`, en el mismo orden, en los 3 idiomas. El orden del JSON es el de la primera columna; la segunda la desordena la app. Lo que no puede comprobar una máquina se audita a mano:
  - Cada ficha tiene **una sola pareja posible**. Se prueba cada texto de una columna con todos los de la otra: si alguna otra combinación también se puede defender, hay que cambiarla. Ej. «Moisés ↔ Cruzó el mar» y «Aarón ↔ Hizo el becerro» no valen juntas, porque Aarón también cruzó.
  - Las 3 o 4 parejas son del mismo tipo. No se mezclan personajes con lugares, que darían la respuesta por descarte.
  - Cada pareja se comprueba leyendo el texto de la VBL, la BSB y la Bíblia Livre, y `reference` las respalda todas. Los nombres se escriben como en la Biblia de cada idioma. Lo que vaya entre “ ” en una ficha es cita literal, y `check:data` lo comprueba.
  - Es opcional: una unidad puede no tener ninguno. Los otros 5 tipos sí tienen que salir en cada unidad de 2 lecciones o más: en una sola no caben.
- **`word_order` siempre deja parte de la frase colocada.** `prefilledIndexes` indica qué posiciones de `correctOrder` ya salen puestas, y `words` contiene solo las fichas que faltan. Reconstruir una frase entera resultó demasiado difícil.
- **`reference` es obligatorio en todos los ejercicios.** Indica el pasaje que respalda la respuesta.
- **Las citas son literales.** `verseText`, `text`, las frases de `fill_blank` y `word_order`, y todo lo que vaya entre “ ” en una `explanation` deben coincidir letra por letra con la Biblia de su idioma: VBL en español, BSB en inglés y BLIVRE en portugués. En inglés, el punto o la coma final de nuestra frase puede ir dentro de las comillas.
- **Los idiomas van a la par.** Cada archivo de `src/data/en/` y `src/data/pt/` tiene los mismos `id`, en el mismo orden, que su versión en español, y los mismos pasajes, tipos de ejercicio, posición de la respuesta correcta, XP y reglas de logros. Así el progreso y el versículo del día son los mismos al cambiar de idioma. No se traduce palabra por palabra: los ejercicios se escriben a partir del texto de la Biblia de cada idioma.
- **Textos de la interfaz.** Están en `src/i18n/`, nunca dentro de los componentes. Si a un idioma le falta un texto, TypeScript no compila.
- **1 ruta = 1 libro.** Cada ruta de `src/data/routes.json` es un libro de la Biblia, con su código (`book`) y su Testamento (`testament`), en el orden de la Biblia. La meta editorial es de **al menos 9 lecciones por libro**.
  - Una lección va en el libro de su versículo principal (`verseRef`), aunque algún ejercicio cite otro. Ej. «La Última Cena» está en Lucas por Lucas 22:19, y uno de sus ejercicios cita a Juan. `check:data` lo comprueba en los 3 idiomas.
  - Las rutas reparten las unidades: cada una va en una sola ruta, y en el mismo orden que en `units.json`. Así ninguna lección queda sin libro ni sale en dos.
  - Un libro sin lecciones no lleva ruta: aparece con la primera. Hoy falta Juan.
  - Los `id` de las lecciones no cambian nunca, porque el progreso guardado, las copias, el glosario, los cuadros y los audios los usan. Por eso el prefijo no siempre coincide con el libro: `e1-l1` está en Lucas y `e1-l3`, en Mateo. Los de las unidades no se guardan en ningún sitio, pero `achievements.json` usa algunos.
  - Si una ruta se divide, su `id` se añade a `SPLIT_ROUTES` (`src/lib/routes.ts`) y se sube la versión de `useSettingsStore`: quien la tenía elegida pasa al libro de la última lección que usó. Las rutas guardadas en el progreso y en las copias se corrigen solas, por la lección.
- **Rotación diaria.** Si un versículo tiene la fecha de hoy en `dateKey`, se muestra ese. Si no, los que tienen `"default"` se turnan, uno por día. La fecha es la local del dispositivo y el mismo día da siempre el mismo versículo.
- **Colores.** `colorTheme` debe existir en `src/lib/unitThemes.ts`, donde cada tema tiene sus clases de Tailwind escritas enteras. Nunca se construyen con interpolación, porque no llegarían al build.
- **Cuadros.** Son opcionales y solo se ponen donde la pintura muestra de verdad la escena del pasaje. `src/data/artworks.json` guarda lo que no cambia con el idioma (imagen, medidas, autor, año, fuente, licencia y por qué encaja), y el `artworkTexts.json` de cada idioma, el título, el texto alternativo, qué pasaje muestra (`scene`) y una nota opcional. `scene` es la versión para el público de `matchNote`, que es solo para quien edita. Una lección lo usa con `artworkId` y `artworkPlacement: "intro"`; un ejercicio, con `artworkId` y `"after_answer"`, para que nunca dé pistas. Solo se admiten imágenes cuya página oficial confirme el dominio público o CC0.
- **Glosario.** `glossary.json`, uno por idioma, sigue los tipos de `src/types/glossary.ts`. `terms` son las formas que se subrayan, escritas tal como salen en los textos, y `exceptions`, las frases que las contienen pero hablan de otra cosa (en portugués, «arca do tesouro» no es el arca de Noé). Las dos cambian con el idioma; `id`, categoría, pasajes, lecciones relacionadas y qué campos opcionales hay van a la par. `relatedLessons` solo admite lecciones donde la palabra aparece de verdad. Lo que se discute se dice en `disclaimer`. Los textos son redacción propia.
- **Mapa.** Cada lugar del glosario lleva `coords`, `mapRegion` (`holy_land` o `near_east`) y, si su sitio se discute, `coordsNote`, que dice qué marca el punto. `routeRef` une dos lugares del mismo mapa con la distancia por el camino, una nota y, solo si está documentado, el desnivel (`elevation`). Entre idiomas solo cambian las notas. `map.json` (contornos) y `mapWaters.json` (nombres de las aguas, en los 3 idiomas) son uno para todos.
- **Pasajes.** `public/passages/{idioma}.json` tiene el texto de cada pasaje que citan las intros y los ejercicios, y solo de esos. No se escribe a mano: `npm run extract:passages` lo copia de `sources/`. Cada uno sigue el tipo de `src/types/passage.ts`, y su `id` (ej. `LUK 23:33-53`) es el mismo en todos los idiomas. `src/data/passageHighlights.json` dice qué versículos se destacan en un rango largo, para todos los idiomas a la vez. Las únicas diferencias con `sources/` están en `CORRECTIONS` (`scripts/passages.ts`), una lista cerrada y solo de formato: espacios que faltan en 24 versículos de la VBL y el final de una nota al pie que se coló en Mateus 5:44, en portugués. Una cita sin pasaje se vería como texto normal, sin poder tocarse.
- **`npm run check:data`** comprueba el esquema, las respuestas, los cuadros, el glosario, el mapa, las citas, los pasajes y que todos los idiomas vayan a la par. Se ejecuta en cada `npm run build`.

---

## 4. Estructura de Carpetas Esperada

El proyecto vive en su propia carpeta, `mana-app`.

```text
mana-app/
├── SPEC.md
├── sources/
│   ├── vbl.json               # Texto completo de la VBL, para comprobar citas (no entra en la app)
│   ├── bsb.json               # Lo mismo con la BSB, para el inglés
│   └── blivre.json            # Lo mismo con la BLIVRE, para el portugués
├── public/audio/{idioma}/     # Audios de la lectura en voz alta
├── public/passages/           # Los pasajes citados, uno por idioma. Los genera scripts/extract-passages.ts
├── public/art/                # Los cuadros, en WebP. Los mismos para todos los idiomas
├── scripts/                   # Comprobación de datos, importación de las Biblias, y generación de audios
│   └── voice/                 # La voz de referencia y su texto
├── tests/                     # Pruebas de las reglas
├── e2e/                       # Pruebas de principio a fin en Chrome
└── src/
    ├── components/
    │   ├── Mascot.tsx         # La paloma y sus 4 estados
    │   ├── layout/            # TopBar (racha, vidas, XP, botón «Acerca de»), HeartStat, BottomNav, PageHeader, Citation, Bump, Button, Modal, SpeakButton, SettingSwitch, SegmentedControl
    │   ├── map/               # DailyVerseCard, ContinueBar, StreakGreeting, RoutePicker, RouteSheet, UnitPath, UnitHeader, LessonNode, PathConnector (camino en zigzag)
    │   ├── guide/             # QuickGuide, el recorrido breve de Aprender
    │   ├── lesson/            # LessonRunner, ExerciseView (dispatcher), IntroCard, ProgressBar, FeedbackBanner, SummaryCard, Confetti, NoHeartsDialog
    │   ├── art/               # ArtworkPlate (el cuadro con su marco y su pie), ArtworkViewer (a pantalla completa), ArtworkGallery y NewArtworkNote (aviso del resumen)
    │   ├── verses/            # VersesTab, VerseCard
    │   ├── glossary/          # AnnotatedText (palabras subrayadas), GlossaryPeek (globo), GlossarySheet (ficha), ExploreTab, CategoryLabel
    │   ├── atlas/             # BibleMap (el dibujo), MapExplorer (mapa de «Explorar»), MiniMap, PlaceLocation y ElevationProfile (desnivel)
    │   ├── passage/           # PassageLink (la cita que se toca), PassageSheet (panel de lectura), ReadingSizeButtons
    │   ├── profile/           # ProfileTab, StatsGrid, AchievementMedal, SettingsSection, LanguagePicker, AutoReadSwitch, Avatar y sus paneles
    │   ├── exercises/         # Un componente modular por cada ExerciseType
    │   ├── report/            # ReportDialog (enviar una sugerencia o avisar de un error)
    │   └── about/             # AboutDialog (créditos y licencia), SoundSwitch
    ├── data/
    │   ├── routes.json        # Las rutas, una por libro, y qué unidades tiene cada una
    │   ├── units.json         # 12 unidades, con entre 1 y 6 lecciones cada una
    │   ├── dailyVerses.json   # 30 versículos diarios
    │   ├── achievements.json  # Logros y la regla de cada uno
    │   ├── about.json         # Textos de la pantalla «Acerca de»
    │   ├── artworks.json      # Los cuadros: imagen, autor, año, fuente y licencia. Uno para todos los idiomas
    │   ├── artworkTexts.json  # Título, texto alternativo, pasaje y nota de cada cuadro
    │   ├── glossary.json      # Lugares, palabras clave y notas históricas
    │   ├── passageHighlights.json # Versículos que se destacan en los pasajes largos. Uno para todos los idiomas
    │   ├── map.json           # Contornos del mapa, generados con scripts/import-map.ts
    │   ├── mapWaters.json     # Nombres de mares, lagos y ríos en cada idioma
    │   ├── en/                # Los mismos archivos en inglés, menos artworks.json y los del mapa
    │   ├── pt/                # Los mismos archivos en portugués brasileño, menos artworks.json y los del mapa
    │   └── index.ts           # Reúne el contenido de cada idioma y le da sus tipos
    ├── i18n/                  # Textos de la interfaz: es.ts, en.ts, pt.ts y la lista de idiomas
    ├── hooks/
    │   ├── useLanguage.ts     # Textos y contenido en el idioma elegido
    │   ├── useNow.ts          # Hora actual, para cambiar de día y recuperar vidas
    │   ├── useSpeech.ts       # Qué se está leyendo, cuándo se detiene y cómo leer varios textos seguidos
    │   ├── useTabs.ts         # Pestaña abierta y altura a la que se dejó cada una
    │   └── useHeld.ts         # Retiene el XP y la racha hasta volver al mapa, para que se vea el salto
    ├── lib/                   # Reglas sin interfaz: fechas, versículo del día, progreso, rutas, «Continuar», práctica de recuperación, logros, colores, animaciones, sonidos y lectura en voz alta
    ├── store/
    │   ├── useSettingsStore.ts # Ajustes del dispositivo: idioma, sonidos, lectura automática, velocidad de lectura, tamaño de letra de los pasajes, ruta elegida y si ya se vio la guía
    │   └── useProgressStore.ts # Racha, XP, vidas, lecciones y versículos completados, última lección, nombre y avatar
    ├── types/
    │   ├── lesson.ts
    │   ├── achievement.ts
    │   ├── glossary.ts
    │   ├── map.ts
    │   ├── profile.ts
    │   └── about.ts
    └── App.tsx
```

---

## 5. Funcionalidades del MVP

### Barra de Navegación Inferior

Cuatro pestañas: **Aprender** (HUD y mapa de ruta), **Versículos**, **Explorar** y **Perfil**. Con la letra del teléfono más grande, sus nombres crecen solo hasta donde caben enteros. Al volver a una pestaña se conserva la altura a la que se dejó. Las lecciones se abren a pantalla completa, por encima de la barra.

### Barra Superior (HUD)

Muestra la racha de días (fuego), los corazones o vidas (máx. 10) y el XP total. Las vidas se recargan con el tiempo y quedarse sin ellas nunca interrumpe la lección en curso.

Reglas del progreso, en `src/lib/progress.ts`:

- Cada fallo al primer intento quita una vida. Se recupera una cada 30 minutos y, mientras falte alguna, el HUD muestra la cuenta atrás de la próxima.
- Si las vidas se acaban a mitad de una lección, sigue en modo práctica: aparece un aviso, pero se puede terminar y ganar su XP.
- Con 0 vidas no se empieza nada nuevo: un panel muestra el tiempo que falta para la próxima, ofrece la práctica de recuperación y deja empezar en cuanto se recupera una. Lo ya completado sí se puede repasar, y una lección a medias se puede seguir con «Continuar». _(Supuesto)_
- La racha sube una vez por día, al completar una lección o el versículo del día. Vuelve a 0 si pasa un día entero sin practicar.
- El versículo del día depende solo de la fecha local: los `"default"` se turnan en el orden del archivo, según el número de día módulo la cantidad que haya. Cambia solo a medianoche y con 30 no se repite ninguno en 30 días. Uno con fecha exacta tiene prioridad ese día.
- Si una práctica del versículo termina pasada la medianoche, cuenta para su día y el nuevo sigue pendiente.
- El versículo del día da 5 XP. Repetir una lección cuenta para la racha, pero no vuelve a dar XP.

### Práctica de recuperación

Devuelve una vida sin esperar los 30 minutos. Se abre desde el aviso de 0 vidas y tocando las vidas del HUD cuando falta alguna.

- Son 3 ejercicios al azar de las lecciones y versículos del día completados (`src/lib/heartPractice.ts`). Lo que falte para llegar a 3 sale de la primera lección de la ruta abierta.
- Fallar no quita vidas. Como en las demás prácticas, lo fallado se repasa una vez al final.
- Al terminar da +1 vida, sin pasar de 10, y cuenta para la racha. No da XP. La cuenta atrás de la siguiente vida no se reinicia.
- La barra superior muestra la etiqueta «Práctica de recuperación».
- Si se abrió desde el aviso de 0 vidas, al terminar se puede empezar la lección que esperaba.

### Mascota

Una paloma dibujada en SVG (`src/components/Mascot.tsx`), decorativa y sin texto propio, con 4 estados:

- `neutral`: intro de la práctica, bienvenida en Aprender y pestaña Versículos vacía.
- `celebrate`: al acertar, en «¡Completado!» y al recuperar una vida. Se agacha, salta y aletea.
- `encourage`: al fallar y en el aviso «¡Casi lo tienes!». Se inclina, asiente y late un corazón.
- `resting`: aviso de 0 vidas y Aprender sin racha.

Cada reacción se repite 3 veces y para antes de 5 segundos. Con «reducir movimiento» se queda quieta. En el teléfono en horizontal se quita del banner para dejar sitio al ejercicio.

### Vista Principal (Mapa de Ruta)

- Sin racha, un saludo breve con la mascota. Desaparece al practicar.
- Arriba, la tarjeta del «Versículo del Día», con el texto entero y un botón suave que dice qué hacer: «Practicar este versículo» o, si ya se completó hoy, «Completado hoy» con «Volver a practicar». Es blanca y de borde fino, para no confundirse con el recuadro ámbar de lectura de la intro. Tocar cualquier parte de la tarjeta también lo abre.
- El título de cada unidad es una franja plana de lado a lado, sin borde 3D, para que no parezca un botón.
- El botón principal (`ContinueBar`) queda fijo sobre las pestañas, solo en Aprender. Es el único verde sólido de la pantalla fuera del mapa. Dice «Continuar», con la lección y su avance, si hay una a medias, y «Siguiente lección» si no.
  - Quien aún no ha empezado ninguna lección ve «Empezar», que abre la primera de la ruta que tenga abierta.
  - Va con las pestañas en un bloque `sticky` que ocupa su propio sitio al final de la página. Así nunca tapa la última lección, mida lo que mida con la letra más grande.
- A dónde lleva (`src/lib/continueLesson.ts`): siempre a la lección activa del libro abierto, que es la que está a medias, en el ejercicio donde se quedó, o la siguiente. Con ese libro completo, a la que esté a medias en otro o a la primera pendiente de los libros que van después y, al final, de los de antes. No aparece si ya están todas.
  - Cambiar de libro no pierde la lección a medias: al volver al suyo, el botón la sigue ofreciendo.
  - El avance se guarda al comprobar cada respuesta, así que cerrar la app no permite contestar otra vez. Salir de la lección también lo conserva. Lo fallado sigue pendiente de repaso.
  - Solo hay una lección a medias: empezar otra sin completar la reemplaza. Los repasos de lecciones completadas no se guardan a medias. Desde el mapa, una lección empieza siempre por su intro. _(Supuesto)_
  - Si una actualización cambia cuántos ejercicios tiene la lección, el avance se descarta y se abre desde el inicio.
- El libro abierto se ve en un solo botón con su avance, ej. «Génesis · 2/11». Al tocarlo sube un panel con los libros agrupados en Antiguo y Nuevo Testamento, cada uno con una barra y «X de Y lecciones»; elegir uno lo abre y cierra el panel. Así el botón mide lo mismo con 2 libros que con 20, y en 390 px caben hoy todos sin desplazar el panel.
- La primera lección de cada libro está siempre abierta. La app recuerda el libro elegido; si no se ha elegido ninguno, abre el de la última lección usada o, sin progreso, el primero. Tras importar una copia se abre el de la última lección de esa copia.
- Camino vertical de nodos por unidad, solo con las de la ruta elegida. Los nodos muestran su estado: bloqueado, disponible (resaltado) o completado (dorado con check).

### Guía rápida

Un recorrido de 2 pasos por Aprender (`src/components/guide/QuickGuide.tsx`): el botón principal y la tarjeta del versículo del día. Atenúa la pantalla, ilumina lo que explica y pone al lado una tarjeta con «Siguiente» o «Entendido» y «Omitir», que está siempre.

- Sale sola una vez, a quien no ha practicado nada. Con progreso no sale, y se puede abrir cuando se quiera con «Ver guía rápida», en Perfil. Que ya se vio se guarda en `useSettingsStore` (`guideSeen`), así que reiniciar el progreso no la repite.
- También se cierra con `Escape`. Tocar lo iluminado la cierra y lo abre. _(Supuesto)_
- La tarjeta va debajo de lo iluminado, encima si no cabe o, en pantallas muy bajas, pegada al borde inferior (`src/lib/guidePlacement.ts`). Nunca se sale de la pantalla.
- Solo aparece con un fundido, sin desplazarse.

### Motor de Lección (`LessonRunner`)

- **Pantalla 0 (Intro):** Muestra el versículo, la referencia con su versión (VBL, BSB o BLIVRE) y la nota de contexto histórico. Si la lección tiene un cuadro, va entre el versículo y el contexto. Botón «Comenzar práctica».
- **Ejercicios:** Barra de progreso superior. Renderizado dinámico según `exercise.type` mediante un diccionario o switch modular.
- **Tocar o arrastrar:** todo lo que se coloca se puede arrastrar, y tocarlo sigue funcionando igual (también con el teclado). Moverse menos de 6 px cuenta como toque.
  - `timeline_order`: al tocar una tarjeta solo aparece su número, sin moverse de sitio, para que el toque siguiente no caiga en otra. Cuando todas tienen número se recolocan en ese orden. Las demás tarjetas se apartan mientras se arrastra una. Al soltarla en otro puesto quedan numeradas todas, tal como se ven. Si vuelve a su puesto, no cambia nada.
  - `word_order`: cada ficha se suelta en el hueco que se quiera. Si ya había otra, las dos se cambian el sitio, o la que estaba vuelve al banco. Soltarla fuera de la frase la devuelve al banco.
  - `fill_blank`: la opción se suelta en cualquier parte de la frase.
  - `match_pairs` es la excepción: solo se toca, no se arrastra nada.
  - Las tarjetas llevan un asa (`Grip`). Con el dedo se arrastran desde cualquier punto si el ejercicio cabe en la pantalla; si no cabe, solo desde el asa, para que deslizar sobre ellas siga moviendo la pantalla. Cerca del borde, la pantalla se desplaza sola.
- **Parejas** (`match_pairs`, `src/lib/matchPairs.ts`): dos columnas de fichas, de 56 px de alto o más. Se toca una, que queda con borde ámbar, y después su pareja. No hay botón «Comprobar»: cada pareja se comprueba al momento.
  - **Acierto:** las dos quedan en verde, con `✓`, y ya no responden. Con la última, la segunda columna se ordena frente a la primera y sale el banner. Si hubo fallos dice «¡Parejas completas!» en vez de «¡Correcto!». Las fichas se hacen más bajas y el mensaje de arriba se quita, para que las 4 parejas se vean a la vez en 390 px, también con la letra más grande. En pantallas más chicas se llega a todas desplazando: el banner nunca las tapa.
  - **Error:** suena el tono de fallo, las dos llevan borde discontinuo y una `✗`, se sacuden un momento y se sueltan al segundo. No hay que esperar para tocar otra ficha.
  - **Vidas:** como en los demás, cada ejercicio quita como mucho una, con el primer error, y vuelve en el repaso. El avance se guarda en ese momento, así que salir y volver no quita otra. Un doble toque no cuenta: tocar la ficha elegida, una ya emparejada o la que se acaba de fallar no hace nada. Tocar otra de la misma columna cambia la elección. _(Supuesto)_
  - Las fichas no cambian de sitio hasta el final. El mensaje de arriba tiene su hueco reservado, y el aviso de que se acabaron las vidas espera a que termine el ejercicio.
  - Un lector de pantalla oye qué ficha está elegida, cuál falló y con cuál se emparejó cada una. Solo se escuchan el enunciado y la explicación: las fichas no llevan audio.
- **Banner de Feedback:** Al comprobar la respuesta, se desliza un panel inferior verde (correcto) o rojo (incorrecto) que muestra `explanation` y el botón «Continuar». La bocina va arriba, en la fila del título y a la izquierda de la paloma, con el mismo aspecto que la del ejercicio, para que no se toque por error al continuar.
- **Casi en `timeline_order`** (`src/lib/nearMiss.ts`): si solo queda un error, el primer intento no cuenta como fallo. Hay dos casos, en este orden: `swap`, dos sucesos intercambiados (2 puestos mal); y `move_one`, con 4 sucesos o más, uno solo fuera de lugar que desplazó a otros (la subsecuencia creciente más larga mide uno menos que el total, ej. `[4, 1, 2, 3]`). Un banner ámbar dice cuál de los dos es, sin mostrar el orden correcto ni `explanation`, y se resaltan las tarjetas que hay que mover (`flaggedIds`): las dos intercambiadas, o solo la que está fuera de lugar, no las que desplazó. Las marcadas llevan fondo naranja, borde y barra lateral gruesos, y una etiqueta con icono: «Intercambiar» o «Mover». Las demás se quedan blancas y con borde gris mientras dura el aviso, aunque estén elegidas. No bloquea nada ni toma el foco: las tarjetas se pueden mover enseguida, y el primer cambio cierra el aviso y quita el resaltado. «Comprobar» sigue deshabilitado mientras el orden sea el mismo que recibió el aviso, también si se vuelve a él. Si entonces acierta, cuenta como acierto a la primera; si no, es un fallo normal. Hay un aviso por turno, y el repaso es un turno nuevo.
- **Repaso:** Los ejercicios fallados vuelven una sola vez al final, con la etiqueta «Repaso». Si se fallan otra vez, no quitan otra vida ni se repiten: se muestra la explicación y se continúa.
- **Pantalla Final:** Resumen de XP ganado, precisión (%) y actualización de racha. La precisión cuenta solo el primer intento. Una lección se completa al terminarla, sea cual sea la precisión. _(Supuesto)_
- El Versículo del Día usa el mismo motor.

### Cuadros clásicos

Algunas lecciones acompañan la escena con una pintura en dominio público, con un marco cálido y su pie (_Título · Autor · Año_).

- **En la intro** va a lo ancho, bajo el versículo. **En un ejercicio** sale en el banner, después de responder y nunca antes.
- Si el banner no cabe entero, se desplaza su texto: «Continuar» queda siempre a la vista. Deslizar el dedo o la rueda sobre el banner desplaza el ejercicio de detrás (`useScrollBehind`), para poder repasarlo en pantallas pequeñas. En pantallas bajas el cuadro se hace más pequeño.
- Al tocarlo se ve entero a pantalla completa, con el pasaje que muestra (`scene`), su nota, y la fuente y la licencia enlazadas. Se cierra con `×`, tocando fuera o con `Escape`, sin salir de la lección, y el foco vuelve al cuadro. Seleccionar su texto y soltar fuera no lo cierra. Aparece con un fundido, sin desplazarse.
- Si la imagen no carga, no se muestra nada en su lugar y la lección sigue.

**Galería** (`ArtworkGallery`), en Explorar → Cuadros: todos los cuadros de las lecciones, en el orden de las rutas, y cuántos se han descubierto.

- **No se guarda nada nuevo** (`src/lib/artworkGallery.ts`): un cuadro está descubierto si se completó alguna lección que lo tenga, en la intro o en un ejercicio. Vale también para lo completado antes de que hubiera galería y para las copias importadas.
- **Miniatura:** un cuadrado recortado del cuadro. Si así no se entiende, por ser muy oscuro o por lo que queda en el centro, lleva su propio detalle en `public/art/{id}-mini.webp` (288 × 288 px), con `thumbnailSrc`. Al tocarla se abre siempre el cuadro entero.
- **Descubierto:** miniatura, título, autor, año, y su lección y ruta. Al tocarlo se amplía. La imagen se pide al acercarse a ella y queda en el mismo caché que en las lecciones. Si no carga, la tarjeta lo dice.
- **Por descubrir:** un marco vacío y en qué lección está. Ni su título ni su imagen, que tampoco se descarga.
- Al completar por primera vez una lección con cuadro, el resumen lo avisa y ofrece abrir la galería. En los repasos no sale.
- Los cuadros que solo estén en un versículo del día no entran. Hoy no hay ninguno. _(Supuesto)_

**Regla para lecciones nuevas.** Al crear o revisar una lección, evaluar siempre si le corresponde un cuadro:

1. **Que encaje literalmente.** Tiene que ser una pintura clásica famosa que muestre la escena del pasaje. Si no la hay, la lección va sin cuadro: nunca se fuerza la coincidencia.
2. **Que sea libre.** Solo sirve si la página oficial del archivo confirma dominio público, CC0 o PD-Art. Nunca se inventan direcciones ni licencias.
3. **Que no dé pistas.** Por defecto, `"after_answer"`. `"intro"` queda para cuando sirve de lámina de la lección y no revela ninguna respuesta.
4. **Una sola imagen para todos los idiomas,** en `public/art/{id}.webp`: de 800 a 1000 px de ancho, WebP con calidad 75 a 80, fuera del precache y con `CacheFirst`.
5. **Ficha completa.** Fuente, licencia y `matchNote` en `artworks.json`; `title`, `alt` y `scene` en el `artworkTexts.json` de cada idioma, a la par; y el crédito en la sección 9. «Acerca de» saca la lista de `artworks.json`: `about.json` solo se cambia, en los 3 idiomas, si su párrafo sobre los cuadros deja de ser cierto.
6. **Validar** con `npm run check:data`, que aplica `scripts/content-rules.ts`.

Si el entorno no puede descargar o comprobar el archivo, se propone el cuadro con su enlace oficial para bajarlo a mano. Nunca se usa una imagen sin verificar.

### Versículos

Lista de los versículos ya desbloqueados: los de las lecciones completadas, agrupados por unidad, y los versículos del día completados. _(Nota futura, opcional: filtrarlos por libro cuando haya suficientes.)_ Si no hay ninguno, lo explica y lleva a Aprender.

### Glosario y «Explorar»

27 entradas: lugares, palabras clave y notas históricas. No lleva a ningún sitio ni toca el progreso.

- **En la lección** (`AnnotatedText`): la primera aparición de cada entrada en un texto va con un subrayado punteado (`src/lib/glossary.ts`). Solo en el versículo y el contexto de la intro, y en la explicación tras responder. Nunca en enunciados, fichas, huecos ni opciones, para no dar pistas ni causar toques por error.
- Se buscan palabras enteras, con sus acentos y mayúsculas. Si dos formas coinciden, gana la más larga: «Arca del Pacto» no es «arca».
- **Globo** (`GlossaryPeek`): al tocar una palabra sale a su lado, con el tipo, el título, la definición breve y «Leer más». Se cierra con `×`, tocando fuera o con `Escape`.
- **Ficha** (`GlossarySheet`): origen del nombre, dónde está (con su mini-mapa, si es un lugar), momentos clave con su pasaje, lo que se discute y las lecciones donde aparece, que solo se nombran. Al cerrarla, el foco vuelve a la palabra.
- Nada de esto cambia la lección ni detiene la lectura en voz alta.
- **Pestaña «Explorar»:** todas las entradas, con un buscador que no distingue acentos ni mayúsculas (título, apodo, formas y definición breve) y filtros por tipo. Se conservan al cambiar de pestaña, hasta cerrar la app.

### Mapa bíblico

Un SVG dibujado en el dispositivo con coordenadas reales, sin conexión ni servicios externos. No muestra fronteras, carreteras, canales ni embalses modernos.

- **Dos escalas:** «Tierra Santa», de cerca, y «Mapa amplio», del Egeo a Mesopotamia. Cada lugar sale en una.
- **En «Explorar»,** «Lista | Mapa | Cuadros» cambia de vista. Tocar un lugar muestra debajo su resumen y «Leer más». Lo que se toca mide 44 px o más, y `placePins` (`src/lib/bibleMap.ts`) coloca los nombres para que no se pisen. Si con la letra grande no caben todos, los de mares y ríos se apartan un poco o se ocultan (`settleWaters`).
- **En la ficha de un lugar,** un mini-mapa centrado en él y, si tiene `routeRef`, una línea de puntos hasta el otro lugar, la distancia y, con `elevation`, el dibujo de la subida o bajada (`ElevationProfile`).
- Tocar el mini-mapa o «Ver en el mapa» lleva al mapa completo, con el lugar elegido. Dentro de una lección no se ofrece, porque habría que salir de ella. _(Supuesto)_
- **Contornos:** Natural Earth 1:10m, versión 5.1.2, en dominio público (https://www.naturalearthdata.com). `scripts/import-map.ts` descarga una copia fija, comprueba su huella, y la recorta y simplifica. Son los contornos de hoy, y «Acerca de» lo aclara.

### Leer el pasaje de una cita

La cita de la intro y la de la explicación, tras responder, se tocan para leer el pasaje encima de la lección. Nunca hay una en enunciados, fichas ni opciones.

- **La cita** (`PassageLink`): un libro abierto y un subrayado punteado, con 44 px de alto para el dedo. Abrirla detiene la lectura en voz alta y cancela la explicación que estuviera a punto de leerse sola. Al cerrar no vuelve a empezar.
- **El panel** (`PassageSheet`): la referencia, la traducción, un versículo por párrafo con su número y, al pie, la atribución y la licencia, que salen de `about.json`. En los rangos con destacados, esos versículos llevan una franja y un fondo ámbar suave.
- **Letra:** empieza en 18 px con interlineado 1.65. «A−» y «A+» la cambian entre 4 tamaños, y se recuerda en `useSettingsStore` (`readingSize`).
- Se cierra con `×`, tocando fuera o con `Escape`, y el foco vuelve a la cita. Soltar fuera un texto seleccionado no lo cierra. Aparece sin moverse.
- **Sin conexión:** el archivo del idioma se descarga al abrir la primera lección y queda guardado. Si aún no está y no hay conexión, el panel lo explica y ofrece «Reintentar».
- No es una Biblia completa: no se puede pasar a otros capítulos. Las palabras del glosario no se subrayan aquí.

### Perfil

Se guarda solo en el dispositivo, en `useProgressStore`. No hay cuentas.

- **Nombre y avatar:** el nombre es opcional y hay 6 avatares.
- **Estadísticas:** racha actual, mejor racha, XP total y lecciones completadas.
- **Logros:** 6 medallas definidas en `src/data/achievements.json`. No se guardan: se calculan con el progreso, así que se consiguen solas. Las de racha usan la mejor racha y no se pierden.
- **Idioma:** español, inglés o portugués. Mientras no se elija, la app usa el primer idioma del dispositivo que tenga, o español si no tiene ninguno. Al elegir, cambia toda la app al momento, se recuerda y no toca el progreso.
- **Ajustes:** idioma, sonidos, lectura automática (encendida al principio), velocidad de lectura, exportar e importar el progreso, la guía rápida, «Acerca de» y reiniciar el progreso. Reiniciar pide confirmación, borra todo el progreso y conserva el nombre, el avatar, el idioma, los sonidos, la lectura automática, su velocidad y la ruta elegida. _(Supuesto)_
- **Copia del progreso** (`src/lib/progressFile.ts`): exportar descarga `mana-progreso-AAAA-MM-DD.json` con `{ app, version, exportedAt, progress }`, que incluye el nombre y el avatar. Importar comprueba el archivo dato por dato, pone al día las versiones anteriores y pide confirmación antes de reemplazar el progreso. Si el archivo no sirve, explica por qué y no cambia nada. Los ajustes del dispositivo no entran en la copia.

La copia lleva también la última lección y la que está a medias. Si faltan o no sirven, quedan vacías y el resto se importa igual.

Si cambia la forma del progreso guardado, salvo por un campo opcional, hay que subir `PROGRESS_VERSION` y convertir el anterior en `src/lib/migrateProgress.ts`.

### Pantalla «Acerca de»

Se abre como panel desde un botón discreto del HUD y desde los ajustes del Perfil. Explica con palabras sencillas qué es la app, qué versión de la Biblia usa y por qué, y muestra los créditos y la licencia de la sección 9. Sus textos salen del `about.json` de cada idioma, y la lista de cuadros, de `artworks.json`.

### Contenido Semilla (Real, no Lorem Ipsum)

Cada lección tiene 3 o 4 ejercicios variados. Los 5 primeros tipos de ejercicio aparecen repartidos en la unidad, no todos en cada lección. `match_pairs` solo se usa donde encaja muy bien: por ahora, en «Las plagas», «El hijo pródigo» y «Pedro sale de la cárcel». _(Supuesto)_

- Génesis
  - `g1`, «La Creación y los primeros relatos»: la creación, el jardín del Edén, Caín y Abel, Noé y el arca, y la torre de Babel.
  - `g2`, «Abraham y las promesas»: el llamado de Abraham, la promesa de un hijo, Jacob y Esaú, el sueño de Jacob, José vendido por sus hermanos, y José los perdona.
- Éxodo
  - `u1`, «El Éxodo y la Libertad»: Moisés en el río, la zarza, las plagas, la Pascua y el cruce del mar.
  - `u2`, «El desierto y el Sinaí»: el maná, el agua de la roca, el pacto en el Sinaí y el becerro de oro.
- Josué
  - `u3`, «Josué y la tierra prometida»: Rahab y los espías, el cruce del Jordán y las murallas de Jericó.
- Mateo
  - `mt1`, «Jesús empieza a enseñar»: los sabios de oriente, la tentación en el desierto, el Sermón del Monte y el sembrador.
  - `mt2`, «Del lago a la tumba vacía»: la multiplicación de los panes, Jesús camina sobre el agua, el siervo que no perdonó, los talentos y la resurrección.
- Marcos
  - `mk1`, «Junto al río Jordán»: el bautismo de Jesús.
- Lucas
  - `lk1`, «Los primeros años de Jesús»: el anuncio a María, el nacimiento en Belén y Jesús a los doce años.
  - `lk2`, «De camino a la cruz»: el buen samaritano, Marta y María, el hijo pródigo, Zaqueo, la Última Cena y la crucifixión.
- Hechos
  - `h1`, «El inicio de la iglesia»: Pentecostés, Pedro y Juan en el templo, Esteban, y Felipe y el etíope.
  - `h2`, «El evangelio llega a todas partes»: la conversión de Saulo, Pedro y Cornelio, Pedro sale de la cárcel, Pablo y Silas en Filipos, Pablo en Atenas, y el naufragio de Pablo.
- 30 Versículos Diarios de Salmos, Proverbios, Profetas, Evangelios y Cartas, con contexto y 2 ejercicios cada uno.
- Todo lo anterior también en inglés, con texto de la BSB, y en portugués, con texto de la BLIVRE.

### Sugerencias y errores

Un panel (`src/components/report/ReportDialog.tsx`) prepara un mensaje para avisar de un error o mandar una idea. No hay servidor: la app no envía ni guarda nada, y abrirlo no toca el progreso.

- **Dónde se abre:** en Perfil, con «Enviar sugerencia o reportar un error», y en la barra superior de cada práctica, con una bandera discreta.
- **Mensaje** (`src/lib/report.ts`): el tipo de aviso, un comentario opcional y los datos técnicos, que se ven antes de copiar y se pueden quitar: idioma, si está instalada, tamaño aproximado de pantalla, y fecha y hora. Desde una práctica lleva además los `id` de la ruta y la lección (o del versículo del día) y el ejercicio. Nunca lleva el nombre ni el progreso.
- **«Copiar mensaje»** está siempre. Si el navegador no deja copiar, el texto queda a la vista para copiarlo a mano.
- **«Abrir formulario»** y **«Enviar por correo»** solo se ven si al compilar existen `VITE_FEEDBACK_URL` y `VITE_FEEDBACK_EMAIL` (`.env.example`). Un valor mal escrito vale como si no estuviera.

---

## 6. Lineamientos de Diseño UI/UX

- Estética limpia, cálida y táctil: fondo claro (`#FAF9F6` o blanco cálido), acentos en ámbar/dorado y verde esmeralda para aciertos.
- Botones con efecto táctil 3D sutil (`border-b-4 active:border-b-2 active:translate-y-0.5`).
- Tipografía legible (sans-serif moderna para UI y serif opcional para citas bíblicas).
- Interacción cómoda con una sola mano en móvil.
- La página llega hasta el borde inferior del teléfono (`viewport-fit=cover`). Lo que queda pegado abajo usa `pb-safe-*`, de `src/index.css`, para no quedar bajo la barra de gestos.
- El foco solo se ve al usar el teclado: `focus-visible:ring-2 focus-visible:ring-amber-500`, definido para todos los botones y enlaces en `src/index.css`.

### Animaciones y sonidos

Los movimientos se tienen que notar: usan springs que llegan a su sitio en 300 o 400 ms, se pasan un poco y vuelven. Nunca hay que esperar a que terminen para seguir. Sus valores comunes están en `src/lib/motion.ts`. Con «reducir movimiento» activado en el dispositivo se quitan los desplazamientos y quedan solo los fundidos, sin confeti.

- **Entre ejercicios:** el actual sale hacia la izquierda y el siguiente entra por la derecha.
- **Al comprobar:** el banner sube, se pasa un poco y se asienta. El ejercicio da un pop si se acierta y una sacudida si se falla.
- **Fichas y sucesos:** las palabras se levantan, vuelan a su hueco y rebotan al llegar. Los sucesos crecen un momento al tocarlos y, con el último, se recolocan todos en el orden elegido. Al comprobar, se recolocan en el orden correcto.
- **HUD:** la barra de progreso se llena con suavidad y los iconos saltan cuando cambia su número.
- **Mapa y resumen:** la lección disponible late con suavidad y los datos de «¡Completado!» entran uno tras otro, con una lluvia ligera de confeti (`src/components/lesson/Confetti.tsx`) desde la paloma.
- **Sonidos** (`src/lib/sounds.ts`): un «ding» al acertar, dos notas suaves que suben en «¡Casi lo tienes!», un tono grave al fallar y una fanfarria corta al terminar. Se silencian en Perfil y el ajuste se recuerda.

### Lectura en voz alta

Un botón de bocina lee el versículo y el contexto de la intro, el enunciado de cada ejercicio, la afirmación de verdadero o falso, la explicación y cada versículo guardado. Otro toque lo detiene.

- **Audio** (`src/lib/speech.ts`): busca `/audio/{idioma}/{clave}.mp3` y, si no está, usa la voz del dispositivo. Las claves salen del `id` del contenido (`src/lib/narration.ts`), así que son iguales en todos los idiomas.
- **Uno a la vez:** se detiene al empezar otro, comprobar la respuesta, cambiar de ejercicio o de pestaña, cerrar la lección o dejar la app en segundo plano.
- **Lectura automática:** empieza encendida y se apaga en Perfil. Lee el versículo y el contexto al entrar a una intro, el enunciado (con su afirmación) al entrar a un ejercicio, y la explicación 300 ms después de comprobar, para no encimarse con el sonido de acierto o de fallo. «Continuar» o salir también cancelan esa pausa.
  - Quien ya tenía `autoRead: false` guardado la conserva apagada. Las versiones anteriores guardaban todos los ajustes juntos, así que ese `false` no distingue a quien la apagó de quien nunca la tocó.
- **Si el navegador bloquea el audio,** no se muestra nada: la bocina sigue ahí y el siguiente toque lo intenta otra vez.
- **Velocidad:** 0.85×, 1× (al principio) o 1.25×, a elegir en Perfil. Vale para los audios, que conservan el tono, y para la voz del dispositivo.

---

## 7. Plan de Ejecución por Fases

- **Fase 1:** Inicializar proyecto Vite + React + TypeScript + Tailwind + Zustand. Crear `src/types/lesson.ts` y poblar `src/data/units.json` y `src/data/dailyVerses.json` con contenido bíblico históricamente preciso (VBL). Preparar los créditos en `src/data/about.json`.
- **Fase 2:** Implementar `useProgressStore.ts` con persistencia en `localStorage` y construir la vista del Mapa de Ruta + tarjeta de Versículo del Día + HUD superior + acceso discreto a «Acerca de».
- **Fase 3:** Construir los 5 componentes modulares de ejercicios en `src/components/exercises/` y el motor `LessonRunner` con flujo completo (intro, ejercicios, feedback y resumen).
- **Fase 4:** Revisar responsividad móvil, corregir errores de TypeScript (`npm run build`), verificar que todos los tipos de ejercicios sean completables, validar el flujo end-to-end y hacer la app instalable y utilizable sin conexión (PWA). Para instalarla en un teléfono hay que alojarla en una dirección web con HTTPS.

---

## 8. Reglas para el Agente

- Ejecutar `npm run test:e2e` después de cambiar pantallas o ejercicios.
- Lo que aún no use ninguna lección se prueba con un ejercicio de `e2e/fixtures/`, que Playwright mete en una compilación aparte. Nunca se añade a `src/data/` solo para probar.
- Verificar que `npm run build` compile sin errores ni warnings de TypeScript al final de cada fase.
- Detenerse al final de cada fase para que se revise.
- Mantener los componentes pequeños y enfocados en una sola responsabilidad.
- Si agregas un nuevo tipo de ejercicio en el futuro, solo debe requerir crear un componente en `exercises/` y registrarlo en el dispatcher del `LessonRunner` (`src/components/lesson/ExerciseView.tsx`), además de definir su tipo en `lesson.ts` y su regla en `scripts/content-rules.ts`.

---

## 9. Texto Bíblico, Licencia y Créditos

### Español

- **Versión:** Versión Biblia Libre (VBL), versión 1.1 beta, 4 de abril de 2022.
- **Derechos:** © 2022 Jonathan Gallagher. Traducción: Jonathan Gallagher y Shelly Barrios de Avila. Edición: Gustavo Sanabria y Rebeca Põldaas.
- **Fuente oficial:** https://ebible.org/details.php?id=spavbl
- **Archivo usado:** https://raw.githubusercontent.com/seven1m/open-bibles/master/spa-vbl.usfx.xml
- **Licencia:** [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es). Permite compartir y adaptar el texto, también con fines comerciales, si se cumplen estas reglas:
  1. Dar crédito, enlazar la licencia e indicar los cambios, sin dar a entender que los autores respaldan la app. Lo cumple la pantalla «Acerca de».
  2. Publicar con la misma licencia lo que se adapte del texto. Por eso los archivos con texto de la VBL (`units.json`, `dailyVerses.json`, `public/passages/es.json` y `sources/vbl.json`) llevan CC BY-SA 4.0.
- **Contradicción en la fuente:** la portada del archivo permite derivados con la licencia anterior, pero más abajo dice que «el texto no debe ser cambiado». Por prudencia, cada versículo se muestra completo y con sus mismas palabras (el panel de lectura solo separa algunas que la fuente trae pegadas, y «Acerca de» lo dice), y los ejercicios solo ocultan o desordenan palabras para practicar. Antes de publicar la app conviene confirmarlo en info@freebibleministry.org.

### Inglés

- **Versión:** Berean Standard Bible (BSB).
- **Derechos:** dominio público desde el 30 de abril de 2023. Se puede usar de cualquier forma y sin permiso. Los créditos no son obligatorios, pero sus autores los agradecen y la pantalla «Acerca de» los muestra.
- **Fuente oficial:** https://berean.bible y sus [condiciones](https://berean.bible/terms.htm)
- **Archivos usados:** los 66 libros en formato USFM de https://github.com/Asjas/berean-standard-bible, en una copia fija (`aabb369`). `scripts/import-bsb.ts` comprueba su huella antes de usarlos.

### Portugués

- **Versión:** Bíblia Livre (BLIVRE), febrero de 2018, en su edición con el Textus Receptus. Actualiza la traducción de João Ferreira de Almeida.
- **Derechos:** © Diego Santos, Mario Sérgio y Marco Teles, http://sites.google.com/site/biblialivre/
- **Fuente oficial:** https://ebible.org/details.php?id=porbr2018
- **Archivo usado:** https://ebible.org/Scriptures/porbr2018_usfm.zip. `scripts/import-blivre.ts` comprueba su huella antes de usarlo.
- **Licencia:** [CC BY 3.0 Brasil](https://creativecommons.org/licenses/by/3.0/br/), según eBible.org y el proyecto. Permite compartir y adaptar el texto, también con fines comerciales, si se da crédito (autores, fuente, licencia y fecha de la versión) y se indican los cambios. Lo cumple la pantalla «Acerca de».
- **Qué se quita al importar:** notas, títulos, las letras hebreas del Salmo 119 y las marcas de las palabras añadidas por los traductores. Las palabras no cambian, salvo en la errata siguiente.
- **Errata corregida:** Josué 6:20 dice en la fuente «Logo obedecemos povo subiu à cidade» y la app muestra «Logo o povo subiu à cidade». Es el único cambio de palabras. Lo aplica `CORRECTIONS` en `scripts/import-blivre.ts`, así que se mantiene al volver a importar, y la pantalla «Acerca de» lo indica. Si la fuente cambia ese versículo, la importación se detiene y avisa.

### Cuadros

Todos los autores murieron hace más de 100 años. Cada página de Wikimedia Commons indica que la imagen está en el dominio público: con la plantilla PD-Art, o PD-old en el caso de Van Gogh. La de _San Pedro y san Juan curan al hombre cojo_ la donó el Museo Metropolitano de Nueva York como CC0. Las imágenes solo se redujeron y se pasaron a WebP. En la de _La liberación de san Pedro_ se recortaron también el techo y el zócalo de la sala, que salían en la foto, y dos cuadros tienen un detalle para su miniatura. Los créditos no son obligatorios, pero la pantalla «Acerca de» los muestra.

- _El regreso de la paloma al arca_, John Everett Millais, 1851: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Millais_-_Die_R%C3%BCckkehr_der_Taube_zur_Arche_Noah.jpg)
- _La túnica de José_, Diego Velázquez, 1630: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Diego_Vel%C3%A1zquez_065.jpg)
- _Los israelitas recogiendo el maná en el desierto_, Nicolas Poussin, 1637–1639: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:La_Manne_-_Nicolas_Poussin_-_Mus%C3%A9e_du_Louvre_Peintures_INV_7275.jpg)
- _Moisés rompiendo las tablas de la Ley_, Rembrandt, 1659: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rembrandt_-_Moses_with_the_Ten_Commandments_-_Google_Art_Project.jpg)
- _El buen samaritano_, Vincent van Gogh, 1890: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_The_Good_Samaritan,_1890_-_Google_Art_Project.jpg)
- _La cena de Emaús_, Caravaggio, 1601: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Supper_at_Emmaus-Caravaggio_%281601%29.jpg)
- _Josué cruza el río Jordán con el arca del pacto_, Benjamin West, 1800: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Benjamin_West_-_Joshua_passing_the_River_Jordan_with_the_Ark_of_the_Covenant_-_Google_Art_Project.jpg)
- _La toma de Jericó_, Jean Fouquet, c. 1470–1475: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jean_Fouquet_001.jpg). Commons da otra fecha; esta es la de [Val de Loire Patrimonio Mundial](https://loirevalley-worldheritage.org/Know/Explore/Le-Val-de-Loire-au-naturel/Le-climat-du-Val-de-Loire/Antiquites-judaiques-la-Prise-de-Jericho-1470-1475-Jean-FOUQUET).
- _Pentecostés_, El Greco, c. 1600: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Pentecost%C3%A9s_%28El_Greco,_c._1600%29_Prado.jpg)
- _San Pedro y san Juan curan al hombre cojo_, Nicolas Poussin, 1655: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Saints_Peter_and_John_Healing_the_Lame_Man_MET_DP340180.jpg)
- _La lapidación de san Esteban_, Rembrandt, 1625: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rembrandt-Lapidation-Saint-%C3%89tienne-MBA-Lyon.jpg)
- _El bautismo del eunuco_, Rembrandt, 1626: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rembrandt,_The_Baptism_of_the_Eunuch,_1626,_Museum_Catharijneconvent,_Utrecht.jpg)
- _La conversión de san Pablo en el camino a Damasco_, Caravaggio, c. 1600–1601: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Conversion_on_the_Way_to_Damascus-Caravaggio_%28c.1600-1%29.jpg)
- _La liberación de san Pedro_, Rafael, 1514: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Raphael_-_Deliverance_of_Saint_Peter.jpg)
- _San Pablo predicando en Atenas_, Rafael, 1515: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:V%26A_-_Raphael,_St_Paul_Preaching_in_Athens_%281515%29.jpg). Es el cartón para un tapiz, no _La escuela de Atenas_.
- _San Pablo en Malta_, Adam Elsheimer, c. 1600: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Adam_Elsheimer_-_St._Paulus_auf_Malta.jpg)
