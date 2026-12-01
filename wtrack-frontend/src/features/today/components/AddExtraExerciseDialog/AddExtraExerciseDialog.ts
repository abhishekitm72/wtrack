import type { CreateExerciseInput, Exercise } from '../../../../database/index.ts';

export interface AddExtraExerciseDialogProps {
  open: boolean;
  exercises: readonly Exercise[];
  existingExerciseIds: readonly string[];
  submitting?: boolean;
  onAddExercises: (exerciseIds: string[]) => Promise<void>;
  onCreateExercise: (input: CreateExerciseInput) => Promise<Exercise>;
  onClose: () => void;
}
