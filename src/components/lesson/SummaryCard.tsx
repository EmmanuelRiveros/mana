import { motion } from 'framer-motion';
import { Flame, Heart, Star, Target, type LucideIcon } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { STAGGER, STAGGER_ITEM } from '../../lib/motion';
import { MAX_HEARTS } from '../../lib/progress';
import { NewArtworkNote } from '../art/NewArtworkNote';
import { Mascot } from '../Mascot';
import type { Reward } from './LessonRunner';
import { ScreenTitle } from './ScreenTitle';

interface SummaryCardProps {
  reward: Reward;
  /** Vidas al terminar una práctica de recuperación. */
  hearts: number;
  /** Si esa práctica devolvió una vida. Es false cuando ya estaban todas. */
  heartGained: boolean;
  correctCount: number;
  total: number;
  streak: number;
  /** Cuadros que se descubren al terminar. */
  newArtworkCount: number;
  onOpenGallery: () => void;
}

export function SummaryCard({
  reward,
  hearts,
  heartGained,
  correctCount,
  total,
  streak,
  newArtworkCount,
  onOpenGallery,
}: SummaryCardProps) {
  const t = useMessages();
  return (
    <motion.div variants={STAGGER} initial="hidden" animate="visible" className="space-y-6 pt-2">
      <motion.div variants={STAGGER_ITEM} className="text-center">
        <Mascot mood="celebrate" className="mx-auto mb-2 size-24" />
        <ScreenTitle>{t.summary.title}</ScreenTitle>
        {reward.type === 'xp' && reward.amount === 0 && (
          <p className="mt-2 text-stone-600">{t.summary.alreadyDone}</p>
        )}
      </motion.div>
      {newArtworkCount > 0 && (
        <motion.div variants={STAGGER_ITEM}>
          <NewArtworkNote count={newArtworkCount} onOpen={onOpenGallery} />
        </motion.div>
      )}
      <ul className="space-y-3">
        {reward.type === 'xp' ? (
          <Result
            icon={Star}
            iconClass="fill-amber-400 text-amber-600"
            label={t.summary.xp}
            value={`+${reward.amount}`}
          />
        ) : (
          <Result
            icon={Heart}
            iconClass="fill-rose-500 text-rose-600"
            label={t.heartPractice.hearts}
            detail={heartGained ? t.heartPractice.gained : t.heartPractice.alreadyFull}
            value={t.countOf(hearts, MAX_HEARTS)}
          />
        )}
        <Result
          icon={Target}
          iconClass="text-emerald-700"
          label={t.summary.accuracy}
          detail={t.summary.firstTry(correctCount, total)}
          value={t.summary.percent(Math.round((correctCount / total) * 100))}
        />
        <Result
          icon={Flame}
          iconClass="fill-orange-500 text-orange-600"
          label={t.summary.streak}
          value={t.days(streak)}
        />
      </ul>
    </motion.div>
  );
}

interface ResultProps {
  icon: LucideIcon;
  iconClass: string;
  label: string;
  detail?: string;
  value: string;
}

function Result({ icon: Icon, iconClass, label, detail, value }: ResultProps) {
  return (
    <motion.li
      variants={STAGGER_ITEM}
      className="flex items-center gap-4 rounded-2xl border-2 border-stone-200 bg-white p-4"
    >
      <Icon aria-hidden className={`size-8 shrink-0 ${iconClass}`} />
      <span className="flex-1">
        <span className="block font-bold">{label}</span>
        {detail && <span className="block text-sm text-stone-600">{detail}</span>}
      </span>
      <span className="text-2xl font-bold">{value}</span>
    </motion.li>
  );
}
