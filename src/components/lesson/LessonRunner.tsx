import { AnimatePresence, motion } from 'framer-motion';
import { Flag, HeartPulse, RotateCcw, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useHearts } from '../../hooks/useHearts';
import { useLanguage, useMessages } from '../../hooks/useLanguage';
import { speakAll, useStopSpeaking } from '../../hooks/useSpeech';
import type { LessonPoint } from '../../lib/continueLesson';
import { isSelfChecking } from '../../lib/matchPairs';
import { REACTION, SLIDE } from '../../lib/motion';
import {
  narrateContext,
  narrateExercise,
  narrateExplanation,
  narratePrompt,
  narrateVerse,
} from '../../lib/narration';
import { MAX_HEARTS } from '../../lib/progress';
import { isSameTry, judge, type NearMiss } from '../../lib/nearMiss';
import type { StudySource } from '../../lib/report';
import type { SoundName } from '../../lib/sounds';
import { getSpeakingKey, speak, stopSpeaking, unlockSpeech } from '../../lib/speech';
import { useSettingsStore } from '../../store/useSettingsStore';
import type { Exercise } from '../../types/lesson';
import { Button } from '../layout/Button';
import { HeartStat } from '../layout/HeartStat';
import { SpeakButton } from '../layout/SpeakButton';
import { ReportDialog } from '../report/ReportDialog';
import { Confetti } from './Confetti';
import { ExerciseView } from './ExerciseView';
import { ExitDialog } from './ExitDialog';
import { FeedbackBanner, NearMissBanner } from './FeedbackBanner';
import { IntroCard } from './IntroCard';
import { ProgressBar } from './ProgressBar';
import { ScreenTitle } from './ScreenTitle';
import { SummaryCard } from './SummaryCard';

/** Pausa antes de leer la explicación, para que no se encime con el sonido de acierto o de fallo. */
const EXPLANATION_DELAY_MS = 300;

/** Lo que se gana al terminar. El XP es 0 en un repaso. */
export type Reward = { type: 'xp'; amount: number } | { type: 'heart' };

/** Lo que se practica de una vez: una lección, el versículo del día o una práctica para recuperar una vida. */
export interface Study {
  title: string;
  /** Para decir dónde está un error al avisar de él. */
  source?: StudySource;
  /** Versículo de la intro. La práctica de recuperación mezcla ejercicios y no tiene uno. */
  passage: { id: string; reference: string; text: string; context: string } | null;
  /** Cuadro de la intro. */
  artworkId?: string;
  /** Cuadros que entran en la galería al terminar. */
  newArtworkCount?: number;
  exercises: Exercise[];
  reward: Reward;
}

/** Un turno de la práctica. Los ejercicios fallados vuelven una sola vez, al final. */
interface Turn {
  exercise: Exercise;
  isRetry: boolean;
}

interface LessonRunnerProps {
  study: Study;
  /** Dónde seguir una lección a medias. Sin él, empieza por la intro. */
  startAt?: LessonPoint | null;
  streak: number;
  onSound: (name: SoundName) => void;
  onMistake: () => void;
  /** Al empezar el primer ejercicio. */
  onStart?: () => void;
  /** Al empezar y tras cada respuesta. Quien lo usa guarda el avance; sin él, salir lo pierde. */
  onAdvance?: (point: LessonPoint) => void;
  onComplete: () => void;
  onExit: () => void;
  /** Salir directo a la galería de cuadros, desde el resumen. */
  onOpenGallery: () => void;
}

