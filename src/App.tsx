import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AboutDialog } from './components/about/AboutDialog';
import { ExploreTab, INITIAL_EXPLORE } from './components/glossary/ExploreTab';
import { QuickGuide, type GuideStep } from './components/guide/QuickGuide';
import { BottomNav } from './components/layout/BottomNav';
import { TopBar } from './components/layout/TopBar';
import { LessonRunner, type Study } from './components/lesson/LessonRunner';
import { NoHeartsDialog } from './components/lesson/NoHeartsDialog';
import { ContinueBar } from './components/map/ContinueBar';
import { DailyVerseCard } from './components/map/DailyVerseCard';
import { RoutePicker } from './components/map/RoutePicker';
import { StreakGreeting } from './components/map/StreakGreeting';
import { UnitPath } from './components/map/UnitPath';
import { ProfileTab } from './components/profile/ProfileTab';
import { VersesTab } from './components/verses/VersesTab';
import { useHeld } from './hooks/useHeld';
import { useContent, useLanguage, useMessages } from './hooks/useLanguage';
import { useStopSpeaking } from './hooks/useSpeech';
import { useNow } from './hooks/useNow';
import { useTabs } from './hooks/useTabs';
import { countNewArtworks, getGallery } from './lib/artworkGallery';
import {
  getContinueKind,
  getContinueTarget,
  hasStarted,
  type ContinueTarget,
  type LessonPoint,
} from './lib/continueLesson';
import { getDailyVerse } from './lib/dailyVerse';
import { toDateKey } from './lib/date';
import { pickHeartPractice } from './lib/heartPractice';
import { MOVE_SPRING } from './lib/motion';
import { DAILY_VERSE_XP, getHearts, getStreak, hasStudiedToday, isDailyVerseDone } from './lib/progress';
import { getCurrentRoute, getRouteUnits } from './lib/routes';
import { playSound } from './lib/sounds';
import { useProgressStore } from './store/useProgressStore';
import { useSettingsStore } from './store/useSettingsStore';
import type { DailyVerse, Lesson, Route } from './types/lesson';

interface Session {
  study: Study;
  /** Dónde seguir una lección a medias. */
  startAt?: LessonPoint | null;
  onStart?: () => void;
  onAdvance?: (point: LessonPoint) => void;
  onComplete: () => void;
}

