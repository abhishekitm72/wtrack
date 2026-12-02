import type {
  Exercise,
  SplitDay,
  UpdateSplitDayInput,
} from '../../../../database/index.ts';
import type { ExerciseFormValues } from '../../../exercises/services/exercise.service.ts';

export interface SplitDayEditorProps {
  day: SplitDay;
  exercises: readonly Exercise[];
  canDelete?: boolean;
  saving?: boolean;
  error?: string | null;
  onSaveDay: (dayId: string, patch: UpdateSplitDayInput) => Promise<void>;
  onDeleteDay?: (day: SplitDay) => void;
  onAssignExercises: (dayId: string, exerciseIds: string[]) => Promise<void>;
  onReorderExercises: (dayId: string, orderedAssignmentIds: string[]) => Promise<void>;
  onChangeExerciseSets: (dayId: string, assignmentId: string, sets: number) => Promise<void>;
  onRemoveExercise: (dayId: string, assignmentId: string) => Promise<void>;
  onQuickCreateExercise: (values: ExerciseFormValues) => Promise<void>;
  onOpenExerciseLibrary?: () => void;
  onClose?: () => void;
}

export function canMoveExerciseUp(index: number): boolean {
  return index > 0;
}

export function canMoveExerciseDown(index: number, total: number): boolean {
  return index < total - 1;
}
