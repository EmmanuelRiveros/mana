import { useState } from 'react';
import type { MultipleChoiceExercise } from '../../types/lesson';
import { OptionButton } from './OptionButton';
import type { ExerciseProps } from './types';

export function MultipleChoice({ exercise, checked, onAnswer }: ExerciseProps<MultipleChoiceExercise>) {
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <div className="space-y-3">
      {exercise.options.map((option, index) => (
        <OptionButton
          key={option}
          label={option}
          selected={selected === index}
          isCorrect={index === exercise.correctIndex}
          checked={checked}
          onSelect={() => {
            setSelected(index);
            onAnswer(index === exercise.correctIndex);
          }}
        />
      ))}
    </div>
  );
}
