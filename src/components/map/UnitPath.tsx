import { getLessonStatus } from '../../lib/progress';
import { getUnitTheme } from '../../lib/unitThemes';
import type { Lesson, Unit } from '../../types/lesson';
import { LessonNode } from './LessonNode';
import { PathConnector } from './PathConnector';
import { UnitHeader } from './UnitHeader';

/** Posiciones que se repiten para formar el zigzag, en porcentaje del ancho y con su clase de Tailwind. */
const ZIGZAG = [
  { x: 50, className: 'left-1/2' },
  { x: 72, className: 'left-[72%]' },
  { x: 50, className: 'left-1/2' },
  { x: 28, className: 'left-[28%]' },
];
const positionOf = (index: number) => ZIGZAG[index % ZIGZAG.length];

interface UnitPathProps {
  unit: Unit;
  /** Las lecciones de todas las unidades de la ruta, en orden, para saber cuál toca. */
  lessonIds: string[];
  completedIds: string[];
  onOpenLesson: (lesson: Lesson) => void;
}

export function UnitPath({ unit, lessonIds, completedIds, onOpenLesson }: UnitPathProps) {
  const theme = getUnitTheme(unit.colorTheme);
  const completedCount = unit.lessons.filter((lesson) => completedIds.includes(lesson.id)).length;
  return (
    <section>
      <UnitHeader unit={unit} completedCount={completedCount} theme={theme} />
      <ol className="mt-6">
        {unit.lessons.map((lesson, index) => (
          <li key={lesson.id} className="relative pb-14 last:pb-0">
            {index < unit.lessons.length - 1 && (
              <PathConnector
                from={positionOf(index).x}
                to={positionOf(index + 1).x}
                done={completedIds.includes(lesson.id)}
              />
            )}
            <div className={`relative w-40 -translate-x-1/2 ${positionOf(index).className}`}>
              <LessonNode
                lesson={lesson}
                status={getLessonStatus(lesson.id, lessonIds, completedIds)}
                theme={theme}
                onOpen={() => onOpenLesson(lesson)}
              />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
