import type { Exercise } from '../../../../database/index.ts';

export interface ExercisePickerDialogProps {
  open: boolean;
  exercises: readonly Exercise[];
  alreadyAssignedIds?: readonly string[];
  onConfirm: (selectedExerciseIds: string[]) => Promise<void> | void;
  onCreateExercise?: () => void;
  onOpenLibrary?: () => void;
  onClose: () => void;
  submitting?: boolean;
}

export function formatPickerConfirmLabel(count: number): string {
  if (count === 0) {
    return 'Add Selected';
  }
  return `Add ${count} ${count === 1 ? 'Exercise' : 'Exercises'}`;
}
