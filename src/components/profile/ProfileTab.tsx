import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { getAchievements } from '../../lib/achievements';
import { getStreak } from '../../lib/progress';
import { useProgressStore } from '../../store/useProgressStore';
import type { Achievement } from '../../types/achievement';
import type { Unit } from '../../types/lesson';
import { PageHeader } from '../layout/PageHeader';
import { ReportDialog } from '../report/ReportDialog';
import { AchievementMedal } from './AchievementMedal';
import { Avatar } from './Avatar';
import { EditProfileDialog } from './EditProfileDialog';
import { ResetDialog } from './ResetDialog';
import { SettingsSection } from './SettingsSection';
import { StatsGrid } from './StatsGrid';

interface ProfileTabProps {
  now: Date;
  units: Unit[];
  achievements: Achievement[];
  onOpenGuide: () => void;
  onOpenAbout: () => void;
  /** Se llama después de borrar el progreso. */
  onReset: () => void;
}

export function ProfileTab({ now, units, achievements, onOpenGuide, onOpenAbout, onReset }: ProfileTabProps) {
  const t = useMessages();
  const progress = useProgressStore();
  const [openDialog, setOpenDialog] = useState<'edit' | 'report' | 'reset' | null>(null);
  const { name, avatarId } = progress;
  const medals = getAchievements(achievements, progress, units);
  const closeDialog = () => setOpenDialog(null);

  return (
    <>
      <PageHeader title={t.nav.profile} />
      <main className="space-y-8 px-5 pt-5 pb-8">
        <section className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar id={avatarId} size="large" />
            <p className="min-w-0 flex-1 text-2xl leading-tight font-bold wrap-anywhere">
              {name || t.profile.noName}
            </p>
            <button
              type="button"
              onClick={() => setOpenDialog('edit')}
              aria-label={t.profile.edit}
              title={t.profile.edit}
              className="grid size-12 shrink-0 place-items-center border-2 border-b-4 border-stone-300 bg-white text-stone-600 active:mb-0.5 active:translate-y-0.5 active:border-b-2"
            >
              <Pencil aria-hidden className="size-5" />
            </button>
          </div>
          <StatsGrid
            streak={getStreak(progress, now)}
            bestStreak={progress.bestStreak}
            xp={progress.xp}
            completedLessons={progress.completedLessonIds.length}
            totalLessons={units.reduce((sum, unit) => sum + unit.lessons.length, 0)}
          />
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h3 className="text-lg font-bold">{t.profile.achievements}</h3>
            <p className="font-bold text-stone-600">
              {t.countOf(medals.filter((medal) => medal.unlocked).length, medals.length)}
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-3">
            {medals.map((status) => (
              <AchievementMedal key={status.achievement.id} status={status} />
            ))}
          </ul>
        </section>

        <SettingsSection
          onReport={() => setOpenDialog('report')}
          onOpenGuide={onOpenGuide}
          onOpenAbout={onOpenAbout}
          onReset={() => setOpenDialog('reset')}
        />
      </main>

      {openDialog === 'edit' && (
        <EditProfileDialog
          profile={{ name, avatarId }}
          onSave={(profile) => {
            progress.updateProfile(profile);
            closeDialog();
          }}
          onClose={closeDialog}
        />
      )}
      {openDialog === 'report' && <ReportDialog onClose={closeDialog} />}
      {openDialog === 'reset' && (
        <ResetDialog
          onReset={() => {
            progress.resetProgress();
            closeDialog();
            onReset();
          }}
          onClose={closeDialog}
        />
      )}
    </>
  );
}