/** Motor de lección a pantalla completa: intro, ejercicios con feedback y resumen. */
export function LessonRunner({
  study,
  startAt,
  streak,
  onSound,
  onMistake,
  onStart,
  onAdvance,
  onComplete,
  onExit,
  onOpenGallery,
}: LessonRunnerProps) {
  const { exercises, reward } = study;
  const isHeartPractice = reward.type === 'heart';
  const t = useMessages();
  const ref = useRef<HTMLDialogElement>(null);
  const [turns, setTurns] = useState<Turn[]>(() => [
    ...exercises.map((exercise) => ({ exercise, isRetry: false })),
    ...(startAt?.failedIndexes ?? []).map((index) => ({ exercise: exercises[index], isRetry: true })),
  ]);
  /** 0 es la intro, de 1 a N los turnos y N + 1 el resumen. */
  const [step, setStep] = useState(startAt ? startAt.exerciseIndex + 1 : 0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [checked, setChecked] = useState(false);
  /** Presente cuando a la respuesta actual solo le queda un error al ordenar. */
  const [nearMiss, setNearMiss] = useState<NearMiss>();
  /** La respuesta que recibió el aviso «¡Casi lo tienes!» en este turno. Solo hay un aviso por turno. */
  const [warned, setWarned] = useState<NearMiss>();
  /** El aviso se ve hasta que cambia el orden. */
  const [warningOpen, setWarningOpen] = useState(false);
  /** El orden sigue siendo el avisado: comprobarlo otra vez solo quitaría una vida. */
  const blocked = isSameTry(nearMiss, warned);
  /** Ya hubo un fallo en este turno, en un ejercicio que se comprueba solo. Los siguientes no quitan otra vida. */
  const [missed, setMissed] = useState(false);
  /** Aciertos al primer intento: son los únicos que cuentan para la precisión. */
  const [correctCount, setCorrectCount] = useState(() =>
    startAt ? Math.min(startAt.exerciseIndex, exercises.length) - startAt.failedIndexes.length : 0,
  );
  const [confirmingExit, setConfirmingExit] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [heartGained, setHeartGained] = useState(false);
  const { hearts } = useHearts();
  /** El turno empezó sin vidas. Si se acaban a mitad, el aviso espera al final: movería las fichas bajo el dedo. */
  const [startedEmpty, setStartedEmpty] = useState(hearts === 0);
  const language = useLanguage();
  const autoRead = useSettingsStore((settings) => settings.autoRead);
  /** La explicación que está a punto de leerse sola. */
  const explanationTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const turn: Turn | undefined = turns[step - 1];
  const finished = step > turns.length;
  /** Un ejercicio fallado no avanza la barra hasta su repaso. */
  const retriesDone = turns
    .slice(0, checked ? step : Math.max(0, step - 1))
    .filter((other) => other.isRetry).length;

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useStopSpeaking(step);
  // Va después de `useStopSpeaking`: primero calla la pantalla anterior y luego empieza la nueva.
  useEffect(() => {
    if (!autoRead) return;
    const { passage } = study;
    if (turn) void speakAll(narrateExercise(turn.exercise), language);
    else if (step === 0 && passage)
      void speakAll(
        [narrateVerse(passage.id, passage.text), narrateContext(passage.id, passage.context)],
        language,
      );
    // Solo al entrar a cada pantalla: el resto no cambia mientras está abierta.
  }, [step]);
  useEffect(() => {
    if (!autoRead || !checked || !turn) return;
    const { key, text } = narrateExplanation(turn.exercise);
    explanationTimer.current = setTimeout(() => {
      // Si en la pausa se tocó la bocina o se dejó la app, no hay nada que empezar.
      if (getSpeakingKey() === null && !document.hidden) void speak(key, text, language);
    }, EXPLANATION_DELAY_MS);
    // «Continuar», salir o abrir la cita durante la pausa la cancelan. Si ya suena, la detiene `useStopSpeaking`.
    return () => clearTimeout(explanationTimer.current);
  }, [checked]);

  /**
   * Se avanza al comprobar y no al pulsar «Continuar»: así, cerrar la app no deja contestar otra vez. La última
   * respuesta es la excepción, porque sin ella ya no quedaría nada que seguir.
   */
  function saveAdvance(currentTurns: Turn[], nextIndex: number) {
    onAdvance?.({
      exerciseIndex: Math.min(nextIndex, currentTurns.length - 1),
      failedIndexes: currentTurns
        .filter((other) => other.isRetry)
        .map((other) => exercises.indexOf(other.exercise)),
    });
  }

  function check() {
    if (blocked) return;
    stopSpeaking();
    // La explicación empieza después de la pausa, y el permiso para sonar solo se consigue en el toque.
    if (autoRead) unlockSpeech();
    const verdict = judge(answer === true, nearMiss, warned);
    onSound(verdict);
    if (verdict === 'almost') {
      setWarned(nearMiss);
      setWarningOpen(true);
      return;
    }
    setChecked(true);
    if (answer) recordSuccess();
    else recordMistake();
  }

  /** Resuelto sin fallos: a la primera suma para la precisión. */
  function recordSuccess() {
    saveAdvance(turns, step);
    if (!turn?.isRetry) setCorrectCount(correctCount + 1);
  }

  /** El primer fallo de un turno: quita una vida y deja el ejercicio para el repaso, salvo que ya sea el repaso. */
  function recordMistake() {
    if (!turn) return;
    const nextTurns = turn.isRetry ? turns : [...turns, { exercise: turn.exercise, isRetry: true }];
    saveAdvance(nextTurns, step);
    if (turn.isRetry) return;
    setTurns(nextTurns);
    if (!isHeartPractice) onMistake();
  }

  /** Un intento en un ejercicio que se comprueba solo. Falle lo que falle, cada turno cuenta un solo fallo. */
  function attempt(isCorrect: boolean, isComplete: boolean) {
    if (checked) return;
    stopSpeaking();
    onSound(isCorrect ? 'correct' : 'wrong');
    if (!isCorrect) {
      if (!missed) recordMistake();
      setMissed(true);
    }
    if (!isComplete) return;
    if (autoRead) unlockSpeech();
    setAnswer(true);
    setChecked(true);
    if (!missed) recordSuccess();
  }

  function goToNext() {
    if (step === 0) {
      onStart?.();
      saveAdvance(turns, 0);
    }
    if (step === turns.length) {
      setHeartGained(isHeartPractice && hearts < MAX_HEARTS);
      onComplete();
      onSound('finish');
    }
    setStep(step + 1);
    setAnswer(null);
    setNearMiss(undefined);
    setWarned(undefined);
    setMissed(false);
    setStartedEmpty(hearts === 0);
    setChecked(false);
  }

  function requestExit() {
    if (turn) setConfirmingExit(true);
    else onExit();
  }

  return (
    <dialog
      ref={ref}
      aria-label={study.title}
      onCancel={(event) => {
        // Los paneles que se abren encima también emiten «cancel»: solo cuenta el de esta pantalla.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        requestExit();
      }}
      // El navegador puede cerrarla sin preguntar si se pulsa Escape varias veces seguidas.
      onClose={(event) => event.target === event.currentTarget && !event.currentTarget.open && onExit()}
      className="mx-auto h-dvh max-h-none w-full max-w-md bg-cream text-stone-800 backdrop:bg-cream"
    >
      {/* `clip` y no `hidden`: así el foco en «Continuar» no desplaza la pantalla mientras sube el banner. */}
      <div className="relative flex h-full flex-col overflow-clip">
        {!finished && (
          <header className="flex items-center gap-3 px-2 py-2">
            <button
              type="button"
              onClick={requestExit}
              aria-label={t.exit.open}
              className="grid size-11 shrink-0 place-items-center text-stone-500 hover:bg-stone-100"
            >
              <X aria-hidden className="size-6" />
            </button>
            <ProgressBar done={correctCount + retriesDone} total={exercises.length} />
            <HeartStat />
            <button
              type="button"
              onClick={() => setReporting(true)}
              aria-label={t.report.openInLesson}
              title={t.report.openInLesson}
              className="-ml-2 grid size-11 shrink-0 place-items-center text-stone-500 hover:bg-stone-100"
            >
              <Flag aria-hidden className="size-4.5" />
            </button>
          </header>
        )}
        {isHeartPractice && !finished && (
          <p className="mx-5 flex items-center justify-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-sm font-bold text-rose-900">
            <HeartPulse aria-hidden className="size-4" />
            {t.heartPractice.label}
          </p>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            layoutScroll
            data-scroller
            variants={SLIDE}
            initial="enter"
            animate="center"
            exit="exit"
            className="flex-1 overflow-x-hidden overflow-y-auto px-5 pt-4 pb-12"
          >
            {step === 0 && <IntroCard study={study} />}
            {turn && (
              <>
                {hearts === 0 && (startedEmpty || checked) && !isHeartPractice && (
                  <p className="mb-4 rounded-xl bg-stone-100 p-3 text-sm">
                    <strong>{t.lesson.practiceMode}</strong> {t.lesson.practiceModeDetail}
                  </p>
                )}
                <div className="mb-6">
                  {turn.isRetry && (
                    <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-amber-800">
                      <RotateCcw aria-hidden className="size-4" />
                      {t.lesson.retry}
                    </p>
                  )}
                  <div className="flex items-start justify-between gap-1">
                    <ScreenTitle>{turn.exercise.prompt}</ScreenTitle>
                    <SpeakButton
                      narration={narratePrompt(turn.exercise)}
                      label={t.speech.prompt}
                      className="-mt-1.5"
                    />
                  </div>
                </div>
                <motion.div
                  variants={REACTION}
                  animate={checked ? (answer ? 'correct' : 'wrong') : undefined}
                >
                  <ExerciseView
                    exercise={turn.exercise}
                    checked={checked}
                    warning={warningOpen ? warned : undefined}
                    onAnswer={(isCorrect, nearMiss) => {
                      setAnswer(isCorrect);
                      setNearMiss(nearMiss);
                      setWarningOpen(false);
                    }}
                    onAttempt={attempt}
                  />
                </motion.div>
              </>
            )}
            {finished && (
              <SummaryCard
                reward={reward}
                hearts={hearts}
                heartGained={heartGained}
                correctCount={correctCount}
                total={exercises.length}
                streak={streak}
                newArtworkCount={study.newArtworkCount ?? 0}
                onOpenGallery={onOpenGallery}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {turn && checked ? (
          <FeedbackBanner
            exercise={turn.exercise}
            isCorrect={answer === true}
            afterMistakes={missed}
            onReadPassage={() => clearTimeout(explanationTimer.current)}
            onContinue={goToNext}
          />
        ) : (
          <footer data-lesson-footer className="relative shrink-0">
            {/* Difumina el texto que sigue por debajo, para que no quede cortado contra el botón. */}
            {!warningOpen && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-full h-8 bg-linear-to-t from-cream to-transparent"
              />
            )}
            {/* Siempre está presente: los lectores de pantalla solo anuncian lo que entra en una región que ya existía. */}
            <div aria-live="polite">{warned && warningOpen && <NearMissBanner nearMiss={warned} />}</div>
            {/* Va por encima del aviso, que sube desde detrás. El botón no cambia de sitio. */}
            {/* En la intro se separa más: al desplazarla, una bocina puede quedar justo encima del botón. */}
            <div
              className={`relative z-10 px-5 pb-safe-6 ${step === 0 ? 'pt-5 short:pt-4' : 'pt-2'} ${warningOpen ? 'bg-amber-100' : ''}`}
            >
              {step === 0 && <Button onClick={goToNext}>{t.lesson.start}</Button>}
              {turn && !isSelfChecking(turn.exercise) && (
                // `aria-disabled` y no `disabled`: así el aviso no le quita el foco a quien usa el teclado.
                <Button disabled={answer === null} aria-disabled={blocked || undefined} onClick={check}>
                  {t.lesson.check}
                </Button>
              )}
              {finished && <Button onClick={onExit}>{t.lesson.backToMap}</Button>}
            </div>
          </footer>
        )}
        {finished && <Confetti />}
      </div>

      {reporting && (
        <ReportDialog
          place={{
            source: study.source,
            exercise: turn && {
              id: turn.exercise.id,
              index: exercises.indexOf(turn.exercise),
              total: exercises.length,
            },
          }}
          onClose={() => setReporting(false)}
        />
      )}
      {confirmingExit && (
        <ExitDialog
          isSaved={onAdvance !== undefined}
          onStay={() => setConfirmingExit(false)}
          onExit={onExit}
        />
      )}
    </dialog>
  );
}