export default function App() {
  const now = useNow();
  const progress = useProgressStore();
  const t = useMessages();
  const { tab, openTab, restart } = useTabs();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  /** Práctica que espera a que se recupere una vida. */
  const [waiting, setWaiting] = useState<Session | null>(null);
  const [explore, setExplore] = useState(INITIAL_EXPLORE);
  const { soundOn, routeId, guideSeen, setRoute, markGuideSeen } = useSettingsStore();
  /** Sale sola la primera vez. A quien ya practicó no le hace falta: puede abrirla desde Perfil. */
  const [guideOpen, setGuideOpen] = useState(() => !guideSeen && !hasStarted(progress));
  const language = useLanguage();
  const { about, achievements, artworks, dailyVerses, glossary, routes, units } = useContent();
  const shownXp = useHeld(progress.xp, session !== null);
  const shownStreak = useHeld(getStreak(progress, now), session !== null);
  const today = toDateKey(now);
  const verse = getDailyVerse(dailyVerses, today);
  const verseDone = isDailyVerseDone(progress, now);
  const route = getCurrentRoute(routes, units, routeId, progress.completedLessonIds);
  const routeUnits = getRouteUnits(route, units);
  const routeLessons = routeUnits.flatMap((unit) => unit.lessons);

  const continueTarget = getContinueTarget(routes, units, progress, routeId);

  // Los lectores de pantalla y el navegador necesitan saber en qué idioma está la página.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useStopSpeaking(tab);

  const galleryRef = useRef<HTMLElement>(null);
  /** Cuenta las veces que una lección lleva a la galería. */
  const [galleryVisits, setGalleryVisits] = useState(0);
  // Después de cerrarse la lección, que devuelve el foco a donde estaba.
  useEffect(() => {
    if (galleryVisits === 0) return;
    window.scrollTo(0, 0);
    galleryRef.current?.focus({ preventScroll: true });
  }, [galleryVisits]);

  function openGallery() {
    setSession(null);
    setExplore({ ...explore, view: 'gallery' });
    openTab('explore');
    setGalleryVisits(galleryVisits + 1);
  }

  /** Sin vidas no se empieza nada nuevo, pero sí se puede repasar o seguir lo que quedó a medias. */
  function open(next: Session, isReview: boolean) {
    if (!isReview && !next.startAt && getHearts(progress, new Date()) === 0) setWaiting(next);
    else setSession(next);
  }

  function openLesson({ id: routeId }: Route, lesson: Lesson, startAt: LessonPoint | null = null) {
    const isReview = progress.completedLessonIds.includes(lesson.id);
    const study: Study = {
      title: lesson.title,
      source: { routeId, lessonId: lesson.id },
      passage: {
        id: lesson.id,
        reference: lesson.verseRef,
        text: lesson.verseText,
        context: lesson.contextNote,
      },
      artworkId: lesson.artworkPlacement === 'intro' ? lesson.artworkId : undefined,
      newArtworkCount: countNewArtworks(units, lesson, progress.completedLessonIds),
      exercises: lesson.exercises,
      reward: { type: 'xp', amount: isReview ? 0 : lesson.xpReward },
    };
    const saveAdvance = (point: LessonPoint) =>
      progress.saveInProgressLesson({
        routeId,
        lessonId: lesson.id,
        exerciseCount: lesson.exercises.length,
        ...point,
      });
    open(
      {
        study,
        startAt,
        onStart: () => progress.startLesson(routeId, lesson.id),
        // Un repaso no se guarda a medias: «Continuar» dejaría de llevar a lo que falta.
        onAdvance: isReview ? undefined : saveAdvance,
        onComplete: () => progress.completeLesson(routeId, lesson.id, lesson.xpReward),
      },
      isReview,
    );
  }

  function openVerse(dailyVerse: DailyVerse) {
    const study: Study = {
      title: t.dailyVerse.title,
      source: { verseId: dailyVerse.id },
      passage: dailyVerse,
      exercises: dailyVerse.exercises,
      reward: { type: 'xp', amount: verseDone ? 0 : DAILY_VERSE_XP },
    };
    open({ study, onComplete: () => progress.completeDailyVerse(dailyVerse.id, today) }, verseDone);
  }

  function openContinue({ route, lesson, point }: ContinueTarget) {
    // El mapa queda en la ruta de la lección, para verla al volver.
    setRoute(route.id);
    openLesson(route, lesson, point);
  }

  /** Solo los pasos de lo que está en pantalla: con todo completado, por ejemplo, no hay botón principal. */
  const guideSteps: GuideStep[] = [];
  if (continueTarget)
    guideSteps.push({
      selector: '[data-continue]',
      title: t.guide.continueTitle,
      detail: t.guide.continueDetail(t.continueBar[getContinueKind(continueTarget)]),
      onOpen: () => openContinue(continueTarget),
    });
  if (verse)
    guideSteps.push({
      selector: '[data-daily-verse]',
      title: t.guide.verseTitle,
      detail: t.guide.verseDetail,
      onOpen: () => openVerse(verse),
    });

  function openHeartPractice() {
    const study: Study = {
      title: t.heartPractice.title,
      passage: null,
      exercises: pickHeartPractice(units, dailyVerses, progress, routeLessons[0]),
      reward: { type: 'heart' },
    };
    setSession({ study, onComplete: progress.completeHeartPractice });
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <h1 className="sr-only">{about.appName}</h1>
      {tab === 'learn' && (
        <>
          <TopBar
            streak={shownStreak}
            studiedToday={hasStudiedToday(progress, now)}
            xp={shownXp}
            onOpenAbout={() => setAboutOpen(true)}
            onPracticeHearts={openHeartPractice}
          />
          <main className="space-y-8 px-5 pt-5 pb-8">
            {shownStreak === 0 && <StreakGreeting isNew={progress.lastStudyDate === null} />}
            {verse && <DailyVerseCard verse={verse} done={verseDone} onOpen={() => openVerse(verse)} />}
            <RoutePicker
              routes={routes}
              units={units}
              current={route}
              completedIds={progress.completedLessonIds}
              onChange={setRoute}
            />
            {/* Al cambiar de ruta, su mapa sube a su sitio. Al abrir la app ya está puesto. */}
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                key={route.id}
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ ...MOVE_SPRING, opacity: { duration: 0.2 } }}
                className="space-y-8"
              >
                {routeUnits.map((unit) => (
                  <UnitPath
                    key={unit.id}
                    unit={unit}
                    lessonIds={routeLessons.map((lesson) => lesson.id)}
                    completedIds={progress.completedLessonIds}
                    onOpenLesson={(lesson) => openLesson(route, lesson)}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          </main>
        </>
      )}
      {tab === 'verses' && (
        <VersesTab
          units={units}
          dailyVerses={dailyVerses}
          progress={progress}
          onGoToLearn={() => openTab('learn')}
        />
      )}
      {tab === 'explore' && (
        <ExploreTab
          glossary={glossary}
          gallery={getGallery(artworks, routes, units, progress.completedLessonIds)}
          galleryRef={galleryRef}
          explore={explore}
          onChange={setExplore}
        />
      )}
      {tab === 'profile' && (
        <ProfileTab
          now={now}
          units={units}
          achievements={achievements}
          onOpenGuide={() => {
            openTab('learn');
            setGuideOpen(true);
          }}
          onOpenAbout={() => setAboutOpen(true)}
          onReset={restart}
        />
      )}
      {/* `sticky` y no `fixed`: ocupa su propio sitio al final de la página, así que nunca tapa la última lección. */}
      <div className="sticky bottom-0 z-10 mt-auto border-t-2 border-stone-200 bg-cream">
        {tab === 'learn' && continueTarget && (
          <ContinueBar target={continueTarget} onOpen={() => openContinue(continueTarget)} />
        )}
        <BottomNav current={tab} onChange={openTab} />
      </div>

      {tab === 'learn' && guideOpen && guideSteps.length > 0 && (
        <QuickGuide
          steps={guideSteps}
          onClose={() => {
            markGuideSeen();
            setGuideOpen(false);
          }}
        />
      )}
      {aboutOpen && <AboutDialog about={about} artworks={artworks} onClose={() => setAboutOpen(false)} />}
      {/* Tras una práctica de recuperación se vuelve aquí, ya con una vida para empezar lo que esperaba. */}
      {waiting && !session && (
        <NoHeartsDialog
          onStart={() => {
            setSession(waiting);
            setWaiting(null);
          }}
          onPractice={openHeartPractice}
          onClose={() => setWaiting(null)}
        />
      )}
      {session && (
        <LessonRunner
          study={session.study}
          startAt={session.startAt}
          streak={getStreak(progress, now)}
          onSound={(name) => soundOn && playSound(name)}
          onMistake={progress.loseHeart}
          onStart={session.onStart}
          onAdvance={session.onAdvance}
          onComplete={session.onComplete}
          onExit={() => setSession(null)}
          onOpenGallery={openGallery}
        />
      )}
    </div>
  );
}
