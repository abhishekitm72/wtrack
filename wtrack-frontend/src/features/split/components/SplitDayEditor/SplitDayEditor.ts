import type {
  CreateExerciseInput,
  Exercise,
  MealPlan,
  SplitDay,
  UpdateSplitDayInput,
} from '../../../../database/index.ts';

export interface SplitDayEditorProps {
  day: SplitDay;
  exercises: readonly Exercise[];
  mealPlans: readonly MealPlan[];
  saving?: boolean;
  error?: string | null;
  onSaveDay: (dayId: string, patch: UpdateSplitDayInput) => Promise<void>;
  onAssignExercises: (dayId: string, exerciseIds: string[]) => Promise<void>;
  onReorderExercises: (dayId: string, orderedAssignmentIds: string[]) => Promise<void>;
  onChangeExerciseSets: (dayId: string, assignmentId: string, sets: number) => Promise<void>;
  onRemoveExercise: (dayId: string, assignmentId: string) => Promise<void>;
  onQuickCreateExercise: (input: CreateExerciseInput) => Promise<Exercise>;
  onOpenExerciseLibrary?: () => void;
  onClose?: () => void;
}

export function canMoveExerciseUp(index: number): boolean {
  return index > 0;
}

export function canMoveExerciseDown(index: number, total: number): boolean {
  return index < total - 1;
}
