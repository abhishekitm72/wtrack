import { useState } from 'react';
import { ExerciseFormDialog } from '../../../exercises/components/ExerciseFormDialog/ExerciseFormDialog.tsx';
import { ExercisePickerDialog } from '../../../exercises/components/ExercisePickerDialog/ExercisePickerDialog.tsx';
import type { ExerciseFormValues } from '../../../exercises/services/exercise.service.ts';
import type { AddExtraExerciseDialogProps } from './AddExtraExerciseDialog.ts';
import './AddExtraExerciseDialog.css';

export function AddExtraExerciseDialog({
  open,
  exercises,
  existingExerciseIds,
  submitting = false,
  onAddExercises,
  onCreateExercise,
  onClose,
}: AddExtraExerciseDialogProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const handleCreateSubmit = async (values: ExerciseFormValues) => {
    setCreating(true);
    setCreateError(null);
    try {
      await onCreateExercise(values);
      setCreateOpen(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Unable to create exercise.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="wtrack-add-extra-exercise-wrapper">
      <ExercisePickerDialog
        open={open}
        exercises={exercises}
        alreadyAssignedIds={existingExerciseIds}
        submitting={submitting}
        onConfirm={onAddExercises}
        onCreateExercise={() => {
          setCreateError(null);
          setCreateOpen(true);
        }}
        onClose={onClose}
      />

      <ExerciseFormDialog
        open={createOpen}
        submitting={creating}
        submitError={createError}
        onSubmit={handleCreateSubmit}
        onClose={() => setCreateOpen(false)}
      />
    </div>
  );
}
