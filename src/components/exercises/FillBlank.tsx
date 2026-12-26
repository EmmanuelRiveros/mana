import { useState } from 'react';
import { useMessages } from '../../hooks/useLanguage';
import type { FillBlankExercise } from '../../types/lesson';
import { OptionButton } from './OptionButton';
import type { ExerciseProps } from './types';

export function FillBlank({ exercise, checked, onAnswer }: ExerciseProps<FillBlankExercise>) {
  const { sentenceParts, options, correctAnswer } = exercise;
  const t = useMessages();
  const correctIndex = options.indexOf(correctAnswer);
  const [selected, setSelected] = useState<number | null>(null);
  const [before, after] = sentenceParts;
  return (
    <>
      <p className="font-serif text-xl leading-relaxed">
        {before}
        <span className="inline-block min-w-24 border-b-2 border-stone-400 px-1 text-center font-bold">
          {/* Al comprobar, la frase queda siempre bien escrita. */}
          {checked ? (
            correctAnswer
          ) : selected !== null ? (
            options[selected]
          ) : (
            <span className="sr-only">{t.exercise.blank}</span>
          )}
        </span>
        {after}
      </p>
      <div className="mt-6 space-y-3">
        {options.map((option, index) => (
          <OptionButton
            key={option}
            label={option}
            selected={selected === index}
            isCorrect={index === correctIndex}
            checked={checked}
            onSelect={() => {
              setSelected(index);
              onAnswer(index === correctIndex);
            }}
          />
        ))}
      </div>
    </>
  );
}
