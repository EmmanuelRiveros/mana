import { useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import type { TrueFalseExercise } from '../../types/lesson';
import { OptionButton } from './OptionButton';
import type { ExerciseProps } from './types';

export function TrueFalse({ exercise, checked, onAnswer }: ExerciseProps<TrueFalseExercise>) {
  const t = useMessages();
  const [selected, setSelected] = useState<boolean | null>(null);
  const choices = [
    { value: true, label: t.exercise.fact },
    { value: false, label: t.exercise.myth },
  ];
  return (
    <>
      <p className="rounded-2xl border-2 border-stone-200 bg-white p-5 text-xl leading-snug">
        {exercise.statement}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {choices.map(({ value, label }) => (
          <OptionButton
            key={String(value)}
            label={label}
            selected={selected === value}
            isCorrect={value === exercise.isTrue}
            checked={checked}
            onSelect={() => {
              setSelected(value);
              onAnswer(value === exercise.isTrue);
            }}
          />
        ))}
      </div>
    </>
  );
}
