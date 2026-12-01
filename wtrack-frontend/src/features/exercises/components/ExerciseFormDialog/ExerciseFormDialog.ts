import type { Exercise } from '../../../../database/index.ts';
import type { ExerciseFormValues } from '../../services/exercise.service.ts';

export interface ExerciseFormDialogProps {
  open: boolean;
  exercise?: Exercise | null;
  submitting?: boolean;
  submitError?: string | null;
  onSubmit: (values: ExerciseFormValues) => Promise<void> | void;
  onClose: () => void;
}

export function getExerciseFormDialogTitle(exercise?: Exercise | null): string {
  return exercise ? 'Edit Exercise' : 'New Exercise';
}

export function getExerciseFormSubmitLabel(exercise?: Exercise | null): string {
  return exercise ? 'Save Changes' : 'Create Exercise';
}
