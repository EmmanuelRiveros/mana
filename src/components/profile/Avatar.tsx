import { Bird, Fish, Mountain, Sprout, Sun, Wheat, type LucideIcon } from 'lucide-react';
import type { AvatarId } from '../../types/profile';

/** Las clases van escritas enteras para que Tailwind las encuentre. */
const AVATARS: Record<AvatarId, { icon: LucideIcon; className: string }> = {
  sun: { icon: Sun, className: 'bg-amber-200 text-amber-900' },
  sprout: { icon: Sprout, className: 'bg-emerald-200 text-emerald-900' },
  bird: { icon: Bird, className: 'bg-sky-200 text-sky-900' },
  fish: { icon: Fish, className: 'bg-indigo-200 text-indigo-900' },
  mountain: { icon: Mountain, className: 'bg-rose-200 text-rose-900' },
  wheat: { icon: Wheat, className: 'bg-orange-200 text-orange-900' },
};

const SIZES = {
  medium: { circle: 'size-14', icon: 'size-7' },
  large: { circle: 'size-20', icon: 'size-10' },
};

export function Avatar({ id, size }: { id: AvatarId; size: keyof typeof SIZES }) {
  const { icon: Icon, className } = AVATARS[id];
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full ${SIZES[size].circle} ${className}`}
    >
      <Icon className={SIZES[size].icon} />
    </span>
  );
}
