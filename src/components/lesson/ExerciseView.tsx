import type { ComponentType } from 'react';
import type { Exercise, ExerciseType } from '../../types/lesson';
import { FillBlank } from '../exercises/FillBlank';
import { MatchPairs } from '../exercises/MatchPairs';
import { MultipleChoice } from '../exercises/MultipleChoice';
import { TimelineOrder } from '../exercises/TimelineOrder';
import { TrueFalse } from '../exercises/TrueFalse';
import type { ExerciseProps } from '../exercises/types';
import { WordOrder } from '../exercises/WordOrder';

/** Un componente por tipo. Si falta alguno de `ExerciseType`, TypeScript no compila. */
const COMPONENTS: { [T in ExerciseType]: ComponentType<ExerciseProps<Extract<Exercise, { type: T }>>> } = {
  fill_blank: FillBlank,
  word_order: WordOrder,
  multiple_choice: MultipleChoice,
  true_false: TrueFalse,
  timeline_order: TimelineOrder,
  match_pairs: MatchPairs,
};

export function ExerciseView(props: ExerciseProps) {
  const Component = COMPONENTS[props.exercise.type] as ComponentType<ExerciseProps>;
  return <Component {...props} />;
}
