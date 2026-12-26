import { Volume2, VolumeX } from 'lucide-react';
import { useMessages } from '../../hooks/useLanguage';
import { playSound } from '../../lib/sounds';
import { useSettingsStore } from '../../store/useSettingsStore';

export function SoundSwitch() {
  const { soundOn, toggleSound } = useSettingsStore();
  const t = useMessages();
  const Icon = soundOn ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={soundOn}
      onClick={() => {
        if (!soundOn) playSound('correct');
        toggleSound();
      }}
      className="flex min-h-14 w-full items-center gap-3 border-2 border-b-4 border-stone-300 bg-white px-4 py-2 font-bold active:mb-0.5 active:translate-y-0.5 active:border-b-2"
    >
      <Icon aria-hidden className="size-6 text-stone-600" />
      <span className="flex-1 text-left">{t.settings.sounds}</span>
      <span
        aria-hidden
        className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${soundOn ? 'bg-emerald-700' : 'bg-stone-300'}`}
      >
        <span
          className={`size-5 rounded-full bg-white transition-transform duration-150 motion-reduce:transition-none ${soundOn ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  );
}
