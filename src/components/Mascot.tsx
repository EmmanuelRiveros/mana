import { motion, useReducedMotion, type TargetAndTransition, type Transition } from 'framer-motion';

/**
 * - `neutral`: tranquila y curiosa, para dar la bienvenida.
 * - `celebrate`: salta de alegría al acertar o al terminar.
 * - `encourage`: acompaña con cariño tras un fallo o un casi.
 * - `resting`: dormida, cuando no quedan vidas o la racha está en pausa.
 */
export type MascotMood = 'neutral' | 'celebrate' | 'encourage' | 'resting';

const COLORS = {
  outline: '#a8926b',
  body: '#fffdf8',
  wing: '#f5e6c8',
  beak: '#f59e0b',
  cheek: '#fbc9a8',
  ink: '#292524',
  spark: '#fbbf24',
  heart: '#e8745a',
};

/** Las reacciones ocurren 3 veces, con una pausa entre medias, y paran antes de 5 segundos para no distraer. */
const REACTION: Transition = { delay: 0.3, duration: 0.9, repeat: 2, repeatDelay: 0.6 };

/** Movimiento de todo el cuerpo, con las patas como punto de apoyo. Los de reposo se repiten despacio. */
const BODY: Record<MascotMood, TargetAndTransition> = {
  neutral: { rotate: [0, -3, 0], transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' } },
  // Se agacha, salta estirándose y se aplasta al caer, con un segundo salto más bajo.
  celebrate: {
    y: [0, 0, -24, 0, -9, 0],
    scaleX: [1, 1.14, 0.92, 1.12, 0.97, 1],
    scaleY: [1, 0.8, 1.12, 0.84, 1.04, 1],
    transition: { ...REACTION, times: [0, 0.16, 0.42, 0.66, 0.84, 1] },
  },
  // Se inclina hacia quien juega y asiente dos veces.
  encourage: { rotate: [0, 14, 5, 14, 5], transition: REACTION },
  resting: { scaleY: [1, 1.025, 1], transition: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' } },
};

/** Giro del ala desde el hombro, en grados. */
const WING_ANGLE: Record<MascotMood, number> = { neutral: 0, celebrate: 62, encourage: 24, resting: -4 };

/** Aleteos de una reacción. Acaban en el ángulo de reposo de ese estado. */
const WING_FLAPS: Partial<Record<MascotMood, number[]>> = {
  celebrate: [WING_ANGLE.celebrate, 0, 95, 20, 95, WING_ANGLE.celebrate],
  encourage: [WING_ANGLE.encourage, 55, 10, 55, WING_ANGLE.encourage],
};

const TAIL = 'M40 64 L13 57 Q7 57 9 63 L12 67 Q6 70 10 75 L16 77 Q13 83 20 84 L44 84 Z';
const NECK = 'M61 32 C56 48 46 52 38 60 L84 90 C95 84 101 62 98 42 Z';
const WING =
  'M70 61 C58 54 38 58 23 77 C22 80 25 82 28 81 C28 85 32 87 36 85 C50 91 66 87 73 76 C77 70 76 64 70 61 Z';

function Silhouette() {
  return (
    <>
      <path d={TAIL} />
      <ellipse cx="60" cy="74" rx="32" ry="24" />
      <path d={NECK} />
      <circle cx="79" cy="38" r="20" />
    </>
  );
}

interface MascotProps {
  mood: MascotMood;
  /** Tamaño, con clases de Tailwind. Ej. "size-20". */
  className?: string;
}

/** Paloma de Maná. Es decorativa: los lectores de pantalla la omiten porque el texto ya dice lo mismo. */
export function Mascot({ mood, className = 'size-20' }: MascotProps) {
  const still = useReducedMotion();
  const legs = mood === 'resting' ? null : 'M56 97 V107 M50 108 H61 M68 96 V107 M62 108 H73';
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 120"
      data-mood={mood}
      className={`shrink-0 overflow-visible ${className}`}
    >
      <motion.g
        animate={still ? undefined : BODY[mood]}
        style={{ originX: 0.5, originY: 1 }}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {legs && <path d={legs} fill="none" stroke={COLORS.beak} strokeWidth={3.5} />}
        {/* Dormida se acurruca un poco más abajo, sobre las patas. */}
        <g transform={mood === 'resting' ? 'translate(0 10)' : undefined}>
          <path d="M96 34 L111 41 L96 47 Z" fill={COLORS.beak} stroke={COLORS.beak} strokeWidth={3} />
          {/* Primero el contorno y encima el relleno: así las piezas se ven como una sola. */}
          <g fill={COLORS.outline} stroke={COLORS.outline} strokeWidth={5}>
            <Silhouette />
          </g>
          <g fill={COLORS.body}>
            <Silhouette />
          </g>
          <motion.path
            d={WING}
            fill={COLORS.wing}
            stroke={COLORS.outline}
            strokeWidth={2.5}
            style={{ originX: 0.86, originY: 0.25 }}
            initial={{ rotate: WING_ANGLE[mood] }}
            animate={{ rotate: (!still && WING_FLAPS[mood]) || WING_ANGLE[mood] }}
            transition={still ? { duration: 0 } : REACTION}
          />
          <circle cx="76" cy="47" r="4.5" fill={COLORS.cheek} />
          <Eye mood={mood} />
        </g>
      </motion.g>
      <Extras mood={mood} still={still === true} />
    </svg>
  );
}

function Eye({ mood }: { mood: MascotMood }) {
  if (mood === 'celebrate' || mood === 'resting') {
    const d = mood === 'celebrate' ? 'M80 38 Q85 30 90 38' : 'M80 36 Q85 42 90 36';
    return <path d={d} fill="none" stroke={COLORS.ink} strokeWidth={3} />;
  }
  return (
    <>
      <circle cx="85" cy="36" r="4.5" fill={COLORS.ink} />
      <circle cx="86.5" cy="34.5" r="1.5" fill="white" />
      {mood === 'encourage' && (
        <path d="M78 28 Q83 24 88 26" fill="none" stroke={COLORS.outline} strokeWidth={2.5} />
      )}
    </>
  );
}

const SPARKS = ['M20 22 V34 M14 28 H26', 'M44 8 V16 M40 12 H48', 'M106 12 V22 M101 17 H111'];

/** Los detalles alrededor de la paloma: brillos, un corazón o una «z». */
function Extras({ mood, still }: { mood: MascotMood; still: boolean }) {
  /** Aparece de golpe con cada salto o cada gesto, y late mientras dura. */
  const pop = (scale: number[], delay = 0) => ({
    initial: still ? (false as const) : { scale: 0 },
    animate: { scale: still ? 1 : scale },
    transition: { ...REACTION, delay: 0.3 + delay },
  });
  if (mood === 'celebrate') {
    return SPARKS.map((d, index) => (
      <motion.path
        key={d}
        d={d}
        stroke={COLORS.spark}
        strokeWidth={4}
        strokeLinecap="round"
        {...pop([0, 0, 1.6, 1], index * 0.08)}
      />
    ));
  }
  if (mood === 'encourage') {
    return (
      <motion.path
        d="M30 40 C18 32 17 20 25 19 C28 19 30 22 30 24 C30 22 32 19 35 19 C43 20 42 32 30 40 Z"
        fill={COLORS.heart}
        {...pop([1, 1.5, 1, 1.35, 1])}
      />
    );
  }
  if (mood === 'resting') {
    return (
      <motion.path
        d="M96 14 H108 L96 28 H108 M84 4 H92 L84 13 H92"
        fill="none"
        stroke={COLORS.outline}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={still ? undefined : { opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
      />
    );
  }
  return null;
}
