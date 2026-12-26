import { useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import { narrateStatement } from '../../lib/narration';
import type { TrueFalseExercise } from '../../types/lesson';
import { SpeakButton } from '../layout/SpeakButton';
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
      <div className="flex items-start gap-1 rounded-2xl border-2 border-stone-200 bg-white p-5 pr-2">
        <p className="flex-1 text-xl leading-snug">{exercise.statement}</p>
        <SpeakButton
          narration={narrateStatement(exercise.id, exercise.statement)}
          label={t.speech.statement}
          className="-my-2"
        />
      </div>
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
